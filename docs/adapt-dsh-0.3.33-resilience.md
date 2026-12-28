# 0.3.33 — Host-safe startup hardening (不中断宿主的插件设计)

> **发布状态（2026-12-26 更新）：** 本文设计目标与架构改动在 `0.3.33` 落地，但 `0.3.33` 提交时因构建机 `tsconfig.json` `paths` 指向本机 `E:/code/deepseek-harness` checkout，esbuild 构建的 `dist/` 在 CI 上不一致，未通过 CI 的 `git diff --exit-code -- dist/` 门禁。现已用 **`0.3.34`**（`tsconfigRaw` 隔离 `paths` + `assert:release` sourcemap 越界门禁）修复并在 CI 通过后发布到 npm、打 tag `v0.3.34`（`0.3.33` 在 npm 标记 deprecated / 在 README 标记弃用）。**安装/升级请直接使用 `0.3.34`**（下面命令中的 `0.3.33` 同步替换为 `0.3.34` 即可）。

**目标：** 即使 DSH 升级后出现不兼容、宿主跳过本插件、或插件内部发生异常，也绝不导致 `dsh web` 进程退出（`exit 1`）或 Web UI 无法访问（`/` 404 / 无密码裸奔）。

## 根因回顾

### 1. 物理依赖投毒：`dependencies["@deepseek-ai/dsh"]` 与长链 `peerDependencies`

0.3.19 起 `package.json` 加入了 `"dependencies": { "@deepseek-ai/dsh": ... }`。pnpm 在 profile 里安装该插件时，会把整套 `@deepseek-ai/dsh`（约 115 个 `@deepseek-ai/dsh-*` / `cordis` / `schemastery` 包）物化到 `<profile>/node_modules` 并写进 `pnpm-lock.yaml`。升级 DSH 后，旧 `0.3.0-rc.4` 核心树残留在 profile `node_modules` 中：

- `packages/boot/app-boot/src/profile-resolution/resolver.ts`（`routeScoped`）解析插件导入时，**先查 `<profile>/node_modules` 下的候选目录并立即返回 `native` 路径**，之后才轮到宿主安装目录的 `target` 路径。
- 于是插件（甚至 profile 内其它解析）解析到旧版核心包/业务包，出现双份 `cordis`、错误 API 版本、导出缺失，引发 `import` 失败或运行时崩溃。
- `peerDependencies` 中的 `@deepseek-ai/dsh-*` 长版本链每次 DSH 升级都会产生 npm `ERESOLVE` 警告、pnpm `autoInstallPeers` 副作用，或被 DSH 宿主门禁（无 `engines.dsh` 时回退检查 `peerDependencies` 中的 `@deepseek-ai/dsh` / `@deepseek-ai/dsh-*`）判为不兼容而跳过插件。

### 2. 单点禁用 `web-runtime` + 抢占 fallback 席位

旧 `cordis.patch.yml` 写入 `- id: web-runtime \n disabled: true`，并由 dsh-login `registerFallback()` 占据 fallback 席位，同时提供 `webApp` 与 `webRuntime`。DSH 的 `loadProfileDirectory` 在跳过某个不兼容 bundle 时**只跳过它的 patch 层，用户层 `cordis.patch.yml` 仍然应用**：

- 若 bundle 被跳过（DSH 判版本不兼容）：`dsh-login` 行未插入，但用户层若也有禁用行就会留着禁用状态。
- 若 `dsh-login` 在 `apply` 中途抛错：Cordis 回滚插件 fiber（卸载它已注册的路由与监听），原生 `web-runtime` 仍被禁用，`/` 无人提供 → **404 或裸奔**。
- `remote-web-ui` 兼容层 `void applyWithRetry(...)` 没有 `.catch()`，若 `settings.update` 抛出非 `unregistered` 错误，产生 `unhandledRejection`；DSH `app-boot` 的 `installFailLoud` 监听 `unhandledRejection` / `uncaughtException` → **`process.exit(1)`，整个 DSH 宿主退出**。

### 3. 凭据层 fail-open 与并发竞争

- `UserStore` 把 JSON 解析失败或 `credentials.resolve` 失败当成 `[]`（空列表）→ `/login` 显示初始化表单、`POST /api/auth/setup` 对匿名用户开放创建管理员。
- `isEmpty()` 检查与 `create()` 分离，无写锁：两个并发首登请求可以都通过检查；`touchLastLogin` 读改写与 `create`/`setPassword` 并发会丢用户或回滚密码。
- 运行时从 `@deepseek-ai/dsh-credentials` 导入 `credentialRef`，要求标识符格式；配置 `password` 含 `-` 等字符时抛 `TypeError`，在 `apply` 早期中止插件。

## 0.3.33 设计

### 包与宿主契约

| 项目 | 0.3.32 | 0.3.33 |
|---|---|---|
| `dependencies` | `@deepseek-ai/dsh` | **无**（整个字段删除） |
| `peerDependencies` | `cordis`/`schemastery`/6 个 `dsh-*` | **无**（整个字段删除） |
| `engines.dsh` | 无（宿主回退检查 peerDependencies） | `>=0.4.0-alpha.1 <0.5.0-0` |
| `engines.node` | `^22.19.0 \|\| >=24.0.0`（低于 DSH 0.4 要求） | `^24.22.3 \|\| >=26.13.1` |
| `dist/index.js` 外部导入 | `import ... from '@deepseek-ai/dsh-credentials'` 等外部依赖 | **零 `@deepseek-ai/*` 外部导入**（`schemastery` 内联打包；`credentialRef` 改为本地生成） |
| `devDependencies` | 测试/类型用 DSH 包 | 全部保留，`@deepseek-ai/dsh` 移到这里供测试用；CI 仍用 `npm ci` 跑测 |

`scripts/assert-release.mjs`（库函数在 `scripts/assert-release-lib.mjs`）在 CI 与 `prepack` 中强制执行以上约束，并对每个发布周期检查当前支持的基线版本。

### 原生栈共存架构

```
浏览器请求
  │
  ▼
webserver/request waterfall (prepend: true)
  └─ createPageGateListener (dsh-login)
       ├─ 非 GET/HEAD、/api、静态资源(/assets,/plugins,*.js...)、/login、/logout、?token=… → next()
       ├─ 无有效 dsh_session cookie 的页面导航 → 302 /login（自己结束响应，不进 next）
       ├─ 已登录 GET/HEAD / 或 /index.html
       │     └─ webServer.readResource(Request, sessionPeer)   ← 原生 frontend-static 资源管线
       │            ├─ 原生 <base> + webserver/index-inject 注入 + 原生响应头
       │            └─ 非管理员且 uiRoleGate=true → applyUiGate 过滤 __DSH_BOOT__
       │     （无 readResource 的极简组合才回退到本地 gatewayHandler(distIndex)）
       └─ 其它已登录路径 → next()
  │
  ▼
原生路由与 fallback
  ├─ webserver 精确路由：/login、/logout、/api/auth/*、/api/auth/admin/*（auth: 'anonymous'，插件内部自查会话）
  ├─ web-runtime 行（永不禁用）→ webApp、webRuntime、URL 打印/打开浏览器
  ├─ frontend-static 行 → fallback 席位（唯一 owner）与静态资源 readResource
  └─ connection 行 → /api 传输、/?token= 启动握手、connection.authentication、connection/request
```

- **`ensureWebApp` 补缺策略**：只有 `nativeWebRuntimeConfigured(ctx)` 检查 Loader `entries` 确认组合里**没有** `web-runtime` / `@deepseek-ai/dsh-web-app` 行时，才在 `apply` 内同步 `ctx.provide('webApp', ...)`（且先查 `ctx.get('webApp') === undefined`，`ctx.provide` 再包 try/catch）。有原生 `web-runtime` 时绝不碰 `webApp`，避免 `web-app/src/index.ts` 后续 `ctx.provide('webApp', ...)` 撞名抛错。
- **`takeOverWebRuntime` 默认 `false`**：仅为完全没有原生行的极简组合保留的显式开关。
- **结果**：dsh-login 被卸载、禁用或因 `engines.dsh` 不兼容被跳过 → 原生 `dsh web` 完整可用（回到 DSH 原生启动令牌/主机鉴权），永不 404、永不丢 `webApp`。

### 永不升级成进程退出的错误边界

- `applyWithRetry` 内部 `try/catch` 包裹 `compat.apply`，任何异常归入可重试的 `'unregistered'`，超出预算返回 `'unregistered'`，**永远不 reject**；`src/index.ts` 浮动调用再补 `.catch(...)`。回归测试通过子进程监听 `unhandledRejection`（触发即 `exit 42`）验证真实不会触发 `unhandledRejection`。
- `dispatch-guard` 的 `replaceMethod` 先尝试直接赋值，再尝试 `Object.defineProperty`（兼容 getter/`writable:false, configurable:true`），两者都失败则 `warn` 并返回空 disposer；卸载函数同样不抛错。
- 所有路由通过 `safeRegister` 注册（单条失败只 warn 并跳过该路由，不影响其它路由与后续 seam），`ctx.provide('dshLoginOwnership')`、dispatch shadows、`ctx.inject` 回调均独立 try/catch。
- 若插件真的在 `apply` 中抛错被 Cordis 回滚：因为 `web-runtime` 从未被禁用，原生栈依旧服务（不再有 404 黑洞）。

### 凭据安全：关闭式失败 + 串行写

- `usersCredentialRef(password)` 本地生成：合法标识符 `${password}_USERS` 保持不变（存量账户完全兼容）；含特殊字符的 `password` 确定性映射为 `U_<sha256前32位>`，绝不抛错。
- `CredentialStorageError`：后端读取失败、写入失败、空字符串、非 JSON、非数组、字段结构不合法（缺 `username`/`salt`/`hash`/`isAdmin`）一律抛出。
- HTTP 映射：
  - `POST /api/auth/setup`：读取出错 → `503 {"error":"user store unavailable"}`；确认非空 → `403`；在锁内执行 `createFirstAdmin` 再次确认空列表，竞争失败抛 `UsersAlreadyExistError` → `403`，绝不产生第二个管理员。
  - `POST /api/auth/login`：存储不可用 → `503`；真正空库 → 维持既有 `500`（未配置用户）；密码错 → `401`。
  - `GET /login`：存储不可用 → `503` HTML 维护提示页（不含 `/api/auth/setup` 表单）。

## 存量 profile 清理说明（为什么用户的例子部分有效但不充分）

用户给出的示例思路：

> 要么换兼容 0.4.0 的版本，要么先把它从 dependencies 移除，再删 pnpm-lock.yaml + node_modules/.modules.yaml 跑 pnpm install --force 重解析，让 node_modules/@deepseek-ai 不再留本地核心包。

要点澄清：

1. **根因判断正确**：`@deepseek-ai/dsh` 作为实体依赖物化进 profile，旧核心树留在 `<profile>/node_modules` 并在 `routeScoped` 中抢占宿主包路径。
2. **只改 `node_modules/@islibaodong/dsh-login/package.json` 里的 `dependencies` 不够**：包的 `package.json` 改了，pnpm 重解析时如果 lockfile 仍锁着旧依赖图或别的插件仍有 `@deepseek-ai/*` 依赖/peer，树还会被拉回来；升级插件版本（如换到已移除 `dependencies` 的 0.3.33）才是源头修复。
3. **不要手动 `pnpm install --force` 覆盖 DSH 托管的 profile 生命周期**：
   - DSH 有自己的 profile 包管理（`plugin_manager` / `dsh plugin --profile ... add|remove|update` 走内部 pnpm/解析器，并维护 `pnpm-workspace.yaml` 的 `overrides` 与 `dsh.profile.bundles`）。手删 `pnpm-lock.yaml` + `node_modules/.modules.yaml` 再 `--force` 全量重装，可能改变其它第三方插件的版本、触发 `allowBuilds` 重建脚本、或把 `overrides` 外的包版本漂移。
   - 推荐顺序（在关闭 `dsh web` 后操作）：用 `dsh plugin --profile web remove @islibaodong/dsh-login` 卸载旧版（或直接升级 `@islibaodong/dsh-login@0.3.33`）→ 检查 `<profile>/package.json` 与 `pnpm-workspace.yaml` 是否残留手写的 `@deepseek-ai/*` `dependencies`/`overrides` → 若仍有 `0.3.0-rc.4` 旧核心包残留在 `node_modules/@deepseek-ai/`，确认 `package.json` 无任何 `@deepseek-ai/*` 直接依赖后执行一次干净的 `pnpm install`（或仅删除残留的 `node_modules/@deepseek-ai` 子目录后让 DSH 重装插件时自动重解析）。
4. **用户层 `cordis.patch.yml` 检查**：确认 `<profile>/cordis.patch.yml` 里没有历史遗留的 `- id: web-runtime \n disabled: true` 或手动覆盖 dsh-login `distIndex`/`takeOverWebRuntime` 的行（0.3.33 自带补丁已不再包含这些行，但 profile 用户层优先级更高，会覆盖 bundle 层）。

## 发布前真实环境验收（2026-12-26，DSH 0.4.0-alpha.1 + 打包 0.3.33 tarball）

以下全部在**隔离环境**实测：`DSH_HOME` 指向临时隔离目录，宿主为本地 checkout `E:\code\deepseek-harness`（`0.4.0-alpha.1`，tsx 直跑 `apps/cli/src/bin.ts`），Node `v24.22.3`，安装的是 `npm pack` 打出的 `islibaodong-dsh-login-0.3.33.tgz`；端口 `3992`，**不触碰**本机正在运行的 `3080` 实例与默认 `~/.dsh`。

### 1. 安装与物化检查

| 检查项 | 实测结果 |
|---|---|
| `dsh plugin --profile web add <tgz>` | 首次即成功（pnpm `v11.28.5`，约 700 ms，exit `0`），**未出现** `ERR_PNPM_IGNORED_BUILDS` |
| 安装后的 `dsh.profile.bundles` | `["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "@islibaodong/dsh-login"]` |
| `pnpm-workspace.yaml` | `autoInstallPeers: false`、`nodeLinker: hoisted` |
| `<profile>/node_modules/@deepseek-ai` | **0 个条目**（无实体目录，连作用域目录都没有） |
| `<profile>/node_modules/.pnpm/@deepseek-ai*` | **0 个目录**（没有任何宿主核心包被物化到 profile） |
| 用户层 `cordis.patch.yml` | 保持 `[]`，0.3.33 从未写入或改动它 |
| 插件 bundle 层 `cordis.patch.yml` | 仅 `- insert` 一条 `dsh-login`（`takeOverWebRuntime: false`），**无** `web-runtime` `disabled` 行 |
| 启动 | 约 4 s 就绪；正常打印原生启动横幅 `dsh web: http://127.0.0.1:3992/?token=…`（证明原生 `web-runtime` 在跑）；无 dsh-login 报错、无 `unhandledRejection`（首轮 stderr 仅有 1 条 `cordis-host-runner` 在共享 `D:\Temp` 清理 esbuild 目录的 Windows `Access is denied` 提示，指向独立 `TEMP` 后 0 警告） |

### 2. 插件挂载时：原生栈共存与强制缝

通过管理员原生 RPC `pluginManager.listPlugins` 读取 Loader 实际状态（243 行）：

- `include:web-runtime`、`include:webserver`、`include:connection`、`include:remote-connection`、`include:dsh-login` **五者全部 `enabled: true` 且 `fiberPhase: "active"`**。

| 探测 | 实测结果 |
|---|---|
| 匿名 `GET /` / `GET /login` | `302 Location: /login` / `200`（登录页正常渲染） |
| 匿名 `GET /api/auth/me` / `POST /api/*` | `401 {"error":"authentication required"}` / `401`（桥墙拦截） |
| 伪造 `GET /?token=bogus` | `401`（不泄漏启动令牌、不绕过门禁） |
| 首登 `POST /api/auth/setup` 创建 `root` | `200 {ok:true}`，下发 `dsh_session` cookie |
| 管理员 `GET /api/auth/me` / `capabilities` | `isAdmin: true`；`capabilities.methods` 长度 **345** |
| 管理员 `GET /` | `200`，由原生 `webServer.readResource` 返回：含 `<base href="./">`、`__DSH_BOOT__` 标记、`entries: 99`、`batches: 3` |
| 新建普通用户 `alice` | `201 {ok:true}`；`alice` 登录后 `me` 为 `isAdmin: false` |
| `alice` `capabilities` | `capabilities.methods` 长度 **159**，且为管理员 345 的**严格子集** |
| `alice` 访问 `/api/auth/admin/users` | `403 {"error":"admin required"}` |
| `alice` 调 `pluginManager.listPlugins` / `agentPresets.list` | HTTP 200 静默拒绝信封 `result.ok:false`、`result.error.code: "forbidden"`（`message: "not permitted for this user"`） |
| `alice` 调 0.4.0-alpha.1 新增管理面 `execHostOption.watchHosts` / `workspace.updateEnvironment` | 同样 `forbidden`（0.4.0-alpha.1 重新分类在真实运行中生效） |
| `alice` 调 `workspace.initializeDefault`（host-internal 桶） | 普通用户 `forbidden`；管理员调用 `ok:true` |
| `alice` 调允许方法 `POST /api/session/list`（`args: {_request:{}}`） | **`200` `{"ok":true,"value":{"items":[]}}`**——穿过桥墙后由原生 typert 网关真实执行成功（另注：原生桥要求 URL 为斜杠路径 `/api/session/list` 且信封 `method` 与之一致、`payload` 为 `{args:{…}}`；桥的拒绝信封字段在 `result.error.code`） |

### 3. UI 角色门验证

隔离 profile 未安装第三方 `@linxin666/*` 插件，因此原生管理员与普通用户首屏均为 99 个内置条目（符合预期：`ADMIN_ONLY_UI_PLUGINS` 只拦截 15 个第三方管理 UI 包 id，不误伤核心插件）。在**真实抓取的 `readResource` 首页 HTML** 中植入 1 个拒绝清单 id（`@linxin666/dsh-client-ui-plugin-manager`，99→100 条）后运行 `applyUiGate`：精确回落到 **99** 条，且 `entries` 与所有 `batches[].entries` 同步移除该 id。

### 4. 跳过/卸载 dsh-login 时的原生回退验证

停掉挂载了 0.3.33 的服务，仅从隔离 profile 的 `package.json` `dsh.profile.bundles` 移除 `"@islibaodong/dsh-login"`（模拟因 `engines.dsh` 不满足而被宿主跳过 bundle，包文件仍在磁盘上），用同一个 `DSH_HOME` 重启 `dsh web --host 127.0.0.1 --port 3992 --no-open`：

- 正常启动并打印原生带 token URL，stderr **完全为空（0 警告、0 错误）**。
- 匿名 `GET /` → **`401`**（回到上游原生启动令牌围栏）。
- `GET /?token=…` → **`303 Location: ./`** 并种下原生 `dsh-auth-*` cookie；带该 cookie `GET /` → **`200`**，**51,710 B** 原生 index（`<base href="./">` 与 `__DSH_BOOT__` 俱在）。
- `GET /login` → `404`（证明 dsh-login 路由确实完全卸载）。
- 带原生 cookie 调 `POST /api/pluginManager/listPlugins` → `200 ok:true`（243 个 Loader 行，`web-runtime`/`webserver`/`connection`/`remote-connection` 全部 `active`，无 `dsh-login` 行）。

**结论：** 0.3.33 兑现「永不把宿主拖到 exit 1 / 404」的设计目标；其 npm 包已于 2026-12-26 发布为 `@islibaodong/dsh-login@0.3.33`（tag `v0.3.33`），同日因构建可复现性问题由 **`0.3.34`**（npm `@islibaodong/dsh-login@0.3.34`、tag `v0.3.34`）正式取代。
