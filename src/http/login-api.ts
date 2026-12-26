/**
 * Login/logout/setup API handlers for the multi-user flow.
 *
 * Login parses `{username, password}` and verifies against the UserStore
 * (scrypt hashes in the DSH credentials system). Setup is gated on
 * `users.isEmpty()` and creates the forced-admin first account, logging it
 * in immediately. The old single-password credential flow (announce +
 * credentials-storage helpers) was removed with the multi-user switch —
 * the old `password` config key remains configured but unused by these
 * handlers (it now only namespaces the `_USERS` credential ref).
 */
import type { ServerResponse, IncomingMessage } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { SessionStore } from '../state/session.ts'
import { CredentialStorageError, UsersAlreadyExistError, type UserStore } from '../state/users.ts'
import type { TrustedHosts } from '../state/hosts.ts'
import { readBody, sendJson } from '../lib/http-json.ts'
import { buildCookieHeader, buildClearCookieHeader, extractSessionToken } from '../lib/auth.ts'

/**
 * True for a request the browser marks as initiated by another site.
 * `Sec-Fetch-Site` is browser-set and absent on older clients (then the
 * request is treated as same-origin, preserving the pre-Lax behaviour).
 */
function isCrossSiteRequest(req: IncomingMessage): boolean {
  return req.headers['sec-fetch-site'] === 'cross-site'
}

/** Shared dependencies for the login/setup handlers. */
export interface LoginDeps {
  users: UserStore
  store: SessionStore
  /** Session lifetime in seconds; stamped onto the Set-Cookie Max-Age. */
  sessionTtl: number
  /** TrustedHosts registry; a successful login/setup auto-learns the Host. Optional for back-compat; learning is skipped when absent. */
  hosts?: TrustedHosts
  /** Whether auto-learning a successful login's Host is enabled (config.autoTrustHosts). */
  autoTrust?: boolean
}

/** Parse and validate a `{username, password}` JSON body; null on bad input. */
async function parseCredentials(req: IncomingMessage): Promise<{ username: string; password: string } | null> {
  let body: string
  try {
    body = await readBody(req)
  } catch {
    return null
  }
  let parsed: { username?: unknown; password?: unknown }
  try {
    parsed = JSON.parse(body) as { username?: unknown; password?: unknown }
  } catch {
    return null
  }
  if (typeof parsed.username !== 'string' || typeof parsed.password !== 'string') return null
  return { username: parsed.username, password: parsed.password }
}

/** Best-effort: learn the request Host into the trusted registry. */
function learnRequestHost(req: IncomingMessage, hosts: TrustedHosts): void {
  const host = req.headers.host
  if (typeof host === 'string' && host.length > 0) hosts.learn(host)
}

/**
 * Create the POST /api/auth/login handler. Verifies `{username, password}`
 * against the UserStore and, on match, creates a session and sets the
 * cookie. 401 on invalid credentials; 500 while no user exists (setup mode).
 */
export function createLoginHandler(deps: LoginDeps): WebRoute['handler'] {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const creds = await parseCredentials(req)
    if (creds === null) {
      sendJson(res, 400, { error: 'bad request' })
      return
    }
    let isEmpty: boolean
    try {
      isEmpty = await deps.users.isEmpty()
    } catch {
      sendJson(res, 503, { error: 'user store unavailable' })
      return
    }
    if (isEmpty) {
      sendJson(res, 500, { error: 'no users configured' })
      return
    }
    let record
    try {
      record = await deps.users.verify(creds.username, creds.password)
    } catch {
      sendJson(res, 503, { error: 'user store unavailable' })
      return
    }
    if (record === undefined) {
      sendJson(res, 401, { error: 'invalid credentials' })
      return
    }
    // Best-effort audit stamp (shown in 设置-用户管理): never fail a
    // verified login over it.
    await deps.users.touchLastLogin(record.username).catch(() => {})
    const session = deps.store.create(record.username, record.isAdmin)
    if (deps.autoTrust === true && deps.hosts !== undefined) learnRequestHost(req, deps.hosts)
    res.setHeader('Set-Cookie', buildCookieHeader(session.token, deps.sessionTtl))
    sendJson(res, 200, { ok: true })
  }
}

/**
 * Create the POST /api/auth/logout handler. Revokes the session (if present)
 * and clears the cookie.
 */
export function createLogoutHandler(store: SessionStore): WebRoute['handler'] {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const token = extractSessionToken(req.headers.cookie)
    if (token !== undefined) store.revoke(token)
    res.setHeader('Set-Cookie', buildClearCookieHeader())
    res.writeHead(200)
    res.end()
  }
}

/**
 * Create the GET /logout handler: revoke the session (if present), clear
 * the cookie, and redirect to /login. A convenience twin of the POST route
 * so a plain link can log the user out.
 *
 * Cross-site top-level navigations are refused (403, no revocation): with
 * `SameSite=Lax` the cookie rides them, so without this guard any website
 * could log a visitor out (logout CSRF). The plugin's own link is
 * same-origin and keeps working.
 */
export function createLogoutRedirectHandler(store: SessionStore): WebRoute['handler'] {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (isCrossSiteRequest(req)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('cross-site logout blocked')
      return
    }
    const token = extractSessionToken(req.headers.cookie)
    if (token !== undefined) store.revoke(token)
    res.setHeader('Set-Cookie', buildClearCookieHeader())
    res.writeHead(302, { Location: '/login' })
    res.end()
  }
}

/**
 * Create the POST /api/auth/setup handler. Only callable while no user
 * exists (first-time setup): creates the forced-admin account and logs it
 * in. Returns 403 once any user exists.
 */
export function createSetupHandler(deps: LoginDeps): WebRoute['handler'] {
  return async (req: IncomingMessage, res: ServerResponse) => {
    // Security gate: only allow setup while the user store is verifiably empty.
    // A store read/parse failure fails CLOSED (503), never into first-time setup.
    let isEmpty: boolean
    try {
      isEmpty = await deps.users.isEmpty()
    } catch {
      sendJson(res, 503, { error: 'user store unavailable' })
      return
    }
    if (!isEmpty) {
      sendJson(res, 403, { error: 'users already exist' })
      return
    }
    const creds = await parseCredentials(req)
    if (creds === null || creds.password.length === 0) {
      sendJson(res, 400, { error: 'bad request' })
      return
    }
    let record
    try {
      // First account is always the forced admin; emptiness re-checked in lock.
      record = await deps.users.createFirstAdmin(creds.username, creds.password)
    } catch (error) {
      if (error instanceof UsersAlreadyExistError) {
        sendJson(res, 403, { error: 'users already exist' })
      } else if (error instanceof CredentialStorageError) {
        sendJson(res, 503, { error: 'user store unavailable' })
      } else {
        sendJson(res, 400, { error: 'bad request' })
      }
      return
    }
    // First-time setup both creates the forced-admin account and signs it
    // in, so its last-login stamp starts at creation.
    await deps.users.touchLastLogin(record.username).catch(() => {})
    const session = deps.store.create(record.username, record.isAdmin)
    if (deps.autoTrust === true && deps.hosts !== undefined) learnRequestHost(req, deps.hosts)
    res.setHeader('Set-Cookie', buildCookieHeader(session.token, deps.sessionTtl))
    sendJson(res, 200, { ok: true })
  }
}
