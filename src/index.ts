import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
// Type-only: pulls in the `connection/request` Events augmentation (DSH
// ≥ 0.1.6-alpha.2) so the bridge wall below typechecks. Erased at build.
import type {} from '@deepseek-ai/dsh-client-connection'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import type { Config } from './config.ts'
import { Config as ConfigSchema } from './config.ts'
import { SessionStore } from './state/session.ts'
import { UserStore, usersCredentialRef } from './state/users.ts'
import { OwnershipIndex } from './state/ownership.ts'
import { TrustedHosts } from './state/hosts.ts'
import { DefaultWorkspaceSetting } from './state/workspace-setting.ts'
import { BooleanSetting } from './lib/boolean-setting.ts'
import { applyWithRetry, RemoteWebUiCompat, type RemoteWebUiCompatDeps } from './seam/remote-web-ui-compat.ts'
import { createGatewayHandler } from './seam/gateway.ts'
import { createPageGateListener } from './seam/root-route.ts'
import { createWebIdentity, type ConnectionLike } from './seam/web-auth.ts'
import { createApiBridgeAuth } from './seam/api-bridge-auth.ts'
import { installAdmitShadow, installDispatchShadows } from './seam/dispatch-guard.ts'
import { WIRE_SURFACE_DSH_VERSION } from './lib/api-filter.ts'
import { DefaultWorkspaceProvisioner, type WorkspaceRegistryLike } from './state/provision.ts'
import { createHostSessionApi, createHostSessionSource, tryGetService } from './seam/host-session-access.ts'
import { probeOwnedSessionIds } from './policy/bridge-list-filter.ts'
import { createLoginHandler, createLogoutHandler, createLogoutRedirectHandler, createSetupHandler } from './http/login-api.ts'
import { createAdminRoutes } from './http/admin-api.ts'
import { renderLoginPage, renderSetupPage } from './http/login-page.ts'
import { negotiateLoginLocale } from './http/login-i18n.ts'
import { ensureWebApp, nativeWebRuntimeConfigured, provideWebRuntime, resolveDistIndex } from './seam/web-runtime.ts'
import { resolveDshHome } from './lib/http-json.ts'
import { deriveCapabilities } from './policy/capabilities.ts'

/** Stable Cordis plugin name. */
export const name = 'dsh-login'

/** Hard dependencies: the web server and credentials services. */
export const inject = ['webServer', 'credentials']

export { ConfigSchema as Config }

export { wrapRemoteGateway, createRemoteIsolation } from './policy/remote-guard.ts'
export type {
  RemoteGateway,
  RemoteInvokeRequest,
  GuardUser,
  UserResolver,
  OwnedPredicate,
} from './policy/remote-guard.ts'
export {
  DSH_LOGIN_OWNERSHIP_SERVICE,
  createDshLoginIsolation,
  composeGuardedGateway,
  composeDshLoginGuard,
  getDshLoginOwnership,
} from './seam/glue.ts'
export type { DshLoginIsolationDeps, WrappedRemoteGateway } from './seam/glue.ts'

/** Minimal storage-unavailable page: intentionally never offers setup. */
function renderStorageUnavailablePage(locale: string): string {
  const zh = locale === 'zh'
  const title = zh ? '用户存储暂不可用' : locale === 'ru' ? 'Хранилище пользователей временно недоступно' : 'User storage temporarily unavailable'
  const detail = zh
    ? '无法读取账户数据。为保护已有账户，登录与初始化已临时关闭，请稍后刷新重试。'
    : locale === 'ru'
      ? 'Не удалось прочитать данные учётных записей. Вход и инициализация временно отключены. Повторите попытку позже.'
      : 'Account data could not be read. Sign-in and setup are temporarily disabled to protect existing accounts. Please retry shortly.'
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body><main><h1>${title}</h1><p>${detail}</p></main></body></html>`
}

/**
 * Register the multi-user authentication gateway on top of the NATIVE web stack:
 *
 * - Native `web-runtime`, `frontend-static` and `connection` stay ENABLED and
 *   own the fallback seat, `webApp`/`webRuntime`, the SPA asset resource, and
 *   `/api` + launch-token handshakes.
 * - dsh-login registers anonymous exact routes for `/login`, `/logout` and
 *   `/api/auth/*`, plus a `webserver/request` page gate for page navigations.
 * - Every optional integration (remote-web-ui compat, dispatch-seam shadows,
 *   fallback `webApp` in loader-less minimal hosts, route registration) is
 *   individually guarded so no failure rejects into `unhandledRejection`
 *   (which DSH's `installFailLoud` turns into `process.exit(1)`).
 */
export function apply(ctx: Context, config: Config): void {
  if (!config.enabled) return

  const logWarn = (message: string): void => {
    try {
      const logger = (ctx as unknown as { logger?: { warn?: (msg: string) => void } }).logger
      if (typeof logger?.warn === 'function') logger.warn(message)
      else console.warn(message)
    } catch {
      // Ignore logging failures.
    }
  }

  const dataDir = config.dataDir === '' ? join(resolveDshHome(), '.dsh-login') : config.dataDir
  const store = new SessionStore(config.sessionTtl, join(dataDir, 'sessions.json'))
  const users = new UserStore(ctx.credentials, usersCredentialRef(config.password))
  const ownership = new OwnershipIndex(join(dataDir, 'ownership.json'))
  const hosts = new TrustedHosts(join(dataDir, 'trusted-hosts.json'))
  const defaultWorkspaceSetting = new DefaultWorkspaceSetting(join(dataDir, 'settings.json'), config.defaultWorkspace)
  const remoteWebUiSetting = new BooleanSetting(join(dataDir, 'settings-remote-web-ui.json'), config.remoteWebUiCompat)
  const sidebarSetting = new BooleanSetting(join(dataDir, 'settings-sidebar.json'), true)
  const remoteWebUiCompat = new RemoteWebUiCompat({
    getSettings: () => ctx.get('settings') as unknown as ReturnType<RemoteWebUiCompatDeps['getSettings']>,
  })
  let distIndex = config.distIndex
  if (distIndex === '') {
    try {
      distIndex = resolveDistIndex()
    } catch (error) {
      // Native frontend-static still serves the SPA; local fallback dist is optional.
      logWarn(`dsh-login: frontend dist auto-resolution failed, relying on native resource pipeline: ${String(error)}`)
      distIndex = ''
    }
  }
  const gatewayConfig: Config = { ...config, distIndex }
  const loginDeps = { users, store, sessionTtl: config.sessionTtl, hosts, autoTrust: config.autoTrustHosts }

  // Legacy opt-in only: never provide `webRuntime` by default (native web-runtime
  // provides it and would fail on a duplicate provide).
  if (config.takeOverWebRuntime) {
    try {
      provideWebRuntime(ctx, config.trustedHosts)
    } catch (error) {
      logWarn(`dsh-login: legacy webRuntime provisioning failed: ${String(error)}`)
    }
  }

  const workspaceRoot = config.workspaceRoot === '' ? join(resolveDshHome(), 'workspaces') : config.workspaceRoot
  const provisioner = new DefaultWorkspaceProvisioner({
    workspaceRoot,
    getApi: createHostSessionApi(ctx),
    ownership,
    getRegistry: () => tryGetService<WorkspaceRegistryLike>(ctx, 'workspaceRegistry'),
    enabled: () => defaultWorkspaceSetting.get(),
  })

  try {
    if (ctx.get('dshLoginOwnership') === undefined) ctx.provide('dshLoginOwnership', ownership)
  } catch (error) {
    logWarn(`dsh-login: could not publish dshLoginOwnership service: ${String(error)}`)
  }

  const loginPageRoute: WebRoute = {
    kind: 'exact',
    path: '/login',
    auth: 'anonymous',
    handler: async (req, res) => {
      const locale = negotiateLoginLocale(req.headers['accept-language'] as string | undefined)
      let isEmpty: boolean
      try {
        isEmpty = await users.isEmpty()
      } catch (error) {
        logWarn(`dsh-login: /login could not read user store: ${String(error)}`)
        res.writeHead(503, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
        res.end(renderStorageUnavailablePage(locale))
        return
      }
      const html = isEmpty ? renderSetupPage(locale) : renderLoginPage(locale)
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(html)
    },
  }

  const identity = createWebIdentity(ctx, store)
  const gatewayHandler = createGatewayHandler(ctx, gatewayConfig, store, identity)

  const safeRegister = (label: string, route: WebRoute): void => {
    try {
      ctx.effect(() => {
        try {
          return ctx.webServer.register({ ...route, auth: 'anonymous' })
        } catch (error) {
          logWarn(`dsh-login: could not register ${label} (native routes unaffected): ${String(error)}`)
          return () => {}
        }
      }, label)
    } catch (error) {
      logWarn(`dsh-login: failed to schedule route ${label}: ${String(error)}`)
    }
  }

  safeRegister('dsh-login: /login', loginPageRoute)
  safeRegister('dsh-login: /api/auth/setup', {
    kind: 'exact', path: '/api/auth/setup', auth: 'anonymous', handler: createSetupHandler(loginDeps),
  })
  safeRegister('dsh-login: /api/auth/login', {
    kind: 'exact', path: '/api/auth/login', auth: 'anonymous', handler: createLoginHandler(loginDeps),
  })
  safeRegister('dsh-login: /api/auth/logout', {
    kind: 'exact', path: '/api/auth/logout', auth: 'anonymous', handler: createLogoutHandler(store),
  })
  safeRegister('dsh-login: /logout', {
    kind: 'exact', path: '/logout', auth: 'anonymous', handler: createLogoutRedirectHandler(store),
  })
  for (const route of createAdminRoutes({
    users, store, hosts, defaultWorkspaceSetting, remoteWebUiSetting, sidebarSetting, remoteWebUiCompat,
    onRemoteWebUiApply: (enabled) => applyWithRetry(remoteWebUiCompat, enabled, config.remoteWebUiPublicBaseUrl, 3, 50).catch(() => 'unregistered' as const),
  })) {
    safeRegister(`dsh-login: ${route.path}`, { ...route, auth: 'anonymous' })
  }

  // Boot-time remote-web-ui compatibility application is strictly best-effort:
  // it must NEVER reject (unhandled rejection -> installFailLoud -> exit 1).
  try {
    void applyWithRetry(remoteWebUiCompat, remoteWebUiSetting.get(), config.remoteWebUiPublicBaseUrl)
      .catch((error: unknown) => logWarn(`dsh-login: remote-web-ui compat background apply failed: ${String(error)}`))
  } catch (error) {
    logWarn(`dsh-login: remote-web-ui compat init failed: ${String(error)}`)
  }

  // Wall page navigations on the request waterfall instead of claiming the
  // fallback seat (so native frontend-static keeps fallback ownership).
  try {
    ctx.effect(
      () => ctx.on('webserver/request', createPageGateListener({
        store,
        identity,
        config: { distIndex: gatewayConfig.distIndex, uiRoleGate: gatewayConfig.uiRoleGate },
        gatewayHandler,
        webServer: ctx.webServer as unknown as Parameters<typeof createPageGateListener>[0]['webServer'],
        logger: { warn: logWarn },
      }), { prepend: true }),
      'dsh-login: page gate',
    )
  } catch (error) {
    logWarn(`dsh-login: could not attach page gate: ${String(error)}`)
  }

  // Fallback `webApp` for compositions WITHOUT a native `web-runtime` row ONLY.
  // When `web-runtime` IS configured, native web-runtime alone provides `webApp`
  // (Cordis `ctx.provide` throws on duplicate names, so two providers racing
  // would break native web-runtime). Synchronous so callers see `webApp` as
  // soon as dsh-login activates in minimal compositions.
  try {
    if (!nativeWebRuntimeConfigured(ctx)) ensureWebApp(ctx, config.trustedHosts)
  } catch {
    // Fallback webApp is optional when native web-runtime is present.
  }

  try {
    ctx.inject(['connection', 'connection.authentication'], (fork) => {
      fork.effect(
        () => {
          try {
            return identity.register(fork.connection as unknown as ConnectionLike)
          } catch (error) {
            logWarn(`dsh-login: connection authentication provider failed: ${String(error)}`)
            return () => {}
          }
        },
        'dsh-login: connection authentication provider',
      )
    })
  } catch (error) {
    logWarn(`dsh-login: connection provider injection failed: ${String(error)}`)
  }

  if (config.apiBridgeAuth) {
    const reported = new Set<string>()
    const reportUnknownMethod = (method: string, username: string): void => {
      if (reported.has(method)) return
      reported.add(method)
      logWarn(`dsh-login: /api/${method} was denied for '${username}' but is not part of the DSH ${WIRE_SURFACE_DSH_VERSION} wire surface this build knows — upstream may have renamed it; refresh src/lib/api-filter.ts (node scripts/dump-wire-surface.mjs)`)
    }
    const ownedProvider = (username: string) => probeOwnedSessionIds(username, ownership, createHostSessionSource(ctx))
    ctx.effect(
      () => ctx.on('connection/request', createApiBridgeAuth({
        store,
        ownership,
        quietDenials: config.quietDenials,
        ownedProvider,
        provisioner,
        onUnknownMethod: reportUnknownMethod,
      }), { global: true }),
      'dsh-login: /api bridge auth wall',
    )
  }

  if (config.apiBridgeAuth) {
    const guardDeps = {
      store,
      ownership,
      sessionSource: () => createHostSessionSource(ctx),
    }
    ctx.inject(['connection', 'typertGateway'], (fork) => {
      fork.effect(() => {
        let uninstallAdmit: () => void = () => {}
        let uninstallDispatch: () => void = () => {}
        try {
          uninstallAdmit = installAdmitShadow(fork.connection, guardDeps, logWarn)
        } catch (error) {
          logWarn(`dsh-login: admit shadow skipped: ${String(error)}`)
        }
        try {
          uninstallDispatch = installDispatchShadows(tryGetService(fork, 'typertGateway'), guardDeps, logWarn)
        } catch (error) {
          logWarn(`dsh-login: dispatch shadow skipped: ${String(error)}`)
        }
        return () => {
          try { uninstallAdmit() } catch { /* noop */ }
          try { uninstallDispatch() } catch { /* noop */ }
        }
      }, 'dsh-login: dispatch-seam guard')
    })
  }

  const cap = deriveCapabilities({ username: '', isAdmin: false })
  const sessionBaselineScript = `window.__DSH_SESSION__={username:null,isAdmin:false,capabilities:${JSON.stringify(cap)}};`
  ctx.effect(() => ctx.on('webserver/index-inject', (table: Array<{ kind: string; placement: string; text: string }>) => {
    table.push({ kind: 'script', placement: 'head', text: sessionBaselineScript })
  }), 'dsh-login: capability baseline injection')

  ctx.effect(() => () => {
    try { identity.disposeAll() } catch { /* noop */ }
    return Promise.all([store.flush(), ownership.flush(), hosts.flush(), defaultWorkspaceSetting.flush(), remoteWebUiSetting.flush(), sidebarSetting.flush()])
  }, 'dsh-login: sessions + ownership + hosts + settings flush')
}
