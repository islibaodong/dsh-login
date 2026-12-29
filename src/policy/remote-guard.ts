/**
 * Per-user isolation guard for the Remote layer (option A, DSH ≥ 0.1.5-alpha.1).
 *
 * Under option A dsh-login no longer takes over the `/api` carrier, so per-user
 * conversation/workspace isolation is enforced where Remote methods are
 * dispatched — the live `ctx.typertGateway` (`invoke({namespace,method,args})`
 * / `stream`). This module wraps that gateway for non-admin users: it rejects
 * admin-only namespaces wholesale, refuses Remote calls a user may not make, and
 * rejects a call whose args address a session/workspace not in the caller's
 * owned set (the `ownership` sidecar). Admin users pass through unfiltered.
 *
 * The caller user and its owned-set are supplied by callbacks; in a real web
 * deployment the deployment maps the invoking agent/session to the dsh-login
 * user (each dsh-login user acts inside their own agent subtree → ownership
 * sidecar). A test supplies deterministic callbacks.
 */
import { USER_ALLOWED } from '../lib/api-filter.ts'

/** The live Remote-invocation request shape (structurally, from typertGateway). */
export interface RemoteInvokeRequest {
  readonly namespace: string
  readonly method: string
  readonly args: Readonly<Record<string, unknown>>
  readonly signal?: AbortSignal
}

/** The slice of the gateway this guard wraps. */
export interface RemoteGateway {
  invoke(request: RemoteInvokeRequest): Promise<unknown>
  stream(request: RemoteInvokeRequest): Promise<AsyncIterable<unknown>>
}

/**
 * The wrapped gateway: the guard's enforcing `invoke`/`stream` plus every other
 * member forwarded from the live gateway. DSH 0.2.0-rc.2 added `hasLiveClient()`
 * to the `TypertGateway` interface (packages/api/gateway, commit 639ed01539-era);
 * a hand-rolled two-method wrapper would go structurally incomplete and break
 * such consumers, so the wrap spreads the gateway and overrides only the two
 * dispatch methods.
 */
export type WrappedRemoteGateway<G extends RemoteGateway = RemoteGateway> = RemoteGateway & Omit<G, keyof RemoteGateway>

/** Per-method identity (set by the caller on first dispatch). */
export interface GuardUser {
  username: string
  isAdmin: boolean
}

/** Resolve the user of the invoking agent/session. Return undefined to deny. */
export type UserResolver = () => GuardUser | undefined

/**
 * Whether an id (session/workspace) is owned by the resolved user. Defaulting to
 * false keeps the guard fail-closed when the deployment has not wired the
 * ownership sidecar lookup.
 */
export type OwnedPredicate = (id: string) => boolean

/** Domains whose every method is admin-only (mirrors the old ADMIN_ONLY_DOMAINS). */
const ADMIN_ONLY_NAMESPACES = new Set([
  'credentials', 'settings', 'agentPresets',
  // DSH 0.1.6-alpha.2: the native plugin manager installs, enables, disables,
  // and removes profile bundles — never reachable by an ordinary user.
  'pluginManager',
  // DSH 0.1.7-alpha.2: the account controller (`namespace: 'account'`) drives
  // the process-wide upstream DeepSeek Platform grant — startSignIn/signOut/
  // cancelSignIn rebind or revoke THE instance's account — and even the read
  // projections (getState/getProfile/getBalance) expose the operator's
  // profile and recharge-wallet balance. Entire namespace is admin-only;
  // ordinary users are denied by default (absent from USER_ALLOWED), this is
  // defense-in-depth, and capabilities.ts mirrors it in the two-segment deny
  // list and the quiet-deny set.
  'account',
  // DSH 0.2.1-alpha.4: the plugin market (`namespace: 'pluginMarket'`) reads
  // and WRITES the instance-wide market index list — `setIndexes` reconfigures
  // which registries every install resolves against — and the same posture as
  // pluginManager applies. Ordinary users are denied by default (absent from
  // USER_ALLOWED), this is defense-in-depth, and capabilities.ts mirrors it in
  // the two-segment deny list and the quiet-deny set.
  'pluginMarket',
  // DSH 0.2.1-rc.2 (dsh-login 0.3.6, issue #4): namespaces the real wire
  // registry carries that the pre-rename allow-list never mentioned. Their
  // methods are admin-only by construction (and already absent from
  // USER_ALLOWED); listing the namespaces keeps this seam explicit so a future
  // USER_ALLOWED edit cannot quietly open host-side code execution
  // (`dynamicCordisRunner` runs plugin code on the host, `claudeCodeMods`
  // toggles host integrations, `pluginInventory` enumerates the host plugin
  // tree, `pluginRegistryProbe` is the plugin manager's probe).
  'pluginInventory', 'pluginRegistryProbe', 'dynamicCordisRunner', 'claudeCodeMods',
])

/**
 * Args fields that may carry a session or workspace id, plus the plural/agent
 * shapes some REMOTE methods use (`sessionIds: [...]`, `agentId`). Every id
 * collected from a present field must be owned before the call is forwarded.
 * The non-exhaustive coverage here is defense-in-depth on top of the primary
 * agent-keyed isolation — a deployment composing the guard MAY extend the set
 * to match its live REMOTE method signatures.
 */
export const GUARDED_ID_FIELDS = [
  'sessionId', 'sessionIds',
  'parentSessionId', 'parentSessionIds',
  'childSessionId', 'childSessionIds',
  'agentId', 'workspaceId', 'beforeSessionId',
  // DSH 0.1.6-alpha.2: the scoped session identity the Gateway's
  // workspaceFileScope lookup resolves for the document-preview surface
  // (`workspaceFiles.*`, `officeToPdf.render`) — carries a SessionId on the
  // wire exactly like `sessionId`.
  'workspaceFileScopeId',
] as const

/**
 * Collect every session/workspace id mentioned by an args value: a scalar
 * string, an array (or nested array) of strings / {id} / {sessionId} / {agentId}
 * records, or a nested {id}/{sessionId}/{agentId} object. Non-id-shaped values
 * contribute nothing (a missing id is not an authorization grant — the owned-set
 * check still fails closed on any id actually present).
 */
export function collectIds(value: unknown): string[] {
  if (typeof value === 'string') return value === '' ? [] : [value]
  if (Array.isArray(value)) return value.flatMap(collectIds)
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>
    for (const key of ['id', 'sessionId', 'sessionIds', 'agentId', 'workspaceId'] as const) {
      const nested = record[key]
      if (nested !== undefined) return collectIds(nested)
    }
    // An array of nested records (e.g. [{id},{id}]) is already caught by the
    // Array branch above; here we also reconcile object values carrying an
    // id under a non-keyed shape by scanning a short id-ish whitelist once.
    for (const [k, v] of Object.entries(record)) {
      if (GUARDED_ID_FIELDS.includes(k as (typeof GUARDED_ID_FIELDS)[number])) {
        return collectIds(v)
      }
    }
  }
  return []
}

/**
 * Collect every {@link GUARDED_ID_FIELDS} id in a wire args record, at any depth.
 *
 * The depth matters: DSH names its Remote parameters, so ids rarely sit at the
 * top level of `args`:
 *
 *     terminal/list    { sessionId }
 *     session/prompt   { request: { sessionId, content } }
 *     session/follow   { request: { address: { kind, sessionId } } }
 *
 * Scanning only the top level finds no id in the last two, and a call without
 * ids passes the ownership check. Any ordinary user who knew a session id could
 * then read, rename and prompt another user's session.
 *
 * A guarded field name inside unrelated nested data is checked as well: that can
 * deny a call too many, never allow one too many.
 *
 * Shared by both guards (this file and seam/dispatch-guard.ts) so they cannot
 * drift apart.
 */
export function guardedIds(args: unknown): string[] {
  if (typeof args !== 'object' || args === null) return []
  return Object.entries(args).flatMap(([key, value]) =>
    (GUARDED_ID_FIELDS as readonly string[]).includes(key) ? collectIds(value) : guardedIds(value))
}

/** A forbidden Remote method, echoing the rejected endpoint. */
function forbidden(namespace: string, method: string): Error {
  return Object.assign(new Error(`dsh-login: forbidden: ${namespace}.${method}`), { code: 'forbidden' })
}

/**
 * Wrap a Remote gateway with per-user isolation.
 * @param gateway - the live `typertGateway` (or a fake in tests).
 * @param resolveUser - returns the invoking user, or undefined to deny.
 * @param owns - ownership test for a session/workspace id; default fail-closed deny.
 * @returns a gateway of the same shape that enforces the guard per call.
 */
export function wrapRemoteGateway<G extends RemoteGateway>(
  gateway: G,
  resolveUser: UserResolver,
  owns: OwnedPredicate = () => false,
): WrappedRemoteGateway<G> {
  const allowed = (user: GuardUser, namespace: string, method: string): boolean => {
    if (user.isAdmin) return true
    if (ADMIN_ONLY_NAMESPACES.has(namespace)) return false
    // Ordinary-user surface expressed per Remote endpoint (mirrors the old
    // RpcMethodMap allow-list, now `namespace.method`).
    return USER_ALLOWED.has(`${namespace}.${method}`)
  }

  const ownershipGuarded = (user: GuardUser, request: RemoteInvokeRequest): boolean => {
    if (user.isAdmin) return true
    return guardedIds(request.args).every(id => owns(id))
  }

  const refuse = (user: GuardUser | undefined, request: RemoteInvokeRequest): boolean =>
    user === undefined || !allowed(user, request.namespace, request.method) || !ownershipGuarded(user, request)

  return {
    // Forward every non-dispatch member of the live gateway unchanged
    // (e.g. DSH 0.2.0-rc.2's `hasLiveClient()`), then override the two
    // dispatch methods with the guarded implementations.
    ...gateway,
    async invoke(request: RemoteInvokeRequest): Promise<unknown> {
      if (refuse(resolveUser(), request)) throw forbidden(request.namespace, request.method)
      return gateway.invoke(request)
    },
    async stream(request: RemoteInvokeRequest): Promise<AsyncIterable<unknown>> {
      if (refuse(resolveUser(), request)) throw forbidden(request.namespace, request.method)
      return gateway.stream(request)
    },
  } as WrappedRemoteGateway<G>
}

export default wrapRemoteGateway

/**
 * Build the Remote-isolation wiring for a real deployment, given the live
 * service accessors. The invoking user is resolved from the current Cordis
 * agent's session id → `OwnershipIndex` → username; an unowned/absent initiator
 * denies (fail-closed). Admin flag comes from the caller, since an admin has no
 * single ownership record.
 *
 * This is the seam-1 glue: `requiresAgents` supplies the current-initiator
 * session id (the deployment wires `ctx.get('agents')` when available), and
 * `ownership.lookup` maps it to a user.
 */
export function createRemoteIsolation(options: {
  /** Current agent's session id (from `ctx.agents.currentInitiator()`), or undefined. */
  currentSessionId: () => string | undefined
  /** The ownership sidecar mapping sessionId → username. */
  ownership: { lookup(sessionId: string): string | undefined }
  /** Admin check for a username (e.g. from the UserStore); defaults to false. */
  isAdmin?: (username: string) => boolean
  /**
   * Identify an admin session without requiring an ownership record: return the
   * admin's username for a session that belongs to an admin, or undefined
   * otherwise. Resolved before the sidecar, so an admin whose session has no
   * ownership record is still let through (admins pass the guard unfiltered).
   * Defaults to undefined (no such sessions) — keep fail-closed.
   */
  isAdminSession?: (sessionId: string) => string | undefined
}): { resolveUser: UserResolver; owns: OwnedPredicate } {
  const resolveUser = (): GuardUser | undefined => {
    const sid = options.currentSessionId()
    if (sid === undefined) return undefined
    // Admin sessions short-circuit the sidecar: an admin has no single
    // ownership record (review #4), so resolve them without requiring one.
    const adminUser = options.isAdminSession?.(sid)
    if (adminUser !== undefined && adminUser !== '') {
      return { username: adminUser, isAdmin: true }
    }
    const username = options.ownership.lookup(sid)
    if (username === undefined || username === '') return undefined
    return { username, isAdmin: options.isAdmin?.(username) ?? false }
  }
  // Ownership is scoped to the resolved user: an id is owned only when the
  // sidecar attributes it to the same username driving this call. Reading
  // `currentSessionId` again per id keeps the caller and the owned set in
  // sync across a chain; an unowned id stays fail-closed. An admin passes
  // (the guard already short-circuits on isAdmin, but keeps the contract here
  // consistent: an admin owns whatever they address).
  const owns: OwnedPredicate = (id) => {
    const user = resolveUser()
    if (user === undefined) return false
    if (user.isAdmin) return true
    return options.ownership.lookup(id) === user.username
  }
  return { resolveUser, owns }
}