# dsh-login

[English](./README.md) | 简体中文

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI 加上**登录页、用户账号和会话隔离**的插件：访问先登录，普通用户互相看不见对话，管理员在 GUI 内管理所有账号。

| 登录页 | 用户管理（设置 → 用户管理） |
|:---:|:---:|
| ![登录页](images/login.png) | ![用户管理](images/users.png) |

## 这个插件解决什么问题

DSH 的 Web GUI 本身**没有登录**——它按“单用户、localhost”设计。只要把服务绑到 `0.0.0.0`（手机访问、局域网共享、团队共用），**网络上任何人都能直接打开你的 GUI**：看到全部对话、用你配置的模型密钥消耗额度，甚至修改宿主配置。

`dsh-login` 把它变成一个多用户部署：

- 🔐 **登录墙** —— 页面、静态资源、SPA 路由、API、WebSocket 全部要求有效会话，未登录一律跳转 `/login`
- 👥 **多账号** —— 首次访问创建管理员账号，其余用户由管理员在 GUI 里直接新建，无需命令行
- 🙈 **会话隔离** —— 普通用户只能看到、操作**自己**的对话（含其派生的子代理/分叉）；桥墙对普通用户拒绝白名单外的方法，并把 `session.list`/`session.search`/`workspace.list` 响应收窄为自己拥有的会话；dispatch-seam 守卫对每次分发做归属校验（含 `workspace.follow` 流的逐用户帧过滤）；其他人的会话、消息、工作区一律不可见；凭据、宿主设置等管理域整体禁用
- 🎭 **整 UI 角色门** —— 普通用户的页面在返回前会过滤客户端引导图（`window.__DSH_BOOT__`），admin 专属 UI 插件不再挂载（`uiRoleGate`，默认开）
- 🛠 **用户管理** —— 主界面左侧栏的管理员专属「用户管理」入口（点开即整版面版块）；在主界面里它是一张完整的整页：页头（hero）、账户总数 / 在线 / 已禁用 三个统计块，之后再按块划分（带首字母头像列与细线行的账户列表、新建用户、访问白名单、以及「登录与访问」块——三个开关以细分隔行呈现）；在「设置 → 用户管理」里仍保持紧凑的卡片栈。版块内的「侧边栏显示」开关可即时隐藏/显示该入口；内含最后登录时间、在线会话数、重置密码、禁用、删除；禁用/删除/改密会**立即吊销**该用户的现有会话。「设置 → 用户管理」始终保留，作为回退入口
- 👑 **管理员例外** —— 管理员不受隔离限制，可见全部会话，可配置宿主
- 🚪 **登出** —— 每个用户的设置面板里都有登出入口
- 🌐 **远程访问友好** —— 通过 frp/隧道或局域网 IP 访问 GUI 无需手改 `trustedHosts`：`/api` 主机信任围栏使用「实时有效集」（LAN 字面量 + `trustedHosts` + 已学习主机），且任何成功登录都会把请求 Host 学进持久化白名单，可在「设置 → 用户管理」里增删管理
- 🌍 **登录页与面板多语言** —— 登录/初始化页面按 `Accept-Language` 协商简体中文 / English / Русский，页内切换器记住选择（`localStorage`）；用户管理面板跟随 DSH 语言（宿主未提供俄语时自动注册）。用户名支持字母、数字、`_`、`-`（最长 32 位）或有效邮箱地址

---
## 当前状态

**当前版本：`@islibaodong/dsh-login@0.3.34`** —— 跟随 DSH **0.4.0-alpha.1**（宿主门禁 `engines.dsh: >=0.4.0-alpha.1 <0.5.0-0`）；全量测试 **29 文件 / 380 用例**全绿，CI 绿，并已在打包的 `0.3.34` tarball 上对真实 DSH `0.4.0-alpha.1` 完成 **26/26 项实测验收**（2026-12-26）。本版取代 `0.3.33`（构建可复现性修复；`0.3.33` 已在 npm 标记 deprecated）。

### 版本兼容、安装与升级

| dsh-login 版本 | 目标 DSH（`engines.dsh` / peer 门禁） | Node 要求 | 运行姿态 |
|---|---|---|---|
| **0.3.34**（当前） | `>=0.4.0-alpha.1 <0.5.0-0`（实测 `0.4.0-alpha.1`） | `^24.22.3 \|\| >=26.13.1` | 原生 `web-runtime` / `frontend-static` / `connection` 全部保持启用并持有 fallback 席位；卸载或跳过 dsh-login 后原生 `dsh web` 完整可用。`dist/` 构建与本地 checkout 路径无关、可复现 |
| **0.3.32**（旧宿主请锁定此版） | 无 `engines.dsh` 字段；peer 范围覆盖 `0.1.5` … `0.4.0-alpha.1`。仅用于 DSH **`<0.4.0-alpha.1`**（`0.3.0-rc.x` 及更早受支持版本） | `^22.19.0 \|\| >=24.0.0` | 旧架构：在补丁中禁用 `web-runtime` 并通过 `registerFallback()` 抢占 fallback 席位。请勿给 `<0.4.0-alpha.1` 旧宿主安装 0.3.34——它的 `engines.dsh` 门禁会让 DSH 自动跳过 |

- **DSH `0.4.0-alpha.1`（或任何 `>=0.4.0-alpha.1 <0.5.0-0` 宿主）：** 先把 Node 切到 **24.22.3+**（若默认 Node 较旧，先通过 nvm/fnm 等切换后再启动 DSH），再安装：
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login          # 最新版（0.3.34+）
  # 或显式锁定：
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.34
  ```
- **旧版 DSH（`<0.4.0-alpha.1`，如 `0.3.0-rc.x`）：** 务必显式锁定 `0.3.32`——0.3.34 及以后不要用 `@latest`：
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.32
  ```
- **为什么不再用 `0.3.33`：** `0.3.33` 运行时本身正常（同样通过了真机实测），但它的 `dist/` 在有本地 `E:/code/deepseek-harness` checkout 的机器上构建，esbuild 跟随 `tsconfig.json` 的 `paths` 把本机源码打进了产物/sourcemap，导致 CI 上构建出的 `dist/` 与提交不一致，`git diff --exit-code -- dist/` 门禁失败。`0.3.34` 用 `tsconfigRaw` 隔离了 `paths`，并在 `assert:release` 中拒绝越界 sourcemap sources，确保先过 CI 再发布。`0.3.33` 用户直接升级到 `0.3.34` 即可。
- **从 `dsh-login ≤ 0.3.32` 升级到 `0.3.34` 的存量 profile：** 旧版把 `@deepseek-ai/dsh` 写在 `dependencies` 并带一长串 `peerDependencies`，可能在 `<profile>/node_modules` 里残留旧版 `@deepseek-ai/*` 核心包并遮蔽宿主包。请先关闭 `dsh web`，执行 `dsh plugin --profile web remove @islibaodong/dsh-login` 后再执行 `dsh plugin --profile web add @islibaodong/dsh-login@0.3.34`（不要在 DSH 托管的 profile 里手动跑 `pnpm install --force`），并检查用户层 `<profile>/cordis.patch.yml` 是否残留 `- id: web-runtime` / `disabled: true` 或手写 `takeOverWebRuntime: true` 覆盖。完整清理说明见 [`docs/adapt-dsh-0.3.33-resilience.md`](docs/adapt-dsh-0.3.33-resilience.md)。

### 最近更新

- **0.3.34 — 构建可复现（`dist/` 与本机 checkout 无关），承载 0.3.33 全部启动加固。** `scripts/build-host.mjs` 通过 `tsconfigRaw` 去掉 `paths` 传给 esbuild，避免把 `E:/code/deepseek-harness` 本地源码打进运行时 bundle（仓库 `tsconfig.json` 的 `paths` 仅保留给 vitest 类型解析）；`scripts/assert-release-lib.mjs` 新增 sourcemap `sources` 校验（拒绝盘符/UNC 绝对路径、`../` 越界或 `src/` 以外的文件），`tests/release-surface.spec.ts` 新增 3 个用例锁定（全量 **29 文件 / 380 用例**）。npm 上已将 `0.3.33` deprecate 并指向 `0.3.34`。**2026-12-26 真实环境实测通过**：打包的 `0.3.34` tarball 安装到隔离 `DSH_HOME`（宿主 DSH `0.4.0-alpha.1`、Node `24.22.3`、端口 `3995`）**26/26 项检查全过**——安装后 profile `node_modules` 新增 `@deepseek-ai/*` 数量为 **0**；管理员 `GET /` 由原生 `web-runtime` SPA 提供、普通用户页面经 `applyUiGate` 裁剪且保留 `__DSH_BOOT__`；管理员/普通用户能力面 **345 / 159**（严格子集）；普通用户 `session.list` 返回 `result.ok: true`，`credentials.describe` 返回 HTTP 200 `server-response` 静默拒绝信封 `result.error.code === 'forbidden'`；卸载插件后原生 `/?token=…` 登录恢复（`303` 换 cookie → `/` `200` SPA）。
- **0.3.33 — 启动不中断（host-safe）加固：不再禁用 `web-runtime`、零宿主依赖、宿主版本门禁（已被 0.3.34 取代）。** 移除 `dependencies`（含 `@deepseek-ai/dsh`）与全部 `peerDependencies`（`schemastery` 内联打包进 `dist/index.js`），改用 `engines.dsh` 让 DSH 在不兼容时自动跳过本 bundle 而非带毒启动；`cordis.patch.yml` 不再禁用 `web-runtime`，dsh-login 不再抢占 fallback 席位，改为在 `webserver/request` 瀑布做页面门禁（原生 `frontend-static` 继续提供首页/静态资源，`connection` 继续管理 `/api` 与 `/?token=…`）；`takeOverWebRuntime` 默认改为 `false`；`remote-web-ui` 兼容层改为不抛错、无未捕获拒绝（杜绝 `installFailLoud` → `exit 1`）；凭据读取/解析失败返回 503 关闭式失败（绝不暴露首登初始化），并发首登在锁内串行化只产生一个管理员；`scripts/assert-release.mjs` 发布门禁拦截任何宿主依赖/越界 `engines.dsh`/外链运行时导入。详见[启动加固说明](docs/adapt-dsh-0.3.33-resilience.md)。
- **0.3.32 — DSH 0.4.0-alpha.1 — 工作区环境 + worktree UI 拆分。** 线面 **339 → 346**（**159 user / 186 admin / 1 host-internal**，+17 / −10）。dispatch 守卫同步上游 workspace 环境下发模型（baseline `environments`、`environment`/`environmentRemoved` 帧、按 owner 过滤、合成 resync）；六个会话内 `forgePanel.*` worktree 调用迁移为十个 `worktreeUi.*`；`workspace.updateEnvironment`、`agentPresets.label` 与改为宿主寻址的整个 `execHostOption.*` 族归 admin；`session.resumeQueue`、`workspace.checkResources` 为 user 侧。DSH 新增 DeepSeek 云账号登录，但仍**没有本地多用户账号或角色**。已用打包的 0.3.32 tarball 实测。详见[适配说明](docs/adapt-dsh-0.4.0-alpha.1.md)。
- **0.3.31 — DSH 0.3.0-rc.4 — 多语言 + 邮箱用户名。** 登录/初始化页面和用户管理面板支持简体中文、English、Русский：服务端按 `Accept-Language` 的 q 权重协商，页内切换器将选择保存在 `localStorage`。用户名也支持有效邮箱地址。DSH 版本未变：线面仍为 **339** 个方法（**158 user / 180 admin / 1 host-internal**），所有准入 seam 未改。
- **0.3.30 — DSH 0.3.0-rc.4 — 稳定化版本。** 版本号发布 + 回移植的 bash 运行时描述修复（`tool-bash` / `ui-tool`），无 `@Remote` 变化。线面保持 **339**（158 / 180 / 1），十一条准入 seam 包仅改版本字段；已用打包的 0.3.0-rc.4 tarball 在真实 `dsh web` 上验证。详见[适配说明](docs/adapt-dsh-0.3.0-rc.4.md)。

更早版本见 [GitHub Releases](https://github.com/islibaodong/dsh-login/releases)。

### 上游多用户观察

上游 DSH 仍**没有原生本地用户账号**——没有本地用户存储、没有面向本地操作员的登录、没有角色模型、没有本地用户的身份 UI。0.2.1 → 0.3.0 之间上游加的是面向非 owner Peer 的只授权 RBAC 引擎（`packages/api/remote-access`）与多主体连接机制；它不拦 owner 主体，而 dsh-login 用户全部以 owner 主体抵达。**0.4.0-alpha.1 新增了 DeepSeek 云账号登录包**（`packages/account`：`@deepseek-ai/dsh-deepseek-account` 管理一份 DeepSeek 账号凭据、`deepseek-auth` 按请求在 API key 与该登录态之间选择、`deepseek-chat-import` 导入聊天导出），**但没有改变本地账号模型**：对该 tag 全量 grep `multi.?user|multiuser` 仍是相同的**一处**命中（NSIS 的 `initMultiUser` 安装器宏 `apps/desktop/scripts/windows-directory-installer.mjs:109`），`role.?based|\brbac\b` 仍是相同的**一处**命中：`packages/api/remote-access/README.md:2` 的 "role-based policy decisions"，描述非 owner Peer 策略。`PrincipalMap` 仍只声明 `owner` 一种主体（`packages/typert/protocol/src/types.ts:455-461`），所有自带 provider 都 mint owner Peer，包通过 `remoteAccess.registerPolicy(kind, policy)` 注册按类型的策略，策略引擎只在 `principal.kind !== 'owner'` 时被查询——`/api` 上的精确 Fetch 路由仍只归 owner。生产性的非 owner 主体仍是 LiveShare 的 `share-viewer` 与 `device-hub` 的**设备**模型，不是人。因此 dsh-login 仍是账号/认证层，每个账号仍是 owner Peer——要把本地用户改为非 owner 主体，得有自己的主体类型。**2026-12-26 在 `0.4.0-alpha.1` 复核：** wire 面不变，仍为 **346** 个方法（**159 / 186 / 1**），无任何多用户账号/角色端点；`PrincipalMap` 基座仍只有 `owner`（非 owner 主体仍只有 LiveShare `share-viewer` 与 `device-hub` 设备）；`remoteAccess.registerPolicy` 仍排除 `'owner'`；实测能力发现接口对管理员下发 **345** 个方法、普通用户下发 **159** 个。
- **普通用户只能使用会话功能。** 在 option A 下 `/api` 由原生 `connection`/`api-gateway` 持有并按 agent 键控；按用户隔离由三道 seam 组成——前两道随插件内置、默认生效：
  1. **桥墙方法门 + 响应收窄（`apiBridgeAuth`）**——普通用户的 POST 分发只放行 `USER_ALLOWED` 白名单方法，白名单外直接拒绝（`quietDenials` 默认开时回 wire 正确的 forbidden envelope，否则 403）；`session.list`/`session.search`/`workspace.list` 响应收窄为仅含自己拥有的会话/工作区；**原始（非 RPC）路由单独分类（[issue #13](https://github.com/islibaodong/dsh-login/issues/13)）：**浏览器上传文件是把字节流式发到 `POST /api/session/uploadFileBinary?sessionId=…`（凡不是 `Uint8Array` 的载荷——即常规文件选择器——都不走 `fileUploads.upload` RPC），该路径是常量而非线方法，`USER_ALLOWED` 无法描述它。桥墙仅在 `sessionId` 属于调用者时放行（管理员不受影响），否则回可识别的 JSON `{ ok: false, error: { code: 'forbidden' | 'invalid-arguments' } }`，且不让字节到达服务——上游处理器接受任意 session id，因此这个归属校验是该路由上唯一的校验（`src/lib/raw-routes.ts` 保持该表与 wire 面不相交）。
  2. **dispatch-seam 守卫（0.3.12 起内置，自动生效——修复 [issue #11](https://github.com/islibaodong/dsh-login/issues/11)）**——连接准入要求浏览器路径携带有效 dsh-login 会话（含 `/api/remote.mux` WebSocket upgrade），并把 dsh-login 身份打标到每个浏览器 peer；分发 seam（`dispatchRpc`/`openWireStream`）随后对每次浏览器调用逐用户把关：非 user 方法拒绝、全部 id 参数（`sessionId`/`workspaceId`/`agentId`/…）过归属校验、`workspace.follow` 流逐帧过滤（镜像上游 per-principal 语义：baseline 收窄、delivered 集合记账、可见性丢失 replace 重同步、未知帧 fail-closed；0.4.0-alpha.1 起一并过滤每个 workspace 的 `environments` 数组与 `environment`/`environmentRemoved` 帧，对非可见 holder 的环境帧丢弃或回以合成的 `replace` resync，新投递 workspace 的环境帧先于其 `upsert` 重放）。未打标 peer（launch-token CLI/SDK、宿主内部调用）保持上游原语义。
  3. **REMOTE 层守卫（`wrapRemoteGateway`，导出、可选）**——面向部署方的组合原语，包装网关公开 API（见 [`docs/compose-guard.md`](docs/compose-guard.md)）；0.3.12 起内置守卫已覆盖浏览器流量，组合它属于额外的纵深防御。
  其余一律禁止：
- 物理层允许清单：面向用户的线方法面（`USER_ALLOWED`，DSH 0.4.0-alpha.1 实际暴露的 346 个方法中的 159 个）——`session.*`（prompt/selectModel/fork/attachment、events/observe/state 族等）、`workspace.*`、`goals.*`、`subagents.*`、`terminal.*`、`job.*`、只读 `workspaceFiles.*`/`officeKit.*` 文档预览、`llm.*` 模型选择读取、`skills.list`、`commands.*`、`directoryPicker.*`、`schedule.*`、`speech.*`、`userQuestions.*`（含 rc.3 新增的 `holdTimeout`/`watchTimeout`）、`messageFeedback.*`、`sessionFeedback.record`、`fileUploads.upload`、`fileReferences.list`、`permissionPresets.catalog`/`set`、`sessionStatus.mark`/`follow`、`productAnalytics.*`、`cotTranslation.*`、`sessionReferenceResolver.candidates`、`remoteAccess.follow` 授权流、按会话的 forge 面（`forgePanel.*`、`toolResults.watch`、`actionCards.act`、`pluginRecommendations.describe`），0.3.23 新增的「只作用于调用者 Session 或拥有的 Workspace」的方法（`sidechat.fork`、`models.catalog`、`workspace.archiveAllSessions`；此前同列的四个 `environmentOption.*` 旧别名已在 rc.2 退役），以及 0.3.25 同类的 `rewind.rewind`、`sidechat.archiveUnused`、`terminal.handBack`、自助的 `deviceHub.presence`/`reportBrowserDetails`/`reportRecognition`，和 0.4.0-alpha.1 新增的十个会话内 `worktreeUi.*`（替代六个被移除的 `forgePanel.*` worktree 调用）、`workspace.checkResources`、`session.resumeQueue`；`session.page` 与会话寻址的 `execHostOption.clearSelection`/`setSelection`/`state` 已移除，改为宿主寻址的 `execHostOption.*` 族归 admin；其他任何线上方法都会被拒绝。清单对 wire 面是穷尽的：上游改名或新增方法而没分类时，`tests/wire-surface.spec.ts` 会失败（见 [`docs/adapt-dsh-0.2.1-rc.2-issue-4.md`](docs/adapt-dsh-0.2.1-rc.2-issue-4.md)）
   - 管理员专属域（`ADMIN_ONLY_METHODS`，186 个）：`credentials.*`、`settings.*`、`agentPresets.*`、原生插件管理器（`pluginManager.*`、`pluginMarket.*`、`pluginRegistryProbe.*`、`pluginInventory.*`）、`dynamicCordisRunner.*`、`claudeCodeMods.*`、整个 `account.*` 命名空间（唯一的进程级上游 DeepSeek Platform 授权）、CUA 宿主面（`cuaAccess.*`，含 rc.2 的宿主级 `animationsAvailable` 标志）、`schedule.deleteInactive`、`liveshareShares.*` 分享管理面，以及「动到宿主级凭据、宿主资源或实时插件图」的方法——22 个按 URL 寻址的 `forgePanel.review*`（宿主 forge 凭据可合并任意 PR）、`connectorAccounts.*`、`remoteConnection.*`、`pluginEvents.follow`、`desktopFiles.*`（宿主路径与启动应用）、`imConnector.*`（实例级机器人注册表/密钥）、`sessionAutoResume.decide`/`watch`（所有中断会话）、`models.initializeDefaultModel`（宿主级默认模型）、`cuaAccess.setSystemInputBlocked`/`systemInputConfiguration`、`agentPresets.composed`、`appCast.*`、设备目录（`deviceHub.list`/`requestLogout`），`forgePanel`/`connectors` 的宿主控制面，以及 0.4.0-alpha.1 的宿主权限新增项：`workspace.updateEnvironment`（重写原始宿主目录，按归属守卫无法检查的不透明 `environmentId` 寻址）、`agentPresets.label`、宿主寻址的 `execHostOption.connect`/`createWorkspace`/`listDirectories`/`watchHosts`（枚举并连接所有已配置执行宿主、创建占位 Workspace）
  - 宿主内部：`workspace.initializeDefault`（首次使用的内部管线，对用户拒绝且从不对外通告）
  - 未知方法（不在本版本 wire 面上）会在宿主日志里按方法名报一次并带上目标版本，于是上游改名留下的是诊断信息而不是用户侧的静默拒绝——用 `node scripts/dump-wire-surface.mjs` 从 checkout 重新生成 `src/lib/api-filter.ts`
  - 工作区级变更按 `workspaceId` 所有权守卫：普通用户只能对「含自己会话」的工作区执行 `rename`/`delete`/`insertBefore`，`create` 只能落在自己的沙箱目录（`workspaceRoot/<username>`）内——既动不了他人的工作区，也不能把工作区指向任意宿主目录
  - 物理层 `session.export` 通道（目标在查询字符串中、不走信封）在通道层按所有权校验
  - 流式：`workspace.follow` 帧在 dispatch seam 逐用户过滤（见上）——用户看到的工作区树永不包含他人的工作区或 sessionId
- **整 UI 角色门（`uiRoleGate`，默认开）：** 普通会话的页面在返回前会过滤客户端引导图（`window.__DSH_BOOT__`）——命中 `ADMIN_ONLY_UI_PLUGINS` 拒绝清单的条目不再挂载。仅是展示层：安全边界仍是 `/api` 放行面；管理员拿到完整图；意外形状 fail-open。粒度只到包——隐藏放行包内部的某个 slot 不在范围内；自行注册精确路由（如 `/api/pet/pets`）的插件也不在桥墙可拦截范围内。当前只有 admin / 普通用户两档；扩展为任意角色的可行性评估见 [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md)——无需上游改动即可实现，但必须由同一份角色策略同时驱动三条拦截缝。0.3.0-alpha.1 下两条缝形状未变：`webserver/index-inject` 拿到准入 peer 与可变的新表（仅首帧渲染），`clientModules.graphFor(principal)` 仍是唯一能扛住 HMR 重发的过滤点——entries 与 batches 必须一起裁剪；新的 `webserver/authorize` bail 只看请求、没有已解析主体，无法做角色门。（0.3.20 教训：自 alpha.1 起核心先占用了精确 `/` 路由，入口本身要在 `webserver/request` 瀑布上抢回，见「架构说明」。）
- **默认用户工作空间（`defaultWorkspace`，默认开启）：** 非管理员首次经 `/api` 访问时，自动为其供给一个按用户名隔离的默认工作区——`mkdir` 其沙箱目录（`workspaceRoot/<username>`，默认 `<DSH_HOME>/workspaces/<username>`）→ 注册进 durable workspace registry → 附加一个会话（`sessions.create({ workspaceId })`，群组归属）并记入所有权索引，使工作区立即在 `session.list`/`workspace.follow` 对用户可见、可直接开聊。这让非管理员在公网/FRP 部署下不会一开始就没有工作区可用；自 0.3.6 起原生目录选择器（`directoryPicker.*`）对他也放行，而 `workspace.create` 仍被限制在其沙箱内。管理员可在「设置 → 用户管理」通过「默认用户工作空间」开关实时开/关（持久化于 `<dataDir>/settings.json`，即时生效，无需重启）；关闭不影响已存在的工作区。供给幂等（每用户每进程一次）、best-effort（失败不阻断请求）。
- **远程访问兼容（`remoteWebUiCompat`，默认开启）：** 不改动社区常用插件 `@linxin666/dsh-remote-web-ui`。该插件的 `/remote` 设备配对门槛会在非回环（公网 frp）访问时，对桌面端（模型对话框、历史、写作区）返回 401——这与 dsh-login 本身正常的 `/api` 鉴权无关。开启本项时，dsh-login 会把 remote-web-ui 的 `enabled` 写为 `true`（这正是让它挂载宿主路由 `/remote`、`/api/pair/*` 的关键；否则服务端什么都不响应，客户端会回落到死掉的 `/remote` 405 墙）并把 `requirePairingForLan` 写为 `false`（**实时、settings 驱动**、每次请求重读），使非回环访问走 dsh-login 用 `dsh_session` cookie 鉴权的 `/api` 通道；同时若配置了 `remoteWebUiPublicBaseUrl`，会一并写入 `publicBaseUrl`——公网 frp/隧道场景必须设置，否则 remote-web-ui 基于 Host 头的 `/api/pair/*` 围栏会拒绝公网来源（浏览器在 `/api/pair/status` 得到 403，客户端仍回落 `/remote`）。未安装 remote-web-ui 时本项无效果；管理员可在「设置 → 用户管理」的「远程访问兼容」开关实时开/关（持久化、即时生效）。注意：`remoteWebUiCompat` 默认开启意味着所有「dsh-login + remote-web-ui」部署的配对门槛都默认关闭——这是预期的，因为 dsh-login 自己的 `/api` 鉴权仍在其前面。
- **`/api` 桥鉴权墙（`apiBridgeAuth`，默认开启；DSH ≥ 0.1.6-alpha.2）：** 在上游的 `connection/request` 钩子上，dsh-login 对**未携带有效 `dsh_session` 的桥接 `/api` 请求直接回 401**——注销/过期/吊销会话后，即使浏览器仍持有 connection 行的进程级浏览器 cookie，也无法继续调用 `/api`。对已认证的普通用户，桥墙继续做方法级强制（见上文两层模型）、浏览器二进制上传路径的 raw 路由归属门（`src/lib/raw-routes.ts`，issue #13），并在请求/响应两侧保温所有权索引：记录经 `session.create`/`session.fork`/`workspace.create` 产生的新资源（含管理员创建——record-only，不限制管理员请求），过滤普通用户的 list 响应，并在需要时触发默认工作区供给。插件自有精确路由（`/api/auth/*`、remote-web-ui 的 `/api/pair/*` 配对）不经过桥，登录前照常可用；Remote 流 mux 的 WebSocket 升级仍由上游的 Host/Origin + 浏览器鉴权围栏把关（上游没有提供逐请求钩子）。仅当有无法携带 `dsh_session` cookie 的客户端需要直连桥时才关闭本项——例如 remote-web-ui 的 `/remote` 配对设备通道会在服务端重新发起请求且不带该 cookie（配对凭证在设计上就是绕开 dsh-login 用户模型的完全控制凭据）。DSH < 0.1.6-alpha.2 时该钩子不存在，本项是无害的空操作。
- **管理员可见可做一切：** 不受限的 API 访问、所有会话/工作区可见，以及「设置 → 用户管理」设置分区。
- **登出：** 设置面板的「用户管理/账户」分区为每个用户提供登出入口（POST `/api/auth/logout` → `/login`）；`GET /logout` 可作为普通链接使用。
- **管理员用户管理（设置 → 用户管理）：** 通过浏览器 bundle 内置在 GUI 设置面板中，无独立页面。其中有一张「访问白名单 / Trusted Hosts」卡片列出 `/api` 白名单（自动学习 + 手动添加），支持增删；删除立即生效。「默认用户工作空间」开关实时开/关默认工作区供给（持久化、无需重启），「远程访问兼容」开关实时开/关 remote-web-ui 配对绕过，「侧边栏显示」开关实时显示/隐藏主页面左侧边栏的「用户管理」入口（持久化、即时生效、无需刷新）。用户列表显示每个账号的最后登录时间（每次成功登录时落盘；功能上线后从未登录过的账号显示「从未登录」）、在线会话数与禁用标记；每行提供重置密码、禁用/启用、删除操作（单行右对齐不换行）。普通用户则得到「账户」分区（身份信息 + 登出入口）。面板样式全部走框架的 `--dsw-alias-*` 主题令牌，自动跟随应用皮肤（浅色/深色）。
- **侧边栏显示开关（侧边栏显示，默认开启）：** 面向管理员的全局开关，控制主页面左侧边栏是否显示「用户管理」入口——点击入口将用户管理作为整页面板打开（`sidebar.panellist` 图标条目 + `main` 席位，仅管理员注册）。开关切换时条目实时注册/注销，侧边栏即时跟随、无需刷新。设置面板中的「设置 → 用户管理」分区始终存在、不受该开关影响——入口隐藏时开关永远可达。普通用户不受影响。

## 数据位置

| 数据 | 位置 |
|------|------|
| 用户账号（scrypt 哈希） | DSH 凭据系统，引用 `${password}_USERS`（默认 `DSH_LOGIN_PASSWORD_USERS`） |
| 会话→用户所有权索引 | `<DSH_HOME>/.dsh-login/ownership.json`（可用 `dataDir` 配置；`DSH_HOME` 环境变量或 `~/.dsh`） |
| 自动学习 / 管理员白名单 | `<DSH_HOME>/.dsh-login/trusted-hosts.json`（可用 `dataDir` 配置） |
| 默认用户工作空间开关 | `<DSH_HOME>/.dsh-login/settings.json`（可用 `dataDir` 配置） |
| 远程访问兼容开关 | `<DSH_HOME>/.dsh-login/settings-remote-web-ui.json`（可用 `dataDir` 配置） |
| 侧边栏显示开关（主侧边栏入口） | `<DSH_HOME>/.dsh-login/settings-sidebar.json`（可用 `dataDir` 配置） |
| 登录会话 | `<DSH_HOME>/.dsh-login/sessions.json`（0o600；跨重启存续，TTL 过期的自动剔除） |

## `/api` 集成（option A，DSH ≥ 0.1.5-alpha.1）

DSH ≥ 0.1.5-alpha.1 下 dsh-login **不再接管 `/api` 通道**：`cordis.patch.yml` 让自带的 `connection` 行与 `web-runtime` 行保持启用，`dsh-client-connection` + `api-remotes`/`api-gateway` 持有 `/api` 传输与实时 Remote 流，`web-runtime` 与 `frontend-static` 持有 `webApp`/`webRuntime` 与 fallback 席位。dsh-login 在这些原生栈之上组成自己的按用户层（详见 [`docs/adapt-dsh-0.1.5.md`](docs/adapt-dsh-0.1.5.md) 与验收清单 [`docs/verify-option-A.md`](docs/verify-option-A.md)）：登录墙在 `webserver/request` 瀑布拦截未认证的页面导航，同时安装认证 provider，把有效的 `dsh_session` cookie 映射为各自打标的 owner `Peer`，让浏览器拿到其上游 `/api` 身份（DSH ≥ 0.2.3-alpha.1 上 `connection.authentication` 注册表是唯一入口——`browserAuth` / `authorizeIndex` 接口已删除，首页由准入 peer 渲染）。旧的 `src/connection.ts` 通道接管及其基于 `dsh-host-apiproxy` 的按用户 `ApiProxy` 已被移除。0.3.12 起按用户会话/工作区隔离由插件内置的 **dispatch-seam 守卫**自动执行（准入打标 + 逐用户分发把关 + `workspace.follow` 逐帧过滤），无需部署侧组合。REMOTE 层守卫（`wrapRemoteGateway` + `createRemoteIsolation`，及发布 `dshLoginOwnership` 服务的 `composeDshLoginGuard` 胶水）仍从宿主 bundle 导出，作为可选的部署侧组合；见 [`docs/compose-guard.md`](docs/compose-guard.md)。

**主机信任按请求实时求值。** 围栏不再用静态列表，而是一组去重后的「有效集」——web runtime 的 LAN 字面量 + `trustedHosts` + 持久化白名单（`src/state/hosts.ts`）。每次成功登录/setup 都会自动学习请求 Host（受 `autoTrustHosts` 控制，默认开启），因此经 frp/隧道访问的公网主机**登录一次即被信任**；已学习的主机立即生效、删除后无需重启即失效。

客户端侧，本包自带一个独立的 `dsh.client`（`dist/client.js`，由 `scripts/build-client.mjs` 生成）：一个 `__ModuleLoader__.load({ id:"@islibaodong/dsh-login", factory })` 注册，应用 `src/client/settings-panel.client.js` 并注册「设置 → 用户管理/账户」分区（样式走框架 `--dsw-alias-*` 主题令牌；`dsh.client.inject` 列举 `@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-client-locale`）。不再重打上游 connection 客户端。重新生成：

```bash
npm run build:client   # node scripts/build-client.mjs
```

## 安全说明

### 网关保护范围

| 资产 | 保护方式 |
|------|----------|
| 页面导航 (`/`) | 未认证时 302 重定向到 `/login` |
| 静态资源 (`/assets/*.js`、`.css` 等) | 同样的网关检查 |
| SPA 路由 (`/conversations`、`/settings` 等) | 同样的网关检查 |

**进程 launch token 绝不会到达远程客户端（issue #10）。** 核心为每个进程铸造一个随机 launch token；`dsh web` 只把 `/?token=…` URL 打印在**本地控制台**，该令牌既用于铸造浏览器 Cookie，也是 `GET /connect` 兑换 owner 主体 API 凭据的凭据。早期版本通过把浏览器 302 到 `/?token=<launchToken>` 来引导新设备，这会把令牌暴露给远程客户端（Location 头 → 浏览器历史、代理访问日志）——dsh-login 0.3.9 改为在服务端完成同样的交换，直接带着铸造好的 Cookie 返回 index，令牌从此不出现在线路上。因此远程用户无法再经由 dsh-login 触达 owner 凭据；令牌保持为仅本地控制台可知的秘密，与上游的交付方式一致。

### 桥墙保护范围

| 资产 | 保护方式 |
|------|----------|
| API 请求 (`/api/*`) | `isTrustedApiRequest` 主机信任检查 **加上** 有效 `dsh_session` Cookie（缺失则 401）；普通用户白名单外 POST 方法被拒（`quietDenials` 时回 wire 正确的 forbidden envelope，否则 403）；`session.list`/`session.search`/`workspace.list` 响应收窄为拥有的会话 |
| WebSocket (`/api/remote.mux`) | 升级时主机信任 + 浏览器鉴权检查（上游围栏）；0.3.12 起 dispatch-seam 守卫同样在升级时要求有效 `dsh_session`，并对 `workspace.follow` 帧逐用户过滤 |

### 公网暴露建议

1. 开启 `autoTrustHosts`（默认）时，任何成功登录都会把请求 Host 学进白名单（`/api/auth/admin/hosts`，可在「设置 → 用户管理」管理），于是 frp/隧道主机登录一次即被信任，无需手改 `trustedHosts`。如需只接受回环 + 显式 `trustedHosts`，把它设为 `false`
2. 在 DSH 前部署反向代理（nginx/caddy）进行 TLS 终结
3. 网关 Cookie 为 `SameSite=Lax`（[issue #14](https://github.com/islibaodong/dsh-login/issues/14)）：从其他站点打开的弹窗也能带上会话；跨站 POST 与内嵌子请求仍不带 cookie，唯一会改状态的 GET（`/logout`）对 `Sec-Fetch-Site: cross-site` 直接 403，因此登出 CSRF 防护不变。

**排障：公网普通用户"无法添加工作区"？**

几乎从不是 Host 白名单问题（`autoTrustHosts` 已自动学习，登录能通）。0.3.6 起原生目录选择器（`directoryPicker.*`）已对普通用户放行，且 `workspace.create` 限制在调用者沙箱（`workspaceRoot/<username>`）内，原生添加工作区流程可用；`defaultWorkspace`（默认开）也会在首次 `/api` 访问时预置隔离沙箱。若当前版本仍返回 `not permitted for this user`，说明该方法不在本版本 wire 面上：看宿主日志里每个方法只报一次的 `dsh-login: /api/<method> was denied …`（其中带目标 DSH 版本），再用 `node scripts/dump-wire-surface.mjs` 重新同步。
- 若 0.3.7+ 仍返回 `not permitted for this user`，说明该方法不在本版本 wire 面上：看宿主日志里每个方法只报一次的 `dsh-login: /api/<method> was denied …`（其中带目标 DSH 版本），再用 `node scripts/dump-wire-surface.mjs` 重新同步。

## 架构说明：`webserver/request` 页面门禁与原生 fallback

**自 0.3.33 起，fallback 席位始终留给原生 `frontend-static`，`web-runtime` 永不禁用。** 历史版本（≤ 0.3.32）通过 `cordis.patch.yml` 禁用 `web-runtime` 并由 dsh-login 调用 `registerFallback()` 占据 fallback 席位——这样一旦插件自身报错被跳过、卸载，或补丁被用户层覆盖，`/` 就失去服务方（404 黑洞或原生无密码页面）。现在 `src/seam/root-route.ts` 的 `createPageGateListener` 在 `webserver/request` 瀑布（先于命名路由与 fallback 分发）拦截页面导航：

- 未登录的 `GET`/`HEAD` 页面导航（不含 `?token=…`）→ `302 /login`；`/api`、`/assets/`、`/plugins/`、带扩展名的静态文件、`/login`、`/logout`、`/connect` 与 `POST` 等非页面请求一律 `next()` 交给原生路由。
- 已登录访问 `/` 或 `/index.html` → 优先调用原生 `webServer.readResource`（以 `identity.peerForSession` 提供的会话 Peer），保留 `frontend-static` 的 `<base href="./">`、`webserver/index-inject` 注入与响应头，普通用户再叠加 `applyUiGate` 角色图过滤。
- 仅在极简组合（没有 `readResource`）时回退到本地 `gateway.ts` 的静态服务（`distIndex`）；监听器本身包裹 try/catch，任何异常降级为 `next()` 而绝不抛到宿主。

`takeOverWebRuntime` 配置项保留但默认 `false`（仅供完全没有 `web-runtime` 行的极简组合手动开启，提供时永不覆盖已有 `webApp`/`webRuntime` 服务）。卸载或跳过 dsh-login 后，原生 `web-runtime` 与 `frontend-static` 照常工作。

## 运行测试

```bash
# 与 DSH 0.4.0-alpha.1 组合使用需 Node >=24.22.3（该版本保持 engines 下限）。
# 按 lockfile 安装已发布的 DSH 依赖，无需另行检出 DSH 源码。
npm ci
npm test
npm run verify:imports
npm run build
```

`.spec.ts` 文件是标准的 vitest 测试定义，含纯逻辑/多用户相关套件（`users`、`ownership`、`hosts`、`session`、`gateway`、`admin-api`、`capabilities`、`remote-guard`、`remote-web-ui-compat`、`client-bundle`、`settings-panel`、`plugin-entry`、`bridge-list-filter` 等）。`connection`/`api-filter`/`multiuser-e2e` 三个 spec 已在 option A 适配时移除（它们测试的是已删除的 `dsh-host-apiproxy` `/api` 接管）；`dispatch-guard.spec.ts` 覆盖 dispatch-seam 守卫（准入打标、逐用户分发把关、`workspace.follow` 逐帧过滤），`remote-guard.spec.ts` 覆盖 REMOTE 层隔离守卫（含所有权收窄与管理员放行），桥墙（401 + 方法门 + 静默拒绝 + record/filter tee + 供给触发）由 `tests/api-bridge-auth.spec.ts` 覆盖。CI 在 Node 24.22.3 与最新 Node 24.x 上运行全量测试、旧单测冒烟、源码导入检查、构建、`npm run assert:release` 发布卫生检查及已提交产物一致性检查（`prepack` 同样自动执行 `assert:release`）。`scripts/assert-release.mjs` 断言 `dependencies`/`peerDependencies` 为空、`engines.dsh` 有界且不包含已知不兼容宿主版本、`dist/index.js` 无任何外链 `@deepseek-ai/*` 导入。`node --import tsx/esm tests/runner.mjs` 保留为轻量单测冒烟入口；`node tests/integration-runner.mjs` 直接执行标准网关、多用户登录/初始化/退出和完整插件 HTTP 集成用例。

## 项目结构

```
src/
├── index.ts          # Cordis 插件入口：组装下面所有 seam（name='dsh-login'）
├── config.ts         # schemastery 配置 schema（password、distIndex、dataDir、sessionTtl 等）
├── lib/              # 第 0 层——纯工具，不持有插件状态
│   ├── auth.ts       # Cookie 管理 + 常量时间比较工具
│   ├── http-json.ts  # readBody/sendJson 工具 + resolveDshHome
│   ├── serve-static.ts  # node:http 静态回退（dist 根目录约束，ENOENT→404）
│   ├── api-filter.ts # wire 放行清单：USER_ALLOWED / ADMIN_ONLY_METHODS / HOST_INTERNAL（346 方法）
│   ├── raw-routes.ts # raw（非 RPC）路由表 + 匹配：issue #13 上传归属（ownership: sessionId-query）
│   └── boolean-setting.ts  # live + 持久化的 {enabled} 运行时开关，被各管理开关复用
├── state/            # 第 1 层——存储与持久化状态
│   ├── session.ts    # SessionStore：会话（用户 + 管理员标记）+ TTL 过期
│   ├── users.ts      # UserStore：用户记录、scrypt 哈希、凭据持久化（串行写、503 关闭式失败）
│   ├── ownership.ts  # OwnershipIndex: sessionId → 用户名索引（去抖写 JSON 文件）
│   ├── hosts.ts      # TrustedHosts: 信任主机白名单（去抖 JSON 持久化）
│   ├── workspace-setting.ts  # 默认用户工作空间 runtime 开关（继承 BooleanSetting）
│   └── provision.ts  # DefaultWorkspaceProvisioner：按用户沙箱 + registry 工作区 + 种子会话
├── policy/           # 第 2 层——只依赖 lib + state 的纯决策函数
│   ├── capabilities.ts  # 能力发现（deriveCapabilities）+ 读探针分类
│   ├── remote-guard.ts  # REMOTE 层隔离守卫（wrapRemoteGateway + createRemoteIsolation）
│   ├── ui-gate.ts    # 按角色的整 UI 门控：过滤下发的 __DSH_BOOT__ 图
│   └── bridge-list-filter.ts  # owned 会话闭包 + session/workspace.list 响应收窄
├── seam/             # 第 3 层——DSH 强制 seam
│   ├── gateway.ts    # 本地网关（极简组合回退用 serveStatic + peer-aware 首页渲染）
│   ├── root-route.ts # webserver/request 页面门禁（登录跳转 / 原生 readResource 委托）
│   ├── api-bridge-auth.ts  # 共享 /api 桥墙：401 + raw 门 + 方法门 + 响应观察 tee
│   ├── dispatch-guard.ts   # 准入打标 + 逐用户分发把关 + workspace.follow 逐帧过滤
│   ├── web-auth.ts   # connection.authentication provider：cookie → 打标的 owner Peer
│   ├── host-session-access.ts  # 惰性宿主侧会话面，供供给/列表探针
│   ├── web-runtime.ts  # ensureWebApp（仅补缺）与 legacy webRuntime 兼容工具（默认不接管）
│   ├── remote-web-ui-compat.ts  # remote-web-ui settings 兼容（配对绕过、公网主机）
│   └── glue.ts       # 部署侧组合胶水（dshLoginOwnership 服务）
├── http/             # 第 4 层——插件自有的 HTTP 路由
│   ├── login-api.ts  # POST /api/auth/login + logout + setup
│   ├── admin-api.ts  # /api/auth/me + /api/auth/capabilities + /api/auth/admin/*
│   ├── login-i18n.ts # 登录/初始化页 zh/en/ru 文案、Accept-Language 协商、页内切换器
│   └── login-page.ts # 登录页与设置页 HTML
└── client/
    └── settings-panel.client.js  # 浏览器半边（纯 JS）：用户管理/账户分区，主题令牌样式
tests/（29 文件 / 380 用例全绿）
└── *.spec.ts         # vitest 测试定义
```

层目录编码了依赖方向——**`lib ← state ← policy ← seam ← http ← index`**，没有任何反向 import（靠评审而非 lint 保证）。`index.ts` 是唯一的组合根。

## 许可证

MIT
