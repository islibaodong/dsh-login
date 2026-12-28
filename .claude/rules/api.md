# API Surface

Auth routes are exact-path WebRoutes on `ctx.webServer` (cookie-authenticated,
8KB JSON body cap). The `/api` carrier is a prefix route + two WS upgrade
paths registered by the connection child plugin.

## Routes
| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/login` | none | HTML login page; admin-bootstrap setup form if no users exist |
| POST | `/api/auth/setup` | only while user store empty | Body `{username,password}` → create forced-admin + login; 403 once any user exists |
| POST | `/api/auth/login` | none | Body `{username,password}` → verify vs UserStore → session cookie + `lastLoginAt` stamp; 401 invalid; 500 no users |
| POST | `/api/auth/logout` | session cookie (optional) | Revoke token, clear cookie |
| GET | `/logout` | none | Same revocation + cookie clear, 302 `/login` (link-friendly); cross-site top-level navigations (`Sec-Fetch-Site: cross-site`) get 403 and no revocation (issue #14) |
| GET | `/api/auth/me` | session cookie | `{username,isAdmin}`; admins also get `usersSidebarVisible` (侧边栏显示 flag, default true); 401 without session |
| GET/POST | `/api/auth/admin/users` | admin | GET list (`{users:[{username,isAdmin,lastLoginAt(null=never),disabled,onlineSessions}]}`); POST create `{username,password,isAdmin?}` (409 exists, 401/403 gate) |
| POST | `/api/auth/admin/users/password` | admin | `{username,password}` → reset (404 unknown user) |
| POST | `/api/auth/admin/users/disable` | admin | `{username,disabled:boolean}` → disable blocks login + revokes sessions; 409 last enabled admin |
| POST | `/api/auth/admin/users/remove` | admin | `{username}` → remove; 409 refuses the last admin |
| GET/POST/DELETE | `/api/auth/admin/hosts` | admin | TrustedHosts registry list/add/remove (`{host}`) |
| GET/POST | `/api/auth/admin/settings/default-workspace` | admin | 默认用户工作空间 toggle (`{enabled}` → `{ok,enabled}`; 400 non-boolean) |
| GET/POST | `/api/auth/admin/settings/remote-web-ui-compat` | admin | remote-web-ui 兼容 toggle (`{ok,enabled,applied}`; `applied`=ok/skipped/unregistered) |
| GET/POST | `/api/auth/admin/settings/sidebar` | admin | 侧边栏显示 toggle — whether 用户管理 shows in the MAIN-page sidebar (icon + main-panel seat; settings section unaffected) (`{enabled}` → `{ok,enabled}`; persisted `settings-sidebar.json`, default on; 400 non-boolean) |
| ANY | `/api` (prefix) | host trust + `dsh_session` cookie | Carrier takeover: 403 untrusted host, 401 no session, 426 plain GET on event paths, 403 non-allowed method (non-admin), per-user dispatch otherwise |
| POST | `/api/session/uploadFileBinary` | host trust + `dsh_session` cookie | Raw fetch-registry route, **not** a wire method (`sessionId` in query). Ordinary users only for their **own** `sessionId` (`src/lib/raw-routes.ts` `RAW_ROUTES` + wall raw gate, issue #13): foreign/unknown session → 403 JSON `forbidden`, missing sessionId → 400 `invalid-arguments`; admin unrestricted. Denials are JSON (`{ok:false,error}`), never the rpcId quiet envelope |
| GET/HEAD | `/api/session.export`, `/api/session.markdown` | host trust + `dsh_session` cookie | Session-log / Markdown export raw routes (`0.3.35` added GET/HEAD ownership checks — upstream handlers do no ownership check). Same `sessionId`-ownership rule and JSON denials as upload; admin unrestricted |
| WS | `/api/events.mux`, `/api/events.host` | host trust + cookie on upgrade | Per-user, ownership-filtered downlinks |

Raw-route checks run on **all** HTTP methods for non-admins, before the POST
early-return (`0.3.35`). Fourteen `ADMIN_ONLY_RAW_PATHS` (ui-deliverables
`present.*`/`changes.*` open/summary/diff, chat-import archive/account,
`/api/plugin-market/detail-file`, `/api/plugin-manager/detail-file`,
experimental-inspector bootstrap, liveshare owner-login routes) get `403` on
every method for non-admins (no `onUnknownMethod` warning). Other non-POST `/api`
paths (`/api/file` media preview) pass for logged-in users (`terminal.*` /
`directoryPicker.*` already grant the same capability class). Outside `/api`,
`POST /open-in-app/open` gets `403` for non-admins from `src/seam/root-route.ts`
before native dispatch (`desktopFiles.open` is admin-only). See
`src/lib/raw-routes.ts` and `docs/adapt-dsh-0.4.0-rc.1.md` §5.

No standalone `/admin` page anymore: user management ships inside the GUI
settings panel (设置-用户管理 for admins, 账户 for ordinary users) via the
browser bundle's settings section (`src/client/settings-panel.client.js`, appended to
`dist/client.js` by `scripts/build-client.mjs`; theme via `--dsw-alias-*`
tokens; identity picked from `/api/auth/me` at client apply). The settings
section registration is the fixed single entry (admin → 用户管理 order 25,
ordinary → 账户 order 25). The 侧边栏显示 flag instead gates a MAIN-page
sidebar entry, registered only for admins: `sidebar.panellist`
(`dsh-login-users`, order 20, `users.nav` label, `UsersPanelIcon` SVG) + a
`main` seat keyed `dsh-login-users` rendering the full UsersPanel; the
switch card inside the settings 用户管理 panel (un)registers both live.

## GET/HEAD fallback (gateway)
`dsh_session` cookie required: 302 `/login` unauthenticated; else static dist
served verbatim (no injected widgets — logout lives in the settings panel);
other methods 405.

## Cookie
`dsh_session=<hex64>`; HttpOnly; SameSite=Lax; Path=/; Max-Age=sessionTtl. Lax (not Strict) so a
cross-site `window.open()` popup keeps its session; the only state-changing GET (`/logout`) rejects
cross-site requests itself (issue #14).

## Status codes
400 bad JSON/body; 401 missing/invalid session or credentials; 403 setup after
users exist / non-admin on admin routes / forbidden wire method or host;
404 unknown user or missing apiProxy; 405 non-GET/HEAD on fallback; 409 user
exists or last-admin removal; 426 plain GET on event paths; 500 no users
configured / store failure.
