import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import Include from '@deepseek-ai/cordis-plugin-include'
import HttpServer from '@deepseek-ai/dsh-host-webserver'
import * as Connection from '@deepseek-ai/dsh-client-connection'
import * as FrontendStatic from '@deepseek-ai/dsh-host-frontend-static'
import { ADMIN_ONLY_UI_PLUGINS } from '../src/policy/capabilities.ts'
import { MemoryCredentials } from './memory-credentials.ts'
import * as DshLogin from '../src/index.ts'

let root: string | undefined
let context: Context | undefined

afterEach(async () => {
  await context?.fiber.dispose()
  context = undefined
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

interface BootResult {
  ctx: Context
  port: number
  loginFiber: { dispose: () => Promise<unknown> }
  sentinelWebApp: { getAdvertisedUrl: () => string }
  adminUiId: string
}

/**
 * Boots the REAL native stack the way DSH's `web-app` bundle does:
 * webserver + native connection + native frontend-static (which claims the
 * fallback seat and provides index rendering), with a pre-existing `webApp`
 * standing in for native web-runtime's `webApp` service. dsh-login is mounted
 * afterwards with `distIndex: ''` so any HTML it serves can only have come
 * from the native rendering pipeline.
 */
async function bootNative(): Promise<BootResult> {
  root = await mkdtemp(join(tmpdir(), 'dsh-login-native-'))
  const dist = join(root, 'dist')
  await mkdir(join(dist, 'assets'), { recursive: true })
  const adminUiId = ADMIN_ONLY_UI_PLUGINS[0]!
  const graph = JSON.stringify({
    rev: 'native-1',
    entries: [{ id: 'user-bundle' }, { id: adminUiId }],
    batches: [{ entries: ['user-bundle', adminUiId] }],
  }).replace(/</g, '\\u003c')
  await writeFile(
    join(dist, 'index.html'),
    `<html><head></head><body><div id="native-root">native-shell</div><script>globalThis["__DSH_BOOT__"] = ${graph}</script></body></html>`,
  )
  await writeFile(join(dist, 'assets', 'app.js'), 'console.log("native-asset")')
  const configPath = join(root, 'cordis.yml')
  await writeFile(configPath, [
    "- name: '@deepseek-ai/dsh-host-webserver'",
    '  config:',
    "    host: '127.0.0.1'",
    '    port: 0',
    '- id: connection',
    "  name: '@deepseek-ai/dsh-client-connection'",
    '  config:',
    '    trustedHosts: []',
    '- id: frontend-static',
    "  name: '@deepseek-ai/dsh-host-frontend-static'",
    '  config:',
    `    distIndex: '${join(dist, 'index.html')}'`,
    '',
  ].join('\n'))
  context = new Context()
  context.baseUrl = pathToFileURL(root).href + '/'
  await context.plugin(Loader)
  context.loader.builtins.include = Include
  const modules = new Map<string, unknown>([
    ['@deepseek-ai/dsh-host-webserver', HttpServer],
    ['@deepseek-ai/dsh-client-connection', Connection],
    ['@deepseek-ai/dsh-host-frontend-static', FrontendStatic],
  ])
  context.loader.internal = {
    version: 'v2',
    async import(specifier: string) {
      if (!modules.has(specifier)) throw new Error(`unexpected import: ${specifier}`)
      return modules.get(specifier)
    },
  } as unknown as NonNullable<typeof context.loader.internal>
  await context.loader.create({ name: 'cordis:include', config: { path: pathToFileURL(configPath).href } })
  await context.loader.await()
  await context.plugin(MemoryCredentials)

  const sentinelWebApp = { getAdvertisedUrl: () => `http://127.0.0.1:${String(context!.webServer.port)}` }
  context.provide('webApp', sentinelWebApp)

  // Cordis 4.3.1-alpha.3 makes a Fiber thenable: awaiting it resolves to the
  // plugin instance (or undefined for an object-shaped plugin), not the Fiber.
  // Keep the Fiber while awaiting activation so this test can later exercise
  // its real dispose() path.
  const loginFiber = context.plugin(DshLogin, {
    password: 'DSH_LOGIN_PASSWORD',
    distIndex: '',
    dataDir: join(root, 'data'),
    sessionTtl: 3600,
    enabled: true,
    takeOverWebRuntime: false,
    uiRoleGate: true,
    defaultWorkspace: false,
  })
  await loginFiber

  return {
    ctx: context,
    port: context.webServer.port,
    loginFiber: loginFiber as unknown as { dispose: () => Promise<unknown> },
    sentinelWebApp,
    adminUiId,
  }
}

async function get(port: number, path: string, cookie?: string): Promise<{ status: number; body: string; headers: Headers }> {
  const headers: Record<string, string> = {}
  if (cookie !== undefined) headers.Cookie = cookie
  const res = await fetch(`http://127.0.0.1:${String(port)}${path}`, { headers, redirect: 'manual' })
  return { status: res.status, body: await res.text(), headers: res.headers }
}

async function post(port: number, path: string, body: unknown, cookie?: string): Promise<{ status: number; headers: Headers }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (cookie !== undefined) headers.Cookie = cookie
  const res = await fetch(`http://127.0.0.1:${String(port)}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    redirect: 'manual',
  })
  await res.text()
  return { status: res.status, headers: res.headers }
}

async function loginCookie(port: number, username: string, password: string): Promise<string> {
  const res = await post(port, '/api/auth/login', { username, password })
  expect(res.status).toBe(200)
  return res.headers.get('set-cookie')!.split(';')[0]!
}

describe('coexistence with the native web-runtime / frontend-static / connection stack', () => {
  it('never claims the fallback seat and never overwrites an existing webApp service', { timeout: 60_000 }, async () => {
    const { ctx, sentinelWebApp } = await bootNative()
    expect((ctx.webServer as unknown as { fallback?: unknown }).fallback).toBeDefined()
    expect(ctx.get('webApp')).toBe(sentinelWebApp)
  })

  it('redirects anonymous page navigations to /login while passing through static assets and native /api auth', { timeout: 60_000 }, async () => {
    const { port } = await bootNative()
    const rootRes = await get(port, '/')
    expect(rootRes.status).toBe(302)
    expect(rootRes.headers.get('location')).toBe('/login')

    const spaRoute = await get(port, '/settings/workspaces')
    expect(spaRoute.status).toBe(302)
    expect(spaRoute.headers.get('location')).toBe('/login')

    const asset = await get(port, '/assets/app.js')
    expect(asset.status).toBe(200)
    expect(asset.body).toContain('native-asset')

    // Native /api auth is still enforced by native connection (401 anonymous, never 302 HTML).
    const apiRes = await get(port, '/api/sessions.list')
    expect(apiRes.status).toBe(401)

    // Launch-token handshake URL is delegated to native connection handling (never 302 to /login by our gate).
    const tokenRes = await get(port, '/?token=native-launch-token')
    expect(tokenRes.status).not.toBe(404)
  })

  it('renders authenticated index pages through the native pipeline (renderIndex injections + base tag) with per-role UI gating', { timeout: 60_000 }, async () => {
    const { port, adminUiId } = await bootNative()
    const setup = await post(port, '/api/auth/setup', { username: 'root', password: 'root-pass-123' })
    expect(setup.status).toBe(200)
    const adminCookie = setup.headers.get('set-cookie')!.split(';')[0]!

    // Create a normal user and log in as them.
    const createRes = await post(port, '/api/auth/admin/users', { username: 'bob', password: 'bob-pass-123' }, adminCookie)
    expect(createRes.status).toBe(201)
    const bobCookie = await loginCookie(port, 'bob', 'bob-pass-123')

    const bobIndex = await get(port, '/', bobCookie)
    expect(bobIndex.status).toBe(200)
    // Proves native frontend-static + webserver.renderIndex produced the body (dsh-login's local gateway has neither marker).
    expect(bobIndex.body).toContain('<base href="./">')
    expect(bobIndex.body).toContain('native-shell')
    expect(bobIndex.body).toContain('window.__DSH_SESSION__')
    // Role gate still filters admin-only bundles for ordinary users.
    expect(bobIndex.body).toContain('user-bundle')
    expect(bobIndex.body).not.toContain(adminUiId)

    const adminIndex = await get(port, '/', adminCookie)
    expect(adminIndex.status).toBe(200)
    expect(adminIndex.body).toContain(adminUiId)
  })

  it('unloading dsh-login leaves the native stack serving with its fallback seat and webApp intact (no 404 lockout)', { timeout: 60_000 }, async () => {
    const { ctx, port, loginFiber, sentinelWebApp } = await bootNative()
    await loginFiber.dispose()
    expect((ctx.webServer as unknown as { fallback?: unknown }).fallback).toBeDefined()
    expect(ctx.get('webApp')).toBe(sentinelWebApp)
    // Without dsh-login's wall, native admission still answers (401/403/503 depending on admission policy) — never a 404 black hole.
    const after = await get(port, '/')
    expect(after.status).not.toBe(404)
  })
})
