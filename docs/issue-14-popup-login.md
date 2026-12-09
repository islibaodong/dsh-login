# issue #14: `window.open` 从其他站点打开 GUI 时丢失登录态（SameSite=Strict 扣下 cookie）

> Applies to: `@islibaodong/dsh-login` 0.3.24（修复随 0.3.24 发布）。
> Fixes: [issue #14](https://github.com/islibaodong/dsh-login/issues/14)。
> 上游：DSH 0.2.3-alpha.4。

## Symptom

issue #14 的报告（作者 lmrwork）：

> 使用 `window.open` 打开时，无法记录登录状态。
> `window.open('http://127.0.0.1')`；第一次登录成功，第二次 open 时，丢失状态，需要再次登录。

| # | 动作 | 报告结果 |
|---|---|---|
| ① | 在 GUI 里正常登录 | 成功，页面可用 |
| ② | 关闭后，从**另一个站点**用 `window.open('http://127.0.0.1')` 打开 | 落到 `/login`，要求再次登录 |
| ③ | 在 GUI 内部（同源）打开新窗口 | 正常，保持登录态 |

② 不是「没有登录」——第一次登录确实成功且 cookie 仍在浏览器里；丢失的是**弹窗的那一次顶层导航**。在弹窗里再登录一次会创建一条新会话，所以用户看到的是「每次 open 都要重新登录」。

## 核实

### 代码路径

1. 登录成功时 `src/http/login-api.ts:82`（setup 在 `:146`）设置
   `src/lib/auth.ts:33-35` 生成的 cookie：

   ```ts
   `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ttlSeconds}`
   ```

2. 任何未命名路由的 GET 落到 fallback gateway（`src/seam/gateway.ts`，`/` 由
   `src/seam/root-route.ts` 转给同一个网关）：`extractSessionToken(req.headers.cookie)` →
   `store.verify(token)`；无有效 token 时 `302 Location: /login`。

3. 因此「弹窗里看不到已登录页面」只可能是**这次请求没有带 `dsh_session`**，而不是会话被吊销。

### 真实浏览器复现

用 puppeteer-core 驱动本机 Chrome，对一个与插件网关语义相同的合成应用做了三组对照
（登录页不自动登录，服务端逐请求记录 `Cookie` 与 `Sec-Fetch-Site`；临时脚本在仓库外）：

| # | opener | opener → 目标 | cookie 属性 | 弹窗首个请求 | 结果 |
|---|---|---|---|---|---|
| 1 | `http://127.0.0.1:3197` | **同站** | `SameSite=Strict` | `GET /`，`cookie=tok`，`site=same-site` | ✅ 进入应用 |
| 2 | `http://localhost:3197` | **跨站** | `SameSite=Strict` | `GET /`，`cookie=-`，`site=cross-site` → `GET /login` | ❌ 落到登录页 |
| 3 | `http://localhost:3197` | **跨站** | `SameSite=Lax` | `GET /`，`cookie=tok`，`site=cross-site` | ✅ 进入应用 |

结论与报告一致：**同站 Strict 正常，跨站 Strict 丢失，跨站 Lax 恢复**。`localhost` 与
`127.0.0.1` 即使指向同一进程，在浏览器里也是两个站点（host 不同），所以 ② 的「另一个站点」
不必是真正的第三方域名——本地 `localhost` 页面打开 `127.0.0.1` 的 GUI 就足以触发。

复现时踩过一次坑：第一版合成应用的 `/login` 页面会自动 POST 登录，弹窗于是在服务端「又登录了
一次」，看起来像认证成功。改成被动登录页并记录服务端请求后，才看到首个 `GET /` 确实没有 cookie。

## Root cause

`SameSite=Strict` 的语义是：**只要请求的 site 与设置 cookie 的 site 不同，就不发送该 cookie**。
浏览器把「带 opener 的新窗口第一次导航」视为一次跨站**顶层导航**（top-level navigation），
`window.open` 从另一个站点打开目标时，对目标站的这次 `GET /` 就是 cross-site，Strict 直接扣下
`dsh_session`。网关只看到匿名请求，回 `302 /login`；用户在弹窗里重新登录，于是以为状态「丢失」。

`SameSite=Lax` 对**安全的顶层导航**（GET）放行 cookie，这正是弹窗第一次请求需要的；同时它对
跨站 POST 和内嵌子请求仍然扣下 cookie，所以原先由 Strict 承担的 CSRF 防护主体没有变化。

## Fix

1. `src/lib/auth.ts`：设置与清除 cookie 都改为 `SameSite=Lax`。

   ```ts
   `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${ttlSeconds}`
   ```

2. 唯一会改状态的 GET 是 `/logout`（`src/http/login-api.ts:106-114`）。Lax 会在跨站顶层 GET 上
   带上 cookie，如果不处理，任何站点只要让浏览器访问 `/logout` 就能把用户登出（logout CSRF）。
   该处理器现在先检查浏览器设置的 `Sec-Fetch-Site`：

   ```ts
   if (req.headers['sec-fetch-site'] === 'cross-site') {
     res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
     res.end('cross-site logout blocked')
     return
   }
   ```

   被拒时**不吊销会话、也不下发清除 cookie**；插件自己的登出链接是同源导航，照常 302 `/login`。
   `Sec-Fetch-Site` 缺失（旧浏览器）按同源处理，保持升级前的行为。

`/api` 的 POST 桥墙、dispatch-seam 守卫、WebSocket 升级与所有插件自有席位均未改动；线面
**316**（151 / 164 / 1）不变。

## Security review

| 攻击面 | Strict（旧） | Lax（新） | 结论 |
|---|---|---|---|
| 跨站 POST：`/api/auth/login`、`/setup`、`/api/auth/logout`、管理员写接口 | 不发送 cookie | 不发送 cookie | 不变；请求无 cookie 即无权限 |
| 跨站子资源：`<img>`、`<iframe>`、`<script>` 指向 `/` 或 `/api` | 不发送 cookie | 不发送 cookie | 不变 |
| 跨站顶层 GET（含 `window.open`、链接）到页面/读接口 | 不发送 cookie | **发送 cookie** | 唯一放宽；页面按已登录渲染，读接口的 JSON 受 CORS 保护不可读 |
| 跨站顶层 GET `/logout` | 不发送 cookie | 发送 cookie，但处理器回 403 且不吊销 | 新增守卫，登出 CSRF 防护保留 |
| 同站兄弟子域（same-site）发起的请求 | 发送 cookie | 发送 cookie | 两者相同，未扩大；原本就在 Strict 信任边界内 |

Lax 放宽的只是「跨站顶层 GET 能看到已登录页面」；`/api` 的 POST 才是数据与写入面，仍无 cookie。

## Tests / verification

- `tests/auth.spec.ts:55-72`：cookie 与清除 cookie 的精确串改为 `SameSite=Lax`（带 issue #14 注释）。
- `tests/login-api.spec.ts`：新增「cross-site 顶层 GET `/logout` → 403、无 `Set-Cookie`、会话仍有效」
  用例；同源/无 `Sec-Fetch-Site` 的旧用例保持 302 + 吊销。
- `tests/runner.mjs:147-149`：legacy smoke 的精确串同步。
- 全量 `vitest run`：**25 files / 326 tests**；`verify:imports` 30/30；`npm run build` 后 `dist/` 干净。
- 真实 Chrome 对照矩阵见上（同站 Strict ✅ / 跨站 Strict ❌ / 跨站 Lax ✅）。

## Upgrade note

cookie 属性是**写入时固定**的：浏览器里已经存在的 `dsh_session` 仍以 `SameSite=Strict` 存储，
升级到 0.3.24 后不会自动改写。用户正常登录一次（登录响应会重新下发 Lax cookie）即可；在此之前，
跨站 `window.open` 仍可能落到登录页。会话过期后重新登录同样会拿到 Lax。

## Residual

- 本修复不引入 `Secure`：插件要同时支持 `http://` 的本地/内网部署，`Secure` 会让这些部署直接丢失
  登录态；TLS 部署可在反代层补 `Secure`（按部署决定）。
- 同站兄弟子域仍可发起登出（Strict 时代同样如此），不在本 issue 范围。
