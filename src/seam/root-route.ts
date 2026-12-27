import type { IncomingMessage, ServerResponse } from 'node:http'
import { extractSessionToken } from '../lib/auth.ts'
import { applyUiGate } from '../policy/ui-gate.ts'

/** The gateway's response-owning handler shape the root hook reuses. */
export type RootGateway = (request: IncomingMessage, response: ServerResponse) => Promise<void>

/** Dispatch to the next `webserver/request` listener, or the matched route. */
export type RootNext = () => Promise<void>

/**
 * Whether a request is the bare SPA root this hook must answer.
 */
export function isRootRequest(request: { method?: string; url?: string }): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false
  const url = new URL(request.url ?? '/', 'http://dsh.invalid')
  if (url.pathname !== '/') return false
  return url.searchParams.get('token') === null
}

/**
 * Legacy root-only listener (kept exported for composition callers/tests).
 */
export function createRootRouteListener(gateway: RootGateway): (
  request: IncomingMessage,
  response: ServerResponse,
  next: RootNext,
) => Promise<void> {
  return async (request, response, next) => {
    if (!isRootRequest(request)) {
      await next()
      return
    }
    await gateway(request, response)
  }
}

export interface PageGateSessionStore {
  verify(token: string): { user: string; isAdmin: boolean } | undefined
}

export interface PageGateIdentity {
  peerForSession(token: string, user: { username: string; isAdmin: boolean }): unknown
}

export interface PageGateWebServer {
  readResource?(request: Request, peer: never): Promise<Response>
}

export interface PageGateDeps {
  store: PageGateSessionStore
  identity: PageGateIdentity
  config: { distIndex: string; uiRoleGate: boolean }
  gatewayHandler: (request: IncomingMessage, response: ServerResponse) => Promise<void> | void
  webServer?: PageGateWebServer
  logger?: { warn?(message: string): void }
}

/** Native routes and transport paths the gate always passes to `next()`. */
function isDelegatedPath(pathname: string): boolean {
  if (pathname === '/api' || pathname.startsWith('/api/')) return true
  if (pathname === '/login' || pathname === '/logout' || pathname === '/connect') return true
  return false
}

/** Static assets, bundles, Vite paths and well-known files delegate to native routes. */
function isAssetLike(pathname: string): boolean {
  const lower = pathname.toLowerCase()
  for (const prefix of ['/assets/', '/plugins/', '/node_modules/', '/@vite/', '/@fs/', '/@id/', '/.well-known/']) {
    if (lower.startsWith(prefix)) return true
  }
  const last = lower.slice(lower.lastIndexOf('/') + 1)
  const dot = last.lastIndexOf('.')
  if (dot <= 0) return false
  return last.slice(dot) !== '.html'
}

const SKIPPED_RESPONSE_HEADERS = new Set(['connection', 'transfer-encoding', 'content-length', 'keep-alive'])

async function writeFetchResponse(
  request: IncomingMessage,
  response: ServerResponse,
  native: globalThis.Response,
  gateUi: boolean,
): Promise<void> {
  native.headers.forEach((value, key) => {
    if (!SKIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) response.setHeader(key, value)
  })
  const isHead = request.method === 'HEAD'
  const contentType = native.headers.get('content-type') ?? ''
  let body: string | undefined
  if (!isHead) {
    body = await native.text()
    if (gateUi && contentType.includes('text/html')) body = applyUiGate(body)
  }
  response.writeHead(native.status)
  response.end(body)
}

/**
 * Create the `webserver/request` page gate. Sits BEFORE named-route and
 * fallback dispatch so dsh-login never needs to own `registerFallback` or
 * disable `web-runtime`:
 *
 * - anonymous GET/HEAD page navigations (without `?token=`) → 302 `/login`;
 * - native transport/assets (`/api`, `/assets`, `/plugins`, static files,
 *   `/?token=...`, `/login`, `/logout`, `/connect`) and non-GET/HEAD → `next()`;
 * - authenticated `/` or `/index.html` → native `webServer.readResource` when
 *   available (preserving frontend-static `<base>`, `renderIndex` injections
 *   and `frontend-static` behaviour, with `uiRoleGate` applied for non-admins),
 *   falling back to local `gatewayHandler` in minimal compositions.
 *
 * NEVER throws or rejects out of the listener: any unexpected failure falls
 * through to `next()` when the response is still open.
 */
export function createPageGateListener(deps: PageGateDeps): (
  request: IncomingMessage,
  response: ServerResponse,
  next: RootNext,
) => Promise<void> {
  return async (request, response, next) => {
    const safeNext = async (): Promise<void> => {
      try {
        await next()
      } catch {
        // A downstream route failure belongs to the host; never escape upward.
      }
    }
    try {
      // Outside `/api`, `/open-in-app/open` launches host desktop applications
      // (packages/host/open-in-app) and bypasses `connection/request`; keep it
      // admin-only for dsh-login users (upstream desktopFiles.* is admin-only).
      if (new URL(request.url ?? '/', 'http://dsh.invalid').pathname === '/open-in-app/open') {
        const token = extractSessionToken(request.headers.cookie)
        const session = token === undefined ? undefined : deps.store.verify(token)
        if (session !== undefined && !session.isAdmin) {
          response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' })
          response.end('forbidden')
          return
        }
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        await safeNext()
        return
      }
      const url = new URL(request.url ?? '/', 'http://dsh.invalid')
      const pathname = url.pathname
      if (isDelegatedPath(pathname) || url.searchParams.get('token') !== null || isAssetLike(pathname)) {
        await safeNext()
        return
      }

      const token = extractSessionToken(request.headers.cookie)
      const session = token === undefined ? undefined : deps.store.verify(token)
      if (session === undefined || token === undefined) {
        response.writeHead(302, { Location: '/login', 'Cache-Control': 'no-store' })
        response.end()
        return
      }

      const isRootLike = pathname === '/' || pathname === '/index.html'
      if (!isRootLike) {
        await safeNext()
        return
      }

      if (typeof deps.webServer?.readResource === 'function') {
        let pagePeer: unknown
        try {
          pagePeer = deps.identity.peerForSession(token, { username: session.user, isAdmin: session.isAdmin })
        } catch {
          pagePeer = undefined
        }
        if (pagePeer !== undefined) {
          const nativeResponse = await readNativeIndex(deps, request, url, pagePeer)
          if (nativeResponse !== undefined && nativeResponse.status === 200) {
            await writeFetchResponse(request, response, nativeResponse, deps.config.uiRoleGate && !session.isAdmin)
            return
          }
        }
      }

      if (deps.config.distIndex !== '') {
        try {
          await deps.gatewayHandler(request, response)
          return
        } catch {
          if (!response.writableEnded) await safeNext()
          return
        }
      }
      await safeNext()
    } catch (error) {
      try {
        deps.logger?.warn?.(`dsh-login: page gate degraded to native dispatch: ${String(error)}`)
      } catch {
        // Ignore logging errors.
      }
      if (!response.writableEnded) await safeNext()
    }
  }
}

async function readNativeIndex(
  deps: PageGateDeps,
  request: IncomingMessage,
  url: URL,
  pagePeer: unknown,
): Promise<globalThis.Response | undefined> {
  try {
    const headers = new Headers()
    for (const [name, value] of Object.entries(request.headers)) {
      for (const item of typeof value === 'string' ? [value] : value ?? []) headers.append(name, item)
    }
    const target = new URL('/index.html', url.origin)
    return await deps.webServer!.readResource!(new Request(target, { method: request.method ?? 'GET', headers }), pagePeer as never)
  } catch {
    return undefined
  }
}
