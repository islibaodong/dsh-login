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
- 🙈 **会话隔离** —— 普通用户只能看到、操作**自己**的对话（含其派生的子代理/分叉）；桥墙对普通用户拒绝白名单外的方法，并把 `session.list`/`workspace.list` 响应收窄为自己拥有的会话；dispatch-seam 守卫对每次分发做归属校验，并对 `workspace.follow`、`session.searchStream`（rc.1 起）、`session/control`、`sessionStatus/follow` 与 `$events` 流逐用户过滤帧；其他人的会话、消息、工作区、搜索命中与事件流一律不可见；凭据、宿主设置等管理域整体禁用
- 🎭 **整 UI 角色门** —— 普通用户的页面在返回前会过滤客户端引导图（`window.__DSH_BOOT__`），admin 专属 UI 插件不再挂载（`uiRoleGate`，默认开）
- 🛠 **用户管理** —— 主界面左侧栏的管理员专属「用户管理」入口（点开即整版面版块）；在主界面里它是一张完整的整页：页头（hero）、账户总数 / 在线 / 已禁用 三个统计块，之后再按块划分（带首字母头像列与细线行的账户列表、新建用户、访问白名单、以及「登录与访问」块——三个开关以细分隔行呈现）；在「设置 → 用户管理」里仍保持紧凑的卡片栈。版块内的「侧边栏显示」开关可即时隐藏/显示该入口；内含最后登录时间、在线会话数、重置密码、禁用、删除；禁用/删除/改密会**立即吊销**该用户的现有会话。「设置 → 用户管理」始终保留，作为回退入口
- 👑 **管理员例外** —— 管理员不受隔离限制，可见全部会话，可配置宿主
- 🚪 **登出** —— 每个用户的设置面板里都有登出入口
- 🌐 **远程访问友好** —— 通过 frp/隧道或局域网 IP 访问 GUI 无需手改 `trustedHosts`：`/api` 主机信任围栏使用「实时有效集」（LAN 字面量 + `trustedHosts` + 已学习主机），且任何成功登录都会把请求 Host 学进持久化白名单，可在「设置 → 用户管理」里增删管理
- 🌍 **登录页与面板多语言** —— 登录/初始化页面按 `Accept-Language` 协商简体中文 / English / Русский，页内切换器记住选择（`localStorage`）；用户管理面板跟随 DSH 语言（宿主未提供俄语时自动注册）。用户名支持字母、数字、`_`、`-`（最长 32 位）或有效邮箱地址

---
## 当前状态

**当前仓库版本：`@islibaodong/dsh-login@0.3.38`** —— DSH **`0.4.1-alpha.2`** 兼容版本（宿主门禁仍为 `engines.dsh: >=0.4.0-rc.1 <0.5.0-0`，Node 范围不变）。构建/测试依赖更新到 DSH `0.4.1-alpha.2` / Cordis `4.3.1-alpha.3`；新的 wire 快照为 **348** 个方法（**161 user / 186 admin / 1 host-internal**），增量 +3 / −1：`sidechat.archiveUnused` → `sidechat.deleteUnused`，另新增 `workspace.deleteSession` 与 `workspaceFiles.writeBytes`。归属守卫在分发前校验会话 id 或文件 scope id；无需修改运行时 seam。全量测试 **29 文件 / 402 用例**本地全绿（含针对已构建 alpha.2 checkout 的实时注册表交叉检查），旧冒烟 **40/40**，`verify:imports` / `build` / `assert:release` 全过（2027-01-02 复查）。DSH `0.4.1-alpha.2` 仍**没有原生本地多用户账号或角色**；整 UI 角色门仍评估为可纯插件实现、本次未实现。取代 `0.3.37`；DSH `0.4.0-alpha.x` 请锁定 `0.3.34`，更旧 DSH 请锁定 `0.3.32`。见 [0.3.38 适配说明](docs/adapt-dsh-0.4.1-alpha.2.md)。

> **npm 发布状态（2027-01-02）：** 官方 npm `latest` 仍是 **`0.3.35`**。**`0.3.38` 已进入官方暂存队列但尚未发布：** stage `d75bebad-9a7b-45a6-bb3f-1a2b7444bb72`（public/`latest`，创建于 `2027-01-02T04:21:45.813Z`，状态 `staged`，SHA-1 `75c8617ba99c2798bcc5a8238cb4a2835a363895`）。已下载官方队列 tarball，核对 SHA-1 通过，且解包后的 42 个文件与发布提交 `a268e68` 逐字节一致。提供的凭据是 stage-only：对该 stage 的 `npm stage approve` 尝试返回 `E404`，官方 `latest` 没有变化。旧的 `0.3.37` stage（`20abde1d-3321-4f63-972c-8e28fa8b0593`）也仍在队列中；请批准 **`0.3.38`**，不要批准旧 stage。源码 tag 不等于 npm 可安装：请查看官方 registry 与 [`PUBLISHING.md`](docs/PUBLISHING.md)。需要具备 2FA 的维护者在 npm Staged Packages 中批准 `0.3.38`（或在交互终端运行 `npm stage approve <stage-id>`），然后确认官方 `latest` dist-tag 与 tarball。不要重复暂存已有版本（`E409`）。批准前请使用 Git tag 或兼容的已发布版本。

### 版本兼容、安装与升级

| dsh-login 版本 | 目标 DSH（`engines.dsh` / peer 门禁） | Node 要求 | 运行姿态 |
|---|---|---|---|
| **0.3.38**（当前源码版本；npm stage 待批准） | `>=0.4.0-rc.1 <0.5.0-0`（构建/测试重定到 `0.4.1-alpha.2`；较早获准宿主经旧 wire 别名继续可用） | `^24.22.3 \|\| >=26.13.1` | DSH `0.4.1-alpha.2`：Cordis `4.3.1-alpha.3`，刷新为 **348** 方法（**161 user / 186 admin / 1 host-internal**），归属守卫覆盖会话删除、旁会话清理与文件保存。运行时 seam 未变 |
| **0.3.37**（上一版；npm stage 待批准） | `>=0.4.0-rc.1 <0.5.0-0`（构建/测试基于 `0.4.1-alpha.1`） | `^24.22.3 \|\| >=26.13.1` | DSH `0.4.1-alpha.1`：346 方法；`accountNotifications.*` 管理员三件套及旧 `account.*` 别名。相同的原生运行姿态与 seam |
| **0.3.36**（安全基线） | `>=0.4.0-rc.1 <0.5.0-0` | `^24.22.3 \|\| >=26.13.1` | 递归校验嵌套 ID 归属、保留共享工作区会话创建、普通用户可回复转发的 `$events` 提问/审批。与 0.3.35 相同的原生运行姿态 |
| **0.3.35**（`0.4.0-rc.1` 兼容基线；当前 npm `latest`） | `>=0.4.0-rc.1 <0.5.0-0`（实测 `0.4.0-rc.1`） | `^24.22.3 \|\| >=26.13.1` | 原生 `web-runtime` / `frontend-static` / `connection` 保持启用并持有 fallback 席位；卸载或跳过 dsh-login 后原生 `dsh web` 完整可用。Cordis 4.3 冒号服务键、`session.searchStream` 与多流隔离、raw 路由及 `/open-in-app/open` 加固。在 `0.4.0-alpha.1` 上会被门禁干净跳过 |
| **0.3.34**（DSH `0.4.0-alpha.x` 请锁定此版） | `>=0.4.0-alpha.1 <0.5.0-0`（实测 `0.4.0-alpha.1`；数值范围虽含 rc.1，但 `0.3.34` **未**适配 rc.1，仅限 `<0.4.0-rc.1` 使用） | `^24.22.3 \|\| >=26.13.1` | 原生 `web-runtime` / `frontend-static` / `connection` 全部保持启用。用于 DSH `0.4.0-alpha.1`（在该宿主上 `0.3.35` 会被 `engines.dsh` 跳过）。`dist/` 构建可复现 |
| **0.3.32**（旧宿主请锁定此版） | 无 `engines.dsh` 字段；peer 范围覆盖 `0.1.5` … `0.4.0-alpha.1`。仅用于 DSH **`<0.4.0-alpha.1`**（`0.3.0-rc.x` 及更早受支持版本） | `^22.19.0 \|\| >=24.0.0` | 旧架构：在补丁中禁用 `web-runtime` 并通过 `registerFallback()` 抢占 fallback 席位。请勿给 `<0.4.0-rc.1` 旧宿主安装 `0.3.35`——它的 `engines.dsh` 门禁会让 DSH 自动跳过 |

- **DSH `0.4.1-alpha.2`、`0.4.1-alpha.1`、`0.4.0-rc.2` 或 `0.4.0-rc.1`（任何 `>=0.4.0-rc.1 <0.5.0-0` 宿主）：** 先把 Node 切到 **24.22.3+**（若默认 Node 较旧，先通过 nvm/fnm 等切换后再启动 DSH），再安装：
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login          # 本版本在 npm 可用之后；目前官方 @latest 仍是 0.3.35
  # 或显式锁定：
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.38
  ```
- **DSH `0.4.0-alpha.1`（及 `<0.4.0-rc.1` 的 `0.4.0-alpha.x` 宿主）：** 务必显式锁定 **`0.3.34`**——不要用 `@latest`（`0.3.38` 要求 `>=0.4.0-rc.1`，DSH 会按 `engines.dsh` 跳过它；反之也不要在 `0.4.0-rc.1` 上跑 `0.3.34`——`0.3.34` 的数值范围虽覆盖 rc.1，但没有 rc.1 的流过滤与 raw 路由适配，仍引用已下线的 `session.search`）：
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.34
  ```
- **旧版 DSH（`<0.4.0-alpha.1`，如 `0.3.0-rc.x`）：** 务必显式锁定 `0.3.32`——0.3.33 及以后不要用 `@latest`：
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.32
  ```
- **为什么不再用 `0.3.33`：** `0.3.33` 运行时本身正常（同样通过了真机实测），但它的 `dist/` 在有本地 `E:/code/deepseek-harness` checkout 的机器上构建，esbuild 跟随 `tsconfig.json` 的 `paths` 把本机源码打进了产物/sourcemap，导致 CI 上构建出的 `dist/` 与提交不一致，`git diff --exit-code -- dist/` 门禁失败。`0.3.34` 用 `tsconfigRaw` 隔离了 `paths`，并在 `assert:release` 中拒绝越界 sourcemap sources，确保先过 CI 再发布。`0.3.33` 用户直接升级到 `0.3.34` 即可。
- **从 `dsh-login ≤ 0.3.32` 升级到 `0.3.38` 的存量 profile：** 旧版把 `@deepseek-ai/dsh` 写在 `dependencies` 并带一长串 `peerDependencies`，可能在 `<profile>/node_modules` 里残留旧版 `@deepseek-ai/*` 核心包并遮蔽宿主包。请先关闭 `dsh web`，执行 `dsh plugin --profile web remove @islibaodong/dsh-login` 后再执行 `dsh plugin --profile web add @islibaodong/dsh-login@0.3.38`（DSH `0.4.1-alpha.2` / `0.4.1-alpha.1` / `0.4.0-rc.2` / `0.4.0-rc.1`；DSH `0.4.0-alpha.1` 请用 `@0.3.34`）（不要在 DSH 托管的 profile 里手动跑 `pnpm install --force`），并检查用户层 `<profile>/cordis.patch.yml` 是否残留 `- id: web-runtime` / `disabled: true` 或手写 `takeOverWebRuntime: true` 覆盖。完整清理说明见 [`docs/adapt-dsh-0.3.33-resilience.md`](docs/adapt-dsh-0.3.33-resilience.md)。

### 最近更新

- **0.3.38 — DSH 0.4.1-alpha.2 兼容。** 把所有 DSH `devDependencies` 更新到 `^0.4.1-alpha.2`，Cordis / `cordis-plugin-include` / `cordis-plugin-loader` 更新到 `~4.3.1-alpha.3` / `~1.3.1-alpha.3`，`schemastery` 更新到 `~3.21.1-alpha.3`；`npm install` 生成的锁文件干净解析依赖树。从构建好的 `dsh-v0.4.1-alpha.2`（`361c7c02`）重新导出快照为 **348** 方法（**161 user / 186 admin / 1 host-internal**，+3 / −1）：`sidechat.archiveUnused` → `sidechat.deleteUnused`（alpha.1 的旧拼写在 `engines.dsh` 范围内保留窄别名），另新增 `workspace.deleteSession` 与编辑器保存 `workspaceFiles.writeBytes`。三项新增都限于 user 侧：现有归属守卫在分发前校验请求 `sessionId` 或 `workspaceFileScopeId`，并新增自己的调用可达、他人的调用被拒的回归测试。`writeBytes` 没有超出既有 `readBytes` / `terminal.*` 的单文件宿主访问类别，且仍必须持有已授权 scope。Cordis `4.3.1-alpha.3` 让 Fiber 成为 thenable；共存测试保留原始 fiber 并单独 await，仍覆盖真实 `dispose()`。运行时 seam、`engines.dsh` 与无宿主依赖/peer 策略未改。Node 24.22.3 上 **29 文件 / 402 用例**、旧冒烟 40/40、`verify:imports`、`build`、`assert:release` 全通过。alpha.2 仍没有原生本地多用户账号/角色系统，整 UI RBAC 结论不变。[适配说明与 RBAC 评估](docs/adapt-dsh-0.4.1-alpha.2.md)。
- **0.3.38 发布记录（2027-01-02）。** 源码发布提交 `a268e685fdccf595e9fdc12bf7c01b0517136694` 与附注 tag `v0.3.38` 已推送到 `origin/master`；GitHub Actions 运行 [53247414129](https://github.com/islibaodong/dsh-login/actions/runs/53247414129) 的两个 Node 24 任务全过。官方 npm stage `d75bebad-9a7b-45a6-bb3f-1a2b7444bb72`（`0.3.38`，public/`latest`，创建于 `2027-01-02T04:21:45.813Z`）已到 `staged`；下载的 tarball SHA-1 为 `75c8617ba99c2798bcc5a8238cb4a2835a363895`，解包 42 个文件与发布提交逐字节一致。提供的 stage-only token 无法批准（`E404`）；官方 `latest` 仍是 `0.3.35`，旧 `0.3.37` stage 也仍在队列。该暂存 tarball 封存在 `a268e68`，因此本条后续发布记录只在 `master`，不在 tarball 内。必须由具备 2FA 的维护者批准 `0.3.38` stage。
- **2027-01-01 定时检查——没有更新的 DSH 发布；0.3.37 仍待维护者批准。** 再次核对 GitHub releases/tags、远端 `master` 与官方 npm：DSH `0.4.1-alpha.1` 仍是最新（tag 与 `master` 均为 `c66d0951286d8351e85186dc50d660ae2703ba4c`），`latest=next=0.4.0-rc.2`、`alpha=0.4.1-alpha.1`；`0.3.37` 仍是兼容的源码版本，无需改动源码或升版。本地 `E:\code\deepseek-harness` checkout 仍停在 `dsh-v0.4.0-alpha.1`（`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`）；兼容性验证使用构建好的 `E:\code\deepseek-harness-wt-041a1` 工作树（`dsh-v0.4.1-alpha.1`，`c66d0951`）。在 Node 24.22.3 上重新运行本地检查：**29 文件 / 400 用例**、旧冒烟 **40/40**、`verify:imports`、`build`、`assert:release` 全部通过；受版本跟踪的 `dist/` 无变化。RBAC 结论不变：DSH 仍没有原生本地多用户账号或人类角色模型，dsh-login 继续使用自有账号体系与管理员/普通用户两档整 UI 门禁（任意命名角色仍可纯插件实现，约 2–3 人日）。npm stage `20abde…0593` 仍是 `staged`；用现有 token 再次尝试批准仍返回 `E404`，官方 `latest` 仍是 `0.3.35`。
- **0.3.37 — DSH 0.4.1-alpha.1 兼容。** 把所有 DSH `devDependencies` 更新到 `^0.4.1-alpha.1`、Cordis 到 `~4.3.1-alpha.1`、`cordis-plugin-include` / `cordis-plugin-loader` 到 `~1.3.1-alpha.1`、`schemastery` 到 `~3.21.1-alpha.1`；干净的 lockfile 无需 `--force` / legacy peer 参数即可解析 alpha 依赖树。从构建好的 `0.4.1-alpha.1` checkout 重新导出的快照仍为 **346** 个方法（**159 user / 186 admin / 1 host-internal**）：唯一 wire 变化是 `account.getNotifications` / `account.getNotificationContent` / `account.reportNotificationEvent` → `accountNotifications.*`，三者仍仅限管理员。`src/lib/api-filter.ts` 也兼容三个 rc.x 旧拼写，因为 `engines.dsh` 仍包括 `0.4.0-rc.1` / `0.4.0-rc.2`；这些别名不属于最新的精确快照，也不会给普通用户额外权限。`engines`、依赖/peer、运行时 seam 与原生运行姿态均未改动。新增一个回归测试（旧/新账号通知三件套及管理员限制），全量 **29 文件 / 400 用例**；测试也会用构建好的 alpha.1 checkout 交叉检查实时注册表。DSH 0.4.1-alpha.1 没有新增本地多用户账号存储或人类角色模型；本版本仍是管理员/普通用户两档门禁。[适配说明与 RBAC 评估](docs/adapt-dsh-0.4.1-alpha.1.md)。
- **0.3.36 — 0.3.35 的安全与提问回复补丁。** [PR #16](https://github.com/islibaodong/dsh-login/pull/16)：归属守卫递归检查嵌套参数里的每个受保护字段（如 `args.request.sessionId`、`request.address.sessionId`），拒绝前刷新会话归属以保留新建子代理会话的可用性，且在共享工作区中保留 `session/create`，同时继续检查其他 ID。[PR #17](https://github.com/islibaodong/dsh-login/pull/17)：已登录普通用户可提交 `$events/result` 回答转发的审批 / `ask_user_question` 弹窗；未登录与其他未知端点仍被拒绝。新增 5 个回归用例（29 文件 / 399 用例）。DSH 兼容性、依赖与 `engines` 与 0.3.35 相同。
- **0.3.35 — 适配 DSH 0.4.0-rc.1：Cordis 4.3 冒号服务键、`session.searchStream` 与跨用户流隔离、raw 路由及 `/open-in-app/open` 加固。** `devDependencies` 重定到 `@deepseek-ai/dsh@0.4.0-rc.1`（Cordis `~4.3.0`、`cordis-plugin-*` `~1.3.0`、`schemastery` `~3.21.0`），`engines.dsh` 收紧为 `>=0.4.0-rc.1 <0.5.0-0`（让 DSH `0.4.0-alpha.1` 按门禁干净跳过 0.3.35 而非带病加载；`0.4.0-alpha.1` 请锁定 `0.3.34`）。源码改动：`src/index.ts` 改用 `connection:authentication` 冒号限定 `ctx.inject` 键（Cordis 4.3 把 `connection.authentication` 归入 `connection:authentication` 命名空间）；对构建好的 `dsh-v0.4.0-rc.1` 重新导出 wire 快照，总数保持 **346**（**159 / 186 / 1**），仅 `session.search` → `session.searchStream`（`WIRE_SURFACE_DSH_VERSION = '0.4.0-rc.1'`）；`tests/wire-surface.spec.ts` 活注册表交叉校验增加 checkout `package.json` 版本必须等于钉住版本的跳过条件。dispatch-seam 新增四条流过滤：`session.searchStream` 的 `matches` 条目、`session/control`、`sessionStatus/follow` 与 `$events`（上游对这些流只走 `remoteAccess.allows`，对 owner Peer 不过滤，不过滤普通用户就会收到他人的搜索命中、control 投影、已读角标与事件）。raw 路由加固：`RAW_ROUTES` 纳入 `GET|HEAD /api/session.export` 与 `/api/session.markdown`（所有方法均校验 `sessionId` 归属且先于 POST 早退），14 个 `ADMIN_ONLY_RAW_PATHS` 任意方法回 `403` 且不触发 `onUnknownMethod` 误报，`POST /open-in-app/open` 在页面门禁瀑布上直接对非管理员回 `403`（此前绕过桥墙与非 GET 页面检查、可在宿主启动应用）。版本号 `0.3.35`，`assert-release-lib.mjs` 的 `KNOWN_SUPPORTED_BASELINE = '0.4.0-rc.1'`；全量 **29 文件 / 394 用例**（较 0.3.34 增加 14 个用例）。**2026-12-27 真机实测通过**：打包的 `0.3.35` tarball 安装到构建版 DSH `0.4.0-rc.1`（Node `24.22.3`、隔离 `DSH_HOME`），**41/41 项适用运行时检查 + 9/9 项补充检查全过**——安装新增 `@deepseek-ai/*` 影子包为 0；原生 `web-runtime`/`frontend-static`/`connection` 全程 active；匿名页面 `302 /login`、`/api` `401`；插件挂载时新启动 token 的 `?token=` 换 cookie 仍返回原生 `303`，但仅凭原生 cookie 过不了 dsh-login 的 `dsh_session` 页面墙（`302 /login`）；管理员/普通用户能力面 **345 / 159**（严格子集）；普通用户 `session.list` `result.ok: true`，而 `credentials.describe`/`workspace.updateEnvironment`/已退役 `session/search` 回静默 `result.error.code === 'forbidden'` 信封；跨用户 `session.export`/`session.markdown` `403`（自己的 `200`）；`ADMIN_ONLY_RAW_PATHS` `403`；`/open-in-app/open` 普通用户 `403`、管理员到达上游参数校验 `400`（未启动任何应用）；匿名 WS `401`、带 `dsh_session` 的 WS `101`；重启后用户持久化；真实图与注入测试 bundle 的图经 `applyUiGate` 后均通过上游 `parseBootManifest`；卸载后原生 token-only 登录完整恢复。详见[适配说明](docs/adapt-dsh-0.4.0-rc.1.md)。
- **0.3.34 — 构建可复现（`dist/` 与本机 checkout 无关），承载 0.3.33 全部启动加固。** `scripts/build-host.mjs` 通过 `tsconfigRaw` 去掉 `paths` 传给 esbuild，避免把 `E:/code/deepseek-harness` 本地源码打进运行时 bundle（仓库 `tsconfig.json` 的 `paths` 仅保留给 vitest 类型解析）；`scripts/assert-release-lib.mjs` 新增 sourcemap `sources` 校验（拒绝盘符/UNC 绝对路径、`../` 越界或 `src/` 以外的文件），`tests/release-surface.spec.ts` 新增 3 个用例锁定（全量 **29 文件 / 380 用例**）。npm 上已将 `0.3.33` deprecate 并指向 `0.3.34`。**2026-12-26 真实环境实测通过**：打包的 `0.3.34` tarball 安装到隔离 `DSH_HOME`（宿主 DSH `0.4.0-alpha.1`、Node `24.22.3`、端口 `3995`）**26/26 项检查全过**——安装后 profile `node_modules` 新增 `@deepseek-ai/*` 数量为 **0**；管理员 `GET /` 由原生 `web-runtime` SPA 提供、普通用户页面经 `applyUiGate` 裁剪且保留 `__DSH_BOOT__`；管理员/普通用户能力面 **345 / 159**（严格子集）；普通用户 `session.list` 返回 `result.ok: true`，`credentials.describe` 返回 HTTP 200 `server-response` 静默拒绝信封 `result.error.code === 'forbidden'`；卸载插件后原生 `/?token=…` 登录恢复（`303` 换 cookie → `/` `200` SPA）。
- **0.3.33 — 启动不中断（host-safe）加固：不再禁用 `web-runtime`、零宿主依赖、宿主版本门禁（已被 0.3.34 取代）。** 移除 `dependencies`（含 `@deepseek-ai/dsh`）与全部 `peerDependencies`（`schemastery` 内联打包进 `dist/index.js`），改用 `engines.dsh` 让 DSH 在不兼容时自动跳过本 bundle 而非带毒启动；`cordis.patch.yml` 不再禁用 `web-runtime`，dsh-login 不再抢占 fallback 席位，改为在 `webserver/request` 瀑布做页面门禁（原生 `frontend-static` 继续提供首页/静态资源，`connection` 继续管理 `/api` 与 `/?token=…`）；`takeOverWebRuntime` 默认改为 `false`；`remote-web-ui` 兼容层改为不抛错、无未捕获拒绝（杜绝 `installFailLoud` → `exit 1`）；凭据读取/解析失败返回 503 关闭式失败（绝不暴露首登初始化），并发首登在锁内串行化只产生一个管理员；`scripts/assert-release.mjs` 发布门禁拦截任何宿主依赖/越界 `engines.dsh`/外链运行时导入。详见[启动加固说明](docs/adapt-dsh-0.3.33-resilience.md)。
- **0.3.32 — DSH 0.4.0-alpha.1 — 工作区环境 + worktree UI 拆分。** 线面 **339 → 346**（**159 user / 186 admin / 1 host-internal**，+17 / −10）。dispatch 守卫同步上游 workspace 环境下发模型（baseline `environments`、`environment`/`environmentRemoved` 帧、按 owner 过滤、合成 resync）；六个会话内 `forgePanel.*` worktree 调用迁移为十个 `worktreeUi.*`；`workspace.updateEnvironment`、`agentPresets.label` 与改为宿主寻址的整个 `execHostOption.*` 族归 admin；`session.resumeQueue`、`workspace.checkResources` 为 user 侧。DSH 新增 DeepSeek 云账号登录，但仍**没有本地多用户账号或角色**。已用打包的 0.3.32 tarball 实测。详见[适配说明](docs/adapt-dsh-0.4.0-alpha.1.md)。
- **0.3.31 — DSH 0.3.0-rc.4 — 多语言 + 邮箱用户名。** 登录/初始化页面和用户管理面板支持简体中文、English、Русский：服务端按 `Accept-Language` 的 q 权重协商，页内切换器将选择保存在 `localStorage`。用户名也支持有效邮箱地址。DSH 版本未变：线面仍为 **339** 个方法（**158 user / 180 admin / 1 host-internal**），所有准入 seam 未改。
- **0.3.30 — DSH 0.3.0-rc.4 — 稳定化版本。** 版本号发布 + 回移植的 bash 运行时描述修复（`tool-bash` / `ui-tool`），无 `@Remote` 变化。线面保持 **339**（158 / 180 / 1），十一条准入 seam 包仅改版本字段；已用打包的 0.3.0-rc.4 tarball 在真实 `dsh web` 上验证。详见[适配说明](docs/adapt-dsh-0.3.0-rc.4.md)。

更早版本见 [GitHub Releases](https://github.com/islibaodong/dsh-login/releases)。

### 上游多用户观察

**2027-01-02 在 `dsh-v0.4.1-alpha.2`（最新；本次发布的新版本）检查：** alpha.2 仍**没有原生本地用户账号**，没有本地操作员登录、人类角色模型或本地用户身份 UI。`PrincipalMap` 仍只声明 `owner`（`packages/typert/protocol/src/types.ts:455-458`）；实验性的 LiveShare `share-viewer` 是共享主体，不是本地角色。`remoteAccess.registerPolicy` 仍拒绝 `owner`（`packages/api/remote-access/src/index.ts:153`），`allows()` 仍对 owner 短路（`:202`、`:255`），`/api` 精确 Fetch 路由仍对非 owner 一律 403（`packages/client/connection/src/rpc-host.ts:157`）。`RemoteAccessRole` 仍是资源动作策略词汇（`global` / `session` / `workspace`），不是人类角色。alpha.2 的 wire 新增项都是会话/文件操作，不是多用户或角色端点；DeepSeek Platform 的账号通知仍是进程级授权。**评估：** dsh-login 内部单独实现任意命名角色及整 UI 门控仍无需改上游，按 bundle 粒度约 **2–3 人日**，更细的 bundle 内 slot 隐藏另约 **0.5–1 人日/类 slot**；当前仍保持管理员/普通用户两档，等有具体需求再投入。细节见 [`docs/adapt-dsh-0.4.1-alpha.2.md`](docs/adapt-dsh-0.4.1-alpha.2.md) 和 [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md)。**上一次观察（截至 2027-01-01，`dsh-v0.4.1-alpha.1`）：** 证据与上述评估一致：没有原生本地账号或人类角色，alpha.1 的通知改名也未增加多用户端点。

**上一次观察——2026-12-29，`0.4.0-rc.1`：** 上游 DSH 仍**没有原生本地用户账号**——没有本地用户存储、没有面向本地操作员的人类登录、没有角色模型、没有本地用户身份 UI。`packages/api/remote-access` 是面向**非 owner** Peer 的只授权引擎，不拦 owner 主体，而 dsh-login 用户全部以 owner 主体抵达。`PrincipalMap` 仍只声明 `owner`（`packages/typert/protocol/src/types.ts:455-458`），自带非 owner 主体只有 LiveShare 实验性的 `share-viewer`（`device-hub` 是设备模型不是人），`remoteAccess.registerPolicy` 拒绝 `'owner'`（`packages/api/remote-access/src/index.ts:153`），而 `/api` 精确 Fetch 路由对非 owner Peer 一律 403（`packages/client/connection/src/rpc-host.ts:157`）。`RemoteAccessRole` 只是按资源类别（`'global' | 'session' | 'workspace'`）列动作的白名单，**不是**人类角色。DeepSeek 云账号登录（`packages/account`）管理的是进程级上游模型额度授权，不是本地 GUI 操作员。在 `dsh-v0.4.0-rc.1` tag 做大小写不敏感 grep，`multi.?user|multiuser` 仍只有 **1** 处命中（NSIS 安装器宏），`role.?based|\brbac\b` 也只有 **1** 处（`packages/api/remote-access/README.md:2`）。**2026-12-29 在 `0.4.0-rc.1` 复核**（自 2026-12-28 观察以来无新版本、tag 或 npm dist-tag 变化：`latest=next=0.4.0-rc.1`、`alpha=0.4.0-alpha.3`，`stage=0.0.0-stage.1` 仍只是 trusted publishing 空占位包；`origin/master` 仍等于 tag `dsh-v0.4.0-rc.1`，GitHub 最新发布仍是 prerelease `v0.4.0-rc.1`）：wire 面仍为 **346** 个方法（**159 / 186 / 1**），仅 `session.search` 更名为 `session.searchStream`；无任何多用户账号/角色 `@Remote` 端点；实测能力下发管理员 **345**、普通用户 **159**。因此 dsh-login 仍是账号/认证层，每个账号仍是 owner Peer——把本地用户改成非 owner 主体会直接打断 `/api` 精确 Fetch 路由与上游客户端访问钩子，收益为零。任意命名角色的整 UI 角色门**完全可以在插件内实现、无需上游改动**（角色存储 + 一份 `rolePolicy` 同时驱动页面 `applyUiGate`、桥墙与 dispatch 守卫、能力下发及管理端编辑器，约 2–3 人日；`docs/role-based-ui-gating.md` §4 条件 (a) 仍未触发，故默认保持 admin/普通两档）。完整证据见 [`docs/adapt-dsh-0.4.0-rc.1.md`](docs/adapt-dsh-0.4.0-rc.1.md) §4–§5（含 §4.1 12-28 与 §4.2 12-29 复核）。
- **普通用户只能使用会话功能。** 在 option A 下 `/api` 由原生 `connection`/`api-gateway` 持有并按 agent 键控；按用户隔离由三道 seam 组成——前两道随插件内置、默认生效：
  1. **桥墙方法门 + 响应收窄（`apiBridgeAuth`）**——普通用户的 POST 分发只放行 `USER_ALLOWED` 白名单方法，白名单外直接拒绝（`quietDenials` 默认开时回 wire 正确的 forbidden envelope，否则 403）；`session.list`/`workspace.list` 响应收窄为仅含自己拥有的会话/工作区（`session.search` 在 `0.4.0-rc.1` 已下线，替代它的流式 `session.searchStream` 在 dispatch seam 逐帧过滤）。**原始（非 RPC）路由单独分类（[issue #13](https://github.com/islibaodong/dsh-login/issues/13)）：** raw 路径是常量而非线方法，`USER_ALLOWED` 无法描述它们，raw 拦截也不会误触上游改名告警。对非管理员，raw 门在**所有 HTTP 方法**上先于 POST 早退分支执行：归属校验表 `RAW_ROUTES`（`POST /api/session/uploadFileBinary`、`GET|HEAD /api/session.export`、`GET|HEAD /api/session.markdown`，均要求 `?sessionId=` 归调用者，否则字节到达上游 handler 之前直接回可识别的 JSON `{ ok: false, error: { code: 'forbidden' | 'invalid-arguments' } }`）以及 14 个管理专属路径 `ADMIN_ONLY_RAW_PATHS`（任意方法一律 `403`）。其他非 POST `/api` 路径（如媒体预览 `/api/file`）对已登录用户放行——该能力类别已通过 `terminal.*`/`directoryPicker.*` 开放，详见 `docs/adapt-dsh-0.4.0-rc.1.md`（`src/lib/raw-routes.ts` 保证表内路径与线面不相交）。
  2. **dispatch-seam 守卫（0.3.12 起内置，自动生效——修复 [issue #11](https://github.com/islibaodong/dsh-login/issues/11)）**——连接准入要求浏览器路径携带有效 dsh-login 会话（含 `/api/remote.mux` WebSocket upgrade），并把 dsh-login 身份打标到每个浏览器 peer；分发 seam（`dispatchRpc`/`openWireStream`）随后对每次浏览器调用逐用户把关：非 user 方法拒绝、全部 id 参数（`sessionId`/`workspaceId`/`agentId`/…）过归属校验、宿主流端点逐帧过滤——`workspace.follow` 镜像上游 per-principal 语义（baseline 收窄、delivered 集合记账、可见性丢失 replace 重同步、未知帧 fail-closed，0.4.0-alpha.1 起含每个 workspace 的 `environments` 与 `environment`/`environmentRemoved` 帧），并自 0.3.35（DSH `0.4.0-rc.1`）起新增过滤 `session.searchStream`、`session/control`、`sessionStatus/follow` 与 `$events`（上游只按 `remoteAccess.allows` 过滤这些流，而它对 owner Peer 恒为 `true`，不过滤就会把他人搜索结果、projection 变更、已读状态与事件推给普通用户）。未打标 peer（launch-token CLI/SDK、宿主内部调用）保持上游原语义。
  3. **REMOTE 层守卫（`wrapRemoteGateway`，导出、可选）**——面向部署方的组合原语，包装网关公开 API（见 [`docs/compose-guard.md`](docs/compose-guard.md)）；0.3.12 起内置守卫已覆盖浏览器流量，组合它属于额外的纵深防御。
  其余一律禁止：
- 物理层允许清单：面向用户的线方法面（`USER_ALLOWED`，DSH 0.4.1-alpha.2 实际暴露的 348 个方法中的 161 个；三个改名的 rc.x `account.*` 通知拼写仍保留为仅限管理员的窄兼容别名）——`session.*`（prompt/selectModel/fork/attachment、events/observe/state 族等）、`workspace.*`、`goals.*`、`subagents.*`、`terminal.*`、`job.*`、`workspaceFiles.*`/`officeKit.*` 文档预览与编辑保存面、`llm.*` 模型选择读取、`skills.list`、`commands.*`、`directoryPicker.*`、`schedule.*`、`speech.*`、`userQuestions.*`（含 rc.3 新增的 `holdTimeout`/`watchTimeout`）、`messageFeedback.*`、`sessionFeedback.record`、`fileUploads.upload`、`fileReferences.list`、`permissionPresets.catalog`/`set`、`sessionStatus.mark`/`follow`、`productAnalytics.*`、`cotTranslation.*`、`sessionReferenceResolver.candidates`、`remoteAccess.follow` 授权流、按会话的 forge 面（`forgePanel.*`、`toolResults.watch`、`actionCards.act`、`pluginRecommendations.describe`），0.3.23 新增的「只作用于调用者 Session 或拥有的 Workspace」的方法（`sidechat.fork`、`sidechat.deleteUnused`、`models.catalog`、`workspace.archiveAllSessions`；此前同列的四个 `environmentOption.*` 旧别名已在 rc.2 退役），以及 0.3.25 同类的 `rewind.rewind`、`terminal.handBack`、自助的 `deviceHub.presence`/`reportBrowserDetails`/`reportRecognition`，和 0.4.0-alpha.1 新增的十个会话内 `worktreeUi.*`（替代六个被移除的 `forgePanel.*` worktree 调用）、`workspace.checkResources`、`session.resumeQueue`；`session.search`（在 `0.4.0-rc.1` 更名为 `session.searchStream`）、`session.page` 与会话寻址的 `execHostOption.clearSelection`/`setSelection`/`state` 已移除，改为宿主寻址的 `execHostOption.*` 族归 admin），以及 0.4.1-alpha.2 的新增项（`sidechat.deleteUnused`、`workspace.deleteSession` 与经 scope 校验的编辑器保存 `workspaceFiles.writeBytes`；alpha.1 的 `sidechat.archiveUnused` 拼写保留为兼容别名）；其他任何线上方法都会被拒绝。清单对 wire 面是穷尽的：上游改名或新增方法而没分类时，`tests/wire-surface.spec.ts` 会失败（见 [`docs/adapt-dsh-0.2.1-rc.2-issue-4.md`](docs/adapt-dsh-0.2.1-rc.2-issue-4.md)）
   - 管理员专属域（`ADMIN_ONLY_METHODS`，186 个）：`credentials.*`、`settings.*`、`agentPresets.*`、原生插件管理器（`pluginManager.*`、`pluginMarket.*`、`pluginRegistryProbe.*`、`pluginInventory.*`）、`dynamicCordisRunner.*`、`claudeCodeMods.*`、`account.*` 命名空间及新的 `accountNotifications.getNotificationContent` / `getNotifications` / `reportNotificationEvent` 三件套（同一个进程级上游 DeepSeek Platform 授权；三个旧 `account.*` 通知名仍为仅限管理员的别名）、CUA 宿主面（`cuaAccess.*`，含 rc.2 的宿主级 `animationsAvailable` 标志）、`schedule.deleteInactive`、`liveshareShares.*` 分享管理面，以及「动到宿主级凭据、宿主资源或实时插件图」的方法——22 个按 URL 寻址的 `forgePanel.review*`（宿主 forge 凭据可合并任意 PR）、`connectorAccounts.*`、`remoteConnection.*`、`pluginEvents.follow`、`desktopFiles.*`（宿主路径与启动应用）、`imConnector.*`（实例级机器人注册表/密钥）、`sessionAutoResume.decide`/`watch`（所有中断会话）、`models.initializeDefaultModel`（宿主级默认模型）、`cuaAccess.setSystemInputBlocked`/`systemInputConfiguration`、`agentPresets.composed`、`appCast.*`、设备目录（`deviceHub.list`/`requestLogout`），`forgePanel`/`connectors` 的宿主控制面，以及 0.4.0-alpha.1 的宿主权限新增项：`workspace.updateEnvironment`（重写原始宿主目录，按归属守卫无法检查的不透明 `environmentId` 寻址）、`agentPresets.label`、宿主寻址的 `execHostOption.connect`/`createWorkspace`/`listDirectories`/`watchHosts`（枚举并连接所有已配置执行宿主、创建占位 Workspace）
  - 宿主内部：`workspace.initializeDefault`（首次使用的内部管线，对用户拒绝且从不对外通告）
  - 未知方法（不在本版本 wire 面上）会在宿主日志里按方法名报一次并带上目标版本，于是上游改名留下的是诊断信息而不是用户侧的静默拒绝——用 `node scripts/dump-wire-surface.mjs` 从 checkout 重新生成 `src/lib/api-filter.ts`
  - 工作区级变更按 `workspaceId` 所有权守卫：普通用户只能对「含自己会话」的工作区执行 `rename`/`delete`/`insertBefore`，`create` 只能落在自己的沙箱目录（`workspaceRoot/<username>`）内——既动不了他人的工作区，也不能把工作区指向任意宿主目录
  - 物理层非 RPC 通道在桥墙统一拦截（早于 `POST` 早退分支）：`POST /api/session/uploadFileBinary`、`GET|HEAD /api/session.export` 与 `GET|HEAD /api/session.markdown` 均要求 `?sessionId=` 属于调用者（`0.3.35` 补齐了 `GET|HEAD` 导出/markdown 的归属校验——上游这两个 handler 本身不查归属）；缺 `sessionId` 回 `400`、他人 `sessionId` 回 JSON `403 forbidden`。14 个 `ADMIN_ONLY_RAW_PATHS`（deliverables 的 `present.*`/`changes.*` open/summary/diff、chat-import archive/account、plugin-manager/market `detail-file`、experimental-inspector bootstrap、liveshare owner 登录路由）对非管理员在**任意 HTTP 方法**下回 `403`（管理员不受影响，且不会误触发 `onUnknownMethod` 改名告警）
  - 流式：以下宿主推送流均在 dispatch seam 按用户逐帧过滤——`workspace.follow`（含 0.4.0-alpha.1 起的 workspace `environments` 与 `environment`/`environmentRemoved` 帧）、`session.searchStream` 的 `matches` 条目（0.4.0-rc.1 替代 `session.search`）、`session/control` 的 `baseline` projections 与 `projection` 帧、`sessionStatus/follow` 的 `baseline`/`changed` 帧，以及 `$events`（普通会话事件按归属 `sessionId` 过滤后下发；`approval/request`、`user-questions/request` 两个 waterfall 仅在 `frame.agentId` 归当前用户时转发，`cancel` 只转发本流已投递过的 `eventId`；`credentials/*`、`settings/*`、`plugin-manager/*`、`plugin-market/changed`、`cordis/*` 等运维/凭据/HMR 事件不下发给普通用户）。`$events/result` 应答仍受上游 Peer 绑定校验保护（dsh-login 每个会话 token 对应独立 `Peer`）
- **整 UI 角色门（`uiRoleGate`，默认开）：** 普通会话的页面在返回前会过滤客户端引导图（`window.__DSH_BOOT__`）——命中 `ADMIN_ONLY_UI_PLUGINS` 拒绝清单的条目不再挂载。仅是展示层：安全边界仍是 `/api` 放行面；管理员拿到完整图；意外形状 fail-open。粒度只到包——隐藏放行包内部的某个 slot 不在范围内；自行注册精确路由（如 `/api/pet/pets`）的插件也不在桥墙可拦截范围内。当前只有 admin / 普通用户两档；扩展为任意角色的可行性评估见 [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md)——无需上游改动即可实现（含角色存储、统一 `rolePolicy` 驱动页面/桥墙/dispatch 三缝、能力下发与管理端编辑器，约 2–3 人日）。**DSH `0.4.0-rc.1` 上 `ADMIN_ONLY_UI_PLUGINS` 的实际范围（2026-12-27 实测）：** 当前清单共 15 个第三方 `@linxin666/*` 管理专属 bundle、**0** 个官方 `@deepseek-ai/*` bundle，而原生 `0.4.0-rc.1` web profile 下发的引导图共 **101** 个条目（100 个官方 + `@islibaodong/dsh-login`）——因此在纯原生 profile 上拒绝清单今天裁剪掉 **0** 个 bundle，普通用户看到的界面收敛主要来自 `window.__DSH_SESSION__`（`isAdmin: false` 隐藏用户管理/账户设置分区与侧边栏管理员入口）加上 **159** 个方法的 wire 允许清单（管理员 **345** 个能力，硬边界）；把真实 rc.1 图注入 3 个 `@linxin666/*` 拒绝清单测试条目后，`filterBootGraph`/`applyUiGate` 能全部摘除、剪掉空 batch、保留全部 101 个真实条目，并通过上游 `parseBootManifest`（补充实测 9/9 通过）。官方管理类 bundle **暂未**整批放进拒绝清单：官方客户端 bundle 彼此声明 `inject` 依赖并共用设置/布局槽位，盲目裁剪可能连带卸载 `dsh-login` 自己用到的槽位——后续可按依赖审计单独挑选加入配置，属于配置工作而非改代码。非管理员也不会收到 HMR 图重发绕过裁剪，因为 `pluginEvents.follow` 在 wire 层已归 admin-only。
- **默认用户工作空间（`defaultWorkspace`，默认开启）：** 非管理员首次经 `/api` 访问时，自动为其供给一个按用户名隔离的默认工作区——`mkdir` 其沙箱目录（`workspaceRoot/<username>`，默认 `<DSH_HOME>/workspaces/<username>`）→ 注册进 durable workspace registry → 附加一个会话（`sessions.create({ workspaceId })`，群组归属）并记入所有权索引，使工作区立即在 `session.list`/`workspace.follow` 对用户可见、可直接开聊。这让非管理员在公网/FRP 部署下不会一开始就没有工作区可用；自 0.3.6 起原生目录选择器（`directoryPicker.*`）对他也放行，而 `workspace.create` 仍被限制在其沙箱内。管理员可在「设置 → 用户管理」通过「默认用户工作空间」开关实时开/关（持久化于 `<dataDir>/settings.json`，即时生效，无需重启）；关闭不影响已存在的工作区。供给幂等（每用户每进程一次）、best-effort（失败不阻断请求）。
- **远程访问兼容（`remoteWebUiCompat`，默认开启）：** 不改动社区常用插件 `@linxin666/dsh-remote-web-ui`。该插件的 `/remote` 设备配对门槛会在非回环（公网 frp）访问时，对桌面端（模型对话框、历史、写作区）返回 401——这与 dsh-login 本身正常的 `/api` 鉴权无关。开启本项时，dsh-login 会把 remote-web-ui 的 `enabled` 写为 `true`（这正是让它挂载宿主路由 `/remote`、`/api/pair/*` 的关键；否则服务端什么都不响应，客户端会回落到死掉的 `/remote` 405 墙）并把 `requirePairingForLan` 写为 `false`（**实时、settings 驱动**、每次请求重读），使非回环访问走 dsh-login 用 `dsh_session` cookie 鉴权的 `/api` 通道；同时若配置了 `remoteWebUiPublicBaseUrl`，会一并写入 `publicBaseUrl`——公网 frp/隧道场景必须设置，否则 remote-web-ui 基于 Host 头的 `/api/pair/*` 围栏会拒绝公网来源（浏览器在 `/api/pair/status` 得到 403，客户端仍回落 `/remote`）。未安装 remote-web-ui 时本项无效果；管理员可在「设置 → 用户管理」的「远程访问兼容」开关实时开/关（持久化、即时生效）。注意：`remoteWebUiCompat` 默认开启意味着所有「dsh-login + remote-web-ui」部署的配对门槛都默认关闭——这是预期的，因为 dsh-login 自己的 `/api` 鉴权仍在其前面。
- **`/api` 桥鉴权墙（`apiBridgeAuth`，默认开启；DSH ≥ 0.1.6-alpha.2）：** 在上游的 `connection/request` 钩子上，dsh-login 对**未携带有效 `dsh_session` 的桥接 `/api` 请求直接回 401**——注销/过期/吊销会话后，即使浏览器仍持有 connection 行的进程级浏览器 cookie，也无法继续调用 `/api`。对已认证的普通用户，桥墙继续做方法级强制（见上文两层模型）、raw 路由归属/权限门（二进制上传、会话导出与 markdown 导出按 `sessionId` 归属校验、14 个管理员专属 raw 路径全方法拒绝，见 `src/lib/raw-routes.ts`），并在请求/响应两侧保温所有权索引：记录经 `session.create`/`session.fork`/`workspace.create` 产生的新资源（含管理员创建——record-only，不限制管理员请求），过滤普通用户的 list 响应，并在需要时触发默认工作区供给。插件自有精确路由（`/api/auth/*`、remote-web-ui 的 `/api/pair/*` 配对）不经过桥，登录前照常可用；Remote 流 mux 的 WebSocket 升级仍由上游的 Host/Origin + 浏览器鉴权围栏把关（上游没有提供逐请求钩子）。仅当有无法携带 `dsh_session` cookie 的客户端需要直连桥时才关闭本项——例如 remote-web-ui 的 `/remote` 配对设备通道会在服务端重新发起请求且不带该 cookie（配对凭证在设计上就是绕开 dsh-login 用户模型的完全控制凭据）。DSH < 0.1.6-alpha.2 时该钩子不存在，本项是无害的空操作。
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
| API 请求 (`/api/*`) | `isTrustedApiRequest` 主机信任检查 **加上** 有效 `dsh_session` Cookie（缺失则 401）；普通用户白名单外 POST 方法被拒（`quietDenials` 时回 wire 正确的 forbidden envelope，否则 403）；`session.list` 响应收窄为拥有的会话；raw 上传/导出/markdown 路由做归属校验、管理员专属 raw 路径一律拒绝 |
| WebSocket (`/api/remote.mux`) | 升级时主机信任 + 浏览器鉴权检查（上游围栏）；0.3.12 起 dispatch-seam 守卫同样在升级时要求有效 `dsh_session`，并对 `workspace.follow`、`session.searchStream`、`session/control`、`sessionStatus/follow` 与 `$events` 帧逐用户过滤 |

### 公网暴露建议

1. 开启 `autoTrustHosts`（默认）时，任何成功登录都会把请求 Host 学进白名单（`/api/auth/admin/hosts`，可在「设置 → 用户管理」管理），于是 frp/隧道主机登录一次即被信任，无需手改 `trustedHosts`。如需只接受回环 + 显式 `trustedHosts`，把它设为 `false`
2. 在 DSH 前部署反向代理（nginx/caddy）进行 TLS 终结
3. 网关 Cookie 为 `SameSite=Lax`（[issue #14](https://github.com/islibaodong/dsh-login/issues/14)）：从其他站点打开的弹窗也能带上会话；跨站 POST 与内嵌子请求仍不带 cookie，唯一会改状态的 GET（`/logout`）对 `Sec-Fetch-Site: cross-site` 直接 403，因此登出 CSRF 防护不变。

**排障：公网普通用户"无法添加工作区"？**

几乎从不是 Host 白名单问题（`autoTrustHosts` 已自动学习，登录能通）。0.3.6 起原生目录选择器（`directoryPicker.*`）已对普通用户放行，且 `workspace.create` 限制在调用者沙箱（`workspaceRoot/<username>`）内，原生添加工作区流程可用；`defaultWorkspace`（默认开）也会在首次 `/api` 访问时预置隔离沙箱。若当前版本仍返回 `not permitted for this user`，说明该方法不在本版本 wire 面上：看宿主日志里每个方法只报一次的 `dsh-login: /api/<method> was denied …`（其中带目标 DSH 版本），再用 `node scripts/dump-wire-surface.mjs` 重新同步。
- 若 0.3.7+ 仍返回 `not permitted for this user`，说明该方法不在本版本 wire 面上：看宿主日志里每个方法只报一次的 `dsh-login: /api/<method> was denied …`（其中带目标 DSH 版本），再用 `node scripts/dump-wire-surface.mjs` 重新同步。

## 架构说明：`webserver/request` 页面门禁与原生 fallback

**自 0.3.33 起，fallback 席位始终留给原生 `frontend-static`，`web-runtime` 永不禁用。** 历史版本（≤ 0.3.32）通过 `cordis.patch.yml` 禁用 `web-runtime` 并由 dsh-login 调用 `registerFallback()` 占据 fallback 席位——这样一旦插件自身报错被跳过、卸载，或补丁被用户层覆盖，`/` 就失去服务方（404 黑洞或原生无密码页面）。现在 `src/seam/root-route.ts` 的 `createPageGateListener` 在 `webserver/request` 瀑布（先于命名路由与 fallback 分发）拦截页面导航：

- 未登录的 `GET`/`HEAD` 页面导航（不含 `?token=…`）→ `302 /login`；`/api`、`/assets/`、`/plugins/`、带扩展名的静态文件、`/login`、`/logout`、`/connect` 与 `POST` 等非页面请求一律 `next()` 交给原生路由（唯一例外：`POST /open-in-app/open` 对非管理员直接回 `403`，与 `desktopFiles.open` 归管理专属一致）。
- 已登录访问 `/` 或 `/index.html` → 优先调用原生 `webServer.readResource`（以 `identity.peerForSession` 提供的会话 Peer），保留 `frontend-static` 的 `<base href="./">`、`webserver/index-inject` 注入与响应头，普通用户再叠加 `applyUiGate` 角色图过滤。
- 仅在极简组合（没有 `readResource`）时回退到本地 `gateway.ts` 的静态服务（`distIndex`）；监听器本身包裹 try/catch，任何异常降级为 `next()` 而绝不抛到宿主。

`takeOverWebRuntime` 配置项保留但默认 `false`（仅供完全没有 `web-runtime` 行的极简组合手动开启，提供时永不覆盖已有 `webApp`/`webRuntime` 服务）。卸载或跳过 dsh-login 后，原生 `web-runtime` 与 `frontend-static` 照常工作。

## 运行测试

```bash
# 与 DSH 0.4.1-alpha.1 组合使用需 Node >=24.22.3（该版本保持 engines 下限为 0.4.0-rc.1）。
# 按 lockfile 安装已发布的 DSH 依赖，无需另行检出 DSH 源码。
npm ci
npm test
npm run verify:imports
npm run build
```

`.spec.ts` 文件是标准的 vitest 测试定义，含纯逻辑/多用户相关套件（`users`、`ownership`、`hosts`、`session`、`gateway`、`admin-api`、`capabilities`、`remote-guard`、`remote-web-ui-compat`、`client-bundle`、`settings-panel`、`plugin-entry`、`bridge-list-filter` 等）。`connection`/`api-filter`/`multiuser-e2e` 三个 spec 已在 option A 适配时移除（它们测试的是已删除的 `dsh-host-apiproxy` `/api` 接管）；`dispatch-guard.spec.ts` 覆盖 dispatch-seam 守卫（准入打标、逐用户分发把关、`workspace.follow`/`session.searchStream`/`session/control`/`sessionStatus/follow`/`$events` 逐帧过滤），`remote-guard.spec.ts` 覆盖 REMOTE 层隔离守卫（含所有权收窄与管理员放行），桥墙（401 + 方法门 + 静默拒绝 + record/filter tee + 供给触发）由 `tests/api-bridge-auth.spec.ts` 覆盖。CI 在 Node 24.22.3 与最新 Node 24.x 上运行全量测试、旧单测冒烟、源码导入检查、构建、`npm run assert:release` 发布卫生检查及已提交产物一致性检查（`prepack` 同样自动执行 `assert:release`）。`scripts/assert-release.mjs` 断言 `dependencies`/`peerDependencies` 为空、`engines.dsh` 有界且不包含已知不兼容宿主版本、`dist/index.js` 无任何外链 `@deepseek-ai/*` 导入。`node --import tsx/esm tests/runner.mjs` 保留为轻量单测冒烟入口；`node tests/integration-runner.mjs` 直接执行标准网关、多用户登录/初始化/退出和完整插件 HTTP 集成用例。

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
│   ├── raw-routes.ts # raw 路由表（上传/导出/markdown 归属校验）+ ADMIN_ONLY_RAW_PATHS 管理专属清单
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
│   ├── dispatch-guard.ts   # 准入打标 + 逐用户分发把关 + workspace.follow/searchStream/control/status/$events 逐帧过滤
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
tests/（29 文件 / 402 用例全绿）
└── *.spec.ts         # vitest 测试定义
```

层目录编码了依赖方向——**`lib ← state ← policy ← seam ← http ← index`**，没有任何反向 import（靠评审而非 lint 保证）。`index.ts` 是唯一的组合根。

## 许可证

MIT
