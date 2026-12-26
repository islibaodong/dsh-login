import { existsSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'

/** Values of the `webRuntime` service dsh-login provides when taking over. */
export interface WebRuntimeValues {
  /** LAN IPv4 literals sampled once when the server binds all interfaces. */
  lanAddresses: string[]
  /** LAN literals followed by explicit invocation authorities. */
  trustedHosts: string[]
}

/** The webserver schema's all-interfaces bind literal. */
const ALL_INTERFACES_HOST = '0.0.0.0'

/**
 * Resolve one LAN-trust snapshot from the active server bind — the same
 * derivation dsh-web-app's resolveLanTrust performs (LAN IPv4 literals when
 * bound to all interfaces, plus the explicit extras).
 */
export function resolveLanTrust(bindHost: string, extra: readonly string[]): WebRuntimeValues {
  const lanAddresses = bindHost === ALL_INTERFACES_HOST
    ? Object.values(networkInterfaces()).flat()
      .filter((iface): iface is NonNullable<typeof iface> => iface !== undefined && iface.family === 'IPv4' && !iface.internal)
      .map(iface => iface.address)
    : []
  return { lanAddresses, trustedHosts: [...lanAddresses, ...extra] }
}

/**
 * Resolve the frontend dist index.html without depending on a specific
 * `@deepseek-ai/dsh-web-frontend` export-map entry (some versions export
 * `./dist/*`, others `./package.json` or `./dist/index.html`). Uses the
 * package.json subpath (always exported) as the primary anchor, then tries
 * the direct export. Throws with a build hint when not found.
 */
export function resolveDistIndex(): string {
  const require = createRequire(import.meta.url)
  const errors: unknown[] = []
  try {
    const pkgJson = require.resolve('@deepseek-ai/dsh-web-frontend/package.json')
    const candidate = join(dirname(pkgJson), 'dist', 'index.html')
    if (existsSync(candidate)) return candidate
  } catch (error) {
    errors.push(error)
  }
  try {
    return require.resolve('@deepseek-ai/dsh-web-frontend/dist/index.html')
  } catch (error) {
    errors.push(error)
  }
  throw new Error(`dsh-login: frontend dist not found; run pnpm run build from the deepseek-harness repository root first, or set config.distIndex explicitly (${String(errors[0])})`)
}

/** Environment variable naming the canonical local URL of this Web GUI. */
const DSH_WEB_URL = 'DSH_WEB_URL'

/** Display-only mirror of the webserver schema's loopback host. */
const LOOPBACK_HOST = '127.0.0.1'

function urlHost(bindHost: string): string {
  return bindHost === ALL_INTERFACES_HOST ? LOOPBACK_HOST : bindHost
}

function printWebUrl(ctx: Context, runtime: WebRuntimeValues): void {
  const print = (): void => {
    try {
      const webServer = ctx.get('webServer')
      if (webServer === undefined) return
      const host = urlHost(webServer.host)
      const lanCandidate = runtime.lanAddresses[0]
      const suffix = lanCandidate === undefined ? '' : ` (LAN: http://${lanCandidate}:${String(webServer.port)})`
      console.log(`dsh web: http://${host}:${String(webServer.port)}${suffix}`)
    } catch {
      // URL printing is informational only — never fail a plugin over it.
    }
  }
  try {
    const settled = ctx.get('loader')?.await()
    if (settled === undefined) print()
    else void settled.then(() => print(), () => {})
  } catch {
    // Ignore loader lifecycle errors.
  }
}

function advertisedUrl(ctx: Context): string {
  const webServer = ctx.get('webServer')
  if (webServer === undefined) return ''
  const origin = webServer as { getOrigin?: () => string }
  if (typeof origin.getOrigin === 'function') {
    try {
      return origin.getOrigin()
    } catch {
      // Pre-bind or a non-advertisable bind (zone-id literal); fall through.
    }
  }
  return `http://${urlHost(webServer.host)}:${String(webServer.port)}`
}

function hasService(ctx: Context, name: string): boolean {
  try {
    return ctx.get(name) !== undefined
  } catch {
    return false
  }
}

function warnSoft(ctx: Context, message: string): void {
  try {
    const logger = (ctx as unknown as { logger?: { warn?: (msg: string) => void } }).logger
    if (typeof logger?.warn === 'function') logger.warn(message)
  } catch {
    // Never let logging failures escape.
  }
}

/**
 * Whether the Loader tree declares the native `web-runtime` row (or any
 * `dsh-web-app` row that provides `webApp`). Conservative on error: returns
 * true so dsh-login never risks providing `webApp` before native `web-runtime`
 * does (which would make native `ctx.provide('webApp')` throw).
 */
export function nativeWebRuntimeConfigured(ctx: Context): boolean {
  try {
    const loader = (ctx.get('loader') as { entries?: () => Iterable<{ options?: { id?: unknown; name?: unknown } }> } | undefined)
    if (loader === undefined || typeof loader.entries !== 'function') return false
    for (const entry of loader.entries()) {
      const options = entry?.options
      if (options === undefined) continue
      if (options.id === 'web-runtime') return true
      if (typeof options.name === 'string' && options.name.includes('dsh-web-app')) return true
    }
    return false
  } catch {
    return true
  }
}

/**
 * Provide `webApp` ONLY if no provider (native `web-runtime`) has provided it
 * yet. Never overwrites an existing service and never throws on a duplicate
 * `provide` race. Does not provide `webRuntime`.
 */
export function ensureWebApp(ctx: Context, _trustedHosts: readonly string[] = []): void {
  try {
    if (hasService(ctx, 'webApp')) return
    ctx.provide('webApp', { getAdvertisedUrl: () => advertisedUrl(ctx) })
  } catch (error) {
    warnSoft(ctx, `dsh-login: could not provide fallback webApp: ${String(error)}`)
  }
}

/**
 * Legacy opt-in (`config.takeOverWebRuntime: true`) for minimal compositions
 * WITHOUT the dsh-web-app `web-runtime` row. Non-throwing and never clobbers
 * an already-registered `webRuntime` / `webApp` service.
 */
export function provideWebRuntime(ctx: Context, trustedHosts: readonly string[]): WebRuntimeValues {
  const bindHost = ctx.get('webServer')?.host ?? ALL_INTERFACES_HOST
  const runtime = resolveLanTrust(bindHost, trustedHosts)
  try {
    if (!hasService(ctx, 'webRuntime')) ctx.provide('webRuntime', runtime)
  } catch (error) {
    warnSoft(ctx, `dsh-login: could not provide webRuntime: ${String(error)}`)
  }
  ensureWebApp(ctx, trustedHosts)
  printWebUrl(ctx, runtime)
  try {
    const shellEnv = ctx.get('shellEnv')
    if (shellEnv !== undefined) {
      ctx.effect(() => shellEnv.register({
        name: 'web-runtime',
        variables: {
          [DSH_WEB_URL]: { description: 'Canonical local URL of the DeepSeek Harness Web GUI serving this session.' },
        },
        resolve: () => {
          const webServer = ctx.get('webServer')
          if (webServer === undefined) return { [DSH_WEB_URL]: '' }
          return { [DSH_WEB_URL]: `http://${urlHost(webServer.host)}:${String(webServer.port)}` }
        },
      }), 'dsh-login: DSH_WEB_URL shell variable')
    }
  } catch (error) {
    warnSoft(ctx, `dsh-login: could not register DSH_WEB_URL shell variable: ${String(error)}`)
  }
  return runtime
}
