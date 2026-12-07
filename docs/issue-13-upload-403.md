# issue #13: 普通用户上传文件 403（raw 上传路由不在 USER_ALLOWED，且上游不校验 sessionId 归属）

> Applies to: `@islibaodong/dsh-login` 0.3.21+（本次修复未发布版本号，随下一次 release 带上）。
> Fixes: [issue #13](https://github.com/islibaodong/dsh-login/issues/13)。
> 上游：DSH 0.2.3-alpha.3（`@deepseek-ai/dsh-client-file-upload` 同版本）。

## Symptom

部署在多用户（dsh-login）环境下，**普通用户（非 admin）**在 GUI 里选文件上传时失败；admin 正常。

| # | 动作 | 结果 |
|---|---|---|
| ① | composer 附件 / 拖拽上传（Blob、File） | `file upload transport failed with HTTP 403` |
| ② | 图片粘贴上传（`uploadImage`） | 同上 |
| ③ | admin 同样的动作 | 正常（bridge wall 对 admin 直接 `next()`） |

## 核实结论（issue 提出的每一条都成立）

issue 的判断逐条对照代码复核：

| issue 的论断 | 核实 | 证据 |
|---|---|---|
| 浏览器上传**绕过 RPC**，走 raw HTTP | 成立 | `@deepseek-ai/dsh-client-file-upload/lib/client.js` 的 `FileUploadRuntime.upload()`：`if (!(data instanceof Uint8Array))` → `postRaw()`；只有 `Uint8Array` 才走 `ctx.remote.fileUploads.upload(...)`。`uploadImage()` 永远走 raw |
| raw 客户端用 **application/octet-stream** + query `sessionId` | 成立 | `postRaw` 拼 `\`${FILE_UPLOAD_ROUTE}?${query}\``（`FILE_UPLOAD_ROUTE` = `api/session/uploadFileBinary`），header `content-type: application/octet-stream`；host 侧 `handleFileUploadHttp` 只接受该 content-type，从 query 读 `sessionId`/`name`/`mediaType` |
| wall 把它映射成 `session.uploadFileBinary`，而 `USER_ALLOWED` 里只有 RPC 名 `fileUploads.upload` | 成立 | `src/seam/api-bridge-auth.ts` 的 `endpointFromUrl()` 把 `/api/session/uploadFileBinary` 规范化成 `session.uploadFileBinary`；`src/lib/api-filter.ts` 的 `USER_ALLOWED` 无此名 → 普通用户被拒 |
| 被拒时是 **plain 403**（不是 quiet envelope） | 成立 | 拒绝路径 `denyQuiet()` 需要 body 是 `{ type: 'client-request', rpcId }`；raw body 是二进制，读不出 rpcId → 回退 `deny403()`，`text/plain` 403 `forbidden`。客户端只看 status，于是报 transport failure |
| admin 不受影响 | 成立 | wall 在 admin 分支直接 `return next()`（`src/seam/api-bridge-auth.ts` 内 `if (user.isAdmin) ...`），不经过 allow-list |
| **上游 raw 路由不校验 sessionId 归属**，直接加白名单会允许跨用户写入 | 成立 | `@deepseek-ai/dsh-client-file-upload/lib/index.js` 的 `handleFileUploadHttp` → `uploadStream` → `resolveAgent(sessionId)` = `ctx.agents.get(sessionId) ?? resolver(sessionId)`；resolver 由 `@deepseek-ai/dsh-api-session-controller` 注册为 `sessionId => agents.resolveAgent(sessionId)`。任何已认证调用者都能指定任意 sessionId |

第二半是这次修复的真正约束：**不能只把 `session.uploadFileBinary` 塞进 `USER_ALLOWED`**。那样普通用户能上传了，但也能往别人的会话里写文件（跨用户写）。

## Root cause

两件事同时错了，且彼此掩盖：

1. **分类错位**：`USER_ALLOWED` 是「wire method 白名单」，键是 `namespace.method`，必须与 `enumerateWireSurface()` 精确一致（`tests/wire-surface.spec.ts` 会把它钉死）。而 `/api/session/uploadFileBinary` 是 **Connection fetch registry 注册的 raw 路由**：路径是常量、参数在 URL/流里、body 不是 `client-request` envelope、没有 rpcId。它根本不该出现在 wire 白名单里——塞进去既破坏 wire-surface 不变量，又会让「上游可能改名了」的 stale-allow-list 告警误报。
2. **归属校验缺位**：raw 路由在 bridge 里没有 per-request 的 ownership seam，上游 handler 又不查 sessionId。wall 是唯一能拦住它的地方。

## Fix

新增 `src/lib/raw-routes.ts`（raw 路由表 + 匹配器），wall 在 allow-list 判定**之前**处理 raw 路由：

```ts
// src/seam/api-bridge-auth.ts（非 admin、POST、已认证之后）
const raw = matchRawRoute(request.url, request.method)
if (raw !== undefined) {
  if (raw.sessionId === undefined) { denyRaw(response, 400, 'invalid-arguments', 'sessionId is required'); return }
  if (deps.ownership.lookup(raw.sessionId) !== user.username) {
    denyRaw(response, 403, 'forbidden', 'session not owned by this user'); return
  }
  return next()   // 归属成立：字节原样交给上游
}
```

要点：

- 表里目前只有一条：`POST /api/session/uploadFileBinary`，归属来源 `sessionId-query`。`RAW_ROUTES` 与 `WIRE_SURFACE` 保持**不相交**（`tests/raw-routes.spec.ts` 断言）。
- 归属判定复用 **sidecar 直接索引**（`OwnershipIndex.lookup`），与 `dispatch-guard` 的 `dispatchVerdict` 同一谓词；不在上传路径上做 live `session.list`。会话归属从两处进入 sidecar：wall 对 `session.create`/`session.fork`/`workspace.create` 的 record tee，以及默认工作空间 provisioner 的 `ownership.record(sessionId, username)`。因此用户 GUI 里新建的会话都在。
- 拒绝形状是可识别的 JSON（`{ ok:false, error:{ code, message, details } }`），与 raw 路由自身的错误契约一致（host handler 永远 200 + 该 envelope；客户端 `parseUploadResult` 只解析该形状）。`quietDenials` 不参与：那个开关决定 RPC envelope 形状，raw 请求没有 rpcId。
- 缺 `sessionId` 直接 400 `invalid-arguments`（fail-closed），不再依赖上游的 400 校验。
- admin 分支在此之前就 `next()`，行为不变。
- raw 路由路径不再触发 `onUnknownMethod` 的「疑似改名」告警（它本来就不是 wire method）。

## Verification

- `npx vitest run`：**25 files / 325 tests green**（新增 `tests/raw-routes.spec.ts` 5 例 + `tests/api-bridge-auth.spec.ts` 里的 raw 上传 5 例）。
- 新增用例覆盖：自己的 session 上传 → `next()`；**别人的 session → 403 且 bridge 不执行**（字节不落服务）；无 sessionId → 400；admin 任意 sessionId → `next()`；raw 路径不触发 stale-allow-list 告警；raw 表与 wire surface/allow-list 不相交；上游客户端漂移雷达（读安装包 `lib/client.js`，要求仍存在 `/api/session/uploadFileBinary` + `application/octet-stream` + `sessionId`）。
- `npm run build`（host + client）与 `npm run verify:imports` 通过（`raw-routes.ts` 已纳入 import 校验）。
- 手工复现步骤（部署后）：普通用户登录 → 新建会话 → composer 选一个文件上传 → 200 `{ ok:true, value:{ receiptId, file:{…} } }`；再用 devtools 把 `sessionId` 改成别人的会话 id → 403 JSON `session not owned by this user`，会话里不出现该附件。

## Remaining risks / 不在本次范围

- **GET raw 路由仍未按归属校验**（`/api/file`、plugin detail-file、session-log export 等）：wall 只在 POST 上做 identity/授权，GET 规则放进表里也不会生效；`/api/file` 接受任意绝对路径、`/api/session/uploadFileBinary` 之外的 raw 路由需要单独审计。已在 `src/lib/raw-routes.ts` 头部与 `api-bridge-auth.ts` 的边界清单里写明。
- **sidecar fail-closed**：`ownership.json` 丢失/损坏时普通用户的 raw 上传也会被拒（与列表过滤、调度守卫一致，admin 不受影响）；这是既有语义，不在本 issue 修复范围。
- 归属判定的时序：默认工作空间 provisioner 是 fire-and-forget，首次页面加载时它可能还没 seed 完 session；但上传总是发生在用户已经进入某个会话之后（该 session 已由 record tee 记录），故不影响真实路径。
