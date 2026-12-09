import { timingSafeEqual } from 'node:crypto'

/** The HTTP cookie name carrying the session token. */
export const COOKIE_NAME = 'dsh_session'

/**
 * Constant-time password comparison. Returns false for empty input or
 * different-length strings without touching the timing of the comparison.
 */
export function verifyPassword(input: string, expected: string): boolean {
  if (input.length === 0 || input.length !== expected.length) return false
  const a = Buffer.from(input)
  const b = Buffer.from(expected)
  return timingSafeEqual(a, b)
}

/**
 * Parse the session token from a Cookie header value.
 * Returns undefined when the header is missing or the cookie is absent.
 */
export function extractSessionToken(cookieHeader: string | undefined): string | undefined {
  if (cookieHeader === undefined) return undefined
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim()
    if (trimmed.startsWith(`${COOKIE_NAME}=`)) {
      return trimmed.slice(COOKIE_NAME.length + 1)
    }
  }
  return undefined
}

/**
 * Build a Set-Cookie header value that sets the session token.
 *
 * `SameSite=Lax`, not `Strict` (issue #14): a `window.open()` from another
 * origin makes the popup's first request a cross-site **top-level**
 * navigation, where Strict withholds the cookie and the popup lands on
 * `/login` even though the browser holds a live session. Lax still withholds
 * the cookie from cross-site POSTs and embedded subrequests; the only
 * state-changing GET (`/logout`) rejects `Sec-Fetch-Site: cross-site` itself
 * (src/http/login-api.ts).
 */
export function buildCookieHeader(token: string, ttlSeconds: number): string {
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${String(ttlSeconds)}`
}

/** Build a Set-Cookie header value that clears the session token. */
export function buildClearCookieHeader(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
}
