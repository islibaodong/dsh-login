# dsh-login

English | [简体中文](./README.zh.md)

Adds a **login page, user accounts, and per-user conversation isolation** to the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web GUI: every visit requires sign-in, ordinary users cannot see each other's conversations, and an admin manages all accounts from inside the GUI.

| Login page | User management (设置 → 用户管理) |
|:---:|:---:|
| ![Login page](images/login.png) | ![User management](images/users.png) |

## The problem it solves

The DSH Web GUI ships with **no login** — it assumes a single user on localhost. The moment you bind it to `0.0.0.0` (phone access, LAN sharing, a small team), **anyone on that network can open your GUI**: read every conversation, burn your configured model API keys, even change host settings.

`dsh-login` turns that exposure into a multi-user deployment:

- 🔐 **Login wall** — pages, static assets, SPA routes, the API, and WebSockets all require a valid session; unauthenticated visitors are redirected to `/login`
- 👥 **Multiple accounts** — the first visit creates the administrator account; further users are added by an admin right inside the GUI, no CLI needed
- 🙈 **Conversation isolation** — ordinary users see and act on **their own** conversations only (including their subagents/forks); the bridge wall denies non-whitelisted methods and narrows `session.list`/`session.search`/`workspace.list` responses to owned sessions, and the dispatch-seam guard ownership-checks every dispatch (including per-user `workspace.follow` frame filtering); other users' sessions, messages, and workspaces are invisible; credentials, host settings, and other admin domains are forbidden wholesale
- 🎭 **Whole-UI role gate** — for ordinary users the gateway filters the client boot graph (`window.__DSH_BOOT__`) before serving the page, so admin-only UI plugins never mount (`uiRoleGate`, on by default)
- 🛠 **User management** — an admin-only 用户管理 entry in the **main page's left sidebar** opens the full panel; its 侧边栏显示 switch hides/shows that entry live. In the main page it renders as a proper full page (hero, 账户总数 / 在线 / 已禁用 stat tiles, then titled blocks: account list with an avatar column, new user, trusted hosts, and a 登录与访问 block whose switches sit as hairline rows); in 设置 → 用户管理 it stays a compact card stack. Inside: last-login time, online session count, reset password, disable, remove; disabling/removing/password-changes **immediately revoke** that user's live sessions. 设置 → 用户管理 always stays available as the recovery path
- 👑 **Admin exception** — the admin is not isolated: all sessions visible, full configuration access
- 🚪 **Logout** — every user gets a logout entry in their settings panel
- 🌐 **Remote access friendly** — reach the GUI through frp/隧道/tunnels or a LAN IP without hand-editing `trustedHosts`: the `/api` host-trust fence uses a live set (LAN literals + `trustedHosts` + auto-learned hosts), and any successful login learns its Host into a persisted whitelist you can manage in 设置 → 用户管理
- 🌍 **Localized login and panel** — the login/setup page negotiates 简体中文 / English / Русский from `Accept-Language` and offers an in-page selector remembered in `localStorage`; the 用户管理 panel follows the DSH locale (registering a Russian language when the host does not provide one). Usernames accept letters, digits, `_`, `-` (up to 32) or a valid email address

---
## Current status

**Current release: `@islibaodong/dsh-login@0.3.34`** — tracks DSH **0.4.0-alpha.1** (host gate `engines.dsh: >=0.4.0-alpha.1 <0.5.0-0`); full suite **29 files / 380 tests** green, CI green, and live-verified on a packed `0.3.34` tarball against DSH `0.4.0-alpha.1` (**26/26 live checks**, 2026-12-26). Supersedes `0.3.33` (build-reproducibility fix; `0.3.33` is deprecated on npm).

### Compatibility, installation, and upgrades

| dsh-login version | Target DSH (`engines.dsh` / peer gate) | Required Node | Runtime posture |
|---|---|---|---|
| **0.3.34** (current) | `>=0.4.0-alpha.1 <0.5.0-0` (verified on `0.4.0-alpha.1`) | `^24.22.3 \|\| >=26.13.1` | Native `web-runtime` / `frontend-static` / `connection` stay enabled and own the fallback seat; unloading or skipping dsh-login leaves native `dsh web` fully working. Reproducible `dist/` builds independent of local checkout paths |
| **0.3.32** (pin for older DSH) | No `engines.dsh` field; peer ranges cover `0.1.5` … `0.4.0-alpha.1`. Use on DSH **`<0.4.0-alpha.1`** (`0.3.0-rc.x` and earlier supported lines) | `^22.19.0 \|\| >=24.0.0` | Disables `web-runtime` and claims the fallback seat via `registerFallback()`. Do **not** install 0.3.34 on DSH `<0.4.0-alpha.1` — its `engines.dsh` gate makes DSH skip 0.3.34 cleanly |

- **DSH `0.4.0-alpha.1` (or any `>=0.4.0-alpha.1 <0.5.0-0` host):** run Node **24.22.3+** (`D:\NVM` / nvm / fnm switch before starting DSH if your default Node is older), then:
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login          # latest (0.3.34+)
  # or pin explicitly:
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.34
  ```
- **Older DSH (`<0.4.0-alpha.1`, e.g. `0.3.0-rc.x`):** pin `0.3.32` explicitly — never `@latest` on 0.3.34+:
  ```bash
  dsh plugin --profile web add @islibaodong/dsh-login@0.3.32
  ```
- **Why `0.3.33` is superseded:** `0.3.33` was functionally sound at runtime (it also passed live checks), but its committed `dist/` was built on a machine with `tsconfig.json` `paths` pointing at a local `E:/code/deepseek-harness` checkout, which esbuild followed for runtime resolution — producing a `dist/` that differed on CI and failed CI's `git diff --exit-code -- dist/` gate. `0.3.34` isolates esbuild from `tsconfig.json` `paths` (`tsconfigRaw`), extends `assert:release` to reject checkout-absolute / out-of-repo sourcemap sources, and restores green CI before publish. Users on `0.3.33` can simply upgrade to `0.3.34`.
- **Upgrading a profile from `dsh-login ≤ 0.3.32` to `0.3.34`:** earlier releases declared `@deepseek-ai/dsh` in `dependencies` and a long `peerDependencies` list, which can leave an old `@deepseek-ai/*` core tree inside `<profile>/node_modules` that shadows the host's packages. Close `dsh web`, run `dsh plugin --profile web remove @islibaodong/dsh-login` then `dsh plugin --profile web add @islibaodong/dsh-login@0.3.34` (rather than hand-running `pnpm install --force` on a DSH-managed profile), and check `<profile>/cordis.patch.yml` (the user layer) for any leftover `- id: web-runtime` / `disabled: true` or manual `takeOverWebRuntime: true` override. Full cleanup notes: [`docs/adapt-dsh-0.3.33-resilience.md`](docs/adapt-dsh-0.3.33-resilience.md).

### Recent updates

- **0.3.34 — Reproducible host build (checkout-independent `dist/`) on top of 0.3.33 host-safe startup hardening.** `scripts/build-host.mjs` now passes `tsconfigRaw` without `paths` so esbuild never bundles runtime packages from a local `E:/code/deepseek-harness` checkout (repo `tsconfig.json` `paths` remain for **vitest type-checking only**); `scripts/assert-release-lib.mjs` rejects sourcemap `sources` pointing outside the repo (absolute drive/UNC paths, `../` escapes, or non-`src/` files), pinned by 3 new tests in `tests/release-surface.spec.ts` (suite **29 files / 380 tests**). `0.3.33` is deprecated on npm in favour of `0.3.34`. **Live-verified 2026-12-26** on a packed `0.3.34` tarball against DSH `0.4.0-alpha.1` (Node `24.22.3`, isolated `DSH_HOME`, port `3995`): **26/26 checks passed**, including zero `@deepseek-ai/*` shadow packages materialized on install, native `web-runtime` SPA served with `applyUiGate` applied for ordinary users, admin vs ordinary capabilities **345 vs 159** methods, ordinary `credentials.describe` denied with quiet `forbidden` envelope (`result.error.code === 'forbidden'`, HTTP 200 `server-response`) while `session.list` returns `result.ok: true`, and clean removal restoring native `token=` login (`303` cookie exchange → `200` SPA).
- **0.3.33 — Host-safe startup hardening: native `web-runtime` preserved, zero host dependencies, `engines.dsh` gate.** Removed `dependencies` (including `@deepseek-ai/dsh`) and all `peerDependencies` (`schemastery` is bundled into `dist/index.js`), and added `engines.dsh` so DSH skips the bundle on an incompatible host instead of running it half-broken. `cordis.patch.yml` no longer disables `web-runtime`, and dsh-login never claims the fallback seat: page navigation is gated on the `webserver/request` waterfall while native `frontend-static` serves the index/assets and `connection` owns `/api` and `/?token=…`. `takeOverWebRuntime` now defaults to `false`. The `remote-web-ui` compat layer never throws or rejects into an unhandled rejection (eliminating `installFailLoud` → `exit 1`); credential read/parse errors fail closed with 503 (never exposing first-run admin setup) and concurrent first-run setups are serialized inside a lock so at most one admin is created. `scripts/assert-release.mjs` gates packing/CI against host deps/peers, unbounded `engines.dsh`, and external `@deepseek-ai/*` imports. Details in [adapt-dsh-0.3.33-resilience.md](docs/adapt-dsh-0.3.33-resilience.md). **Live-verified 2026-12-26** on a packed `0.3.33` tarball against DSH `0.4.0-alpha.1` (Node `24.22.3`, isolated `DSH_HOME`): installed with zero host packages materialized (`0` `@deepseek-ai/*` entries in profile `node_modules`), native `web-runtime`/`frontend-static`/`connection` and `dsh-login` all `active`, unauthenticated pages 302 to `/login` while `/api` 401s, admin/ordinary capabilities are 345 vs 159 methods (strict subset), new `0.4.0-alpha.1` admin methods (`execHostOption.watchHosts`, `workspace.updateEnvironment`) are denied with quiet `forbidden` envelopes while ordinary `session.list` executes natively, and removing/skipping `dsh-login` restores the untouched native token-authenticated GUI with no 404 and no exit.
- **0.3.32 — DSH 0.4.0-alpha.1 — workspace environments + worktree-UI split.** Wire surface **339 → 346** (**159 user / 186 admin / 1 host-internal**, +17 / −10). The dispatch guard now mirrors upstream's workspace-environment delivery (baseline `environments`, `environment`/`environmentRemoved` frames, per-owner filtering, synthesized resyncs); six Session-scoped `forgePanel.*` worktree calls move to ten `worktreeUi.*` calls; `workspace.updateEnvironment`, `agentPresets.label` and the host-addressed `execHostOption.*` family are admin-only; `session.resumeQueue` and `workspace.checkResources` are user-side. DSH adds DeepSeek cloud-account sign-in but still has **no local multi-user accounts or roles**. Verified live on a packed 0.3.32 tarball. [Adaptation notes](docs/adapt-dsh-0.4.0-alpha.1.md).
- **0.3.31 — DSH 0.3.0-rc.4 — localization + email usernames.** The login/setup page and 用户管理 panel support Simplified Chinese, English, and Russian, with q-weighted `Accept-Language` negotiation and an in-page selector remembered in `localStorage`. Usernames also accept valid email addresses. No DSH revision change: the wire surface stays at **339** methods (**158 user / 180 admin / 1 host-internal**), all enforcement seams are unchanged.
- **0.3.30 — DSH 0.3.0-rc.4 — stabilization cut.** Version bump plus a backported bash runtime-description fix (`tool-bash` / `ui-tool`); no `@Remote` changes. Wire surface stays **339** (158 / 180 / 1), the eleven admission seam packages change only their version fields, and a packed 0.3.0-rc.4 tarball passes live verification. [Adaptation notes](docs/adapt-dsh-0.3.0-rc.4.md).

Older releases: [GitHub Releases](https://github.com/islibaodong/dsh-login/releases).

### Upstream multi-user watch

Upstream DSH still ships **no native local user accounts** — no user store, no login for local operators, no role model, no identity UI for local users. What DSH added across 0.2.1 → 0.3.0 is an authorize-only RBAC engine for non-owner Peers (`packages/api/remote-access`) plus multi-principal connection machinery; it never gates owner principals, and every dsh-login user arrives as one. **0.4.0-alpha.1 adds DeepSeek cloud-account sign-in packages** (`packages/account`: `@deepseek-ai/dsh-deepseek-account` manages one DeepSeek account credential, `deepseek-auth` selects between the API key and that sign-in per request, `deepseek-chat-import` imports chat exports) **but changes nothing in the local account model**: a case-insensitive re-grep at the tag still yields **one** hit for `multi.?user|multiuser` (the NSIS `initMultiUser` installer macro, `apps/desktop/scripts/windows-directory-installer.mjs:109`) and **one** for `role.?based|\brbac\b` (`packages/api/remote-access/README.md:2`). `PrincipalMap` still declares only `owner` (`packages/typert/protocol/src/types.ts:455-461`), every shipped auth provider mints owner Peers (the host browser cookie, desktop, remote pairing — the browser one is a single Peer shared by every Cookie), a package registers a policy per non-owner kind via `remoteAccess.registerPolicy(kind, policy)`, and the gateway consults it only when `principal.kind !== 'owner'` — exact Fetch routes on `/api` stay owner-only. The production non-owner kinds remain LiveShare's `share-viewer` and the `device-hub` **device** model, not people. dsh-login therefore remains the account/authn layer and keeps every account an owner Peer — adopting a non-owner kind for local users would need a principal kind of its own. **Re-verified 2026-12-26 on `0.4.0-alpha.1`:** wire surface unchanged at **346** methods (**159 / 186 / 1**), zero multi-user account/role endpoints on the wire, `PrincipalMap` base still `owner` only (non-owner kinds remain LiveShare `share-viewer` and `device-hub` devices), `remoteAccess.registerPolicy` still excludes `'owner'`, and live capability advertisement measured **345** methods for admin vs **159** for ordinary users.
- **Ordinary users are conversation-only.** In option A the native `connection`/`api-gateway` owns `/api` and is agent-keyed. Three seams enforce the boundary — the first two ship in-plugin and are on by default:
  1. **Method allow-list + response narrowing on the bridge wall (`apiBridgeAuth`):** a non-admin POST whose wire endpoint is not on the `USER_ALLOWED` allow-list is denied — with `quietDenials` (default) as a wire-correct forbidden envelope, otherwise a plain 403. `session.list`/`session.search`/`workspace.list` responses are narrowed to the user's own sessions/workspaces. **Raw (non-RPC) routes are classified separately ([issue #13](https://github.com/islibaodong/dsh-login/issues/13)):** the browser uploads files by streaming bytes to `POST /api/session/uploadFileBinary?sessionId=…` (every payload that is not a `Uint8Array` — i.e. the normal file picker — never the `fileUploads.upload` RPC), and that path is a constant, not a wire method, so `USER_ALLOWED` cannot describe it. The wall admits it only when the `sessionId` query names a session the caller owns (admin unaffected) and otherwise answers an identifiable JSON `{ ok: false, error: { code: 'forbidden' | 'invalid-arguments' } }` without letting the bytes reach the service — the upstream handler accepts any session id, so this ownership check is the only one on that route (`src/lib/raw-routes.ts` keeps the table and the wire surface disjoint).
  2. **Dispatch-seam guard (shipped in 0.3.12, automatic — fixes [issue #11](https://github.com/islibaodong/dsh-login/issues/11)):** connection admission requires a live dsh-login session on the browser path — including the `/api/remote.mux` WebSocket upgrade — and tags each browser peer with its dsh-login identity. The gateway's dispatch seams (`dispatchRpc`/`openWireStream`) then gate every browser call per user: non-user methods are denied, every id argument (`sessionId`/`workspaceId`/`agentId`/…) is ownership-checked against the sidecar, and `workspace.follow` streams are filtered per frame with upstream's own per-principal semantics (narrowed baselines, delivered-set accounting, replace-resync on visibility loss, fail-closed on unknown frames). Untagged peers (launch-token CLI/SDK, host-internal calls) keep upstream semantics exactly.
  3. **REMOTE-layer guard (`wrapRemoteGateway`, exported, optional):** the deployment-side composition primitive over the public gateway API ([`docs/compose-guard.md`](docs/compose-guard.md)). Since 0.3.12 the in-plugin guard already covers browser traffic, so composing this is optional belt-and-suspenders.
  Everything else is off limits:
- physical allow-list: the user-facing wire surface (`USER_ALLOWED`, 159 of the 346 methods DSH 0.4.0-alpha.1 exposes) — `session.*` (prompt/selectModel/fork/attachment, the events/observe/state family, …), `workspace.*`, `goals.*`, `subagents.*`, `terminal.*`, `job.*`, the read-only `workspaceFiles.*`/`officeKit.*` document preview, the `llm.*` model-picker reads, `skills.list`, `commands.*`, `directoryPicker.*`, `schedule.*`, `speech.*`, `userQuestions.*` (including the rc.3 `holdTimeout`/`watchTimeout` additions), `messageFeedback.*`, `sessionFeedback.record`, `fileUploads.upload`, `fileReferences.list`, `permissionPresets.catalog`/`set`, `sessionStatus.mark`/`follow`, `productAnalytics.*`, `cotTranslation.*`, `sessionReferenceResolver.candidates`, the `remoteAccess.follow` grant stream, the per-session forge additions (`forgePanel.*` session-scoped reads/writes, `toolResults.watch`, `actionCards.act`, `pluginRecommendations.describe`), the 0.3.23 additions that only touch the caller's Session or an owned Workspace (`sidechat.fork`, `models.catalog`, `workspace.archiveAllSessions`; the four legacy `environmentOption.*` aliases it also listed were retired in rc.2), and the 0.3.25 additions of the same kind (`rewind.rewind`, `sidechat.archiveUnused`, `terminal.handBack`, self-service `deviceHub.presence`/`reportBrowserDetails`/`reportRecognition`), and the 0.4.0-alpha.1 additions (ten Session-scoped `worktreeUi.*` calls replacing six removed `forgePanel.*` worktree calls, `workspace.checkResources`, `session.resumeQueue`; `session.page` and the session-addressed `execHostOption.clearSelection`/`setSelection`/`state` are gone and the host-addressed `execHostOption.*` family moves admin-only); any other wire method is refused. The list is exhaustive against the wire surface: `tests/wire-surface.spec.ts` fails if upstream renames or adds a method without a bucket (see [`docs/adapt-dsh-0.2.1-rc.2-issue-4.md`](docs/adapt-dsh-0.2.1-rc.2-issue-4.md))
   - admin-only domains (`ADMIN_ONLY_METHODS`, 186): `credentials.*`, `settings.*`, `agentPresets.*`, the native plugin manager (`pluginManager.*`, `pluginMarket.*`, `pluginRegistryProbe.*`, `pluginInventory.*`), `dynamicCordisRunner.*`, `claudeCodeMods.*`, the whole `account.*` namespace (the single process-wide upstream DeepSeek Platform grant), CUA host surfaces (`cuaAccess.*`, including the rc.2 host-wide `animationsAvailable` flag), `schedule.deleteInactive`, the `liveshareShares.*` share-management surface, and the additions that act on host-wide credentials, host resources or the live plugin graph — the 22 URL-addressed `forgePanel.review*` methods (host forge credentials can merge any PR), `connectorAccounts.*`, `remoteConnection.*`, `pluginEvents.follow`, `desktopFiles.*` (host paths and app launching), `imConnector.*` (instance-wide bot registry/secrets), `sessionAutoResume.decide`/`watch` (every interrupted Session), `models.initializeDefaultModel` (the host-wide default), `cuaAccess.setSystemInputBlocked`/`systemInputConfiguration`, `agentPresets.composed`, `appCast.*`, the device directory (`deviceHub.list`/`requestLogout`), the `forgePanel`/`connectors` host controls, and the 0.4.0-alpha.1 host-authority additions: `workspace.updateEnvironment` (rewrites raw host directories, addressed by an opaque `environmentId` the ownership guard cannot check), `agentPresets.label`, and the host-addressed `execHostOption.connect`/`createWorkspace`/`listDirectories`/`watchHosts` (enumerating and connecting every configured execution host, creating placeholder Workspaces)
  - host-internal: `workspace.initializeDefault` (first-use plumbing; denied to users and never advertised)
  - an unknown method (not on this build's wire surface) is logged once per method to the host log with the target version, so an upstream rename leaves a diagnostic instead of a silent user-facing denial — refresh `src/lib/api-filter.ts` from the checkout with `node scripts/dump-wire-surface.mjs`
  - workspace-scoped mutations are ownership-guarded by `workspaceId`: a non-admin may only `rename`/`delete`/`insertBefore` a workspace that holds at least one of their own sessions, and `create` is confined to their own sandbox (`workspaceRoot/<username>`) — so they cannot touch other users' workspaces or register a workspace pointing at an arbitrary host directory
  - the physical `session.export` channel (target in the query string, outside the envelope) is ownership-guarded at the carrier
  - streaming: `workspace.follow` frames are filtered per user at the dispatch seam (above) — a user's workspace tree never contains another user's workspaces or sessionIds. Since 0.4.0-alpha.1 the per-workspace `environments` array and the `environment` / `environmentRemoved` frames are filtered through the same ownership mirror (environment frames for a non-visible holder are dropped or answered with a synthesized `replace` resync; a newly delivered workspace's environment is replayed before its `upsert`)
- **Whole-UI role gate (`uiRoleGate`, on by default):** for an ordinary session the gateway filters the client boot graph (`window.__DSH_BOOT__`) before serving the index — entries in the `ADMIN_ONLY_UI_PLUGINS` deny-list never mount. Presentation-only: the `/api` allow-list stays the security boundary; admins get the unfiltered graph; unexpected shapes fail open. Granularity is per package — hiding one slot *inside* an allowed bundle is out of scope, and a plugin that self-registers exact routes (e.g. `/api/pet/pets`) is outside the bridge wall's reach. The split is binary today (admin / ordinary); extending it to arbitrary roles is evaluated in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) — feasible without upstream changes, one shared role policy must feed all three seams. At 0.3.0-alpha.1 the seams are unchanged in shape: `webserver/index-inject` now receives the admitted peer plus a mutable fresh table (first render only), and `clientModules.graphFor(principal)` remains the only filter that also survives the HMR re-send — entries and batches must be trimmed together. The new `webserver/authorize` bail sees the request but not a resolved principal, so it cannot gate roles. (Caveat learned in 0.3.20: since alpha.1 core claims an exact `/` route before any fallback handler, so the *entry* has to be taken back on the `webserver/request` waterfall — see § Architecture note.)
- **Default user workspace (`defaultWorkspace`, on by default):** non-admin users get a per-user isolated default workspace on first `/api` access — `mkdir` their sandbox (`workspaceRoot/<username>`, default `<DSH_HOME>/workspaces/<username>`) → register it in the durable workspace registry → attach one session (`sessions.create({ workspaceId })`, the grouping shape) and record its ownership, so the workspace is immediately visible in the user's `session.list`/`workspace.follow` and ready to use. This means a non-admin never starts out workspace-less on a public/FRP deployment; since 0.3.6 the native picker (`directoryPicker.*`) also works for them, with `workspace.create` still confined to their sandbox. Admins can toggle it live from the 设置 → 用户管理 panel's 默认用户工作空间 switch (persisted to `<dataDir>/settings.json`, effective immediately, no restart); turning it off does not remove existing workspaces. Provisioning is idempotent (once per user per process) and best-effort (failures never fail the triggering request).
- **Remote access compat (`remoteWebUiCompat`, on by default):** accommodates `@linxin666/dsh-remote-web-ui` unchanged. That popular plugin's `/remote` device-pairing gate 401s non-loopback (public FRP) desktop traffic — the model dialog, history, composer — independently of dsh-login's /api auth. When this flag is on, dsh-login writes remote-web-ui's `enabled:true` (which is what actually mounts its host routes; without it the server answers nothing and the client fail-closes onto a dead `/remote` 405 wall) and `requirePairingForLan:false` (a **live, settings-backed** flag re-read per request), so non-loopback traffic rides dsh-login's `/api` channel gated by the `dsh_session` cookie instead. It also writes `publicBaseUrl` from the `remoteWebUiPublicBaseUrl` config when that is set — required for a public FRP/tunnel host so remote-web-ui's Host-header-based `/api/pair/*` fence trusts the ordinary-user origin (otherwise the browser there gets 403 on `/api/pair/status` and the client still fail-closes onto `/remote`). No-op when remote-web-ui is not installed; admins toggle it live from the 设置 → 用户管理 panel's 远程访问兼容 switch (persisted, effective immediately). Note: with `remoteWebUiCompat` defaulting to on, the pairing barrier is off for every dsh-login + remote-web-ui deployment — intended, since dsh-login's own /api auth still sits in front.
- **Capability discovery + quiet denials (`quietDenials`, on by default):** stops the browser-splashing "forbidden" walls that installed UI plugins (task-board, plugin-manager, agentPreset, doctor, …) trigger on an ordinary-user session when they probe `/api/*` they cannot use. Three layers: (1) `GET /api/auth/capabilities` returns the authenticated identity's method/domain/UI-plugin surface (ordinary = the `USER_ALLOWED` allow-list + core plugins; admin = everything), and dsh-login injects a static non-admin baseline into `window.__DSH_SESSION__` at index-render time so clients that read it render no unauthorized feature instead of probing; (2) on the `/api` bridge wall, a denied non-admin POST is answered with a **wire-correct `server-response` envelope carrying `{ ok: false, error: { code: 'forbidden' } }` in `result` (HTTP 200)** — the wall consumes the request body to echo the caller's `rpcId`, so the browser surfaces an ordinary denied-RPC error instead of a transport-failure splash; (3) with `quietDenials` off, denied POSTs fall back to a plain **403**. Authorization is never loosened — only the shape of the denial is quieter. Admins can flip `quietDenials` off to restore plain 403 everywhere.
- **`/api` bridge auth wall (`apiBridgeAuth`, on by default; DSH ≥ 0.1.6-alpha.2):** on the upstream `connection/request` hook dsh-login answers **401 for any bridged `/api` request without a live `dsh_session`** — so logout/expiry/revocation actually cut `/api` access even though the browser keeps the connection row's process-wide browser-auth cookie. Beyond authentication, the wall is the per-user enforcement seam: the method allow-list gate (above), the response narrowing for `session.list`/`session.search`/`workspace.list`, and the raw-route ownership gate for the browser's binary upload path (`src/lib/raw-routes.ts`, issue #13) ride the same hook, and admitted `session.create`/`session.fork`/`workspace.create` responses are observed to keep the ownership sidecar warm (admin-created resources are recorded too, record-only, so the composed REMOTE-layer guard can attribute admin sessions). Plugin-exact routes (`/api/auth/*`, remote-web-ui's `/api/pair/*` pairing) never touch the bridge and keep working pre-login; since 0.3.12 the stream-mux WebSocket upgrade (`/api/remote.mux`) also passes the dispatch-seam guard's admission check, which requires a live `dsh_session` too. Turn it off only if you serve the bridge to clients that cannot carry the `dsh_session` cookie — e.g. remote-web-ui's `/remote` paired-device channel re-issues requests server-side without it (pairing is by design a full-control credential outside dsh-login's user model). On DSH < 0.1.6-alpha.2 the hook does not exist and this is a harmless no-op.
- **Admin sees and does everything:** unfiltered API access, all sessions/workspaces visible, and the 设置 → 用户管理 settings section.
- **Logout:** the settings panel's 用户管理/账户 section carries a logout entry for every user (POST `/api/auth/logout` → `/login`); `GET /logout` works as a plain link.
- **Admin user management (设置 → 用户管理):** ships inside the GUI settings panel via the browser bundle — no separate page. Inside it, the **Allowed Hosts / Trusted Hosts** card lists the `/api` whitelist (learned + manually added) with add/remove — removing takes effect immediately. A **默认用户工作空间** switch toggles the per-user default-workspace provisioning live (persisted, no restart), a **远程访问兼容** switch toggles the remote-web-ui `requirePairingForLan` bypass, and a **侧边栏显示** switch toggles whether the 用户管理 entry appears in the app's main left sidebar (persisted, effective immediately — no reload needed). The user list reports each account's last-login time (stamped on every successful login; `never` before its first login after the feature shipped), online session count, and disabled flag; per-row actions reset passwords, disable/enable, and remove users (single non-wrapping line, right-aligned). Ordinary users get an 账户 section (identity + logout). The panel styles itself entirely through the framework's `--dsw-alias-*` theme tokens, so it follows the app skin (light/dark) automatically.
- **Sidebar visibility toggle (侧边栏显示, on by default):** a global admin switch that shows/hides a 用户管理 entry in the app's main left sidebar — clicking it opens user management as a full panel (icon entry in `sidebar.panellist` + a `main`-slot seat, registered only for admins). The entry (de)registers live as the switch flips, no reload needed. The settings-panel section (设置 → 用户管理) is always present — unaffected by the flag — so the toggle is always reachable even when the sidebar entry is hidden. Ordinary users are unaffected.

## Data locations

| Data | Location |
|------|----------|
| User accounts (scrypt hashes) | DSH credentials system, ref `${password}_USERS` (default `DSH_LOGIN_PASSWORD_USERS`) |
| Session→user ownership sidecar | `<DSH_HOME>/.dsh-login/ownership.json` (configurable via `dataDir`; `DSH_HOME` env or `~/.dsh`) |
| Auto-learned / admin Host whitelist | `<DSH_HOME>/.dsh-login/trusted-hosts.json` (configurable via `dataDir`) |
| Default-user-workspace toggle | `<DSH_HOME>/.dsh-login/settings.json` (configurable via `dataDir`) |
| Remote-web-ui compat toggle | `<DSH_HOME>/.dsh-login/settings-remote-web-ui.json` (configurable via `dataDir`) |
| Sidebar visibility toggle (侧边栏显示) — main-sidebar entry | `<DSH_HOME>/.dsh-login/settings-sidebar.json` (configurable via `dataDir`) |
| Login sessions | `<DSH_HOME>/.dsh-login/sessions.json` (0o600; persisted across restarts, TTL drops stale) |

## `/api` integration (option A, DSH ≥ 0.1.5-alpha.1)

For DSH ≥ 0.1.5-alpha.1 dsh-login **no longer takes over the `/api` carrier**: `cordis.patch.yml`
leaves the shipped `connection` and `web-runtime` rows enabled, so `dsh-client-connection` +
`api-remotes` / `api-gateway` own the `/api` transport and live Remote streams, and
`web-runtime` + `frontend-static` own `webApp`/`webRuntime` and the fallback seat. dsh-login
composes its per-user layer on top of that native stack (see
[`docs/adapt-dsh-0.1.5.md`](docs/adapt-dsh-0.1.5.md) and the verification checklist
[`docs/verify-option-A.md`](docs/verify-option-A.md)): page-navigation login wall on
`webserver/request` plus an authentication provider that hands each live `dsh_session` cookie
its own tagged owner `Peer` so the browser receives its upstream `/api` identity. On DSH
≥ 0.2.3-alpha.1 the native `connection.authentication` registry is the only way in (the
`browserAuth` / `authorizeIndex` surface is gone), and the page gate serves the index via native
`webServer.readResource` with the admitted peer. The old
`src/connection.ts` carrier takeover and its `dist/client.js` re-stamp were
removed with the `dsh-host-apiproxy`-based per-user `ApiProxy`. Since 0.3.12 the per-user
conversation/workspace isolation is enforced automatically by the in-plugin **dispatch-seam
guard** (admission tagging + per-user dispatch gating + `workspace.follow` frame filtering) —
no deployment-side composition is required. The REMOTE-layer guard (`wrapRemoteGateway` +
`createRemoteIsolation`, with the `composeDshLoginGuard` glue that publishes the ownership
sidecar as `dshLoginOwnership`) remains exported as an optional deployment-side composition;
see [`docs/compose-guard.md`](docs/compose-guard.md).

**Host trust is evaluated live per request.** The `/api` fence uses a deduped effective set —
LAN literals from the web runtime + `trustedHosts` + the persisted whitelist (`src/state/hosts.ts`).
A successful login/setup auto-learns the request Host (gated by `autoTrustHosts`, default
true), so a public host reached through frp/隧道/tunnels is trusted after one login; learned
hosts bind immediately and removals apply without a restart.

## Security notes

### Protected by the gateway

| Asset | Protection |
|-------|-----------|
| Page navigation (`/`) | 302 redirect to `/login` if unauthenticated |
| Static assets (`/assets/*.js`, `.css`, etc.) | Same gateway check |
| SPA routes (`/conversations`, `/settings`, etc.) | Same gateway check |

**The process launch token never reaches remote clients (issue #10).** The
core mints one random launch token per process; `dsh web` prints the
`/?token=…` URL in the **local console only**, and that token is what mints
the browser cookie and what `GET /connect` exchanges for an owner-principal
API credential. Earlier releases bootstrapped a fresh device by bouncing the
browser to `/?token=<launchToken>`, which exposed the token to the remote
client (Location header → browser history, proxy access logs) — dsh-login
0.3.9 instead runs the same exchange server-side and serves the index
directly with the minted cookie, so the token never appears on the wire. A
remote user can therefore never reach owner credentials through dsh-login;
the token remains a local-console-only secret, exactly as upstream delivers
it.

### Protected by the bridge wall

| Asset | Protection |
|-------|-----------|
| API requests (`/api/*`) | `isTrustedApiRequest` host trust **and** a valid `dsh_session` cookie (401 without one); non-allowed POST methods denied for ordinary users (wire-correct forbidden envelope with `quietDenials`, else 403); `session.list`/`session.search`/`workspace.list` responses narrowed to owned sessions |
| WebSocket (`/api/remote.mux`) | Host-trust + browser-auth checks on upgrade (upstream fence); since 0.3.12 the dispatch-seam guard also requires a live `dsh_session` on the upgrade and filters `workspace.follow` frames per user |

### Recommendations for public exposure

1. With `autoTrustHosts` on (default), any successful login learns its Host into the whitelist (`/api/auth/admin/hosts`, manageable in 设置 → 用户管理), so an frp/tunnel host is trusted after one login — no `trustedHosts` editing needed. Keep it on unless you want only loopback + an explicit `trustedHosts` set to be accepted.
2. Use a reverse proxy (nginx/caddy) with TLS termination in front of DSH.
3. The gateway cookie is `SameSite=Lax` ([issue #14](https://github.com/islibaodong/dsh-login/issues/14)): a popup opened from another site keeps its session, while cross-site POSTs and embedded subrequests still omit the cookie. The only state-changing GET (`GET /logout`) answers `403` to `Sec-Fetch-Site: cross-site`, so logout-CSRF protection is unchanged.

**Troubleshooting: a non-admin user "cannot add a workspace" over a public tunnel?**

This is almost never the host whitelist (`autoTrustHosts` already learns the public host and login succeeds). Since 0.3.6 the native directory picker (`directoryPicker.*`) is admitted to ordinary users and `workspace.create` is confined to the caller's sandbox (`workspaceRoot/<username>`), so the native add-workspace flow works; `defaultWorkspace` (on by default) also pre-provisions an isolated sandbox on first `/api` access. If `/api` still answers `not permitted for this user` on a current build, the method is off this build's wire surface: check the host log for the one-per-method `dsh-login: /api/<method> was denied …` line (it names the DSH version the allow-list targets) and re-sync with `node scripts/dump-wire-surface.mjs`.

## Architecture note: `webserver/request` page gate vs the native fallback

**Since 0.3.33 the fallback seat always belongs to native `frontend-static`, and `web-runtime` is never disabled.** Releases ≤ 0.3.32 disabled `web-runtime` in `cordis.patch.yml` and called `registerFallback()` to own the fallback seat — which meant that whenever the plugin threw during startup, was skipped as incompatible, or its patch layer was overridden, `/` lost its owner (404 black hole or unprotected native page). Now `createPageGateListener` in `src/seam/root-route.ts` runs on the `webserver/request` waterfall (before named-route and fallback dispatch):

- Anonymous `GET`/`HEAD` page navigations (without `?token=…`) → `302 /login`. `/api`, `/assets/`, `/plugins/`, file-extension paths, `/login`, `/logout`, `/connect` and non-GET/HEAD methods pass straight through `next()` to native routes.
- Authenticated `/` or `/index.html` → served via native `webServer.readResource` with the session Peer from `identity.peerForSession` (preserving `frontend-static`'s `<base href="./">`, `webserver/index-inject` injections, and headers), with `applyUiGate` applied for ordinary users. Minimal compositions without `readResource` fall back to the local `gateway.ts` static server when `distIndex` is set; any internal error degrades to `next()` rather than throwing.

`takeOverWebRuntime` remains in the schema for compatibility but defaults to `false` (minimal compositions without a `web-runtime` row may opt in; providing services never overwrites existing `webApp`/`webRuntime`). Unloading or skipping dsh-login leaves native `web-runtime` and `frontend-static` fully operational.

*(Historical: prior to 0.3.33, a `prefix: '/'` route was never used because DSH's prefix matcher checks `pathname.startsWith(prefix + '/')` which degenerates to `//`, and since DSH 0.2.3-alpha.1 core's exact `/` route outranks any fallback handler.)*

## Running tests

```bash
# Use Node >=24.22.3 with DSH 0.4.0-alpha.1 (the release keeps its engines floor).
# Install the released DSH dependencies pinned in the lockfile; no checkout required.
npm ci
npm test
npm run verify:imports
npm run build
```

The `.spec.ts` files are the canonical vitest definitions, including the pure/multi-user-adjacent suites (`users`, `ownership`, `hosts`, `admin-api`, `session`, `gateway`, `capabilities`, `remote-web-ui-compat`, `client-bundle`, `settings-panel`, `plugin-entry`, `bridge-list-filter`, …). The `connection` / `api-filter` / `multiuser-e2e` specs were **removed** in the option-A adaptation (they tested the deleted `dsh-host-apiproxy` `/api` takeover); the dispatch-seam guard (admission tagging, per-user dispatch gating, `workspace.follow` frame filtering) is covered by `tests/dispatch-guard.spec.ts`, the REMOTE-layer isolation guard by `tests/remote-guard.spec.ts` (ownership scoping, admin passthrough, array/nested id-arg ownership), and the bridge wall (401 + method gate + quiet denials + record/filter tee + provisioning trigger) by `tests/api-bridge-auth.spec.ts`. CI runs the full suite on Node 24.22.3 and the latest Node 24.x, plus the legacy unit smoke tests, source-import checks, builds, the `npm run assert:release` package-hygiene gate, and a committed-bundle freshness check (`prepack` also runs `assert:release`). `scripts/assert-release.mjs` asserts that `dependencies` and `peerDependencies` are empty, `engines.dsh` is bounded and excludes incompatible host versions, and `dist/index.js` has no external `@deepseek-ai/*` imports. `node --import tsx/esm tests/runner.mjs` remains a lightweight unit smoke test. `node tests/integration-runner.mjs` runs the canonical gateway, multi-user login/setup/logout, and full-plugin HTTP integration specs.

## Project structure

```
src/
├── index.ts          # Cordis plugin entry: composes every seam below (name='dsh-login')
├── config.ts         # schemastery config schema (password, distIndex, dataDir, sessionTtl, ...)
├── lib/              # layer 0 — pure helpers, no plugin state
│   ├── auth.ts       # cookie management + constant-time compare helpers
│   ├── http-json.ts  # readBody/sendJson helpers + resolveDshHome
│   ├── serve-static.ts  # node:http static fallback (dist-root confinement, ENOENT→404)
│   ├── api-filter.ts # wire allow-list: USER_ALLOWED / ADMIN_ONLY_METHODS / HOST_INTERNAL (346 methods)
│   ├── raw-routes.ts # raw (non-RPC) route table + match for issue #13 uploads (ownership: sessionId-query)
│   └── boolean-setting.ts  # live + persisted {enabled} runtime flag shared by admin switches
├── state/            # layer 1 — stores and persisted state
│   ├── session.ts    # SessionStore: sessions (user + admin flag) with TTL expiry
│   ├── users.ts      # UserStore: user records, scrypt hashing, credentials persistence (serialized writes, fail-closed 503)
│   ├── ownership.ts  # OwnershipIndex: sessionId → username sidecar (debounced JSON file)
│   ├── hosts.ts      # TrustedHosts: trusted-host whitelist (live set + debounced JSON)
│   ├── workspace-setting.ts  # 默认用户工作空间 runtime toggle (extends BooleanSetting)
│   └── provision.ts  # DefaultWorkspaceProvisioner: per-user sandbox + registry workspace + seeded session
├── policy/           # layer 2 — pure decision functions over lib + state
│   ├── capabilities.ts  # capability discovery (deriveCapabilities) + read-probe classifier
│   ├── remote-guard.ts  # REMOTE-layer isolation guard (wrapRemoteGateway + createRemoteIsolation)
│   ├── ui-gate.ts    # per-role whole-UI gate: filters the served __DSH_BOOT__ graph
│   └── bridge-list-filter.ts  # owned-session closure + session/workspace.list narrowing
├── seam/             # layer 3 — the DSH enforcement seams
│   ├── gateway.ts    # local gateway (fallback for minimal hosts without readResource)
│   ├── root-route.ts # webserver/request page gate (302 login wall / native readResource delegation)
│   ├── api-bridge-auth.ts  # shared /api bridge wall: 401 + raw gate + method gate + response tee
│   ├── dispatch-guard.ts   # admission tagging + per-user dispatch gating + workspace.follow filtering
│   ├── web-auth.ts   # connection.authentication provider: dsh_session cookie -> tagged owner Peer
│   ├── host-session-access.ts  # lazy host-side session surface for provisioning / list probes
│   ├── web-runtime.ts  # ensureWebApp (only when missing) + legacy webRuntime helpers (off by default)
│   ├── remote-web-ui-compat.ts  # remote-web-ui settings compat (pairing bypass, public host)
│   └── glue.ts       # deployment-side composition glue (dshLoginOwnership service)
├── http/             # layer 4 — the plugin's own HTTP routes
│   ├── login-api.ts  # POST /api/auth/login + logout + setup
│   ├── admin-api.ts  # /api/auth/me + /api/auth/capabilities + /api/auth/admin/*
│   ├── login-i18n.ts # login/setup page zh/en/ru texts, Accept-Language negotiation, in-page selector
│   └── login-page.ts # login and setup page HTML
└── client/
    └── settings-panel.client.js  # browser half (plain JS): 用户管理/账户 section, theme-token styled
tests/ (29 files / 380 tests green)
└── *.spec.ts         # vitest test definitions
```

The layer directories encode the dependency direction — **`lib ← state ← policy ← seam ← http ← index`**; nothing imports upward (enforced by review, not by lint). `index.ts` is the only composition root.

## License

MIT
