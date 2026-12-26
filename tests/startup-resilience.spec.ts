import { execFile } from 'node:child_process'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import HttpServer from '@deepseek-ai/dsh-host-webserver'
import * as DshLogin from '../src/index.ts'
import * as UsersMod from '../src/state/users.ts'
import { RemoteWebUiCompat, applyWithRetry } from '../src/seam/remote-web-ui-compat.ts'
import { installAdmitShadow, installDispatchShadows } from '../src/seam/dispatch-guard.ts'
import { MemoryCredentials } from './memory-credentials.ts'
import type { CredentialRef } from '@deepseek-ai/dsh-credentials'

const { UserStore } = UsersMod
const execFileAsync = promisify(execFile)

let context: Context | undefined
let root: string | undefined

afterEach(async () => {
  await context?.fiber.dispose()
  context = undefined
  if (root !== undefined) await rm(root, { recursive: true, force: true })
  root = undefined
})

interface FakeCredentialBackend {
  resolve: (ref: CredentialRef) => Promise<{ value: string; source: string } | undefined>
  set: (ref: CredentialRef, value: string) => Promise<void>
  stored: Map<string, string>
}

function fakeBackend(initial?: string, opts: { resolveDelayMs?: number; setDelayMs?: number } = {}): FakeCredentialBackend & { set: ReturnType<typeof vi.fn> } {
  const stored = new Map<string, string>()
  if (initial !== undefined) stored.set('DSH_LOGIN_PASSWORD_USERS', initial)
  const refKey = (ref: CredentialRef): string => String(ref)
  const resolveFn = vi.fn(async (ref: CredentialRef) => {
    if (opts.resolveDelayMs) await new Promise(r => setTimeout(r, opts.resolveDelayMs))
    const value = stored.get(refKey(ref))
    return value === undefined ? undefined : { value, source: 'memory' }
  })
  const setFn = vi.fn(async (ref: CredentialRef, value: string) => {
    if (opts.setDelayMs) await new Promise(r => setTimeout(r, opts.setDelayMs))
    stored.set(refKey(ref), value)
  })
  return { resolve: resolveFn, set: setFn, stored } as unknown as FakeCredentialBackend & { set: ReturnType<typeof vi.fn> }
}

async function bootPlugin(overrides: Record<string, unknown> = {}): Promise<{ ctx: Context; port: number; dataDir: string }> {
  root = await mkdtemp(join(tmpdir(), 'dsh-login-resilience-'))
  const dist = join(root, 'dist')
  await mkdir(dist, { recursive: true })
  const distIndex = join(dist, 'index.html')
  await writeFile(distIndex, '<html><body>shell</body></html>')
  const dataDir = join(root, 'data')
  const ctx = new Context()
  context = ctx
  await ctx.plugin(HttpServer, { host: '127.0.0.1', port: 0 })
  await ctx.plugin(MemoryCredentials)
  await ctx.plugin(DshLogin, {
    password: 'DSH_LOGIN_PASSWORD',
    distIndex,
    dataDir,
    sessionTtl: 3600,
    enabled: true,
    ...overrides,
  })
  return { ctx, port: ctx.webServer.port, dataDir }
}

describe('credential ref normalization and UserStore fail-closed behavior', () => {
  it('usersCredentialRef keeps legacy identifier passwords unchanged and hashes arbitrary passwords into valid refs', () => {
    const fn = (UsersMod as Record<string, unknown>).usersCredentialRef as ((password: string) => string) | undefined
    expect(typeof fn).toBe('function')
    expect(fn!('DSH_LOGIN_PASSWORD')).toBe('DSH_LOGIN_PASSWORD_USERS')
    const a = fn!('my-login.2026')
    const b = fn!('my-login-2027')
    expect(a).toMatch(/^[A-Za-z_][A-Za-z0-9_]*$/)
    expect(b).toMatch(/^[A-Za-z_][A-Za-z0-9_]*$/)
    expect(a).not.toBe(b)
    expect(fn!('my-login.2026')).toBe(a)
  })

  it('UserStore works with a non-identifier password config (no credentialRef TypeError)', async () => {
    const backend = fakeBackend()
    const ref = (UsersMod as unknown as { usersCredentialRef: (p: string) => CredentialRef }).usersCredentialRef('team.login-1')
    const users = new UserStore(backend as never, ref)
    const created = await users.create('alice', 'pw-123456', true)
    expect(created.username).toBe('alice')
    expect(await users.verify('alice', 'pw-123456')).toBeDefined()
  })

  it('treats credential backend I/O failure as CredentialStorageError, never as an empty user list, and never writes over it', async () => {
    const CredentialStorageError = (UsersMod as Record<string, unknown>).CredentialStorageError as new (...args: never[]) => Error
    expect(typeof CredentialStorageError).toBe('function')
    let writes = 0
    const broken = {
      resolve: async () => { throw new Error('EACCES: credential file locked') },
      set: async () => { writes += 1 },
    }
    const users = new UserStore(broken as never, 'DSH_LOGIN_PASSWORD_USERS' as CredentialRef)
    await expect(users.list()).rejects.toBeInstanceOf(CredentialStorageError)
    await expect(users.isEmpty()).rejects.toBeInstanceOf(CredentialStorageError)
    await expect(users.verify('root', 'pw')).rejects.toBeInstanceOf(CredentialStorageError)
    await expect(users.create('attacker', 'pw', true)).rejects.toBeInstanceOf(CredentialStorageError)
    expect(writes).toBe(0)
  })

  it.each(['{corrupt-json', 'null', '{"users":[]}', '[{"username":"x"}]'])(
    'refuses to treat corrupt stored payload %j as empty users (fail closed against takeover)',
    async (payload) => {
      const backend = fakeBackend(payload)
      const users = new UserStore(backend as never, 'DSH_LOGIN_PASSWORD_USERS' as CredentialRef)
      await expect(users.isEmpty()).rejects.toBeInstanceOf((UsersMod as Record<string, unknown>).CredentialStorageError as never)
      await expect(users.create('attacker', 'password1', true)).rejects.toBeInstanceOf(Error)
      expect(backend.set).not.toHaveBeenCalled()
    },
  )

  it('serializes concurrent read-modify-write mutations so none are lost', async () => {
    const backend = fakeBackend(JSON.stringify([]), { resolveDelayMs: 3, setDelayMs: 5 })
    const users = new UserStore(backend as never, 'DSH_LOGIN_PASSWORD_USERS' as CredentialRef)
    await users.create('root', 'rootpw', true)
    const ops: Promise<unknown>[] = [
      users.create('bob', 'bobpw123', false),
      users.create('carol', 'carolpw1', false),
      users.setPassword('root', 'root-new-pw'),
    ]
    for (let i = 0; i < 5; i += 1) ops.push(users.touchLastLogin('root'))
    await Promise.all(ops)
    const names = (await users.list()).map(u => u.username).sort()
    expect(names).toEqual(['bob', 'carol', 'root'])
    expect(await users.verify('root', 'root-new-pw')).toBeDefined()
    const rootRecord = (await users.list()).find(u => u.username === 'root')!
    expect(rootRecord.lastLoginAt).toBeTypeOf('number')
  })
})

describe('HTTP auth surface under storage faults and races', () => {
  it('GET /login answers 503 (not a setup form) and POST /api/auth/setup answers 503 without writing when credentials.resolve fails', async () => {
    const { ctx, port } = await bootPlugin()
    await ctx.fiber.dispose()
    context = undefined

    // Reboot a fresh plugin whose credential provider throws on read.
    context = new Context()
    await context.plugin(HttpServer, { host: '127.0.0.1', port: 0 })
    let writes = 0
    context.provide('credentials', {
      resolve: async () => { throw new Error('credential store offline') },
      set: async () => { writes += 1 },
      describe: async () => ({ configured: false, writable: true }),
    })
    await context.plugin(DshLogin, {
      password: 'DSH_LOGIN_PASSWORD',
      distIndex: join(root!, 'dist/index.html'),
      dataDir: join(root!, 'data-fault'),
      sessionTtl: 3600,
      enabled: true,
    })
    const loginRes = await fetch(`http://127.0.0.1:${String(context.webServer.port)}/login`)
    expect(loginRes.status).toBe(503)
    const loginHtml = await loginRes.text()
    expect(loginHtml).not.toContain('/api/auth/setup')

    const setupRes = await fetch(`http://127.0.0.1:${String(context.webServer.port)}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'mallory', password: 'evilpass123' }),
    })
    expect(setupRes.status).toBe(503)
    expect(writes).toBe(0)
  })

  it('POST /api/auth/setup answers 503 on corrupt stored user JSON instead of granting first-admin access', async () => {
    root = await mkdtemp(join(tmpdir(), 'dsh-login-corrupt-http-'))
    const dist = join(root, 'dist')
    await mkdir(dist, { recursive: true })
    await writeFile(join(dist, 'index.html'), '<html><body>shell</body></html>')
    context = new Context()
    await context.plugin(HttpServer, { host: '127.0.0.1', port: 0 })
    const seeded = JSON.stringify('not-users') // will be corrupt for UserStore schema
    const stored = new Map<string, string>([['DSH_LOGIN_PASSWORD_USERS', '{broken']])
    expect(seeded.length).toBeGreaterThan(0)
    let writes = 0
    context.provide('credentials', {
      resolve: async (ref: string) => {
        const value = stored.get(ref)
        return value === undefined ? undefined : { value, source: 'memory' }
      },
      set: async (ref: string, value: string) => { writes += 1; stored.set(ref, value) },
      describe: async () => ({ configured: true, writable: true }),
    })
    await context.plugin(DshLogin, {
      password: 'DSH_LOGIN_PASSWORD',
      distIndex: join(dist, 'index.html'),
      dataDir: join(root, 'data'),
      sessionTtl: 3600,
      enabled: true,
    })
    const port = context.webServer.port
    const loginRes = await fetch(`http://127.0.0.1:${String(port)}/login`)
    expect(loginRes.status).toBe(503)
    const setupRes = await fetch(`http://127.0.0.1:${String(port)}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'mallory', password: 'evilpass123' }),
    })
    expect(setupRes.status).toBe(503)
    expect(writes).toBe(0)
  })

  it('two concurrent POST /api/auth/setup requests create exactly one admin account', async () => {
    const { port } = await bootPlugin()
    const [r1, r2] = await Promise.all([
      fetch(`http://127.0.0.1:${String(port)}/api/auth/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'firstadmin', password: 'pass-one-123' }),
      }),
      fetch(`http://127.0.0.1:${String(port)}/api/auth/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'secondadmin', password: 'pass-two-456' }),
      }),
    ])
    expect([r1.status, r2.status].sort()).toEqual([200, 403])
    // The loser must not be able to log in with admin privileges later.
    const logins = await Promise.all([
      fetch(`http://127.0.0.1:${String(port)}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'firstadmin', password: 'pass-one-123' }),
      }),
      fetch(`http://127.0.0.1:${String(port)}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'secondadmin', password: 'pass-two-456' }),
      }),
    ])
    expect(logins.map(r => r.status).sort()).toEqual([200, 401])
  })
})

describe('remote-web-ui compatibility can never reject or trigger unhandledRejection', () => {
  it('applyWithRetry resolves to a terminal outcome even when compat.apply rejects on every attempt', async () => {
    const compat = {
      apply: vi.fn(async () => { throw new Error('EPERM: settings lock') }),
    }
    const outcome = await applyWithRetry(compat as never, true, '', 2, 1)
    expect(outcome).toBe('unregistered')
    expect(compat.apply.mock.calls.length).toBeGreaterThanOrEqual(1)
  })

  it('boot apply() with a rejecting settings.update produces no process-level unhandledRejection (child process)', async () => {
    root = await mkdtemp(join(tmpdir(), 'dsh-login-child-'))
    const dataDir = join(root, 'data')
    const distIndex = join(root, 'index.html')
    await mkdir(dataDir, { recursive: true })
    await writeFile(distIndex, '<html><body>x</body></html>')
    const script = `
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED_REJECTION:' + (err && err.message ? err.message : String(err)))
  process.exit(42)
})
const { Context } = await import('@deepseek-ai/cordis')
const { apply } = await import('./src/index.ts')
const ctx = new Context()
const noop = () => {}
ctx.provide('webServer', {
  register: () => noop,
  registerUpgrade: () => noop,
  registerFallback: () => noop,
  tapIndex: () => noop,
  renderIndex: (html) => html,
  port: 0,
  host: '127.0.0.1',
  protocol: 'http:',
  getOrigin: () => 'http://127.0.0.1:0',
})
ctx.provide('credentials', {
  resolve: async () => undefined,
  set: async () => {},
  describe: async () => ({ configured: false, writable: true }),
})
ctx.provide('settings', {
  update: async () => {
    await new Promise(r => setTimeout(r, 40))
    throw new Error('EPERM: simulated settings persistence failure')
  },
})
apply(ctx, {
  password: 'DSH_LOGIN_PASSWORD',
  distIndex: ${JSON.stringify(distIndex)},
  dataDir: ${JSON.stringify(dataDir)},
  sessionTtl: 3600,
  enabled: true,
  takeOverWebRuntime: false,
  trustedHosts: [],
  autoTrustHosts: true,
  defaultWorkspace: false,
  workspaceRoot: '',
  remoteWebUiCompat: true,
  remoteWebUiPublicBaseUrl: '',
  quietDenials: true,
  apiBridgeAuth: true,
  uiRoleGate: true,
})
await new Promise(r => setTimeout(r, 350))
console.log('CHILD_OK')
process.exit(0)
`
    const { stdout } = await execFileAsync(
      process.execPath,
      ['--import', 'tsx/esm', '--input-type=module', '-e', script],
      { cwd: process.cwd(), timeout: 30_000 },
    )
    expect(stdout).toContain('CHILD_OK')
  })
})

describe('shadow installation on non-writable host surfaces never throws', () => {
  it('installAdmitShadow degrades with a warning on frozen admit property', () => {
    const original = () => ({ rejection: 401 as const })
    const target: Record<string, unknown> = {}
    Object.defineProperty(target, 'admit', { value: original, writable: false, configurable: false })
    const warn = vi.fn()
    let dispose: () => void = () => {}
    expect(() => {
      dispose = installAdmitShadow(target as never, {} as never, warn)
    }).not.toThrow()
    expect(warn).toHaveBeenCalled()
    expect(() => dispose()).not.toThrow()
    expect(target.admit).toBe(original)
  })

  it('installAdmitShadow falls back to defineProperty when writable=false but configurable=true', () => {
    const original = () => ({ rejection: 401 as const })
    const target: Record<string, unknown> = {}
    Object.defineProperty(target, 'admit', { value: original, writable: false, configurable: true })
    const warn = vi.fn()
    let dispose: () => void = () => {}
    expect(() => {
      dispose = installAdmitShadow(target as never, {} as never, warn)
    }).not.toThrow()
    expect(target.admit).not.toBe(original)
    dispose()
    expect(target.admit).toBe(original)
  })

  it('installDispatchShadows degrades with warnings on frozen dispatchRpc/openWireStream properties', () => {
    const gateway = {
      dispatchRpc: () => Promise.resolve(null),
      openWireStream: () => ({}) as never,
    }
    Object.defineProperty(gateway, 'dispatchRpc', { value: gateway.dispatchRpc, writable: false, configurable: false })
    Object.defineProperty(gateway, 'openWireStream', { value: gateway.openWireStream, writable: false, configurable: false })
    const warn = vi.fn()
    let dispose: () => void = () => {}
    expect(() => {
      dispose = installDispatchShadows(gateway as never, {} as never, warn)
    }).not.toThrow()
    expect(warn).toHaveBeenCalled()
    expect(() => dispose()).not.toThrow()
  })
})
