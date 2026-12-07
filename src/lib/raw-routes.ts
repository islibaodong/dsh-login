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
 * Deliberately not listed yet: the GET raw routes (`/api/file`, the plugin
 * detail-file routes, session-log exports, ui-deliverables read paths). The
 * wall currently only enforces identity on POSTs (`/api` GETs ride the
 * upstream Host/Origin fence), so adding a GET rule here would be inert;
 * their ownership/authorization model needs its own audit. Only the upload
 * route is required to close issue #13, so the table starts there.
 */

/** How the wall learns which resource a raw request would touch. */
export type RawRouteOwnership = 'sessionId-query'

export interface RawRouteRule {
  /** The exact HTTP method the route serves (as Node spells it). */
  readonly method: 'POST'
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
    method: 'POST',
    path: '/api/session/uploadFileBinary',
    ownership: 'sessionId-query',
  },
]

export interface RawRouteMatch {
  readonly rule: RawRouteRule
  /** The session id named by the request, when the rule names one. */
  readonly sessionId: string | undefined
}

/**
 * Match an `/api` request URL against {@link RAW_ROUTES}. The pathname is
 * compared exactly (no percent-decoding): a spelled-differently upload URL is
 * not this route and stays denied by the wire allow-list. A query parameter
 * that is absent or empty yields `sessionId: undefined` — callers must treat
 * that as "cannot prove ownership", never as "no check needed".
 */
export function matchRawRoute(url: string | undefined, method: string | undefined): RawRouteMatch | undefined {
  if (url === undefined || method === undefined) return undefined
  let parsed: URL
  try {
    parsed = new URL(url, 'http://dsh-login.invalid/')
  } catch {
    return undefined
  }
  const rule = RAW_ROUTES.find(candidate => candidate.method === method.toUpperCase() && candidate.path === parsed.pathname)
  if (rule === undefined) return undefined
  const rawSessionId = rule.ownership === 'sessionId-query' ? parsed.searchParams.get('sessionId') : null
  return {
    rule,
    sessionId: rawSessionId === null || rawSessionId === '' ? undefined : rawSessionId,
  }
}
