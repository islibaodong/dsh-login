# dsh-login 0.3.38 — DSH 0.4.1-alpha.2 兼容与多用户评估

检查日期：2027-01-02（Asia/Shanghai，任务看板定时规则 `0 12 * * *`）。
对应插件版本：`@islibaodong/dsh-login@0.3.38`。

## 1. 上游发布与检查范围

- 上游仓库 `E:\code\deepseek-harness` 为 detached checkout；本次在专门的
  `E:\code\deepseek-harness-wt-041a2` 工作树验证，`HEAD` / tag 为
  `dsh-v0.4.1-alpha.2`，commit `361c7c02f1cdfd9afb63042cbbdf7f909d127754`。
- 官方 npm 的 `alpha` dist-tag 已指向 `0.4.1-alpha.2`，比 2027-01-01 记录的最新的
  `0.4.1-alpha.1` 更新；因此本次不是“无变化”的例行检查，需要升版适配。
- 构建/测试依赖整体重定：DSH 包从 `^0.4.1-alpha.1` 到 `^0.4.1-alpha.2`，Cordis、
  `cordis-plugin-include`、`cordis-plugin-loader` 从 `~4.3.1-alpha.1` /
  `~1.3.1-alpha.1` 到 `~4.3.1-alpha.3` / `~1.3.1-alpha.3`，`schemastery` 到
  `~3.21.1-alpha.3`。实际安装 DSH `0.4.1-alpha.2`、Cordis `4.3.1-alpha.3`。
- `engines.dsh` 仍是 `>=0.4.0-rc.1 <0.5.0-0`；`dependencies` / `peerDependencies` 保持为空，
  Node 范围不变，发布镜像与 tracked `dist/` 已重建。
- `KNOWN_SUPPORTED_BASELINE`（`scripts/assert-release-lib.mjs`）更新为 `0.4.1-alpha.2`。

## 2. Wire 变化：346 → 348（+3 / −1）

从构建好的 `dsh-v0.4.1-alpha.2` 工作树重新导出
`tests/fixtures/wire-surface.json`；`WIRE_SURFACE_DSH_VERSION` 更新为
`0.4.1-alpha.2`。新快照为 **348 = 161 user + 186 admin + 1 host-internal**。

| 变化 | 语义 | dsh-login 分类与边界 |
|---|---|---|
| `sidechat.archiveUnused` 删除 | alpha.1 的“归档未使用旁会话”拼写不再出现在新 wire | 以窄兼容别名映射到 `sidechat.deleteUnused`；alpha.1 宿主仍可用，不加入 alpha.2 精确快照 |
| 新增 `sidechat.deleteUnused` | 永久删除指定、且宿主仍判定未使用的旁会话；请求 `{ sessionId }` | user；dispatch ownership guard 在分发前校验该 `sessionId` |
| 新增 `workspace.deleteSession` | 永久删除调用者的 Session，并级联其 subagent / 旁会话后代；请求 `{ sessionId }` | user；校验根 `sessionId` 的归属，后代仅由宿主从该已授权根级联 |
| 新增 `workspaceFiles.writeBytes` | 编辑器保存文件；与既有 `workspaceFiles.*` 一样携带 Session 的 `workspaceFileScopeId` | user；该 scope id 同样被归属守卫校验 |

### 安全边界说明

- `sidechat.deleteUnused`、`workspace.deleteSession` 都是**破坏性操作**，但目标是普通用户
  自己拥有的会话/旁会话；新增回归覆盖了“自己的调用到达上游、他人的 `sessionId` 在 dispatch
  前被拒绝”。不为管理员新增权限，也不把未知方法改成放行。
- `workspaceFiles.writeBytes` 让普通用户能够通过原生编辑器保存文件。它没有扩大单文件宿主机
  访问类别：既有 `workspaceFiles.readBytes` 与 `terminal.*` 已允许在已授权宿主上使用绝对路径，
  文件单操作并不限制在工作区根目录内；ownership 边界是受守卫保护的
  `workspaceFileScopeId`。上游的目录列举/搜索/变更接口仍受工作区根目录约束。文档不再把
  `workspaceFiles.*` 描述为“只读预览”。
- 未发现需要新造或改写的运行时 seam：新增调用均复用现有 dispatch ownership、wire allow-list
  与能力下发路径；没有未知方法静默放行。`src/lib/api-filter.ts` 的注释和 wire 单测同步更新。

## 3. Cordis / 测试适配

Cordis `4.3.1-alpha.3` 把 `Fiber` 变成 thenable：await 一个 plugin 返回值会解析为插件实例，
不再是 Fiber；对象形态插件可解析为 `undefined`。`tests/native-runtime-coexistence.spec.ts`
的 `bootNative()` 原先直接 `await context.plugin(...)` 后把结果当 Fiber 调用 `dispose()`。
现在保留原始 `loginFiber`，再单独 `await loginFiber` 等待启用，从而仍能走真实的 dispose 路径。
这是测试代码兼容；插件运行时没有依赖 await Fiber 的返回值，未改产品 seam。

同时核对 alpha.2 的 upgrade guide：alpha.2 的 Cordis 变更还包括 Fiber 上 `inject` getter 与
`fiber.setInject(next)` 的变更。dsh-login 不写 `fiber.inject`，不受这项行为变化影响。

## 4. 多用户与“整 UI 按角色权限控制”评估

**DSH 0.4.1-alpha.2 新增的是会话、文件和侧边栏操作，不是原生本地多用户系统。** 未发现本地
账号库、人类账号登录、角色模型、角色分配界面或对应 `@Remote` 方法。

复核 `dsh-v0.4.1-alpha.2`：

- `PrincipalMap` 的基础键仍只有 `owner`（`packages/typert/protocol/src/types.ts:455-458`）；
  LiveShare 的实验性 `share-viewer` 是共享主体，不是本地用户/角色。
- `remoteAccess.registerPolicy` 仍不接收 `owner`，其 `allows()` 管线仍对 owner 短路；
  `RemoteAccessRole` 仍是资源动作 vocabulary，而不是人类角色。`accountNotifications.*` /
  DeepSeek Platform 账号仍是进程级授权，不能用来区分本地 GUI 用户。
- DSH **没有原生多用户**；dsh-login 继续使用自己的本地账号、会话归属和二元管理员/普通用户
  权限。新 wire 没有需要额外适配的多用户端点。

整 UI 按角色控制在 dsh-login 内部仍然**可行但本次未实现**：同一份 `rolePolicy` 必须同时驱动
页面/客户端 boot graph 过滤、bridge 与 dispatch/raw routes、能力下发及管理 UI；仅隐藏页面
不能当安全边界。按 bundle 粒度估算约 **2–3 人日**，更细的 bundle 内 slot 隐藏另需约
**0.5–1 人日/类 slot**。本次需求只是检测/评估；继续保留现有 admin/ordinary 两档，不添加
推测性的角色系统。完整分析见 [`role-based-ui-gating.md`](role-based-ui-gating.md)。

## 5. 验证

在 Node `24.22.3`、`DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-041a2` 下：

- `npm test`：**29 files / 402 tests passed**（含 live wire registry 对 alpha.2 源 checkout 的
  交叉校验、新增权限回归与 Cordis Fiber 测试）。
- 旧冒烟 `node --import tsx/esm tests/runner.mjs`：**40 passed, 0 failed**。
- `npm run verify:imports`、`npm run build`、`npm run assert:release`：通过。
- `npm ci` 安装的新依赖树用锁文件解析；重新构建的 `dist/index.js`、`dist/index.js.map` 与
  client bundle 一并提交（`dist/client.js` 未变）。
- `package.json` / `package-lock.json` 版本均为 `0.3.38`。

## 6. 发布与验证记录（2027-01-02）

- **源码与 CI：** 发布提交为 `a268e685fdccf595e9fdc12bf7c01b0517136694`，附注 tag
  `v0.3.38`；`origin/master` 与 tag 均已推送。GitHub Actions
  [run 53247414129](https://github.com/islibaodong/dsh-login/actions/runs/53247414129)
  的 `test (24.x)` 与 `test (24.22.3)` 两个任务全部通过。
- **npm 暂存：** 使用 `.env` 中被忽略的 `NPM_ACCESS_TOKENS`（仅写入仓库外临时 npmrc，
  用后删除）提交 `npm stage publish`。官方公开、`latest` tag 的 `0.3.38` stage 为
  `d75bebad-9a7b-45a6-bb3f-1a2b7444bb72`，创建于 `2027-01-02T04:21:45.813Z`；校验完成后
  状态为 `staged`，SHA-1 为 `75c8617ba99c2798bcc5a8238cb4a2835a363895`。已从官方队列下载
  tarball（373,816 字节），核对 SHA-1 并把解包的 42 个文件与 release commit 逐字节比较，
  全部一致。该不可变 tarball 封存于 `a268e68`，不包含其后的本文档补记。
- **尚未发布：** 提供的 token 是 stage-only；对上述 stage 执行 `npm stage approve` 返回
  `E404`（exit 1），stage 仍为 `staged`，官方 `dist-tags.latest` 仍为 `0.3.35`。旧的
  `0.3.37` stage `20abde1d-3321-4f63-972c-8e28fa8b0593` 也仍在队列中，应批准的是
  `0.3.38`。只有具备维护权限并能完成 2FA 的人在 npm Staged Packages 中批准，官方
  `latest` 与 tarball 才会更新；不要重复暂存（`E409`），也不要把源码 tag 当成已发布的
  npm 版本。
