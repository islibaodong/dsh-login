/**
 * Dispatch-seam isolation for streaming Remote methods (issue #11).
 *
 * Why this exists
 * ---------------
 * The bridge wall (`api-bridge-auth.ts`) only gates HTTP POST requests on the
 * shared `/api` channel. Streaming methods (`workspace.follow`,
 * `session.follow`, `terminal.attach`, …) travel over the Remote stream mux
 * WebSocket (`/api/remote.mux`), which the upstream webserver upgrades
 * directly: there is no per-request hook there and frames are not filtered
 * per user. The root cause is upstream's identity model — every browser
 * connection shares a single `browserPeer` whose principal is
 * `{ kind: 'owner' }` (dsh-login mints the launch-token cookie server-side),
 * so every dsh-login user is an owner as far as the gateway is concerned and
 * no upstream access control applies.
 *
 * The seam: `HostConnectionService.admit(request)` is a normal instance
 * method invoked dynamically at every dispatch site (HTTP route handler,
 * `requestRejection`, and `admitConnection` for upgrades), and
 * `TypertGatewayService.dispatchRpc` / `openWireStream` are likewise dynamic
 * property reads inside the connection interceptors' arrow closures. Placing
 * own-properties on those instances therefore intercepts all browser traffic
 * without touching upstream code:
 *
 *  - `admit` is shadowed to require a live dsh-login session on the browser
 *    path (closing the known "WS upgrade skips the wall" gap) and to tag the
 *    admitted peer with the dsh-login user. Tagging uses a lightweight
 *    wrapper (`Object.create(peer)` plus a non-enumerable symbol) because the
 *    underlying browser peer is shared across browsers — mutating it in
 *    place would race between users. Wrappers are cached per (peer id,
 *    session token) so the same browser session always sees the same peer
 *    object, which keeps upstream's `client.peer !== peer` identity checks
 *    working.
 *  - `dispatchRpc` / `openWireStream` are shadowed to consult that tag:
 *    untagged peers (launch-token CLI/SDK sessions, host-internal callers)
 *    pass through untouched, admins pass, the `$events`/`$events/result`
 *    endpoints pass the method gate (upstream `$events/result` already binds
 *    `clientId` to the exact `client.peer` identity and every dsh-login
 *    session has its own `Peer`, so cross-user waterfall answers fail with
 *    `gateway/interactions-forbidden`), everything else is checked against
 *    the shared wire-surface classification and per-id ownership. Broadcast
 *    streams are filtered frame-by-frame for non-admins: `workspace.follow`
 *    (baseline narrowing, `upsert`/`remove`/`order` delivery-set bookkeeping,
 *    `replace` resyncs), `session.searchStream` (`matches` batches),
 *    `session.control` (`baseline` `value.projections` map + `projection`
 *    frames — DSH 0.4.0-alpha.2+), `sessionStatus.follow` (`baseline.items` +
 *    `changed.state`), and `$events` (an explicit allowlist of session-scoped
 *    emits filtered by `sessionId` plus user-safe catalog notifications, and
 *    `approval/request`/`user-questions/request` waterfalls filtered by
 *    `agentId`; `cancel` forwarded only for waterfalls this stream actually
 *    delivered). Upstream applies `remoteAccess.allows`/`decide` to these
 *    streams, which is a no-op for `principal.kind === 'owner'` — i.e. for
 *    every dsh-login peer — so without these filters any user could watch
 *    every other user's transcripts, titles, goals and approval prompts.
 *
 * Everything is feature-detected and best-effort: if upstream renames a
 * surface, the guard installs nothing (with a startup warning) and the
 * plugin keeps its previous behavior. Untagged peers keep the exact upstream
 * semantics, so CLI/API-token usage and the owner's own launch-token session
 * are unaffected.
 */

import type { IncomingMessage } from 'node:http'
import { extractSessionToken } from '../lib/auth.ts'
import type { SessionStore } from '../state/session.ts'
import type { OwnershipIndex } from '../state/ownership.ts'
import { classifyWireMethod } from '../lib/api-filter.ts'
import { guardedIds } from '../policy/remote-guard.ts'
import { probeOwnedSessionIds } from '../policy/bridge-list-filter.ts'
import type { SessionListSource } from '../policy/bridge-list-filter.ts'

/** Remote event endpoints (packages/api/gateway/src/stream-protocol.ts). */
export const REMOTE_EVENT_STREAM_ENDPOINT = '$events'
export const REMOTE_EVENT_RESULT_ENDPOINT = '$events/result'

/** The wire endpoint of the workspace tree snapshot stream. */
const WORKSPACE_FOLLOW_ENDPOINT = 'workspace/follow'
const SESSION_SEARCH_STREAM_ENDPOINT = 'session/searchStream'
const SESSION_CONTROL_ENDPOINT = 'session/control'
const SESSION_STATUS_FOLLOW_ENDPOINT = 'sessionStatus/follow'

/**
 * TTL for the owned-session snapshot used to filter high-frequency broadcast
 * streams (`session/control`, `sessionStatus/follow`, `$events`). Direct
 * sidecar entries (`ownership.lookup(id) === username`) always answer
 * immediately without waiting for the cache to expire.
 */
const OWNED_SET_TTL_MS = 2000

/** Wrapper cache bound so long-lived hosts do not accumulate wrappers. */
const WRAPPER_CACHE_LIMIT = 1024

const PEER_USER: unique symbol = Symbol('dsh-login.peer-user')

export interface PeerUser {
  username: string
  isAdmin: boolean
}

/** Minimal peer surface the guards rely on (a superset is fine). */
export interface PeerLike {
  id: string
  principal: unknown
  interactions?: unknown
  signal: AbortSignal
  ctx?: unknown
  dispose?: () => Promise<void> | void
}

interface AdmitResult {
  peer?: PeerLike | undefined
  rejection?: number | undefined
}

interface AdmitLike {
  admit?: (this: unknown, request: IncomingMessage) => AdmitResult
}

interface DispatchLike {
  dispatchRpc?: (this: unknown, endpoint: string, payload: unknown, signal: AbortSignal, peer: PeerLike) => unknown
  openWireStream?: (
    this: unknown,
    endpoint: string,
    payload: unknown,
    uplink: AsyncIterable<unknown>,
    peer: PeerLike,
    signal: AbortSignal,
    control: unknown,
    window: unknown,
  ) => unknown
}

export interface DispatchGuardDeps {
  store: SessionStore
  ownership: OwnershipIndex
  /** Live owned-session resolver for follow filtering; may return undefined (sidecar-only). */
  sessionSource: () => SessionListSource | undefined
}

/** Frame shapes of `workspace.follow` (packages/api/workspace-controller/src/types.ts). */
export interface WorkspaceFollowFrameLike {
  type: string
  value?: unknown
  workspace?: unknown
  workspaceId?: unknown
  workspaceIds?: unknown
  archivedSessionIds?: unknown
  pinnedSessionIds?: unknown
  /** 0.4.0-alpha.1: `environment` increment and `environmentRemoved` id. */
  environment?: unknown
  environmentId?: unknown
}

export function deniedRpc(): { ok: false; error: { code: string; message: string; details: object } } {
  return { ok: false, error: { code: 'forbidden', message: 'not permitted for this user', details: {} } }
}

export function deniedStreamError(endpoint: string): Error {
  return Object.assign(new Error(`dsh-login: forbidden stream: ${endpoint}`), { code: 'forbidden' })
}

/** Read the dsh-login tag off a (possibly wrapped) peer; undefined = untagged. */
export function peerUser(peer: unknown): PeerUser | undefined {
  if (typeof peer !== 'object' || peer === null) return undefined
  const tagged = peer as { [PEER_USER]?: PeerUser }
  const user = tagged[PEER_USER]
  if (typeof user !== 'object' || user === null) return undefined
  const username = (user as { username?: unknown }).username
  if (typeof username !== 'string' || username === '') return undefined
  return { username, isAdmin: user.isAdmin === true }
}

/** Resolve the dsh-login user behind an incoming request (cookie → session). */
export function userFromRequest(request: Pick<IncomingMessage, 'headers'>, store: SessionStore): PeerUser | undefined {
  const token = extractSessionToken(request.headers.cookie)
  if (token === undefined) return undefined
  const session = store.verify(token)
  if (session === undefined) return undefined
  return { username: session.user, isAdmin: session.isAdmin }
}

/**
 * Install the admit shadow. Returns the uninstall disposer.
 *
 * Feature-detected: a connection service without an `admit(request)` surface
 * installs nothing. When the request resolves to the shared browser peer and
 * carries no live dsh-login session it is rejected with 401 — this also
 * closes the pre-existing gap where a WS upgrade on `/api/remote.mux` with
 * only the process-launch cookie skipped the dsh-login wall entirely.
 */
export function installAdmitShadow(
  connection: AdmitLike & { browserPeer?: unknown },
  deps: DispatchGuardDeps,
  warn: (message: string) => void,
): () => void {
  const target = connection as unknown as Record<string, unknown>
  if (typeof target.admit !== 'function') {
    warn('dsh-login: stream guard skipped — connection service has no admit(request) surface')
    return () => {}
  }
  const original = target.admit as (this: unknown, request: IncomingMessage) => AdmitResult
  const hadOwnAdmit = Object.prototype.hasOwnProperty.call(target, 'admit')
  const browserPeer = target.browserPeer
  const wrappers = new Map<string, PeerLike>()
  const shadow = function admit(this: unknown, request: IncomingMessage): AdmitResult {
    const admission = original.call(this, request)
    if (typeof admission !== 'object' || admission === null) return admission
    if (admission.peer === undefined || admission.peer === null) return admission
    // Browser path: dsh-login's session store is the identity authority —
    // no live session means no admission (this also closes the pre-existing
    // "WS upgrade skips the wall" gap). API-credential path (v2 /connect
    // cookie, CLI/SDK): leave upstream semantics intact unless a dsh-login
    // session rides along, so a CLI token without one stays an untagged
    // owner exactly as before.
    const isBrowser = browserPeer !== undefined && admission.peer === browserPeer
    const token = extractSessionToken(request.headers?.cookie)
    if (token !== undefined) {
      const session = deps.store.verify(token)
      if (session !== undefined) {
        return { ...admission, peer: wrapTagged(admission.peer, { username: session.user, isAdmin: session.isAdmin }, token, wrappers) }
      }
    }
    return isBrowser ? { rejection: 401 } : admission
  } as (this: unknown, request: IncomingMessage) => AdmitResult
  return replaceMethod(target, 'admit', original, shadow, hadOwnAdmit, warn)
}

/**
 * Shadow a method property without ever throwing on frozen/non-configurable
 * host surfaces: try plain assignment first, then defineProperty (covers
 * writable:false + configurable:true getters), and if both fail warn and
 * return a no-op disposer instead of aborting plugin startup.
 */
function replaceMethod(
  target: Record<string, unknown>,
  key: string,
  original: unknown,
  shadow: unknown,
  hadOwn: boolean,
  warn: (message: string) => void,
): () => void {
  let installed = false
  try {
    target[key] = shadow
    installed = target[key] === shadow
  } catch {
    installed = false
  }
  if (!installed) {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(target, key)
      Object.defineProperty(target, key, {
        value: shadow,
        configurable: descriptor?.configurable ?? true,
        enumerable: descriptor?.enumerable ?? true,
        writable: descriptor?.writable ?? true,
      })
      installed = target[key] === shadow
    } catch {
      installed = false
    }
  }
  if (!installed) {
    warn(`dsh-login: stream guard could not shadow ${key} — property is not writable/configurable; channel left unguarded`)
    return () => {}
  }
  return () => {
    try {
      if (target[key] !== shadow) return
      if (hadOwn) {
        try {
          target[key] = original
        } catch {
          Object.defineProperty(target, key, { value: original, configurable: true, writable: true })
        }
      } else {
        delete target[key]
      }
    } catch {
      // Teardown must never throw.
    }
  }
}

/**
 * Tag a Peer this plugin owns with the dsh-login identity behind it.
 *
 * Under DSH 0.2.3-alpha.1 the browser Peer is minted by dsh-login's own
 * `ConnectionAuthentication` provider (src/web-auth.ts) instead of being
 * handed out by the connection service's admit path, so the tag is applied at
 * creation time. Peers owned by upstream stay untouched: a peer that already
 * carries foreign, non-configurable properties is skipped rather than
 * mutated.
 *
 * @param peer - peer created by this plugin (an object it is free to annotate).
 * @param user - identity the peer speaks for.
 */
export function tagPeer(peer: PeerLike, user: PeerUser): void {
  const tagged = peer as { [PEER_USER]?: PeerUser }
  if (tagged[PEER_USER] !== undefined) return
  try {
    Object.defineProperty(peer, PEER_USER, { value: user, enumerable: false, writable: false, configurable: true })
  } catch {
    // A frozen/foreign peer keeps upstream semantics (untagged = pass-through).
  }
}

function wrapTagged(peer: PeerLike, user: PeerUser, token: string, cache: Map<string, PeerLike>): PeerLike {
  const key = `${peer.id}|${token}`
  const existing = cache.get(key)
  if (existing !== undefined) return existing
  const wrapper: PeerLike = Object.create(peer)
  Object.defineProperty(wrapper, PEER_USER, { value: user, enumerable: false, writable: false, configurable: false })
  cache.set(key, wrapper)
  if (cache.size > WRAPPER_CACHE_LIMIT) {
    const oldest = cache.keys().next()
    if (!oldest.done) cache.delete(oldest.value)
  }
  return wrapper
}

/**
 * Install the dispatch shadows on the gateway service. Returns the uninstall
 * disposer. Feature-detected per surface; a missing surface is a startup
 * warning and keeps that channel unguarded.
 */
export function installDispatchShadows(
  gateway: DispatchLike | undefined,
  deps: DispatchGuardDeps,
  warn: (message: string) => void,
): () => void {
  if (gateway === undefined) {
    warn('dsh-login: stream guard skipped — typertGateway service is unavailable')
    return () => {}
  }
  const target = gateway as unknown as Record<string, unknown>
  const uninstalls: Array<() => void> = []
  if (typeof target.dispatchRpc === 'function') {
    uninstalls.push(shadowRpc(target, deps, warn))
  } else {
    warn('dsh-login: stream guard skipped — gateway service has no dispatchRpc surface')
  }
  if (typeof target.openWireStream === 'function') {
    uninstalls.push(shadowStream(target, deps, warn))
  } else {
    warn('dsh-login: stream guard skipped — gateway service has no openWireStream surface (streaming methods stay unguarded)')
  }
  return () => {
    for (const uninstall of uninstalls) uninstall()
  }
}

function shadowRpc(target: Record<string, unknown>, deps: DispatchGuardDeps, warn: (message: string) => void): () => void {
  const original = target.dispatchRpc as (this: unknown, ...args: unknown[]) => unknown
  const hadOwn = Object.prototype.hasOwnProperty.call(target, 'dispatchRpc')
  const warnedUnknown = new Set<string>()
  // Async is safe here: the upstream dispatchRpc already returns a promise.
  const shadow = async function dispatchRpc(this: unknown, ...args: unknown[]): Promise<unknown> {
    if (await refreshedVerdict(args[0], args[1], args[3], deps, warnedUnknown, warn) === 'deny') return deniedRpc()
    return original.apply(this, args)
  } as (this: unknown, ...args: unknown[]) => unknown
  return replaceMethod(target, 'dispatchRpc', original, shadow, hadOwn, warn)
}

function shadowStream(target: Record<string, unknown>, deps: DispatchGuardDeps, warn: (message: string) => void): () => void {
  const original = target.openWireStream as (this: unknown, ...args: unknown[]) => unknown
  const hadOwn = Object.prototype.hasOwnProperty.call(target, 'openWireStream')
  const warnedUnknown = new Set<string>()
  // Async like the upstream surface: a synchronous guard throw must surface
  // as a rejected promise, exactly like an upstream dispatch error would.
  const shadow = async function openWireStream(this: unknown, ...args: unknown[]): Promise<unknown> {
    const endpoint = args[0]
    if (await refreshedVerdict(endpoint, args[1], args[3], deps, warnedUnknown, warn) === 'deny') {
      throw deniedStreamError(typeof endpoint === 'string' ? endpoint : 'stream')
    }
    const result = await original.apply(this, args)
    if (endpoint === WORKSPACE_FOLLOW_ENDPOINT) {
      return wrapFilteredStreamSource('workspace.follow', result, args[3], deps, warn,
        (stream, user) => filterWorkspaceFollowFrames(stream, deps, user))
    }
    if (endpoint === SESSION_SEARCH_STREAM_ENDPOINT) {
      return wrapFilteredStreamSource('session.searchStream', result, args[3], deps, warn,
        (stream, user) => filterSessionSearchFrames(stream, deps, user))
    }
    if (endpoint === SESSION_CONTROL_ENDPOINT) {
      return wrapFilteredStreamSource('session.control', result, args[3], deps, warn,
        (stream, user) => filterSessionControlFrames(stream, deps, user))
    }
    if (endpoint === SESSION_STATUS_FOLLOW_ENDPOINT) {
      return wrapFilteredStreamSource('sessionStatus.follow', result, args[3], deps, warn,
        (stream, user) => filterSessionStatusFrames(stream, deps, user))
    }
    if (endpoint === REMOTE_EVENT_STREAM_ENDPOINT) {
      return wrapFilteredStreamSource('$events', result, args[3], deps, warn,
        (stream, user) => filterRemoteEventFrames(stream, deps, user, warn, warnedUnknown))
    }
    return result
  }
  return replaceMethod(target, 'openWireStream', original, shadow, hadOwn, warn)
}

/**
 * {@link dispatchVerdict}, with one ownership refresh before a denial.
 *
 * DSH creates subagent sessions itself, so no response passes through the bridge
 * wall to record their owner. Until a session list links the child to its parent
 * the index does not know it, and a user opening a subagent that just started
 * would be denied. `probeOwnedSessionIds` records children of sessions the user
 * already owns and nothing else, so a foreign id is still denied the second time.
 *
 * Only denials pay for the extra session list; allowed calls return at once.
 */
async function refreshedVerdict(...args: Parameters<typeof dispatchVerdict>): Promise<'deny' | 'pass'> {
  const verdict = dispatchVerdict(...args)
  const user = peerUser(args[2])
  if (verdict === 'pass' || user === undefined) return verdict
  await probeOwnedSessionIds(user.username, args[3].ownership, args[3].sessionSource())
  return dispatchVerdict(...args)
}

/**
 * Shared dispatch verdict for a tagged (non-admin) peer. Returns 'deny' or
 * 'pass'; untagged peers, admins, the `$events` endpoints, and any
 * non-`ns/method` endpoint shape pass — the last one is upstream's own
 * malformed-endpoint error to give.
 */
function dispatchVerdict(
  endpoint: unknown,
  payload: unknown,
  peer: unknown,
  deps: DispatchGuardDeps,
  warnedUnknown: Set<string>,
  warn: (message: string) => void,
): 'deny' | 'pass' {
  const user = peerUser(peer)
  if (user === undefined) return 'pass'
  if (user.isAdmin) return 'pass'
  if (typeof endpoint !== 'string' || endpoint === '') return 'pass'
  if (endpoint === REMOTE_EVENT_STREAM_ENDPOINT || endpoint === REMOTE_EVENT_RESULT_ENDPOINT) return 'pass'
  const parts = endpoint.split('/')
  if (parts.length !== 2) return 'pass'
  const dotted = `${parts[0]}.${parts[1]}`
  const classification = classifyWireMethod(dotted)
  if (classification !== 'user') {
    if (classification === 'unknown' && !warnedUnknown.has(dotted)) {
      warnedUnknown.add(dotted)
      warn(`dsh-login: stream guard denied unknown wire method '${dotted}' — upstream may have renamed it; refresh src/api-filter.ts`)
    }
    return 'deny'
  }
  let args = readDispatchArgs(payload)
  if (endpoint === 'session/create') {
    // Users can open the same directory, but the index keeps one owner per
    // workspace. The new session is the caller's own, so only skip that id.
    const { request } = (args ?? {}) as { request?: object }
    args = { ...(args as object), request: { ...request, workspaceId: undefined } }
  }
  for (const id of guardedIds(args)) {
    if (deps.ownership.lookup(id) !== user.username) return 'deny'
  }
  return 'pass'
}

function readDispatchArgs(payload: unknown): unknown {
  if (typeof payload !== 'object' || payload === null) return undefined
  return (payload as { args?: unknown }).args
}

function wrapFilteredStreamSource(
  label: string,
  source: unknown,
  peer: unknown,
  deps: DispatchGuardDeps,
  warn: (message: string) => void,
  makeFilter: (stream: AsyncIterable<unknown>, user: PeerUser) => AsyncIterable<unknown>,
): unknown {
  const user = peerUser(peer)
  if (user === undefined || user.isAdmin) return source
  if (typeof source !== 'object' || source === null) return source
  if (typeof (source as { [Symbol.asyncIterator]?: unknown })[Symbol.asyncIterator] !== 'function') {
    warn(`dsh-login: ${label} guard skipped — upstream stream handle is not async-iterable`)
    return source
  }
  return makeFilter(source as AsyncIterable<unknown>, user)
}

interface OwnedResolver {
  isOwned: (id: string) => Promise<boolean>
  set: () => Promise<ReadonlySet<string>>
}

/**
 * Owned-session lookup for broadcast-stream filters: direct sidecar hits
 * answer synchronously inside `isOwned` without a probe; the full probe
 * (`probeOwnedSessionIds`, which runs host `session.list` plus lineage
 * closure) is cached for `ttlMs` and deduplicated while in flight. `ttlMs <= 0`
 * forces a fresh probe per batch (`session.searchStream` batches are few).
 */
function createOwnedResolver(username: string, deps: DispatchGuardDeps, ttlMs: number): OwnedResolver {
  let cached: { at: number; value: ReadonlySet<string> } | undefined
  let inflight: Promise<ReadonlySet<string>> | undefined
  const load = async (force: boolean): Promise<ReadonlySet<string>> => {
    const now = Date.now()
    if (!force && ttlMs > 0 && cached !== undefined && now - cached.at < ttlMs) return cached.value
    if (inflight !== undefined) return inflight
    const run = probeOwnedSessionIds(username, deps.ownership, deps.sessionSource())
      .then((value) => {
        cached = { at: Date.now(), value }
        return value
      })
      .finally(() => {
        inflight = undefined
      })
    inflight = run
    return run
  }
  return {
    async isOwned(id: string): Promise<boolean> {
      if (deps.ownership.lookup(id) === username) return true
      const set = await load(ttlMs <= 0)
      return set.has(id)
    },
    set: () => load(ttlMs <= 0),
  }
}

/**
 * Filter a `session.searchStream` frame stream down to one user's owned
 * sessions (DSH 0.4.0-rc.1 retired unary `session.search` for this stream).
 * Upstream searches the whole Host's session-search index with no principal
 * scope (`sessionId` is not even a request field), so `matches` items are
 * narrowed to owned session ids on every batch; `done` frames carry only
 * aggregate progress booleans and pass; unrecognized frames fail closed.
 */
export async function* filterSessionSearchFrames(
  source: AsyncIterable<unknown>,
  deps: DispatchGuardDeps,
  user: { username: string },
): AsyncGenerator<unknown, void, undefined> {
  const owned = createOwnedResolver(user.username, deps, 0)
  for await (const raw of source) {
    if (typeof raw !== 'object' || raw === null) continue
    const frame = raw as { type?: unknown; items?: unknown }
    if (frame.type === 'matches') {
      if (!Array.isArray(frame.items)) continue
      const ownedSet = await owned.set()
      const items = frame.items.filter((item): item is Record<string, unknown> => {
        if (typeof item !== 'object' || item === null) return false
        const sessionId = (item as { sessionId?: unknown }).sessionId
        return typeof sessionId === 'string' && sessionId !== '' && ownedSet.has(sessionId)
      })
      yield { ...frame, items }
      continue
    }
    if (frame.type === 'done') yield frame
  }
}

/**
 * Filter a `session.control` stream (`session-control` DSH 0.4.0-alpha.2+)
 * down to the caller's owned sessions. Upstream narrows `baseline.value.projections`
 * and `projection.sessionId` with `remoteAccess.allows`, which is a no-op for
 * owner principals (every dsh-login peer). Unknown frame shapes fail closed.
 */
export async function* filterSessionControlFrames(
  source: AsyncIterable<unknown>,
  deps: DispatchGuardDeps,
  user: { username: string },
  ttlMs: number = OWNED_SET_TTL_MS,
): AsyncGenerator<unknown, void, undefined> {
  const owned = createOwnedResolver(user.username, deps, ttlMs)
  for await (const raw of source) {
    if (!isPlainishObject(raw)) continue
    const frame = raw as { type?: unknown; value?: unknown; sessionId?: unknown }
    if (frame.type === 'baseline') {
      if (!isPlainishObject(frame.value)) continue
      const value = frame.value as Record<string, unknown> & { projections?: unknown }
      if (!isPlainishObject(value.projections)) continue
      const projections: Record<string, unknown> = {}
      for (const [sessionId, projection] of Object.entries(value.projections)) {
        if (await owned.isOwned(sessionId)) projections[sessionId] = projection
      }
      yield { ...frame, value: { ...value, projections } }
      continue
    }
    if (frame.type === 'projection' && typeof frame.sessionId === 'string') {
      if (await owned.isOwned(frame.sessionId)) yield frame
    }
  }
}

/**
 * Filter a `sessionStatus.follow` stream (`ui-session-status`) down to the
 * caller's owned sessions (`baseline.items` / `changed.state`). Upstream's
 * `remoteAccess.allows` filter passes everything for owner principals.
 */
export async function* filterSessionStatusFrames(
  source: AsyncIterable<unknown>,
  deps: DispatchGuardDeps,
  user: { username: string },
  ttlMs: number = OWNED_SET_TTL_MS,
): AsyncGenerator<unknown, void, undefined> {
  const owned = createOwnedResolver(user.username, deps, ttlMs)
  for await (const raw of source) {
    if (!isPlainishObject(raw)) continue
    const frame = raw as { type?: unknown; items?: unknown; state?: unknown }
    if (frame.type === 'baseline') {
      if (!Array.isArray(frame.items)) continue
      const items: unknown[] = []
      for (const item of frame.items) {
        if (!isPlainishObject(item) || typeof item.sessionId !== 'string') continue
        if (await owned.isOwned(item.sessionId)) items.push(item)
      }
      yield { ...frame, items }
      continue
    }
    if (frame.type === 'changed' && isPlainishObject(frame.state) && typeof frame.state.sessionId === 'string') {
      if (await owned.isOwned(frame.state.sessionId)) yield frame
    }
  }
}

/**
 * `emit` events on `$events` whose first argument is a sessionId
 * (`Agent.id` equals `sessionId` for root sessions; `agent-preset/selected` is
 * `(sessionId, agentPreset)`).
 */
const SESSION_ARG0_EVENT_EMITS: ReadonlySet<string> = new Set([
  'api-session/activity', 'api-session/error', 'api-session/removed', 'api-session/status',
  'agent-preset/selected',
])

/** `emit` events on `$events` whose first argument carries `.sessionId`. */
const SESSION_ARG0_FIELD_EVENT_EMITS: ReadonlySet<string> = new Set([
  'api-session/added', // SessionSummary.sessionId
  'goal/activation-changed', // GoalActivationChanged.sessionId
])

/**
 * Instance-level `emit` events on `$events` that carry no cross-user data and
 * back user-allowed read RPCs (`commands.list`, `models.catalog`/`llm.*`,
 * `permissionPresets.catalog`, `schedule.*`). Every other `emit` in
 * `API_REMOTE_FORWARDED_EVENTS` (credentials, settings, plugin manager/market,
 * deepseek-account sign-in, cordis runner prompts, web/auxiliary-model config)
 * is host-operator surface and is dropped for ordinary users, fail-closed like
 * unknown wire methods.
 */
const USER_BENIGN_EVENT_EMITS: ReadonlySet<string> = new Set([
  'commands/change', 'llm/adapters-updated', 'llm/models-updated',
  'permission-presets/catalog-changed', 'schedule/changed',
])

/**
 * Agent-scoped `$events` waterfalls ordinary users must still receive for
 * their OWN agents so permission prompts and AskUserQuestion dialogs do not
 * hang. Upstream strips `agent` from `request`, leaving `agentId` on the frame
 * as the resource to check. Upstream `$events/result` binds `clientId` to
 * `client.peer` and `pending.deliveries`, so a filtered user can only answer
 * waterfalls delivered to their own peer.
 */
const USER_AGENT_WATERFALLS: ReadonlySet<string> = new Set([
  'approval/request', 'user-questions/request',
])

function isPlainishObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Filter the `$events` broadcast stream for one non-admin user:
 *
 *  - the leading `ready` frame (and only before later frames) passes so the
 *    client handshake completes with its `clientId`/`host`;
 *  - session-scoped `emit` events pass only for session ids this user owns
 *    (resolved through `createOwnedResolver` with a TTL cache, since
 *    `api-session/activity` fires on every session update);
 *  - `USER_BENIGN_EVENT_EMITS` pass; all other `emit` events are dropped and
 *    warned once per event name (via the shared `warned` set);
 *  - `approval/request` and `user-questions/request` `waterfall` frames pass
 *    only when `frame.agentId` is an owned session/agent id; delivered
 *    `eventId`s are tracked so `cancel` frames are forwarded only for
 *    waterfalls this very stream delivered;
 *  - malformed frames fail closed.
 */
export async function* filterRemoteEventFrames(
  source: AsyncIterable<unknown>,
  deps: DispatchGuardDeps,
  user: { username: string },
  warn?: (message: string) => void,
  warnedEvents: Set<string> = new Set(),
  ttlMs: number = OWNED_SET_TTL_MS,
): AsyncGenerator<unknown, void, undefined> {
  const owned = createOwnedResolver(user.username, deps, ttlMs)
  const deliveredWaterfalls = new Set<string>()
  let readySeen = false
  for await (const raw of source) {
    if (!isPlainishObject(raw)) continue
    const frame = raw as {
      type?: unknown
      event?: unknown
      args?: unknown
      agentId?: unknown
      eventId?: unknown
    }
    if (frame.type === 'ready') {
      if (!readySeen) {
        readySeen = true
        yield raw
      }
      continue
    }
    if (!readySeen) continue

    if (frame.type === 'emit') {
      if (typeof frame.event !== 'string' || !Array.isArray(frame.args)) continue
      const name = frame.event
      if (SESSION_ARG0_EVENT_EMITS.has(name)) {
        const id = frame.args[0]
        if (typeof id === 'string' && await owned.isOwned(id)) yield raw
        continue
      }
      if (SESSION_ARG0_FIELD_EVENT_EMITS.has(name)) {
        const first = frame.args[0]
        const id = isPlainishObject(first) ? first.sessionId : undefined
        if (typeof id === 'string' && await owned.isOwned(id)) yield raw
        continue
      }
      if (USER_BENIGN_EVENT_EMITS.has(name)) {
        yield raw
        continue
      }
      if (!warnedEvents.has(name)) {
        warnedEvents.add(name)
        warn?.(`dsh-login: $events guard dropped non-user or unknown event '${name}' for non-admin users`)
      }
      continue
    }

    if (frame.type === 'waterfall') {
      if (typeof frame.event !== 'string') continue
      if (!USER_AGENT_WATERFALLS.has(frame.event)) {
        if (!warnedEvents.has(frame.event)) {
          warnedEvents.add(frame.event)
          warn?.(`dsh-login: $events guard dropped non-user waterfall '${frame.event}' for non-admin users`)
        }
        continue
      }
      if (typeof frame.agentId !== 'string' || typeof frame.eventId !== 'string') continue
      if (await owned.isOwned(frame.agentId)) {
        deliveredWaterfalls.add(frame.eventId)
        yield raw
      }
      continue
    }

    if (frame.type === 'cancel') {
      if (typeof frame.eventId === 'string' && deliveredWaterfalls.delete(frame.eventId)) yield raw
    }
  }
}

/**
 * Filter a `workspace.follow` frame stream down to one user's view, mirroring
 * the upstream workspace-controller's per-principal filter:
 *
 *  - `baseline`/`replace` rebuild the owner-view model and deliver only the
 *    workspaces this user owns (directly via the ownership index, or through
 *    any owned session inside the workspace's `sessionIds`).
 *  - `upsert` forwards newly visible workspaces (narrowed), and resyncs an
 *    already-delivered workspace that just lost visibility with a `replace`.
 *  - `remove` is only forwarded for workspaces the client actually received.
 *  - `order` is re-delivered narrowed, or as a `replace` resync when a
 *    previously delivered workspace is no longer visible.
 *  - `archived`/`pinned` are forwarded narrowed to owned sessions.
 *  - 0.4.0-alpha.1 `environment` increments (the Workspace env list is a
 *    separate frame now) are forwarded only for delivered/owned Workspaces;
 *    `environmentRemoved` (an opaque env id) is forwarded like upstream does.
 *    The upstream feed emits the new Workspace's `environment` frame just
 *    *before* its `upsert`, so an environment with no holder yet is held back
 *    and replayed right before the upsert that introduces its owned Workspace.
 *  - Unknown frame shapes are dropped (fail closed) instead of forwarded.
 *
 * The owned-session set is refreshed from the sidecar plus a live session
 * probe before every frame, so long-running streams pick up newly created
 * sessions without a reconnect.
 */
export async function* filterWorkspaceFollowFrames(
  source: AsyncIterable<unknown>,
  deps: DispatchGuardDeps,
  user: PeerUser,
): AsyncGenerator<unknown, void, undefined> {
  const model = new Map<string, Record<string, unknown>>()
  const delivered = new Set<string>()
  const environments = new Map<string, Record<string, unknown>>()
  let order: string[] = []
  let archived: string[] = []
  let pinned: string[] = []

  const stringList = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry !== '') : []

  const environmentIdOf = (item: Record<string, unknown>): string | undefined => {
    const environmentId = item.defaultEnvironmentId
    return typeof environmentId === 'string' && environmentId !== '' ? environmentId : undefined
  }

  const environmentsFor = (items: readonly Record<string, unknown>[]): Record<string, unknown>[] => {
    const result: Record<string, unknown>[] = []
    for (const item of items) {
      const environmentId = environmentIdOf(item)
      if (environmentId === undefined) continue
      const environment = environments.get(environmentId)
      if (environment !== undefined) result.push(environment)
    }
    return result
  }

  const ownsWorkspace = (item: Record<string, unknown>, owned: ReadonlySet<string>): boolean => {
    const workspaceId = item.workspaceId
    if (typeof workspaceId !== 'string' || workspaceId === '') return false
    if (deps.ownership.lookup(workspaceId) === user.username) return true
    for (const sessionId of stringList(item.sessionIds)) {
      if (owned.has(sessionId)) return true
    }
    return false
  }

  const narrowItem = (item: Record<string, unknown>, owned: ReadonlySet<string>): Record<string, unknown> => ({
    ...item,
    sessionIds: stringList(item.sessionIds).filter(sessionId => owned.has(sessionId)),
  })

  const filteredBaseline = (owned: ReadonlySet<string>): WorkspaceFollowFrameLike => {
    const ids = order.length > 0 ? order : [...model.keys()]
    const items: Record<string, unknown>[] = []
    for (const id of ids) {
      const item = model.get(id)
      if (item !== undefined && ownsWorkspace(item, owned)) items.push(narrowItem(item, owned))
    }
    delivered.clear()
    for (const item of items) {
      const workspaceId = item.workspaceId
      if (typeof workspaceId === 'string') delivered.add(workspaceId)
    }
    return {
      type: 'replace',
      value: {
        items,
        environments: environmentsFor(items),
        archivedSessionIds: archived.filter(sessionId => owned.has(sessionId)),
        pinnedSessionIds: pinned.filter(sessionId => owned.has(sessionId)),
      },
    }
  }

  const visibleId = (id: string, owned: ReadonlySet<string>): boolean => {
    const item = model.get(id)
    return item !== undefined && ownsWorkspace(item, owned)
  }

  for await (const raw of source) {
    if (typeof raw !== 'object' || raw === null) continue
    const frame = raw as WorkspaceFollowFrameLike
    const owned = await probeOwnedSessionIds(user.username, deps.ownership, deps.sessionSource())
    switch (frame.type) {
      case 'baseline':
      case 'replace': {
        const value = frame.value
        if (typeof value !== 'object' || value === null || !Array.isArray((value as { items?: unknown }).items)) continue
        const baseline = value as {
          items: unknown[]
          environments?: unknown
          archivedSessionIds?: unknown
          pinnedSessionIds?: unknown
        }
        model.clear()
        delivered.clear()
        environments.clear()
        archived = stringList(baseline.archivedSessionIds)
        pinned = stringList(baseline.pinnedSessionIds)
        if (Array.isArray(baseline.environments)) {
          for (const entry of baseline.environments) {
            if (typeof entry !== 'object' || entry === null) continue
            const environment = entry as Record<string, unknown>
            const environmentId = environment.environmentId
            if (typeof environmentId !== 'string' || environmentId === '') continue
            environments.set(environmentId, environment)
          }
        }
        const items: Record<string, unknown>[] = []
        for (const entry of baseline.items) {
          if (typeof entry !== 'object' || entry === null) continue
          const item = entry as Record<string, unknown>
          const workspaceId = item.workspaceId
          if (typeof workspaceId !== 'string' || workspaceId === '') continue
          model.set(workspaceId, item)
          if (ownsWorkspace(item, owned)) {
            delivered.add(workspaceId)
            items.push(narrowItem(item, owned))
          }
        }
        yield {
          type: frame.type,
          value: {
            ...baseline,
            items,
            environments: environmentsFor(items),
            archivedSessionIds: archived.filter(sessionId => owned.has(sessionId)),
            pinnedSessionIds: pinned.filter(sessionId => owned.has(sessionId)),
          },
        }
        break
      }
      case 'upsert': {
        const workspace = frame.workspace
        if (typeof workspace !== 'object' || workspace === null) continue
        const item = workspace as Record<string, unknown>
        const workspaceId = item.workspaceId
        if (typeof workspaceId !== 'string' || workspaceId === '') continue
        model.set(workspaceId, item)
        if (ownsWorkspace(item, owned)) {
          const introduced = !delivered.has(workspaceId)
          delivered.add(workspaceId)
          if (introduced) {
            // The new Workspace's environment arrived one frame earlier (upstream
            // yields it before the upsert); replay it now that the Workspace is
            // delivered, in the same order the upstream feed uses.
            const environmentId = environmentIdOf(item)
            const environment = environmentId === undefined ? undefined : environments.get(environmentId)
            if (environment !== undefined) yield { type: 'environment', environment }
          }
          yield { type: 'upsert', workspace: narrowItem(item, owned) }
        } else if (delivered.has(workspaceId)) {
          // The client has already seen this workspace; it just lost
          // visibility, so resync instead of letting it linger.
          delivered.delete(workspaceId)
          yield filteredBaseline(owned)
        }
        break
      }
      case 'remove': {
        const workspaceId = frame.workspaceId
        if (typeof workspaceId !== 'string' || workspaceId === '') continue
        model.delete(workspaceId)
        if (delivered.delete(workspaceId)) yield frame
        break
      }
      case 'order': {
        order = stringList(frame.workspaceIds)
        if (delivered.size === 0) break
        let lost = false
        for (const id of delivered) {
          if (!visibleId(id, owned)) {
            lost = true
            break
          }
        }
        if (lost) {
          yield filteredBaseline(owned)
          break
        }
        const ids = order.length > 0 ? order : [...model.keys()]
        yield { type: 'order', workspaceIds: ids.filter(id => visibleId(id, owned)) }
        break
      }
      case 'archived': {
        archived = stringList(frame.archivedSessionIds)
        yield { type: 'archived', archivedSessionIds: archived.filter(sessionId => owned.has(sessionId)) }
        break
      }
      case 'pinned': {
        pinned = stringList(frame.pinnedSessionIds)
        yield { type: 'pinned', pinnedSessionIds: pinned.filter(sessionId => owned.has(sessionId)) }
        break
      }
      case 'environment': {
        const environment = frame.environment
        if (typeof environment !== 'object' || environment === null) continue
        const record = environment as Record<string, unknown>
        const environmentId = record.environmentId
        if (typeof environmentId !== 'string' || environmentId === '') continue
        environments.set(environmentId, record)
        let holders = 0
        let anyHidden = false
        for (const id of delivered) {
          const item = model.get(id)
          if (item === undefined || environmentIdOf(item) !== environmentId) continue
          holders += 1
          if (!visibleId(id, owned)) anyHidden = true
        }
        if (holders === 0) break // held for the upsert that introduces its Workspace
        if (anyHidden) yield filteredBaseline(owned)
        else yield { type: 'environment', environment: record }
        break
      }
      case 'environmentRemoved': {
        const environmentId = frame.environmentId
        if (typeof environmentId !== 'string' || environmentId === '') continue
        environments.delete(environmentId)
        // Upstream sends this (opaque env id only) to every caller, because it
        // cannot correlate an env id with a hidden Workspace.
        yield { type: 'environmentRemoved', environmentId }
        break
      }
      default:
        // Unknown frame type: drop it rather than leak an unfiltered shape.
        continue
    }
  }
}
