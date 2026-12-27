/**
 * Raw (non-RPC) `/api` routes that an ordinary dsh-login user must be able to
 * reach, each with the resource whose ownership admits it (issue #13).
 *
 * Most `/api` traffic is the Remote wire: a POST whose pathname is the dotted
 * method (`/api/session.create`), whose body is a `client-request` envelope,
 * and whose authorization therefore reduces to an allow-list lookup. The
 * endpoints below are different — the pathname is a constant the plugin
 * registered on the Connection fetch registry (never a method name), the
 * arguments ride the URL/stream, and the request body is raw bytes with no
 * rpcId. Two consequences the wall has to encode explicitly:
 *
 * 1. `USER_ALLOWED` cannot describe them. It is keyed by wire method and must
 *    mirror `enumerateWireSurface()` exactly (`wire-surface.spec.ts`); adding a
 *    raw pathname there would both break that invariant and make the stale-
 *    allow-list diagnostic in index.ts fire with a misleading rename warning.
 * 2. The upstream handler does not check ownership. `handleFileUploadHttp`
 *    (`@deepseek-ai/dsh-client-file-upload`) resolves `sessionId` from the
 *    query and hands it to `ctx.agents`/the registered agent resolver, so any
 *    authenticated caller could write into any session. For a raw route the
 *    bridge has no per-request ownership seam, so the wall is the only place
 *    that can enforce it — and it must, before the request reaches `next()`.
 *
 * The browser half of issue #13 is real: `FileUploadRuntime.upload()` uses the
 * binary POST (not the `fileUploads.upload` RPC) for every non-`Uint8Array`
 * payload — i.e. every normal file picker upload — because the wire cannot
 * stream. Granting `fileUploads.upload` alone could never fix it.
 *
 * Upstream's exact `connection.fetch.register` routes bypass the Remote
 * gateway's per-method checks: `createSharedFetchHandler` only verifies that
 * the peer is a principal (`owner`), and every dsh-login user is an owner.
 * The bridge wall is therefore the only per-user authorization point for
 * raw routes on every HTTP method:
 *
 * - `RAW_ROUTES` lists raw routes ordinary users MAY call, each gated by
 *   `sessionId` ownership (`uploadFileBinary` POSTs; `session.export` and
 *   `session.markdown` GET/HEADs — upstream reads the full stored transcript
 *   by `?sessionId=` without checking ownership).
 * - `ADMIN_ONLY_RAW_PATHS` lists raw routes belonging to the host's operator
 *   surface (host desktop app launch, deliverables host-open, chat-import
 *   operator account, plugin detail docs, experimental inspector, LiveShare
 *   owner sign-in): ordinary users are denied on every method. Listing the
 *   POST ones here also keeps them from tripping `onUnknownMethod`'s
 *   "upstream renamed" warning (their pathnames are not wire methods).
 * - Other non-POST `/api` requests (notably `/api/file?path=…` media preview)
 *   pass for logged-in users: `/api/file` reads arbitrary host paths by
 *   upstream design, a capability ordinary users already hold through
 *   `terminal.*` and `directoryPicker.*` in `USER_ALLOWED`.
 */

/** How the wall learns which resource a raw request would touch. */
export type RawRouteOwnership = 'sessionId-query'

export interface RawRouteRule {
  /** The exact HTTP methods the route serves (Node spelling, e.g. `POST`, `GET`). */
  readonly methods: readonly string[]
  /** The exact pathname under the `/api` carrier. */
  readonly path: string
  /**
   * `'sessionId-query'`: the caller must own the session named by the
   * `sessionId` URL query parameter.
   */
  readonly ownership: RawRouteOwnership
}

/**
 * Raw routes admitted to ordinary users. Every entry is checked against
 * `sessionId` ownership before the bridge runs; nothing is admitted merely
 * because it is listed here. Keep this table and `WIRE_SURFACE` disjoint
 * (`wire-surface.spec.ts` asserts it).
 */
export const RAW_ROUTES: readonly RawRouteRule[] = [
  {
    methods: ['POST'],
    path: '/api/session/uploadFileBinary',
    ownership: 'sessionId-query',
  },
  {
    methods: ['GET', 'HEAD'],
    path: '/api/session.export',
    ownership: 'sessionId-query',
  },
  {
    methods: ['GET', 'HEAD'],
    path: '/api/session.markdown',
    ownership: 'sessionId-query',
  },
]

/**
 * Raw `/api` pathnames restricted to administrators on every HTTP method.
 * Ordinary users never reach these handlers; admins are unaffected.
 */
export const ADMIN_ONLY_RAW_PATHS: ReadonlySet<string> = new Set([
  // ui-deliverables: host desktop app / deliverable summary surfaces
  '/api/present.host', '/api/present.open',
  '/api/changes.summary', '/api/changes.open', '/api/changes.diff',
  // chat archive import (operator DeepSeek account data)
  '/api/deepseek-chat-import/archive', '/api/deepseek-chat-import/account',
  // bundle/market detail documents and images
  '/api/plugin-manager/detail-file', '/api/plugin-market/detail-file',
  // experimental inspector bootstrap (CDP debugging on the host)
  '/api/experimental-inspector/bootstrap',
  // LiveShare host-owner credential and sign-in flow
  '/api/liveshare.ownerCredential', '/api/liveshare.ownerLoginStart',
  '/api/liveshare.ownerLoginCancel', '/api/liveshare.ownerLoginStatus',
])

/** Exact pathname of an `/api` request URL (no percent-decoding). */
export function rawPathname(url: string | undefined): string | undefined {
  if (url === undefined) return undefined
  try {
    return new URL(url, 'http://dsh-login.invalid/').pathname
  } catch {
    return undefined
  }
}

export interface RawRouteMatch {
  readonly rule: RawRouteRule
  /** The session id named by the request, when the rule names one. */
  readonly sessionId: string | undefined
}

/**
 * Match an `/api` request URL against {@link RAW_ROUTES}. The pathname is
 * compared exactly (no percent-decoding): a spelled-differently upload URL is
 * not this route. A query parameter that is absent or empty yields
 * `sessionId: undefined` — callers must treat that as "cannot prove ownership",
 * never as "no check needed".
 */
export function matchRawRoute(url: string | undefined, method: string | undefined): RawRouteMatch | undefined {
  if (url === undefined || method === undefined) return undefined
  const pathname = rawPathname(url)
  if (pathname === undefined) return undefined
  const rule = RAW_ROUTES.find(candidate => candidate.methods.includes(method.toUpperCase()) && candidate.path === pathname)
  if (rule === undefined) return undefined
  const rawSessionId = rule.ownership === 'sessionId-query'
    ? new URL(url, 'http://dsh-login.invalid/').searchParams.get('sessionId')
    : null
  return {
    rule,
    sessionId: rawSessionId === null || rawSessionId === '' ? undefined : rawSessionId,
  }
}
