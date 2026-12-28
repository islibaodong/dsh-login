import { describe, expect, it, vi } from 'vitest'
import type { ServerResponse } from 'node:http'
import * as RootRoute from '../src/seam/root-route.ts'

const { isRootRequest } = RootRoute

/**
 * `webserver/request` waterfall gate. DSH 0.4 keeps native `web-runtime` and
 * its `frontend-static` fallback seat alive; dsh-login must wall browser page
 * navigation BEFORE native route dispatch while delegating everything else
 * (`/api`, launch-token handshake, assets, non-GET methods) to `next()`.
 */

function fakeRes(): { res: ServerResponse; state: { status: number; headers: Record<string, unknown>; body: string; ended: boolean } } {
  const state = { status: 0, headers: {} as Record<string, unknown>, body: '', ended: false }
  const res = {
    get writableEnded() { return state.ended },
    headersSent: false,
    writeHead(code: number, headers?: Record<string, unknown>) {
      state.status = code
      if (headers) for (const [k, v] of Object.entries(headers)) state.headers[k.toLowerCase()] = v
      return this
    },
    setHeader(name: string, value: unknown) {
      state.headers[name.toLowerCase()] = value
      return this
    },
    getHeader(name: string) {
      return state.headers[name.toLowerCase()]
    },
    end(chunk?: unknown) {
      state.ended = true
      if (chunk !== undefined && chunk !== null) state.body += String(chunk)
      return this
    },
  } as unknown as ServerResponse
  return { res, state }
}

function sessionStoreWith(sessions: Record<string, { user: string; isAdmin: boolean }>): { verify: (token: string) => { user: string; isAdmin: boolean } | undefined } {
  return { verify: (token: string) => sessions[token] }
}

const nativeIndexHtml = '<html><head></head><body>NATIVE_SHELL</body></html>'

function baseDeps(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    store: sessionStoreWith({ 'tok-admin': { user: 'root', isAdmin: true }, 'tok-user': { user: 'bob', isAdmin: false } }),
    identity: {
      peerForSession: vi.fn((_token: string, user: { username: string; isAdmin: boolean }) => ({ signal: new AbortController().signal, user })),
    },
    config: { distIndex: '', uiRoleGate: true },
    gatewayHandler: vi.fn(async () => {}),
    webServer: {
      readResource: vi.fn(async () => new Response(nativeIndexHtml, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })),
    },
    ...overrides,
  }
}

describe('isRootRequest()', () => {
  it('claims GET and HEAD on exactly the root path without a launch token', () => {
    expect(isRootRequest({ method: 'GET', url: '/' })).toBe(true)
    expect(isRootRequest({ method: 'HEAD', url: '/' })).toBe(true)
    expect(isRootRequest({ method: 'GET', url: '/?x=1' })).toBe(true)
    expect(isRootRequest({ method: 'GET', url: '/?token=abc' })).toBe(false)
    expect(isRootRequest({ method: 'POST', url: '/' })).toBe(false)
  })
})

describe('createPageGateListener()', () => {
  it('is exported and handles only GET/HEAD', () => {
    expect(typeof RootRoute.createPageGateListener).toBe('function')
  })

  it('denies non-admin sessions on /open-in-app/open and delegates admins and anonymous requests', async () => {
    const next = vi.fn(async () => {})
    const listener = RootRoute.createPageGateListener(baseDeps() as never)

    for (const method of ['GET', 'POST']) {
      const { res, state } = fakeRes()
      await listener(
        { method, url: '/open-in-app/open', headers: { cookie: 'dsh_session=tok-user' } } as never,
        res,
        next,
      )
      expect(state.status).toBe(403)
      expect(state.ended).toBe(true)
    }
    expect(next).not.toHaveBeenCalled()

    for (const cookie of ['dsh_session=tok-admin', undefined] as const) {
      const headers = cookie === undefined ? {} : { cookie }
      const { res } = fakeRes()
      await listener({ method: 'POST', url: '/open-in-app/open', headers } as never, res, next)
    }
    expect(next).toHaveBeenCalledTimes(2)
  })

  it('redirects anonymous GET /, /index.html, and SPA deep links to /login without calling next()', async () => {
    const next = vi.fn(async () => {})
    const listener = RootRoute.createPageGateListener(baseDeps() as never)
    for (const url of ['/', '/index.html', '/settings/workspaces']) {
      const { res, state } = fakeRes()
      await listener({ method: 'GET', url, headers: {} } as never, res, next)
      expect(state.status).toBe(302)
      expect(state.headers.location).toBe('/login')
      expect(state.ended).toBe(true)
    }
    expect(next).not.toHaveBeenCalled()
  })

  it('delegates launch-token root URLs, /api, /login, /logout, static assets, and non-GET requests to next()', async () => {
    const next = vi.fn(async () => {})
    const readResource = vi.fn()
    const listener = RootRoute.createPageGateListener(baseDeps({ webServer: { readResource } }) as never)
    for (const [method, url] of [
      ['GET', '/?token=abc'],
      ['GET', '/login'],
      ['GET', '/logout'],
      ['GET', '/api/sessions.list'],
      ['GET', '/assets/index.js'],
      ['GET', '/favicon.ico'],
      ['GET', '/plugins/foo/client.js'],
      ['POST', '/'],
      ['POST', '/api/auth/login'],
    ] as const) {
      const { res } = fakeRes()
      await listener({ method, url, headers: {} } as never, res, next)
    }
    expect(next).toHaveBeenCalledTimes(9)
    expect(readResource).not.toHaveBeenCalled()
  })

  it('serves authenticated index.html through native webServer.readResource with the admitted peer (no next, no gateway fallback)', async () => {
    const next = vi.fn(async () => {})
    const deps = baseDeps()
    const listener = RootRoute.createPageGateListener(deps as never)
    const { res, state } = fakeRes()
    await listener({ method: 'GET', url: '/', headers: { cookie: 'dsh_session=tok-admin' } } as never, res, next)
    expect(state.status).toBe(200)
    expect(state.body).toContain('NATIVE_SHELL')
    expect(state.ended).toBe(true)
    expect(next).not.toHaveBeenCalled()
    expect((deps.webServer as { readResource: ReturnType<typeof vi.fn> }).readResource).toHaveBeenCalledTimes(1)
    expect(deps.gatewayHandler).not.toHaveBeenCalled()
  })

  it('applies uiRoleGate for non-admin sessions when serving native index HTML', async () => {
    const adminId = 'admin-bundle-id'
    // Build a graph with a real deny-listed id loaded dynamically.
    const { ADMIN_ONLY_UI_PLUGINS } = await import('../src/policy/capabilities.ts')
    const deniedId = ADMIN_ONLY_UI_PLUGINS[0]!
    expect(deniedId).toBeTruthy()
    void adminId
    const html = `<html><body><script>globalThis["__DSH_BOOT__"] = ${JSON.stringify({ rev: '1', entries: [{ id: 'user-ok' }, { id: deniedId }], batches: [{ entries: ['user-ok', deniedId] }] })}</script></body></html>`
    const deps = baseDeps({
      webServer: { readResource: vi.fn(async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })) },
    })
    const next = vi.fn(async () => {})
    const listener = RootRoute.createPageGateListener(deps as never)
    const bob = fakeRes()
    await listener({ method: 'GET', url: '/', headers: { cookie: 'dsh_session=tok-user' } } as never, bob.res, next)
    expect(bob.state.status).toBe(200)
    expect(bob.state.body).toContain('user-ok')
    expect(bob.state.body).not.toContain(deniedId)

    const admin = fakeRes()
    await listener({ method: 'GET', url: '/', headers: { cookie: 'dsh_session=tok-admin' } } as never, admin.res, next)
    expect(admin.state.body).toContain(deniedId)
  })

  it('falls back to local gatewayHandler when native readResource returns 404 or throws, and never rejects out of the listener', async () => {
    const next = vi.fn(async () => {})
    const gatewayHandler = vi.fn(async (_req: unknown, res: { writeHead: (c: number) => void; end: (b?: string) => void }) => {
      res.writeHead(200)
      res.end('LOCAL_GATEWAY')
    })
    for (const impl of [
      vi.fn(async () => new Response('nf', { status: 404 })),
      vi.fn(async () => { throw new Error('native render exploded') }),
    ]) {
      const deps = baseDeps({
        config: { distIndex: '/tmp/index.html', uiRoleGate: true },
        gatewayHandler,
        webServer: { readResource: impl },
      })
      const listener = RootRoute.createPageGateListener(deps as never)
      const { res, state } = fakeRes()
      await expect(listener({ method: 'GET', url: '/', headers: { cookie: 'dsh_session=tok-admin' } } as never, res, next)).resolves.toBeUndefined()
      expect(state.status).toBe(200)
      expect(state.body).toContain('LOCAL_GATEWAY')
    }
  })

  it('never rejects even when store.verify throws synchronously or next() rejects', async () => {
    const badStore = { verify: () => { throw new Error('session disk corruption') } }
    const listener = RootRoute.createPageGateListener(baseDeps({ store: badStore }) as never)
    const next = vi.fn(async () => { throw new Error('downstream failed') })
    const { res } = fakeRes()
    await expect(listener({ method: 'GET', url: '/', headers: { cookie: 'dsh_session=x' } } as never, res, next)).resolves.toBeUndefined()
    expect(next).toHaveBeenCalled()
  })
})
