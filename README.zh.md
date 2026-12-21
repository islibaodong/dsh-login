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

**当前版本：`@islibaodong/dsh-login@0.3.31`** —— 跟随 DSH **0.3.0-rc.4**；全量测试 **26 文件 / 338 用例**全绿，CI 绿。各版本详细说明见 [GitHub Releases](https://github.com/islibaodong/dsh-login/releases)。

0.3.31 是 PR #15 合并后的首个版本：登录/初始化页面与用户管理面板加入简体中文、English、Русский 三语——服务端按 `Accept-Language` 的权重协商，页面内切换器记住选择（`localStorage`），用户管理面板跟随 DSH 语言（宿主未提供俄语时自动注册）；用户名除字母、数字、`_`、`-`（最长 32 位）外也接受有效邮箱地址。DSH 版本未变：线面仍为 **339** 个方法（**158 user / 180 admin / 1 host-internal**），所有准入 seam 未改，`dist/client.js` 承载面板多语言（55,024 字符）。审查中还修复了 `negotiateLoginLocale`，使其尊重 `Accept-Language` 的 q 权重并排除 `q=0` 条目。

0.3.30 适配 **0.3.0-rc.4**——0.3.0 线上的小型稳定化版本（自 rc.3 起 4 个 commit / 2 个非 merge / 462 文件 / +526 −488；仅 packages+apps 460 文件 / +523 −485），仅包含版本号发布提交和回移植的 bash 运行时描述修复（`tool-bash` / `ui-tool`，`#10729`），两者均不涉及 `@Remote`。线面**保持 339 不变**，仍为 **158 user / 180 admin / 1 host-internal**；十一条准入 seam 包（17 文件，+17 / −17）只动 `package.json` 版本字段，vendor 栈未变。已在真实 `dsh web` 0.3.0-rc.4 / Node 24.22.3 上用打包 tarball 实测：匿名 `/` → **302 `/login`**、`/login` **200**、匿名 `/api/auth/me` **401**、`/?token=bogus` **401**；首访建号+登录 **200**，管理员能力面 **338** 个方法（339 减一个 host-internal），普通用户 **158** 个（管理员集合的真子集），普通用户调 `pluginManager.listPlugins` 和 `/api/auth/admin/users` 均得 **403**，`dist/client.js` 仍逐字节不变（50,396 B）。DSH 把 rc.4 发在 npm `next`（以及 GitHub prerelease），`latest` 仍是 rc.3。上游仍没有账号模型（见「上游多用户观察」）。细节见 [`docs/adapt-dsh-0.3.0-rc.4.md`](docs/adapt-dsh-0.3.0-rc.4.md)。

0.3.29 适配 **0.3.0-rc.3**——0.3.0 线上的小型稳定化候选（自 rc.2 起 98 个 commit / 84 个非 merge / 713 文件 / +6,445 −1,665；仅 packages+apps 628 文件 / +5,259 −1,139）。线面新增按 agent 粒度的 `userQuestions.holdTimeout` 与 `userQuestions.watchTimeout`（与 `answer`/`attachWait` 一样按 user 放行），因此 **337 → 339**（+2 / −0），重新切分为 **158 user / 180 admin / 1 host-internal**。没有任何运行时 seam 形状变化：十一条准入 seam 包共 17 文件 +17 / −17，只动 `package.json` 版本字段。已在真实 `dsh web` 0.3.0-rc.3 / Node 24.22.3 上用打包 tarball 实测：匿名 `/` → **302 `/login`**、`/login` **200**、匿名 `/api/auth/me` **401**、带假 token 的 `/` **401**；首访建号+登录 **200**，管理员能力面 **338** 个方法（339 减一个 host-internal），普通用户 **158** 个（管理员集合的真子集，含两个新 `userQuestions` 方法），普通用户调 `pluginManager.listPlugins` 得 **403**，且 158 + 180 = 338。上游仍没有账号模型（见「上游多用户观察」），`dist/client.js` 仍逐字节不变。细节见 [`docs/adapt-dsh-0.3.0-rc.3.md`](docs/adapt-dsh-0.3.0-rc.3.md)。

0.3.28 适配 **0.3.0-rc.2**——0.3.0 线上的稳定化/清理候选（自 rc.1 起 68 个 commit / 4,112 文件 / +19,767 −56,664；仅 packages+apps 1,727 文件 / +3,692 −4,705）。计算机使用相关包从 `packages/experimental/` 移到 `packages/computer-use/`（`cua-*`、`app-cast`；`cua-bundle` 移除）。线面新增宿主级 `cuaAccess.animationsAvailable`（admin），退役四个旧 `environmentOption.*` 别名（user），因此 **340 → 337**（+1 / −4），重新切分为 **156 user / 180 admin / 1 host-internal**。没有任何运行时 seam 形状变化：十一条准入 seam 包共 48 文件 +83 / −704，除 `package.json` 版本字段外只有 README/文档、i18n 文本、两处注释，以及 typert 生成器的文档链接渲染（`packages/typert/generator/src/cordis-catalog.ts`）。已在真实 `dsh web` 0.3.0-rc.2 / Node 24.22.3 上用打包 tarball 实测：匿名 `/` → **302 `/login`**、`/login` **200**、匿名 `/api/auth/me` **401**、带假 token 的 `/` **401**；首访建号+登录 **200**，管理员能力面 **336** 个方法（337 减一个 host-internal），普通用户 **156** 个（管理员集合的真子集），普通用户调 `pluginManager.listPlugins` 得 **403**，且 156 + 180 = 336。上游仍没有账号模型（见「上游多用户观察」），`dist/client.js` 仍逐字节不变（51,830 B）。细节见 [`docs/adapt-dsh-0.3.0-rc.2.md`](docs/adapt-dsh-0.3.0-rc.2.md)。

0.3.27 适配 **0.3.0-rc.1**——收口 0.3.0 线的发布候选（自 alpha.1 起 21 个 commit / 693 文件 / +3,342 −3,647）。它**删除**了对话回退包 `client-ui-rewind`（本线唯一的 `@Remote` 方法 `rewind.rewind` 就出自它），新增 `client/ui-subagent` 与 `experimental/cua-windows`，两者都**不声明 `@Remote`**，因此线面 **341 → 340**（+0 / −1），重新切分为 **160 user / 179 admin / 1 host-internal**。其余一切未动：十一条准入 seam（`api/**`、`typert/**`、`host/webserver`、`host/frontend-static`、`client/ui-settings`、`client/locale`、`credentials`、`settings`、`session`、`scope`、`connection`）与 alpha.1 相比**只差 `version` 字段**（36 个文件，+36/−36），vendored Cordis 的**源码**一字未变（manifest 移到 `4.2.0` 正式版）。已用打包 tarball 在真实 `dsh web` 0.3.0-rc.1 / Node 24.22.3 上实测：匿名 `/` → **302 `/login`**、`/login` **200**、匿名 `/api` **401**、带假 token 的 `/` **401**；首访建号后登录成功，管理员能力面 **339** 个方法，普通用户 **160** 个（管理员集合的真子集），普通用户调 `pluginManager.listPlugins` 得 **403**，且 160 + 179 = 339 = 340 减去那一个 host-internal。上游仍没有账号模型（见「上游多用户观察」），`dist/client.js` 仍逐字节不变（51,830 B）。细节见 [`docs/adapt-dsh-0.3.0-rc.1.md`](docs/adapt-dsh-0.3.0-rc.1.md)。

0.3.25 适配 **0.3.0-alpha.1**——架构稳定之上的一次功能波（自 alpha.4 起 3,010 个文件 / +128,110 −29,766，新增十个包）：对话回退、按设备管理（`device-hub`）、slot 检查器、应用投送、CUA 动画、宿主环境遥测，以及两个上下文包。五条准入 seam 所写的契约没有任何形状变化——`host/webserver`、`host/frontend-static`、`client/ui-settings`、`client/locale` 与 `typert/*` 除版本字段外逐字节一致，`credentials`/`settings`/`session`/`scope` 完全未动——因此没有任何 seam 需要改代码。线面 **316 → 341**（+25 / −0），重新切分为 **161 user / 179 admin / 1 host-internal**：`rewind.rewind`、`sidechat.archiveUnused`、`terminal.handBack`、按用户自己的 `execHostOption.*` 与自助的 `deviceHub.presence`/`reportBrowserDetails`/`reportRecognition` 仍按 user；宿主级的面为 admin——`agentPresets.composed`、`cuaAccess.*`、`appCast.*`、设备目录（`deviceHub.list`/`requestLogout`）、`liveshareShares.*`、`forgePanel.*` 与 `connectors.*`。已用打包 tarball 在真实 `dsh web` 0.3.0-alpha.1 / Node 24.22.3 上实测：登录墙 `302`、匿名 `/api` `401`、owner **340 / 62 / 17** vs alice **161 / 37 / 1**、alice 对墙未放行的线方法得 `403`、登录 bundle `200`（50,475 B）且两种角色的客户端图同为 94 条目，且 161 + 179 = 340 = 整个线面减去一个 host-internal。上游没有新增账号模型（见「上游多用户观察」），`dist/client.js` 仍逐字节不变（51,830 B）。细节见 [`docs/adapt-dsh-0.3.0-alpha.1.md`](docs/adapt-dsh-0.3.0-alpha.1.md)。

0.3.24 修复 [issue #14](https://github.com/islibaodong/dsh-login/issues/14)：从另一个站点（例如 `localhost` 页面打开 `127.0.0.1` 上的 GUI）用 `window.open()` 打开 GUI 时，即使浏览器仍持有有效会话，弹窗也会落到 `/login`。原因是 cookie 原为 `SameSite=Strict`：弹窗的第一个请求是跨站**顶层导航**，Strict 会扣下 `dsh_session`；`Lax` 会在这类请求上发送 cookie，同时仍对跨站 POST 和内嵌子请求扣下它。为保留登出 CSRF 防护，`GET /logout` 现在对 `Sec-Fetch-Site: cross-site` 返回 `403` 且不吊销会话；`/api`、网关与插件自有席位其余部分不变，线面仍为 **316**（151 / 164 / 1）。已在真实 Chrome 中用合成应用复现：同站 Strict 正常、跨站 Strict 丢失会话、跨站 Lax 正常。新增一条回归测试使测试总数达到 **326**。升级后浏览器里已存的 Strict cookie 需要正常重新登录一次才会换成 Lax。细节见 [`docs/issue-14-popup-login.md`](docs/issue-14-popup-login.md)。

0.3.23 适配 **0.2.3-alpha.4**——alpha.3 之后 737 个提交的功能版本：环境选项、sidechat 分叉、整工作区归档、宿主桌面文件访问、IM 连接器、CUA 系统输入控制、会话自动恢复，以及模型目录。线面 **299 → 316**（+22 / −5），重新切分为 **151 user / 164 admin / 1 host-internal**。七个新增方法仍按 user 放行，因为它们只作用于调用者自己的 Session 或拥有的 Workspace——四个 `environmentOption.*`、`sidechat.fork`、`models.catalog`、`workspace.archiveAllSessions`；另外十五个按 admin，因为它们作用于宿主——`desktopFiles.*`（宿主路径与启动应用，未按 Peer 绑定）、`imConnector.*`（实例级机器人注册表/密钥）、`sessionAutoResume.decide`/`watch`（按 id 触及所有中断会话）、`cuaAccess.setSystemInputBlocked`/`systemInputConfiguration`，以及 `models.initializeDefaultModel`——alpha.3 曾以 `session.initializeDefaultModel` 向普通用户开放的「宿主级默认模型」写入，本次关闭。五个退役的 `session.*` 方法离线面。所有准入 seam 形状不变，`dist/client.js` 重建后逐字节一致。已在 Node 24.22.3 上真实 npm alpha.4 实测：登录墙 `302`、匿名 `/api` `401`、owner **315 / 58 / 17** vs alice **151 / 34 / 1**、alice 管理路由 `403`、登录 bundle `200`，按角色门仍能过滤 91 条目的实时图。上游仍无**原生多用户模型**。细节见 [`docs/adapt-dsh-0.2.3-alpha.4.md`](docs/adapt-dsh-0.2.3-alpha.4.md)。

0.3.22 修复 [issue #13](https://github.com/islibaodong/dsh-login/issues/13)：普通用户的常规文件上传被一律拒绝。GUI 对常规载荷从不走 `fileUploads.upload` RPC——浏览器在 Connection fetch 注册表上把原始字节流式发到 `POST /api/session/uploadFileBinary?sessionId=…`，桥墙却把该路径归一成线方法 `session.uploadFileBinary`，它不在用户放行清单里，于是回了纯文本 403（管理员短路桥墙，上传正常）。仅把该方法加进放行清单会打开跨用户写入：上游 `handleFileUploadHttp` 只按 `sessionId` 查询解析目标 agent，并接受任意 id。桥墙现在先查一张小型的 raw 路由表（`src/lib/raw-routes.ts`），只放行 `sessionId` 属于调用者的 `POST /api/session/uploadFileBinary`；其余仍走 RPC 方法门，拒绝体是 JSON（`forbidden` / `invalid-arguments`，因为二进制 POST 没有 `rpcId`），而 `GET` 类 raw 路由（`/api/file`、插件详情文件、会话日志导出）按设计仍不在审计面内。新增十个测试（路径匹配、wire 表不相交、已发布 bundle 漂移雷达、自有/他人/缺失 session）使测试总数达到 **325**；DSH 0.2.3-alpha.3 的线面、seam 形状与 `dist/client.js` 均未改动。细节见 [`docs/issue-13-upload-403.md`](docs/issue-13-upload-403.md)。

0.3.21 适配 **0.2.3-alpha.3**——这条线上第一个**功能版本**（1150 个提交）：Office 原生预览、实验性朗读 / TTS、IM 消息、语音输入，以及 MCP 服务器的「连接器」标签页，并叠加框架升级（cordis 4.2.0-alpha.2、schemastery 3.20.0-alpha.2、loader 1.2.0-alpha.2）。因此新增或扩展了 **六个**远端命名空间，线面 **264 → 299**（+35 / −0），重新切分为 **149 user / 149 admin / 1 host-internal**。`officePreview`（16 个方法）仍为 admin：其 `documentId` 句柄上游并未按 Peer 绑定，普通用户可能借此读到他人打开的文档；`readAloud`（5）仍为 admin：用宿主自己的 TTS 凭据与额度合成；`connectors`（4）作为实例级 MCP 注册表为 admin，并新增为 admin 双段域；`frameForwarding`（2）、`liveshareShares.reconnect`（1）与四个 `forgePanel` 宿主/评审写方法为 admin；而 `forgePanel.localWrite` / `setAutoMerge` 与 `subagents.selectModelByUser` 只作用于调用者自己的 Session，按 user 放行。其余不变——网关、准入 seam 与 `__DSH_BOOT__` 拼接点均字节稳定，`dist/client.js` 重建后逐字节一致。alpha.3 也是第一个客户端引导图携带**立即加载的动态客户端包**的版本（`#9451`）；登录 entry 仍正确注入，按角色过滤整 UI 的门在真实 alpha.3 引导图上仍然有效。已在 Node **24.22.3** 上用真实 **npm alpha.3** 运行时实测：登录墙 `302`、匿名 `/api` `401`、owner **298 / 52 / 17** vs alice **149 / 31 / 1**、alice 访问管理路由 `403`、登录 bundle `200`。上游仍**没有原生多用户模型**——通用非 owner 的 `remote-access` 策略 seam 未被 alpha.3 改动，dsh-login 的用户仍是 owner Peer。细节见 [`docs/adapt-dsh-0.2.3-alpha.3.md`](docs/adapt-dsh-0.2.3-alpha.3.md)。

0.3.20 适配 **0.2.3-alpha.2** 并修好了它暴露的那一个回归：**根路由**。alpha.2 本身是「仅 vendor + Node 下限」的版本（cordis 4.2.0-alpha.1、schemastery 3.20.0-alpha.1、loader 1.2.0-alpha.1，`packages/` 下只有三处改写注释），因此线面**逐字节不变**，仍为 **264 个方法**（146 user / 117 admin / 1 host-internal）。但 alpha.1 已经给核心加了一条精确 `/` 路由（`packages/client/remote-connection/src/index.ts:150`，`kind:'exact', path:'/', auth:'anonymous'`，提交 `5313ad4bfa`）：匿名访问得到核心自己的「Connect to this Host」卡片，**已登录**浏览器则被交给 `readResource('index.html')`——而当 fallback 席位持有的是 *handler*（dsh-login 正是如此）时它回 **404**。alpha.2 实测：匿名 `/` → 401 核心卡片而非 `302 /login`，owner `/` → 404。重复注册 `(kind, path)` 会被拒绝，核心路由无法替换；0.3.20 改为在 **`webserver/request` 瀑布**（先于命名路由分发）上接管 GET/HEAD `/`（不带 `token` 参数），交给插件自己的网关（`src/seam/root-route.ts`）——登录墙恢复（`302 /login`，或带 minted peer 渲染的首页），而 `/?token=…` 仍落到原生 token 监听器。alpha.2 也是这条线上**第一个能从 npm 启动**的 alpha（此前缺失的 `cordis-plugin-loader` 导出已发布），因此本版本在 Node **24.22.3** 上完成真实 npm 运行时验证（上游新下限是 `^24.22.3 || >=26.13.1`）。上游仍无多用户模型（见「上游多用户观察」）。细节见 [`docs/adapt-dsh-0.2.3-alpha.2.md`](docs/adapt-dsh-0.2.3-alpha.2.md)。

0.3.19 是自 0.2.1-alpha.x 以来第一个不得不适配**准入架构变化**（而不只是线面变化）的版本。DSH 0.2.3-alpha.1 给每条 webserver 路由加了 `auth` 规则（默认 `'required'`），用 `webserver/authorize` bail 事件决定准入，把真实的 `PeerScope` 交给处理器（含首页渲染），并**删除了 `connection.browserAuth` / `connection.authorizeIndex`**，改用 `connection.authentication` provider 注册表（浏览器 cookie 移到独立的 `dsh-host-authentication-token` 插件）。dsh-login 因此在自有席位（`/login`、`/api/auth/*`、`/logout`、管理路由）上声明 `auth:'anonymous'`，在服务器支持时以 peer-aware 对象形式注册首页 fallback，并安装一个认证 provider，把有效的 `dsh_session` cookie 映射为**打标过的按会话 owner Peer**——于是匿名 `/api` 仍是 401、登出仍能吊销、dispatch-seam 守卫仍能看到每个浏览器调用的用户。线面 **226 → 264**（+38 / −1），重新分类为 **146 user / 117 admin / 1 host-internal**。alpha.1 当时**无法从 npm 启动**（`dsh-app-boot` 引用的 loader 导出未发布），覆盖依赖新的组合测试；真实 npm 运行时验证是在 0.3.20 的 alpha.2 上完成的。细节见 [`docs/adapt-dsh-0.2.3-alpha.1.md`](docs/adapt-dsh-0.2.3-alpha.1.md)。

0.3.18 是重钉到 DSH 0.2.2-rc.5 的**纯重钉版本**。rc.4 → rc.5 只有一处真实行为变化——按模型路由选择联网搜索供应商（`deepseek-official` / `deepseek-account` 路由继续用旧 Messages 搜索，其余路由用 `deepseek-search-api`，base bundle 不再固定 `searchProvider`）——但**没有改动任何 remote 标注源码**，因此线面**逐字节不变**，仍是 **226 个方法**（桶稳定在 140 user / 85 admin / 1 host-internal），所有挂载 seam 不变。已在真实 rc.5 npm 运行时下实测（登录墙接管入口、owner 225 / user 140 能力面、alice 访问管理路由 403）。细节见 [`docs/adapt-dsh-0.2.2-rc.5.md`](docs/adapt-dsh-0.2.2-rc.5.md)。

0.3.17 是重钉到 DSH 0.2.2-rc.4 的**纯重钉版本**。rc.3 → rc.4 只动了三个源文件（liveshare tunnel-worker 的 `ELECTRON_RUN_AS_NODE`、`llm-deepseek` 的内容安全拒答处理、`llm` 的一个错误常量），且都不是 remote 标注文件，因此线面**逐字节不变**，仍是 **226 个方法**（无需重新分类，桶稳定在 140 user / 85 admin / 1 host-internal），所有挂载 seam 不变。已在真实 rc.4 npm 运行时下实测（登录墙接管入口、owner 225 / user 140 能力面、alice 访问管理路由 403）。细节见 [`docs/adapt-dsh-0.2.2-rc.4.md`](docs/adapt-dsh-0.2.2-rc.4.md)。

0.3.16 重做了**主界面里的「用户管理」面板展示**——该面板原本是按设置面板那一列设计的，放进宽阔的主界面后就成了贴着左边缘、只有 720px 宽的一列卡片。现在面板按所处位置切换版式（`layout: 'main' | 'settings'`）：主界面是居中 1040px 的整页（页头 hero、账户总数 / 在线 / 已禁用 统计块，随后是四个带标题的块——带首字母头像列与细线行的账户列表、新建用户、访问白名单、以及把三个开关收成细分隔行的「登录与访问」）；「设置 → 用户管理」仍是紧凑卡片栈。纯客户端改动：服务端路由、持久化开关、主侧边栏的（反）注册逻辑均未变。

0.3.15 重做了 0.3.13/0.3.14 引入的**用户管理侧边栏显示**开关：开关改为控制**主界面左侧栏**的入口（该入口把用户管理作为整版面版块打开），不再是设置面板里的分节——「设置 → 用户管理」永久保留，作为回退路径。服务端面与 0.3.13 完全一致（`GET/POST /api/auth/admin/settings/sidebar`、`GET /api/auth/me` 的 `usersSidebarVisible`）；客户端改为在 `sidebar.panellist` 与 `main` 席位之间即时（反）注册，无需刷新。

0.3.14 是**纯重钉版本**：DSH 0.2.2-rc.2 → rc.3 之间插件挂载的所有 seam 均字节稳定，线面仅新增 1 个方法（`deepseekChatImport.limits`，对话归档导入器的上传限额探测——上游声明 owner-only，本插件按 user 放行）。已在 rc.3 运行时下实测验证（登录墙、owner 225 / user 140 的能力面切分）。

0.3.12 是**安全修复版本**，修复 [issue #11](https://github.com/islibaodong/dsh-login/issues/11)：流式方法（`workspace.follow` 工作区树、以及带 id 的 `session.page` 等调用）走 `/api/remote.mux` WebSocket，只拦 POST 的桥墙完全看不见——普通用户可枚举并切入他人的工作区。0.3.12 起插件内置 **dispatch-seam guard**：连接准入要求浏览器路径携带有效 dsh-login 会话（含 WebSocket upgrade），分发 seam 对每次浏览器调用逐用户把关——非 user 方法拒绝、id 参数过归属校验、`workspace.follow` 逐帧过滤。同时带上已合并的 PR #12 修复（DSH 0.2.2 登录后主页 400）与 CI 重写（Node 24 矩阵、dist 新鲜度闸门）。

### 兼容历史

| dsh-login | DSH | 说明 |
|-----------|-----|------|
| 0.3.31 | 0.3.0-rc.4 | **多语言 + 邮箱用户名**（PR #15）：登录/初始化页面支持中英俄三语（按权重协商 `Accept-Language`、页内切换器存入 `localStorage`），用户管理面板跟随 DSH 语言并在宿主无俄语时自动注册；用户名支持有效邮箱地址；DSH 版本未变，线面保持 **339**（158 / 180 / 1），准入 seam 未改；`dist/client.js` 55,024 字符；测试 **26 文件 / 338 用例** |
| 0.3.30 | 0.3.0-rc.4 | **稳定化版本**：版本号发布 + bash 运行时描述回移植（`tool-bash` / `ui-tool`），无 `@Remote` 变化；线面保持 **339**（158 / 180 / 1），vendor 未变，十一条准入 seam 只动版本（17 文件，+17/−17）；真实 npm rc.4 打包启动验证（管理员 338 vs alice 158，alice 403）；rc.4 是 npm `next` 而 `latest` 仍是 rc.3；上游仍无原生多用户；`dist/client.js` 未变；测试 326 |
| 0.3.29 | 0.3.0-rc.3 | **稳定化 RC**：线面 **337 → 339**（+2 / −0；+`userQuestions.holdTimeout`、`userQuestions.watchTimeout` user），桶 **158 / 180 / 1**；十一条准入 seam 只动版本（17 文件，+17/−17）；真实 npm rc.3 打包启动验证（管理员 338 vs alice 158，alice 403）；上游仍无原生多用户；`dist/client.js` 未变；测试 326 |
| 0.3.28 | 0.3.0-rc.2 | **稳定化 RC**：`cua-*` / `app-cast` 从 `experimental/` 移到 `computer-use/`（移除 `cua-bundle`）；线面 **340 → 337**（+1 / −4；+`cuaAccess.animationsAvailable` admin，−`environmentOption.*` 旧别名 user），桶 **156 / 180 / 1**；十一条准入 seam 只动版本/文档/注释加 typert 生成器文档链接渲染；真实 npm rc.2 打包启动验证（管理员 336 vs alice 156，alice 403）；上游仍无原生多用户；`dist/client.js` 未变；测试 326 |
| 0.3.27 | 0.3.0-rc.1 | **发布候选收口**：删除 `client-ui-rewind`（`rewind.rewind` 的来源）、新增 `ui-subagent` / `cua-windows`（无 `@Remote`）；线面 **341 → 340**（+0 / −1），桶 **160 / 179 / 1**；五条准入 seam 只动版本（36 文件，+36/−36），vendored cordis 切到 `4.2.0`；真实 npm rc.1 打包启动验证（管理员 339 vs alice 160，alice 403）；上游仍无原生多用户；`dist/client.js` 未变；测试 326 |
| 0.3.25 | 0.3.0-alpha.1 | **功能波**：对话回退、按设备管理（`device-hub`）、slot 检查器、应用投送、CUA 动画、宿主环境/上下文包；五条准入 seam 形状稳定（无 seam 代码改动）；线面 **316 → 341**（+25 / −0），桶 **161 / 179 / 1**（`deviceHub.*`、`execHostOption.*`、`sidechat.archiveUnused`、`terminal.handBack`、`rewind.rewind` 为 user；`agentPresets.composed`、`cuaAccess.*`、`appCast.*`、`liveshareShares.*`、`forgePanel.*`、`connectors.*` 为 admin）；真实 npm alpha.1 打包启动验证（owner 340 / 62 / 17 vs alice 161 / 37 / 1）；上游仍无原生多用户；`dist/client.js` 不变；测试 326 |
| 0.3.24 | 0.2.3-alpha.4 | **issue #14 修复**：cookie `SameSite=Strict → Lax`，从其他源用 `window.open()` 打开的弹窗也能保持登录态（Strict 会在跨站顶层导航上扣下 cookie）；登出 CSRF 防护改由 `GET /logout` 拒绝 `Sec-Fetch-Site: cross-site`（403、不吊销）承担；线面/API 不变；测试 326 |
| 0.3.23 | 0.2.3-alpha.4 | **功能版本**：环境选项、sidechat 分叉、工作区归档、桌面文件、IM 连接器、CUA 输入控制、会话自动恢复、模型目录/默认；线面 **299 → 316**（+22 / −5），桶 **151 / 164 / 1**（`desktopFiles.*`、`imConnector.*`、`sessionAutoResume.*`、`models.initializeDefaultModel`、CUA 输入为 admin；`environmentOption.*`、`sidechat.fork`、`workspace.archiveAllSessions`、`models.catalog` 为 user）；五个退役 `session.*` 方法移除；真实 npm alpha.4 启动验证（owner 315 / 58 / 17 vs alice 151 / 34 / 1）；上游仍无原生多用户；测试 325 |
| 0.3.22 | 0.2.3-alpha.3 | **issue #13 修复**：普通用户上传走 Connection fetch 注册表上的原始 `POST /api/session/uploadFileBinary`，而非 `fileUploads.upload` RPC，`USER_ALLOWED` 从未覆盖它（纯文本 403）；新增 raw 路由表 + 归属门，仅放行调用者自己拥有的 `sessionId`（JSON 拒绝、管理员不变、线面不变）；测试 325 |
| 0.3.21 | 0.2.3-alpha.3 | **功能版本**：Office 预览 / 朗读 / 连接器 / IM / 语音输入 + 框架升级（cordis 4.2.0-alpha.2、schemastery 3.20.0-alpha.2、loader 1.2.0-alpha.2）；线面 **264 → 299**（+35 / −0），桶 **149 / 149 / 1**（`officePreview`、`readAloud`、`connectors`、`frameForwarding` 为 admin，`forgePanel` 拆分，`subagents.selectModelByUser` 为 user）；真实 npm alpha.3 启动验证（owner 298 / 52 / 17 vs alice 149 / 31 / 1，整 UI 门在新的立即动态客户端图上仍有效）；上游仍无原生多用户；测试 315 |
| 0.3.20 | 0.2.3-alpha.2 | **根路由修复**：自 alpha.1 起核心占用了 `/`（`remote-connection` 精确路由：匿名访客拿到 401 连接卡片，已登录浏览器经 handler fallback 得到 404），dsh-login 改在 `webserver/request` 瀑布上接管 GET/HEAD `/` 并交给自己的登录墙；alpha.2 本身仅 vendor 变动（cordis 4.2 / schemastery 3.20 / loader 1.2 的 alpha，Node 下限 `^24.22.3 \|\| >=26.13.1`），线面仍为 264（146 / 117 / 1）；npm 上第一个可启动的 alpha；测试 315 |
| 0.3.19 | 0.2.3-alpha.1 | **准入架构重写**：逐路由 `auth` 规则（默认 `required`）、`webserver/authorize` bail、peer-aware 首页渲染、`connection.browserAuth`/`authorizeIndex` 改为 provider 注册表——dsh-login 给自己的席位声明 `anonymous`，并为 `/api` + `/api/remote.mux` mint 打标的按会话 Peer；线面 226 → 264（+38 / −1），桶 146 / 117 / 1；测试 311 |
| 0.3.18 | 0.2.2-rc.5 | 纯重钉：devDeps 重定向到 rc.5 元组线；该区间唯一的行为变化（按模型路由选择联网搜索供应商）不涉及 remote 标注源码，线面仍为 226（140 / 85 / 1），所有挂载 seam 字节稳定；测试 302 |
| 0.3.17 | 0.2.2-rc.4 | 纯重钉：devDeps 重定向到 rc.4 元组线；该区间不涉及 remote 标注源码，线面仍为 226（140 / 85 / 1），所有挂载 seam 字节稳定；测试 302 |
| 0.3.16 | 0.2.2-rc.3 | 「用户管理」面板按**主界面**重做版式（居中 1040px 整页列、统计块、四个带标题的块、开关改为细分隔行、头像列）；设置分区仍是卡片栈；纯客户端改动，服务端面不变；测试 302 |
| 0.3.15 | 0.2.2-rc.3 | 用户管理「侧边栏显示」改造：入口移到**主界面左侧栏**（设置面板保留固定回退入口）；服务端面与 0.3.13 一致；测试 299 |
| 0.3.14 | 0.2.2-rc.3 | 纯重钉：devDeps 重定向到 rc.3 元组线（线面 225 → 226，+`deepseekChatImport.limits`）；所有挂载 seam 字节稳定 |
| 0.3.13 | 0.2.2-rc.2 | 依赖重定向到 rc.2 元组线（线面 204 → 225，officeToPdf→officeKit）+ 用户管理「侧边栏显示」开关 |
| 0.3.12 | 0.2.2-rc.1 | issue #11 流式方法隔离修复 + PR #12 网关修复 |
| 0.3.11 | 0.2.2-rc.1 | 依赖重定向到 rc.1 元组线（vendor 稳定版） |
| 0.3.10 | 0.2.2-alpha.3 | 线面重钉 199 → 204（schedule CRUD 拆分、forge 评审面） |
| 0.3.9 | 0.2.1-rc.5 | issue #10：launch token 不再暴露给远程客户端 |
| 0.3.8 | 0.2.2-alpha.2 | 线面 146 → 199（forge 面板、会话观察、CUA、liveshareShares） |
| 0.3.7 | 0.2.1-rc.3 | 上游纯客户端 UI 版本，适配面零影响 |
| 0.3.6 | 0.2.1-rc.2 | issue #4：按真实线面重推放行清单 |

更早版本见 [Releases 页面](https://github.com/islibaodong/dsh-login/releases)。

### 上游多用户观察

上游 DSH 仍**没有原生用户账号**——没有用户存储、没有登录、没有身份 UI。0.2.1 → 0.3.0 之间上游加的是面向非 owner Peer 的只授权 RBAC 引擎（`packages/api/remote-access`）与多主体连接机制；它不拦 owner 主体，而 dsh-login 用户全部以 owner 主体抵达。**0.3.0-rc.4 没有改变账号模型**：它仅有的两个非 merge 提交是版本号发布和 bash 运行时描述的回移植；对该 tag 全量 grep `multi.?user|multiuser` 仍是相同的**一处**命中，是 NSIS 的 `initMultiUser` 安装器宏 `apps/desktop/scripts/windows-directory-installer.mjs:109`；`role.?based|\brbac\b` 仍是相同的**一处**文档命中：`packages/api/remote-access/README.md:2` 的 "role-based policy decisions"，描述非 owner Peer 策略。`PrincipalMap` 仍只声明 `owner` 一种主体（`packages/typert/protocol/src/types.ts:455-461`），所有自带 provider 都 mint owner Peer，包通过 `remoteAccess.registerPolicy(kind, policy)` 注册按类型的策略，策略引擎只在 `principal.kind !== 'owner'` 时被查询——`/api` 上的精确 Fetch 路由仍只归 owner。生产性的非 owner 主体仍是 LiveShare 的 `share-viewer`（`packages/experimental/liveshare/src/host/viewer-principal.ts:17-19`，策略在 `packages/experimental/liveshare/src/host/share-host.ts:344`）与 `device-hub` 的**设备**模型（`packages/host/device-hub/src/login-types.ts` `LogoutMode = 'none' | 'revoke'`、`DeviceRevokeResult.state`），不是人。因此 dsh-login 仍是账号/认证层，每个账号仍是 owner Peer——要把本地用户改为非 owner 主体，得有自己的主体类型。rc.3 新增的按用户面（`userQuestions.holdTimeout`、`userQuestions.watchTimeout`）在这里与 `answer`/`attachWait` 一样按 user 放行；rc.2 的宿主级面（`cuaAccess.animationsAvailable`）仍只能是 admin——仍是同一个 owner Peer 假设。
- **普通用户只能使用会话功能。** 在 option A 下 `/api` 由原生 `connection`/`api-gateway` 持有并按 agent 键控；按用户隔离由三道 seam 组成——前两道随插件内置、默认生效：
  1. **桥墙方法门 + 响应收窄（`apiBridgeAuth`）**——普通用户的 POST 分发只放行 `USER_ALLOWED` 白名单方法，白名单外直接拒绝（`quietDenials` 默认开时回 wire 正确的 forbidden envelope，否则 403）；`session.list`/`session.search`/`workspace.list` 响应收窄为仅含自己拥有的会话/工作区；**原始（非 RPC）路由单独分类（[issue #13](https://github.com/islibaodong/dsh-login/issues/13)）：**浏览器上传文件是把字节流式发到 `POST /api/session/uploadFileBinary?sessionId=…`（凡不是 `Uint8Array` 的载荷——即常规文件选择器——都不走 `fileUploads.upload` RPC），该路径是常量而非线方法，`USER_ALLOWED` 无法描述它。桥墙仅在 `sessionId` 属于调用者时放行（管理员不受影响），否则回可识别的 JSON `{ ok: false, error: { code: 'forbidden' | 'invalid-arguments' } }`，且不让字节到达服务——上游处理器接受任意 session id，因此这个归属校验是该路由上唯一的校验（`src/lib/raw-routes.ts` 保持该表与 wire 面不相交）。
  2. **dispatch-seam 守卫（0.3.12 起内置，自动生效——修复 [issue #11](https://github.com/islibaodong/dsh-login/issues/11)）**——连接准入要求浏览器路径携带有效 dsh-login 会话（含 `/api/remote.mux` WebSocket upgrade），并把 dsh-login 身份打标到每个浏览器 peer；分发 seam（`dispatchRpc`/`openWireStream`）随后对每次浏览器调用逐用户把关：非 user 方法拒绝、全部 id 参数（`sessionId`/`workspaceId`/`agentId`/…）过归属校验、`workspace.follow` 流逐帧过滤（镜像上游 per-principal 语义：baseline 收窄、delivered 集合记账、可见性丢失 replace 重同步、未知帧 fail-closed）。未打标 peer（launch-token CLI/SDK、宿主内部调用）保持上游原语义。
  3. **REMOTE 层守卫（`wrapRemoteGateway`，导出、可选）**——面向部署方的组合原语，包装网关公开 API（见 [`docs/compose-guard.md`](docs/compose-guard.md)）；0.3.12 起内置守卫已覆盖浏览器流量，组合它属于额外的纵深防御。
  其余一律禁止：
- 物理层允许清单：面向用户的线方法面（`USER_ALLOWED`，DSH 0.3.0-rc.4 实际暴露的 339 个方法中的 158 个）——`session.*`（prompt/page/selectModel/fork/attachment、events/observe/state 族等）、`workspace.*`、`goals.*`、`subagents.*`、`terminal.*`、`job.*`、只读 `workspaceFiles.*`/`officeKit.*` 文档预览、`llm.*` 模型选择读取、`skills.list`、`commands.*`、`directoryPicker.*`、`schedule.*`、`speech.*`、`userQuestions.*`（含 rc.3 新增的 `holdTimeout`/`watchTimeout`）、`messageFeedback.*`、`sessionFeedback.record`、`fileUploads.upload`、`fileReferences.list`、`permissionPresets.catalog`/`set`、`sessionStatus.mark`/`follow`、`productAnalytics.*`、`cotTranslation.*`、`sessionReferenceResolver.candidates`、`remoteAccess.follow` 授权流、按会话的 forge 面（`forgePanel.*`、`toolResults.watch`、`actionCards.act`、`pluginRecommendations.describe`），0.3.23 新增的「只作用于调用者 Session 或拥有的 Workspace」的方法（`sidechat.fork`、`models.catalog`、`workspace.archiveAllSessions`；此前同列的四个 `environmentOption.*` 旧别名已在 rc.2 退役），以及 0.3.25 同类的 `rewind.rewind`、`sidechat.archiveUnused`、`terminal.handBack`、按用户的 `execHostOption.*`、自助的 `deviceHub.presence`/`reportBrowserDetails`/`reportRecognition`；其他任何线上方法都会被拒绝。清单对 wire 面是穷尽的：上游改名或新增方法而没分类时，`tests/wire-surface.spec.ts` 会失败（见 [`docs/adapt-dsh-0.2.1-rc.2-issue-4.md`](docs/adapt-dsh-0.2.1-rc.2-issue-4.md)）
   - 管理员专属域（`ADMIN_ONLY_METHODS`，180 个）：`credentials.*`、`settings.*`、`agentPresets.*`、原生插件管理器（`pluginManager.*`、`pluginMarket.*`、`pluginRegistryProbe.*`、`pluginInventory.*`）、`dynamicCordisRunner.*`、`claudeCodeMods.*`、整个 `account.*` 命名空间（唯一的进程级上游 DeepSeek Platform 授权）、CUA 宿主面（`cuaAccess.*`，含 rc.2 的宿主级 `animationsAvailable` 标志）、`schedule.deleteInactive`、`liveshareShares.*` 分享管理面，以及「动到宿主级凭据、宿主资源或实时插件图」的方法——22 个按 URL 寻址的 `forgePanel.review*`（宿主 forge 凭据可合并任意 PR）、`connectorAccounts.*`、`remoteConnection.*`、`pluginEvents.follow`、`desktopFiles.*`（宿主路径与启动应用）、`imConnector.*`（实例级机器人注册表/密钥）、`sessionAutoResume.decide`/`watch`（所有中断会话）、`models.initializeDefaultModel`（宿主级默认模型）、`cuaAccess.setSystemInputBlocked`/`systemInputConfiguration`、`agentPresets.composed`、`appCast.*`、设备目录（`deviceHub.list`/`requestLogout`），以及 `forgePanel`/`connectors` 的宿主控制面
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

DSH ≥ 0.1.5-alpha.1 下 dsh-login **不再接管 `/api` 通道**：`cordis.patch.yml` 让自带的 `connection` 行保持启用，`dsh-client-connection` + `api-remotes`/`api-gateway` 持有 `/api` 传输与实时 Remote 流。dsh-login 在这些原生栈之上组成自己的按用户层（详见 [`docs/adapt-dsh-0.1.5.md`](docs/adapt-dsh-0.1.5.md) 与验收清单 [`docs/verify-option-A.md`](docs/verify-option-A.md)）：登录墙占据 fallback 席位并通过原生 `serveStatic` 提供静态服务，同时安装认证 provider，把有效的 `dsh_session` cookie 映射为各自打标的 owner `Peer`，让浏览器拿到其上游 `/api` 身份（0.2.2-rc.5 上该 provider 是增量式的、首页仍由 `connection.authorizeIndex` 铸造；DSH ≥ 0.2.3-alpha.1 上 `connection.authentication` 注册表是唯一入口——`browserAuth` / `authorizeIndex` 接口已删除，首页由准入 peer 渲染）。旧的 `src/connection.ts` 通道接管及其基于 `dsh-host-apiproxy` 的按用户 `ApiProxy` 已被移除。0.3.12 起按用户会话/工作区隔离由插件内置的 **dispatch-seam 守卫**自动执行（准入打标 + 逐用户分发把关 + `workspace.follow` 逐帧过滤），无需部署侧组合。REMOTE 层守卫（`wrapRemoteGateway` + `createRemoteIsolation`，及发布 `dshLoginOwnership` 服务的 `composeDshLoginGuard` 胶水）仍从宿主 bundle 导出，作为可选的部署侧组合；见 [`docs/compose-guard.md`](docs/compose-guard.md)。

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

## 架构说明：fallback vs prefix /

网关使用 `registerFallback()` 而非 `register({ kind: 'prefix', path: '/' })`，因为 DSH WebServer 的前缀匹配逻辑检查 `pathname.startsWith(prefix + '/')`。当 prefix 为 `/` 时，拼接结果为 `//`，而正常路径不会以 `//` 开头——所以 `prefix /` 路由只能精确匹配 `/` 这一个路径。fallback 处理器能捕获所有未被命名路由匹配的请求，这才是认证网关所需的 catch-all 行为。

WebServer 只有一个 fallback 席位。dsh-web-app 的 `web-runtime` 行会无条件挂载 frontend-static 占据它，因此使用 `dsh-login` 时必须禁用 `web-runtime` 行；dsh-login 会重新提供它负责的 `webRuntime` 服务（LAN 信任、`DSH_WEB_URL`），组合其余部分不受影响。

**自 0.2.3-alpha.1 起 fallback 不再拥有 `/`。** `dsh-remote-connection` 注册了一条精确 `/` 路由（`auth:'anonymous'`，resource `readRoot`）：匿名访客看到核心自己的连接页，已登录浏览器则被交给 `readResource('index.html')`——而 fallback 席位持有 handler（本插件正是如此）时它回 404。命名路由优先于 fallback，重复注册又会抛错，因此 `src/seam/root-route.ts` 改为在 `webserver/request` 瀑布上接管 GET/HEAD `/`（不带 `token` 参数）：该钩子先于路由分发执行，请求被交给 dsh-login 的网关（`302 /login`，或带 peer 渲染的首页），而 `/?token=…` 仍落到原生 `authentication-token` 监听器。

## 运行测试

```bash
# 与 DSH 0.3.0-rc.4 组合使用需 Node >=24.22.3（该版本保持 engines 下限）。
# 按 lockfile 安装已发布的 DSH 依赖，无需另行检出 DSH 源码。
npm ci
npm test
npm run verify:imports
npm run build
```

`.spec.ts` 文件是标准的 vitest 测试定义，含纯逻辑/多用户相关套件（`users`、`ownership`、`hosts`、`session`、`gateway`、`admin-api`、`capabilities`、`remote-guard`、`remote-web-ui-compat`、`client-bundle`、`settings-panel`、`plugin-entry`、`bridge-list-filter` 等）。`connection`/`api-filter`/`multiuser-e2e` 三个 spec 已在 option A 适配时移除（它们测试的是已删除的 `dsh-host-apiproxy` `/api` 接管）；`dispatch-guard.spec.ts` 覆盖 dispatch-seam 守卫（准入打标、逐用户分发把关、`workspace.follow` 逐帧过滤），`remote-guard.spec.ts` 覆盖 REMOTE 层隔离守卫（含所有权收窄与管理员放行），桥墙（401 + 方法门 + 静默拒绝 + record/filter tee + 供给触发）由 `tests/api-bridge-auth.spec.ts` 覆盖。CI 在 Node 24.22.3 与最新 Node 24.x 上运行全量测试、旧单测冒烟、源码导入检查、构建及已提交产物一致性检查。`node --import tsx/esm tests/runner.mjs` 保留为轻量单测冒烟入口；`node tests/integration-runner.mjs` 直接执行标准网关、多用户登录/初始化/退出和完整插件 HTTP 集成用例。

## 项目结构

```
src/
├── index.ts          # Cordis 插件入口：组装下面所有 seam（name='dsh-login'）
├── config.ts         # schemastery 配置 schema（password、distIndex、dataDir、sessionTtl 等）
├── lib/              # 第 0 层——纯工具，不持有插件状态
│   ├── auth.ts       # Cookie 管理 + 常量时间比较工具
│   ├── http-json.ts  # readBody/sendJson 工具 + resolveDshHome
│   ├── serve-static.ts  # node:http 静态回退（dist 根目录约束，ENOENT→404）
│   ├── api-filter.ts # wire 放行清单：USER_ALLOWED / ADMIN_ONLY_METHODS / HOST_INTERNAL（339 方法）
│   ├── raw-routes.ts # raw（非 RPC）路由表 + 匹配：issue #13 上传归属（ownership: sessionId-query）
│   └── boolean-setting.ts  # live + 持久化的 {enabled} 运行时开关，被各管理开关复用
├── state/            # 第 1 层——存储与持久化状态
│   ├── session.ts    # SessionStore：会话（用户 + 管理员标记）+ TTL 过期
│   ├── users.ts      # UserStore：用户记录、scrypt 哈希、凭据系统持久化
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
│   ├── gateway.ts    # fallback 登录墙 + serveStatic + peer-aware 首页渲染
│   ├── root-route.ts # 在 webserver/request 瀑布上接管 GET/HEAD /
│   ├── api-bridge-auth.ts  # 共享 /api 桥墙：401 + raw 门 + 方法门 + 响应观察 tee
│   ├── dispatch-guard.ts   # 准入打标 + 逐用户分发把关 + workspace.follow 逐帧过滤
│   ├── web-auth.ts   # connection.authentication provider：cookie → 打标的 owner Peer
│   ├── host-session-access.ts  # 惰性宿主侧会话面，供供给/列表探针
│   ├── web-runtime.ts  # webRuntime + webApp 接管：LAN 信任 + DSH_WEB_URL
│   ├── remote-web-ui-compat.ts  # remote-web-ui settings 兼容（配对绕过、公网主机）
│   └── glue.ts       # 部署侧组合胶水（dshLoginOwnership 服务）
├── http/             # 第 4 层——插件自有的 HTTP 路由
│   ├── login-api.ts  # POST /api/auth/login + logout + setup
│   ├── admin-api.ts  # /api/auth/me + /api/auth/capabilities + /api/auth/admin/*
│   ├── login-i18n.ts # 登录/初始化页 zh/en/ru 文案、Accept-Language 协商、页内切换器
│   └── login-page.ts # 登录页与设置页 HTML
└── client/
    └── settings-panel.client.js  # 浏览器半边（纯 JS）：用户管理/账户分区，主题令牌样式
tests/（26 文件 / 338 用例全绿）
└── *.spec.ts         # vitest 测试定义
```

层目录编码了依赖方向——**`lib ← state ← policy ← seam ← http ← index`**，没有任何反向 import（靠评审而非 lint 保证）。`index.ts` 是唯一的组合根。

## 许可证

MIT
