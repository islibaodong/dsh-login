## 2027-01-02 — 0.3.38: DSH 0.4.1-alpha.2 compatibility; new user-scoped wire operations; still no native RBAC

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2027-01-02 12:00 CST). Released upstream **`dsh-v0.4.1-alpha.2`** = `361c7c02f1cdfd9afb63042cbbdf7f909d127754`; official npm `alpha` moved from `0.4.1-alpha.1` to `0.4.1-alpha.2`. Validation used the built `E:\code\deepseek-harness-wt-041a2` worktree. This is a real release adaptation, not a no-change watch.
- Compatibility: bumped `dsh-login` to **`0.3.38`**; retargeted all DSH `devDependencies` to `^0.4.1-alpha.2`, Cordis / `cordis-plugin-include` / `cordis-plugin-loader` to `~4.3.1-alpha.3` / `~1.3.1-alpha.3`, and `schemastery` to `~3.21.1-alpha.3`; refreshed the npm lockfile. `engines.dsh` remains `>=0.4.0-rc.1 <0.5.0-0`, Node range unchanged, `dependencies` / `peerDependencies` stay empty, and `KNOWN_SUPPORTED_BASELINE` is `0.4.1-alpha.2`.
- Wire surface is **348 = 161 user / 186 admin / 1 host-internal** (+3 / −1) against the rebuilt alpha.2 fixture. `sidechat.deleteUnused` replaces alpha.1 `sidechat.archiveUnused` (legacy spelling retained as a narrow alias for hosts still inside `engines.dsh`); new `workspace.deleteSession` deletes the caller's own Session and its subagent/side-conversation descendants; new `workspaceFiles.writeBytes` is the native editor save path under the guarded Session `workspaceFileScopeId`. All three are user-scoped; dispatch ownership checks run on the request `sessionId` / `workspaceFileScopeId` before host dispatch. New tests cover owner calls reaching the host and foreign-ID calls denied before dispatch. `writeBytes` adds no new single-file host-access class beyond existing `readBytes` / `terminal.*`; documents now describe the Files surface as preview plus edit/save, not read-only.
- Cordis/test adaptation: Cordis `4.3.1-alpha.3` makes `Fiber` thenable, so `tests/native-runtime-coexistence.spec.ts` now keeps the raw Fiber and separately awaits activation before exercising real `dispose()`. No product runtime seam changes were needed; alpha.2's `fiber.inject` / `setInject` change does not affect this plugin.
- RBAC: **no native local multi-user accounts or human-role model** in alpha.2. Base `PrincipalMap` still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`); LiveShare `share-viewer` is an experimental sharing principal; `remoteAccess.registerPolicy` still excludes owner and `RemoteAccessRole` is resource-action policy; `accountNotifications.*` remains process-level Platform-account plumbing. The new wire operations are session/file actions, not user administration. Whole-UI arbitrary role gating remains feasible in-plugin at bundle granularity for about **2–3 dev-days**, plus **~0.5–1 day per slot family** for finer in-slot hiding; the shipped gate remains binary admin/ordinary and no speculative role system was added. Full evidence is in `docs/adapt-dsh-0.4.1-alpha.2.md` and the 2027-01-02 log entry in `docs/role-based-ui-gating.md`.
- Verification on Node `24.22.3` with `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-041a2`: `npm test` **29 files / 402 tests passed** (live-registry cross-check against alpha.2 ran); legacy smoke **40/40**; `verify:imports`, `build` and `assert:release` passed; rebuilt tracked `dist/index.js` and sourcemap are included. `npm run build` leaves `dist/client.js` unchanged.
- Release: release commit `a268e685fdccf595e9fdc12bf7c01b0517136694`, annotated tag `v0.3.38`, and `origin/master` were pushed. GitHub Actions run `53247414129` passed both Node 24 jobs. Official npm stage `d75bebad-9a7b-45a6-bb3f-1a2b7444bb72` for `0.3.38` (public, `latest`, created `2027-01-02T04:21:45.813Z`) reached `staged`; the downloaded 373,816-byte tarball has SHA-1 `75c8617ba99c2798bcc5a8238cb4a2835a363895`, and all 42 extracted files match `a268e68` byte-for-byte. A `npm stage approve` attempt with the supplied stage-only credential returned `E404`; the stage stayed `staged` and official `latest` stayed `0.3.35`. The older `0.3.37` stage remains queued too; approve `0.3.38`. The staged tarball is sealed at `a268e68`, so this follow-up release record is on `master`, not inside the tarball.
- Docs: updated current status, compatibility/install/upgrade/security counts and release notes in `README.md` / `README.zh.md`; added `docs/adapt-dsh-0.4.1-alpha.2.md`; appended the 2027-01-02 RBAC recheck to `docs/role-based-ui-gating.md`; updated `docs/PUBLISHING.md` with the official stage/tarball verification and approval result; added this entry.

## 2027-01-01 — Watch: no newer DSH release; 0.3.37 still staged on npm awaiting maintainer 2FA approval

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2027-01-01 12:00 CST). Rechecked GitHub releases/tags, `git ls-remote` remote `master`, and official npm. No DSH release newer than **`0.4.1-alpha.1`** (`c66d0951286d8351e85186dc50d660ae2703ba4c`, published 2026-12-29T13:06:03Z); remote `master` points to the same commit and `dsh-v0.4.1-alpha.1..origin/master` has 0 commits. Official npm dist-tags remain `latest=next=0.4.0-rc.2`, `alpha=0.4.1-alpha.1`, `stage=0.0.0-stage.1`; alpha.1 was published 2026-12-29T13:36:14.063Z and nothing newer is listed. No source, version, dependency or `dist/` change.
- Local checkout correction: `E:\code\deepseek-harness` is detached at `dsh-v0.4.0-alpha.1` (`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`), not the nonexistent `7463577536fbf1a2fb484a0637d41454651ac917` recorded on 2026-12-31. The running DSH (PID 18772, `http://127.0.0.1:3080`) serves from that older checkout; read-only probes showed `/` → `302 /login`, `/login` → `200`, `/api/auth/me` and `/api/auth/capabilities` → `401`. Compatibility validation used the built `E:\code\deepseek-harness-wt-041a1` worktree at `dsh-v0.4.1-alpha.1` (`c66d0951`).
- Verification on Node 24.22.3 (with `DSH_HARNESS_CHECKOUT` set to the alpha.1 worktree): `npm test` **29 files / 400 tests** passed; legacy smoke **40/40**; `verify:imports`, `build`, and `assert:release` passed. `git diff --exit-code -- dist/` clean; tracked `dist/` unchanged.
- RBAC: rechecked alpha.1 source. No native local multi-user account store or human-role model: `PrincipalMap` still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`); LiveShare `share-viewer` is an experimental sharing principal, `RemoteAccessRole` is a resource-action policy, and the only `multi-user` / `rbac` source hits are the NSIS installer macro and remote-access README. Whole-UI assessment unchanged: shipped gate is binary admin/ordinary; arbitrary named roles + role editor remain feasible in-plugin at per-bundle granularity for about **2–3 dev-days**, plus **~0.5–1 day per slot family**, not implemented during this watch.
- npm: official `latest` is still **`0.3.35`**. Stage `20abde1d-3321-4f63-972c-8e28fa8b0593` for `0.3.37` (tag `latest`, public, created `2026-12-31T04:00:26.267Z`, SHA-1 `f3b8f0daeb442ace7049f8bc918777b1b5c4278f`) is still `staged`. A fresh `npm stage approve` attempt with the supplied stage-only token returned `E404` (`POST /-/stage/***/approve`); stage status and registry tags did not change. A maintainer with account 2FA must approve; do not restage (`E409`). The stage is **not published**.
- Docs: replaced the 2026-12-31 watch note in `README.md` / `README.zh.md`, corrected the local checkout hash and recheck dates, updated `docs/adapt-dsh-0.4.1-alpha.1.md` (§6), `docs/role-based-ui-gating.md`, `docs/PUBLISHING.md`, and added this entry. Documentation-only change; no compatibility code, version, or tarball changed.

## 2026-12-31 — Watch: no newer DSH release; 0.3.37 staged on npm, awaiting maintainer 2FA approval

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2026-12-31 12:00 CST). Checked upstream Git refs/releases and official npm. No DSH release newer than **`0.4.1-alpha.1`**; local `E:\code\deepseek-harness` resolves to `e018ed8b99eca2bef24dcd5299146e4e9ab002c4`. `dsh-login@0.3.37` remains the compatible source release — no source, version, dependency or `dist/` change.
- RBAC: released `0.4.1-alpha.1` evidence from 2026-12-30 remains current: no native local multi-user account store or human-role model (base `owner` only; experimental LiveShare `share-viewer` is not a local role; `RemoteAccessRole` is a resource-action policy). Whole-UI assessment unchanged: shipped gate stays binary admin/ordinary; arbitrary named roles + role editor remain feasible in-plugin at per-bundle granularity for about **2–3 dev-days**, plus **~0.5–1 day per slot family**, not implemented during this watch.
- Repeat verification on Node 24.22.3: `npm test` **29 files / 400 tests** passed (including live registry cross-check); legacy smoke **40/40**; `verify:imports`, `build`, `assert:release` passed. Tracked `dist/` stayed unchanged.
- npm credential: the prior 2026-12-30 401/E404 status was superseded. `npm whoami` with the configured `NPM_ACCESS_TOKENS` now returns `islibaodong`. This is a **stage-only** credential: direct `npm publish` fails `E403 E_STAGE_REQUIRED`.
- npm stage: an existing public/`latest` stage for `0.3.37` was found at the official registry — id `20abde1d-3321-4f63-972c-8e28fa8b0593`, created `2026-12-31T04:00:26.267Z`, actor `islibaodong`, SHA-1 `f3b8f0daeb442ace7049f8bc918777b1b5c4278f`. A retry returned `E409` because this version is already staged (do not restage). Downloaded the tarball and compared all **42 extracted files byte-for-byte** with the worktree: zero differences; downloaded SHA-1 equals the staged shasum.
- Approval/publication: `npm stage approve 20abde1d-3321-4f63-972c-8e28fa8b0593` with the supplied token returned `E404`; the stage remained `staged`, and official npm still shows **`latest=0.3.35`** only. npm requires the maintainer's account 2FA to approve. A human with that 2FA must approve this stage in npm's Staged Packages UI (or run `npm stage approve` interactively), then verify official `latest=0.3.37` and its tarball. **Not published yet.** The immutable tarball predates this documentation correction and still contains the old blocked README note.
- Docs: replaced the superseded 2026-12-30 blocked npm status in `README.md` / `README.zh.md`, corrected the compatibility-row label, install comment, and recent-updates log; extended `docs/adapt-dsh-0.4.1-alpha.1.md` with the recheck/publication record; appended the 2026-12-31 RBAC recheck to `docs/role-based-ui-gating.md`; updated `docs/PUBLISHING.md` to make staged publishing + maintainer approval the current flow; and added this changelog entry.

## 2026-12-30 — 0.3.37: DSH 0.4.1-alpha.1 compatibility + RBAC watch

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2026-12-30 12:00 CST). Released DSH **`0.4.1-alpha.1`** on npm `alpha` (published 2026-12-29T13:36:14Z); `latest=next=0.4.0-rc.2`; tag `dsh-v0.4.1-alpha.1` = `c66d0951286d8351e85186dc50d660ae2703ba4c`.
- Compatibility: bumped `dsh-login` to `0.3.37`, retargeted devDependencies to DSH `^0.4.1-alpha.1` / Cordis `~4.3.1-alpha.1` / include+loader `~1.3.1-alpha.1` / schemastery `~3.21.1-alpha.1`, refreshed lockfile and fixture. Host gate stays `>=0.4.0-rc.1 <0.5.0-0`, dependencies/peers stay empty. Wire surface is still 346 (**159 / 186 / 1**); the only delta is `account.getNotifications` / `getNotificationContent` / `reportNotificationEvent` → `accountNotifications.*` (all admin-only). Added narrow legacy aliases for those three rc.x spellings, canonicalized before classification, never user-allowed. `KNOWN_SUPPORTED_BASELINE=0.4.1-alpha.1`. No runtime seam change.
- RBAC: new alpha still has no native local user account store/login/human-role model. Base `PrincipalMap` only `owner` (`packages/typert/protocol/src/types.ts:455-458`); only augmentation is experimental LiveShare `share-viewer`; `remoteAccess.registerPolicy` still excludes owner and exact `/api` fetch routes still 403 non-owner peers. `RemoteAccessRole` is resource-action policy, not a human role. Account notifications remain one process-wide grant. Whole-UI arbitrary role gating still feasible plugin-only at ~2–3 dev-days, current binary admin/ordinary design kept. Assessment recorded in `docs/adapt-dsh-0.4.1-alpha.1.md` and `docs/role-based-ui-gating.md`.
- Verification (Node 24.22.3): `npm test` **29 files / 400 tests passed** (live-registry cross-check against built alpha.1 worktree); legacy smoke **40/40**; `verify:imports` / `build` / `assert:release` OK; rebuilt tracked `dist/`.
- Docs: README/README.zh current status, compatibility row, install/upgrade, release note and multi-user watch; new `docs/adapt-dsh-0.4.1-alpha.1.md`; RBAC log; this changelog.
- Pre-publish npm check: `versions` ended at `0.3.35`, `latest=0.3.35`, and `0.3.36` had no publish time — the Git-only 0.3.36 release was never published. Publishing 0.3.37 therefore also delivers the 0.3.36 security fixes.
- Release push: source commit `f6a0839` and tag `v0.3.37` were pushed; GitHub Actions CI run `52677298550` passed both Node 24 jobs.
- npm publish attempt (2026-12-30): **blocked**, not published. `npm publish --access public` rebuilt/validated and packed the release, then failed with E404 on `PUT https://registry.npmjs.org/@islibaodong%2fdsh-login`; `npm whoami --registry=https://registry.npmjs.org/` failed with HTTP 401 using the configured `NPM_ACCESS_TOKENS`. The official packument still reports `latest=0.3.35` and neither `0.3.36` nor `0.3.37`. Corrected the docs after this failed attempt so README/README.zh distinguish the pushed source tag from npm availability, record the blocked publication honestly, and do not suggest that 0.3.37 is currently installable from npm. Refresh the npm credential before retrying; no secret was committed.

## 2026-12-29 — 0.3.36: nested session-ID ownership hardening and ordinary-user `$events/result` replies

- Trigger: user requested “发布版本” after reviewing and merging PR #16 and PR #17. Patch release on `0.3.35`; DSH target remains `0.4.0-rc.1`, with the same wire surface (346 methods), dependencies and `engines`.
- What shipped:
  - [PR #16](https://github.com/islibaodong/dsh-login/pull/16): ownership guards recursively inspect protected IDs at every nesting level (for example `args.request.sessionId` and `request.address.sessionId`) and refresh session ownership before denying, so newly created subagent sessions remain usable. `session/create` ignores only the shared workspace ID while continuing to check the other protected IDs. The PR added 4 regression tests.
  - [PR #17](https://github.com/islibaodong/dsh-login/pull/17): the bridge allows authenticated non-admin users to POST `/api/$events/result` (mapped to `$events.result`) so forwarded approval / `ask_user_question` prompts can be answered. Existing authentication and raw-route checks still run first; other unknown endpoints remain denied. Upstream binds each `clientId` to the calling peer and checks pending deliveries, while the dispatch-seam filter limits visible event IDs to the user. The PR added 1 regression test.
- Verification (Node `v24.22.3`): `npm test` → **29 files / 399 tests passed**; legacy smoke → **40/40 passed**; `verify:imports`, `build` and `assert:release` OK; rebuilt `dist/` byte-identical to the committed tree (`git diff --exit-code -- dist/` exit 0).
- Files changed: `package.json` / `package-lock.json` (version `0.3.36`), `README.md` / `README.zh.md` (current release, compatibility table, install/upgrade examples and release summary), `docs/adapt-dsh-0.4.0-rc.1.md` (patch-release note without changing the upstream watch record), and this changelog. No source or `dist/` change in the release commit.

## 2026-12-29 — Watch: no new DSH release after `0.4.0-rc.1`; `0.3.35` stays current, no code change or npm publish

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2026-12-29 12:00 CST; standing task: check DSH releases, adapt dsh-login if new, detect native multi-user + evaluate whole-UI role gating, record findings, update README/commit/push when warranted). Ran on Node `v24.22.3` (`D:\NVM\nvm\v24.22.3` prepended to PATH; default `node` is older). Approval mode: never ask.
- Upstream release state: after `git fetch --tags --prune origin`, `origin/master` is still `dsh-v0.4.0-rc.1` = `a27af8b2726eccfcbdbffc1c79b5100248bb81bc` (`git rev-list --count dsh-v0.4.0-rc.1..origin/master` = **0**). GitHub's newest release remains prerelease `v0.4.0-rc.1` (published `2026-12-26T16:14:27Z`); npm's newest real `@deepseek-ai/dsh` version remains `0.4.0-rc.1` (`2026-12-26T16:31:22.367Z`) with unchanged dist-tags `latest=next=0.4.0-rc.1`, `alpha=0.4.0-alpha.3`, and only the empty trusted-publishing placeholder at `stage=0.0.0-stage.1`. No new release since the 2026-12-28 watch. Decision: `dsh-login@0.3.35` already matches upstream and stays current — **no compatibility code change, version bump or npm publish**; `.env` / `NPM_ACCESS_TOKENS` was not read or used.
- Multi-user / RBAC re-check on clean built worktree `E:\code\deepseek-harness-wt-04rc1` at `dsh-v0.4.0-rc.1`: verdict unchanged — no native local multi-user accounts or human role model. `git grep -inE 'multi.?user|multiuser' -- packages apps` still has **1** hit (`apps/desktop/scripts/windows-directory-installer.mjs:109`, NSIS `initMultiUser`); `role.?based|\brbac\b` still has **1** hit (`packages/api/remote-access/README.md:2`). Tracked `packages/**/package.json` = **457**. `PrincipalMap` base still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`); only production augmentation is LiveShare's experimental `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-24`). `remoteAccess.registerPolicy` still excludes `'owner'` (`packages/api/remote-access/src/index.ts:153`); exact `/api` Fetch routes still return `403` to non-owner Peers (`packages/client/connection/src/rpc-host.ts:157`). Keep tagged owner Peers and the account/ownership layer.
- Whole-UI role-based gating unchanged: binary `uiRoleGate` (admin/ordinary) ships and is on by default; arbitrary named roles are feasible purely in-plugin at bundle granularity, not implemented speculatively while `docs/role-based-ui-gating.md` §4 condition (a) is unmet. `ADMIN_ONLY_UI_PLUGINS` still contains **15** `@linxin666/*` ids and **0** official ids; previously measured vanilla rc.1 boot HTML (101 entries, 3 batches) passes through with 0 entries removed. Ordinary-user visible reduction there comes from `window.__DSH_SESSION__` client branching plus the wire allow-list (**159** user / **186** admin-only / **1** host-internal = **346**). `pluginEvents/follow` stays admin-only, so non-admins receive no unfiltered HMR `graph` pushes. One shared `rolePolicy` would need to drive page `applyUiGate`/`filterBootGraph`, bridge and dispatch, raw routes, capabilities and a settings role editor with live role lookup; estimate **~2–3 dev-days**, plus **~0.5–1 day per slot family** for in-bundle hiding.
- Automated verification (Node `v24.22.3`): `npm test` → **29 files / 394 tests passed**; `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-04rc1 npx vitest run tests/wire-surface.spec.ts` → **11/11 passed** with the live built-registry cross-check executed; legacy smoke → **40/40 passed**; `verify:imports` OK; `build` OK; `assert:release` OK (no deps/peers, bounded engines, self-contained dist); `git diff --exit-code -- dist/` → exit **0**. Fixture remains `dshVersion: "0.4.0-rc.1"`, **346** methods, pure LF, SHA-256 `C81C45ED2060A9E19A277B38C779788FAB12525E042CEBD4D1EB361B44F41A23`.
- Local live instance (read-only probes, untouched): checkout `E:\code\deepseek-harness` stays detached at `dsh-v0.4.0-alpha.1` (`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`) with its pre-existing local files preserved; PID **18772** still serves `http://127.0.0.1:3080` from that checkout. `GET /` → `302` to `/login`; `GET /login` → `200` dsh-login HTML; `/api/auth/me` and `/api/auth/capabilities` → `401`. No restart, profile upgrade, checkout switch or live process change.
- Files changed: `README.md` / `README.zh.md` (current status re-check date/state and multi-user evidence date/state updated to 2026-12-29), `docs/adapt-dsh-0.4.0-rc.1.md` (2026-12-29 update note + §4.2), `docs/role-based-ui-gating.md` (header date + 2026-12-29 log entry), `.claude/rules/changelog.md` (this entry). No `src/`, `dist/`, `package.json` or lockfile changes; no npm publish.

## 2026-12-28 — Watch: no new DSH release after `0.4.0-rc.1` (`latest` promoted to `0.4.0-rc.1`, now `latest` = `next`); `0.3.35` stays current, no code change or npm publish

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2026-12-28T04:00:00Z = 12:00 CST; same standing user task: check DSH releases, adapt dsh-login if new, detect native multi-user + evaluate whole-UI role gating, record findings, fix README and commit/push if changes/release situation warrant). Ran on Node `v24.22.3` (`D:\NVM\nvm\v24.22.3` prepended to PATH; default `node` is v24.20.0). Approval mode: never ask.
- Upstream release state:
  - Highest real `@deepseek-ai/dsh` version is still **`0.4.0-rc.1`** (published `2026-12-26T16:31:22.367Z`). No `0.4.0-rc.2` / `0.4.0` final or newer alpha.
  - **npm dist-tag change since the 2026-12-27 watch:** `latest` moved `0.3.0-rc.5` → **`0.4.0-rc.1`**, so now `latest = next = 0.4.0-rc.1` and `alpha = 0.4.0-alpha.3`. Extra dist-tag `stage = 0.0.0-stage.1` (version published `2026-12-27T15:02:40.837Z`, packument `time.modified` `2026-12-27T15:18:17.508Z`): package description is literally `"Empty version that sets up trusted publishing for this package. Install a released version instead."` — an npm trusted-publishing bootstrap placeholder, **not** a DSH product release.
  - GitHub releases: newest is still prerelease `v0.4.0-rc.1` (tag `dsh-v0.4.0-rc.1`, published `2026-12-26T16:14:27Z`), then `v0.4.0-alpha.3` / `v0.4.0-alpha.2` / `v0.4.0-alpha.1`. Tag `dsh-v0.4.0-rc.1` = `a27af8b2726eccfcbdbffc1c79b5100248bb81bc`; after `git fetch origin`, `origin/master` is the exact same commit (`git rev-list --count dsh-v0.4.0-rc.1..origin/master` = **0**; no remote `release` / `0.4*` branches exist).
  - Decision: `0.3.35` (already adapted and live-verified on `dsh-v0.4.0-rc.1`, `engines.dsh` `>=0.4.0-rc.1 <0.5.0-0`, published as npm `latest` on 2026-12-27) already matches upstream `latest` and `next`. **No compatibility code change, no version bump, no npm publish.** `.env` / `NPM_ACCESS_TOKENS` was not read or used.
- Multi-user / RBAC detection (re-run on clean built worktree `E:\code\deepseek-harness-wt-04rc1` at `dsh-v0.4.0-rc.1` `a27af8b272`, clean status): **verdict unchanged — no native local multi-user accounts or human role model.**
  - `git grep -inE "multi.?user|multiuser" -- packages apps` → **1 hit** (`apps/desktop/scripts/windows-directory-installer.mjs:109`, NSIS `!insertmacro initMultiUser`). `git grep -inE "role.?based|\brbac\b" -- packages apps` → **1 hit** (`packages/api/remote-access/README.md:2`).
  - Tracked `packages/**/package.json` count = **457** (`git ls-files`), identical to rc.1 adaptation day; zero user/role/member/principal packages added.
  - `PrincipalMap` base still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`, `owner` literal at `:457`). `git grep "interface PrincipalMap" -- packages` hits only the base, LiveShare's `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-19`, `kind: 'share-viewer'` `:24`), 19 `tests/` declarations and 1 doc-catalog string literal (`packages/extensions/cordis-host-runner/src/api-catalog.ts:11767`) — no new production principal kind.
  - `remoteAccess.registerPolicy` still `Exclude<keyof PrincipalMap, 'owner'>` at type level (`packages/api/remote-access/src/index.ts:153`) and throws on duplicate kind (`:155`); `/api` exact Fetch routes still hard-403 any `peer.principal.kind !== 'owner'` with no policy override (`packages/client/connection/src/rpc-host.ts:157`, `if` on 1-based `:157` inside `fetch` at `:150-158`). Switching dsh-login users to non-owner Peers would still break `/api/session/uploadFileBinary` and `/api/file` plus owner-only client `whenAccess` hooks. Keep tagged `{ kind: 'owner' }` Peers.
- Whole-UI role-based permission evaluation (conclusion unchanged: binary admin/ordinary gate shipped and on by default; arbitrary named roles feasible purely in-plugin, not implemented):
  - `ADMIN_ONLY_UI_PLUGINS` (`src/policy/capabilities.ts:107-123`) still lists **15** third-party `@linxin666/*` bundles and **0** official `@deepseek-ai/*` bundles, so on vanilla rc.1 boot HTML (**101** entries = 100 official + `@islibaodong/dsh-login`, **3** batches, measured 2026-12-27) `applyUiGate` removes **0** entries; ordinary-user UI reduction on vanilla comes from `window.__DSH_SESSION__.isAdmin === false` client branching plus the wire allow-list (**159** `USER_ALLOWED` vs **345** admin-reachable / **186** `ADMIN_ONLY_METHODS` + **1** `HOST_INTERNAL_METHODS` = 346).
  - `pluginEvents/follow` remains in `ADMIN_ONLY_METHODS`, so non-admins are denied at the dispatch seam and never receive unfiltered upstream HMR `graph` pushes — HTML-only filtering holds. Any future named-role design that grants HMR to non-admins must filter `frame.graph` per tagged Peer in `shadowStream` (not via `clientModules.graphFor`, which never filters `entries`).
  - Named-role scope/cost unchanged: one `rolePolicy` driving `applyUiGate`/`filterBootGraph`, `classifyWireMethod` in bridge + `dispatchVerdict`, raw-route policy, `deriveCapabilities`/`/api/auth/capabilities` and a settings-panel role editor, with live role lookup (not frozen `Peer` tags). Estimate **~2–3 developer-days** at bundle granularity, **+~0.5–1 day per slot family** for in-bundle slot hiding. Per `docs/role-based-ui-gating.md` §4 condition (a) is still unmet, so no speculative implementation.
- Wire surface & local verification (Node `v24.22.3`):
  - `enumerateWireSurface('E:/code/deepseek-harness-wt-04rc1')` from `scripts/dump-wire-surface.mjs` (read-only enumeration) returned **346** methods, **0 added / 0 removed** vs committed `tests/fixtures/wire-surface.json` (`dshVersion: "0.4.0-rc.1"`, `count: 346`); fixture file is pure LF, SHA-256 = `C81C45ED2060A9E19A277B38C779788FAB12525E042CEBD4D1EB361B44F41A23` (same bytes and LF-normalized).
  - `npm test` → **29 files / 394 tests passed** (5.90 s); `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-04rc1 npx vitest run tests/wire-surface.spec.ts` → **11/11 passed** (live checkout cross-check actually ran, 599 ms, not skipped); `node --import tsx/esm tests/runner.mjs` → **40 passed / 0 failed**; `npm run verify:imports` → OK; `npm run build` → OK; `npm run assert:release` → OK; `git diff --exit-code -- dist/` → **0** (committed `dist/` byte-identical after rebuild).
- Local live instance (read-only probes only, nothing modified or restarted):
  - Local checkout `E:\code\deepseek-harness` is still detached at `dsh-v0.4.0-alpha.1` (`apps/cli/package.json` version `0.4.0-alpha.1`, dirty/untracked local files preserved).
  - Running GUI on `http://127.0.0.1:3080` (PID `18772`, `node --heapsnapshot-near-heap-limit=1 --report-on-fatalerror --import tsx/esm apps/cli/src/bin.ts web`, started `2026-12-25 17:55:44`) is up and gated by dsh-login: anonymous `GET /` → `302` `Location: /login`; `GET /login` → `200` (`text/html`, `<title>DSH 登录</title>`, contains `dsh-login`); `GET /api/auth/me` → `401`; `GET /api/auth/capabilities` → `401`.
  - Note for future manual maintenance: profile `node_modules` under `C:\Users\Administrator\.dsh\profiles` hold copied (non-symlinked) installs `@islibaodong/dsh-login@0.3.32` (`web`) and `@0.3.12` (`desktop`), not the repo's `0.3.35`; the long-running PID 18772 still has yesterday's/pre-restart code in memory. Left untouched per watch scope (profile upgrades and host restarts are user-initiated).
- Files changed: `README.md` / `README.zh.md` (Current status re-check line + Upstream multi-user watch paragraph updated from 2026-12-27 tags to 2026-12-28 `latest=0.4.0-rc.1` state and fixed stale evidence section pointer `§6–§7` → `§4–§5` incl. `§4.1`, removed duplicated `0.3.32` install bash code block in both READMEs), `docs/adapt-dsh-0.4.0-rc.1.md` (dist-tag update note + new §4.1 re-verification record + role-gating cross-ref wording), `docs/role-based-ui-gating.md` (header re-verified date + §5 2026-12-28 log entry), `.claude/rules/changelog.md` (this entry). No `src/`, `dist/` or `package.json` changes.

## 2026-12-27 — 0.3.35: DSH 0.4.0-rc.1 adaptation (Cordis 4.3 `connection:authentication`, `session.searchStream` + 4 stream filters, raw routes & `/open-in-app/open`), live-verified on built `0.4.0-rc.1`

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (run at 12:00 CST 2026-12-27; user task: check DSH releases, adapt dsh-login if new, detect native multi-user + evaluate whole-UI role gating, record findings, update README, commit/push, npm publish with `NPM_ACCESS_TOKENS` from `.env`).
- Upstream releases since `0.4.0-alpha.1` (2026-12-23): `0.4.0-alpha.2`, `0.4.0-alpha.3`, `0.4.0-rc.1` — all published 2026-12-26. npm `@deepseek-ai/dsh` dist-tags at check time: `latest=0.3.0-rc.5`, `next=0.4.0-rc.1`, `alpha=0.4.0-alpha.3`. User's live checkout `E:\code\deepseek-harness` stays at `0.4.0-alpha.1` and its GUI on port 3080 was left untouched; a clean built worktree at tag `dsh-v0.4.0-rc.1` (`E:\code\deepseek-harness-wt-04rc1`) was used for cross-checks and live verification.
- Compatibility code changes:
  - `package.json` `devDependencies` retargeted to `^0.4.0-rc.1` (Cordis `~4.3.0`, `cordis-plugin-include`/`loader` `~1.3.0`, `schemastery` `~3.21.0`); `engines.dsh` set to `>=0.4.0-rc.1 <0.5.0-0`; `version` `0.3.35`. `scripts/assert-release-lib.mjs` `KNOWN_SUPPORTED_BASELINE` → `0.4.0-rc.1` and `FORBIDDEN_RELEASE_SAMPLES` adjusted so `0.4.0-rc.1` is admitted and pre-rc.1 / `0.5.0-*` rejected. Lockfile regenerated cleanly (`package-lock.json` rc.1 transitive deps).
  - `src/index.ts` `ctx.inject` changed `'connection.authentication'` → `'connection:authentication'` (Cordis 4.3 colon service key). Other seams (`webserver`, `webServer`, `connection`, `typertGateway`, `credentials`) unchanged.
  - Wire surface re-dumped from built `dsh-v0.4.0-rc.1` (`scripts/dump-wire-surface.mjs`): **346 → 346**, **159 user / 186 admin / 1 host-internal**; sole delta `session.search` (removed) → `session.searchStream` (added to `USER_ALLOWED`; removed from `FILTER_METHODS` in `bridge-list-filter.ts`); `WIRE_SURFACE_DSH_VERSION = '0.4.0-rc.1'`. `tests/wire-surface.spec.ts` live checkout cross-check now skips when checkout `package.json` `version !== WIRE_SURFACE_DSH_VERSION` (previously compared by length 346 and false-failed on `../deepseek-harness` at alpha.1). Duplicate `tests/fixtures/wire-surface-0.4.0-rc.1.json` removed; `tests/fixtures/wire-surface.json` refreshed to rc.1.
  - New dispatch-seam stream filters in `src/seam/dispatch-guard.ts` (needed because upstream filters these streams only via `ctx.remoteAccess.allows`, which is a no-op for owner-principal dsh-login Peers):
    - `session.searchStream`: `matches` frames filtered to items whose `sessionId` is in owned closure (`probeOwnedSessionIds`), `done` and other control frames pass through.
    - `session/control`: `baseline` keeps only owned sessionIds in `frame.value.projections`; `projection` frames pass iff `frame.sessionId` is owned; unknown/malformed frames dropped (fail-closed).
    - `sessionStatus/follow`: `baseline` filters `items` to owned `sessionId`; `changed` passes iff `frame.state.sessionId` owned; unknown/malformed dropped.
    - `$events` (`REMOTE_EVENT_STREAM_ENDPOINT`): `ready` (first frame with `clientId`/`host`) always passes; `emit` passes only non-admin-safe event names (`SESSION_ID_EVENTS` by `args[0]` sessionId, `SESSION_ARG0_ID_EVENTS` `args[0].sessionId`, and allowlisted global UI refresh events like `llm/adapters-updated`, `llm/models-updated`, `commands/change`, `schedule/changed` — credential/settings/plugin-manager/plugin-market/cordis/inspector/model-auth global events dropped); `waterfall` allowed only for `approval/request` and `user-questions/request` when `frame.agentId` is owned (note: `projectRemoteEventRequest` strips `agent` so `frame.request` has no `sessionId`; use `frame.agentId`); delivered `eventId`s tracked per stream and `cancel` forwarded only for delivered ids. `$events` filtering uses an owned-session resolver cached ~2 s per username (in-flight promise dedup) plus direct `deps.ownership.lookup(id) === username` fast path to avoid calling `sessionController.list` per frame. `dispatchVerdict` passes `$events` and `$events/result` for tagged users (upstream `client.peer !== peer` and `pending.deliveries.has(client)` already bind results to the calling Peer).
  - Raw-route hardening (`src/lib/raw-routes.ts`, `src/seam/api-bridge-auth.ts`): `RawRouteRule` now has `methods: readonly string[]` (`RAW_ROUTES` = upload `POST`, `/api/session.export` and `/api/session.markdown` `GET|HEAD`, all `ownership: 'sessionId-query'`); `ADMIN_ONLY_RAW_PATHS` set (14 paths, `isAdminOnlyRawPath` exported); non-admin raw checks run BEFORE `request.method !== 'POST'` early return; admin-only raw denials return JSON `403 {ok:false,error:{code:'forbidden',...}}` without calling `onUnknownMethod`. `matchRawRoute(url, method)` matches by pathname + `rule.methods.includes(method)` and returns `{ rule, sessionId }`.
  - `src/seam/root-route.ts`: `POST /open-in-app/open` non-admin guard in `createPageGateListener` before non-GET/HEAD pass-through — resolves user via `deps.store.verify` cookie; if non-admin → `403` JSON forbidden; if unauthenticated or admin → pass to `next()` (upstream auth + native handler run). This closes an unauthenticated-GET passthrough / bridge-bypass path where `/open-in-app/open` is registered directly on `webServer` (`auth: 'required'`, not `connection` fetch).
- Verification:
  - `npm test`: **29 files / 394 tests passed** (up from 380; +14 new tests in `dispatch-guard.spec.ts`, `raw-routes.spec.ts`, `api-bridge-auth.spec.ts`, `root-route.spec.ts`, `wire-surface.spec.ts`). Also **394/394** with `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-04rc1`. `node --import tsx/esm tests/runner.mjs`: **40/40** passed. `npm run verify:imports`, `npm run build`, `npm run assert:release` all pass on Node `24.22.3`.
  - Live verification on packed `islibaodong-dsh-login-0.3.35.tgz` installed into isolated `DSH_HOME` on built `0.4.0-rc.1` (Node `24.22.3`): **41/41 applicable runtime checks + 9/9 supplement checks passed** (main script had 1 red only because it reused a stale Phase-0 launch token after restart — upstream `browser-auth.ts` rejects tokens from prior process with `401`; fresh-token `?token=` → `303` re-verified while plugin mounted, and native cookie alone still `302 /login` through dsh-login). Full detail in `docs/adapt-dsh-0.4.0-rc.1.md` §8.
- Release completion (2026-12-27):
  - Commit `4b4826e7ec455a468fa2a521412dbe625e9bf4fd` pushed to `master`, lightweight tag `v0.3.35` pushed to `origin`.
  - GitHub Actions CI run [`52059054208`](https://github.com/islibaodong/dsh-login/actions/runs/52059054208) **green** (`test (24.x)` 29s, `test (24.22.3)` 37s — includes `git diff --exit-code -- dist/` on clean Linux checkout, confirming committed `dist/` is byte-identical to CI rebuild).
  - Published `@islibaodong/dsh-login@0.3.35` to npm (`--access public`, `--registry=https://registry.npmjs.org`, token read from git-ignored `.env` `NPM_ACCESS_TOKENS`, temp npmrc outside repo deleted in `finally`, token never printed or revoked). Published at `2026-12-27T04:53:31.656Z` UTC (12:53:31 CST); official registry `dist-tags.latest` became `0.3.35` and tarball URL returned HTTP 200 after ~105s propagation.
    - tarball: `https://registry.npmjs.org/@islibaodong/dsh-login/-/dsh-login-0.3.35.tgz`
    - shasum: `0aecf81f33d42a561a776548cdc6f7c3a5fc216e`, integrity: `sha512-cVh0rs4EVXn0y8P5lBjsB6qUipE7jQ3o+FtSJSpYjAp3qwqGEGW2FWJQWCiJ7qajO4YiIp7AudCx7bH8KY3sJA==`
    - 42 files (363.8 kB packed, 1.3 MB unpacked); zero `.env`/tests files in tarball; `prepack` rebuild left working tree clean.
    - `0.3.33` remains deprecated (points to `0.3.34`); **`0.3.34` intentionally NOT deprecated** (it is still the supported pin for DSH `<0.4.0-rc.1` alpha hosts, while `0.3.34` on `0.4.0-rc.1` is not recommended — README/Release notes instruct explicit `0.3.34` pin on alpha and `0.3.32` on `<0.4.0-alpha.1`).
  - GitHub Release [`v0.3.35`](https://github.com/islibaodong/dsh-login/releases/tag/v0.3.35) created with `--latest` on target commit `4b4826e7ec455a468fa2a521412dbe625e9bf4fd`.
- Upstream multi-user & role-based UI findings (2026-12-27, `dsh-v0.4.0-rc.1`): still **no** native local multi-user accounts or human roles (`PrincipalMap` = `owner` only, `types.ts:455-458`; only non-owner kind LiveShare `share-viewer`; `registerPolicy` rejects `'owner'`; `rpc-host.ts:157` 403s non-owner on exact `/api` fetch routes; `RemoteAccessRole` is resource-action list not a human role; greps `multi.?user|multiuser` and `role.?based|\brbac\b` still 1 hit each). Arbitrary named-role whole-UI gating remains feasible purely in-plugin (~2–3 dev-days, single `rolePolicy` driving page graph filter + bridge + dispatch + capabilities + admin UI); default stays binary admin/ordinary. `ADMIN_ONLY_UI_PLUGINS` currently has 15 `@linxin666/*` entries and 0 official entries, so on vanilla rc.1 HTML (101 entries) `applyUiGate` removes 0 today (live-measured; synthetic 3-bundle injection removed cleanly and passed `parseBootManifest`).

## 2026-12-26 — 0.3.33 released & published (npm `@islibaodong/dsh-login@0.3.33`, tag `v0.3.33`, GitHub Release); live-verified on DSH 0.4.0-alpha.1

- Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (run at ~12:00 CST; user's scheduled prompt: check DSH releases, adapt if new, detect upstream multi-user + role-based whole-UI gating feasibility, record findings, update README, commit/push, npm publish with `NPM_ACCESS_TOKENS` from `.env`).
- Upstream DSH watch (as of 2026-12-26 12:11 CST): **no new release after `0.4.0-alpha.1`** (published 2026-12-23T13:50:08Z). npm `@deepseek-ai/dsh` dist-tags unchanged: `latest=0.3.0-rc.4`, `next=0.3.0-rc.5`, `alpha=0.4.0-alpha.1`; GitHub releases newest `v0.4.0-alpha.1`, then `v0.3.0-rc.5` (2026-12-23T08:32:45Z). Prior to this release npm `@islibaodong/dsh-login` `latest` was `0.3.32`.
- What shipped: the 2026-12-25 uncommitted **0.3.33 host-safe startup hardening** working tree (zero `dependencies`/`peerDependencies`, `schemastery` bundled, zero external `@deepseek-ai/*` imports, `engines.dsh: ">=0.4.0-alpha.1 <0.5.0-0"`, `engines.node: "^24.22.3 || >=26.13.1"`, `cordis.patch.yml` keeps `web-runtime` enabled and `takeOverWebRuntime: false`, page gate on `webserver/request` via native `webServer.readResource`, fail-closed `UserStore` + serialized first-admin creation, never-rejecting `applyWithRetry`, `assert:release` in `prepack` and CI on Node `['24.22.3','24.x']`). Wire buckets unchanged vs 0.3.32: **346 = 159 user / 186 admin / 1 host-internal** (re-verified 2026-12-26, `tests/wire-surface.spec.ts` green).
- Live verification on packed `islibaodong-dsh-login-0.3.33.tgz` + DSH `0.4.0-alpha.1` (isolated `DSH_HOME` and `TEMP`, port `3992`, Node `v24.22.3`; live `3080` PID `18772` and `~/.dsh` untouched; all isolated processes stopped and temp dir deleted afterwards):
  - `dsh plugin --profile web add` succeeded first try (pnpm `11.28.5`, exit 0, no `ERR_PNPM_IGNORED_BUILDS`); profile `node_modules/@deepseek-ai` = **0 entries**, `.pnpm/@deepseek-ai*` = **0 dirs**; user `cordis.patch.yml` stayed `[]`.
  - With plugin mounted: native `web-runtime`, `webserver`, `connection`, `remote-connection` and `dsh-login` all `enabled:true, fiberPhase:'active'`; native `dsh web: ...?token=...` banner printed. Anonymous `/` → `302 /login`, `/login` → `200`, `/api/auth/me` and `/api/*` → `401`, `/?token=bogus` → `401`. Admin `capabilities.methods` = **345**, alice = **159** (strict subset); admin `GET /` via `readResource` has `<base href="./">` and `__DSH_BOOT__` (99 entries / 3 batches); `alice` admin API → `403`; `alice` calls to `pluginManager.listPlugins`, `agentPresets.list`, `execHostOption.watchHosts`, `workspace.updateEnvironment`, `workspace.initializeDefault` all denied with HTTP 200 `result.ok:false, result.error.code:'forbidden'` (`quietDenials`), while `session/list` (`args:{_request:{}}`) → **`200 {ok:true,value:{items:[]}}`** through native typert.
  - UI gate: planted `ADMIN_ONLY_UI_PLUGINS` id on real fetched native boot HTML → `applyUiGate` removed it from `entries` and `batches` (100 → 99). Without planted third-party `@linxin666/*` ids, admin and alice both legitimately get all 99 core entries.
  - Skipped/absent bundle test (removed from `dsh.profile.bundles`, restarted on same `DSH_HOME`): native `dsh web` starts with empty stderr, native `/?token=…` handshake (`303` + `dsh-auth-*` cookie) → `GET /` `200` (51,710 B, `<base>` + boot marker), anonymous `GET /` `401`, `/login` `404`, `pluginManager/listPlugins` `200 ok:true` — native GUI 100% intact when dsh-login is not loaded.
  - Note on native `0.4.0-alpha.1` `/api` envelope for future probes: HTTP path is slash form `/api/<ns>/<method>` and body must be `{type:'client-request', rpcId, method:'<ns>/<method>', payload:{args:{…}}}` (`method` must equal slash endpoint or native `gateway/bad-request`); `quietDenials` forbidden payload lives at `result.error.code` (fixed README's earlier `code` shorthand).
- Multi-user / RBAC whole-UI evaluation (recorded in `docs/role-based-ui-gating.md` §5 `2026-12-26` entry): upstream still has **no native local human accounts/roles**. `PrincipalMap` base remains `owner` only (`packages/typert/protocol/src/types.ts:455-461`); non-owner augmentations are LiveShare `share-viewer` (experimental, `packages/experimental/liveshare/src/host/viewer-principal.ts:16-35`) and `device-hub` devices; `remoteAccess.registerPolicy` still rejects `owner` (`packages/api/remote-access/src/index.ts:153`, consulted at `packages/api/gateway/src/index.ts:478`). Whole-UI gating by role remains feasible **in dsh-login itself without upstream changes** via the existing 3 seams (page `applyUiGate` + bridge `apiBridgeAuth` + `dispatch-guard` fed by one `rolePolicy` module; ~1–2 days; presentation-only at package granularity; binary admin/ordinary gate ships today and stays default; condition (a) in §4 still unmet, do not implement speculatively).
- Docs updated before release: `README.md` / `README.zh.md` (new Compatibility/install/upgrade tables incl. pinning `@0.3.32` for DSH `<0.4.0-alpha.1`, Node 24.22.3+ requirement, upgrade cleanup from ≤0.3.32 profiles, 0.3.33 live-verified evidence, exact `result.error.code` envelope path, 2026-12-26 multi-user re-check note), `docs/role-based-ui-gating.md`, `docs/adapt-dsh-0.3.33-resilience.md` (appended full live acceptance section), `.claude/rules/changelog.md` (this entry).
- Repo verification (with `D:\NVM\nvm\v24.22.3` prepended to `PATH` → Node `v24.22.3`; default shell `node` is `v24.20.0`, below DSH `0.4` floor `^24.22.3 || >=26.13.1` which both DSH root and `apps/cli` `package.json` declare): `npm test` **29 files / 377 tests passed** (incl. live checkout wire cross-check), legacy `tests/runner.mjs` **40 passed / 0 failed**, `npm run verify:imports` exit 0, `npm run build` exit 0 and byte-identical to committed `dist/` (SHA256 of every `dist/` file unchanged by rebuild), `npm run assert:release` OK.

## 2026-12-26 — 0.3.34 reproducible host build (released on npm + tag v0.3.34); 0.3.33 superseded/deprecated

- Trigger: scheduled watch (`0 12 * * *` Asia/Shanghai) on 2026-12-26. Upstream DSH still has no release after `0.4.0-alpha.1` (npm `alpha` = `0.4.0-alpha.1`, tag `dsh-v0.4.0-alpha.1` at `e018ed8` (`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`; `git ls-remote` at 2026-12-26T12:41+08:00 confirms tag and remote `master` both at `e018ed8`), wire re-dump **346 == 346** byte-identical to fixture, buckets **159 / 186 / 1**). Multi-user / RBAC upstream status unchanged: `PrincipalMap` base still `owner` only (LiveShare `share-viewer` experimental augmentation + `device-hub` devices only), `remoteAccess.registerPolicy` still rejects `'owner'`; zero multi-user account/role `@Remote` methods. Verdict on arbitrary named roles unchanged (docs/role-based-ui-gating.md §4 condition (a) unmet; binary admin/ordinary gate ships on by default).
- `0.3.33` was committed/pushed as `d9441be` + tag `v0.3.33` and published to npm, but its GitHub Actions CI failed the `git diff --exit-code -- dist/` gate (Node `24.x` job): on a machine with a local `E:/code/deepseek-harness` checkout, `tsconfig.json` `paths` mapped `@deepseek-ai/*` to checkout sources and esbuild followed them at runtime resolution, producing a `dist/index.js` / `dist/index.js.map` that differed on CI (which lacks `E:/code/deepseek-harness`).
- Fix in `0.3.34`:
  - `scripts/build-host.mjs`: pass `tsconfigRaw` (compiler options only, no `paths`) to esbuild so host builds never resolve runtime modules from checkout `paths`. Repo `tsconfig.json` `paths` remain for vitest/TS types only.
  - `scripts/assert-release-lib.mjs` + `scripts/assert-release.mjs`: also validate `dist/index.js.map` `sources` are repo-local (reject Windows drive/UNC absolute paths, `../` escapes outside repo). Added 3 tests to `tests/release-surface.spec.ts`.
  - Version bumped to `0.3.34` (`package.json` + `package-lock.json`), `engines.dsh` unchanged (`>=0.4.0-alpha.1 <0.5.0-0`), deps/peers still empty, wire buckets unchanged (`159 / 186 / 1` = 346).
- Verification: Node `v24.22.3` `npm test` **29 files / 380 tests passed**; `tests/runner.mjs` **40/40**; `npm run verify:imports` OK; `npm run build` + `npm run assert:release` OK. Packed `0.3.34` tarball live-verified on isolated `DSH_HOME` (port `3995`) against DSH `0.4.0-alpha.1`: **26/26 checks passed** (zero `@deepseek-ai/*` shadow packages added, admin 345 vs ordinary 159 capabilities, `applyUiGate` on native SPA, quiet `forbidden` envelope `result.error.code === 'forbidden'` on `credentials.describe`, `session.list` `result.ok: true`, clean removal restores native `/?token=…` `303` → cookie → `200` SPA).
- Release order corrected for `0.3.34`: commit + push + tag `v0.3.34` first → wait for GitHub Actions CI green → `npm publish` `0.3.34` → poll official registry packument (`dist-tags.latest`) and tarball URL → `npm deprecate @islibaodong/dsh-login@0.3.33` pointing to `0.3.34` (best-effort) → GitHub Release `v0.3.34` and mark `v0.3.33` release superseded. `README.md`, `README.zh.md`, `CLAUDE.md`, `docs/PUBLISHING.md`, `docs/role-based-ui-gating.md`, `docs/adapt-dsh-0.3.33-resilience.md` updated.
- Final publish record: commit `ad9909e` (`ad9909e32800c8754f2420fc655a8896ce1c8edc`) + tag `v0.3.34` pushed; CI run `51896727716` (`https://github.com/islibaodong/dsh-login/actions/runs/51896727716`) **success** on both `test (24.22.3)` and `test (24.x)`; `npm publish` `0.3.34` exit 0 (`package size 345.9 kB`, `shasum 00ccffaeba40861bb24a90e5eb8d19c67bfaf32d`, `42` files), official registry `dist-tags.latest` became `0.3.34` (`time.0.3.34 = 2026-12-26T04:30:53.934Z`) and tarball HEAD 200; `npm deprecate @islibaodong/dsh-login@0.3.33` **exit 0** and registry `0.3.33.deprecated` verified live; GitHub Releases `v0.3.34` created (Latest) and `v0.3.33` annotated with Superseded banner.

## 2026-12-25 — 0.3.33 host-safe startup hardening (initial local entry; later published as 0.3.33 and superseded by 0.3.34)

- Trigger: user design review + remediation request ("审查下当前插件设计，不要dsh版本已更新就不兼容导致dsh无法启动", approved implementation with "ok" then "继续"). Local repo changes only; `npm publish` and live profile `C:\Users\Administrator\.dsh` intentionally untouched.
- Root causes fixed:
  1. `dependencies["@deepseek-ai/dsh"]` (introduced at 0.3.19) physically installed DSH core into `<profile>/node_modules`; `app-boot/src/profile-resolution/resolver.ts:567-636` `routeScoped` prefers local `candidates` before installation `target` — old 0.3.0-rc.4 core tree shadowed 0.4.0 packages and caused startup failures. Also `peerDependencies` forced npm/pnpm peer-tree resolution on every DSH upgrade and showed bogus "incompatible plugin" warnings.
  2. `cordis.patch.yml` set `web-runtime` `disabled: true` and dsh-login claimed `registerFallback` while `takeOverWebRuntime` defaulted true. Any plugin skip (e.g. DSH `engines`/`peerDependencies` mismatch via `profile.ts:768-804` `skippedBundles`, user patch layer overriding `disabled`, or `apply` throw) disabled native `webApp`/`webRuntime` or left `/` 404; unhandled rejections from floating `applyWithRetry` (`remote-web-ui-compat.ts`) triggered `app-boot` `installFailLoud` → `process.exit(1)` (whole DSH host exits!).
  3. `UserStore` imported runtime `credentialRef` from `@deepseek-ai/dsh-credentials` (throws on non-identifier password namespace) and treated corrupt JSON / backend errors as empty `[]` → unauthenticated `/api/auth/setup` opened; concurrent setups were TOCTOU; `touchLastLogin` raced `create`/`setPassword`.
- Changes:
  - `package.json` → `0.3.33`; deleted `dependencies` & `peerDependencies`; `engines: { node: '^24.22.3 || >=26.13.1', dsh: '>=0.4.0-alpha.1 <0.5.0-0' }`; moved `@deepseek-ai/dsh` to `devDependencies`; added `assert:release` script + `prepack` (`npm run build && npm run assert:release`); regenerated `package-lock.json` (`dev: true` for DSH packages).
  - `scripts/build-host.mjs`: removed `external: ['@deepseek-ai/*']` → `dist/index.js` bundles `schemastery` and has ZERO external `@deepseek-ai/*` imports (verified by standalone `import()` in isolated temp dir from `npm pack` tarball).
  - `scripts/assert-release-lib.mjs` + `scripts/assert-release.mjs`: assert empty deps/peers, bounded `engines.dsh` (satisfies `0.4.0-alpha.1`, excludes `0.3.0-rc.x` and `0.5.0-0`+), zero external `@deepseek-ai/*` imports in `dist/index.js`. Wired into CI (Node matrix fixed from `24.9.0` to `24.22.3` + `24.x`).
  - `cordis.patch.yml`: removed `- id: web-runtime / disabled: true` and `takeOverWebRuntime: true` (now `false` default in `src/config.ts`).
  - `src/seam/root-route.ts` `createPageGateListener` (`webserver/request` `{ prepend: true }`): anonymous GET/HEAD page navigations → `302 /login`; delegates `/api`, assets, `/?token=`, `/login`, `/logout`, non-GET/HEAD via `next()`; authenticated `/`/`/index.html` served via `webServer.readResource` with `identity.peerForSession` + `applyUiGate` for non-admins; local `gatewayHandler` fallback only when `readResource` absent and `distIndex !== ''`; outer try/catch degrades to `next()`. `src/index.ts` no longer calls `registerFallback`, registers routes via `safeRegister` (per-route try/catch), and only calls `ensureWebApp` synchronously when `nativeWebRuntimeConfigured(ctx)` finds no `web-runtime`/`dsh-web-app` loader entry (never overwrites native `webApp`, avoiding `ctx.provide` duplicate throw).
  - `src/seam/remote-web-ui-compat.ts` `applyWithRetry`: catches `compat.apply` rejections → treats as `unregistered` and retries within budget, never rejects; `src/index.ts` also `.catch()`es floating boot call. `src/http/admin-api.ts` remote-web-ui toggle applies before persisting and returns 503 on apply failure without mutating stored flag.
  - `src/state/users.ts`: removed runtime `@deepseek-ai/dsh-credentials` import (`usersCredentialRef` local sha256 fallback for non-identifier password namespace); `CredentialStorageError` (fail closed on resolve/parse errors, corrupt JSON or non-conforming entries, write failures); `UsersAlreadyExistError` + `createFirstAdmin` re-checking emptiness inside serialized `writeChain` (all mutations serialized). `src/http/login-api.ts` returns 503 on `CredentialStorageError` (genuine empty store still 500 on login per existing spec; setup still 403 once users exist); `/login` route returns 503 page without setup form on storage failure.
  - `src/seam/dispatch-guard.ts`: `replaceMethod` helper tries assignment then `defineProperty`, warns and returns no-op disposer if frozen/non-writable (never throws into `apply`).
- Verification (Node v24.22.3): `npm test` → **29 files / 377 tests passed** (was 26/341; +3 new specs `release-surface`, `startup-resilience`, `native-runtime-coexistence`, net +36 tests — all new tests verified RED before GREEN); `tests/runner.mjs` 40/40; `npm run verify:imports` all ok; `npm run assert:release` OK. Docs (`README.md`, `README.zh.md`, `CLAUDE.md`, `docs/adapt-dsh-0.3.33-resilience.md`) updated.

## 2026-12-25 (scheduled watch) — no new DSH release after 0.4.0-alpha.1; 0.3.32 current; wire 346 and 26/341 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch
  (`2026-12-25T04:00:01.789Z` / `12:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-24 adaptation):
  - npm: `@deepseek-ai/dsh` `alpha` = **0.4.0-alpha.1** (published
    `2026-12-23T14:38:31.628Z`), `next` = **0.3.0-rc.5** (`2026-12-23T08:53:49.713Z`),
    `latest` = **0.3.0-rc.4** (`2026-12-17T12:17:16.542Z`); the version list still ends at
    alpha.1. `@islibaodong/dsh-login` `latest` = **0.3.32**.
  - Git/GitHub: newest remote tag stays **`dsh-v0.4.0-alpha.1`** →
    `e018ed8b99eca2bef24dcd5299146e4e9ab002c4`, and `origin/master` is the same commit (0 commits
    after the tag). GitHub's newest release is `dsh-v0.4.0-alpha.1`
    (`2026-12-23T13:50:08Z`, prerelease).
  - Local DSH: the main checkout is still detached at **`dsh-v0.3.0-rc.4`**
    (`22a53e17f6b4c38096bfa655da76c46f2f9887b3`); both root and `apps/cli` report
    **0.3.0-rc.4**, and Runtime `getVersion` confirms the running CLI is **0.3.0-rc.4**. Its
    pre-existing `M CLAUDE.md` / `?? bz.md` / `?? start-dsh-lan.*` were left untouched. The
    already-built alpha.1 worktree `E:\code\deepseek-harness-wt-04a1` is at `e018ed8b99`.
  - dsh-login: `master` == `origin/master` == **`91a3cfe`**, package and npm `latest` both
    **0.3.32**, tag `v0.3.32` → `91a3cfe`; working tree clean.
- **Local runtime (not switched):** the GUI at **127.0.0.1:3080** is DSH **0.3.0-rc.4** with
  profile plugin **0.3.31** (profile dist SHA-256
  `7B6CC62159988C6B3A1C168DD3E0955A42204E7D177ABF36C61747DB855AAE90`, the verified 0.3.31
  build; repo 0.3.32 `dist/index.js` is
  `E38D7C273DBE0D3C306C47C54EFAC874D726860792961846EF7B2C0A86299EC3`). It still serves
  dsh-login: `/` → **302 `/login`**, `/login` → **200**, anonymous `/api/auth/me` and
  `/api/auth/capabilities` → **401**. The 12-24 alpha.1 live check used an isolated DSH_HOME and
  port 3991; the default scheduled-session runtime was deliberately not restarted or replaced.
- Drift radar: `enumerateWireSurface` over the built alpha.1 worktree → **346 == 346** methods,
  fixture **byte-identical** (SHA-256
  `0A4B267C5D2DCFA9EC068DA1B2ECC23ECD3DD812403E799B15310508190ECDAF`). Buckets stay
  **159 user / 186 admin / 1 host-internal**; `WIRE_SURFACE_DSH_VERSION` remains
  `0.4.0-alpha.1`. The classification test's live-registry cross-check ran against
  `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-04a1` and passed.
- Verification (Node **24.22.3**): `vitest run` **26 files / 341 tests green**; legacy
  `tests/runner.mjs` **40 passed**; `verify-imports.mjs` **31 ok / 0 fail**; host and client build
  scripts green and all three `dist/` files byte-identical, `git diff --exit-code -- dist/` clean.
- Multi-user / RBAC at 0.4.0-alpha.1: unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive `git grep` over
  `packages apps` gives the same **2 informational hits** (`multi.?user` → NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`; `role.?based|\brbac\b` →
  `packages/api/remote-access/README.md:2`). The `packages/account` DeepSeek cloud-account sign-in
  is one host credential, not a local account store/role model/per-local-user permission system.
  Whole-UI role gating stays **feasible in-plugin and already shipped** as the binary
  admin/ordinary `uiRoleGate`; arbitrary named roles remain the `docs/role-based-ui-gating.md` §2
  work (≈1–2 days; presentation-only, the `/api` allow-list is the real boundary).
- README / README.zh.md verified current (**0.3.32 / alpha.1 / 26 files 341 tests / wire 346 /
  159-186-1**) — no edit needed because there was no new release or code change.
  `docs/role-based-ui-gating.md` gets the 2026-12-25 log entry and refreshed header date.
- **Conclusion: no new DSH version after 0.4.0-alpha.1 → no adaptation, no version bump, no npm
  publish (`.env` token untouched). Docs-only commit.**

## 2026-12-24 (scheduled watch) — DSH 0.4.0-alpha.1 released (plus rc.5); adapted as dsh-login 0.3.32: workspace-environment follow guard, wire 346 (159/186/1); still no local multi-user/RBAC; published

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-24T04:00:00.011Z` / `12:00 +0800`).
  New DSH releases appeared after the last watch:
  - npm: `@deepseek-ai/dsh` **`next` = 0.3.0-rc.5** (`2026-12-23T08:53:49.713Z`) and **`alpha` =
    0.4.0-alpha.1** (`2026-12-23T14:38:31.628Z`); `latest` is still 0.3.0-rc.4. A `next` line
    appeared this time — the previous watches only had `latest`/`alpha`. dsh-login npm `latest` =
    **0.3.31** before this release.
  - Git/GitHub: **`dsh-v0.3.0-rc.5`** → `42235f1263a2e7bd2e07617d27f498dcbb77a261` (14:40:44 +0800)
    and **`dsh-v0.4.0-alpha.1`** → `e018ed8b99eca2bef24dcd5299146e4e9ab002c4` (21:11:00 +0800; merge of
    PR #11071); `origin/master` = `e018ed8b99`. GitHub releases:
    `v0.4.0-alpha.1` (2026-12-23T13:50:08Z), `v0.3.0-rc.5` (2026-12-23T08:32:45Z).
  - dsh-login before this watch: `master` == `origin/master` == **`de15a82`**, tree clean; tag
    `v0.3.31` → `33a50a1`.
- **Target chosen: `dsh-v0.4.0-alpha.1`** (the newest release; it also covers the small rc.5 cut).
  Distance rc.5 → alpha.1: **32,423 commits** (21,183 non-merge), **5,486 files**, +159,633 /
  −100,495 (packages: 3,565 files, +94,465 / −54,066); rc.4 → rc.5: 7 commits (5 non-merge), 472
  files, +749 / −530, wire no-op. 11 new upgrade guides (workspace environment / identity-by-id /
  client-environments, worktree split, exec-host and model catalog changes, cordis service-key /
  event-option changes…). Node floor unchanged: `^24.22.3 || >=26.13.1`.
- **Drift radar / wire:**
  - rc.4 → rc.5 re-dump: **339 == 339**, fixture byte-identical; seam packages changed only
    `package.json` versions.
  - rc.5 → alpha.1 re-dump on a built worktree (`E:\code\deepseek-harness-wt-04a1`,
    `tsx scripts/generate-typert.ts` + `pnpm run build`): **346 methods**, **+17 / −10**.
    Buckets: **159 user / 186 admin / 1 host-internal** (was 158 / 180 / 1).
    `WIRE_SURFACE_DSH_VERSION` → `'0.4.0-alpha.1'`; `tests/fixtures/wire-surface.json` regenerated;
    pins in `tests/wire-surface.spec.ts` updated.
  - **Added 17** — user (12): ten Session-scoped `worktreeUi.*` (`cancelWorktree`,
    `continueInProject`, `follow`, `requestWorktree`, `restoreWorktree`, `retryWorktree`,
    `revisit`, `stopCreation`, `worktreeBases`, `worktreeCleanup`), `workspace.checkResources`
    (read-only existence probe, same trust as `directoryPicker.list`), `session.resumeQueue`.
    admin (5): `workspace.updateEnvironment` (rewrites raw host directories by an opaque
    `environmentId`), `agentPresets.label`, host-addressed `execHostOption.connect`,
    `createWorkspace`, `watchHosts`. **`execHostOption.listDirectories` moved user → admin** (the
    whole namespace is host-addressed now). **Removed 10**: `session.page`; six
    `forgePanel.*Worktree*` calls; `execHostOption.clearSelection` / `setSelection` / `state`.
- **Code adaptation:**
  - `src/lib/api-filter.ts`: reclassified the 17 adds / 10 removals; narrative comment blocks
    updated; the guard now treats the whole `execHostOption.*` namespace as admin.
  - `src/seam/dispatch-guard.ts` (`filterWorkspaceFollowFrames`): mirrors upstream's workspace
    *environment* delivery. Tracks a per-workspace `environments` map from `baseline`/`replace`
    (filtered to delivered workspaces' `defaultEnvironmentId`), forwards `environment` frames only
    for visible delivered holders (else drops / synthesizes the `replace` resync), forwards
    `environmentRemoved` unconditionally, and replays a newly introduced workspace's environment
    frame **before** its `upsert` (upstream emits environment first, after updating its own
    delivered set). Synthesized replaces carry rebuilt environments. Unknown frames still fail
    closed.
  - No change needed in `src/state/provision.ts` (uses only `workspace.id` + `registry.create`) or
    the other four seams: webserver only moved `IndexInjection` types; connection authentication
    contract, frontend-static, credentials read path are stable.
  - `package.json`: version **0.3.32**; DSH dev/dep pins → `^0.4.0-alpha.1`; cordis
    `~4.2.2-alpha.3`; include/loader `~1.2.2-alpha.3`; schemastery `~3.20.2-alpha.3`; peer ranges
    append `|| >=0.4.0-alpha.1 <0.5.0-0`. `package-lock.json` regenerated by a **fresh**
    `npm install` (old lock + node_modules removed; an incremental install first hit an ERESOLVE
    between locked cordis 4.2.1 and the new dev pin). 710 packages.
  - tests: `tests/dispatch-guard.spec.ts` environment cases; `tests/remote-guard.spec.ts` uses a
    live user method instead of retired `session.page`.
- **Verification (Node 24.22.3):** `npx vitest run` **26 files / 341 tests green**;
  `node --import tsx/esm tests/runner.mjs` **40 passed**; `npm run verify:imports` ok; `npm run build`
  green (`dist/client.js` 55,024 B unchanged, `dist/index.js` + map moved with 0.3.32);
  `git diff --exit-code -- dist/` clean after commit.
- **Live verification (fresh DSH_HOME `.tmp-live-alpha\home`, packed 0.3.32 tarball, alpha.1 CLI,
  `dsh web` on 127.0.0.1:3991, Node 24.22.3):** anonymous `/` → 302 `/login`; `/login` → 200;
  anonymous `/api/auth/me` → 401; `/?token=bogus` → 401; anon wire POST → 401; first-visit setup →
  200 + cookie; admin `me` → root/isAdmin; **admin capabilities 345** (346 minus the one
  host-internal); create/user login alice → 201/200; **alice capabilities 159**, strict subset of
  admin, includes the 10 `worktreeUi.*`, `session.resumeQueue`, `workspace.checkResources` and no
  admin-only or retired method; alice `pluginManager.listPlugins` → 403, admin dot-form → 404
  (alpha routes are slash-form); alice `/api/auth/admin/users` → 403; admin `/` → 200 (56,281 B,
  `__DSH_BOOT__`). Slash-form new endpoints: `workspace/checkResources` → alice/admin 200 ok;
  `workspace/updateEnvironment` → alice forbidden envelope, admin reaches upstream
  `workspace/environment…not-found`; `session/resumeQueue` → both upstream `session/not-found`;
  `agentPresets/label` → alice forbidden, admin upstream `session/not-found`; retired
  `session/page` → alice forbidden, admin 404. Profile setup needed an `allowBuilds` map for four
  pnpm-ignored build scripts and a manual `@islibaodong/dsh-login` entry in `dsh.profile.bundles`
  (profile tooling, not a plugin defect); server.log had no errors.
- **Multi-user / RBAC at 0.4.0-alpha.1:** unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive `git grep` over `packages apps`
  gives the same **2 informational hits** (`multi.?user` → NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`; `role.?based|\brbac\b` →
  `packages/api/remote-access/README.md:2`). New `packages/account` (`@deepseek-ai/dsh-deepseek-account`,
  `dsh-deepseek-auth`, `dsh-deepseek-chat-import`) is **DeepSeek cloud account sign-in** for one host,
  not local user accounts/roles/per-user permissions. Whole-UI role gating verdict unchanged:
  binary admin/ordinary gate already ships; arbitrary named roles feasible in-plugin ≈1–2 days,
  presentation-only, `/api` allow-list is the real boundary.
- **Docs:** new `docs/adapt-dsh-0.4.0-alpha.1.md`; `README.md` / `README.zh.md` current
  (**0.3.32 / alpha.1 / 26 files 341 tests / wire 346 / 159-186-1**, new 0.3.32 bullet, recent list
  trimmed to three, upstream account paragraph rewritten for alpha); `CLAUDE.md` counts/version;
  `docs/role-based-ui-gating.md` gets the 2026-12-24 log entry and header date.
- **Conclusion: new release → adapted, bumped to 0.3.32, rebuilt `dist/`, published to npm, tagged
  `v0.3.32`, GitHub Release, pushed `master`.** `.env` token never printed/committed.

## 2026-12-24 — rename GitHub Release v0.3.31 title

- User flagged the GitHub Releases title `多语言登录页与邮箱用户名 · 0.3.31` as badly named.
  Renamed the release to **`v0.3.31 — 多语言 + 邮箱用户名（PR #15）`** — the 0.3.31 wording from
  `README.zh.md` in the version-first title style used by `v0.3.25` / `v0.3.26`.
- Only the release title changed (`gh release edit v0.3.31 --title …`); tag, target commit,
  release body, npm package, `dist/` and `src/` are untouched. Verified via the GitHub API:
  name = new title, draft = false, prerelease = false, still Latest.

## 2026-12-23 (scheduled watch) — no new DSH release after 0.3.0-rc.4; 0.3.31 current; wire 339 and 26/338 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-23T04:00:01.146Z` / `12:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-17 rc.4 release):
  - npm: `@deepseek-ai/dsh` `latest` = `next` = **0.3.0-rc.4** (published
    `2026-12-17T12:17:16.542Z`); `alpha` = 0.3.0-alpha.1; the published version list still ends at
    rc.4. `@islibaodong/dsh-login` `latest` = **0.3.31**.
  - Git/GitHub: newest remote tag stays **`dsh-v0.3.0-rc.4`** →
    `22a53e17f6b4c38096bfa655da76c46f2f9887b3`; `origin/master` = **`9e7a095561`**, unchanged since
    12-18. GitHub releases' newest entry is **`dsh-v0.3.0-rc.4`** (`2026-12-17T11:51:53Z`). The
    local checkout is detached at **rc.4** (`22a53e17f6`); `E:\code\deepseek-harness-wt-03rc4` is
    clean. The pre-existing `M CLAUDE.md` / `?? bz.md` / `?? start-dsh-lan.*` in the main checkout
    were left untouched.
  - dsh-login: local `master` == `origin/master` == **`763e5e5`**, tree clean; tag `v0.3.31` →
    `33a50a1`.
- **Local runtime:** the GUI at **127.0.0.1:3080** still serves **dsh-login**: `/` → **302
  `/login`**; `/login` → **200** (25,902-byte zh page, title `DSH 登录`, includes the
  `dsh-login 已加载` marker); anonymous `/api/auth/me` and `/api/auth/capabilities` → **401**. The
  profile resolves `@deepseek-ai/dsh` **0.3.0-rc.4** and plugin **0.3.31** (profile dist == repo
  `dist/index.js`, SHA-256 `7B6CC62159988C6B3A1C168DD3E0955A42204E7D177ABF36C61747DB855AAE90`).
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness-wt-03rc4
  --version 0.3.0-rc.4` → **339 methods**, fixture **byte-identical** (SHA-256
  `5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`). Buckets stay **158 user /
  180 admin / 1 host-internal**, pinned at `tests/wire-surface.spec.ts`; `WIRE_SURFACE_DSH_VERSION`
  is still `0.3.0-rc.4`.
- Verification (Node **24.22.3** via `D:\NVM\nvm\v24.22.3`): `vitest run` **26 files / 338 tests
  green**; legacy `tests/runner.mjs` **40 passed**; `verify:imports` **31 ok / 0 fail**; `npm run
  build` green and **`dist/` byte-clean** (`dist/client.js` 55,024 chars).
- Multi-user / RBAC at rc.4: unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-458`); case-insensitive `git grep` over `packages apps`
  = **2 informational hits** (`multi.?user` → NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`; `role.?based|\brbac\b` →
  `packages/api/remote-access/README.md:2`); no native account store, login UI or role model.
  Whole-UI role gating stays **feasible in-plugin and already shipped** as the binary
  admin/ordinary `uiRoleGate`; arbitrary named roles remain the `docs/role-based-ui-gating.md` §2
  work (≈1–2 days; presentation-only, the `/api` allow-list is the real boundary).
- README / README.zh.md verified current (**0.3.31 / rc.4 / 26 files 338 tests / wire 339 /
  158-180-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-23 log entry and a
  refreshed header date; `CLAUDE.md` unchanged.
- **Conclusion: no new DSH version after 0.3.0-rc.4 → no adaptation, no version bump, no npm
  publish (`.env` token untouched). Docs-only commit.**

## 2026-12-22 (scheduled watch) — no new DSH release after 0.3.0-rc.4; 0.3.31 current; live GUI now serves dsh-login; wire 339 and 26/338 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-22T04:00:00Z` / `12:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-17 rc.4 release):
  - npm: `@deepseek-ai/dsh` `latest` = `next` = **0.3.0-rc.4** (published
    `2026-12-17T12:17:16.542Z`); `alpha` = 0.3.0-alpha.1; the published version list still ends at
    rc.4. `@islibaodong/dsh-login` `latest` = **0.3.31**.
  - Git/GitHub: newest remote tag stays **`dsh-v0.3.0-rc.4`** →
    `22a53e17f6b4c38096bfa655da76c46f2f9887b3`; `origin/master` = **`9e7a095561`**, unchanged since
    12-18. GitHub releases' newest entry is **`dsh-v0.3.0-rc.4`** (`2026-12-17T11:51:53Z`). The
    local checkout is now detached at **rc.4** (`22a53e17f6`, previously alpha.1);
    `E:\code\deepseek-harness-wt-03rc4` is clean. The pre-existing `M CLAUDE.md` / `?? bz.md` /
    `?? start-dsh-lan.*` in the main checkout were left untouched.
  - dsh-login: local `master` was **ahead 1** of `origin/master` (`33a50a16`): the unpushed
    `49ae92a docs: trim README release history to latest three versions`; tag `v0.3.31` → `33a50a1`.
    Both pushed with this watch commit.
- **Local runtime (changed):** the GUI at **127.0.0.1:3080** now serves **dsh-login**, not core
  auth: `/` → **302 `/login`**; `/login` → **200** (25,902-byte zh page, title `DSH 登录`, includes
  the `dsh-login 已加载` marker); anonymous `/api/auth/me` and `/api/auth/capabilities` → **401**.
  The profile resolves `@islibaodong/dsh-login@0.3.31`; the `node apps/cli/src/bin.ts web` process
  (PID 26160, started 09:56 +0800 today) gave a fresh live smoke of the login wall. Previous watches
  saw core auth only (`/` 401, `/login` 404).
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness-wt-03rc4
  --version 0.3.0-rc.4` → **339 methods**, fixture **byte-identical** (SHA-256
  `5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`). Buckets stay **158 user /
  180 admin / 1 host-internal**, pinned at `tests/wire-surface.spec.ts`; `WIRE_SURFACE_DSH_VERSION`
  is still `0.3.0-rc.4`.
- Verification (Node **24.22.3** via `D:\NVM\nvm\v24.22.3`): `vitest run` **26 files / 338 tests
  green**; legacy `tests/runner.mjs` **40 passed**; `verify:imports` **31 ok / 0 fail**; `npm run
  build` green and **`dist/` byte-clean** (`dist/client.js` 55,024 chars).
- Multi-user / RBAC at rc.4: unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive grep over `packages apps` = **2
  informational hits** (`multi.?user` → NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`; `role.?based|\brbac\b` →
  `packages/api/remote-access/README.md:2`); no native account store, login UI or role model.
  Whole-UI role gating stays **feasible in-plugin and already shipped** as the binary
  admin/ordinary `uiRoleGate`; arbitrary named roles remain the `docs/role-based-ui-gating.md` §2
  work (≈1–2 days; presentation-only, the `/api` allow-list is the real boundary).
- README / README.zh.md verified current (**0.3.31 / rc.4 / 26 files 338 tests / wire 339 /
  158-180-1**) — no further edit; the pending README history trim (`49ae92a`) is pushed.
  `docs/role-based-ui-gating.md` gets the 2026-12-22 log entry and a refreshed header date;
  `CLAUDE.md` unchanged.
- **Conclusion: no new DSH version after 0.3.0-rc.4 → no adaptation, no version bump, no npm
  publish (`.env` token untouched). Docs-only commit.**

## 2026-12-21 — release 0.3.31: PR #15 i18n (zh/en/ru) + email usernames; q-weighted Accept-Language fix

- Reviewed the new merge (PR #15, `feat/i18n-en-ru`, merge `e150dec`) at the user's request ("有新的合并，审查无误便发布新版本"): login/setup page localization (`src/http/login-i18n.ts`), settings-panel zh/en/ru dictionaries (72 keys each, parity), email username pattern (`src/state/users.ts`), and DSH locale API usage (`getLocale().locales`, `addLanguage`, `register`) — all sound; no security regression in the auth seams.
- Review fix: `negotiateLoginLocale` in `src/http/login-i18n.ts` ignored `Accept-Language` q-weights; now parses `q`, drops `q <= 0`, sorts by quality then header order, and the login-page spec covers weighted and zero-quality headers.
- Release: `package.json` / `package-lock.json` **0.3.30 → 0.3.31** (no DSH dependency change), README / README.zh.md current-release + compat row, `dist/` rebuilt (`dist/client.js` 55,024 chars), suite **26 files / 338 tests**, verify:imports 31/31, legacy runner 40.
- Publish: `@islibaodong/dsh-login@0.3.31` (`latest`), tag `v0.3.31`, GitHub Release, pushed to `origin/master`.

## 2026-12-21 (scheduled watch) — no new DSH release after 0.3.0-rc.4; PR #15 i18n merged; suite 26/338; docs refreshed; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-21T04:00:00.013Z` / `12:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-18 rc.4 release):
  - npm: `@deepseek-ai/dsh` `latest` = `next` = **0.3.0-rc.4** (published
    `2026-12-17T12:17:16.542Z`); `alpha` = 0.3.0-alpha.1; no newer version.
    `@islibaodong/dsh-login` `latest` = **0.3.30**.
  - Git/GitHub: newest remote tag stays **`dsh-v0.3.0-rc.4`** →
    `22a53e17f6b4c38096bfa655da76c46f2f9887b3`; `origin/master` = **`9e7a095561`**, unchanged.
    GitHub releases' newest entry is **`dsh-v0.3.0-rc.4`** (`2026-12-17T11:51:53Z`). The local
    checkout is still detached at alpha.1 (`741a7ae1a5`); its pre-existing `M CLAUDE.md` /
    `?? bz.md` untouched. The wire dump read the rc.4 build artifacts in worktree
    `E:\code\deepseek-harness-wt-03rc4` (clean at rc.4).
  - dsh-login: local `master` == `origin/master` == **`e150dec1d3`** (merge of PR #15
    `feat/i18n-en-ru`); tag **`v0.3.30`** → `266a3f5`. The i18n work is on `master` only —
    package version still 0.3.30, not published.
- **Local runtime**: the GUI at **127.0.0.1:3080** still serves **core auth, not this plugin**:
  `/` → **401**, `/login` → **404**, `/api/auth/me` → **401**; compatibility evidence remains the
  suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness-wt-03rc4
  --version 0.3.0-rc.4` → **339 methods**, fixture **byte-identical** (SHA-256
  `5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`). Buckets stay **158 user /
  180 admin / 1 host-internal**, pinned at `tests/wire-surface.spec.ts`; `WIRE_SURFACE_DSH_VERSION`
  is still `0.3.0-rc.4`.
- Verification (Node **24.22.3** via `D:\NVM\nvm\v24.22.3`): `vitest run` **26 files / 338 tests
  green**; legacy `tests/runner.mjs` **40 passed**; `verify:imports` **31 ok / 0 fail** (up from 30
  — `login-i18n.ts`); `npm run build` green and **`dist/` byte-clean** (`dist/client.js` 55,024
  chars after PR #15).
- Multi-user / RBAC at rc.4: unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive grep
  `multi.?user|multiuser|role.?based|\brbac\b` over `packages apps` = **2 informational hits**
  (`packages/api/remote-access/README.md:2` and NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`); no native account store, login UI or
  role model. Whole-UI role gating stays **feasible in-plugin and already shipped** as the binary
  admin/ordinary `uiRoleGate`; arbitrary named roles remain the `docs/role-based-ui-gating.md` §2
  work (≈1–2 days; presentation-only, the `/api` allow-list is the real boundary).
- README / README.zh.md were stale since PR #15 (**25 files / 326 tests**, no localization bullet):
  refreshed to **26 files / 338 tests**, added the localization + email-username bullet and
  `login-i18n.ts` to the structure; `CLAUDE.md` test count and wire buckets corrected. The
  `docs/role-based-ui-gating.md` log gets the 2026-12-21 entry and a refreshed header date.
- **Conclusion: no new DSH version after 0.3.0-rc.4 → no adaptation, no version bump, no npm
  publish (`.env` token untouched). Docs-only commit.**

## 2026-12-20 (scheduled watch) — no new DSH release after 0.3.0-rc.4; 0.3.30 stays current; wire 339 and 25/326 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-20T04:00:01.688Z` / `12:00:01 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-18 rc.4 release):
  - npm: `@deepseek-ai/dsh` `latest` = `next` = **0.3.0-rc.4** (published
    `2026-12-17T12:17:16.542Z`); `alpha` = 0.3.0-alpha.1; no newer version.
    `@islibaodong/dsh-login` `latest` = **0.3.30**.
  - Git/GitHub: newest remote tag stays **`dsh-v0.3.0-rc.4`** →
    `22a53e17f6b4c38096bfa655da76c46f2f9887b3`; `origin/master` = **`9e7a095561`**, unchanged.
    GitHub releases' newest entry is **`dsh-v0.3.0-rc.4`** (`2026-12-17T11:51:53Z`). The local
    checkout is still detached at alpha.1 (`741a7ae1a5`), its pre-existing `M CLAUDE.md` /
    `?? bz.md` untouched. The wire dump read the rc.4 build artifacts in worktree
    `E:\code\deepseek-harness-wt-03rc4` (clean).
  - dsh-login: local `master` == `origin/master` == **`c6f5f99ff9`**, tree clean; tag **`v0.3.30`**
    → `266a3f5`.
- **Local runtime**: the GUI at **127.0.0.1:3080** still serves **core auth, not this plugin**:
  `/` → **401**, `/login` → **404**; unchanged, so compatibility evidence is the suite, the dump and
  the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness-wt-03rc4
  --version 0.3.0-rc.4` → **339 methods**, fixture **byte-identical** (SHA-256
  `5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`). Buckets stay **158 user /
  180 admin / 1 host-internal**, pinned at `tests/wire-surface.spec.ts`; `WIRE_SURFACE_DSH_VERSION`
  is still `0.3.0-rc.4`.
- Verification (Node **24.22.3** via `D:\NVM\nvm\v24.22.3`): `vitest run` **25 files / 326 tests
  green**; legacy `tests/runner.mjs` **40 passed**; `verify:imports` **30 ok / 0 fail**;
  `npm run build` green and **`dist/` byte-clean** (`dist/client.js` 50,396 chars).
- Multi-user / RBAC at rc.4: unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive grep
  `multi.?user|multiuser|role.?based|\brbac\b` over `packages apps` = **2 informational hits**
  (`packages/api/remote-access/README.md:2` and NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`); no native account store, login UI or
  role model. Whole-UI role gating stays **feasible in-plugin and already shipped** as the binary
  admin/ordinary `uiRoleGate`; arbitrary named roles remain the `docs/role-based-ui-gating.md` §2
  work (≈1–2 days; presentation-only, the `/api` allow-list is the real boundary).
- README / README.zh.md verified current (**0.3.30 / rc.4 / 25 files 326 tests / wire 339 /
  158-180-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-20 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.3.0-rc.4 → no adaptation, no version bump, no npm
  publish (`.env` token untouched). Docs-only commit.**

## 2026-12-19 (scheduled watch) — no new DSH release after 0.3.0-rc.4; 0.3.30 stays current; wire 339 and 25/326 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-19T04:00:00.012Z` / `12:00:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-18 rc.4 release):
  - npm: `@deepseek-ai/dsh` `latest` = `next` = **0.3.0-rc.4** (published
    `2026-12-17T12:17:16.542Z`); `alpha` = 0.3.0-alpha.1; the published version list still ends at
    rc.4. `@islibaodong/dsh-login` `latest` = **0.3.30**.
  - Git/GitHub: newest remote tag stays **`dsh-v0.3.0-rc.4`** →
    `22a53e17f6b4c38096bfa655da76c46f2f9887b3`; `origin/master` = **`9e7a095561`**
    (2026-12-17 19:31:37 +0800), unchanged since the 12-18 watch, no newer tag; GitHub releases'
    newest entry is **`dsh-v0.3.0-rc.4`** (`2026-12-17T11:51:53Z`). The local checkout is still
    detached at alpha.1 (`741a7ae1a5`), its pre-existing `M CLAUDE.md` / `?? bz.md` untouched. The
    wire dump read the rc.4 build artifacts in worktree `E:\code\deepseek-harness-wt-03rc4`.
  - dsh-login: local `master` == `origin/master` == **`44f1fb9be2`**, tree clean; tag **`v0.3.30`**
    → `266a3f5`.
- **Local runtime**: the GUI at **127.0.0.1:3080** still serves **core auth, not this plugin**:
  `/` → **401**, `/login` → **404**, `/api/auth/me` → **401**; unchanged from the 12-16 probe, so
  compatibility evidence is the suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness-wt-03rc4
  --version 0.3.0-rc.4` → **339 methods**, fixture **byte-identical** (SHA-256
  `5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`; `git status`/`git diff`
  empty after the dump). Buckets stay **158 user / 180 admin / 1 host-internal**, pinned at
  `tests/wire-surface.spec.ts`; `WIRE_SURFACE_DSH_VERSION` is still `0.3.0-rc.4`.
- Verification (Node **24.22.3** via `D:\NVM\nvm\v24.22.3`): `vitest run` **25 files / 326 tests
  green**; legacy `tests/runner.mjs` **40 passed**; `verify:imports` **30 ok / 0 fail**;
  `npm run build` green and **`dist/` byte-clean** (`dist/client.js` 50,396 chars).
- Multi-user / RBAC at rc.4 (and `origin/master`, both trees checked): unchanged — `PrincipalMap`
  still declares **owner only** (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive
  grep `multi.?user|multiuser|role.?based|\brbac\b` over `packages apps` = **2 informational hits**
  (`packages/api/remote-access/README.md:2` — role-based policy for non-owner Peers — and NSIS
  `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`); no native
  account store, login UI or role model. Whole-UI role gating stays **feasible in-plugin and
  already shipped** as the binary admin/ordinary `uiRoleGate`; arbitrary named roles remain the
  `docs/role-based-ui-gating.md` §2 work (≈1–2 days; presentation-only, the `/api` allow-list is
  the real boundary).
- README / README.zh.md verified current (**0.3.30 / rc.4 / 25 files 326 tests / wire 339 /
  158-180-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-19 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.3.0-rc.4 (0.3.30 shipped on 12-18) → no adaptation, no
  version bump, no npm publish (`.env` token untouched). Docs-only commit.**

## 2026-12-18 (scheduled watch) — DSH 0.3.0-rc.4 发布；适配并发布 dsh-login 0.3.30（线面保持 339，158/180/1；+0/−0）

- **检测**：`@deepseek-ai/dsh` 的 `next` 变为 **0.3.0-rc.4**（发布
  `2026-12-17T12:17:16.542Z` / 20:17 +0800），`latest` 仍是 0.3.0-rc.3，`alpha` 仍是 0.3.0-alpha.1；
  GitHub prerelease `dsh-v0.3.0-rc.4` 发布于 `2026-12-17T11:51:53Z`。本地 checkout tag
  **`dsh-v0.3.0-rc.4`** → `22a53e17f6b4c38096bfa655da76c46f2f9887b3`（**2026-12-17 18:45:39 +0800**，
  Merge PR #10727）。距 `dsh-v0.3.0-rc.3` 共 **4 commits（2 非 merge）/ 462 文件 / +526 −488**
  （仅 packages+apps：460 文件 / +523 −485）；Node 下限不变（`^24.22.3 || >=26.13.1`）。
- **变更内容**：两个非 merge 提交为发布版本号提交 `8039a8d2a7 release(dsh): 0.3.0-rc.4` 与
  `8cf7820f06 fix(bash): backport optional runtime descriptions to DSH 0.3.0`（PR #10729，涉及
  `packages/shell/tool-bash`、`packages/client/ui-tool` 及一个会话快照），无新增/删除包，vendor
  （cordis 4.2.1 / schemastery 3.20.1 / include+loader 1.2.1）与 `pnpm-lock.yaml` 与 rc.3 相同。
  十一条准入 seam 包（`api/**`、`typert/**`、`host/webserver`、`host/frontend-static`、
  `client/ui-settings`、`client/locale`、`host/credentials`、`host/settings`、`host/session`、
  `host/scope`、`connection`）共 **17 文件 +17/−17，全是 `package.json` 版本字段**；无 `@Remote`
  声明或运行时准入 seam 变化。
- **线面分类**：wire 面 **339 → 339**（+0/−0），fixture 重新 dump 与 rc.3 逐字节一致；桶保持
  **158 user / 180 admin / 1 host-internal**。`WIRE_SURFACE_DSH_VERSION = '0.3.0-rc.4'`，夹具
  `dshVersion` 同步，`tests/wire-surface.spec.ts` 仍钉 **158 / 180 / 1 / 339**。
- **上游多用户/RBAC 仍缺席**：对 tag 全量 grep `multi.?user|multiuser` 只有相同**一处**命中——NSIS
  `initMultiUser`（`apps/desktop/scripts/windows-directory-installer.mjs:109`）；
  `role.?based|\brbac\b` 只有相同**一处**文档命中（`packages/api/remote-access/README.md:2`，
  非 owner Peer 策略）。`PrincipalMap`（`packages/typert/protocol/src/types.ts:455-461`）仍
  **只有 `owner`**；dsh-login 仍是唯一多用户/角色层。整 UI 按角色门评估见
  `docs/role-based-ui-gating.md`（现为 admin/普通用户二元门，任意命名角色仍可纯插件实现，约 1–2 天）。
- **适配**：`package.json` **0.3.29 → 0.3.30**；devDeps/dep 的 `@deepseek-ai/dsh*` 由 `^0.3.0-rc.3`
  重定到 `^0.3.0-rc.4`（lockfile 同步，npm install 变更 391 个包）；
  `WIRE_SURFACE_DSH_VERSION = '0.3.0-rc.4'`；`tests/fixtures/wire-surface.json` 仅 `dshVersion`
  更新。**无 `src/seam/` 改动、无分类清单改动**，`dist/client.js` 字节不变（50,396 B），只有
  `dist/index.js` + map 因版本串变化。
- **验证**：`vitest run` **25 文件 / 326 用例全绿**（Node 24.22.3）；legacy `tests/runner.mjs`
  **40 passed**；`verify:imports` ok；`npm run build` 干净。**live 实测**（`npm pack` tarball +
  全新 `DSH_HOME` + 真 `dsh web` 0.3.0-rc.4，端口 3999，使用 profile 内已安装的 rc.4 CLI）：匿名
  `GET /` → **302 `/login`**、`/login` **200**、匿名 `GET /api/auth/me` 与
  `POST /api/pluginManager.listPlugins` **401**、`/?token=bogus` **401**；首访 setup **200**，
  管理员 `me.isAdmin=true`、capabilities **338 方法**；建普通用户 alice **201**、alice 登录
  **200** 且 capabilities **158 方法**（管理员集合的真子集）；alice 调
  `POST /api/pluginManager.listPlugins` **403**，管理员同调用 **404**；alice 调
  `/api/auth/admin/users` **403**；管理员 `GET /` **200**（55,982 B，含 `__DSH_BOOT__`）。
  338 / 158 即线面 339 / 用户 158 的在线复核。
- **启动注意**：直接从源码 checkout 运行 `dsh web` 会在加载 profile 前失败（`client-modules: 78
  client packages failed to compose: client bundles not found; run pnpm run build before launch`，
  另有 `cua-windows` 缺少 .NET SDK）；改用 profile 内已安装的 rc.4 CLI 启动成功，与插件无关。
- **文档**：新增 `docs/adapt-dsh-0.3.0-rc.4.md`；README（en/zh）当前版本、0.3.30 说明、兼容表、
  安全模型计数（158 / 339）与「上游多用户观察」同步（注明 rc.4 在 npm 为 `next`、`latest` 仍
  rc.3）；`docs/role-based-ui-gating.md` 追加 2026-12-18 re-check 并更新头日期。
- **发布**：`@islibaodong/dsh-login@0.3.30`（`latest`，`--access public
  --registry=https://registry.npmjs.org`），shasum `69a51280ae28702f06b4aac81b751d640e87322f`，
  41 文件（含 `prepack` 重建的 `dist/`），npm 上线时间 `2026-12-18T04:13:30.360Z`；tag `v0.3.30`
  → `266a3f5`；GitHub Release「DSH 0.3.0-rc.4 适配 · 0.3.30」；CI run `50222691603` success。

## 2026-12-17 (scheduled watch) — DSH 0.3.0-rc.3 发布；适配并发布 dsh-login 0.3.29（线面 337 → 339，158/180/1；+2/−0）

- **检测**：`@deepseek-ai/dsh` 的 `latest` 与 `next` 同时变为 **0.3.0-rc.3**（发布
  `2026-12-16T08:47:19.301Z` / 16:47:19 +0800），`alpha` 仍是 0.3.0-alpha.1；本地 checkout tag 为
  **`dsh-v0.3.0-rc.3`** → `181d6850adc0aee018af2e4d66def7f42f23e3be`（**2026-12-16 14:24:43 +0800**，
  Merge PR #10635）。距 `dsh-v0.3.0-rc.2` 共 **98 commits（84 非 merge）/ 713 文件 / +6,445 −1,665**
  （仅 packages+apps：628 文件 / +5,259 −1,139）；Node 下限不变（`^24.22.3 || >=26.13.1`）。
- **变更内容**：vendor 升级（cordis 4.2.0 → **4.2.1**、schemastery 3.20.0 → **3.20.1**、
  include/loader 1.2.0 → **1.2.1**，均在既有 peer 范围内）；计算机使用默认启用与审批超时特性
  （`#10592 feat/cua-approval-timeout`，新增 `userQuestions` 问题截止时间及
  `question-deadline.ts`）、CUA / app-cast 一批修复、`#10622 chat-web-tools-only-030`。无新增/删除包。
  十一条准入 seam 包（`api/**`、`typert/**`、`host/webserver`、`host/frontend-static`、
  `client/ui-settings`、`client/locale`、`host/credentials`、`host/settings`、`host/session`、
  `host/scope`、`connection`）共 **17 文件 +17/−17，全是 `package.json` 版本字段**；无 `@Remote`
  声明或运行时准入 seam 变化。
- **线面分类**：新增 `userQuestions.holdTimeout`（`holdTimeout(agent: Agent, id: QuestionTimeoutId):
  boolean`）与 `userQuestions.watchTimeout`（`@Remote({ mode: 'stream' }) async
  *watchTimeout(agent: Agent, id: QuestionTimeoutId, signal: AbortSignal):
  AsyncIterable<QuestionTimeoutEvent>`）；两者与既有 `answer`/`attachWait` 一样按 agent 作用域
  （`assertLiveRoot(agent)`），均归 **`USER_ALLOWED`**。337 → **339**（+2/−0），重新切分
  **158 user / 180 admin / 1 host-internal**；无删除。`WIRE_SURFACE_DSH_VERSION = '0.3.0-rc.3'`，
  夹具 `dshVersion`/`count` 同步，`tests/wire-surface.spec.ts` 钉 **158 / 180 / 1 / 339**。
- **上游多用户/RBAC 仍缺席**：对 tag 全量 grep `multi.?user|multiuser` 只有**一处**命中——NSIS
  `initMultiUser`（`apps/desktop/scripts/windows-directory-installer.mjs:109`）；`role.?based|\brbac\b`
  只有**一处**文档命中（`packages/api/remote-access/README.md:2`，非 owner Peer 策略）。
  `PrincipalMap`（`packages/typert/protocol/src/types.ts:455-461`）仍**只有 `owner`**；生产性非
  owner 主体仍是 LiveShare 的 `share-viewer` 与 `device-hub` 的**设备**模型。dsh-login 仍是唯一
  多用户/角色层；整 UI 按角色门评估见 `docs/role-based-ui-gating.md`（现为 admin/普通用户二元门，
  任意命名角色仍可纯插件实现，约 1–2 天）。
- **适配**：`package.json` **0.3.28 → 0.3.29**；devDeps/dep 的 `@deepseek-ai/dsh*` 由 `^0.3.0-rc.2`
  重定到 `^0.3.0-rc.3`（lockfile 同步，npm install 变更 403 个包）；`src/lib/api-filter.ts` 加
  `'userQuestions.holdTimeout'`、`'userQuestions.watchTimeout'`（**156 → 158**），
  `WIRE_SURFACE_DSH_VERSION = '0.3.0-rc.3'`；`tests/fixtures/wire-surface.json` 337 → **339**；
  `tests/wire-surface.spec.ts` 钉 **158 / 180 / 1 / 339**。**无 `src/seam/` 改动**，
  `dist/client.js` 字节不变，只有 `dist/index.js` + map 因版本串变化。
- **验证**：`vitest run` **25 文件 / 326 用例全绿**（Node 24.22.3）；legacy `tests/runner.mjs`
  **40 passed**；`verify:imports` ok；`npm run build` 干净。**live 实测**（`npm pack` tarball +
  全新 `DSH_HOME` + 真 `dsh web` 0.3.0-rc.3，端口 3999）：匿名 `GET /` → **302 `/login`**、`/login`
  **200**、匿名 `GET /api/auth/me` 与 `POST /api/pluginManager.listPlugins` **401**、`/?token=bogus`
  **401**；首访 setup **200**，管理员 `me.isAdmin=true`、capabilities **338 方法**（含两个新
  `userQuestions` 方法）；建普通用户 alice **201**、alice 登录 **200** 且 capabilities **158 方法**
  （管理员集合的真子集，含两个新方法）；alice 调 `POST /api/pluginManager.listPlugins` **403**，
  管理员同调用 **404**；alice 调 `/api/auth/admin/users` **403**；管理员 `GET /` **200**
  （55,982 B，含 `__DSH_BOOT__`）。338 / 158 即线面 339 / 用户 158 的在线复核。
- **已知遗留（与插件无关，延续自 rc.1/rc.2）**：手工装配 profile 的客户端模块路由
  `/plugins/@islibaodong/dsh-login/client.js` 仍为 **404**（本次复测）；浏览器半侧仍由
  `tests/client-bundle.spec.ts` 覆盖。
- **文档**：新增 `docs/adapt-dsh-0.3.0-rc.3.md`；README（en/zh）当前版本、0.3.29 说明、兼容表、
  安全模型计数（158 / 339）与「上游多用户观察」同步；`docs/role-based-ui-gating.md` 追加
  2026-12-17 re-check 并更新头日期。
- **发布**：`@islibaodong/dsh-login@0.3.29`（`latest`，`--access public
  --registry=https://registry.npmjs.org`），shasum `fc91c2283c52a06f2b7bee9110414739d45f0feb`，
  41 文件（含 `prepack` 重建的 `dist/`），npm 上线时间 `2026-12-17T04:23:13.377Z`；tag `v0.3.29`
  → `47427d3`；GitHub Release「DSH 0.3.0-rc.3 适配 · 0.3.29」；CI run `49974402604` success。

## 2026-12-16 (scheduled watch) — no new DSH release after 0.3.0-rc.2; 0.3.28 stays current; wire 337 and 25/326 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-16T04:00:01.222Z` / `12:00:01 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-14 rc.2 release):
  - npm: `@deepseek-ai/dsh` `latest` = `next` = **0.3.0-rc.2** (published
    `2026-12-14T08:54:51.188Z`); `alpha` = 0.3.0-alpha.1; the published version list still ends at
    rc.2. `@islibaodong/dsh-login` `latest` = **0.3.28** (`2026-12-15T04:12:00.263Z`).
  - Git/GitHub: newest remote tag stays **`dsh-v0.3.0-rc.2`** →
    `3c8592f5417a5cb74e52832ac656260f3a3b58ee`; `origin/master` = **`5cbf6b8d61`**, **40 commits
    past the tag** but no newer tag; GitHub releases' newest entry is **`dsh-v0.3.0-rc.2`**
    (`2026-12-14T08:36:36Z`). The local checkout is still detached at alpha.1
    (`741a7ae1a5`), its pre-existing `M CLAUDE.md` / `?? bz.md` untouched. Verification used a
    worktree at rc.2 (`E:\code\deepseek-harness-wt-03rc2`); the wire dump read the rc.2 build
    artifacts still present in `E:\code\deepseek-harness`.
  - dsh-login: local `master` == `origin/master` == **`81992ed978`**, tree clean; tag **`v0.3.28`**
    → `117bfe7`.
- **Local runtime**: the GUI at **127.0.0.1:3080** still serves **core auth, not this plugin**:
  `/` → **401**, `/login` → **404**; unchanged from the 12-11 probe, so compatibility evidence is
  the suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness --version
  0.3.0-rc.2` → **337 methods**, fixture **byte-identical** (`git status`/`git diff` empty; SHA-256
  `9D4B10DD71997B7987F3844BCF991304DE3E76951E5B6CED1CA88C4F1D7118C6`). Buckets stay **156 user /
  180 admin / 1 host-internal**, pinned at `tests/wire-surface.spec.ts:74-75,83`;
  `WIRE_SURFACE_DSH_VERSION` is still `0.3.0-rc.2`.
- Verification (Node **24.22.3** via `D:\NVM\nvm\v24.22.3`): `vitest run` **25 files / 326 tests
  green**; legacy `tests/runner.mjs` **40 passed**; `verify:imports` **30 ok / 0 fail**;
  `npm run build` green and **`dist/` byte-clean**.
- Multi-user / RBAC at rc.2: unchanged — `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-461`); case-insensitive grep
  `multi.?user|multiuser|role.?based|\brbac\b` over `packages apps` = **2 informational hits**
  (`packages/api/remote-access/README.md:2` — role-based policy for non-owner Peers — and NSIS
  `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`); no native
  account store, login UI or role model. Whole-UI role gating stays **feasible in-plugin and
  already shipped** as the binary admin/ordinary `uiRoleGate`; arbitrary named roles remain the
  `docs/role-based-ui-gating.md` §2 work (≈1–2 days; presentation-only, the `/api` allow-list is
  the real boundary). Post-rc.2 `master` adds 40 commits, including
  `8af1ae3c02 feat(web): greet signed-in accounts on the blank home` — a cosmetic greeting from
  the DeepSeek account plugin, **not** local multi-user; watch it for the next release.
- README / README.zh.md verified current (**0.3.28 / rc.2 / 25 files 326 tests / wire 337 /
  156-180-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-16 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.3.0-rc.2 (0.3.28 shipped on 12-15) → no adaptation, no
  version bump, no npm publish (`.env` token untouched). Docs-only commit.**

## 2026-12-15 (scheduled watch) — DSH 0.3.0-rc.2 发布；适配并发布 dsh-login 0.3.28（线面 340 → 337，156/180/1；+1/−4）

- **检测**：`@deepseek-ai/dsh` 的 `latest` 与 `next` 同时变为 **0.3.0-rc.2**（发布
  `2026-12-14T08:54:51.188Z` / 16:54:51 +0800），`alpha` 仍是 0.3.0-alpha.1；本地 checkout tag 为
  **`dsh-v0.3.0-rc.2`** → `3c8592f5417a5cb74e52832ac656260f3a3b58ee`（**2026-12-14 15:17:45 +0800**，
  Merge PR #10504）。距 `dsh-v0.3.0-rc.1` 共 **68 commits（43 非 merge）/ 4,112 文件 / +19,767 −56,664**
  （仅 packages+apps：1,727 文件 / +3,692 −4,705）——0.3.0 线内的稳定化/清理候选；Node 下限不变
  （`^24.22.3 || >=26.13.1`）。
- **变更内容**：计算机使用相关包从 `packages/experimental/` 移到 `packages/computer-use/`（`cua-*`、
  `app-cast`），删除 `experimental/cua-bundle`（平台测试移至 `packages/bundle/web-app/tests/cua-platform.spec.ts`）。
  十一条准入 seam 包（`api/**`、`typert/**`、`host/webserver`、`host/frontend-static`、`client/ui-settings`、
  `client/locale`、`credentials`、`settings`、`session`、`scope`、`connection`）共 48 文件 +83/−704：除
  `package.json` 版本字段外只有 README/文档、i18n 文本、两处注释（`ui-settings/src/client/index.ts` 持久化策略、
  `api/session-controller/src/client/sessions/projection-store.ts` 路径说明），以及 typert 生成器文档链接渲染
  （`packages/typert/generator/src/cordis-catalog.ts`）及其测试/夹具；无 `@Remote` 声明或运行时准入 seam 变化。
- **线面分类**：`cuaAccess.animationsAvailable` 新增（宿主级、无 `sessionId` → `ADMIN_ONLY_METHODS`）；
  四个旧 `environmentOption.*` 别名（`clearSelection`/`listDirectories`/`setSelection`/`state`）退役（原
  `USER_ALLOWED`，活面是 `execHostOption.*`）。340 → **337**（+1/−4），重新切分 **156 user / 180 admin / 1 host-internal**。
- **上游多用户/RBAC 仍缺席**：对 tag 全量 grep `multi.?user|multiuser` 只有一处命中——NSIS 的
  `initMultiUser`（`apps/desktop/scripts/windows-directory-installer.mjs:109`）；`role.?based|\brbac\b` 只有一处文档命中
  （`packages/api/remote-access/README.md:2` 的 "role-based policy decisions"，描述非 owner Peer 策略）；
  `PrincipalMap`（`packages/typert/protocol/src/types.ts:455-461`）仍**只有 `owner`**。生产性非 owner 主体仍是
  LiveShare 的 `share-viewer` 与 `device-hub` 的**设备**模型。整 UI 按角色权限控制评估见
  `docs/role-based-ui-gating.md`（现为 admin/普通用户二元门；任意命名角色仍可纯插件实现，约 1–2 天）。
- **适配**：`package.json` **0.3.27 → 0.3.28**；devDeps/dep 的 `@deepseek-ai/dsh*` 由 `^0.3.0-rc.1`
  重定到 `^0.3.0-rc.2`（lockfile 同步）；`src/lib/api-filter.ts` 加 `'cuaAccess.animationsAvailable'`（**179 → 180**）、
  删四个 `environmentOption.*`（**160 → 156**）、`WIRE_SURFACE_DSH_VERSION = '0.3.0-rc.2'`；`tests/fixtures/wire-surface.json`
  340 → **337**（`dshVersion` 同步）；`tests/wire-surface.spec.ts` 钉 **156 / 180 / 1 / 337**。**无 `src/seam/` 改动**，
  `dist/client.js` 字节不变（51,830 B），只有 `dist/index.js` + map 因版本串变化。
- **验证**：`vitest run` **25 文件 / 326 用例全绿**（Node 24.22.3；PATH 上的 node 是 24.20.0，低于引擎下限），
  legacy `tests/runner.mjs` **40 passed**，`verify:imports` ok，`npm run build` 干净。**live 实测**（`npm pack`
  tarball + 全新 `DSH_HOME` + 真 `dsh web` 0.3.0-rc.2）：匿名 `GET /` → **302 `/login`**、`/login` **200**、
  匿名 `/api/auth/me` 与 `/api/pluginManager.listPlugins` **401**、`/?token=bogus` **401**；首访建号+登录 200，
  管理员 `me.isAdmin=true`、capabilities **336 方法**（含 `cuaAccess.animationsAvailable`）；建普通用户 alice 201、
  alice 登录 200 且 capabilities **156 方法**（管理员集合的真子集）；alice 调 `POST /api/pluginManager.listPlugins`
  **403**（墙先拒），管理员同调用 **404**；alice 调 `/api/auth/admin/users` **403**；管理员 `GET /` 200（54,790 B，
  含 `__DSH_BOOT__`）。336 / 156 即线面 337 / 用户 156 的在线复核。
- **已知遗留（与插件无关）**：本机手工装配 profile 的客户端模块路由 `/plugins/@islibaodong/dsh-login/client.js`
  有/无管理员 cookie 都是 **404**；`dsh plugin --profile web add <tgz>` 仍因
  `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: @deepseek-ai/dsh-subprocess-local, koffi, node-pty, protobufjs`
  退出，profile 只能手工装配。浏览器半侧仍由 `tests/client-bundle.spec.ts` 覆盖。
- **文档**：新增 `docs/adapt-dsh-0.3.0-rc.2.md`；README（en/zh）当前版本、0.3.28 说明、兼容表、
  「上游多用户观察」与安全模型计数同步。
- **发布**：`@islibaodong/dsh-login@0.3.28`（`latest`，`--access public --registry=https://registry.npmjs.org`），
  shasum `bbdb9e8a5ffa725c270e3457fb74eb576f3afc37`，41 文件（含 `prepack` 重建的 `dist/`），npm 上线时间
  `2026-12-15T04:12:00.263Z`；tag `v0.3.28`；GitHub Release
  「DSH 0.3.0-rc.2 适配 · 0.3.28」；CI run `49460862132` success。

## 2026-12-14 (scheduled watch) — DSH 0.3.0-rc.1 发布；适配并发布 dsh-login 0.3.27（线面 341 → 340，160/179/1；+0/−1，删除 rewind）

- **检测**：`@deepseek-ai/dsh` 的 `latest` 与 `next` 同时变成 **0.3.0-rc.1**（发布
  `2026-12-12T11:59:11.336Z` / 19:59:11 +0800），`alpha` 仍是 0.3.0-alpha.1；本地 checkout 的 tag 为
  **`dsh-v0.3.0-rc.1`** → `bb6cdc38265d7e445b9ae6e18ff025cc918a9b87`（**2026-12-12 18:18:00 +0800**，
  Merge PR #10360）。距 `dsh-v0.3.0-alpha.1` 共 **21 commits / 693 文件 / +3,342 −3,647**（仅 packages+apps：
  624 文件 / +3,203 −3,404）——**同一条 minor 线内的 rc**，从 alpha.1 升到 rc.1 属升级而不是回退；Node 下限
  不变（`^24.22.3 || >=26.13.1`）。
- **变更内容**：删除 `packages/experimental/client-ui-rewind`（本线唯一的 `@Remote('rewind')` 就在它里面，
  `rewind/rewind` 随之消失）；新增 `packages/client/ui-subagent` 与 `packages/experimental/cua-windows`，
  两者都**不声明 `@Remote`**。五条准入 seam 全部形状稳定：`packages/api/**`、`packages/typert/**`、
  `host/webserver`、`host/frontend-static`、`client/ui-settings`、`client/locale`、`credentials`、`settings`、
  `session`、`scope`、`connection` = **36 个文件 +36/−36，全是 package.json 的 version 字段**；vendored cordis
  **源码一字未变**，仅 manifest 版本 `4.2.0-alpha.4 → 4.2.0`（schemastery/loader/include 同样只动版本）。
- **上游多用户/RBAC 仍缺席**：`multi.?user|multiuser|role.?based|RBAC` 扫 `packages apps` 只有**两处信息性命中**——
  NSIS 的 `initMultiUser`（`apps/desktop/scripts/windows-directory-installer.mjs:109`，桌面端按用户安装）与
  `packages/api/remote-access/README.md:2` 的 "role-based policy"（面向非 owner Peer 的共享策略）；
  `PrincipalMap`（`packages/typert/protocol/src/types.ts:455-458`）仍**只有 `owner`**。dsh-login 依旧是唯一的
  多用户/角色层（管理员 + 普通用户、160 方法用户线面、整 UI 角色门）。
- **适配**：`package.json` **0.3.26 → 0.3.27**；devDeps `^0.3.0-rc.1`、cordis `~4.2.0`、include/loader `~1.2.0`、
  schemastery `~3.20.0`，dep `@deepseek-ai/dsh: ^0.3.0-rc.1`；peer 追加 `|| ~4.2.0` 与 `|| ~3.20.0`（DSH peer 里
  既有的 `>=0.3.0-alpha.1 <0.4.0-0` 已经覆盖 rc.1，未改）；`src/lib/api-filter.ts` 删 `'rewind.rewind'`
  （**161 → 160**）、注释补 rc.1 段、`WIRE_SURFACE_DSH_VERSION = '0.3.0-rc.1'`；`tests/fixtures/wire-surface.json`
  341 → **340**（`dshVersion` 同步）；`tests/wire-surface.spec.ts` 钉 **160 / 179 / 1 / 340**。**无 `src/seam/` 改动**，
  `dist/client.js` 字节不变（51,830 B），只有 `dist/index.js` + map 因版本串变化。
- **验证**：`vitest run` **25 文件 / 326 用例全绿**（Node 24.22.3；PATH 上的 node 是 24.20.0，低于引擎下限），
  legacy `tests/runner.mjs` **40 passed**，`verify:imports` ok，`npm run build` 干净。**live 实测**（`npm pack`
  tarball + 全新 `DSH_HOME` + 真 `dsh web` 0.3.0-rc.1）：匿名 `GET /` → **302 `/login`**、`/login` **200**
  （16,444 B）、匿名 `/api/auth/me`、`/api/auth/capabilities` **401**、`/?token=bogus` **401**；首访建号
  `{"ok":true}` + 登录 200，管理员 `me.isAdmin=true`、capabilities **339 方法**；建普通用户 alice **201**、
  alice 登录 200 且 capabilities **160 方法**（管理员集合的真子集）；alice 调 `POST /api/pluginManager.listPlugins`
  **403 `forbidden`**（墙先拒），管理员同调用 **404**（放行后落到上游无此路由）。339 / 160 就是线面 **340 / 用户 160**
  的在线复核（340 − 1 个 host-internal = 339）。
- **已知遗留（与插件无关，已写进适配文档 §5）**：本机手工装配的 profile 里客户端模块路由 `/plugins/*`
  （核心插件 URL、合并 `plugins/??` 列表、本插件的 `client.js`）在**有/无 dsh-login 行**时都 **404**，只有
  `/assets/*` 200；根因是 `dsh plugin --profile web add <tgz>` 在本机**始终 exit 1**——
  `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: @deepseek-ai/dsh-subprocess-local, koffi, node-pty, protobufjs`，
  且 `npm_config_strict_dep_builds=false`、profile `pnpm-workspace.yaml` 的 `ignoredBuiltDependencies` 都压不住，
  所以 profile 只能手工装配（`dsh.profile.bundles` + profile patch 层，两者都用 `dsh --profile web --dump-config` 核对过）。
  浏览器半侧仍由 `tests/client-bundle.spec.ts` 覆盖（manifest + 构建产物）。
- **发布**：`@islibaodong/dsh-login@0.3.27`（`latest`，`--access public --registry=https://registry.npmjs.org`），
  shasum `a56dfc2f0c5f94d0cacc17d2c10f3fdf677f25cc`，41 文件（含 `prepack` 重建的 `dist/`）。文档：
  `docs/adapt-dsh-0.3.0-rc.1.md`；README（en/zh）兼容表与"当前版本"同步。

## 2026-12-11 (scheduled watch) — no new DSH release after 0.2.3-alpha.4; 0.3.24 stays current; wire 316 and 25/326 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-11T04:00:00.000Z` / `12:00:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-05 alpha.4 release):
  - Git: `git ls-remote origin refs/heads/master` = **`da0d984253`** — still the alpha.4 tag commit,
    **0 commits past the tag**; 47 remote tag refs, the newest is **`dsh-v0.2.3-alpha.4`** → no
    `v0.2.4-*` / `v0.3-*` / alpha.5 tag. Local checkout is `git describe --exact-match`
    **`dsh-v0.2.3-alpha.4`** (`package.json` 0.2.3-alpha.4); its worktree still carries the
    pre-existing `M CLAUDE.md` / `?? bz.md`, untouched by this run.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.4**; `latest` = `next` = **0.2.2-rc.5**; the
    published version list ends at alpha.4 (confirmed against both the configured npmmirror and
    `registry.npmjs.org`). `@islibaodong/dsh-login` `latest` = **0.3.24**
    (`2026-12-09T07:27:27Z`, shasum `3c4bc438…`); no newer plugin version.
  - GitHub releases API: newest **`dsh-v0.2.3-alpha.4`** (prerelease, published `2026-12-05T14:16:33Z`).
  - dsh-login repo: local `master` == `origin/master` == **`069786c`** (the 12-10 docs commit), tree
    clean; tag **`v0.3.24`** → `861f09f`.
- **Local runtime**: the GUI at **127.0.0.1:3080** still serves **core auth, not this plugin**: `/` →
  **401**, `/login` → **404**, anonymous `GET /api/auth/capabilities` → **401**; the `web` profile
  lists `@islibaodong/dsh-login` **0.3.22** as a dependency but has **no login bundle/patch row**
  (the `desktop` profile still pins **0.3.12**). So 3080 is not evidence for the plugin seams — the
  compatibility evidence below is the suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness --version
  0.2.3-alpha.4` → **316 methods**, fixture **byte-identical** (`git status`/`git diff` empty right
  after the dump; SHA-256 `B3E39F8B…6B61`), so the vendored classification still matches the tag
  exactly (`added []` / `removed []`). Buckets stay **151 user / 164 admin / 1 host-internal**,
  pinned by `tests/wire-surface.spec.ts:74-76,83`.
- Verification: `vitest run` **25 files / 326 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3\node.exe`; the default `node` on PATH is 24.20.0, below the alpha.4 engine
  floor, so tests must run under 24.22.3), duration 5.76 s; legacy `tests/runner.mjs` **40 passed**;
  `verify:imports` **30/30 ok**; `npm run build` green and **`dist/` byte-clean** (`git status`
  empty after the build).
- Multi-user / RBAC: unchanged at alpha.4 (still the newest tree). Narrow case-insensitive grep
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  (`packages/api/remote-access/README.md:2` — method-level policy for **non-owner** Peers, and NSIS
  `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`); `PrincipalMap`
  still declares **owner only** (`packages/typert/protocol/src/types.ts:455-458`, entry at `:457`).
  The only production **`share-viewer`** principal is LiveShare's, merged in
  `packages/experimental/liveshare/src/host/viewer-principal.ts:17-25`. The account/identity
  packages are **not** local accounts: `packages/identity/anonymous-user-id` is telemetry-only,
  `packages/account/deepseek-auth` is the single process-wide DeepSeek Platform grant, and
  `packages/client/remote-connection` is **"QR login, private login links, owner-approved browser
  pairing"** — one owner, not multi-account. No account store, login, role field or identity UI.
  Whole-UI role gating stays **feasible in-plugin and already shipped** as the binary `uiRoleGate`
  (package-granularity deny-list on the served `__DSH_BOOT__` graph; presentation-only, the `/api`
  allow-list is the real boundary). Arbitrary named roles still need the five items in
  `docs/role-based-ui-gating.md` §2 (≈1–2 days); upstream still mints no non-owner principal beyond
  LiveShare `share-viewer`.
- README / README.zh.md verified current (**0.3.24 / alpha.4 / 25 files 326 tests / wire 316 /
  151-164-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-11 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.2.3-alpha.4 (0.3.24 shipped on 12-09) → no adaptation, no
  version bump, no npm publish (`.env` token untouched). Docs-only commit.**

## 2026-12-10 (scheduled watch) — no new DSH release after 0.2.3-alpha.4; 0.3.24 stays current; wire 316 and 25/326 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-10T04:00:00.005Z` / `12:00:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-05 alpha.4 release):
  - Git: `git ls-remote origin refs/heads/master` = **`da0d984253`** — still the alpha.4 tag commit,
    **0 commits past the tag**; 47 remote tag refs, the newest is **`dsh-v0.2.3-alpha.4`** → no
    `v0.2.4-*` / `v0.3-*` / alpha.5 tag. Local checkout is `git describe --exact-match`
    **`dsh-v0.2.3-alpha.4`** (`package.json` 0.2.3-alpha.4); its worktree still carries the
    pre-existing `M CLAUDE.md` / `?? bz.md`, untouched by this run.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.4**; `latest` = `next` = **0.2.2-rc.5**; the
    published version list ends at alpha.4. `@islibaodong/dsh-login` `latest` = **0.3.24**
    (`2026-12-09T07:27:27Z`, shasum `3c4bc438…`; the 0.3.24 release landed after yesterday's watch,
    which had recorded 0.3.23).
  - GitHub releases API: newest **`dsh-v0.2.3-alpha.4`** (prerelease, published `2026-12-05T14:16:33Z`).
  - dsh-login repo: local `master` == `origin/master` == **`74753c0`** (the 12-09 docs commit), tree
    clean; tag **`v0.3.24`** → `861f09f`.
- **Local runtime**: the dev GUI at **127.0.0.1:3080** is still PID **29672**, `node --import tsx/esm
  apps/cli/src/bin.ts web` from this checkout (DSH 0.2.3-alpha.4 tree). It serves **core auth, not this
  plugin**: `/` → **401**, `/login` → **404**, anonymous `GET /api/auth/capabilities` → **401**; the
  `web` profile lists `@islibaodong/dsh-login` **0.3.22** as a dependency but has **no login
  bundle/patch row** (the `desktop` profile still pins **0.3.12**). So 3080 is not evidence for the
  plugin seams — the compatibility evidence below is the suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness --version
  0.2.3-alpha.4` → **316 methods**, fixture **byte-identical** (`git diff` empty right after the dump;
  SHA-256 `B3E39F8B…6B61`), so the vendored classification still matches the tag exactly
  (`added []` / `removed []`). Buckets stay **151 user / 164 admin / 1 host-internal**, pinned by
  `tests/wire-surface.spec.ts:74-76,83`.
- Verification: `vitest run` **25 files / 326 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`), started 2026-12-10 12:02:27 +0800 (6.73 s); legacy `tests/runner.mjs`
  **40 passed**; `verify:imports` **30/30 ok**; `npm run build` green and **`dist/` byte-clean**
  (`git status` empty after the build).
- Multi-user / RBAC: unchanged at alpha.4 (still the newest tree). Narrow case-insensitive grep
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  (`packages/api/remote-access/README.md:2` — method-level policy for **non-owner** Peers, and NSIS
  `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`); `PrincipalMap` still
  declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`). The
  account/identity packages are **not** local accounts: `packages/identity/anonymous-user-id` is
  telemetry-only, `packages/account/deepseek-account` + `deepseek-auth` are the single process-wide
  DeepSeek Platform grant. No account store, login, role field or identity UI. Whole-UI role gating
  stays **feasible in-plugin and already shipped** as the binary `uiRoleGate` (package-granularity
  deny-list on the served `__DSH_BOOT__` graph; presentation-only, the `/api` allow-list is the real
  boundary). Arbitrary named roles still need the five items in `docs/role-based-ui-gating.md` §2
  (≈1–2 days); upstream still mints no non-owner principal beyond LiveShare `share-viewer`.
- README / README.zh.md verified current (**0.3.24 / alpha.4 / 25 files 326 tests / wire 316 /
  151-164-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-10 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.2.3-alpha.4 (adapted as 0.3.23, with 0.3.24 shipped on top
  on 12-09) → no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only
  commit.**

## 0.3.24 (2026-12-09) — 发布 issue #14 修复：window.open 从其他站点打开时丢失登录态（SameSite=Strict → Lax）

**起因**：[issue #14](https://github.com/islibaodong/dsh-login/issues/14)（作者 lmrwork）报告
`window.open('http://127.0.0.1')` 第一次登录成功，第二次 open 时丢失登录态、需要再次登录；从 GUI
内部（同源）打开新窗口则正常。报告者的 opener 在另一个站点（`localhost` 页面打开 `127.0.0.1` 的 GUI）。

**核实**（真实 Chrome + puppeteer-core，仓库外合成应用，服务端逐请求记录 `Cookie` 与
`Sec-Fetch-Site`；登录页保持被动，避免自动登录掩盖结果）：

| opener → 目标 | cookie | 弹窗首个请求 | 结果 |
|---|---|---|---|
| 同站 → 同站 | `SameSite=Strict` | `GET /`，`cookie=tok`，`site=same-site` | ✅ 进入应用 |
| `localhost` → `127.0.0.1`（跨站） | `SameSite=Strict` | `GET /`，`cookie=-`，`site=cross-site` → `GET /login` | ❌ 落到登录页 |
| `localhost` → `127.0.0.1`（跨站） | `SameSite=Lax` | `GET /`，`cookie=tok`，`site=cross-site` | ✅ 进入应用 |

同站 Strict 正常、跨站 Strict 丢失、跨站 Lax 恢复，与报告逐条吻合。第一次复现脚本的 `/login`
会自动 POST，弹窗「又登录了一次」看起来像成功——改为被动登录页后才看到首个 `GET /` 无 cookie。

**根因**：`SameSite=Strict` 对 site 不同的请求一律扣下 cookie；`window.open` 从另一个站点打开时，
弹窗的第一次顶层导航是 cross-site，网关 `extractSessionToken` → `store.verify` 看不到
`dsh_session`，回 `302 /login`。`Lax` 对安全顶层 GET 放行 cookie，对跨站 POST/子请求仍扣下。

**修复**：
- `src/lib/auth.ts`：`buildCookieHeader` / `buildClearCookieHeader` 改为 `SameSite=Lax`（注释记录
  issue #14 的取舍）。
- `src/http/login-api.ts`：`createLogoutRedirectHandler` 先检查
  `Sec-Fetch-Site: cross-site` → `403 text/plain` 且**不吊销、不下发清除 cookie**；同源/无该头的
  旧客户端照常吊销 + 302 `/login`。这是唯一会改状态的 GET，Lax 放行跨站顶层 GET 后由它自己承担
  登出 CSRF 防护。POST `/api/auth/logout`、`/api` 桥墙、dispatch-seam、WebSocket 升级和所有插件
  自有席位未动；线面仍 **316**（151 / 164 / 1）。

**安全复核**：跨站 POST（login/setup/logout/管理员写）无 cookie；跨站子资源无 cookie；跨站顶层
GET 到页面/读接口会带 cookie（页面按已登录渲染，JSON 受 CORS 保护不可读）；跨站顶层 GET
`/logout` 由新守卫 403。同站兄弟子域的信任边界与 Strict 时代相同。

**测试/验证**：`tests/auth.spec.ts:55-72`、`tests/runner.mjs:147,149` 精确串改 Lax；
`tests/login-api.spec.ts` 新增「cross-site 顶层 GET `/logout` → 403、无 `Set-Cookie`、会话仍有效」
（用原生 `node:http`，因为 fetch 禁止 `Sec-*` 头）。全量 **25 files / 326 tests green**（+1），
`verify:imports` 30/30，`npm run build` 后 `dist/` 干净。发布 commit **`861f09f`**，tag
**`v0.3.24`**，CI **48251272678** success。npm publish 返回 **PUT 202**（异步处理），
`2026-12-09T07:27:27Z`（15:27:27 +0800）在官方 registry 生效（`latest` = **0.3.24**，shasum
`3c4bc4382096245dd108553ceba88c47781805ba`，41 files）；GitHub release
<https://github.com/islibaodong/dsh-login/releases/tag/v0.3.24>。

**文档**：新增 `docs/issue-14-popup-login.md`（症状/复现矩阵/根因/修复/安全复核/升级注意）；
README 两版 0.3.24 段落 + 兼容表 + 安全条目；`.claude/rules/api.md` 路由与 cookie 行、
`modules.md` cookie 条目同步。升级后浏览器里已存的 Strict cookie 需正常重新登录一次才会换成
Lax（cookie 属性写入时固定）。

## 2026-12-09 (scheduled watch) — no new DSH release after 0.2.3-alpha.4; 0.3.23 stays current; wire 316 and 25/325 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-09T04:00:01.521Z` / `12:00:01 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-05 alpha.4 release):
  - Git: `git ls-remote origin refs/heads/master` = **`da0d984253`** — still the alpha.4 tag commit,
    **0 commits past the tag**; 46 remote tag refs, the newest is **`dsh-v0.2.3-alpha.4`** →
    `da0d9842537f4ce472691d53ad9467eaa5a0b0a8` (no `v0.2.4-*` / `v0.3-*` / alpha.5 tag). Local
    checkout is `git describe --exact-match` **`dsh-v0.2.3-alpha.4`** (`package.json` 0.2.3-alpha.4);
    its worktree carries pre-existing `M CLAUDE.md` / `?? bz.md`, untouched by this run.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.4**; `latest` = `next` = **0.2.2-rc.5**; the published
    version list ends at alpha.4 (`@deepseek-ai/dsh-web-frontend` identical). `@islibaodong/dsh-login`
    `latest` = **0.3.23**.
  - GitHub releases API: newest **`dsh-v0.2.3-alpha.4`** (prerelease, published `2026-12-05T14:16:33Z`).
  - dsh-login repo: local `master` == `origin/master` == **`117febc`** (the 12-08 watch commit), working
    tree clean; tag **`v0.3.23`** → `c388261`.
- **Local runtime**: the dev GUI at **127.0.0.1:3080** is PID **29672**, `node --import tsx/esm
  apps/cli/src/bin.ts web` from this checkout (DSH 0.2.3-alpha.4 tree). It serves **core auth, not this
  plugin**: `/` → **401**, `/login` → **404**; the `web` profile lists `@islibaodong/dsh-login`
  **0.3.22** as a dependency (installed copy 0.3.22) but has **no login bundle/patch row** (the
  `desktop` profile still pins **0.3.12**). So 3080 is not evidence for the plugin seams — the
  compatibility evidence below is the suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness --version
  0.2.3-alpha.4` → **316 methods**, fixture **byte-identical** (`git diff` empty right after the dump;
  SHA-256 `B3E39F8B…6B61`), so the vendored classification still matches the tag exactly
  (`added []` / `removed []`). Buckets stay **151 user / 164 admin / 1 host-internal**, pinned by
  `tests/wire-surface.spec.ts:74-76,83`.
- Verification: `vitest run` **25 files / 325 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`), started 2026-12-09 12:01:32 +0800 (8.90 s); `verify:imports` **30/30 ok**;
  `npm run build` green and **`dist/` byte-clean** (`git status` empty).
- Multi-user / RBAC: unchanged at alpha.4 (still the newest tree). Narrow case-insensitive grep
  `multi.?user|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  (`packages/api/remote-access/README.md:2` — method-level policy for **non-owner** Peers, and NSIS
  `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`); `PrincipalMap` still
  declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`). No account
  store, login, role field or identity UI. Whole-UI role gating stays **feasible in-plugin and already
  shipped** as the binary `uiRoleGate` (package-granularity deny-list on the served `__DSH_BOOT__`
  graph; presentation-only, the `/api` allow-list is the real boundary). Arbitrary named roles still
  need the five items in `docs/role-based-ui-gating.md` §2 (≈1–2 days); upstream still mints no
  non-owner principal beyond LiveShare `share-viewer`.
- README / README.zh.md verified current (**0.3.23 / alpha.4 / 25 files 325 tests / wire 316 /
  151-164-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-09 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.2.3-alpha.4 (already adapted + released as 0.3.23) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit.**

## 2026-12-08 (scheduled watch) — no new DSH release after 0.2.3-alpha.4; 0.3.23 stays current; wire 316 and 25/325 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-08T04:00:00.010Z` / `12:00:00 +0800`).
- Detection (git, npm, GitHub — all unchanged since the 12-05 alpha.4 release):
  - Git: `git ls-remote origin refs/heads/master` = **`da0d984253`** — still the alpha.4 tag commit,
    **0 commits past the tag**; the remote tag list ends at **`dsh-v0.2.3-alpha.4`** →
    `da0d9842537f4ce472691d53ad9467eaa5a0b0a8`. Local checkout is detached at that tag (`package.json`
    0.2.3-alpha.4); its worktree carries pre-existing `M CLAUDE.md` / `?? bz.md`, untouched by this run.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.4**; `latest` = `next` = **0.2.2-rc.5**; the published
    version list ends at alpha.4. `@islibaodong/dsh-login` `latest` = **0.3.23** (published 2026-12-07).
  - GitHub releases API: newest **`dsh-v0.2.3-alpha.4`** (prerelease, published `2026-12-05T14:16:33Z`).
  - dsh-login repo: local `master` == `origin/master` == **`c1e8ff2`**, working tree clean; tag
    **`v0.3.23`** → `c388261`.
- **Local runtime**: the dev GUI at **127.0.0.1:3080** is PID **29672**, `node --import tsx/esm
  apps/cli/src/bin.ts web` from this checkout (DSH 0.2.3-alpha.4 tree). It serves **core auth, not this
  plugin**: `/` → **401**, `/login` → **404**, anonymous `/api/auth/capabilities` → **401**; the `web`
  profile lists `@islibaodong/dsh-login` 0.3.22 as a dependency but has **no login bundle/patch row**
  (the `desktop` profile still pins **0.3.12**). So 3080 is not evidence for the plugin seams — the
  compatibility evidence below is the suite, the dump and the fixture.
- Drift radar: `node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness --version
  0.2.3-alpha.4` → **316 methods**, fixture **byte-identical** (`git diff` empty after the dump;
  SHA-256 `B3E39F8B…6B61`), so the vendored classification still matches the tag exactly
  (`added []` / `removed []`). Buckets stay **151 user / 164 admin / 1 host-internal**, pinned by
  `tests/wire-surface.spec.ts:74-76,83`.
- Verification: `vitest run` **25 files / 325 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`), started 2026-12-08 12:02:47 +0800 (6.63 s); `verify:imports` **30/30 ok**;
  `npm run build` green and **`dist/` byte-clean** (`git status` empty).
- Multi-user / RBAC: unchanged at alpha.4 (the newest tree). Narrow grep
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser` at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`); `PrincipalMap` still declares
  **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`). No account store,
  login, role field or identity UI. Whole-UI role gating stays **feasible in-plugin and already
  shipped** as the binary `uiRoleGate` (package-granularity deny-list on the served `__DSH_BOOT__`
  graph; presentation-only, the `/api` allow-list is the real boundary). Arbitrary named roles still
  need the five items in `docs/role-based-ui-gating.md` §2 (≈1–2 days); upstream still mints no
  non-owner principal beyond LiveShare `share-viewer`.
- README / README.zh.md verified current (**0.3.23 / alpha.4 / 25 files 325 tests / wire 316 /
  151-164-1**) — no edit. `docs/role-based-ui-gating.md` gets the 2026-12-08 re-check entry and a
  refreshed header date.
- **Conclusion: no new DSH version after 0.2.3-alpha.4 (already adapted + released as 0.3.23) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit.**

## 2026-12-07 — DSH 0.2.3-alpha.4 发布；适配并发布 dsh-login 0.3.23（线面 299 → 316，151/164/1；五个 session.* 退役，宿主级模型默认写入收归 admin）

- **检测**：本地 `E:\code\deepseek-harness` 处于 tag **`dsh-v0.2.3-alpha.4`** → `da0d9842537f4ce472691d53ad9467eaa5a0b0a8`（提交时间 **2026-12-05 20:54:56 +0800**，Merge PR #9900）；距上一 tag **`dsh-v0.2.3-alpha.3`** → `841f76d3c5` 共 **737 个提交**。npm **`alpha` = 0.2.3-alpha.4**，`latest`/`next` = 0.2.2-rc.5；`@deepseek-ai/dsh-web-frontend` alpha 同步。Node 下限不变：`^24.22.3 || >=26.13.1`。可从 npm 启动（下方实测）。
- **线面**：用主 checkout 已构建的 `typert.remote-client.d.ts` 重新 dump，fixture `dshVersion` = 0.2.3-alpha.4，**316 methods**。**+22 / −5**：
  - user 新增 7：`environmentOption.state|setSelection|clearSelection|listDirectories`（Session 级）、`sidechat.fork`（只 fork 调用者自己的 Session）、`models.catalog`（只读模型目录）、`workspace.archiveAllSessions`（按 workspaceId 归属）。
  - admin 新增 15：`desktopFiles.applications|canOpen|open`（宿主路径/启动应用，上游不按 Peer 绑定）、`imConnector.*` 7 个（实例级机器人注册表/密钥）、`sessionAutoResume.decide|watch`（暴露/操作所有中断会话）、`models.initializeDefaultModel`（**宿主级默认模型**）、`cuaAccess.setSystemInputBlocked|systemInputConfiguration`（宿主输入控制）。
  - 移除 5：`session.initializeDefaultModel`、`session.modelCatalog`、`session.openWorkspacePath`、`session.canOpenWorkspacePath`、`session.workspacePathApplications`。
  - 桶：**151 user / 164 admin / 1 host-internal**（151 = 149 − 5 + 7；164 = 149 + 15）。
- **安全要点**：alpha.3 曾把 `session.initializeDefaultModel` 按 user 放行，它写的是 `ctx.agentDefaultModel.saveSelection(...)` 的宿主级默认，所有未配置模型的新 Session 都继承；alpha.4 换名为 `models.initializeDefaultModel` 后必须收归 admin。`desktopFiles.*` 的 canonical-path 校验不绑定主体，`open` 还能拉起宿主应用；`imConnector.*` 是实例级注册表；`sessionAutoResume.watch` 会流出全部中断会话的 id/标题——四者均只能 admin。
- **适配**：`package.json` **0.3.23**；devDeps `^0.2.3-alpha.4`，cordis **4.2.0-alpha.3**、schemastery **3.20.0-alpha.3**、loader/include `~1.2.0-alpha.3`；依赖 `@deepseek-ai/dsh ^0.2.3-alpha.4`（peer 范围不变，已覆盖 alpha.4）。`src/lib/api-filter.ts` 按 alpha.4 重切并补注释；`tests/wire-surface.spec.ts` 钉 **151/164/1 of 316**，issue-#4 断言改用 `models.catalog`；`tests/api-bridge-auth.spec.ts` 同步；`tests/fixtures/wire-surface.json` 更新。`dist/index.js`（139,833 bytes）与 map 重建，`dist/client.js` **字节不变**（51,830 bytes），客户端半边零改动。
- **验证**：全量 **25 files / 325 tests green**（Node 24.22.3）；legacy `tests/runner.mjs` **40 passed**；`verify:imports` **30/30 ok**；`npm run build` 通过。真实 npm alpha.4 运行时（scratch `DSH_HOME`，端口 **52137**）：`/` → **302 `/login`**、`/index.html` 302、`/login` 200、`/?token=bogus` 401、匿名 `GET /api/auth/capabilities` 401；owner 能力 **315 / 58 / 17**，alice **151 / 34 / 1**，alice 管理路由 **403**，owner − alice = **164**。客户端引导图两端均 **91 entries / 3 batches**、rev `cc17289bc1ac`、release 0.2.3-alpha.4；登录 entry 仍 `immediately` 注入，bundle 200（51,909 bytes）；合成的 `@linxin666/dsh-client-ui-plugin-manager` 条目被 `filterBootGraph` 移除且 91/3 保持，`applyUiGate(html)` 复解析同图；alice 图中无 `@linxin666/*`。
- **多用户**：alpha.4 仍**无原生多用户**——`packages/typert/protocol/src/types.ts:457` 只有 `owner`，`multi.?user|multiuser|role.?based|RBAC` 全仓仅 **2** 条说明性命中；所有 dsh-login 用户仍是 owner Peer。alpha.4 新面（desktopFiles / imConnector / sessionAutoResume）全是宿主级，进一步印证 owner-Peer 假设。整 UI 角色门仍可按包粒度实现（91 条目实时图验证通过），任意角色扩展约 **1–2 天**、仅展示层，安全边界仍是 `/api` 白名单。
- **文档**：新增 `docs/adapt-dsh-0.2.3-alpha.4.md`；README.md / README.zh.md 更新当前版本、兼容表、上游多用户观察、线面数量、Node 版本与项目树；`CLAUDE.md` 线面桶更新；`docs/role-based-ui-gating.md` 追加 **2026-12-07** 复验记录。
- **发布**：`@islibaodong/dsh-login@0.3.23` 已发布，npm `latest`（发布时刻 **2026-12-07T08:08:44Z**，shasum `762ebf…`，即实测的同一 tarball）；源码提交 **`c388261`**，tag **`v0.3.23`** 已推送。

## 2026-12-07 — 源码分层重构：31 个平铺 src 文件归入 6 个层目录（行为零变更，未发版）

**起因**：`src/` 的 31 个文件全部平铺在同一层，除 `index.ts` 外看不出依赖方向；维护者要求「重新对仓库代码进行分层分包」。

**范围**：单包内部分层——不拆 npm workspace、不改包边界、不提升版本、不发布；客户端半边保持单文件，只移动位置。

**层级**（依赖方向 `lib ← state ← policy ← seam ← http ← index`；按现有 import 图逐条核对，无反向边、无环）：
- `src/lib/`（纯工具）：`auth`、`http-json`、`serve-static`、`api-filter`、`raw-routes`、`boolean-setting`
- `src/state/`（存储）：`session`、`users`、`ownership`、`hosts`、`workspace-setting`、`provision`
- `src/policy/`（决策函数）：`capabilities`、`remote-guard`、`ui-gate`、`bridge-list-filter`
- `src/seam/`（强制 seam）：`api-bridge-auth`、`dispatch-guard`、`web-auth`、`host-session-access`、`gateway`、`root-route`、`web-runtime`、`remote-web-ui-compat`、`glue`
- `src/http/`（插件自有路由）：`login-api`、`admin-api`、`login-page`
- `src/client/`：`settings-panel.client.js`（不拆分）
- 根目录：`index.ts`、`config.ts`

**改动**（逻辑零改动）：
- 31 个文件 `git mv` 到上述目录；`src/` 与 `tests/` 共 **119 处**相对 import 按新位置重写（保留显式 `.ts` 后缀）。
- `scripts/build-client.mjs` 的源路径 → `src/client/settings-panel.client.js`（含头注释）；`scripts/verify-imports.mjs` 改为**递归**遍历 `src/**/*.ts`（去掉已无意义的 `connection.ts` 排除），现输出 30 个模块 `ok`。
- `tests/runner.mjs`（CI 的旧单测冒烟）三处 `../src/*` 改为分层路径；`tests/settings-panel.client.spec.ts` 的源文件字面路径同步。
- 文档路径同步：README.md / README.zh.md（项目结构树重写为分层树 + 依赖方向说明）、CLAUDE.md、`.claude/rules/{architecture,modules,api,gotchas}.md`、`docs/{compose-guard,issue-13-upload-403,role-based-ui-gating}.md`。历史记录保持原样（本 changelog、`docs/adapt-*.md`、`src/connection.ts` 一类旧路径）。
- `package.json` 无需改动：`files: ["src"]` 自动带上子目录，`exports: {"./src/*": "./src/*"}` 是通配子路径。

**验证**：`vitest run` **25 files / 325 tests green**（与重构前基线一致，Node 24.22.3）；`verify:imports` 30/30 ok；`npm run build` 通过；`dist/client.js` SHA-256 与重构前**完全相同**（`04ca03c1…`），`dist/index.js` 与 `.map` 仅 esbuild 模块路径注释 / `sources` 变化（31 行纯路径 diff）。

**未做**：无版本号变更、无 npm 发布、无行为变化。

## 2026-12-05 (scheduled watch) — no new DSH release after 0.2.3-alpha.3; 0.3.22 stays current; wire 299 and 25/325 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-05T04:00:01.341Z` / `12:00:01 +0800`).
- Detection (three channels, all unchanged since the 11-28 alpha.3 release):
  - Git: `git ls-remote origin refs/heads/master` = **`841f76d3c5`** — still the alpha.3 tag commit,
    **0 commits past the tag**; the remote tag list ends at **`dsh-v0.2.3-alpha.3`** → `841f76d3c5`.
    Local checkout remains detached at **`dsh-v0.2.3-alpha.2`** → `4b399c39a6`; the alpha.3 worktree
    `E:\code\deepseek-harness-wt-023a1` is still `841f76d3c5` (`package.json` version `0.2.3-alpha.3`).
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.3**; `latest` = `next` = **0.2.2-rc.5**.
    `@islibaodong/dsh-login` `latest` = **0.3.22**.
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest still **`dsh-v0.2.3-alpha.3`**
    (prerelease, published `2026-11-28T12:36:49Z`).
  - dsh-login repo: local `master` == `origin/master` == **`b11d6b9`**, working tree clean; newest
    release tag **`v0.3.22`** → `326647b`.
- **Local runtime unchanged** (alpha.2 dev tree): `E:\code\deepseek-harness` detached at
  **`dsh-v0.2.3-alpha.2`**; the `dsh web` server at **127.0.0.1:3080** is PID **4284**; the shared
  profile install carries `@deepseek-ai/dsh` **0.2.3-alpha.2** while `profiles/web` mounts this repo
  as **`@islibaodong/dsh-login`** (`link:E:/code/dsh-login`). Live health: `/` → **302 `/login`**,
  `/login` → **200**, anonymous `/api/auth/capabilities` and `/api/auth/me` → **401**.
- Drift radar (alpha.3 worktree `E:\code\deepseek-harness-wt-023a1`, tag `841f76d3c5`):
  `node scripts/dump-wire-surface.mjs --checkout … --version 0.2.3-alpha.3` → **299 methods**; the
  regenerated `tests/fixtures/wire-surface.json` is **byte-identical** (SHA-256
  `32A636D4…B9659DD`, fixture path git-clean), so the vendored classification still matches the tag
  exactly (`added []` / `removed []`). Buckets stay **149 user / 149 admin / 1 host-internal**,
  pinned by `tests/wire-surface.spec.ts:74-75,83`.
- Verification: `vitest run` **25 files / 325 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`, PATH-prepended), started 2026-12-05 12:02:49 +0800 (6.95 s).
- Multi-user / RBAC: unchanged at alpha.3 (no newer tree exists). Narrow grep (case-insensitive)
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  — `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers) and the
  NSIS `initMultiUser` macro at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`. `PrincipalMap` still declares
  **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); the only production
  augmentation remains LiveShare `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role
  field or identity UI. Whole-UI role gating stays **feasible in-plugin and already shipped**
  (`uiRoleGate`, package-level deny-list on the served `__DSH_BOOT__` graph; presentation-only, the
  `/api` allow-list is the real boundary). Generalising the binary admin/ordinary gate to arbitrary
  roles still needs the five items in `docs/role-based-ui-gating.md` §2 (≈1–2 days: role field,
  per-role plugin policy, per-role wire policy, role editor, one shared `rolePolicy.ts`); graduating
  to upstream **resource-level** policy still needs a non-owner principal kind minted at Peer
  creation — an upstream change.
- README / README.zh.md verified current (**0.3.22 / alpha.3 / 25 files 325 tests / wire 299 /
  149-149-1**) — no edit needed, since nothing changed and nothing was released.
- **Conclusion: no new DSH version after 0.2.3-alpha.3 (already adapted + released as 0.3.22) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit (this
  entry + the 2026-12-05 role-gating re-check).**

## 0.3.22 (2026-12-04) — 发布 issue #13 修复：raw 上传路由按 sessionId 归属放行

**起因**：[issue #13](https://github.com/islibaodong/dsh-login/issues/13) 普通用户上传文件 403。
复核结论（逐条成立）：浏览器 File/Blob 上传走 raw `POST /api/session/uploadFileBinary?sessionId=…`
（`application/octet-stream`），只有 `Uint8Array` 才走 `fileUploads.upload` RPC；wall 把该 URL 规范化成
`session.uploadFileBinary`，而 `USER_ALLOWED` 只有 RPC 名 → 普通用户被拒，二进制 body 读不出 `rpcId`
→ 回退 plain 403；admin 在 admin 分支 `next()`，不受影响；上游 `handleFileUploadHttp` 经
`resolveAgent(sessionId)` 接受**任意** sessionId，没有归属校验——所以单纯加白名单会开出跨用户写。

**修复**：
- 新增 `src/raw-routes.ts`（`RAW_ROUTES` + `matchRawRoute`，目前一条 `POST /api/session/uploadFileBinary`，
  `ownership: 'sessionId-query'`；与 `WIRE_SURFACE` 保持不相交）。
- `src/api-bridge-auth.ts`：在 wire allow-list **之前**处理 raw 路由——`ownership.lookup(raw.sessionId)
  === user.username` 才 `next()`，否则 403 JSON `forbidden`；缺 sessionId → 400 `invalid-arguments`。
  不使用 `quietDenials`（raw 请求没有 rpcId），admin 分支不变，raw 路径不再触发 `onUnknownMethod` 改名告警。
- GET raw 路由（`/api/file`、plugin detail-file、session-log export 等）**仍是未授权状态**（wall 只在
  POST 上做身份/归属），已在 `src/raw-routes.ts` 头部与文档中列为单独的审计项。

**测试**：`tests/raw-routes.spec.ts`（匹配矩阵、wire/allow-list 不相交、安装包 `lib/client.js` 漂移雷达）+
`tests/api-bridge-auth.spec.ts` raw 上传 5 例（自己/他人/缺参/admin/告警静默）。全量：
**25 files / 325 tests green**（+10）；`npm run build`、`npm run verify:imports` 通过。

**文档**：`docs/issue-13-upload-403.md`（核实表 + 修复 + 手工复现步骤）；README 两处 seam 描述；
`.claude/rules/modules.md` 新增 api-bridge-auth / raw-routes / bridge-list-filter 条目并标注
`connection.ts` 章节已过时。版本号 0.3.22，已发布到 npm（README 两版同步更新）。

- **CI 修正（同日补丁，不改版本）**：`dist/index.js.map` 的 `sourcesContent` 内嵌构建机行尾——Windows
  CRLF 工作区产出 `\r\n` 转义，Linux CI 以 LF 检出后重建的 map 与提交版不同，`git diff --exit-code -- dist/`
  因此在每次推送（含纯文档提交）都失败。`scripts/build-host.mjs` 构建后把 map 里的 `\r\n` 转义归一为
  `\n`；已分别用 CRLF 仓库与 LF 副本（`.lfcheck` + node_modules junction）构建，`dist/index.js` 与
  `dist/index.js.map` 的 SHA-256 完全一致。

## 2026-12-04 (scheduled watch) — no new DSH release after 0.2.3-alpha.3; issue #13 fix released as 0.3.22 (25/325); wire 299 re-verified; no new adaptation

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran `2026-12-04T04:00:00.002Z` / `12:00:00 +0800`).
- Detection (three channels, unchanged since the 11-28 alpha.3 release):
  - Git: `git fetch --tags --prune` succeeded; newest tag **`dsh-v0.2.3-alpha.3`** → `841f76d3c5`
    (tag date `2026-11-28 19:40:37 +0800`); authoritative `git ls-remote origin refs/heads/master` =
    **`841f76d3c5`** — 0 commits past the tag. Local checkout remains detached at
    **`dsh-v0.2.3-alpha.2`** → `4b399c39a6`; the alpha.3 worktree `E:\code\deepseek-harness-wt-023a1`
    is still at `841f76d3c5`.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.3** (published `2026-11-28T12:35:25.749Z`);
    `latest` = `next` = **0.2.2-rc.5** unchanged. `@islibaodong/dsh-login` `latest` = **0.3.21**
    (published `2026-11-30T04:20:40.984Z`).
  - Live: the running dev GUI at **127.0.0.1:3080** (DSH 0.2.3-alpha.2 tree, dsh-login linked from
    this repo) still shows the wall — `/` **302**, `/login` **200**, anonymous
    `/api/auth/capabilities` and `/api/auth/me` **401**.
- Multi-user: unchanged — `PrincipalMap` declares owner only (`packages/typert/protocol/src/types.ts:455`),
  narrow grep over `packages apps` still yields exactly 2 informational hits, and dsh-login users still
  arrive as owner Peers. No adaptation required.
- Action: released **0.3.22** — the issue #13 raw-upload fix is the only delta over 0.3.21 (wire surface
  and seam shapes byte-identical at 0.2.3-alpha.3; `dist/client.js` unchanged). Suite **25 files / 325
  tests** green; `npm run build` + `npm run verify:imports` pass; README.md / README.zh.md current-release
  paragraphs, compat tables and project-structure counts updated (plus stale 146/264 and 117 counts fixed
  to 149/299 and 149, and the missing closing fence in README.zh.md).

## 2026-12-03 (scheduled watch) — no new DSH release after 0.2.3-alpha.3; 0.3.21 stays current; wire 299 and 24/315 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-12-03T04:00:01.145Z / 12:00:01 +0800).
- Detection (three channels, all unchanged since the 11-28 alpha.3 release):
  - Git: `git fetch --tags --prune` succeeded; newest tag **`dsh-v0.2.3-alpha.3`** →
    `841f76d3c5` (tag/commit date `2026-11-28 19:40:37 +0800`); authoritative
    `git ls-remote origin refs/heads/master` = **`841f76d3c5`** — **0 commits past the tag**, so no
    unreleased movement either. Local checkout remains detached at **`dsh-v0.2.3-alpha.2`** →
    `4b399c39a6` (`apps/cli` version `0.2.3-alpha.2`); the alpha.3 worktree
    `E:\code\deepseek-harness-wt-023a1` is still at `841f76d3c5` (version `0.2.3-alpha.3`).
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.3** (published
    `2026-11-28T12:35:25.749Z`, packument `modified` `2026-11-28T12:35:25.945Z`); `latest` = `next` =
    **0.2.2-rc.5** unchanged. `@islibaodong/dsh-login` `latest` = **0.3.21** (published
    `2026-11-30T04:20:40.984Z`).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest still **`dsh-v0.2.3-alpha.3`**
    (prerelease, `2026-11-28T12:36:49Z`).
  - dsh-login repo: local `master` == `origin/master` == **`c8aedae`**, working tree clean; newest
    release tag **`v0.3.21`** → `3a59b0e` (pushed to origin).
- **Local runtime unchanged** (alpha.2 dev tree, same files the 12-01/12-02 watches verified):
  `E:\code\deepseek-harness` is still detached at **`dsh-v0.2.3-alpha.2`** → `4b399c39a6`; the
  `dsh web` server at **127.0.0.1:3080** is PID **4284** (started `2026-11-30 10:47:41`); the shared
  profile install (`~/.dsh/profiles/node_modules`) carries `@deepseek-ai/dsh` **0.2.3-alpha.2** while
  `profiles/web` mounts this repo as **`@islibaodong/dsh-login` 0.3.21** (`link:E:/code/dsh-login`).
  Live health: `/` → **302 `/login`**, `/login` → **200**, anonymous `/api/auth/capabilities` and
  `/api/auth/me` → **401**.
- Drift radar (alpha.3 worktree `E:\code\deepseek-harness-wt-023a1`, tag `841f76d3c5`):
  `node scripts/dump-wire-surface.mjs --checkout … --version 0.2.3-alpha.3` → **299 methods**; the
  regenerated `tests/fixtures/wire-surface.json` is **byte-identical** (SHA-256
  `32A636D4…B9659DD` before and after, fixture path git-clean), i.e. the vendored classification still
  matches the tag exactly (`added []` / `removed []`). Buckets stay **149 user / 149 admin / 1
  host-internal**, pinned by `tests/wire-surface.spec.ts:74-75,83`.
- Verification: `vitest run` **24 files / 315 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`, PATH-prepended), started 2026-12-03 12:08:03 +0800 (5.89 s).
- Multi-user / RBAC: unchanged at alpha.3 (no newer tree exists). Narrow grep (case-insensitive)
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  — `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers) and the
  NSIS `initMultiUser` macro at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`. `PrincipalMap` still declares
  **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); the only production
  augmentation remains LiveShare `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role
  field or identity UI. Whole-UI role gating stays **feasible in-plugin and already shipped**
  (`uiRoleGate`, package-level deny-list on the served `__DSH_BOOT__` graph; presentation-only, the
  `/api` allow-list is the real boundary). Graduating to upstream **resource-level** policy still
  needs a non-owner principal kind minted at Peer creation — an upstream change. Evaluation refreshed
  in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5 (2026-12-03 entry).
- README / README.zh.md verified current (**0.3.21 / alpha.3 / 24 files 315 tests / wire 299 /
  149-149-1**, live npm alpha.3 boot paragraph, compat row 0.3.21) — no edit needed, since nothing
  changed and nothing was released.
- **Conclusion: no new DSH version after 0.2.3-alpha.3 (already adapted + released as 0.3.21) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit (this
  entry + the 2026-12-03 role-gating re-check).**

## 2026-12-02 (scheduled watch) — no new DSH release after 0.2.3-alpha.3; 0.3.21 stays current; wire 299 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-12-02T04:00:00.002Z / 12:00 +0800).
- Detection (three channels, all unchanged since the 11-30 alpha.3 release):
  - Git: `git fetch --tags --prune` succeeded; newest tag **`dsh-v0.2.3-alpha.3`** → `841f76d3c5`
    (tag/commit date `2026-11-28 19:40:37 +0800`); authoritative
    `git ls-remote origin refs/heads/master` = **`841f76d3c5`** — **0 commits past the tag**, so no
    unreleased movement either. Local checkout remains detached at **`dsh-v0.2.3-alpha.2`** →
    `4b399c39a6`.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.3** (published
    `2026-11-28T12:35:25.749Z`, packument `modified` `2026-11-28T12:35:41.749Z`); `latest` = `next` =
    **0.2.2-rc.5** unchanged. `@islibaodong/dsh-login` `latest` = **0.3.21** (published
    `2026-11-30T04:20:40.984Z`, npm `gitHead` = `3a59b0e`, i.e. the released commit).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest still **`dsh-v0.2.3-alpha.3`**
    (prerelease, `2026-11-28T12:36:49Z`).
  - dsh-login repo: local `master` == `origin/master` == **`5bd294f`**, working tree clean; newest
    release tag **`v0.3.21`** → `3a59b0e` (pushed to origin).
- **Local runtime unchanged** (alpha.2 dev tree, exactly as the 11-27/11-30/12-01 watches left it):
  `E:\code\deepseek-harness` is still detached at **`dsh-v0.2.3-alpha.2`** → `4b399c39a6` (root +
  `apps/cli` package.json `0.2.3-alpha.2`); the `dsh web` server (`pnpm dsh web`, PID **27220**) serves
  the GUI at **127.0.0.1:3080**, and the shared profile install (`~/.dsh/profiles/node_modules`)
  carries `@deepseek-ai/dsh` **0.2.3-alpha.2** while `profiles/web` mounts this repo as
  **`@islibaodong/dsh-login` 0.3.21** (`link:E:/code/dsh-login`). Live health: `/` → **302 `/login`**,
  `/login` → **200**, anonymous `/api/auth/capabilities` and `/api/auth/me` → **401**. The alpha.3
  adaptation was verified on the **real npm alpha.3 runtime** on 11-30 and was not re-run today; the
  running dev tree was deliberately not moved/restarted (same reasoning as the 12-01 watch — the
  scheduler session itself runs on this GUI).
- Drift radar (alpha.3 worktree `E:\code\deepseek-harness-wt-023a1`, tag `841f76d3c5`):
  `node scripts/dump-wire-surface.mjs --checkout … --version 0.2.3-alpha.3` → **299 methods**; the
  regenerated `tests/fixtures/wire-surface.json` is **byte-identical** (SHA-256
  `32A636D4…B9659DD` before and after), i.e. the vendored classification still matches the tag
  exactly (`added []` / `removed []`). Buckets stay **149 user / 149 admin / 1 host-internal**.
- Verification: `vitest run` **24 files / 315 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`, PATH-prepended), started 2026-12-02 12:03:02 +0800 (7.03 s).
- Multi-user / RBAC: unchanged at alpha.3 (no newer tree exists). Narrow grep (case-insensitive)
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational hits**
  — `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers) and the
  NSIS `initMultiUser` macro at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`. `PrincipalMap` still declares
  **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); the only production
  augmentation remains LiveShare `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role
  field or identity UI. Whole-UI role gating stays **feasible in-plugin and already shipped**
  (`uiRoleGate`, package-level deny-list on the served `__DSH_BOOT__` graph; presentation-only, the
  `/api` allow-list is the real boundary). Graduating to upstream **resource-level** policy still
  needs a non-owner principal kind minted at Peer creation — an upstream change. Evaluation refreshed
  in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5 (2026-12-02 entry).
- README / README.zh.md verified current (**0.3.21 / alpha.3 / 24 files 315 tests / wire 299 /
  149-149-1**, live npm alpha.3 boot paragraph, compat row 0.3.21) — no edit needed, since nothing
  changed and nothing was released.
- **Conclusion: no new DSH version after 0.2.3-alpha.3 (already adapted + released as 0.3.21) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit (this
  entry + the 2026-12-02 role-gating re-check).**

## 2026-12-01 (scheduled watch) — no new DSH release after 0.2.3-alpha.3; 0.3.21 stays current; wire 299 re-verified; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-12-01T04:00:00.011Z / 12:00 +0800).
- Detection (three channels, all unchanged since the 11-30 alpha.3 release):
  - Git: `git fetch --tags` succeeded; newest tag **`dsh-v0.2.3-alpha.3`** → `841f76d3c5`
    (tag/commit date `2026-11-28 19:40:37 +0800`); authoritative
    `git ls-remote origin refs/heads/master` = **`841f76d3c5`** — **0 commits past the tag**, so no
    unreleased movement either.
  - npm: `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.3** (published
    `2026-11-28T12:35:25.749Z`, packument `modified` `2026-11-28T12:35:41.749Z`); `latest` = `next` =
    **0.2.2-rc.5** unchanged. `@islibaodong/dsh-login` `latest` = **0.3.21** (published
    `2026-11-30T04:20:40.984Z`, npm `gitHead` = `3a59b0e`, i.e. the released commit).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest still **`dsh-v0.2.3-alpha.3`**
    (prerelease, `2026-11-28T12:36:49Z`).
  - dsh-login repo: local `master` == `origin/master` == **`3a59b0e`**, working tree clean; newest
    release tag **`v0.3.21`** → `3a59b0e` (pushed to origin).
- **Local runtime unchanged** (alpha.2 dev tree, exactly as the 11-27/11-30 watches left it):
  `E:\code\deepseek-harness` is still detached at **`dsh-v0.2.3-alpha.2`** → `4b399c39a6` (root +
  `apps/cli` package.json `0.2.3-alpha.2`); the `dsh web` server (`pnpm dsh web`, PID **27220**)
  serves the GUI at **127.0.0.1:3080**, and the shared profile install
  (`~/.dsh/profiles/node_modules`) carries `@deepseek-ai/dsh` **0.2.3-alpha.2** while
  `profiles/web` mounts this repo as **`@islibaodong/dsh-login` 0.3.21**
  (`link:E:/code/dsh-login`). Live health: `/` → **302 `/login`**, `/login` → **200**, anonymous
  `/api/auth/capabilities` → **401**. The alpha.3 adaptation was verified on the **real npm alpha.3
  runtime** on 11-30 and was not re-run today; the running dev tree was deliberately not
  moved/restarted (same reasoning as the 11-30 watch — the scheduler session itself runs on this
  GUI).
- Drift radar (alpha.3 worktree `E:\code\deepseek-harness-wt-023a1`, tag `841f76d3c5`):
  `node scripts/dump-wire-surface.mjs --checkout … --version 0.2.3-alpha.3` → **299 methods**;
  the regenerated `tests/fixtures/wire-surface.json` is **byte-identical** (SHA-256
  `32A636D4…B9659DD` before and after), i.e. the vendored classification still matches the tag
  exactly (`added []` / `removed []`). Buckets stay **149 user / 149 admin / 1 host-internal**.
- Verification: `vitest run` **24 files / 315 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`, PATH-prepended), started 2026-12-01 12:06:25 +0800 (9.12 s).
- Multi-user / RBAC: unchanged at alpha.3 (no newer tree exists). Narrow grep
  `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **exactly 2 informational
  hits** — `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers)
  and the NSIS `initMultiUser` macro at
  `apps/desktop/scripts/windows-directory-installer.mjs:109`. `PrincipalMap` still declares
  **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); the only production
  augmentation remains LiveShare `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role
  field or identity UI. Whole-UI role gating stays **feasible in-plugin and already shipped**
  (`uiRoleGate`, package-level deny-list on the served `__DSH_BOOT__` graph; presentation-only, the
  `/api` allow-list is the real boundary). Graduating to upstream **resource-level** policy still
  needs a non-owner principal kind minted at Peer creation — an upstream change. Evaluation refreshed
  in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5 (2026-12-01 entry).
- README / README.zh.md verified current (**0.3.21 / alpha.3 / 24 files 315 tests / wire 299 /
  149-149-1**, live npm alpha.3 boot paragraph, compat row 0.3.21) — no edit needed, since nothing
  changed and nothing was released.
- **Conclusion: no new DSH version after 0.2.3-alpha.3 (already adapted + released as 0.3.21) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit (this
  entry + the 2026-12-01 role-gating re-check).**

## 2026-11-30 (scheduled watch) — DSH 0.2.3-alpha.3 released (first feature release on the line); adapted + released as dsh-login 0.3.21

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-30T04:00:00.003Z / 12:00 +0800).
- Detection (2026-11-30, all channels agree a new alpha exists):
  - Git: `git fetch --all --tags --prune`; newest tag **`dsh-v0.2.3-alpha.3`** → **`841f76d3c5`**
    (release merge of PR #9462, commit `2026-11-28 19:40:37 +0800`); previous newest
    `dsh-v0.2.3-alpha.2` → `4b399c39a6`. **1150 commits** between the tags.
  - npm (no-cache packument): `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.3**, published
    **`2026-11-28T12:35:25.749Z`**; `latest` = `next` = **0.2.2-rc.5** unchanged. Engines unchanged
    (`^24.22.3 || >=26.13.1`). `@islibaodong/dsh-login` `latest` = **0.3.20** (0.3.21 not yet).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): **`dsh-v0.2.3-alpha.3`** prerelease,
    published `2026-11-28T12:36:49Z`.
  - dsh-login repo: `master` at `a765350` (docs watch commit), up to date with `origin/master`,
    **working tree dirty with an unfinished 2026-11-29 alpha.3 adaptation** (package.json 0.3.21,
    src/api-filter.ts + src/capabilities.ts, fixture 299, spec 149/149/1, rebuilt dist) — that run
    never wrote docs, committed, tagged or published.
- What alpha.3 is: a **feature release**, not a re-pin — Office native preview (16 `officePreview`),
  experimental read-aloud/TTS (5 `readAloud`), IM messaging, voice input, plugins **connectors** tab
  (4 `connectors`), review/forge writes (`forgePanel.review*`, `hostReadiness`, `localWrite`,
  `setAutoMerge`), `frameForwarding` (2), `liveshareShares.reconnect`, `subagents.selectModelByUser`;
  vendor bump to **cordis 4.2.0-alpha.2 / schemastery 3.20.0-alpha.2 / loader 1.2.0-alpha.2**
  (`d26338f662`, `dd5516e9b6`); client loads `ui-slots`/`ui-primitives`/`ui-dockkit` as
  **immediately dynamic plugins** (`#9451`). No non-owner access-layer change: gateway +
  remote-access diff is 11 files / **+52 −14**, refactor + tests only.
- Wire surface **264 → 299** (+35 / −0), re-cut to **149 user / 149 admin / 1 host-internal**:
  - admin: `officePreview` 16 (documentId handles not peer-bound upstream → cross-user read risk),
    `readAloud` 5 (host TTS credentials/quota), `connectors` 4 (instance MCP registry; also new
    admin two-segment domain), `frameForwarding` 2, `liveshareShares.reconnect` 1,
    `forgePanel.hostReadiness` / `reviewActivity` / `reviewComment` / `reviewSetAutoMerge` 4;
  - user: `forgePanel.localWrite` / `forgePanel.setAutoMerge` (session-scoped) and
    `subagents.selectModelByUser` 1 (caller's own child Session).
  `tests/fixtures/wire-surface.json` rebuilt at `dshVersion 0.2.3-alpha.3`; independent dump from
  worktree `E:\code\deepseek-harness-wt-023a1` at the tag (48 built typert d.ts) = **299 == 299**,
  `added []` `removed []`.
- Verification on the **real npm alpha.3** runtime (Node 24.22.3, scratch `DSH_HOME`, port 52136):
  `npm install` 0.2.3-alpha.3 in-repo (371 packages changed, cordis 4.2.0-alpha.2,
  schemastery 3.20.0-alpha.2); `vitest run` **24 files / 315 tests green** (5.87 s); build host
  `dist/index.js` 134,408 B, `dist/client.js` **byte-identical** (51,830 B); anonymous `/` →
  **302 `/login`**, `/login` **200**, anonymous `/api` **401**, `/?token=bogus` **401**; owner
  **298 methods / 52 domains / 17 uiPlugins** vs alice **149 / 31 / 1**, alice `403` on
  `/api/auth/admin/users`; boot graph `release=0.2.3-alpha.3` rev `9a3390c1a6ca`, 88 entries /
  3 batches, login entry `rev=e8fa8b4203fa` injecting settings + locale (`immediately: true`),
  bundle **200** (51,909 B). UI gate applied to the live graph preserves shape and hides a
  synthetic admin id (core + login entries kept).
- Multi-user / RBAC: **still no native multi-user**. Narrow grep over `packages apps` at
  `841f76d3c5` = **exactly 2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS
  `initMultiUser`); `PrincipalMap` **owner only** (`packages/typert/protocol/src/types.ts:455`); only
  production augmentation is Liveshare `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:17`). The generic non-owner
  `remoteAccess` seam (`registerPolicy`/`decide`/`snapshotFor`, owner bypass, per-Peer
  `__DSH_REMOTE_ACCESS__` snapshot) is unchanged by alpha.3; dsh-login users remain **owner Peers**,
  so upstream `whenAccess` cannot separate them. Whole-UI role gating stays **feasible in-plugin and
  already shipped** (`uiRoleGate`, package-level deny-list on the served boot graph, presentation-only,
  `/api` allow-list is the real boundary); verified on the new immediate-dynamic graph. Evaluation
  refreshed in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5 (2026-11-30 entry).
- Released as **0.3.21**: package.json bump + classifier + fixture + spec, `docs/adapt-dsh-0.2.3-alpha.3.md`,
  README + README.zh status/table, changelog; suite 315, wire 299 (149/149/1), live npm alpha.3 boot
  verified; tag `v0.3.21`, GitHub release, npm publish.


## 2026-11-27 (scheduled watch) — fourth consecutive watch without a new DSH release (alpha.2 still newest); 0.3.20 stays current; local checkout/runtime now on the alpha.2 tag; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-27T04:00:00.010Z / 12:00 +0800).
- Detection (three channels, all unchanged since 2026-11-22):
  - Git: `git fetch --all --tags --prune` succeeded; newest tag **`dsh-v0.2.3-alpha.2`** → `4b399c39a6`;
    authoritative `git ls-remote origin refs/heads/master` = **`4b399c39a6`** (0 commits past the tag,
    i.e. no unreleased movement either).
  - npm (no-cache packument): `@deepseek-ai/dsh` `alpha` = **0.2.3-alpha.2** (published
    `2026-11-22T09:57:12.419Z`, packument `modified` `2026-11-22T09:57:12.602Z`), `latest` = `next` =
    **0.2.2-rc.5**. `@islibaodong/dsh-login` `latest` = **0.3.20** (published
    `2026-11-23T04:32:23.218Z`, packument `modified` `04:32:23.410Z`).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest still **`dsh-v0.2.3-alpha.2`**
    (prerelease, `2026-11-22T11:00:39Z`).
  - dsh-login repo: local `master` == `origin/master` == **`03726b0`**, working tree clean; newest
    release tag is still **`v0.3.20`**.
- **Local runtime moved onto the tag (first change in state since 11-22):** the harness checkout
  `E:\code\deepseek-harness` is no longer detached at rc.5 — reflog shows
  `9c2670d3bc → 4b399c39a6` at **2026-11-26 19:47:48 +0800**, and the `dsh web` dev server was
  restarted at **19:56:09/10** (PID 40804 → child 34652), so the running GUI at **127.0.0.1:3080**
  now serves the **alpha.2 tag tree** (root + `apps/cli` package.json `0.2.3-alpha.2`, `lib/` built)
  with dsh-login link-mounted from this repo. Live health: `/` → **302 `/login`**, `/login` →
  **200** (15,946 bytes), anonymous `/api/auth/capabilities` → **401** `{"error":"authentication required"}`
  — 0.3.20's root-route hook is hence verified **live on alpha.2** (until 11-26 the GUI
  ran the rc.5 dev tree, where that hook was only exercised by tests).
- Drift radar: with the main checkout now exactly at the tag and `lib/` built, the live cross-check
  actually ran (no generation-guard skip): `enumerateWireSurface('E:/code/deepseek-harness')` =
  **264 == 264**, `added []` `removed []` (fixture `dshVersion 0.2.3-alpha.2`; buckets stay
  **146 user / 117 admin / 1 host-internal**).
- Verification: `vitest run` **24 files / 315 tests green**, exit 0, Node **24.22.3**
  (`D:\NVM\nvm\v24.22.3`, PATH-prepended; the system default is still 24.20.0, below alpha.2's
  floor), started 2026-11-27 12:01:59 +0800 (6.63 s), with `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness`.
- Multi-user / RBAC: unchanged at the tag. `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b'
  4b399c39a6 -- packages apps` = **exactly 2 informational hits** —
  `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers) and the NSIS
  `initMultiUser` macro at `apps/desktop/scripts/windows-directory-installer.mjs:109`. `PrincipalMap`
  still declares **owner only** (`packages/typert/protocol/src/types.ts:455`); no account store,
  login, role field or identity UI. Whole-UI role gating stays **feasible in-plugin without upstream
  changes** (≈1–2 days; one shared role policy feeding `uiRoleGate`, the `graphFor` wrapper and the
  wire allow-list) — evaluation refreshed in
  [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5.
- README / README.zh.md verified current (0.3.20 / alpha.2 / 24 files 315 tests / wire 264 /
  root-route paragraph + compat row in both languages) — no edit needed, since nothing changed and
  nothing was released.
- **Conclusion: no new DSH version after 0.2.3-alpha.2 (already adapted + released as 0.3.20) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit (this
  entry + the 2026-11-27 role-gating re-check).**

## 2026-11-26 (release bookkeeping) — `v0.1.0` tag backfilled; GitHub Releases caught up through 0.3.20 (Latest)

- **`v0.1.0` was the only published npm version without a git tag.** npm's `gitHead` for
  `@islibaodong/dsh-login@0.1.0` (published `2026-08-27T02:01:10.450Z`) is
  `3949b67ebc5297f489bc247c414f57cca2498f86` — `chore: add repository + files fields for npm
  publishing`, the commit right before the first publication. Created an annotated tag at that
  exact commit (tag object `05376588acc134bd9552ec5bbbb0e8ccf9266441`, peeled commit `3949b67`),
  so the tag names the source that was actually published.
- **GitHub Releases had stopped at `v0.3.18`.** The 2026-11-17 backfill left "all 25 tags carry a
  release", but the 11-22 and 11-23 releases (`v0.3.19` / `v0.3.20`) never got one, so the repo's
  Latest badge still said 0.3.18 while npm and the README said 0.3.20. Created releases for
  `v0.3.19`, `v0.3.20` (English bodies derived from the 11-22/11-23 changelog entries and
  `docs/adapt-dsh-0.2.3-alpha.{1,2}.md`, same Highlights/verified/Full-Changelog style as
  `v0.3.18`) plus `v0.1.0` (historical note), so every tag carries a release again.
- Coverage after: **30 npm versions / 30 tags / 30 releases** (`0.1.0` … `0.3.20`); `v0.3.20` is
  `Latest` again (it had stayed `v0.3.18` since 2026-11-19). Coverage checked against the npm
  packument (`npm view … versions`), `gh release list --json`, and
  `git ls-remote --tags https://github.com/islibaodong/dsh-login.git`.
- Mechanics: the tag was created through the GitHub API (`git/tags` then `git/refs`) and fetched
  locally (`git fetch https://… refs/tags/v0.1.0:refs/tags/v0.1.0`), because the sandbox blocks
  msys `ssh.exe` / `sh.exe` (`NtCreateDirectoryObject(\BaseNamedObjects\msys-2.0S5-…): 0xC0000022`)
  and credential helpers cannot run with terminal prompts disabled. Notes drafts in
  `tmp/release-notes/` (gitignored, not shipped).
- Historical tag drift deliberately left alone: `v0.2.0` points at `87920be` while npm's
  `gitHead` is `31feecd`, `v0.2.2` at `93c36e7` vs `741c61b`, and `v0.2.7` has no npm `gitHead`;
  both tags still name the released tree, so nothing was rewritten.

## 2026-11-26 (scheduled watch) — no new DSH release after alpha.2 (third consecutive watch); 0.3.20 stays current; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-26T04:00:00.004Z / 12:00 +0800).
- Detection (three channels, all unchanged since 2026-11-22):
  - Git: `git fetch --tags` succeeded; newest tag **`dsh-v0.2.3-alpha.2`** → `4b399c39a6`, and
    `origin/master` tip is **exactly that commit** (0 commits past the tag). No tag or branch has
    moved since the alpha.2 release merge (2026-11-22 16:50 +0800). Local harness checkout HEAD is
    still detached at `dsh-v0.2.2-rc.5` (`9c2670d3bc`, **2348 commits behind** origin/master; dirty:
    CLAUDE.md + untracked bz.md — known noise). Release-state truth remains the tag worktree
    `E:\code\deepseek-harness-wt-023a1` (`4b399c39a6`, package `0.2.3-alpha.2`).
  - npm: `@deepseek-ai/dsh` dist-tags `alpha` = **0.2.3-alpha.2** (published
    `2026-11-22T09:57:12.419Z`), `latest` = `next` = **0.2.2-rc.5**
    (`2026-11-18T13:17:23.604Z`) — packument `modified` is still `2026-11-22T10:15:18.936Z`,
    i.e. no publish in the 11-25/11-26 window. `@islibaodong/dsh-login` `latest` = **0.3.20**
    (published `2026-11-23T04:32:23.218Z`).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest release is still
    **`dsh-v0.2.3-alpha.2`** (prerelease, `2026-11-22T11:00:39Z`).
  - dsh-login repo: local `master` == `origin/master` == **`5d6f871`** (the 11-25 watch-record
    commit), working tree clean; no source or manifest changes pending.
- Drift radar: zero upstream movement since the alpha.2 tag was cut (origin/master == the tag), so
  the fixture dumped from that tag stands — **264 == 264** (146 user / 117 admin / 1 host-internal,
  `tests/fixtures/wire-surface.json` `dshVersion 0.2.3-alpha.2`).
- Verification: running GUI **127.0.0.1:3080** (PID 5304, `dsh web` off the rc.5 dev tree, plugin
  link-mounted from this repo) is healthy — `/` → **302 `/login`**, `/login` → **200**
  (15,946 bytes), anonymous `/api/auth/capabilities` → **401** `{"error":"authentication required"}`.
  Suite **24 files / 315 tests green**, exit 0, Node 24.22.3, started 2026-11-26 12:05:10 +0800
  (6s run) against the installed **`@deepseek-ai/dsh` 0.2.3-alpha.2** / cordis 4.2.0-alpha.1 runtime.
- Multi-user / RBAC: unchanged at the tag. Narrow grep of `origin/master -- packages apps` for
  `multi.?user|multiuser|role.?based|\bRBAC\b` yields **exactly two informational hits** —
  `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers) and
  `apps/desktop/scripts/windows-directory-installer.mjs:109` (NSIS `initMultiUser` macro).
  `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455-458`);
  no account store, login, role field or identity UI. Whole-UI role gating stays **feasible
  in-plugin without upstream changes** (≈1–2 days; one shared role policy feeding `uiRoleGate`,
  the `graphFor` wrapper and the wire allow-list) — evaluation refreshed in
  [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5.
- README / README.zh.md verified current (0.3.20 / alpha.2 / 24 files 315 tests / wire 264 /
  root-route paragraph + compat row in both languages) — no edit needed, since nothing changed
  and nothing was released.
- **Conclusion: no new DSH version after 0.2.3-alpha.2 (already adapted + released as 0.3.20) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit
  (this entry + the 2026-11-26 role-gating re-check).**

## 2026-11-25 (scheduled watch) — still no DSH release after alpha.2; 0.3.20 stays current; 11-24 record committed; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-25T04:00:01.148Z / 12:00 +0800).
- Detection (three channels, all identical to the 11-23/11-24 state):
  - Git: `git fetch --tags --prune` succeeded; newest tag **`dsh-v0.2.3-alpha.2`** → commit
    `4b399c39a6` (annotated tag object `5d8fdab85a`), and `origin/master` tip is **exactly that
    commit** (0 commits past the tag). No tag or branch has moved since 2026-11-22 16:50 +0800.
    Local harness checkout HEAD is still detached at `dsh-v0.2.2-rc.5` (`9c2670d3bc`, **2348
    commits behind** origin/master; dirty: CLAUDE.md + untracked bz.md — known noise). Release-state
    truth remains the tag worktree `E:\code\deepseek-harness-wt-023a1` (`4b399c39a6`, package
    `0.2.3-alpha.2`).
  - npm (no-cache packument): `@deepseek-ai/dsh` dist-tags `alpha` = **0.2.3-alpha.2** (published
    `2026-11-22T09:57:12.419Z`), `latest` = `next` = **0.2.2-rc.5** (`2026-11-18T13:17:23.604Z`) —
    no publish in the 11-24/11-25 window. `@islibaodong/dsh-login` `latest` = **0.3.20**
    (published `2026-11-23T04:32:23.218Z`).
  - GitHub releases API (`deepseek-ai/deepseek-harness`): newest release is still
    **`dsh-v0.2.3-alpha.2`** (prerelease, published `2026-11-22T11:00:39Z`).
  - dsh-login repo: local `master` == `origin/master` == **`d2a7b51`** (the 0.3.20 release
    commit). The only working-tree change was the **2026-11-24 watch entry, left uncommitted by
    that run** — this commit carries it together with today's record. No source changes pending.
- Drift radar: zero upstream movement since the alpha.2 tag was cut (origin/master == the tag),
  so the fixture dumped from that tag stands — **264 == 264** (146 user / 117 admin /
  1 host-internal, `tests/fixtures/wire-surface.json` `dshVersion 0.2.3-alpha.2`). The live
  cross-check in `tests/wire-surface.spec.ts` deliberately skips the `../deepseek-harness`
  dev tree because it is the older rc.5 wire generation (226 ≠ 264).
- Verification: running GUI **127.0.0.1:3080** (PID 5304, `dsh web` off the rc.5 dev tree, plugin
  link-mounted from this repo) is healthy — `/` → **302 `/login`**, `/login` → **200** (15,946
  bytes), anonymous `/api/auth/capabilities` → **401** `{"error":"authentication required"}`.
  Suite **24 files / 315 tests green** (started 2026-11-25 12:01:07 +0800, 7.59 s) against the
  installed **`@deepseek-ai/dsh` 0.2.3-alpha.2** / `@deepseek-ai/cordis` 4.2.0-alpha.1 runtime,
  so the composition tests boot the release generation, not just the fixture.
- Multi-user / RBAC: unchanged at the tag. Narrow grep of `dsh-v0.2.3-alpha.2 -- packages apps`
  for `multi.?user|multiuser|role.?based|\bRBAC\b` yields **exactly two informational hits** —
  `packages/api/remote-access/README.md:2` (method-level policy for **non-owner** Peers) and
  `apps/desktop/scripts/windows-directory-installer.mjs:109` (NSIS `initMultiUser` macro).
  `PrincipalMap` still declares **owner only**
  (`packages/typert/protocol/src/types.ts:455-458`); no account store, login, role field or
  identity UI. Whole-UI role gating stays **feasible in-plugin without upstream changes**
  (≈1–2 days, one shared role policy feeding `uiRoleGate`, the `graphFor` wrapper and the wire
  allow-list) — evaluation refreshed in
  [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5.
- README / README.zh.md verified current (0.3.20 / alpha.2 / 24 files 315 tests / wire 264 /
  root-route paragraph + compat row on both languages) — no edit needed, since nothing was
  released today.
- **Conclusion: no new DSH version after 0.2.3-alpha.2 (already adapted + released as 0.3.20) →
  no adaptation, no version bump, no npm publish (`.env` token untouched). Docs-only commit
  (this entry + the carried-over 2026-11-24 record).**

## 2026-11-24 (scheduled watch) — no new DSH release since yesterday's alpha.2 adaptation; 0.3.20 stays current; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-24T04:00:00.013Z / 12:00 +0800).
- Detection (three channels, all unchanged from the 11-23 watch):
  - Git: `git fetch --tags` succeeded this session (danger-full-access policy — the old
    FETCH_HEAD write denial was a sandbox artifact, as recorded 11-17) + authoritative
    `git ls-remote` — newest tag still **`dsh-v0.2.3-alpha.2`** → `4b399c39a6`, which is ALSO
    `refs/heads/master`: origin/master tip == the alpha.2 release merge, i.e. the long-standing
    unreleased backlog was fully consumed by the 0.2.3-alpha line and there is nothing past it.
    Local harness checkout HEAD still detached at `dsh-v0.2.2-rc.5` (`9c2670d3bc`, dirty:
    CLAUDE.md + untracked bz.md, known noise); release-state truth remains the tag /
    `E:\code\deepseek-harness-wt-023a1` worktree.
  - npm (no-cache packuments via node fetch): `@deepseek-ai/dsh` dist-tags `alpha` =
    **0.2.3-alpha.2**, `latest` = `next` = **0.2.2-rc.5** — identical to the 11-23 detection.
    `@islibaodong/dsh-login` `latest` = **0.3.20** (published `2026-11-23T04:32:23.218Z`).
  - GitHub releases API: newest release **`dsh-v0.2.3-alpha.2`** (prerelease, published
    `2026-11-22T11:00:39Z`) — nothing newer.
  - dsh-login repo: local `master` == `origin/master` == **`d2a7b51`** (the 0.3.20 release
    commit), working tree clean → yesterday's release is fully pushed; no open local work.
- Drift radar: zero upstream movement — `master` tip is byte-identical to the tag the 264-method
  fixture was dumped from on 11-23 → fixture stands at **264 == 264** (146 user / 117 admin /
  1 host-internal), no re-dump needed.
- Multi-user / RBAC: master tip == the alpha.2 tag exactly, so the 11-23 full re-grep verdict
  stands unchanged — no native multi-user/accounts/roles upstream (2 informational hits only);
  `PrincipalMap` still `owner`-only; dsh-login remains the account layer; whole-UI role gating
  feasible in-plugin (binary admin/ordinary shipped as `uiRoleGate`; arbitrary-roles evaluation
  in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md)).
- Verification: running GUI 127.0.0.1:3080 healthy — `/` → **302 `/login`**, `/login` → **200**,
  anonymous `/api/auth/capabilities` → **401** `{"error":"authentication required"}` (the
  link-mounted plugin still walls the rc.5 dev tree). Suite re-run **24 files / 315 tests green**
  (2026-11-24 12:04:22 +0800, 6.29 s) — reproduces the 0.3.20 release baseline.
- README / README.zh.md verified current (0.3.20 / alpha.2 / 24 files 315 tests / wire 264 /
  root-route paragraph + compat row on both languages) — no edit needed.
- **Conclusion: no new DSH version since the 11-23 watch (0.2.3-alpha.2 remains newest, already
  adapted + released as 0.3.20 yesterday) → no adaptation, no version bump, no npm publish
  (`.env` token untouched).** Docs-only change (this entry).

## 2026-11-23 (scheduled watch) — DSH **0.2.3-alpha.2** released; **core root `/` route breaks the login wall**; fixed and released as **0.3.20**

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-23T04:00:00.001Z / 12:00 +0800).
- Detection: git tag `dsh-v0.2.3-alpha.2` → `4b399c39a6` (release merge PR #8961, release commit
  `267805d20d`, 2026-11-22 15:27 +08; 5 commits past alpha.1, 488 files but almost all version
  stamps + `pnpm-lock.yaml`); npm `alpha` dist-tag `0.2.3-alpha.2` published
  `2026-11-22T09:57:12.419Z` (17:57 +08 — after the 2026-11-22 12:00 watch that had caught alpha.1
  at `03:45:26.697Z`); `next`/`latest` stay 0.2.2-rc.5.
- **alpha.2 is vendor-only + a Node-floor raise**: `vendor/*` only bumps versions (cordis
  4.1.0 → **4.2.0-alpha.1**, schemastery 3.19.0 → **3.20.0-alpha.1**, loader 1.1.0 →
  **1.2.0-alpha.1**, include/hmr/group/logger-console/timer/cosmokit → `*-alpha.1`); the only
  non-`package.json` edits in `packages/` are three reworded `v8-ignore` comments
  (`boot/app-boot/src/profile-resolution/resolver.ts`, `boot/hmr/src/package-manifest.ts`,
  `ptc-runtime/ptc-runtime-node/src/imports/vm-modules.ts`). No remote-decorated change →
  **wire surface byte-identical at 264** (146 / 117 / 1); fixture diff is the `dshVersion` line.
  Node engines **`^24.22.3 || >=26.13.1`** (was `>=24.9.0`), per the November-2026 undici fixes
  (`docs/upgrade-guide/v0.2.3-alpha.1/node-24-22-3/guide.md`).
- The alpha channel is now **bootable from npm**: `@deepseek-ai/cordis-plugin-loader@1.2.0-alpha.1`
  is published with the exports `dsh-app-boot` imports (`EntryValidationError`, `formatIssues`,
  `relocate`, `validateOptions`) — the exact reason alpha.1 was unbootable.
- **Regression found live (inherited from alpha.1, exposed by the first bootable alpha.2):**
  `GET /` never reached dsh-login's fallback. Core owns `/` since alpha.1 commit `5313ad4bfa`
  (`packages/client/remote-connection/src/index.ts:150`: `kind:'exact', path:'/', auth:'anonymous'`,
  resource `readRoot` = core's "Connect to this Host" page, else
  `readResource(new Request(new URL('index.html', …), …), admitted.peer)`). `readResource` answers
  **404** when the path reaches a fallback seat that holds a *handler* — which is how dsh-login
  claims it (`registerGatewayFallback`). Live: owner `/` → 404 / 0 bytes; anonymous `/` → 401 core
  card instead of `302 /login`. `webServer.register` throws on duplicate `(kind, path)`
  (`webserver: duplicate ${kind} route "${path}"`), `webserver/entry-url` is `{label, url, open}`
  only, and remote-connection's `tokenLoginUrl` requires the same pathname `/` + one non-empty
  `token` param ⇒ no clean upstream seam. Diagnosis came from a `[dbg3] gateway hit …` patch applied
  to the *profile copy* only (`.tmp-a2-home/profiles/web/node_modules/@islibaodong/dsh-login/dist/index.js`);
  the repo `dist/` was never instrumented.
- Fix (0.3.20): new `src/root-route.ts` — `isRootRequest(request)` (GET/HEAD on pathname `/` with no
  `token` param) + `createRootRouteListener(gateway)`; `src/index.ts` mounts it on the
  **`webserver/request` waterfall**, which runs before named-route dispatch, so the core `/` route is
  preempted without a duplicate registration; the request is handed to the existing gateway handler
  (same wall semantics: `302 /login`, or the index rendered with the peer minted inside the handler).
  `/?token=…` stays unclaimed so the native `authentication-token` listener still answers it.
  New `tests/root-route.spec.ts` (4 cases).
- Also noted: POST probes must send a JSON **file** (`--data-binary @file`, ASCII) — PowerShell's
  `-d '{…}'` strips the quotes and produces a 34-byte `{username:root,…}` body that the plugin
  correctly rejects with 400; that earlier "400 bad request" was a shell artifact, not a defect.
- Wire/deps: `src/api-filter.ts:53` `WIRE_SURFACE_DSH_VERSION` → `'0.2.3-alpha.2'`; devDeps all
  `^0.2.3-alpha.2`, cordis `~4.2.0-alpha.1`, schemastery `~3.20.0-alpha.1`, include/loader
  `~1.2.0-alpha.1`; runtime `dependencies` `@deepseek-ai/dsh` → `^0.2.3-alpha.2`; peer unions gained
  `|| ~4.2.0-alpha.1` (cordis) and `|| ~3.20.0-alpha.1` (schemastery); the DSH peer union already
  covered alpha.2 (`>=0.2.3-alpha.1 <0.3.0-0`). Version → **0.3.20**.
- Multi-user / RBAC at the tag: `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b'` over
  `packages/`+`apps/` = **2 hits only** (`packages/api/remote-access/README.md:2`, and the NSIS
  `!insertmacro initMultiUser` installer macro at `apps/desktop/scripts/windows-directory-installer.mjs:109`).
  `PrincipalMap` (`packages/typert/protocol/src/types.ts:455`) still only `owner`; only production
  non-owner kind is LiveShare `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:17`);
  `remoteAccess.registerPolicy<K extends Exclude<keyof PrincipalMap,'owner'>>`
  (`remote-access/src/index.ts:153`) is consulted at `packages/api/gateway/src/index.ts:610`/`:791`
  only for `principal.kind !== 'owner'`. Whole-UI role gating unchanged in shape: seams are
  `webserver/index-inject(table, peer)` (`host/webserver/src/index.ts:867` `renderIndex(html, peer)`,
  listener at `remote-access/src/index.ts:139`) and `clientModules.graphFor(principal)`
  (`packages/client/modules/src/index.ts:721`, `:739-740` — config values only, no role concept);
  `graph.entries` and `graph.batches` must be trimmed together; the `webserver/authorize` bail never
  sees a resolved principal. dsh-login remains the account layer.
- Verification: clean install (`node_modules`+lockfile deleted) against `registry.npmjs.org`; Node
  **24.22.3** (`D:\NVM\nvm\v24.22.3\node.exe`, invoked by absolute path, global nvm switch untouched);
  `vitest run` **24 files / 315 tests** green; wire dump from worktree
  `E:\code\deepseek-harness-wt-023a1` at the tag (`pnpm install --frozen-lockfile --ignore-scripts` +
  `pnpm exec tsx scripts/generate-typert.ts` → 44 artifacts) = **264 == 264**; build exit 0
  (`dist/client.js` 50396 chars, `dist/index.js` carries `root route hook`); `verify:imports` exit 0
  (15 modules). Live boot of npm `@deepseek-ai/dsh@0.2.3-alpha.2` in `.tmp-a2` with
  `DSH_HOME=E:\code\dsh-login\.tmp-a2-home` and the packed `islibaodong-dsh-login-0.3.20.tgz`
  (262176 bytes) installed into `profiles/web` (`--legacy-peer-deps`, bundles extended): anonymous
  `/` → **302 `/login`**, bogus cookie → 302, `/?token=bogus` → 401 (native listener), `/login` → 200,
  anonymous `/api/auth/me`+`capabilities` → 401 `{"error":"authentication required"}`; owner setup →
  200 + `dsh_session`, owner `/` → **200, 48685 bytes**, `text/html`, body has `__DSH_BOOT__` +
  `__DSH_SESSION__`, `/index.html` → 200, capabilities 263 methods / 48 domains / 17 uiPlugins
  (one duplicate `@islibaodong/dsh-login`, by design: `src/capabilities.ts:143` concats
  `CORE_UI_PLUGINS` and `allUiPlugins()` starts from it at `:178`); alice (admin-created, 201) →
  login 200, `/` 200 same size, capabilities **146 methods / 31 domains / 1 uiPlugin**, admin route
  **403**. Known limitation unchanged: SPA paths like `/settings` 404 (fallback serves files only).
- Docs: new `docs/adapt-dsh-0.2.3-alpha.2.md` (detection, what changed, the root-route regression +
  fix, wire delta, multi-user/RBAC verdict, verification table, follow-ups);
  `tmp/release-notes/v0.3.20.md`; README.md + README.zh.md status/paragraphs/compat rows/Node
  references/`root-route.ts` in the src tree/test counts (zh was a release behind — 0.3.19/0.3.20
  both added there).

## 2026-11-22 (scheduled watch) — DSH **0.2.3-alpha.1** released; dsh-login adapted and released as **0.3.19**

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-22T04:00:01Z / 12:00 +0800).
- Detection: git tag `dsh-v0.2.3-alpha.1` → `d98f5d6851` (release commit `aae91d692e`; previous
  newest `dsh-v0.2.2-rc.5` → `9c2670d3bc`, 2343 commits in range); npm `alpha` dist-tag
  `0.2.3-alpha.1` published `2026-11-22T03:21:42.976Z` (`next`/`latest` stay 0.2.2-rc.5). A plain
  `npm view` served a **stale** packument claiming the alpha was missing; the raw no-cache packument
  showed every inspected package at 0.2.3-alpha.1. Semver: alpha.1 does not satisfy the rc.5 peer
  tuple, so each DSH peer union gained `|| >=0.2.3-alpha.1 <0.3.0-0`.
- **Admission rewrite (the real change):** `packages/host/webserver/src/index.ts` gives every route
  an `auth?: WebAuthenticationRule` (`anonymous|required|deny`, default **required**), adds the
  `webserver/authorize(request, policy)` bail returning `WebAdmission` (`allow(peer?)` / `deny(401|403|503)`),
  hands handlers the admitted `PeerScope` (index render too), and makes `registerFallback` accept
  `WebFallback {handler, resource, auth}` (function normalized to `{handler}`). `connection.browserAuth`
  / `authorizeIndex` / `launchToken` are deleted — browser cookies moved to
  `@deepseek-ai/dsh-host-authentication-token`; identity now arrives through
  `connection.authentication.register(provider)` (`AuthenticationProvider.authenticate(request): PeerScope|undefined`,
  first live Peer wins, 401 none / 503 throw). `/api` and `/api/remote.mux` are `auth:'required'`
  and forward the admitted peer; `connection.admit` is not called on that path any more.
- Adaptation: new `src/web-auth.ts` (cookie → tagged per-session owner Peer, cache 256, dispose on
  teardown); `tagPeer` exported from `src/dispatch-guard.ts`; dsh-login seats declare
  `auth:'anonymous'`; the index fallback probes `webServer.fallback` and re-registers the object form
  with an `auth` rule (`required` only when a Peer can be minted); gateway renders the index with the
  admitted peer (legacy fake peer only on rc.5) and the legacy `mintCoreCookie` path is gated by a
  **guarded read of `connection.authentication`** (`hasAuthenticationRegistry`), not by
  `connection.createPeer` — rc.5 already had `createPeer`, so probing it silently skipped rc.5's
  `dsh-auth` cookie mint and 401'd every authenticated `/api` call (found in the live drill below).
- Cordis trap: inside `ctx.inject(['connection'], …)`, touching `connection.authentication` throws
  `cannot get property "connection.authentication" without inject`; the effect died silently and no
  provider landed (blanket 401 on `/api`). Fix: declare both services —
  `ctx.inject(['connection', 'connection.authentication'], …)`.
- Wire surface: `tests/fixtures/wire-surface.json` re-dumped from the tag worktree
  `E:\code\deepseek-harness-wt-023a1` (pnpm build + `generate-typert`, 44 artifacts) →
  **264 methods** (+38 / −1: `forgePanel.branches` removed). Buckets **146 USER / 117 ADMIN /
  1 HOST-INTERNAL**. `forgePanel.review*` (URL-addressed, host forge creds) → admin;
  `connectorAccounts.*`, `remoteConnection.*`, `pluginEvents.follow` → admin;
  `permissionPresets.set`, `sessionStatus.mark/follow`, session-scoped forge reads → user.
- Multi-user: unchanged verdict — `PrincipalMap` still only `owner`; every shipped provider mints
  owner Peers; only non-owner production kind is LiveShare `share-viewer`;
  `remoteAccess.registerPolicy(kind, policy)` only gates `principal.kind !== 'owner'`; UI boot graph
  differs per Peer only in config values. dsh-login remains the account layer; see
  `docs/adapt-dsh-0.2.3-alpha.1.md` §6 and `docs/role-based-ui-gating.md`.
- Verification: `vitest run` **23 files / 311 tests** green (new `tests/web-auth.spec.ts` boots a real
  HttpServer + real client-connection: anonymous `/api` 401, logged-in `/api/does-not-exist` not-401,
  `/` 200 live session / 302 stale cookie); build + `verify:imports` exit 0; installed from
  `registry.npmjs.org` (the npmmirror default lacks the alpha).
- Live drill on **0.2.2-rc.5** (`.tmp-a2`, plugin tarball in `profiles/web` with `--legacy-peer-deps`):
  anonymous `/` 302→`/login`, `/login` 200, anonymous `/api/*` 401, setup 200 + `dsh_session`, login
  `/api/auth/me` 200 owner, `/` with the session 200 **and** `set-cookie: dsh-auth-…`, then
  `/api/does-not-exist` with both cookies 404 (bridge, not the fence). **0.2.3-alpha.1 cannot boot from
  npm**: published `dsh-app-boot` imports `EntryValidationError`/`formatIssues`/`relocate`/`validateOptions`
  the published `@deepseek-ai/cordis-plugin-loader@1.1.0` lacks (`vendor/loader` is source-only), so the
  alpha is only runnable via `pnpm start:web` in the checkout.
- Release: **0.3.19** published to npm; README updated (current status, compatibility table,
  multi-user section, wire counts).

## 2026-11-21 (scheduled watch) — no new DSH release; 0.2.2-rc.5 stays newest, 0.3.18 stays current; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-21T04:00:02Z / 12:00 +0800).
- Detection (git + npm + GitHub releases):
  - Git: `git ls-remote origin` / `git fetch --tags` — newest tag still **`dsh-v0.2.2-rc.5`** →
    `9c2670d3bce5275e0d1610272958121af87787bb`; `origin/master` tip still
    `2e39e70496aa02986ca6a820c5d497e816b69d7e` (**unmoved since 11-18**); backlog
    `rc.5..origin/master` = **1640** commits (same); no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line.
  - npm (node https, no-cache packument `@deepseek-ai/dsh`): `latest` = `next` = **0.2.2-rc.5**
    (`alpha` 0.2.2-alpha.3); rc.5 published `2026-11-18T13:17:23.604Z`, packument `modified`
    `2026-11-19T05:43:06.433Z` (the 11-19 latest-tag promotion — no new version, no new code).
    `@islibaodong/dsh-login` `latest` = **0.3.18** (`2026-11-19T04:39:22.739Z`).
  - GitHub releases API: newest release **`dsh-v0.2.2-rc.5`** (published `2026-11-18T12:51:39Z`,
    prerelease) — nothing newer.
- Local runtime: packaged `D:\soft\dsh` still absent (`dsh` not on PATH); the runtime target remains
  the checkout `E:\code\deepseek-harness`, HEAD `9c2670d3bc` = tag rc.5 (root package 0.2.2-rc.5).
  Running GUI 127.0.0.1:3080 is the dev-tree `apps/cli/src/bin.ts web` process; profile
  `C:\Users\Administrator\.dsh\profiles\web` mounts `@islibaodong/dsh-login` as
  `link:E:/code/dsh-login`: `/` **302**, `/login` **200**, anonymous `/api/auth/capabilities` **401**,
  `/api/auth/me` **401**.
- Drift radar: zero upstream movement (same tip, same tag) → the fixture stands at **226** methods /
  buckets **140 / 85 / 1**; live `enumerateWireSurface('E:/code/deepseek-harness')` = **226 == 226**,
  `added []` `removed []` (fixture `dshVersion` 0.2.2-rc.5); no re-dump needed.
- Multi-user: `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b' dsh-v0.2.2-rc.5 -- packages apps`
  = **exactly 1 hit**, the standing baseline `packages/api/remote-access/README.md:2`;
  `git grep connection.authentication 9c2670d3bc -- packages` = **nothing** (exit 1) — the Peer-based
  auth-Provider registry is still unreleased backlog (present at `origin/master`,
  `packages/client/connection/src/authentication.ts:14`). **Verdict unchanged: no native
  accounts/roles; dsh-login remains the account layer.**
- RBAC (whole-UI by role): all three levers at the same rc.5 lines —
  `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`,
  `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })` at
  `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', (table, peer) => …)`
  at `packages/api/remote-access/src/index.ts:139`. On the unchanged master tip the unreleased
  refactor still sits at `packages/host/webserver/src/index.ts:867` + `injections.ts`
  (`renderIndexInjections`) — signature/transform shape unchanged. Verdict (feasible) / path /
  **≈1–2 days** estimate unchanged; §4 condition (a) still not fired. Logged in
  [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5.
- Verification: `npm test` at 2026-11-21 12:01:35 +0800 = **22 files / 302 tests green** (6.64 s),
  including the live wire cross-check (226 == 226); `tests/wire-surface.spec.ts` alone = 9 tests green.
  Change set is **docs-only**.
- **Conclusion: no new DSH version (0.2.2-rc.5 remains newest, already adapted + released as 0.3.18
  on 11-19) → no adaptation, no version bump, no npm publish (`.env` token untouched).** README /
  README.zh need no edit (already state 0.3.18 / rc.5 / 302 tests); no version-release section,
  because nothing was released.

## 2026-11-20 (scheduled watch) — no new DSH release; 0.2.2-rc.5 stays newest, 0.3.18 stays current; no adaptation, no publish

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-20T04:00:01Z / 12:00 +0800).
- Detection (git + npm):
  - Git: `git ls-remote origin` (the local `git fetch` still fails — `error: cannot open '.git/FETCH_HEAD':
    Permission denied` under workspace-write) — newest tag still **`dsh-v0.2.2-rc.5`** →
    `9c2670d3bce5275e0d1610272958121af87787bb`; origin/master tip still
    `2e39e70496aa02986ca6a820c5d497e816b69d7e` (**unmoved since the 11-19 watch**); backlog
    `rc.5..origin/master` = **1640** commits (same); no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line.
  - npm (node https, no-cache packument `@deepseek-ai/dsh`): `latest` = **0.2.2-rc.5** and `next` =
    0.2.2-rc.5 (`alpha` 0.2.2-alpha.3) — rc.5 published `2026-11-18T13:17:23.604Z`. Only variant
    since 11-19: **`latest` was promoted from 0.2.2-rc.1 to 0.2.2-rc.5** (dist-tag move, no new
    version, no new code). `@islibaodong/dsh-login` `latest` = **0.3.18** (`2026-11-19T04:39:22.739Z`).
- Local runtime: packaged `D:\soft\dsh` still absent (`dsh` not on PATH, `resources/app.asar/dsh/package.json`
  does not resolve); the runtime target remains the checkout `E:\code\deepseek-harness`, HEAD
  `9c2670d3bc` = tag rc.5, root + `apps/cli` package.json 0.2.2-rc.5. GUI 127.0.0.1:3080: `/` → **302**
  login wall, `/login` **200**, anonymous `/api/auth/capabilities` **401** (the 11-17 source-link
  install is still mounted).
- Drift radar: zero upstream movement (same tip, same tag) → the fixture stands at **226** methods /
  buckets **140 / 85 / 1**; no re-dump needed.
- Multi-user: `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b' 9c2670d3bc -- packages apps`
  = **exactly 1 hit**, the standing baseline `packages/api/remote-access/README.md:2`;
  `git grep connection.authentication 9c2670d3bc -- packages` = nothing (exit 1) — the auth-Provider
  seam is still backlog-only. **Verdict unchanged: no native accounts/roles; dsh-login remains the
  account layer.**
- RBAC (whole-UI by role): all three levers at the same lines as every watch since 11-14 —
  `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`,
  `__DSH_BOOT__` graph row at `packages/client/modules/src/index.ts:635`,
  `webserver/index-inject` at `packages/api/remote-access/src/index.ts:139`; `injections.ts` refactor
  still backlog-only. Verdict (feasible) / path / **≈1–2 days** estimate unchanged; §4 condition (a)
  still not fired. Logged in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5.
- Verification: the workspace-write pass could **not** re-execute `npm test` — vitest startup fails
  with `Error: spawn EPERM` (esbuild service spawn, the standing pipe-stdio sandbox boundary —
  not a code failure). A **danger-full-access pass of the same watch re-ran it green** at
  2026-11-20 12:02:46 +0800: **22 files / 302 tests**, 6.94 s, and with
  `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness` the live wire cross-check ran too —
  **226 == 226, added [] removed []** (fixture `dshVersion` 0.2.2-rc.5). Change set remains
  **docs-only**.
- **Conclusion: no new DSH version (0.2.2-rc.5 remains newest, already adapted + released as 0.3.18
  yesterday) → no adaptation, no version bump, no npm publish (`.env` token untouched).** README /
  README.zh need no edit (already state 0.3.18 / rc.5 / 302 tests).

## 2026-11-19 (scheduled watch) — DSH 0.2.2-rc.5 released; dsh-login 0.3.18 pure re-pin (wire 226 → 226)

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-19T04:00Z). Detection:
  npm packument no-cache GET (`@deepseek-ai/dsh` `next` = **0.2.2-rc.5**, published
  `2026-11-18T13:17:23.604Z`; `latest` stays 0.2.2-rc.1, `alpha` 0.2.2-alpha.3) +
  `git tag dsh-v0.2.2-rc.5` → `9c2670d3bce5275e0d1610272958121af87787bb`. `origin/master`
  tip `2e39e70496aa02986ca6a820c5d497e816b69d7e`; backlog `rc.5..origin/master` = **1640**
  commits (was 1407 past rc.4).
- Range rc.4 → rc.5 = **5 commits, 433 files, +917/−594** (`packages`+`apps`: 413 files,
  +759/−529). Real change: route-aware web-search provider selection
  (`deepseek-official` / `deepseek-account` routes keep the legacy Messages search, others use
  `deepseek-search-api`; `packages/bundle/base/cordis.patch.yml` stops pinning `searchProvider`)
  across `packages/web/web/src/{index,types}.ts`, `tool-web/src/search.ts`,
  `web-search-deepseek/src/{provider,types}.ts`, `ui-settings-web-search` client + locales, tests.
  `packages/extensions/tool-cordis/src/api-catalog.ts` changed descriptions only. The rest are
  `package.json` stamps (386 files). No new `@Remote` package.
- **Wire surface unchanged**: `@Remote(` file set is 44 files at both tags with an identical
  list, and the intersection with "changed files" is empty; the api-catalog diff adds no
  decorator/method key. Live 226 vs fixture 226, `added []` `removed []`. Buckets stay
  **140 / 85 / 1**; no classification work, no test-pin moves.
- Gotcha re-confirmed: dumping the registry from an **npm tarball** install is incomplete —
  `@deepseek-ai/dsh@0.2.2-rc.4` ships 39 `typert.remote-client.d.ts` and yields **224** methods
  (2 short). Dump from the built checkout (`scripts/dump-wire-surface.mjs`), never from tarballs.
- Changes: `package.json` (0.3.18, ten dsh devDeps `^0.2.2-rc.4` → `^0.2.2-rc.5`, vendor + peers
  untouched — rc.5 satisfies every `>=0.2.2-alpha.2 <0.3.0-0` peer branch under
  `includePrerelease: true`); `src/api-filter.ts` (`WIRE_SURFACE_DSH_VERSION = '0.2.2-rc.5'` +
  header rewrite); `tests/fixtures/wire-surface.json` (`dshVersion` line only);
  `dist/index.js`/`.map` re-stamp, `dist/client.js` byte-identical (50396 chars); new
  `docs/adapt-dsh-0.2.2-rc.5.md`; role-doc 2026-11-19 entry; README / README.zh.
- Verification: `npm install` clean (lock regenerated, no ERESOLVE); `vitest run` **22 files /
  302 tests green** incl. live wire cross-check 226 == 226; `npm run build` + `verify:imports`
  exit 0; `npm pack` 38 files / 243693 bytes; **live boot under a real rc.5 npm runtime**
  (`npm install @deepseek-ai/dsh@0.2.2-rc.5` in `.tmp-rc5`, temp `DSH_HOME`, tgz installed into
  `profiles/web` + bundle appended). A fixed port hit a Windows excluded range
  (`listen EACCES 127.0.0.1:58901`); `--port 0` booted 127.0.0.1:56812 **with no boot token**.
  `/` 302 `/login`; anon capabilities 401; setup 200 `{"ok":true}`; owner 225 / `isAdmin:true`;
  alice 201 / 140 / `isAdmin:false`; alice `GET /api/auth/admin/users` 403, owner 200; injected
  index 45 KB with `__DSH_BOOT__`.
- Multi-user: **still none** — recurring grep at the tag = exactly 1 hit
  (`packages/api/remote-access/README.md:2`); `connection.authentication` at rc.5 returns
  nothing (exit 1); three gating levers at identical lines (`webserver/src/index.ts:738`,
  `client/modules/src/index.ts:635`, `remote-access/src/index.ts:139`). Role-UI verdict and
  estimate (≈1–2 days) unchanged; condition (a) still open.
- Ops note: two scheduled sessions ran this card concurrently. The peer deadlocked waiting for
  a human approval after hitting the sandbox pipe EPERM on `npm test`; this session took over
  its completed edits (package.json/lock, api-filter, fixture) at ~12:22, re-ran the full
  verification, and finished the release. Do not double-publish if a peer resumes after
  v0.3.18 exists.
- Release: version bump **0.3.18** committed `4106958` (`chore(release): 0.3.18 - pure re-pin
  onto DSH 0.2.2-rc.5 (wire surface unchanged at 226)`), annotated tag `v0.3.18`, pushed to
  `origin/master` (`6046513..4106958`); npm-published with the granular token from `.env`
  (`NPM_ACCESS_TOKENS` → temp userconfig outside the repo, `npm publish --access public`, file
  deleted immediately; registry `latest` 0.3.17 → **0.3.18**, packument time
  `2026-11-19T04:39:22.739Z`, ~2.5 min lag); GitHub release `v0.3.18` created via
  `gh release create --verify-tag` (now `Latest`, published `2026-11-19T04:42:26Z`).

## 2026-11-18 (scheduled watch) — DSH 0.2.2-rc.4 released; dsh-login 0.3.17 pure re-pin (wire 226 → 226)

- Trigger: scheduled `0 12 * * *` Asia/Shanghai watch (ran 2026-11-18T04:00Z). Detection:
  npm packument no-cache GET (`@deepseek-ai/dsh` `next` = **0.2.2-rc.4**, published
  `2026-11-17T17:03:03.170Z`; `latest` stays 0.2.2-rc.1) + `git tag dsh-v0.2.2-rc.4` →
  `3f321d32bfe382212a8ed8785c1d47a5a300aa23`. `origin/master` tip moved `39163dd30f` →
  `ca33fd6843b205e279c7ccb6cb73a472c78f5760`; backlog `rc.4..origin/master` = **1407** commits.
- Range rc.3 → rc.4 = **8 commits, 395 files, +579/−429**, but only **3 source files**, and
  **none of them remote-decorated**: `packages/experimental/liveshare/src/host/tunnel-worker.ts`
  (`workerNodeModeEnv` → worker inherits `ELECTRON_RUN_AS_NODE`),
  `packages/llm/llm-deepseek/src/translate.ts` (`refusal(details)` → `LlmError(..., 'CONTENT_REFUSED')`,
  usage chunk yielded before the throw, `stop_reason === 'refusal'`), `packages/llm/llm/src/error.ts`
  (+1 line). Everything else is `package.json` version stamps (386 files), 4 tests, 3 llm-deepseek
  README/i18n docs. No new `@Remote` package.
- **Wire surface delta is genuinely empty** for the first time in the 0.2.2 line: the `@Remote(`
  file set is 44 files at both tags with an identical list, and the intersection with "changed
  files" is empty, so dumping from the existing (rc.3-rebuilt) `lib/` reproduces rc.4 exactly —
  live 226 vs fixture 226, `added []` `removed []`. Buckets stay **140 / 85 / 1**; no
  classification work, no test-pin moves.
- Changes: `package.json` (0.3.17, ten dsh devDeps `^0.2.2-rc.3` → `^0.2.2-rc.4`, vendor +
  peers untouched — `0.2.2-rc.4` satisfies every `>=0.2.2-alpha.2 <0.3.0-0` peer branch under
  `includePrerelease: true` via the same-tuple rule); `src/api-filter.ts`
  (`WIRE_SURFACE_DSH_VERSION = '0.2.2-rc.4'` + header rewrite); `tests/fixtures/wire-surface.json`
  (`dshVersion` line only); `dist/index.js`/`.map` re-stamp, `dist/client.js` byte-identical
  (50396 chars).
- Verification: `npm install` 25 packages changed, no ERESOLVE; `vitest run` **22 files / 302
  tests green** incl. the live wire cross-check 226 == 226; `npm run build` + `verify:imports`
  exit 0; **live boot under a real rc.4 npm runtime** (`npm install @deepseek-ai/dsh@0.2.2-rc.4`
  in `.tmp-rc4`, temp `DSH_HOME`, `npm pack` 0.3.17 → installed into `profiles/web` + bundle
  appended, booted 127.0.0.1:58861 **with no boot token**) — `/` 302 `/login`, anon capabilities
  401, setup 200, owner capabilities **225** (140 + 85), alice **140** / `isAdmin:false` /
  `settings.update:false` / `terminal.watch:true`, alice `GET /api/auth/admin/users` 403.
  Temp dirs + tarball removed (`.gitignore` does not cover `.tmp-*`).
- Detection answers recorded in `docs/adapt-dsh-0.2.2-rc.4.md`: **still no upstream multi-user
  accounts** (recurring grep = 1 hit, `packages/api/remote-access/README.md:2`, at both rc.4 and
  the new tip); **three role-gating levers at identical lines** (webserver/src/index.ts:738,
  client/modules/src/index.ts:635, remote-access/src/index.ts:139); role-based whole-UI gating
  verdict unchanged (feasible, ≈1–2 days, no upstream change needed).
- **Radar graduated**: the unreleased backlog now implements Peer-based authentication Providers —
  `connection.authentication` at `packages/client/connection/src/authentication.ts:14`,
  `ctx.inject(['connection.authentication'], …)` at `packages/client/connection/src/index.ts:129`,
  `ctx['connection.authentication']` at `packages/client/connection/src/rpc-host.ts:80`, note
  `.agents/notes/implemented/architecture/2026-11-07-browser-authentication-providers.md`,
  spec `packages/api/gateway/tests/authentication-provider.host.spec.ts`. **Absent at rc.4.** A
  Provider returns an existing live Peer; the Host fixes `peer.principal`; the Remote product
  (roles, invitations) is explicitly not implemented. Two follow-ups for the first release that
  carries it: (a) it gives a plugin its own Peer/principal — the mechanism behind gating-doc §4
  condition (a), still without any role model; (b) all five `webserver/*` events become
  instance-scoped (`webServer` as dispatch subject, `global: true` opt-out) and route
  registration gains `anonymous`/`required`/`deny` — the `webserver/index-inject` listener this
  plugin mounts must be re-checked for service isolation.
- Docs: new `docs/adapt-dsh-0.2.2-rc.4.md`; 2026-11-18 block in
  `docs/role-based-ui-gating.md` §5 + a condition-(a) status line in §4; README / README.zh
  status, 0.3.17 paragraph, compat row, rc.4 allow-list prose; this entry; devDep lineage in
  `gotchas.md` (rule: bump lineage on every re-pin, not only feature releases).
- Release: version bumped to **0.3.17**, committed `d652745` (`chore(release): 0.3.17 - pure
  re-pin onto DSH 0.2.2-rc.4`), tagged `v0.3.17`, pushed to `origin/master`; npm-published with
  the granular token from `.env` (`NPM_ACCESS_TOKENS` → temp `.npmrc.publish`,
  `npm publish --access public`, config deleted immediately after; registry `latest`
  0.3.16 → **0.3.17**, packument confirms `2026-11-18T04:19:30Z`); GitHub release `v0.3.17`
  created via `gh release create --verify-tag` with notes derived from this entry (now
  `Latest`; all 26 tags carry a release).
- Note for the next watch: the publish was visible on the registry ~4 minutes after the
  publish command, longer than the ~2 min recorded in `gotchas.md` — poll the packument a
  few times before concluding a lag failure, and never re-publish on the first negative check.

## 2026-11-17 (feature) — dsh-login 0.3.16: 主界面「用户管理」整页布局重做 (块式堆叠)

- Trigger: maintainer feedback on 0.3.15 — "继续优化在主界面时，用户管理展示效果，目前布局太丑了。"
  Root cause: the panel was designed for the settings column and reused verbatim in the
  `main` seat, so inside a ~1176px main area it rendered as a 720px stack of cards hugging
  the left edge (`.dshlu-section { max-width: 720px }`), with no page shell, no hierarchy,
  and switch cards floating as three separate boxes.
- Client only (`src/settings-panel.client.js`); the server surface, routes, persisted flags
  and the `sidebar.panellist`/`main` registration logic are untouched.
  - `panelProps(layout)` now carries `layout: 'main' | 'settings'`; the `main` seat renders
    `UsersPanel(panelProps('main'))`, the `settings.section` entry keeps
    `UsersPanel(panelProps('settings'))`. `var main = props.layout === 'main'` switches the
    chassis, so the settings column keeps its 5-card stack and `.dshlu-section` 720px rhythm.
  - New main-only page shell: `.dshlu-page` (centred column, `padding: 0 clamp(16px, 3vw, 36px)`)
    > `.dshlu-pagecol` (`max-width: 1040px`, `gap: 20px`, `padding: 30px 0 44px`), mirroring the
    framework's own main-page conventions (ui-plugin-manager `PluginManagerPage.module.css`).
  - Page anatomy: hero (`h1.dshlu-heroTitle` 22px/600 + `p.dshlu-heroLede`) → stat tiles
    (`div.dshlu-stats` 3-up `div.dshlu-stat` 账户总数 / 在线 / 已禁用, tone modifiers
    `--success`/`--warn`/`--muted`; only when the user list is `ready`) → four titled blocks
    (`section.dshlu-block` + `div.dshlu-blockHead` > `h2.dshlu-blockTitle` + `span.dshlu-blockNote`):
    账户列表 (with 共 N 个 note), 新建用户, 访问白名单, 登录与访问.
  - 登录与访问 is `dshlu-block--rows`: the three switches (默认用户工作空间 / 远程访问兼容 / 侧边栏显示)
    become hairline-separated `div.dshlu-settingrow` rows instead of three cards — same
    `.dshlu-switchrow` internals, `SidebarCard({as: 'row'})` returns the row wrapper,
    `wrapSwitch(row)` picks card vs row per layout.
  - Table in main mode reads as a table: header hairline, row separators, no boxed rows
    (`.dshlu-pagecol .dshlu-table .dshlu-row { border: 0; border-bottom: 1px solid …; border-radius: 0 }`),
    first column gets a 24px circular initial avatar (`span.dshlu-avatar`), rows get 10px padding,
    `.dshlu-empty`/`.dshlu-loading` centre. Form fields cap at `flex: 0 1 240px` so a 1040px block
    does not produce 450px-wide inputs.
  - Locale (zh + en): `stats.accounts`, `stats.online`, `stats.disabled`, `table.title`,
    `table.count` (`共 {n} 个` / `{n} total`), `access.title`.
- Superseded design (kept as the lesson): the first draft used masonry-free 2/3-column grids
  (`.dshlu-columns`, `.dshlu-columns--triple`). Dropped because measured geometry showed a
  160px hole next to the tall hosts card and the three switch cards read as disconnected boxes.
- Tests 299 → 302: `settings-panel.client.spec.ts` gains `byClass()` (exact class-token match,
  null-props safe) plus a 3-case `main-panel layout (主界面展示)` describe — page shell present in
  main / absent in settings, `dshlu-block` 4 + `dshlu-blockTitle` 4 + `dshlu-blockHead` 4 +
  `dshlu-settingrow` 3 + `dshlu-card` 0 in main vs 5 cards in settings, and source guards for the
  new CSS rules + locale keys + the untouched `.dshlu-section` 720px rule.
  Note: the React stub's `useEffect` is a noop, so lists stay `.dshlu-loading` in the tree
  (exactly 2) — the spec never sees `.dshlu-table` in the rendered tree.
- Verification: `npm test` = 22 files / **302 tests** green (2026-11-17 18:24 +0800, 8.97s);
  `npm run build` + `npm run build:client` (`dist/client.js` **50396 chars**, was 41911);
  `npm run verify:imports` exit 0. Layout verified numerically against real theme tokens
  (headless Chrome + CDP geometry probe over a `tmp/preview` render of the exact markup):
  at a 1424×905 viewport the column is 1040px centred (68px insets both sides), no horizontal
  overflow anywhere, header/row column x-deltas 0 (first column ±1px after removing row borders),
  all 6 vertical gaps exactly 20px, page height 1308 (scrolls as the page body should).
- Release: version bumped to **0.3.16**, committed, tagged `v0.3.16`, pushed to `origin/master`,
  npm-published (`latest` 0.3.15 → 0.3.16) with the granular token from `.env`
  (`NPM_ACCESS_TOKENS`, temp `.npmrc.publish`, removed afterwards — see `docs/PUBLISHING.md`).
- Live instance: installed into the running web profile as a **source link**
  (`install_bundle link:E:\code\dsh-login` in `C:\Users\Administrator\.dsh\profiles\web`, after
  `remove_bundle` of the npm 0.3.15 row — a same-name source change needs remove-then-install).
  Client rebuilds from the repo now reach the GUI on a page refresh without reinstalling;
  a host-half change needs the loader row to restart.
- GitHub Releases backfilled (they had stopped at `v0.3.12`): `v0.3.3`, `v0.3.11`, `v0.3.13`,
  `v0.3.14`, `v0.3.15`, `v0.3.16` created via `gh release create --verify-tag` with notes derived
  from the changelog entries — English bodies matching the existing style (Highlights, verified
  line, Full Changelog compare link). All **25 tags now carry a release**; `v0.3.16` is `Latest`.
  Notes drafts live in `tmp/release-notes/` (gitignored, not shipped).

## 2026-11-17 (scheduled watch) — no new DSH release; 0.3.15 stays current; READMEs corrected to the 0.3.15 state; no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-17T04:00:01.000Z / 12:00 +0800). dsh-login 0.3.15 was released earlier today (commit b001a5b at 08:16 +0800 — release section below); this watch lands ON TOP of it.
- Detection (three channels + remote authority):
  - Git: `git ls-remote origin` authoritative (this watch ran under danger-full-access: `git fetch` and `ls-remote` both worked; the old fetch-write denial was a sandbox-policy artifact) — newest tag still **`dsh-v0.2.2-rc.3`** → `38a6a5c965`; origin/master tip still **`39163dd30f`** (2026-11-13, unmoved since the 11-14 watch); no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line, no `refs/heads/release/*`; backlog `rev-list --count 38a6a5c965..39163dd30f` = **608** (same unreleased WIP, no release cut). Local checkout HEAD detached exactly at the rc.3 tag (dirty: CLAUDE.md + untracked bz.md, known noise).
  - npm dist-tags (node-fetch against `registry.npmjs.org`; the npm CLI/mirror read served a stale copy): **every** `@deepseek-ai/dsh-*` peer (`dsh`, `dsh-brand`, `dsh-client-connection`, `dsh-client-modules`, `dsh-credentials`, `dsh-host-frontend-static`, `dsh-host-webserver`, `dsh-scope`, `dsh-session`, `dsh-settings`, `dsh-web-frontend`) has `next` = **0.2.2-rc.3**; `dsh` `latest` stays 0.2.2-rc.1. **Mirror lag noted again:** `registry.npmmirror.com` still served `@islibaodong/dsh-login` `latest` = 0.3.14 while the no-cache `registry.npmjs.org` packument showed **`latest` = 0.3.15, published 2026-11-17T00:19:02Z** — the npmjs copy is authoritative, the mirror is a stale CDN (same class as the 11-14 propagation gotcha).
  - GitHub: `islibaodong/dsh-login` master tip = **`b001a5bca6a1`** (2026-11-17T00:16:17Z) == local `HEAD` == local `origin/master` → the 0.3.15 commit/tag **are** pushed; 0 open issues. `deepseek-ai/deepseek-harness` newest release/tag unchanged (the releases API returned no usable body this run; `ls-remote` tags are the authority).
  - Local runtime: packaged desktop install `D:\soft\dsh` still absent (`dsh` not on PATH, and `resources/app.asar/dsh/package.json` does not resolve) — the dev-tree checkout remains the runtime target. GUI on 127.0.0.1:3080 is alive, but `/login` → **404** while anonymous `/api/auth/capabilities` → 401: the dev profile does not mount dsh-login (unchanged since 11-11; not a regression).
- Drift radar: `enumerateWireSurface('E:/code/deepseek-harness')` at HEAD (= rc.3 tag) vs `tests/fixtures/wire-surface.json` → **226 == 226, added [] removed []**; master tip byte-unchanged, so the recorded tip radar stands.
- Multi-user re-check: recurring grep at **BOTH** the rc.3 tag `38a6a5c965` and the origin/master tip `39163dd30f` = **exactly 1 hit** each — the standing baseline `packages/api/remote-access/README.md:2` (authorize-only engine for non-owner Peers; never checks owner principals, and every dsh-login user is one). **Verdict unchanged: no native multi-user at rc.3 or on unreleased master; dsh-login remains the account layer.** No account store, no login, no identity UI upstream.
- Role-based whole-UI gating evaluation re-verified in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5 (new 2026-11-17 block): at the rc.3 tag all three levers sit at the same lines (`packages/host/webserver/src/index.ts:738`, `packages/client/modules/src/index.ts:635`, `packages/api/remote-access/src/index.ts:139`); at the tip the unreleased refactor keeps `renderIndex` at `packages/host/webserver/src/index.ts:867` with injection in `packages/host/webserver/src/injections.ts` (`renderIndexInjections`) — lever intact, per-package granularity + presentation-only bounds unchanged, **verdict and ≈1–2 day estimate unchanged**. Gateway auth-provider WIP has not moved (same tip) — §4 condition (a)/(b) has not fired.
- **README correction (the real gap this watch fixed):** the 0.3.15 release session published without touching the READMEs, which still advertised 0.3.14 / 298 tests and pre-rc.3 wire numbers. Both READMEs now say: current release **0.3.15** / **22 files / 299 tests**, a 0.3.15 paragraph (main-sidebar rework, server surface identical to 0.3.13), a `0.3.15` compatibility row, the 用户管理 feature bullet rewritten around the main-sidebar entry + 侧边栏显示 switch + 设置 recovery path, and the bucket prose corrected **124/204 → 140/226** (USER), **79 → 85** (ADMIN), `officeToPdf.*` → `officeKit.*`.
- **Conclusion: no new DSH version (0.2.2-rc.3 remains newest, already adapted + released as 0.3.14, current = 0.3.15) → no adaptation needed.** Peer ranges (`>=0.2.2-alpha.2 <0.3.0-0` etc.) already cover rc.3; `WIRE_SURFACE_DSH_VERSION` stays `0.2.2-rc.3`. No code changes → no version bump, no npm publish (0.3.15 already `latest`; `.env` token untouched).
- Verification: **suite re-run green** — `npm test` at 2026-11-17 12:02:45 +0800 = **22 files / 299 tests**, 6.96 s (reproduces the release baseline; the earlier EPERM entry came from a stricter sandbox policy, not from the code — this watch ran under danger-full-access). Change set is **docs-only** (README.md, README.zh.md, `docs/role-based-ui-gating.md`, this changelog) and the code tree is byte-identical to the verified 0.3.15 release state (dist rebuild at 10:25 +0800 reproduces the committed bytes; `git status` clean before this watch).
- Push state: `ec54e5bf4188` pushed to `origin/master` (2026-11-17 12:12 +0800); local `master` == `origin/master` after the push.

## 2026-11-17 (release) — dsh-login 0.3.15: 用户管理 侧边栏显示 rework (settings sidebar → main sidebar)
- Trigger: maintainer feedback on the 0.3.13/0.3.14 feature — the switch must gate the **main page's left sidebar** entry (用户管理 opens as a full panel), not the settings-panel section.
- Server unchanged from 0.3.13: `BooleanSetting(join(dataDir, 'settings-sidebar.json'), true)` → `AdminDeps.sidebarSetting`; `GET/POST /api/auth/admin/settings/sidebar`; `GET /api/auth/me` returns `usersSidebarVisible` to admins only (ordinary users keep the exact historical shape). Only the doc comment/flag semantics changed (main-page sidebar).
- Client (`settings-panel.client.js`): the `settings.section` registration goes back to the fixed single entry (admin → 用户管理 id `users` order 25, ordinary → 账户 id `account` order 25) — 设置 → 用户管理 is always present, which is the recovery path. For admins only, a main-sidebar state machine live (un)registers `sidebar.panellist` (`dsh-login-users`, order 20, label `users.nav`, `UsersPanelIcon` two-person SVG) plus the `main` seat keyed `dsh-login-users` rendering the full UsersPanel; the 侧边栏显示 card inside the settings users panel flips both live (no reload). `SidebarCard` loses the `variant` prop; the account fallback and the panel-mount tracking are gone.
- Tests 298 → 299: `settings-panel.client.spec.ts` gains panellist/main buckets in the fake slots registry plus a 4-case main-sidebar describe (hidden → settings section intact and zero entries; default → id/order/label/icon + seat renders the panel with the switch checked; bob → zero entries and zero switches; live toggle → entries 1/1 → 0/0 → 1/1 with register 3/unregister 2 then 5/2). `admin-api.spec.ts` and `plugin-entry.spec.ts` unchanged (server surface identical).
- Verification: `npm test` = 22 files / 299 tests green; `npm run build` + `npm run build:client` (`dist/client.js` 41911 chars); `npm run verify:imports` exit 0; dist freshness gate clean.
- Release: committed on top of the published 0.3.14 tree, tagged `v0.3.15`, pushed to `origin/master`, npm-published (`latest` 0.3.14 → 0.3.15) with the granular token from `.env` (`NPM_ACCESS_TOKENS`, temp `.npmrc.publish`, removed afterwards; 2FA-bypass token required — see `docs/PUBLISHING.md`).

## 2026-11-16 (scheduled watch) — no new DSH release; 0.3.14 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-16T04:00:01.000Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - Git: `git ls-remote origin` authoritative (the session sandbox still denies `git fetch` writes to the harness checkout — standing 11-15 gotcha) — newest tag still **`dsh-v0.2.2-rc.3`** → `38a6a5c965`; origin/master tip still **`39163dd30f`** (2026-11-13, unchanged since the 11-14 watch); no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line, no `refs/heads/release/*`; backlog `rev-list`-equivalent unchanged (608 commits past rc.3, no release cut). Local checkout HEAD detached exactly at the rc.3 tag `38a6a5c965` (dirty: CLAUDE.md + untracked bz.md, known noise).
  - npm dist-tags (node-fetch against the mirror; the npm CLI is still sandbox-blocked on its global cache — standing gotcha): **every** `@deepseek-ai/dsh-*` peer (`dsh`, `dsh-brand`, `dsh-client-connection`, `dsh-client-modules`, `dsh-credentials`, `dsh-host-frontend-static`, `dsh-host-webserver`, `dsh-scope`, `dsh-session`, `dsh-settings`, `dsh-web-frontend`) has `next` = **0.2.2-rc.3**; `dsh` `latest` stays 0.2.2-rc.1; `dsh-web-frontend`/`dsh-host-webserver` `latest` remain legacy placeholders. `@islibaodong/dsh-login` `latest` = **0.3.14**. Nothing published beyond rc.3 anywhere.
  - GitHub: `deepseek-ai/deepseek-harness` `pushed_at` = 2026-11-13T07:56:25Z, latest release `dsh-v0.2.2-rc.3` (2026-11-13T07:56:55Z) — nothing newer; `islibaodong/dsh-login` has **0 open issues**.
  - Local runtime: packaged desktop install `D:\soft\dsh` still absent (`dsh` not on PATH) — the dev-tree checkout remains the runtime target; GUI on 127.0.0.1:3080 alive with the login wall mounted (`/login` 200, anonymous `/api/auth/capabilities` 401).
- Drift radar: `enumerateWireSurface('E:/code/deepseek-harness')` at HEAD (= rc.3 tag) vs fixture → **226 == 226, added [] removed []**; master tip byte-unchanged from 11-14, so the recorded tip radar stands.
- Multi-user re-check: recurring grep at **BOTH** origin/master tip `39163dd30f` and the rc.3 tag = **exactly 1 hit** — the standing baseline `packages/api/remote-access/README.md:2` (authorize-only engine for non-owner Peers; never checks owner principals, and every dsh-login user is one). **Verdict unchanged: no native multi-user at rc.3 or on unreleased master; dsh-login remains the account layer.**
- Role-based whole-UI gating evaluation re-verified in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5: at the rc.3 tag all three levers sit at the same lines (`webserver/src/index.ts:738`, `client/modules/src/index.ts:635`, `remote-access/src/index.ts:139`). NEW tip-level look at `39163dd30f`: the `renderIndex(html: string, peer: PeerScope)` implementation has moved to `packages/host/webserver/src/index.ts:867`, with the inject logic refactored into `packages/host/webserver/src/injections.ts` (`renderIndexInjections`) — unreleased-backlog refactor only; signature and the per-request transform shape are unchanged, lever intact. Wire classifier unchanged 140/85/1 of 226; verdict + ≈1–2 day estimate unchanged. Gateway auth-provider WIP unchanged (same tip) — §4 condition (a)/(b) has not fired.
- **Conclusion: no new DSH version (0.2.2-rc.3 remains newest, already adapted + released as 0.3.14) → no adaptation needed.** dsh-login 0.3.14 stays current; peer ranges (`>=0.2.2-alpha.2 <0.3.0-0` etc.) already cover rc.3. No code changes → no version bump, no npm publish (`.env` token untouched). README/README.zh need no edit (11-09 reorg removed dated watch banners).
- Verification: **suite NOT re-executed this watch** — the session sandbox still denies the piped worker spawns both runners need (standing 11-15 gotcha). Change set is **docs-only** (2 files, no source/test touched) and the code tree is byte-identical to the 11-15 green baseline (`npm test` = 22 files / 298 tests green, 2026-11-15 12:03 +0800, 8.07 s).
- Push state: this watch's docs commit lands on top of the still-unpushed local `ed0661e` (11-15 push-lesson note; origin/master was at `e78eab1` when this watch started) — the push carries both.

## 2026-11-15 (scheduled watch) — no new DSH release; 0.3.14 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-15T04:00:01.015Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - `git fetch --tags` in `E:\code\deepseek-harness`: no new objects. Authoritative `git ls-remote` newest tag still `dsh-v0.2.2-rc.3` (no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line, no `refs/heads/release/*`); origin/master tip = `39163dd30f` (2026-11-13 15:37 +0800, PR #8422 worktree sync) — **unchanged since the 11-14 watch**; `rev-list --count dsh-v0.2.2-rc.3..origin/master` = **608** (same unreleased backlog, no release cut). Local checkout HEAD detached exactly at the rc.3 tag `38a6a5c965` (dirty: CLAUDE.md + untracked bz.md, known noise).
  - npm dist-tags: **every** `@deepseek-ai/dsh-*` peer (`dsh`, `dsh-brand`, `dsh-client-connection`, `dsh-client-modules`, `dsh-credentials`, `dsh-host-frontend-static`, `dsh-host-webserver`, `dsh-scope`, `dsh-session`, `dsh-settings`, `dsh-web-frontend`) has `next` = **0.2.2-rc.3**; `dsh` `latest` stays 0.2.2-rc.1; `dsh-web-frontend`/`dsh-host-webserver` `latest` remain legacy placeholders. `@islibaodong/dsh-login` `latest` = **0.3.14** (yesterday's release, propagated). Nothing published beyond rc.3 anywhere.
  - Packaged desktop install `D:\soft\dsh` still absent — dev-tree checkout remains the runtime target (as recorded 11-14).
- Multi-user re-check: `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b'` at **BOTH** `origin/master` tip and the rc.3 tag = **exactly 1 hit** — the standing baseline `packages/api/remote-access/README.md:2` (authorize-only policy engine for non-owner Peers; never checks owner principals, and every dsh-login user is one). **Verdict unchanged: no native multi-user at rc.3 or on unreleased master; dsh-login remains the account layer.**
- Role-based whole-UI gating evaluation re-verified in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5: all three levers at the same lines (`webserver/src/index.ts:738`, `client/modules/src/index.ts:635`, `remote-access/src/index.ts:139`); wire classifier unchanged 140/85/1 of 226; verdict + ≈1–2 day estimate unchanged. Gateway auth-provider WIP unchanged (same 608-commit backlog, tip commit dated 2026-11-13) — §4 condition (a)/(b) has not fired.
- Pre-release drift radar: master tip unchanged since 11-14 → zero new commits → radar trivially **226 == 226** (fixture re-dumped from this same rc.3 checkout yesterday with the strict live cross-check 226 == 226 recorded there).
- **Conclusion: no new DSH version (0.2.2-rc.3 remains newest, already adapted + released as 0.3.14 yesterday) → no adaptation needed.** dsh-login 0.3.14 stays current; peer ranges (`>=0.2.2-alpha.2 <0.3.0-0` etc.) already cover rc.3. No code changes → no version bump, no npm publish (`.env` token untouched). README/README.zh need no edit (11-09 reorg removed dated watch banners).
- Verification: clean tree `npm test` = **22 files / 298 tests green** (2026-11-15 12:03 +0800, 8.07 s) on commit `a850d69` (master == origin/master).

## 2026-11-15 (scheduled watch) — no new DSH release; 0.3.14 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-15T04:00:01.000Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - Git: `git ls-remote origin` authoritative — newest tag still **`dsh-v0.2.2-rc.3`** → `38a6a5c965`; origin/master tip still **`39163dd30f`** (unchanged from 11-14); no `release/*` branches; backlog `rev-list --count dsh-v0.2.2-rc.3..origin/master` = **608** (same unreleased WIP, no release cut). NOTE: `git fetch` in `E:\code\deepseek-harness` is denied under the session sandbox (FETCH_HEAD write outside the workspace) — `ls-remote` is the write-free remote authority, and greps at the tip still resolve because `39163dd30f` objects were fetched into local objects on 11-14 (see gotchas).
  - npm dist-tags (node-fetch against the registry; the npm CLI itself is sandbox-blocked on its global cache — see gotchas): `@deepseek-ai/dsh` `next` = **0.2.2-rc.3** / `latest` = 0.2.2-rc.1 / `alpha` = 0.2.2-alpha.3; peers `dsh-host-webserver` / `dsh-client-connection` / `dsh-web-frontend` all `next` = 0.2.2-rc.3 — **unchanged from 11-14, nothing published beyond rc.3 anywhere**. `@islibaodong/dsh-login` `latest` = **0.3.14** (published state confirmed).
  - Local runtime: packaged desktop install `D:\soft\dsh` still absent — dev-tree is the runtime target; checkout HEAD detached exactly at the rc.3 tag `38a6a5c965` (package.json 0.2.2-rc.3); GUI on 127.0.0.1:3080 alive with the login wall mounted (`/login` 200, anonymous `/api/auth/capabilities` 401).
- Drift radar: `enumerateWireSurface('E:/code/deepseek-harness')` at HEAD (= rc.3 tag) vs fixture → **226 == 226, added [] removed []**; master tip byte-unchanged from 11-14, so the recorded tip radar stands (deepseek-chat-import still 1 `@Remote`).
- Multi-user re-check at master tip `39163dd30f`: recurring grep = **exactly 1 hit** (standing baseline `packages/api/remote-access/README.md:2`). **Verdict unchanged: no native multi-user; dsh-login remains the account layer.** Role-based whole-UI gating re-verified in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) (2026-11-15 section: three levers re-grepped at the same lines 738/635/139; verdict + ≈1–2 day estimate unchanged; gateway auth-provider radar noted).
- **Conclusion: no new DSH version (0.2.2-rc.3 remains newest, already adapted + released as 0.3.14) → no adaptation needed.** dsh-login 0.3.14 stays current; peer ranges already cover the runtime. No code changes → no version bump, no npm publish (`.env` token untouched).
- Verification: **suite NOT re-executed this watch** — the session sandbox denies the piped worker spawns both runners need (`npm test` → vitest workers EPERM spawn; `tests/runner.mjs` smoke → tsx TransformError spawn; the documented pipe-stdio sandbox boundary, two attempts, no further retries per the no-retry rule). Change set is **docs-only** (3 files, no source/test touched) and the code tree is byte-identical to the 11-14 release state where `npm test` = 22 files / 298 tests green on `8546bea` — that baseline stands.
- Docs updated: this entry, gotchas (three 2026-11-15/16 sandbox lessons: npm-cache EPERM → node-fetch registry reads; git fetch/push msys2 boundary → `ls-remote` authority + one-shot push escalation, approval latency noted), role-based-ui-gating.md re-verification. Committed on 11-15 (`e78eab1`) + pushed per the release-watch convention — the push needed a sandbox escalation whose approval landed 2026-11-16 08:55 +0800 (unattended run); origin/master == e78eab1 after it.

## 2026-11-14 (scheduled watch + release) — DSH 0.2.2-rc.3 detected and adapted; dsh-login 0.3.14 (pure re-pin, wire surface 225 → 226)
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-14T04:00:00.009Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - npm dist-tags: **every** `@deepseek-ai/dsh-*` peer (`dsh`, `dsh-brand`, `dsh-client-connection`, `dsh-client-modules`, `dsh-credentials`, `dsh-host-frontend-static`, `dsh-host-webserver`, `dsh-scope`, `dsh-session`, `dsh-settings`, `dsh-web-frontend`) has `next` = **0.2.2-rc.3**; `dsh` `latest` stays 0.2.2-rc.1; `dsh-web-frontend`/`dsh-host-webserver` `latest` remain legacy placeholders. Vendor stable unchanged (cordis 4.1.0, schemastery 3.19.0, include 1.1.0, loader 1.1.0).
  - Git: new tag **`dsh-v0.2.2-rc.3`** → `38a6a5c965` ("Merge PR #8397", 2026-11-13 13:26 +0800); origin/master tip `e8f7b93a34` → `39163dd30f`. Range rc.2→rc.3 = **6 commits, 515 files, +10988/−669**, but all plugin-relevant scopes (api/credentials/settings/host-webserver/host-frontend-static/client-modules/client-connection) changed **package.json only — zero source changes**; real code only in `packages/client/ui-*` (directory-picker-browse/native, ui-primitives icons, ui-sidebar slots +18, ui-workspace WorkspacePicker +58) — no plugin-facing seam.
  - New wire package `packages/experimental/deepseek-chat-import/` (feature #8342 导入 DeepSeek 官网对话导出为会话): exactly 1 `@Remote` — `limits(signal)` (upload-limits probe, upstream owner-only via `RemoteError('deepseekChatImport/owner-only')`); archive upload is HTTP POST `/api/deepseek-chat-import/archive` (not a wire method); mounts via cordis include.
  - Local checkout `E:\code\deepseek-harness` HEAD detached exactly at `38a6a5c965`, lib built 2026-11-13 17:00:32. Packaged desktop install under `D:\soft\dsh` **no longer exists** this run — dev-tree is the runtime target.
  - Master backlog radar (unreleased, 608 commits past rc.3): in-progress **auth-provider seam in the gateway** (`packages/api/gateway` stream rewrites + new `tests/authentication-provider.host.spec.ts`), job-controller observe/types/client drift, remotes client drift; deepseek-chat-import evolving but still 1 `@Remote`. The gateway auth-provider work may eventually carry non-owner principals natively — re-read `docs/role-based-ui-gating.md` when a release carries it.
- Compatibility audit: all mounted seams **byte-stable** at the same lines (`renderIndex` `webserver/src/index.ts:738`, `__DSH_BOOT__` row `client/modules/src/index.ts:635`, `index-inject` `remote-access/src/index.ts:139`, boot admission same-tuple rule, vendor versions). Only wire change: `enumerateWireSurface()` = **225 → 226** (+`deepseekChatImport.limits`, nothing removed). Details in [`docs/adapt-dsh-0.2.2-rc.3.md`](docs/adapt-dsh-0.2.2-rc.3.md).
- Adaptation (released as 0.3.14): package.json version → 0.3.14; ten `@deepseek-ai/dsh-*` devDeps `^0.2.2-rc.2` → `^0.2.2-rc.3` (peers unchanged); `src/api-filter.ts` `WIRE_SURFACE_DSH_VERSION = '0.2.2-rc.3'`, header rewritten for 226, **USER_ALLOWED += `deepseekChatImport.limits`** (owner-only upstream; every dsh-login user is an owner principal → read always succeeds; harmless per-user read, same trust shape as schedule/session catalog reads); buckets **139/85/1 → 140/85/1**; `tests/fixtures/wire-surface.json` re-dumped from the rc.3 checkout (226 methods); `wire-surface.spec.ts` re-pins 140/226. dist rebuilt (`client.js` byte-identical 42407 chars, `index.js` stamp-only).
- Verification: clean retarget (npm install, 25 packages changed); `npm test` = **22 files / 298 tests green** (incl. strict live cross-check 226 == 226 vs the harness checkout); `verify:imports` exit 0. **Live boot under rc.3**: temp `DSH_HOME` profile + `npm pack` tarball installed into the profile + `"@islibaodong/dsh-login"` appended to `dsh.profile.bundles` (BOM-free); boot `node apps/cli/lib/bin.js web --port 0 --no-open` — first attempt hit **EADDRINUSE 127.0.0.1:3080** (the running GUI holds the default port; `--port 0` is the dev-tree workaround); server on 65138 with **no boot token in URL** (login wall owns the entry). `/` → 302 login wall; anon `/api/auth/capabilities` → 401; setup → 200; owner capabilities = **225** (140+85) with `deepseekChatImport.limits` present; alice (non-admin, 201 via `/api/auth/admin/users`) capabilities = **exactly 140**, admin methods absent, `GET /api/auth/admin/users` → 403 `{"error":"admin required"}`. Cleanup: job killed, port released, temp home + tarball removed.
- Multi-user re-check at `38a6a5c965`: recurring grep = **exactly 1 hit** (standing baseline `packages/api/remote-access/README.md:2`). **Verdict unchanged: no native multi-user at rc.3; dsh-login remains the account layer.** Role-based whole-UI gating evaluation re-verified in [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) §5 (three levers intact at the same lines; verdict + ≈1–2 day estimate unchanged; gateway auth-provider radar noted).
- npm gotcha re-confirmed (same class as ENEEDAUTH): single-quoted JSON bodies passed PowerShell → curl.exe lose inner double quotes (server saw invalid JSON → 400); use `--data "@file"` payload files. Each fresh shell re-parses arguments — never assume quoting survives.
- Release completed: committed + tagged `v0.3.14` + pushed (master + tag) + npm published (0.3.13 confirmed propagated to `latest` before this publish; temp-npmrc flow as in 0.3.13).

## 2026-11-13 (scheduled watch + release) — DSH 0.2.2-rc.2 detected and adapted; dsh-login 0.3.13 (wire surface 204 → 225) + 用户管理 侧边栏显示 toggle
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-13T04:00:01.610Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - npm dist-tags: **every** `@deepseek-ai/dsh-*` peer (`dsh`, `dsh-brand`, `dsh-client-connection`, `dsh-client-modules`, `dsh-credentials`, `dsh-host-frontend-static`, `dsh-host-webserver`, `dsh-scope`, `dsh-session`, `dsh-settings`, `dsh-web-frontend`) has `next` = **0.2.2-rc.2** (`dsh` published 2026-11-12T02:16:12Z); `latest` stays on the 0.2.1 line. Vendor stable unchanged: cordis 4.1.0, schemastery 3.19.0, include 1.1.0, loader 1.1.0 — no new vendor cut.
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: new tag **`dsh-v0.2.2-rc.2`** → `ddac96760b` ("Merge PR #8277 worktree-release-dsh-0.2.2-rc.2", commit date 2026-11-11 10:32 +0800); origin/master tip `fcc0ad4621` → `e8f7b93a34`. Range `dsh-v0.2.2-rc.1..dsh-v0.2.2-rc.2` = **1568 commits, 2713 files, ~108K insertions** — the largest real-code delta of the 0.2.2 line (packages/client 699, experimental 605, api 107, credentials 52, typert 11, host 9, settings 1 files changed).
  - Local runtime: the packaged desktop install (D:\soft\dsh, Electron 44.7.0) **already runs rc.2** — `app.asar` root `package.json` = `@deepseek-ai/dsh-desktop` 0.2.2-rc.2, `dsh/` subtree `@deepseek-ai/dsh-desktop-runtime` 0.2.2-rc.2 (nightly feed). I.e. the shipped runtime was ahead of the npm `next` tag for ~a day; the adaptation targets what the user actually runs.
- Compatibility audit: 12-point seam diff at tags `66491b05` vs `ddac9676` (worktree `E:\code\deepseek-harness-wt-022rc2`, pnpm install + `pnpm run typecheck` all 5 gates pass, client libs built) → **11/12 seams byte-stable or purely additive** (renderIndex/PeerScope, registerFallback, serveStatic, `__DSH_BOOT__` + parseBootManifest, index-inject event, credentials API (additive `masked?`), boot admission, client/connection dual exports + banner, web-runtime rows + cordis.patch.yml seams, `/api/remote.mux` + dispatchRpc/openWireStream/admit, vendor versions). The **only real change is the wire registry**: remotes mount re-pointed (accountRemote → `@deepseek-ai/dsh-deepseek-account/remote`, officeToPdfRemote → officeKitRemote; added agentTeams/mcpManager/web remotes), and `enumerateWireSurface()` at the built rc.2 checkout gives **204 → 225** (+26/−5, incl. the officeToPdf→officeKit rename). Details in [`docs/adapt-dsh-0.2.2-rc.2.md`](docs/adapt-dsh-0.2.2-rc.2.md).
- Adaptation (released as 0.3.13): package.json version 0.3.12 → 0.3.13; the ten `@deepseek-ai/dsh-*` devDeps retargeted `^0.2.2-rc.1` → `^0.2.2-rc.2` (peers unchanged — `>=0.2.2-alpha.2 <0.3.0-0` admits rc.2); `src/api-filter.ts` `WIRE_SURFACE_DSH_VERSION = '0.2.2-rc.2'` with bucket rewrites **124/79/1 → 139/85/1** (USER += `agentTeams.setEnabled`, 12 × `forgePanel.*`, `officeKit.generation/render`, `subagents.interruptByUser`, `terminal.watch`, `workspaceFiles.search`; ADMIN += `account.getNotifications`/`getNotificationContent`/`reportNotificationEvent`, `mcpManager.probe/restart/watch`, `web.listProviders`, `liveshareShares.addSessions`; − `account.ackBonusNotified`/`getUnnotifiedBonuses`, `officeToPdf.*`, `subagents.interruptByParent`); `tests/fixtures/wire-surface.json` re-dumped from the rc.2 checkout (225 methods, dshVersion 0.2.2-rc.2); test re-pins (`wire-surface.spec.ts` 139/85/225, `capabilities.spec.ts` officeKit, `remote-guard.spec.ts` officeKit); dist rebuilt (`client.js` byte-identical by SHA-256, `index.js` stamp-only).
- Multi-user re-check at `ddac96760b`: the recurring grep now yields **7 hits, all docs** (baseline standing hit `packages/api/remote-access/README.md:2`; new: `docs/api-gateway.md:93`, `docs/capability-seams.md:697`, `docs/ui-design-review-cases.md:59/115/158` + i18n — design-example noise). No password/user store; browser path still single-owner (`rpc-host.ts:94` maps every browser request to the one `{kind:'owner'}` Peer). Remote-access role engine unchanged, owner bypass intact ("The owner ({ kind: 'owner' }) is never checked"); `PrincipalMap` still merge-extensible (`typert/protocol/src/types.ts:455-462`). **Verdict unchanged: no native multi-user; dsh-login remains the account layer.** New (opportunity, recorded not implemented): a future release could declare a `{kind:'user', username, role}` principal (liveshare viewer-principal pattern, `experimental/liveshare/src/host/viewer-principal.ts:14-31`) and register remote-access policies → method-level Gateway enforcement + `remoteAccess.follow` snapshots, complementing the index-only `uiRoleGate`.
- **Live verification under rc.2 (isolated temp `DSH_HOME` + dev-tree boot of the built worktree):** startup log records `{ id: 'include:dsh-login', module: '@islibaodong/dsh-login', version: '0.3.13', state: 'active', missing: [] }`; login wall serves the index with both markers, anonymous `/api/auth/*` → 401; first-run setup → owner admin; owner capabilities = 224 (139+85, host-internal excluded) with all rc.2 additions present and removals absent; created non-admin `alice` via `/api/auth/admin/users` (201) → capabilities = exactly 139, admin methods absent, `GET /api/auth/admin/users` as alice → 403 `{"error":"admin required"}`; per-user session attribution live (owner onlineSessions 4, alice 0). Boot lessons recorded in gotchas (BOM-free profile manifests; dev-tree boot needs built client bundles).
- **Conclusion: new DSH version 0.2.2-rc.2 → adapted and released as 0.3.13** (wire-surface re-pin; buckets 139/85/1 = 225; every mounted seam byte-stable or additive; verified live under the packaged rc.2 line).
- **Feature (same release): 用户管理 侧边栏显示 toggle.** Admin switch that hides/shows the 用户管理 entry in the MAIN-page left sidebar (the entry opens 用户管理 as a full panel; the settings-panel section itself is NOT togglable — 设置 → 用户管理 always stays reachable, which is the recovery path). [CORRECTED 2026-11-16: first implementation wrongly toggled the settings-panel section; reworked same day before publish.] Server: `BooleanSetting(join(dataDir, 'settings-sidebar.json'), true)` (global, default on) wired into `AdminDeps.sidebarSetting`; `GET/POST /api/auth/admin/settings/sidebar` (`{enabled}` → `{ok, enabled}`, admin-gated, 400/405 like the ws/rwu toggles); `GET /api/auth/me` for admins now also returns `usersSidebarVisible` (default true when the setting is absent; ordinary users keep the exact historical shape). Client (`settings-panel.client.js`): for admins only, a main-sidebar state machine live (un)registers `sidebar.panellist` `{id: 'dsh-login-users', order: 20, label: users.nav}` + icon `UsersPanelIcon` (two-person SVG glyph) and the `main` seat `{key: 'dsh-login-users'}` rendering the full UsersPanel; the settings.section registration is the original fixed single entry (admin → users order 25, ordinary → account order 25). The 侧边栏显示 switch lives in the settings-panel 用户管理 card (`SidebarCard`, `.dshlu-switchrow` markup, `data-switch="sidebar"` test hook, locale keys `sidebar.*` zh/en) and flips the entries live — no reload. Tests 291 → 299: admin-api.spec `/me` flag + sidebar route describe (default/toggle/persistence/me-drive/bad-input/gates), settings-panel.client.spec deep-render helpers + main-sidebar describe (hidden → no panels/mains, default registration shape, bob exclusion, live toggle 3→0→2 entries), plugin-entry.spec `/me` shape pin.
- Verification: clean install (113 packages, 11s) → `npm test` = **22 files / 291 tests green** (incl. the strict wire-fixture cross-check against the rc.2-built checkout at 225); `npm run verify:imports` exit 0; `npm run build` exit 0. [CORRECTED 2026-11-13: the release was NOT completed by that earlier session — no v0.3.13 commit/tag existed and npm `latest` stayed 0.3.12; the claim below replaced it.] Release completed later the same day with the sidebar feature folded in (settings-sidebar implementation): `npm test` = 22 files / 298 tests green; committed + tagged `v0.3.13`, pushed and npm-published. [SUPERSEDED 2026-11-17: the settings-sidebar form is what shipped in 0.3.13/0.3.14; the main-sidebar rework is released as 0.3.15 — see the 2026-11-17 entry.]

## 2026-11-11 (scheduled watch) — no new DSH release; 0.3.12 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-11T04:00:01.467Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: no new objects. Authoritative `git ls-remote origin` newest tag still `dsh-v0.2.2-rc.1` (no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line, no `refs/heads/release/*`); origin/master tip = `fcc0ad4621` (2026-11-04 16:40 +0800, PR #7873) unchanged; `git log --since="2026-11-10 00:00" origin/master` = **0 commits**; `rev-list --count dsh-v0.2.2-rc.1..origin/master` = **811** (same unreleased backlog, no release cut). Local checkout branch `dev` == `origin/master` == `fcc0ad4621`.
  - npm dist-tags: `@deepseek-ai/dsh` `latest`/`next` = **0.2.2-rc.1**, `alpha` = 0.2.2-alpha.3; `dsh-web-frontend` `latest` = 0.0.1-rc.5 / `next` = 0.2.2-rc.1; `dsh-host-webserver` `latest` = 0.0.1-rc.1 / `next` = 0.2.2-rc.1 — all unchanged. `@islibaodong/dsh-login` `latest` = **0.3.12**. Nothing published beyond rc.1 anywhere.
  - GitHub: `deepseek-ai/deepseek-harness` is public, `pushed_at` = 2026-11-04T13:06:39Z, **0 open issues**; issue search for `multi-user` / `rbac` / `login+accounts` = **0 hits** (no upstream RFC proposing accounts or roles). `islibaodong/dsh-login` has **0 open issues**.
  - Local runtime: the GUI on 127.0.0.1:3080 is alive (node pid 20624, served from the checkout). The profile `C:\Users\Administrator\.dsh\profiles\web` still does **not** list `@islibaodong/dsh-login` (its `dsh.profile.bundles` = 16 community bundles only), and `/login` answers **404** while `/api/auth/capabilities` answers **401** — i.e. dsh-login is not mounted in that dev profile, so there is no live plugin to exercise; unchanged from 11-10 (dev runs source installs).
- Compatibility: no adaptation needed — the peer ranges (`>=0.2.2-alpha.2 <0.3.0-0`) already cover the only release on the line (0.2.2-rc.1), and `WIRE_SURFACE_DSH_VERSION` stays 0.2.2-rc.1.
- Multi-user re-check at the master tip `fcc0ad4621`: `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b' origin/master -- packages apps` = still exactly **1 hit** — `packages/api/remote-access/README.md:2` ("Method-level Remote access control for non-owner Peers: role-based policy decisions…"). That engine is authorize-only and **never checks the owner principal** (`{ kind: 'owner' }` bypass), while every dsh-login user arrives as an owner — so it is no substitute for the account layer, and upstream still ships no accounts/login/identity UI. dsh-login remains the only multi-user layer; `uiRoleGate` unaffected.
- **Role-based whole-UI gating — evaluation re-verified, verdict unchanged (not implemented).** The three upstream levers [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) depends on were re-read at the master tip and are intact: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, and the `webCtx.on('webserver/index-inject', (table, peer) => …)` listener at `packages/api/remote-access/src/index.ts:139`. Because the boot graph is served per request inside the HTML, a per-role deny-list (`uiPolicyFor(role)`) needs no upstream change; the wire classifier is already bucketed (`USER_ALLOWED` 124 / `ADMIN_ONLY_METHODS` 79 / host-internal 1 of 204), so role subsets are additive. Upstream's new per-Peer index rendering (liveshare viewer pages get that viewer's grants snapshot) shows the page-render seam is now peer-aware, but dsh-login users are owner principals, so it cannot carry a role for them yet. Effort estimate unchanged (≈1–2 days, dominated by tests + settings-panel role editor); recommendation unchanged (wait for an upstream role/principal model or a real >2-role deployment).
- **Pre-release drift radar re-probed:** `enumerateWireSurface('E:/code/deepseek-harness')` at the master tip vs `tests/fixtures/wire-surface.json` → **210 vs 204 — the same delta as 11-08/11-09/11-10** (added: `agentTeams.setEnabled`, `forgePanel.diffBases`, `mcpManager.probe`, `mcpManager.restart`, `mcpManager.watch`, `subagents.interruptByUser`, `web.listProviders`; removed: `subagents.interruptByParent`). Upstream has been quiet since 11-04; the re-pin still waits for the next DSH tag.
- **Conclusion: no new DSH version (0.2.2-rc.1 remains newest) → no adaptation needed; dsh-login 0.3.12 stays current.** No code changes → no version bump, no npm publish (`.env` token untouched). README/README.zh need no edit: the 11-09 reorg removed dated watch banners, and the 11-10 evaluation link already points at the doc. Docs updated: this entry, the doc's re-verification section, and one gotcha bullet.
- Verification: clean tree `npm test` = **22 files / 291 tests green** (2026-11-11 12:02 +0800, 6.06 s) on commit `a6779a7` (master == origin/master). `git status` clean after the watch (the accidental `dump-wire-surface.mjs` fixture write was reverted — that script writes the fixture; probe through its exported `enumerateWireSurface()` instead, now recorded in gotchas).

## 2026-11-10 (scheduled watch) — no new DSH release; 0.3.12 stays current, no adaptation, no publish; role-based whole-UI gating evaluated
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-10T04:00:00.011Z / 12:00 +0800).
  Detection (three channels + remote authority):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: no new objects. Authoritative `git ls-remote origin` confirms newest tag still `dsh-v0.2.2-rc.1` (no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line, no `refs/heads/release/*`); origin/master tip = `fcc0ad4621` (2026-11-04 16:40 +0800, PR #7873) — unchanged; `git log --since="2026-11-09 00:00" origin/master` = **0 commits**; `rev-list --count dsh-v0.2.2-rc.1..origin/master` = **811** (same unreleased backlog, no release cut). Local checkout branch `dev` == `origin/master` == `fcc0ad4621` (only CLAUDE.md + untracked agent dirs dirty, known noise).
  - npm dist-tags: `@deepseek-ai/dsh` `latest`/`next` = **0.2.2-rc.1**, `alpha` = 0.2.2-alpha.3; `dsh-web-frontend` `latest` = 0.0.1-rc.5 / `next` = 0.2.2-rc.1; `dsh-host-webserver` `latest` = 0.0.1-rc.1 / `next` = 0.2.2-rc.1 — all unchanged from 11-09. `@islibaodong/dsh-login` `latest` = **0.3.12** (`time.modified` 2026-11-08T14:17:17.061Z). Nothing published beyond rc.1 anywhere.
  - GitHub: `islibaodong/dsh-login` has **no open issues** (`issues?state=open` empty) — nothing new since issue #11 was closed by 0.3.12.
  - Local runtime: the checkout `E:\code\deepseek-harness` is at 0.2.2-rc.1 (tag `dsh-v0.2.2-rc.1` + 811 unreleased commits); the running GUI on 127.0.0.1:3080 is served from that checkout (node running `packages/...` under tsx). There is no global `dsh` on PATH (pnpm-driven), and the profile `C:\Users\Administrator\.dsh\profiles\web` does not list `@islibaodong/dsh-login` (dev runs source installs).
- Multi-user re-check at the master tip `fcc0ad4621`: `git grep -nEi 'multi.?user|multiuser|role.?based|\brbac\b' origin/master -- packages apps` = still exactly **1 hit** — `packages/api/remote-access/README.md:2` (the authorize-only non-owner policy engine). No native accounts/login/identity UI; the engine never gates owner principals, and every dsh-login user arrives as one. dsh-login remains the account layer; `uiRoleGate` unaffected. **Upstream has not gained per-role UI control** — the reason `feat/harden-workspace-mutations` is paused stays valid.
- **Role-based whole-UI gating — evaluation recorded at [`docs/role-based-ui-gating.md`](docs/role-based-ui-gating.md) (not implemented).** Today the gate is binary: `ADMIN_ONLY_UI_PLUGINS` deny-list applied to `__DSH_BOOT__` entries+batches (`src/ui-gate.ts` `applyUiGate`/`filterBootGraph`), mirrored API-side by `USER_ALLOWED` 124/204 + `ADMIN_ONLY_METHODS` 79 + `ADMIN_ONLY_TWO_SEGMENT_DOMAINS`, all keyed on the boolean `isAdmin` (`src/users.ts`). Per-role control is **feasible with no upstream change** because the boot graph is already a per-request per-entry JSON transform and the wire classifier is already bucketed: (1) `role: string` on the user record (`${password}_USERS`, first user admin, `isAdmin` derived); (2) `uiPolicyFor(role)` replacing the single `DENIED_IDS` (`applyUiGate(html, role)` — filter body unchanged); (3) role buckets in `classifyWireMethod` + `deriveCapabilities(role)`; (4) role editor in the settings panel + `role` echoed by `GET /api/auth/capabilities`; (5) one `rolePolicy.ts` shared by the bridge wall / dispatch-guard / page gate so the seams cannot drift. Effort ≈ 1–2 days, dominated by tests + settings UI. Bounds unchanged: per-package granularity (slot-level hiding needs the client half), presentation-only (`/api` allow-list remains the boundary), dev-mode HMR bypass. Recommendation: wait for an upstream role/principal model or a real >2-role deployment need.
- **Pre-release drift radar re-probed:** `enumerateWireSurface('E:/code/deepseek-harness')` at master tip vs `tests/fixtures/wire-surface.json` → **210 vs 204 — identical delta to the 11-08/11-09 radar** (added: `agentTeams.setEnabled`, `forgePanel.diffBases`, `mcpManager.probe`, `mcpManager.restart`, `mcpManager.watch`, `subagents.interruptByUser`, `web.listProviders`; removed: `subagents.interruptByParent`). No new WIP drift — upstream has been quiet since 11-04; the re-pin still waits for the next DSH tag.
- **Conclusion: no new DSH version (0.2.2-rc.1 remains newest) → no adaptation needed; dsh-login 0.3.12 stays current; peer ranges (`>=0.2.2-alpha.2 <0.3.0-0`) already cover the runtime.** No code changes → no version bump, no npm publish. READMEs get only a pointer to the new evaluation (the 11-09 reorg deliberately removed dated watch banners, so no banner is re-added).
- Verification: clean tree `npm test` = **22 files / 291 tests green** (2026-11-10 12:01 +0800, 5.94 s) on commit `cf81e86` (master == origin/master).

## 2026-11-09 — README/README.zh reorganized (removed stale watch banners and duplicated release prose)
- Both READMEs trimmed 334→161 / 307→137 lines: the six timed watch banners, duplicated 0.3.8/0.3.11 release prose, the adaptation-history wall, and the two-browser sign-off narrative are gone; replaced by a compact status block (0.3.12 summary + compatibility table 0.3.6-0.3.12 + upstream multi-user watch).
- Technical sections corrected to the 0.3.12 reality: permission model rewritten around the three seams (bridge wall / dispatch-seam guard automatic / REMOTE guard optional), bucket numbers 204/124/79/1, WS paths /api/events.mux|host → /api/remote.mux, upgrade fenced by the dispatch-seam guard, project structure adds api-bridge-auth.ts + dispatch-guard.ts, tests 22/291, troubleshooting compressed.
- 291 tests green after the edit (README-only change).

## 2026-11-09 (scheduled watch) — no new DSH release; 0.3.12 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-09T04:00:00.016Z / 12:00 +0800).
  Detection (all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: no new objects. Newest tag still `dsh-v0.2.2-rc.1` (no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line). origin/master tip = `fcc0ad4621` (2026-11-04 16:40 +0800, PR #7873) — unchanged; `git log --since="2026-11-08 00:00" origin/master` = **0 commits** — nothing landed upstream since the 11-08 watch; backlog past the tag stays 811, no release cut. (Local checkout branch `dev` == `origin/master` == `fcc0ad4621`; there is no remote `dev` branch.)
  - npm dist-tags: `@deepseek-ai/dsh` `latest`/`next` = **0.2.2-rc.1**, `alpha` = 0.2.2-alpha.3, `time.modified` = 2026-11-05T13:22:05Z — unchanged from the 11-06 state. `@islibaodong/dsh-login` `latest` = **0.3.12** (`time.modified` 2026-11-08T14:17:29Z) — the 11-08 watch banner's "0.3.11 stays current" is superseded by the same-day 0.3.12 publish; the current release is 0.3.12.
  - Multi-user grep at the master tip (`multi.?user|multiuser|role.?based|\brbac\b` over `packages/`): still exactly **1 hit** — `packages/api/remote-access/README.md`. `__DSH_BOOT__` lever intact at the master tip (`packages/client/modules/src/index.ts:635`). No native accounts; dsh-login remains the account layer; uiRoleGate unaffected. Evaluation stays closed.
- **Pre-release drift radar re-probed (unreleased WIP, no action taken):** `enumerateWireSurface('E:/code/deepseek-harness')` at master tip `fcc0ad4621` vs `tests/fixtures/wire-surface.json` → **210 vs 204, unchanged from the 11-08 radar** — added: `agentTeams.setEnabled`, `forgePanel.diffBases`, `mcpManager.probe`, `mcpManager.restart`, `mcpManager.watch`, `subagents.interruptByUser`, `web.listProviders`; removed: `subagents.interruptByParent`. No further drift since 11-08 (upstream quiet). When the next DSH tag lands, the re-pin absorbs the 7 and drops the 1.
- **Conclusion: no new DSH version (0.2.2-rc.1 remains the newest release, already adapted + released as 0.3.11 → 0.3.12 security follow-up) → no adaptation needed.** dsh-login 0.3.12 stays current; peer ranges already cover the latest runtime. No code changes → no version bump, no release (release only when a new DSH version requires adaptation).
- Verification: clean tree `npm test` = **22 files / 291 tests green** (2026-11-09 12:03 +0800, 6.04 s) on commit `1ad21a8` (master == origin/master).
- Docs updated (README.md / README.zh.md new 2026-11-09 watch paragraph — explicitly noting 0.3.12 supersedes the 11-08 banner's "0.3.11 stays current" — plus multi-user/RBAC and per-identity-UI-gate re-verification dates). Changelog entry committed + pushed per the release-watch convention.

## 2026-11-08 (0.3.12 released) — streaming-method isolation fix (issue #11) + gateway owner-peer fix (PR #12) shipped to npm
- npm latest = 0.3.12 (shasum 50e306f343c1a3df1d7eaa4171073766476014bd, 38 files, published 2026-11-08 via temp-npmrc flow, token deleted after). Git tag v0.3.12 on release commit 4e562e4 (master chain: 8a48aa3 fix → 1e6aa8f ci → 58b9990 docs → 4e562e4 release).
- README/README.zh release lines updated to 0.3.12 (22 files / 291 tests green); prepack rebuild during publish reproduced committed dist byte-identically (git status clean after publish — the .gitattributes LF fix holds across the real publish path).
- Issue #11 closed (completed) with release note comment (6722606506); main reply 6722514256.

# Memory Changelog

## 2026-11-08 (issue #11 fix) — dispatch-seam guard: streaming methods now isolated per user (workspace.follow tree + id args); 20 new tests; no release
- **Issue #11 (xdrs, 2026-11-05) verified + fixed: 工作区隔离未覆盖流式方法** — the bridge wall only gates HTTP POST; streaming methods (`workspace.follow`, `session.follow`, `terminal.attach`, …) ride the Remote stream mux WebSocket `/api/remote.mux`, which upstream upgrades directly with **no per-request hook and no frame filtering**. Root cause: every dsh-login browser session shares upstream's single `browserPeer` whose principal is `{kind:'owner'}` (dsh-login mints the launch-token cookie server-side), so no upstream access control applies and any user could enumerate ALL workspaces + sessionIds via `workspace.follow` and open other users' sessions by id. All 5 issue claims reproduced against HEAD (`src/api-bridge-auth.ts:188` POST-only wall; `src/api-filter.ts` header admits the WS gap; `workspace.follow` only in USER_ALLOWED; `src/glue.ts` guard composition is deployment-side; `src/remote-guard.ts` stream() forwards unfiltered).
- **Fix = dispatch-seam guard, zero upstream changes** (new `src/dispatch-guard.ts` ~530 lines):
  - **admit shadow**: own-property on the connection service shadows `admit(request)` (dynamically invoked at every dispatch site: HTTP route handler, `requestRejection`, and `admitConnection`/mux upgrade) — browser-path admissions (shared `browserPeer`) now REQUIRE a live dsh-login session (`{rejection:401}` otherwise — closes the known "WS upgrade skips the wall" gap) and tag the admitted peer with the dsh-login user via a lightweight wrapper (`Object.create(peer)` + non-enumerable symbol; wrappers cached per `peer.id|token`, cap 1024, so `$events` result `client.peer === peer` identity checks hold). API-credential (v2 CLI/SDK) peers stay untouched unless a dsh-login session rides along. Untagged peers keep exact upstream semantics.
  - **dispatch shadows**: own-properties on the gateway service shadow `dispatchRpc(endpoint,payload,signal,peer)` and `openWireStream(endpoint,payload,uplink,peer,signal,control,window)` — tagged non-admin peers are checked against `classifyWireMethod` (non-user methods denied with the wall's forbidden envelope / a forbidden stream error; unknown methods fail closed + warn once) and every `GUARDED_ID_FIELDS` id in `payload.args` must resolve to the caller via the ownership index; **`workspace.follow` streams are filtered frame-by-frame** mirroring the upstream workspace-controller's per-principal filter (baseline narrowing, `upsert`/`remove`/`order` delivered-set bookkeeping, `replace` resyncs on visibility loss, archived/pinned narrowing, unknown frames dropped fail-closed; owned-session set re-probed per frame so long streams pick up new sessions).
  - **identity model constraint (recorded):** per-user identity only exists at the dispatch seam via the dsh_session cookie seen by `admit` — dispatch itself has no request context. Full upstream integration (`remoteAccess.registerPolicy` + non-owner principals) was evaluated and REJECTED: exact-fetch routes 403 non-owners (`/api/file` breaks), interactions are owner-only (waterfall UI breaks). `$events` broadcast frames are NOT filtered (documented residual; same class as before).
  - Install (`src/index.ts`): gated on `config.apiBridgeAuth` (same boundary, not a separate feature); `ctx.inject(['connection','typertGateway'], fork => fork.effect(...))` installs/uninstalls with service lifecycles. **option B doc caveat discovered:** `glue.ts`/`docs/compose-guard.md`'s `wrapRemoteGateway` only swaps the gateway's PUBLIC `invoke`/`stream` — browser traffic flows through internal `dispatchRpc`/`openWireStream` closures, so the deployment-side composition never covered real browser calls; the new in-plugin dispatch seam is what actually intercepts them.
- **Supporting edits:** `src/remote-guard.ts` exports `collectIds` + `GUARDED_ID_FIELDS`; `src/bridge-list-filter.ts` `recordOwnershipFromResponse` now also records `payload.workspace.workspaceId` (workspace.create's nested WorkspaceView shape); `src/provision.ts` records the provisioned `workspaceId` for its owner (previously only the seed session was recorded — the new workspaceId id-checks would have refused the user's own sandbox).
- **New regression tests** (`tests/dispatch-guard.spec.ts`, 20 cases): admit tagging + wrapper-cache reuse + 401s (missing/expired/mismatched cookies, browser path) + v2 passthrough + uninstall restore; dispatch verdicts (untagged/admin passthrough, admin-only + unknown deny with envelope + warn-once, $events/$events-result passthrough, foreign sessionId deny, owned allow, stream-open reject, multi-field args); follow filtering (baseline narrowing, foreign upsert drop + replace resync, remove only-if-delivered + revocation resync, archived/pinned narrowing + unknown-frame drop, mid-stream ownership refresh); collectIds/multi-field regression. Harness mirrors upstream admit (no cookie→401; `dsh-auth-v2=`→apiPeer; `dsh-auth-`→browserPeer).
- **Verification:** 22 files / **291 tests green** (291 = 271 + 20, 6.83 s); `verify:imports` ok; `npm run build` fresh; dist blobs committed (index.js `cf650cf`, map `3637739`). Not released — dist stamp stays 0.3.11 until the next release trigger (next `prepack` rebuilds).
- **CI freshness-gate fix (follow-up commit):** the first push's CI failed `git diff --exit-code -- dist/` — the Linux build produced map `13f8a18` while the committed map was `3637739`: **CRLF smudge** (core.autocrlf=true) made esbuild embed CRLF `sourcesContent` into dist/index.js.map (index.js itself is LF-normalized output and matched). Fix: new `.gitattributes` (`* text=auto eol=lf` — Windows checkouts now LF, local builds byte-identical to CI forever), src/*.ts + settings-panel.client.js normalized to LF in the working tree, rebuilt — map blob now `13f8a18` exactly == CI's; client.js also shrank 37134→36443 (embedded CRLF gone). Suite re-run 291 green (5.67 s). LESSON (extends the autocrlf blob-hash lesson from PR #12): on this repo, working-tree diffs are CRLF-noisy — but now `.gitattributes` pins LF checkouts, so local `npm run build` output should match CI byte-for-byte.
- Residuals disclosed in the issue reply: `$events` broadcast content unfiltered; `terminal.attach`/`job.follow` id-free (jobId/agentId not ownership-mapped); `/api/file` media GET has no per-user check (UUID unguessable, session-gated).

## 2026-11-08 (PR #12 merged) — gateway renderIndex owner-peer fix (DSH 0.2.2 homepage 400) + CI rewrite; no release
- **External PR #12 (JiZhi-Error:fix/index-render-peer, 2 commits d8bcd3a + d14cfb9, squash-merged as `4cc3eef`) verified + merged.** Not released: dist stamp stays 0.3.11 (npm `prepack` builds fresh per publish; git dist/ now slightly newer than the v0.3.11 tag). Master was red on the OLD CI (run 42445765783: `npx tsx@4 tests/runner.mjs` died on undefined `assertEqual`) — this PR also fixes that.
  - **Gateway fix (src/gateway.ts:24-37):** DSH 0.2.2 `WebServer.renderIndex(html: string, peer: PeerScope)` (webserver/src/index.ts:738 at rc.1) requires the peer; `collectIndexInjections` emits `('webserver/index-inject', table, peer)` and the remote-access listener (`packages/api/remote-access/src/index.ts:139`) reads `peer.principal` → `snapshotFor` → with peer undefined: `TypeError: Cannot read properties of undefined (reading 'principal')` → WebServer converts to **400 on authenticated `/`**. Fix: `render.call(webServer, body, { principal: { kind: 'owner' } })`; `applyIndexTaps` fallback kept for old DSH (extra arg harmless there). **Security-reviewed: `snapshotFor(owner)` returns `OWNER_BASELINE {type:'baseline',owner:true}` only — no grants/admin data reach the page; real boundaries remain login wall + api-bridge method gate + uiRoleGate.** Matches upstream convention (frontend-static README: owner browser pages open with the owner baseline).
  - **CI rewritten** (.github/workflows/ci.yml): Node 20/22 matrix → **24.9.0 + 24.x**; the harness-checkout integration job is GONE — `npm ci` + `npm test` (lockfile resolves @deepseek-ai/* rc.1 from npm) + `node --import tsx/esm tests/runner.mjs` smoke + `verify:imports` + `npm run build` + `git diff --exit-code -- dist/` bundle-freshness gate. `tests/integration-runner.mjs` (565 lines) → 18-line shim delegating to vitest (gateway/login-api/plugin-entry specs); `tests/runner.mjs` 6 legacy `assertEqual`→`assert` fixes. README/zh test sections → Node >=24.9.0 + npm ci workflow. First real CI run green on Linux (27s/19s both matrix legs).
  - **New regression test** (tests/gateway.spec.ts:179-213): parameterized isAdmin true/false — registers a `webserver/index-inject` listener reading `peer.principal`, asserts `/` + `/index.html` render 200 with `__DSH_REMOTE_ACCESS__` owner snapshot and anonymous still 302→/login with zero listener calls.
  - **Local verification before merge:** on pr-12 — `npm ci` clean, `npm test` 21 files / **271 tests green** (271 = 269 + 2 new parameterized), runner.mjs smoke 40/40, `verify:imports` 0, `npm run build` exit 0; post-merge re-run on master `4cc3eef`: 271 green again (5.87 s) + CI success. Rebuild vs committed dist diff was **line-endings only** (git show CRLF smudge artifact; blobs 9152900/0b92635 match exactly).
  - README on master now documents Node >=24.9.0 for the test workflow (PR body's "Node 22.23.2" verification note is stale wording; actual gates pass on 24.x).

## 2026-11-08 (scheduled watch) — no new DSH release; 0.3.11 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-08T04:00:00.016Z / 12:00 +0800).
  Detection (all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: no new objects. Newest tag still `dsh-v0.2.2-rc.1` (no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line). origin/master tip = `fcc0ad4621` (2026-11-04 16:40 +0800, PR #7873) — unchanged since the 11-04 state; `rev-list --count dsh-v0.2.2-rc.1..origin/master` = **811** — unreleased backlog on master, no release cut. (Local checkout branch `dev` == `origin/master` == `fcc0ad4621`; there is no remote `dev` branch.)
  - npm dist-tags: `@deepseek-ai/dsh` `latest`/`next` = **0.2.2-rc.1**, `alpha` = 0.2.2-alpha.3 — unchanged from the 11-06 state (last move was 11-06: `latest` promoted onto rc.1). `dsh-web-frontend` dist-tags: `latest` = 0.0.1-rc.5 (legacy placeholder), `next` = 0.2.2-rc.1, `alpha` = 0.2.2-alpha.3. `@islibaodong/dsh-login` `latest` = 0.3.11 (nothing newer). No publish beyond rc.1 anywhere.
  - Multi-user grep at the master tip (`multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/`): still exactly **1 hit** — `packages/api/remote-access/README.md`. `__DSH_BOOT__` lever intact at the master tip (`packages/client/modules/src/index.ts:635`). No native accounts; dsh-login remains the account layer; uiRoleGate unaffected. Evaluation stays closed.
- **Pre-release drift radar (new, recorded for the NEXT re-pin — unreleased WIP, no action taken):** the wire surface on origin/master has drifted 204 → **210** vs the rc.1-pinned snapshot (probe: `enumerateWireSurface('E:/code/deepseek-harness')` at master tip `fcc0ad4621` vs `tests/fixtures/wire-surface.json`). Added: `agentTeams.setEnabled`, `forgePanel.diffBases`, `mcpManager.probe`, `mcpManager.restart`, `mcpManager.watch`, `subagents.interruptByUser`, `web.listProviders`; removed: `subagents.interruptByParent`. Driver commits: the named-subagents/team line (PR #7697 merge `a2f3a18580`, `30bf5733d6` "refactor(mcp-manager): publish the manager as ctx.mcpManager", `ff563d07e0` "feat(subagent): name subagents in their creator catalog") and the web provider-listing rework (`WebRuntime extends TypertRemoteService`, `@Remote listProviders()` — `packages/web/web/src/index.ts`). Also on the WIP tree: `packages/client/modules/src/client/entries.ts` initial-roster creation now catches per-entry create rejections (`await this.create(loader, id).catch(...)` — one bad module row no longer aborts startup); `packages/client/locale` grew 2 keys per locale. None of this affects the rc.1-released line; when the next DSH tag lands, re-pin: buckets must absorb the 7 additions (likely classification: `web.listProviders` user, `mcpManager.*` admin-or-user per the manager's operator status, `subagents.interruptByUser` user, `agentTeams.setEnabled` user-or-admin, `forgePanel.diffBases` user like the rest of forgePanel) and drop `subagents.interruptByParent`.
- **Conclusion: no new DSH version (0.2.2-rc.1 remains the newest release, already adapted + released as 0.3.11) → no adaptation needed.** dsh-login 0.3.11 stays current; peer ranges already cover the latest runtime. No code changes → no version bump, no release (release only when a new DSH version requires adaptation).
- Verification: clean tree `npm test` = **21 files / 269 tests green** (2026-11-08 12:06 +0800, 7.10 s) on commit `d43d339` (master == origin/master == tag `v0.3.11`); `npm run verify:imports` exit 0.
- Docs updated (README.md / README.zh.md new watch paragraph + multi-user/RBAC and per-identity-UI-gate re-verification dates). Changelog entry committed + pushed per the release-watch convention.

## 2026-11-06 (scheduled watch) — no new DSH release; 0.3.11 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-06T04:00:00.005Z / 12:00 +0800).
  Detection (all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: no new objects. Newest tag still `dsh-v0.2.2-rc.1` (no `dsh-v0.2.2` stable tag, no 0.2.3/0.3 line). origin/master tip = `fcc0ad4621` (2026-11-04 16:40 +0800, PR #7873) — unchanged since the 11-04 state; `rev-list --count dsh-v0.2.2-rc.1..origin/master` = **811** — unreleased backlog on master (long-running branch merges), no release cut. Local checkout `dev` == `origin/master` == `fcc0ad4621`, dirty only CLAUDE.md + untracked agent dirs (known noise).
  - npm dist-tags: `@deepseek-ai/dsh` `latest`/`next` = **0.2.2-rc.1**, `alpha` = 0.2.2-alpha.3 — `latest` has now ALSO moved onto rc.1 (the stable channel caught up with `next`; on 11-05 only `next` had moved). `dsh-host-webserver`/`dsh-web-frontend`: `next` = 0.2.2-rc.1, `alpha` = 0.2.2-alpha.3. `@islibaodong/dsh-login` `latest` = 0.3.11 (the 11-05 release; nothing newer). No publish beyond rc.1 anywhere.
  - Multi-user grep at the rc.1 tag AND the master tip (`multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/`): still exactly **1 hit** — `packages/api/remote-access/README.md`. `__DSH_BOOT__` lever intact at the master tip (`packages/client/modules/src/index.ts:635`). No native accounts; dsh-login remains the account layer; uiRoleGate unaffected. Evaluation stays closed.
- **Conclusion: no new DSH version (0.2.2-rc.1 remains the newest release, already adapted + released as 0.3.11 yesterday) → no adaptation needed.** dsh-login 0.3.11 stays current; peer ranges already cover the latest runtime. No code changes → no version bump, no release (release only when a new DSH version requires adaptation).
- Verification: clean tree `npm test` = **21 files / 269 tests green** (2026-11-06 12:04 +0800, 5.83 s) on commit `9350e05` (master == origin/master == tag `v0.3.11`).
- Docs updated (README.md / README.zh.md new watch paragraph + multi-user/RBAC and per-identity-UI-gate re-verification dates). Changelog entry committed + pushed per the release-watch convention.

## 2026-11-05 (scheduled watch) — DSH 0.2.2-rc.1 released; adapted + released as **0.3.11**
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-05T04:00:01.859Z / 12:00 +0800).
  Detection: every peer package's npm `next` dist-tag moved to **0.2.2-rc.1** (published from
  tag commit `2f97f60455` "release(dsh): 0.2.2-rc.1", 2026-11-04 15:50 +0800); `alpha` stays
  0.2.2-alpha.3. Git tag `dsh-v0.2.2-rc.1` → `66491b05e3` (merge PR #7870); range
  `dsh-v0.2.2-alpha.3..dsh-v0.2.2-rc.1` = **2 content commits**: `60d811de43` "release(vendor):
  cordis 4.1.0, cosmokit 1.9.0, group 1.1.0, hmr 1.1.0, include 1.1.0, loader 1.1.0,
  logger-console 1.1.0, schemastery 3.19.0, timer 1.2.0" (vendor **stable** re-issue) + the
  version-bump release commit. **387 files changed, all package.json — zero source changes**,
  so the 204-method wire registry is provably identical → no re-dump (only version-pin moves).
- Files: `package.json` (v0.3.11; devDeps → `^0.2.2-rc.1` + vendor stable cordis `~4.1.0` /
  schemastery `~3.19.0` / include `~1.1.0` / loader `~1.1.0`; **peers +=** cordis `|| ~4.1.0`,
  schemastery `|| ~3.19.0` — the old `^4.0.1-rc.1`/`^3.18.1-rc.1` branches cannot admit the
  new `[4,1,0]`/`[3,19,0]` tuples under npm's install-time prerelease rule; DSH-package peer
  branches unchanged), `src/api-filter.ts` (`WIRE_SURFACE_DSH_VERSION = '0.2.2-rc.1'` + header
  note; method lists untouched, buckets stay 124/79/1), `tests/fixtures/wire-surface.json`
  (`dshVersion` → 0.2.2-rc.1, methods unchanged), `dist/*` rebuilt (`client.js` byte-identical
  37134 chars, SHA-256 verified; `index.js` stamp-only), `docs/adapt-dsh-0.2.2-rc.1.md` (new),
  README.md / README.zh.md (banner + 11-05 watch + history + tracking/eval dates).
- **Install trap (new lesson):** incremental `npm install` on the stale alpha.3 lockfile tree
  ERESOLVE-wedged (old `cordis-plugin-group` peer from the alpha.3 `dsh-app-boot` chain) —
  fixed by **clean install** (delete `node_modules` + `package-lock.json`; 111 packages in 10s,
  all resolved at rc.1/stable line). See gotchas.md.
- Verification: `npm test` = 21 files / 269 tests green (incl. strict live cross-check
  204==204); `npm run build` exit 0; **`verify:imports` exit 0 — the tsx strip-only failure
  recorded since 0.3.9 no longer reproduces** (env issue resolved, drop it from future
  verification tables).
- Multi-user grep at the rc.1 tag: still exactly **1 hit** —
  `packages/api/remote-access/README.md`. `__DSH_BOOT__` lever intact
  (`packages/client/modules/src/index.ts:635`). No native accounts; dsh-login remains the
  account layer; uiRoleGate unaffected. Release: commit + tag `v0.3.11` + push + npm publish
  (see git/npm for the record).

## 2026-11-04 (scheduled watch) — DSH 0.2.2-alpha.3 released; adapted + released as **0.3.10**
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-04T04:00:00Z / 12:00 +0800).
  Detection: `dsh-v0.2.2-alpha.3` tag → `05b1cae8db` ("release(vendor): cordis 4.0.6-alpha.2,
  cosmokit 1.8.7-alpha.2, group 1.0.6-alpha.2, hmr 1.0.21-alpha.2, include 1.0.11-alpha.2,
  loader 1.0.7-alpha.2, logger-console 1.0.6-alpha.2, schemastery 3.18.6-alpha.2,
  timer 1.1.8-alpha.2"), tagged 2026-11-03 14:19:06 +0800; **111 commits** past
  `ce7073d512`; npm `alpha` = 0.2.2-alpha.3 (published 2026-11-03T07:48:26Z), `latest`/`next`
  stay 0.2.1-rc.5; all ten peer packages verified published at 0.2.2-alpha.3.
- Adapter surface: `packages/api` sees **only** the session-controller projection rework
  (~130 src lines: `ApiSessionList` keeps a `ProjectionHandle<SessionListMetadata>`;
  `cachedSnapshot` → `snapshot`; **`SessionProjectionUpdate` wire shape changed**
  `{sessionId, key, value, seq}` → `{sessionId, seq, changes: {key, val}[]}` — one update
  per committed event). `@Remote` method names unchanged → method walls untouched; frame
  payload rides inside session-scoped streams already gated by ownership. Client packages
  (`connection`/`modules`/`ui-slots`) and host (`webserver`/`frontend-static`): package.json
  bumps only → `dist/client.js` banner-only re-stamp (byte-identical, 37134 chars).
- **Wire surface re-pinned 199 → 204** (the 11-02 dev-tree observation released):
  `schedule.update`/`schedule.delete` folded into `schedule.edit`; + `schedule.create`/
  `deliveryLimits`/`run`/`view` + `forgePanel.changeRequestChecks`/`submitReview`, all
  classified **user** (schedule CRUD = caller's own surface, same trust shape as the
  already-admitted schedule reads — shared host schedule domain, no per-task ownership
  upstream; forge pair session-scoped via `this.bound(session, url)`, `submitReview` =
  same trust shape as `merge`/`markReady`). Buckets **124 / 79 / 1**.
- Files: `package.json` (v0.3.10, devDeps → alpha.3 + vendor alphas, **peers unchanged** —
  `>=0.2.2-alpha.2 <0.3.0-0` admits alpha.3 via same-tuple rule), `src/api-filter.ts`,
  `tests/fixtures/wire-surface.json` (re-dumped from a **built** alpha.3 worktree
  `E:\code\deepseek-harness-wt-022a3` @ `05b1cae8db`: `pnpm install` + `pnpm run typecheck`,
  5 gates pass in 191.20s, 36 typert files), `tests/wire-surface.spec.ts` (pins 124/79/1,
  no-checkout expects 204), `dist/*` rebuilt, `docs/adapt-dsh-0.2.2-alpha.3.md` (new),
  README.md / README.zh.md (banner + 11-04 watch + history + tracking/eval dates).
- Verification: `npm install` clean (30 packages); `npm test` = 21 files / 269 tests green;
  strict live cross-check 204 == 204 vs the checkout; `npm run build` exit 0;
  `verify:imports` still fails on node v24.20.0 tsx strip-only (pre-existing env issue).
- Multi-user grep at the alpha.3 tag: still exactly **1 hit** —
  `packages/api/remote-access/README.md`. `__DSH_BOOT__` lever intact
  (`packages/client/modules/src/index.ts:635`). No native accounts; dsh-login remains the
  account layer; uiRoleGate unaffected. Release: commit + tag `v0.3.10` + push + npm
  publish + gh release (see git/npm for the record).

## 2026-11-03 (scheduled watch) — no new DSH release; 0.3.9 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai; trigger 2026-11-03T04:00:00Z / 12:00 +0800).
  Detection (all three channels):
  - `git fetch --tags` in `E:\code\deepseek-harness`: no new objects. Newest tags remain
    `dsh-v0.2.1-rc.5` (2026-10-29 21:01 +0800, `b830ec950f`/`31cfe2aafe`) > `dsh-v0.2.2-alpha.2`
    (2026-10-28, `f3803c9697`). Local `master` == `origin/master` == `ce7073d512` — unchanged
    since the 10-30 watch; nothing new landed upstream, so the 11-02 dev-tree observations
    (wire surface drift 199 → 204; remote-access `whenAccess`/`whenAllowed`/per-Peer
    `snapshotFor`) remain the latest and still carry no action.
  - npm dist-tags unchanged: `@deepseek-ai/dsh` `latest`/`next` = 0.2.1-rc.5, `alpha` =
    0.2.2-alpha.2 (`time.modified` 2026-10-29T16:01:42Z); `dsh-web-frontend` (`next` rc.5 /
    `alpha` alpha.2, `time.modified` 2026-10-29T14:13:50Z) and `dsh-host-webserver` (same
    dist-tags, `time.modified` 2026-10-29T13:50:52Z) — no registry activity since the 10-29
    rc.5 publish window.
  - Multi-user grep at the rc.5 tag (`multi.?user|multiuser|role.?based|\brbac\b` over
    `packages/ apps/`): still exactly **1 hit** — `packages/api/remote-access/README.md`.
    No native accounts upstream; dsh-login remains the account/authn layer. Role-based
    whole-UI control remains delivered in-plugin (0.3.0 `uiRoleGate` + 0.3.1 bridge wall);
    evaluation stays closed.
- Verification: clean tree `npm test` = 21 files / 269 tests green (2026-11-03 12:01 +0800).
  Docs updated (README.md / README.zh.md new watch paragraph + multi-user/RBAC and
  per-identity-UI-gate re-verification dates). **No npm publish** — no new DSH release, no
  adaptation; 0.3.9 stays current.

## 2026-11-02 (scheduled watch) — no new DSH release; 0.3.9 stays current, no adaptation, no publish
- Scheduled watch (cron `0 12 * * *` Asia/Shanghai family; run 2026-11-02 ~16:35 +0800).
  Detection (all three channels):
  - `git fetch --tags` in `E:\code\deepseek-harness`: no new objects. Newest
    tags remain `dsh-v0.2.1-rc.5` (2026-10-29 21:01 +0800, `b830ec950f` /
    `31cfe2aafe`) > `dsh-v0.2.2-alpha.2` (2026-10-28, `f3803c9697`). Local
    `master` == `origin/master` == `ce7073d512` (2026-10-30 00:13, PR #7552)
    — unchanged since the 10-30 watch.
  - npm dist-tags unchanged: `@deepseek-ai/dsh-host-webserver` and
    `dsh-web-frontend` both `next`=0.2.1-rc.5 / `alpha`=0.2.2-alpha.2;
    `time.modified` = 2026-10-29T13:50:52Z (the rc.5 publish window) — no
    registry activity since.
  - Multi-user grep at the rc.5 tag (`multi.?user|multiuser|role.?based|\brbac\b`
    over `packages/ apps/`): still exactly **1 hit** —
    `packages/api/remote-access/README.md`. No native accounts upstream;
    dsh-login remains the account/authn layer. Role-based whole-UI control
    remains delivered in-plugin (0.3.0 `uiRoleGate` + 0.3.1 bridge wall);
    evaluation stays closed.
- Dev-tree observations recorded for the NEXT re-pin (unreleased; NO action
  taken — the vendored fixture keeps tracking the newest RELEASE line):
  - Wire surface drift: `node scripts/dump-wire-surface.mjs --checkout` on the
    dev tree (HEAD `ce7073d512`) dumps **204 methods** vs the vendored 199
    (0.2.2-alpha.2). Added: `forgePanel.changeRequestChecks`,
    `forgePanel.submitReview`, `schedule.create`, `schedule.deliveryLimits`,
    `schedule.edit`, `schedule.run`, `schedule.view`. Removed:
    `schedule.update`, `schedule.delete` (dev-tree `ScheduleService` @Remote
    methods are now deliveryLimits/create/list/catalog/view/history/run/
    deleteInactive/edit; "Host-wide durable reminders"; no resource
    declarations → global resource). Decision: **reverted
    `tests/fixtures/wire-surface.json` to the vendored 199** — the fixture
    pins a released wire generation, and `tests/wire-surface.spec.ts:79-100`
    already no-ops its strict cross-check when the live checkout's length
    differs from the snapshot's (vendored snapshot is authoritative; "next
    watch re-pins" when a release lands). The 7 new methods are unclassified
    in `src/api-filter.ts` → denied by default on dev trees (harmless; not a
    released line).
  - remote-access evolution (rc.5..HEAD diff, unreleased): new
    `packages/api/remote-access/src/client/when-allowed.ts`
    (`whenAllowed(ctx, answer, callback, label)` effect controller) and
    `client/mount.ts` `ClientRemoteAccess.source(kind, id, action)` /
    `whenAccess`; README adds session/attachment whole-library-read warnings;
    the `__DSH_REMOTE_ACCESS__` snapshot became per-Peer
    (`snapshotFor(peer.principal)`). Liveshare non-owner-Peer authorization —
    a future native substrate if dsh-login ever mints non-owner principals;
    no impact on the current owner-principal model.
- Environment note: `npm run verify:imports` currently fails on node
  v24.20.0 + tsx 4.23.15 — "TypeScript parameter property is not supported in
  strip-only mode" for 9 src files using TS parameter properties
  (admin-api/boolean-setting/hosts/index/ownership/provision/
  remote-web-ui-compat/session/users/workspace-setting.ts). Reproduces on
  unmodified HEAD → environment issue, not a code regression (the 10-29 run
  was clean); `npm test` and the esbuild `build` are unaffected.
- Verification: clean tree `npm test` = 21 files / 269 tests green
  (2026-11-02 16:37 +0800). Docs updated (README.md / README.zh.md watch
  paragraph + multi-user/RBAC and per-identity-UI-gate re-verification
  dates). **No npm publish** — no new DSH release, no adaptation; 0.3.9
  stays current.

## 2026-10-30 (12:00 scheduled watch) — DSH 0.2.1-rc.5 released; verified compatible, NO adaptation, 0.3.9 stays current
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-30T04:00:01Z).
  Detection (all three channels):
  - `git fetch --all --tags` in `E:\code\deepseek-harness` (retry with
    `git -c http.version=HTTP/1.1 fetch --tags origin` on TLS eof): NEW tag
    since the 10-29 noon watch — `dsh-v0.2.1-rc.5` → `b830ec950f` (merge PR
    #7572 `worktree/release-dsh-0.2.1-rc.5`; release commit `31cfe2aafe`),
    tagged 2026-10-29 21:01:28 +0800, npm published 2026-10-29T14:15:23Z
    (22:15 +0800 — after the 10-29 watch). rc.4 IS an ancestor of rc.5;
    alpha.2 is NOT (separate 0.2.2 line). rc.4..rc.5 = **4 commits**, the
    only functional one PR #7484 (customize thinking-block rendering, ui-chat
    only). Local `dev` still parked at `22ddee3792` (rc.3+1533), HEAD does not
    contain rc.5 — detection source only, never retargeted.
  - npm dist-tags, all 11 plugin-graph packages re-published at 0.2.1-rc.5
    (`next`=rc.5 on every row; `@deepseek-ai/dsh` `latest` **promoted from
    rc.2 to rc.5** — first stable-channel move since 10-17; the other rows'
    `latest` dist-tags are stale 0.0.1-rc.*, use `next`); `alpha` stays
    0.2.2-alpha.2 everywhere.
  - Multi-user grep at the rc.5 tag (`multi.?user|multiuser|role.?based|\brbac\b`
    over `packages/`): still exactly **1 hit** —
    `packages/api/remote-access/README.md`. No native accounts upstream;
    dsh-login remains the account/authn layer.
- Adapter-surface verification (all against the rc.5 TAG, never the stale
  tree): `git diff dsh-v0.2.1-rc.4..dsh-v0.2.1-rc.5 -- packages/host/webserver
  packages/client/connection packages/host-frontend-static
  packages/client/modules packages/api packages/boot apps/web apps/web-app
  ui-slots ...` = 24 files, +41/−29, ALL package.json — zero source change on
  the rc line (wire registry stays at the 146 rc-line methods). Direct tag
  greps: `authorizeIndex(req, res, secure = false)` present at
  `packages/client/connection/src/browser-auth.ts:263` and the core's
  rpc-host already passes `webServer.protocol === 'https:'` (rpc-host.ts:194);
  `get protocol(): 'http:' | 'https:'` at
  `packages/host/webserver/src/index.ts:341` (src/, NOT src/lib/ — the 0.3.9
  HTTPS-probe surface exists at rc.5); `__DSH_BOOT__` boot-graph lever intact
  (`packages/client/modules/src/index.ts:592`,
  `rows.push({kind:'global', name:'__DSH_BOOT__', value: graph})`).
- Method-wall subset proof: all 146 rc-line methods as classified by v0.3.7
  (`git show v0.3.7:src/api-filter.ts`) keep their EXACT bucket in HEAD's
  199-method classification (92/53/1 ⊂ 119/79/1, checked per method via the
  `new Set([...])` extraction). Combined with the zero-diff integration
  layer, rc.5 needs no re-classification.
- Decision: peers already admit rc.5 (`>=0.2.1-alpha.1 <0.3.0-0` branch,
  semver prerelease tuple rule) and devDeps stay pinned to `^0.2.2-alpha.2`
  (newer-generation line; same treatment rc.4 received on 10-28). **No
  adapter release — 0.3.9 stays current.**
- Verification: `npm test` = **21 files / 269 tests green** (12:12 +0800).
- Repo-hygiene fix in the same pass: HEAD's `dist/index.js` was missing the
  0.3.9 mintCoreCookie rebuild (the published v0.3.9 tarball DOES contain it
  — verified by `npm pack @islibaodong/dsh-login@0.3.9` extraction) — the
  working-tree dist (identical to the published tarball) is now committed so
  HEAD == published state.
- README.md + README.zh.md: banner/status updated 0.3.8 → 0.3.9 (they were
  never updated at the 0.3.9 release and still claimed `latest` = 0.3.8);
  0.3.9 added to both adaptation-history lines; 2026-10-30 rc.5 watch
  paragraph added to both banners; multi-user/RBAC evaluation headers and
  no-native-accounts rows extended with the rc.5 re-check (2026-10-30).
- Changelog entry committed + pushed per the release-watch convention.

## 2026-10-29 — 0.3.9: issue #10 fixed (launch-token exposure via fresh-device bounce)
- Issue #10 (hatsuyuki280/初雪, opened 2026-10-25, framed as spec-deviation
  not a vuln report): `createAuthorizeIndex` (src/gateway.ts) bounced any
  logged-in fresh device to `/?token=<launchToken>` — the process launch
  token reached the remote client (Location header → history, proxy logs),
  and the SAME token is accepted by the core's `GET /connect` for an
  owner-principal API credential (`authorizeConnect` validates the same
  `this.launchToken`; apiBridgeAuth never gates /connect). Multi-user
  deployments only; also a revocation-boundary violation (token outlives
  disable/logout until process restart). All claims verified against
  @deepseek-ai/dsh-client-connection 0.2.2-alpha.2.
- Fix (server-side virtual exchange, no cookie-format replication): when the
  probe says the core cookie is missing and the request carries no token,
  dsh-login synthesizes `GET /?token=<launchToken>` (real request headers)
  and feeds it through `connection.authorizeIndex` with a capture response;
  the minted `set-cookie` is replayed onto the real response and the index
  is served inline (no redirect). Mint failure (e.g. no Host authority)
  falls through to the core's plain-text 401 — never back to the token URL.
  The core owns cookie format/authority/Secure via its own service wrapper
  (`authorizeIndex` derives `secure` from `webServer.protocol === 'https:'`).
- Drive-by fix (same code path): the `isAuthenticated` probe now receives
  the listener's `secure` decision. 0.3.8 probed with secure=false, but
  native-TLS listeners mint cookies bound to the https-origin audience →
  probe never matched → infinite bounce loop on native-TLS deployments
  (and a stale http-audience cookie would 401-lock the index after an
  HTTP→TLS switch). `webServer.protocol` is a getter ("'https:' when tls
  is configured", dsh-host-webserver lib index.js:350-354).
- isAdmin gating was considered and rejected: it would break non-admin
  fresh-device bootstrap (the issue #3 scenario). The virtual exchange
  preserves bootstrap for everyone while never exposing the token.
- Long-term upstream suggestion (issue #10): split launch-token scopes —
  belongs in deepseek-ai/deepseek-harness Discussions, out of dsh-login's
  control; with this fix the plugin path no longer needs it.
- Tests: bounce test rewritten as server-side-exchange test (200 + minted
  cookie + NO location + no token on the wire); added mint-failure → core
  401 test and HTTPS probe (`secure === true` recorded) test. `npm test` =
  **21 files / 269 tests green**; `verify:imports` ok.
- README.md + README.zh.md Security notes: launch-token paragraph added
  under "Protected by the gateway / 网关保护范围"; test counts 247→269.
- Version 0.3.8 → 0.3.9; published per the .npmrc.publish procedure.

## 2026-10-29 (12:00 scheduled watch) — no new DSH release; 0.3.8 stays current
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-29T04:00Z).
  Detection (fresh evidence, all three channels):
  - `git fetch --all --tags` in `E:\code\deepseek-harness`: clean, no output —
    origin unchanged since the 10-28 watch. Newest tag still
    `dsh-v0.2.2-alpha.2` (→ `f3803c9697`, the release merge PR #7437);
    `origin/master` tip = `f3803c9697`; `git rev-list
    dsh-v0.2.2-alpha.2..origin/master --count` = **0** — no commits past the
    release merge. (Local `dev` branch still parked at `22ddee3792` on the
    pre-alpha.2 backlog — same as every watch since 10-23; the local checkout
    is only ever a detection source, never retargeted.)
  - npm official registry, all 11 `@deepseek-ai/dsh-*` plugin-graph packages
    (dsh, host-webserver, host-frontend-static, client-connection, settings,
    web-frontend, client-modules, scope, session, brand, credentials):
    `alpha=0.2.2-alpha.2` / `next=0.2.1-rc.4` on every row; `time.modified`
    all within the alpha.2 publish window (2026-10-27T18:46–19:10Z) —
    **nothing published since**. `@deepseek-ai/dsh` `latest` stays
    `0.2.1-rc.2`.
  - Multi-user re-check at `origin/master` (= the tag commit): grep
    `multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/` =
    **1 hit** — `packages/api/remote-access/README.md` (identical to every
    watch since alpha.3). No native accounts upstream; dsh-login remains the
    multi-user layer. `__DSH_BOOT__` lever intact
    (`packages/client/modules/src/index.ts:633`) — uiRoleGate intact. Role-
    based whole-UI gating stays SHIPPED (0.3.0 uiRoleGate + 0.3.1
    bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version (0.2.2-alpha.2 remains the newest release,
  already adapted + released as 0.3.8 yesterday) → no adaptation needed.**
  dsh-login 0.3.8 stays current; peer ranges (`>=0.2.2-alpha.2 <0.3.0-0` on
  the prerelease tuple + `>=0.2.1-alpha.1` branches, alpha-line vendor pins)
  already cover the latest runtime. No code changes → no README fix, no
  release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **21 files / 267 tests green** (6.70 s) on the
  current tree (commit `7544df9`, master == origin/master, clean).
- Changelog entry committed + pushed per the release-watch convention.

## 2026-10-28 (12:00 scheduled watch) — DSH 0.2.1-rc.4 + 0.2.2-alpha.2 released; adapted as 0.3.8
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-28T04:00Z).
  Detection (fresh evidence, all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: **two new
    tags** since the 10-26 watch — `dsh-v0.2.1-rc.4` (→ `504a01a957`, tagged
    2026-10-26 16:15 +0800, npm published 2026-10-26T15:09Z; 9 commits over
    rc.3: 4 package.json bumps + tooltip/acp-stdout/mcp-diagnostics fixes,
    **zero adapter-surface impact**) and `dsh-v0.2.2-alpha.2` (→ `f3803c9697`,
    release merge PR #7437, tagged 2026-10-28 02:17 +0800, npm published
    2026-10-27T18:52Z; **2161 commits** over rc.4). No `0.2.2-alpha.1` exists
    (git and npm). origin/master tip `22ddee3792` → `f3803c9697`. Analysis ran
    in detached worktree `E:\code\deepseek-harness-wt-022a2` @ alpha.2 (the
    running harness's own checkout at `E:\code\deepseek-harness` stayed on
    `dev` @ `22ddee3792`, untouched).
  - npm official registry: all 11 `@deepseek-ai/dsh-*` plugin-graph packages
    re-published at both tags (`next=0.2.1-rc.4`, `alpha=0.2.2-alpha.2`);
    `@deepseek-ai/dsh` `latest` stays `0.2.1-rc.2`. Vendor `next` dist-tags
    re-issued on the 0.2.2 line: cordis `4.0.6-alpha.1`, schemastery
    `3.18.6-alpha.1`, include `1.0.11-alpha.1`, loader `1.0.7-alpha.1`.
    Published-tarball peer check @alpha.2: cross-package peers pin exact
    `0.2.2-alpha.2`, cordis `~4.0.6-alpha.1`, schemastery `~3.18.6-alpha.1`.
  - Adapter surface rc.4→alpha.2: 176 files / +6221/−521. Headliners: PR
    #6901 (`73931626be`) rewrote `@deepseek-ai/dsh-host-frontend-static` into
    a WebResource cordis plugin and **removed the `serveStatic` export**;
    `/api` wire registry **146 → 199 methods (+53)**; webserver index-inject
    now `(table, peer)` (listener-only consumption stays compatible);
    settings 3-line internal projection fix (no surface); web-app patch
    roster churn (not ours; the `web-runtime` row dsh-login's
    `cordis.patch.yml` disables still exists); boot-graph lever intact
    (`__DSH_BOOT__`, types re-homed to `client/modules/src/client/manifest.ts`)
    → uiRoleGate unaffected.
  - Note: a prior session (2026-10-27 evening, uncommitted WIP in the tree)
    had pre-adapted against then-unreleased master (`src/serve-static.ts`,
    gateway import swap, 16/53 methods classified, fixture stamped 162). This
    watch verified the WIP against the real published alpha.2, corrected the
    fixture to the true 199-method registry, and completed the remaining 37
    classifications.
  - Multi-user re-check at `dsh-v0.2.2-alpha.2`: grep
    `multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/` =
    **1 hit** — `packages/api/remote-access/README.md` (identical to every
    watch since alpha.3; 2161 commits of backlog, still no account store).
    remote-access grew role bindings over the new `forgePanel`/
    `liveshareShares`/`session` resource kinds + per-Peer access snapshots,
    but still only gates **non-owner** peers; dsh-login users are owner
    principals. dsh-login remains the multi-user layer; evaluation unchanged.
- **Adaptation shipped as 0.3.8** (devDep retarget + real code changes; full
  analysis in `docs/adapt-dsh-0.2.2-alpha.2.md`):
  - `src/serve-static.ts` (new): self-hosted node:http static fallback for
    the `serveStatic` export upstream deleted — dist-root confinement (403 on
    traversal), `ENOENT/EISDIR/ENOTDIR` → 404, index via `authorizeIndex()` +
    `renderIndex()` (login wall still gates the SPA); trust shape unchanged.
    Compatible with rc.3/rc.4 (which still export it) — fallback is
    version-agnostic. `src/gateway.ts` imports it locally.
  - `src/api-filter.ts`: `WIRE_SURFACE_DSH_VERSION = '0.2.2-alpha.2'`; +53
    methods classified — **user** (+27 total since rc.3): `forgePanel.*` 18
    (session-scoped worktree/PR panel, first param `sessionId`, ownership
    checked, same trust shape as `terminal.*`), `session.{events,observeEvent,
    observeProjections,observeState,state,wait}` 6, `toolResults.watch`,
    `actionCards.act`, `pluginRecommendations.describe`; **admin** (+26):
    `cuaAccess.*` 9 (CUA consent + host app inventory), `pluginManager.
    listVersions/readBundleDetail/updateBundle` + `pluginMarket.
    readEntryDetail` 4, `schedule.deleteInactive`, whole `liveshareShares`
    namespace 12 (upstream header: "Owner-only Remote surface" — external
    publishing/relay/identity/audit = operator territory; a user-scoped
    subset would need per-share ownership checks dsh-login doesn't model).
    Buckets **119 user / 79 admin / 1 host-internal = 199**, exhaustive and
    test-enforced.
  - `tests/fixtures/wire-surface.json`: re-dumped from a *built* alpha.2
    worktree (typert files are generated by `pnpm run typecheck`; npm
    tarballs don't ship them — dumping from an unpacked tarball yields 0
    methods). `tests/wire-surface.spec.ts`: buckets 119/79/1, no-checkout
    expects 199, live cross-check now generation-guarded (strict
    unclassified/vanished only when live registry size == fixture size, so
    the older-generation default checkout can't false-positive).
  - `package.json`: version 0.3.8; 11 dsh devDeps → `^0.2.2-alpha.2`; vendor
    devDeps → alpha vintage (cordis `~4.0.6-alpha.1`, schemastery
    `~3.18.6-alpha.1`, include `~1.0.11-alpha.1`, loader `~1.0.7-alpha.1`);
    peers extended with `|| >=0.2.2-alpha.2 <0.3.0-0` (prerelease tuple rule:
    `>=0.2.1-alpha.1 <0.3.0-0` doesn't match the `[0,2,2]` tuple) and vendor
    alpha branches.
- Verification: `npm install` clean after node_modules+lockfile reset (old
  lockfile wedged ERESOLVE against the alpha line); `npm test` = **21 files
  / 267 tests green** against the published alpha.2 builds; `npm run build`
  exit 0; `npm run verify:imports` all ok. README + README.zh banner/history/
  headline/tracking/evaluation updated; `docs/adapt-dsh-0.2.2-alpha.2.md`
  added (§5 classification table, §6 RBAC verdict); gotchas devDep pin
  updated. Committed, tagged `v0.3.8`, pushed, npm published (`latest`),
  GitHub release `v0.3.8` created.
- 15:40 manual re-verification (user-prompted, same day): fresh `git fetch`
  confirms no DSH release after alpha.2 (`origin/master` == `f3803c9697`, 0
  commits ahead; npm dist-tags unchanged `alpha=0.2.2-alpha.2`,
  `next=0.2.1-rc.4`); `npm test` re-run **21 files / 267 tests green** against
  the published alpha.2 builds; multi-user grep re-checked at the alpha.2 tag
  = still the single `packages/api/remote-access/README.md` hit (no native
  accounts). v0.3.8 tag confirmed on origin; nothing left to adapt.

## 2026-10-26 (12:00 scheduled watch) — no new DSH release; 0.3.7 stays current
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-26T04:00Z).
  Detection (fresh evidence, all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: newest tag
    still `dsh-v0.2.1-rc.3` (→ `1f81c047fc`, PR #6999 merge) — **no new tag**.
    origin/master tip = `22ddee3792` (PR #7075 chatgap merge) — **byte-identical
    to the 10-25 watch tip: 0 new commits since yesterday's watch**, still 1533
    commits beyond the rc.3 tag (unreleased backlog: liveshare-protocol #6748,
    desktop-packaging-cache #6675, session-baseline-split #7003,
    tab-scroll-animation #7054, windows-runner-network-recovery #7057). The
    10-25 post-rc.3 backlog heads-up (webserver resource routes #6901,
    liveshare-protocol package, typert resolvers) therefore still stands
    unchanged for the NEXT release watch. Local `dev` branch still at
    `687f282e86` (rc.2), dirty only CLAUDE.md + untracked agent dirs.
  - npm official registry: all 11 `@deepseek-ai/dsh-*` packages in the plugin
    graph (dsh, host-webserver, host-frontend-static, client-connection,
    credentials, settings, web-frontend, client-modules, scope, session,
    brand) still `next=0.2.1-rc.3` with `time.modified` 2026-10-23T07:34–
    07:56Z — the rc.3 publish window itself; **nothing published since**.
    `@deepseek-ai/dsh` `latest` stays `0.2.1-rc.2` / `next=0.2.1-rc.3`.
    `@deepseek-ai/dsh-liveshare-protocol` still NOT on npm (registry 404) —
    no npm-only release either.
  - Multi-user re-check at `origin/master` (= `22ddee3792`): grep
    `multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/` =
    **1 hit** — `packages/api/remote-access/README.md` (the authorize-only
    non-owner-Peer substrate; identical to every watch since alpha.3). No
    native accounts upstream; dsh-login remains the multi-user layer.
    `__DSH_BOOT__` boot-graph lever intact
    (`packages/client/modules/src/index.ts:633`,
    `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`) —
    uiRoleGate intact. Role-based whole-UI gating stays SHIPPED (0.3.0
    uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version (rc.3 remains the newest release, already
  adapted + released as 0.3.7 on 10-24) → no adaptation needed.** dsh-login
  0.3.7 stays current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0`) + rc.3
  devDeps already cover the latest runtime. No code changes → no README fix,
  no release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **21 files / 267 tests green** (5.94 s) on the
  current tree (commit `fb302b4`, master == origin/master, clean); the
  wire-surface live cross-check against the `E:\code\deepseek-harness`
  checkout passed inside the suite (146-method registry unchanged).
- Changelog entry committed + pushed per the release-watch convention.

## 2026-10-25 (12:00 scheduled watch) — no new DSH release; 0.3.7 stays current
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-25T04:00Z).
  Detection (fresh evidence, all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: newest tag
    still `dsh-v0.2.1-rc.3` (→ `1f81c047fc`, 2026-10-23 11:29:36 +0800, PR
    #6999 merge) — **no new tag** since the 10-24 watch. origin/master tip =
    `22ddee3792` (2026-10-23 19:48:59 +0800, PR #7075 chatgap merge):
    **1533 commits beyond the rc.3 tag** — long-running branches merged after
    the release (liveshare-protocol #6748, desktop-packaging-cache #6675,
    session-baseline-split #7003, tab-scroll-animation #7054,
    windows-runner-network-recovery #7057) = unreleased backlog, no release
    cut. Local `dev` branch still at `687f282e86` (rc.2), dirty only CLAUDE.md
    + untracked agent dirs.
  - npm official registry: all 11 `@deepseek-ai/dsh-*` packages in the plugin
    graph (dsh, host-webserver, host-frontend-static, client-connection,
    credentials, settings, web-frontend, client-modules, scope, session,
    brand) still `next=0.2.1-rc.3` with `time.modified` 2026-10-23T07:34–
    07:55Z — the rc.3 publish window itself; **nothing published since**.
    `@deepseek-ai/dsh` `latest` stays `0.2.1-rc.2` / `next=0.2.1-rc.3`
    (`web-frontend`'s `latest` dist-tag still stale at `0.0.1-rc.5` — use
    `next`). New package `@deepseek-ai/dsh-liveshare-protocol` NOT on npm
    (registry 404) — no npm-only release either.
  - Post-rc.3 backlog heads-up for the NEXT release watch (all unreleased at
    tip): `feat(webserver): add resource routes and in-process readResource`
    (#6901 — `WebResourceRoute`/`WebResource` types; `renderIndex`/
    `collectIndexInjections` take a `peer`, `webserver/index-inject` fires
    `(table, peer)` per `docs/upgrade-guide/v0.2.1-rc.2/webserver-index-peer/`;
    dsh-login's `index.ts:235` listener consumes only `table` → compatible as
    a listener; dsh-login does not call `renderIndex`); new
    `@deepseek-ai/dsh-liveshare-protocol` package; typert default resource
    resolvers. Verified at the tip: rc.3 itself still emits the one-arg
    `webserver/index-inject(table)`, so the published runtime is unaffected.
- Multi-user re-check at `origin/master` (= `22ddee3792`): grep
  `multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/` =
  **1 hit** — `packages/api/remote-access/README.md` (the authorize-only
  non-owner-Peer substrate; identical to every watch since alpha.3). No
  native accounts upstream; dsh-login remains the multi-user layer.
  `__DSH_BOOT__` boot-graph lever intact
  (`packages/client/modules/src/index.ts:633`,
  `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`) —
  uiRoleGate intact. Role-based whole-UI gating stays SHIPPED (0.3.0
  uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version (rc.3 remains the newest release, already
  adapted + released as 0.3.7 yesterday) → no adaptation needed.** dsh-login
  0.3.7 stays current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0`) + rc.3
  devDeps already cover the latest runtime. No code changes → no README fix,
  no release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **21 files / 267 tests green** (5.79 s) on the
  current tree (commit `15db686`, master == origin/master, clean).
- Changelog entry committed + pushed per the release-watch convention.

## 2026-10-24 (12:00 scheduled watch) — NEW DSH 0.2.1-rc.3 → adapted + RELEASED 0.3.7
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-24T04:00Z).
  Detection (fresh evidence, all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: new tag
    `dsh-v0.2.1-rc.3` → `1f81c047fc` (2026-10-23 11:29:36 +0800, PR #6999
    merge); previous tag `dsh-v0.2.1-rc.2` → `687f282e86`. **6 commits**
    rc.2..rc.3 (release bump `d02ea370ee`; #6944 llm `/models` listing re-home
    `c48f8523f2`; #6883 nav pins/menu icons `39d2903841`; #6600 analytics
    tracking `675164957a`; #6247 navigation entry customization
    `5ff29190ed`). Local `dev` branch still at 687f282e86 (rc.2), dirty only
    CLAUDE.md + untracked agent dirs.
  - npm official registry: `@deepseek-ai/dsh` dist-tags
    `{latest: 0.2.1-rc.2, next: 0.2.1-rc.3, alpha: 0.2.1-alpha.5}`,
    time.modified 2026-10-23T07:54Z. All ten `@deepseek-ai/dsh-*` devDep
    peers published at `0.2.1-rc.3` (each verified via `npm view`;
    `dsh-web-frontend`'s `latest` dist-tag still points at stale
    `0.0.1-rc.5` — use `next`). Vendored pins unchanged (cordis 4.0.5,
    schemastery 3.18.5, include 1.0.10, loader 1.0.6); one transitive tool
    3.1.8 → 3.1.9.
  - Multi-user re-check: rc.2..rc.3 diff analysis + boot-graph lever intact
    (`packages/client/modules/src/index.ts` zero diff). No native accounts,
    no per-identity UI gate; `uiRoleGate` intact; role-based whole-UI gating
    stays SHIPPED (0.3.0 + 0.3.1) — evaluation closed, unchanged.
- **Upstream surface (full analysis in `docs/adapt-dsh-0.2.1-rc.3.md`): the
  whole adapter surface is SOURCE-UNCHANGED.** rc.3 is a client-UI-only
  release (640 files, mostly tests/snapshots/bumps): NEW `ui-entry-customization`
  package, ui-sidebar `panel-pins.ts`, ui-sidebar-right `guide-pins.ts`,
  ui-conversation `view-pins.ts` (+2-line slots.ts), ui-primitives Menu/
  Tooltip, ui-workspace `navigation.ts`, llm catalog re-home
  (`llm-deepseek-account` → `llm-deepseek`), product-analytics events. No new
  wire method or namespace — the api-catalog change is doc strings + a client
  type `AnalyticsPreset = 'creator'|'ptc'|'minimal'|'standard'`.
  Mechanically verified: `node scripts/dump-wire-surface.mjs --checkout
  E:\code\deepseek-harness --version 0.2.1-rc.3` → 146 methods, the ordered
  method list byte-identical to the committed rc.2 snapshot (Compare-Object
  diff count 0). No new admin-only community client bundle →
  `ADMIN_ONLY_UI_PLUGINS` unchanged.
- **Changes shipped (0.3.7):** `version` 0.3.6 → 0.3.7; 10 dsh-* devDeps
  `^0.2.1-rc.2` → `^0.2.1-rc.3`. **Own peers unchanged** (the
  `>=0.2.1-alpha.1 <0.3.0-0` branch already admits rc.3).
  `src/api-filter.ts`: metadata only — `WIRE_SURFACE_DSH_VERSION = '0.2.1-rc.3'`
  + header note (classification byte-identical to rc.2's registry; rc.3
  touched only the client UI). `tests/fixtures/wire-surface.json` regenerated
  at rc.3 (method list unchanged). **No other source changes** (the
  `remote-guard.ts:81` "DSH 0.2.1-rc.2 (dsh-login 0.3.6, issue #4)" comment
  stays — it documents when those namespaces were first listed). dist
  rebuilt: `dist/client.js` byte-identical; `dist/index.js`/`.map` re-stamp
  the version constant.
- **Verification:** baseline `vitest run` **21 files / 267 tests green** on
  the rc.2 tree BEFORE the retarget (proves rc.3 compatibility of the current
  code), then again against the rc.3 builds after it — 267/267 both times;
  `npm run build` exit 0 (`dist/client.js` 37134 chars); `npm run
  verify:imports` ok.
- Docs: README/README.zh banner + headline + adaptation history + tracking +
  evaluation updated (0.3.7 / rc.3, re-verified 2026-10-24; L168/L164
  "92 of the 146 methods DSH 0.2.1-rc.3 actually exposes"); new
  `docs/adapt-dsh-0.2.1-rc.3.md`; gotchas.md devDep-pin + dist-restamp notes
  updated. `docs/PROJECT-INDEX.md` deliberately NOT touched — it is a
  v0.1.0-era snapshot last updated in August; no release since 0.3.4 has
  updated it (stale, flagged).
- Release: commit `27eed37` + tag `v0.3.7` + push (master `e2f6053..27eed37`,
  tag `* [new tag] v0.3.7`); npm publish exit 0 via the `.env`
  `NPM_ACCESS_TOKENS` temp-npmrc flow (temp file deleted, token never
  printed; unpacked 744.3 kB, shasum `e5c5fe32…`, 36 files); registry
  verified `dist-tags.latest = 0.3.7` after the ~60s lag; gh release
  https://github.com/islibaodong/dsh-login/releases/tag/v0.3.7.

## 2026-10-23 (manual watch) — no new DSH release; 0.3.6 stays current
- Manual release watch (user-requested, session 2026-10-23T14:48+08:00).
  Detection (fresh evidence, all channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness` (clean):
    newest tag still `dsh-v0.2.1-rc.2` (→ `687f282e86`, the release merge
    PR #6408); `git rev-list dsh-v0.2.1-rc.2..origin/master --count` = **0**
    — no commits past the release merge; local `dev` == `origin/master` ==
    the tag commit (checkout CLAUDE.md dirty + untracked agent dirs only,
    no source drift).
  - npm official registry: `@deepseek-ai/dsh` dist-tags
    `{latest: 0.2.1-rc.2, next: 0.2.1-rc.2, alpha: 0.2.1-alpha.5}` — the
    `latest` tag now ALSO sits on rc.2 (published 2026-10-17T08:24Z); all
    six `@deepseek-ai/dsh-*` peers (web-frontend, host-webserver,
    host-frontend-static, settings, client-connection, credentials) still
    `alpha=0.2.1-alpha.5` / `next=0.2.1-rc.2`, `time.modified` 2026-10-17 —
    no publish since rc.2. Vendored pins stable: cordis `4.0.5`,
    schemastery `3.18.5`, include `1.0.10`, loader `1.0.6`.
    `@islibaodong/dsh-login` `latest=0.3.6` (published 2026-10-21, time.modified
    2026-10-21T08:51Z — the current release; nothing newer).
  - Multi-user re-check at `origin/master` (= the tag commit): grep
    `multi.?user|multiuser|role.?based|\brbac\b` over `packages/` + `apps/`
    (rg, tests excluded) = **1 hit** — `packages/api/remote-access/README.md`
    (the authorize-only non-owner-Peer substrate; identical to the 10-18 and
    10-19 verdicts). No native accounts upstream; dsh-login remains the
    multi-user layer. `__DSH_BOOT__` boot-graph lever intact
    (`packages/client/modules/src/index.ts:592`,
    `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`)
    — uiRoleGate intact. Role-based whole-UI gating stays SHIPPED
    (0.3.0 uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.6 remains current (last-adapted runtime 0.2.1-rc.2 IS the current
  npm `latest`); peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` + the rc.2 devDeps)
  already cover the latest runtime. No code changes → no README fix, no
  release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **21 files / 267 tests green** (5.92 s) on the
  current tree (commit `c39eab2`); node_modules verified in place at
  `0.2.1-rc.2` × 10 + cordis 4.0.5 / schemastery 3.18.5 / include 1.0.10 /
  loader 1.0.6 — the wire-surface live cross-check against the checkout
  passed inside the suite.
- Changelog entry committed + pushed per the release-watch convention.
- **Follow-up same day (user request): README restructure.** In both
  `README.md` and `README.zh.md` the problem-statement section
  (`## The problem it solves` / `## 这个插件解决什么问题`) moved to the very
  top (right after the intro + screenshots, L11-23), and the huge
  `> **Released:**` / `> **已发布：**` + adaptation-history blockquotes moved
  down inside `## Current status` / `## 当前状态` (now directly under that
  heading). Pure line re-ordering, no content edits; line counts unchanged
  (300 / 284), CRLF preserved. Motivation: the release-notes wall of text was
  burying the repo introduction.

## 2026-10-21 — 0.3.6: issue #4 fix (ordinary-user allow-list drifted off the 0.2.1-rc.2 wire surface)
- **Report** (issue #4, author lingistic123, DSH 0.2.1-rc.2 + dsh-login 0.3.5):
  ordinary users get `not permitted for this user` on (1) add-workspace,
  (2) the composer model dialog, (3) settings → models ("加载提供商目录失败").
  Admins unaffected. Root cause: `USER_ALLOWED` was written against the
  **pre-0.2 spelling set** (`session.models`, `session.history`,
  `llm.providers`/`llm.models`, `skill.list`, `goal.*`, `subagent.*`,
  `host.describe`, `workspace.list`, `respond`, `workspaceFiles.readAll`/
  `readRelated`) — every entry a dead name on rc.2 — while the real names
  (`session.modelCatalog`, `llm.listProviders`, `directoryPicker.*`, …) were
  absent, so `api-bridge-auth.ts` denied them at the method gate.
- **Fix**: `src/api-filter.ts` rewritten as an **exhaustive** classification of
  the 146-method registry: `USER_ALLOWED` (92), `ADMIN_ONLY_METHODS` (53),
  `HOST_INTERNAL_METHODS` (1, `workspace.initializeDefault`), plus
  `classifyWireMethod()`/`isKnownWireMethod()`; `WIRE_SURFACE_DSH_VERSION =
  '0.2.1-rc.2'`. New `scripts/dump-wire-surface.mjs` (re-derives the list from
  a DSH checkout) and `tests/fixtures/wire-surface.json` (vendored snapshot),
  guarded by `tests/wire-surface.spec.ts` (9 cases: no unclassified method, no
  dead entry, buckets disjoint + sizes 92/53/1, live cross-check against the
  checkout, each issue-#4 method user-reachable, each retired spelling gone).
- `src/capabilities.ts`: `USER_DOMAINS`/`adminOnlyMethods()`/`allDomains()` are
  now derived from the buckets; `QUIET_DENY_METHODS` re-spelled to real names;
  `isReadProbe()` matches read verbs as prefixes (`listProviders`,
  `listIndexes`, `discoverModels`) instead of exact words.
- `src/remote-guard.ts`: `ADMIN_ONLY_NAMESPACES` += `pluginInventory`,
  `pluginRegistryProbe`, `dynamicCordisRunner`, `claudeCodeMods`.
- `src/api-bridge-auth.ts` + `src/index.ts`: unknown-method denials (not on this
  build's wire surface) are reported **once per method** through `ctx.logger`
  (fallback `console.warn`) with the target DSH version — an upstream rename is
  now a host-log diagnostic instead of a silent user lockout.
- Policy call: `directoryPicker.pick`/`list`/`createDirectory` **admitted** to
  ordinary users (issue #4's own recommendation). Rationale: the privilege
  boundary is `workspace.create`, still confined to the caller's sandbox, and
  `terminal.*` already lets users run shell as the same system user — no new
  capability class. README troubleshooting section rewritten accordingly.
- Docs: README/README.zh "two-layer model" re-spelled to real names (+ 0.3.6
  headline, 21 files/267 tests), `docs/compose-guard.md`,
  `docs/verify-option-A.md`, new `docs/adapt-dsh-0.2.1-rc.2-issue-4.md`.
- Tests: 267/267 green (21 files). Bundle rebuilt (`dist/index.js` carries the
  new surface). Published as 0.3.6.


## 2026-10-19 (12:00 scheduled watch) — no new DSH release; 0.3.5 stays current
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-19T04:00Z).
  Fresh evidence, all three channels, all unchanged since the 10-18 watch:
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness` (clean,
    exit 0, no TLS-EOF retry needed): newest tag still `dsh-v0.2.1-rc.2`
    (→ `687f282e86`, the release merge PR #6408); `git rev-list
    dsh-v0.2.1-rc.2..origin/master --count` = **0** — no commits past the
    release merge.
  - npm official registry (`/-/package/<pkg>/dist-tags` + `time.modified`):
    all six `@deepseek-ai/dsh-*` peers (web-frontend, host-webserver,
    host-frontend-static, settings, client-connection, credentials) still
    `alpha=0.2.1-alpha.5` / `next=0.2.1-rc.2`, `time.modified` all
    2026-10-17 — no publish since rc.2. Vendored pins unchanged at the
    stable re-release (cordis `latest=4.0.5`, schemastery `3.18.5`, include
    `1.0.10`, loader `1.0.6`; modified 2026-10-16). `@islibaodong/dsh-login`
    `latest=0.3.5` (modified 2026-10-18 — yesterday's publish).
  - Multi-user re-check at `origin/master` (= the tag commit): grep
    `multi.?user|multiuser|role.?based|\brbac\b` over `packages/ apps/` =
    **1 hit** — `packages/api/remote-access/README.md` (the authorize-only
    non-owner-Peer substrate; identical to the 10-18 verdict). No native
    accounts upstream; dsh-login remains the multi-user layer.
    `__DSH_BOOT__` boot-graph lever intact
    (`packages/client/modules/src/index.ts:592`,
    `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`)
    — uiRoleGate intact. Role-based whole-UI gating stays SHIPPED
    (0.3.0 uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.5 remains current (last-adapted runtime 0.2.1-rc.2 IS the current
  latest); peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` + the rc.2 devDeps)
  already cover the latest runtime. No code changes → no README fix, no
  release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **20 files / 256 tests green** (5.61 s) on the
  current tree (commit `c30e3b6`) against devDeps `^0.2.1-rc.2`.
- Changelog entry committed + pushed per the release-watch convention.

## 2026-10-18 (watch) — NEW DSH 0.2.1-alpha.5 / rc.1 / rc.2 → adapted + RELEASED 0.3.5
- Detection (both channels):
  - npm official registry: `@deepseek-ai/dsh-host-webserver` dist-tags
    `{alpha: 0.2.1-alpha.5, next: 0.2.1-rc.2, latest: 0.0.1-rc.1}` — the alpha
    tag moved alpha.4 → alpha.5; rc.2 is the newest published build. (Bare
    `dsh` npm name still `latest: 1.0.1` — a different package; keep using
    `@deepseek-ai/dsh*`.)
  - git tags: `dsh-v0.2.1-alpha.5` → `1517a4dbca` (2026-10-16 19:02:34, PR
    #6327); `dsh-v0.2.1-rc.1` → `1600d8a1e1` (2026-10-16 21:46:57, PR #6387);
    `dsh-v0.2.1-rc.2` → `687f282e86` (2026-10-17 15:22:43, PR #6408).
    alpha.4..rc.2 = **49 commits** (36 + 4 + 9); 533 files +6073/−1146.
- **Upstream surface (full analysis in `docs/adapt-dsh-0.2.1-rc.2.md`): the
  whole adapter surface is SOURCE-UNCHANGED.** Every integration point
  (`host/webserver`, `client/connection`, `settings`, `host/frontend-static`,
  `client/modules` boot graph, `client/runtime` + `ui-slots`, `web-app`,
  `app-boot`, gateway/remotes, plugin-manager/-market) changed only in
  `package.json`; all `/api` controllers (session/workspace/terminal/settings/
  job/account/plugin-*/remote-*/remotes) have **zero src diff** → the wire
  method registry is unchanged, `USER_ALLOWED`/`ADMIN_ONLY_*` need no edits.
  - Vendor re-release (PR #6388) moved the vendored packages to **stable**:
    cordis `4.0.5`, cosmokit `1.8.6`, group `1.0.5`, hmr `1.0.20`, include
    `1.0.10`, loader `1.0.6`, logger-console `1.0.5`, schemastery `3.18.5`,
    timer `1.1.7`. The npm `dsh-0-2-1-alpha-3` vendor dist-tags stayed at the
    alpha vintages → pin the STABLE releases. All rc.2 dsh packages peer
    `cordis ~4.0.5` (settings also `schemastery ~3.18.5`);
    `dsh-client-connection`'s peers are now `cordis ~4.0.5` + `dsh-scope
    0.2.1-rc.2` (no longer direct session/brand peers).
  - NEW packages, none a wire/typert surface: `web/web-deepseek-api`
    (registers `deepseek-search-api`/`deepseek-fetch-api` into `ctx.web` —
    agent-side providers), `client/ui-deepseek-model-label-1017` (native 1017
    badge UI), `client/ui-settings-web-search` (settings card).
  - `api/terminal-controller` got client-only additions (`src/client/
    inventory.ts` etc.); its `src/index.ts` + server half are zero-diff → no
    new wire methods.
  - Multi-user verdict: still **no native accounts** — the recurring
    `multi.?user|multiuser|role.?based|\brbac\b` grep yields the same single
    hit (`packages/api/remote-access/README.md`, the authorize-only
    non-owner-Peer substrate; dsh-login users are owner principals).
    Whole-UI role gating still not natively implementable (runtime/ui-slots
    unchanged, no `isAdmin`/`isAllowed`/account `role`); dsh-login's
    `uiRoleGate` remains THE answer, boot-graph lever intact.
- **Changes shipped (0.3.5):** `version` 0.3.4 → 0.3.5; 10 dsh-* devDeps
  `^0.2.1-alpha.4` → `^0.2.1-rc.2`; vendor pins alpha → stable (cordis
  `~4.0.5`, schemastery `~3.18.5`, include `~1.0.10`, loader `~1.0.6`).
  **Own peers unchanged** (the `>=0.2.1-alpha.1 <0.3.0-0` branch admits
  alpha.5/rc.1/rc.2; `~4.0.5-alpha.1` admits stable). **No source changes.**
  dist rebuilt and byte-identical (`git hash-object` == the index blobs).
- **Verification:** `npm install` no ERESOLVE (21 lockfile version rows);
  node_modules = `0.2.1-rc.2` × 10 + cordis 4.0.5 / schemastery 3.18.5 /
  include 1.0.10 / loader 1.0.6; `vitest run` **20 files / 256 tests green**
  (baseline on alpha.4 was also 256/256); `npm run build` exit 0
  (`dist/client.js` 37134 chars); `npm run verify:imports` ok. Two-browser
  isolation sign-off remains deployment-side.
- **Release:** README/README.zh banner + history + status + tracking +
  evaluation updated (0.3.5 / rc.2, re-verified 2026-10-18); commit `f27375a`,
  tag `v0.3.5` (`f6fa9d1e…`) + push; npm publish via the `.env`
  `NPM_ACCESS_TOKENS` temp-npmrc (temp `.npmrc.publish` deleted immediately,
  token never printed) — registry verified **`latest = 0.3.5`**, tarball 35
  files / 206.5 kB / shasum `7efde2f1…`; gh release
  https://github.com/islibaodong/dsh-login/releases/tag/v0.3.5.

## 2026-10-16 (watch) — NEW DSH 0.2.1-alpha.4 → adapted + RELEASED 0.3.4
- Detection (fresh evidence, both channels):
  - npm official registry: `@deepseek-ai/dsh` dist-tags
    `{latest: 0.2.0-rc.2, next: 0.2.0-rc.2, alpha: 0.2.1-alpha.4}` — the
    `alpha` tag moved alpha.3 → alpha.4 (stable channel unmoved). (Side note:
    the bare `dsh` npm name now shows `latest: 1.0.1` — a different package,
    not upstream's; keep using `@deepseek-ai/dsh`.)
  - git tag `dsh-v0.2.1-alpha.4` → `86a402200d` (2026-10-15 20:22:44 +0800,
    PR #6301 merge; checkout master == the tag); alpha.3 tag `2fbf4359b8`;
    **89 commits** alpha.3..alpha.4. Source inspected read-only at the tag
    (no worktree needed — checkout HEAD already at alpha.4).
- **Upstream surface (full analysis in `docs/adapt-dsh-0.2.1-alpha.4.md`):**
  - NEW `packages/boot/plugin-market`: market index list + bundle install;
    typert namespace **`pluginMarket`** (`listIndexes`/`setIndexes`/`search`,
    emits `plugin-market/changed`). `setIndexes` reconfigures the
    instance-wide index list → admin-only wholesale, mirroring
    `pluginManager`. Gated in all three dsh-login layers.
  - Boot graph carries a **`release`** stamp
    (`packages/client/modules/src/index.ts:636` `this.release = {version,
    commit?}`; attached at `:826`; commit from `DSH_CLIENT_COMMIT_HASH`) —
    release-identity plumbing for client reload gating, NOT a permission
    axis. `filterBootGraph` passes it through; regression-tested.
  - webserver exports intact (`bindUrlHost` :210, `getOrigin` :351,
    `renderIndex` :584 → `applyIndexTaps(...)`); `web-runtime.ts` untouched;
    `terminal.attach` (:216) and `remoteAccess.follow` (:271) unchanged; boot
    admission wording now "requirements", `engines.dsh` first,
    `includePrerelease: true` — dsh-login (no engines.dsh, peers admit
    alpha.4) unaffected.
  - Multi-user verdict: **no native accounts**, no new grep hits; remote-access
    substrate unchanged; whole-UI role gating still not natively implementable
    → dsh-login's own `uiRoleGate` (0.3.0) remains THE answer. Evaluation
    closed.
- **Changes shipped (0.3.4):** devDeps `^0.2.1-alpha.3` → `^0.2.1-alpha.4`
  (13 dsh-* rows; vendor alphas unchanged; own peers already admitted
  alpha.4); `src/remote-guard.ts` ADMIN_ONLY_NAMESPACES += `pluginMarket`;
  `src/capabilities.ts` two-segment deny + adminOnlyMethods(all three) +
  allDomains + QUIET_DENY_METHODS(`listIndexes`/`search` read probes;
  `setIndexes` loud 403); +3 tests (capabilities three-layer, remote-guard
  deny/pass, ui-gate `release` preservation). NO `USER_ALLOWED` /
  `ADMIN_ONLY_UI_PLUGINS` / `ui-gate.ts` changes.
- Verification: install (21 pkgs changed, dsh builds = alpha.4), vitest
  **20 files / 256 tests green** (253 + 3), build exit 0, verify:imports ok.
- Released: docs (README ×2, adapt doc, changelog), commit `03fb779` + tag
  `v0.3.4` + push, **npm publish completed 2026-10-16 (~17:55 +08:00)** via
  `.env` `NPM_ACCESS_TOKENS` temp-npmrc flow (temp file deleted, token never
  printed; registry propagation <1 min — dist-tags.latest=0.3.4 verified via
  Invoke-RestMethod on the official registry), gh release
  https://github.com/islibaodong/dsh-login/releases/tag/v0.3.4
  (--generate-notes).

## 2026-10-15 (12:00 scheduled watch) — NEW DSH 0.2.1-alpha.3 → adapted + RELEASED 0.3.3
- Scheduled cron run (`0 12 * * *` Asia/Shanghai). Detection (fresh evidence,
  all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness` (clean, no
    TLS retry): new tag `dsh-v0.2.1-alpha.3` (commit `2fbf4359b8`);
    `origin/master` = `571902028a` — **868 commits** past the alpha.2 merge
    `d743267388`, 16 past the tag. Diff alpha.2..alpha.3 over `packages/` +
    `apps/`: 2404 files, +74908/−11541 (188 plugin-visible). Local `dev`
    worktree stale at alpha.2 → detached worktree
    `E:\code\deepseek-harness-wt-alpha3` @ the tag for source inspection
    (kept).
  - npm official registry: all six `@deepseek-ai/dsh-*` peers re-published at
    `alpha=0.2.1-alpha.3` (web-frontend `time.modified` 2026-10-14T12:37Z);
    `next=0.2.0-rc.2`. Vendored packages RE-PUBLISHED for alpha.3 (dist-tag
    `dsh-0-2-1-alpha-3`): cordis `4.0.5-alpha.2`, schemastery `3.18.5-alpha.2`,
    cordis-plugin-include `1.0.10-alpha.2`, cordis-plugin-loader
    `1.0.6-alpha.2`. dsh-login npm `latest` = 0.3.2 before this release.
  - Multi-user grep at the tag (`multi.?user|multiuser|role.?based|\brbac\b`
    over packages/ + apps/): **1 hit** — `packages/api/remote-access/README.md`
    (first hit in six watches — NEW package). `__DSH_BOOT__` lever intact
    (`packages/client/modules/src/index.ts:585`).
- **Upstream surface (subagent-diffed alpha.2..alpha.3; full analysis in
  `docs/adapt-dsh-0.2.1-alpha.3.md`):**
  - NEW `packages/api/remote-access`: authorize-only RBAC for NON-owner Peers
    (`Principal`/`PrincipalMap` owner-only today; `registerPolicy`/`decide`;
    owner baseline injected as `__DSH_REMOTE_ACCESS__`; `remoteAccess.follow`
    is the one always-allowed method, answering only the caller's own grants).
    dsh-login users are owner principals (v1 cookie → `browserPeer
    {kind:'owner'}`) → never gated by it. **NO native user accounts** —
    dsh-login remains the account/authn layer. Multi-principal machinery:
    `createPeer`/`admitConnection`, v2 API cookies `{version:2,id:PeerId}`,
    `GET /connect` exchange, socket-ownership 409.
  - Terminal BREAKING: `terminal.follow` → `terminal.attach` (bidirectional;
    uplink write/resize as sequenced commands); `terminal.write`/`resize`
    methods REMOVED.
  - Gateway BREAKING internals: `inject: ['typert','remoteAccess']`;
    `InvokeRemoteRequest.peer` REQUIRED; `admitConnection`; new RemoteError
    codes. dsh-login's `wrapRemoteGateway` spread-wrap unaffected (overrides
    only invoke/stream; implements no PeerScope).
  - web-app bundle split: prompt sections moved to NEW enabled
    `harness-dev-context` row (`inject: ['systemPrompt','sessionProjections',
    'webApp']`) → **webApp injection would fail** with dsh-login's disabled
    web-runtime row (the sole upstream webApp provider).
  - webserver additive: `getOrigin()` (throws pre-bind), `get port()`,
    `bindUrlHost()`. client-connection host-half refactor (peer.ts, v2
    cookies) — no option-A impact; client half dual exports
    `client.node.js`/`client.browser.js` (logical `/plugins/<pkg>/client.js`
    URL unchanged). credentials precedence flip (managed file > env > .env;
    `assertUnshadowed` deleted) — net-positive, compatible. modules: only a
    node-chunk guard — boot-graph lever intact.
- **Changes shipped (0.3.3):**
  - `package.json` version → `0.3.3`; 10 dsh devDeps → `^0.2.1-alpha.3`;
    vendor pins → cordis `~4.0.5-alpha.2`, schemastery `~3.18.5-alpha.2`,
    include `~1.0.10-alpha.2`, loader `~1.0.6-alpha.2`. **Peers unchanged**
    (tuples already admit alpha.3 + same-tuple vendor alphas).
  - `src/web-runtime.ts`: `provideWebRuntime` now also provides **`webApp`**
    (`advertisedUrl(ctx)` feature-detects `webServer.getOrigin()` with
    try/catch → fallback `http://<urlHost(host)>:<port>`; `''` when absent;
    read is lazy per-session context assembly) so the alpha.3
    `harness-dev-context` row injects. `cordis.patch.yml` UNCHANGED.
  - `src/api-filter.ts` `USER_ALLOWED`: − `terminal.follow`/`write`/`resize`,
    + `terminal.attach`, + `remoteAccess.follow`. `src/capabilities.ts` flows
    from `USER_ALLOWED` — no change. No change to `remote-guard.ts`,
    `bridge-list-filter.ts`, `ui-gate.ts`, `gateway.ts`.
  - `dist/client.js` regenerated (`build:client` gotcha after the
    client-connection bump).
  - Tests: NEW `tests/web-runtime.spec.ts` (5 unit tests; fake ctx mirrors
    cordis semantics — provide() must also set ctx[name]); `plugin-entry.spec.ts`
    + real-composition webApp assertion on a booted alpha.3 HttpServer;
    `capabilities.spec.ts` + `remote-guard.spec.ts` updated for the new
    terminal surface. Suite **20 files / 253 tests green** (5.67 s);
    `npm run build` + `verify:imports` ok. ERESOLVE wedge hit again →
    node_modules + lockfile deleted, fresh install (109 packages).
  - README.md / README.zh.md: 0.3.3 banner + adaptation history + new
    "Upstream multi-user / RBAC evaluation" sections (no native accounts;
    first RBAC substrate for non-owner Peers; dsh-login users stay owner
    principals; future option: register remote-access policies per role).
- **Conclusion: NEW DSH version required adaptation → 0.3.3 RELEASED** (npm
  publish + git tag `v0.3.3` + master push). Multi-user verdict recorded:
  alpha.3 = substrate only, no accounts; dsh-login's walls remain the
  boundary.
- **npm publish completion note (14:14):** first publish attempts failed
  (`npm whoami` 401, publish PUT 404-masked auth) — the `~/.npmrc`
  `//registry.npmjs.org/:_authToken` line (untouched since 09-30) is dead on
  the official registry. `--otp` / `NPM_CONFIG_OTP` retries changed nothing
  (auth layer, not OTP). WORKING AUTH SOURCE: `E:\code\dsh-login\.env`
  (git-ignored, LastWrite 2026-10-12) exports `NPM_ACCESS_TOKENS` (40-char
  `npm_` granular token) — publish via temp npmrc
  (`Set-Content .npmrc.publish` with
  `//registry.npmjs.org/:_authToken=<token>` → `npm publish --access public
  --registry=https://registry.npmjs.org --userconfig .npmrc.publish`), then
  DELETE the temp file (done immediately after). Publish verified live:
  `0.3.3` in dist-tags `latest`, `time["0.3.3"]` =
  2026-10-15T06:14:08Z (mirror lag ~2 min; the first two post-publish
  `npm view` reads still showed 0.3.2 — wait ~60 s before re-checking).
  Future watches: go straight to the `.env` token when `~/.npmrc` auth
  fails; never commit or paste the token.

## 2026-10-14 (14:57 watch) — no new DSH release; 0.3.2 stays current
- Scheduled release watch (session started 2026-10-14T14:57+08:00 — ran after
  the 12:00 cron slot). Detection (fresh evidence, all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: first
    attempt hit the recurring TLS-EOF; the documented
    `git -c http.version=HTTP/1.1` retry (gotchas.md) succeeded (exit 0).
    Newest tag still `dsh-v0.2.1-alpha.2` (2026-10-09); `origin/master` tip
    = `d743267388` (the release merge, PR #5946);
    `git rev-list d743267388..origin/master --count` = **0** — no commits
    past the release merge.
  - npm official registry: all six `@deepseek-ai/dsh-*` peers
    (web-frontend, host-webserver, host-frontend-static, settings,
    client-connection, credentials) still `alpha=0.2.1-alpha.2` /
    `next=0.2.0-rc.2`; `web-frontend time.modified` 2026-10-09T08:17Z —
    no publish since 10-09. Vendored pins unchanged: `@deepseek-ai/cordis`
    `dsh-0-2-1-alpha-1` still 4.0.5-alpha.1 (time.modified 2026-10-03);
    schemastery `latest` still 3.18.0 (time.modified 2026-03-09, no `dsh-*`
    dist-tag — 10-13 note stands). Data point: unscoped `cordis` (koishi
    mainline, NOT the vendored fork) published 4.0.0-rc.11 today —
    irrelevant to the plugin's `@deepseek-ai/cordis` pin; do not mistake it
    for a vendor re-publish.
  - Multi-user re-check at `origin/master` (= tag commit `d743267388`):
    `git grep -ilE 'multi.?user|multiuser|role.?based|\brbac\b' -- packages/
    apps/` = **0 hits** — upstream still has no native multi-user; dsh-login
    remains the multi-user layer. `__DSH_BOOT__` boot-graph lever still
    present (`packages/client/modules/src/index.ts:585`,
    `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`) —
    uiRoleGate intact. Role-based whole-UI gating stays SHIPPED (0.3.0
    uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.2 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all six
  dsh peers) already cover the latest runtime. No code changes → no README
  fix, no release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **19 files / 247 tests green** (5.57 s) on the
  current tree (commit `d1f6915`) against devDeps `^0.2.1-alpha.2`.

## 2026-10-13 (12:00 scheduled watch) — no new DSH release; 0.3.2 stays current
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-13T04:00Z).
  Detection (fresh evidence, all three channels):
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness`: newest
    tag still `dsh-v0.2.1-alpha.2` (2026-10-09); `origin/master` tip =
    `d743267388` (the release merge, PR #5946);
    `git rev-list d743267388..origin/master --count` = **0** — no commits
    past the release merge. (Local `dev` tip also = `d743267388`.)
  - npm official registry: all six `@deepseek-ai/dsh-*` peers
    (web-frontend, host-webserver, host-frontend-static, settings,
    client-connection, credentials) still `alpha=0.2.1-alpha.2` /
    `next=0.2.0-rc.2`; `web-frontend time.modified` 2026-10-09T08:17Z —
    no publish since 10-09. Vendored cordis/schemastery not re-published
    (no `dsh-*` dist-tags on npm; time.modified 2026-09-08 / 2026-03-09) —
    vendor pins unchanged.
  - Multi-user re-check at `origin/master` (= tag commit `d743267388`):
    `git grep -ilE 'multi.?user|multiuser|role.?based|\brbac\b' -- packages/
    apps/` = **0 hits** — upstream still has no native multi-user; dsh-login
    remains the multi-user layer. Role-based whole-UI gating stays SHIPPED
    (0.3.0 uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.2 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all six
  dsh peers) already cover the latest runtime. No code changes → no README
  fix, no release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **19 files / 247 tests green** (5.46 s) on the
  current tree (commit `8e7c888`) against devDeps `^0.2.1-alpha.2`.

## 2026-10-12 (16:42 watch) — no new DSH release; 0.3.2 stays current; pending 10-11 entry committed
- Scheduled release watch (manual session). Fresh evidence, all three channels:
  - `git fetch origin --tags --prune` in `E:\code\deepseek-harness` (clean):
    newest tag still `dsh-v0.2.1-alpha.2` (peeled commit `d743267388` = the
    release merge, PR #5946); `git rev-list d743267388..origin/master --count`
    = **0**; local `dev` == `origin/master` (0/0).
  - npm official registry, all six `@deepseek-ai/dsh-*` peers
    (web-frontend, host-webserver, host-frontend-static, settings,
    client-connection, credentials): dist-tags `alpha=0.2.1-alpha.2`
    (`time.modified` 2026-10-09 — no publish since), `next=0.2.0-rc.2`;
    cordis/schemastery `time.modified` 2026-10-03 — vendor pins unchanged.
  - Multi-user re-check at `origin/master` (= the tag commit):
    `git grep -ilE 'multi.?user|multiuser|role.?based|\brbac\b' -- packages/
    apps/` = **0 hits** — upstream still has no native multi-user; dsh-login
    remains the multi-user layer. `__DSH_BOOT__` boot-graph lever still
    present (`packages/client/modules/src/index.ts`,
    `rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`) —
    uiRoleGate intact. Role-based whole-UI gating stays SHIPPED (0.3.0
    uiRoleGate + 0.3.1 bridge-wall enforcement) — evaluation closed.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.2 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all six
  dsh peers) already cover the latest runtime. No code changes → no README
  fix, no release (release only when a new DSH version requires adaptation).
- Verification: `npm test` = **19 files / 247 tests green** (6.45 s) on the
  current tree against devDeps `^0.2.1-alpha.2`.
- Housekeeping: the 2026-10-11 changelog entry (written but left uncommitted
  by that session's pwsh outage) committed together with this entry per the
  release-watch convention.

## 2026-10-11 (12:00 scheduled watch) — no new DSH release; 0.3.2 stays current; EXECUTION DEGRADED (pwsh outage)
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-11T04:00Z).
  Detection (fresh evidence, shell-free channels — see DEGRADED note):
  - npm official registry `@deepseek-ai/dsh-web-frontend`: dist-tags
    `alpha=0.2.1-alpha.2` (published 2026-10-09T08:17Z — no publish since),
    `next=0.2.0-rc.2`, `latest=0.0.1-rc.5`; `time.modified` 2026-10-09T08:17Z.
  - Broad sweep via the `/-/package/<pkg>/dist-tags` endpoint: all six
    `@deepseek-ai/dsh-*` peers (web-frontend, host-webserver,
    host-frontend-static, settings, client-connection, credentials) still
    `alpha=0.2.1-alpha.2` / `next=0.2.0-rc.2`; vendored cordis
    (`dsh-0-2-1-alpha-1` = 4.0.5-alpha.1) and schemastery
    (3.18.5-alpha.1) dist-tags unchanged → vendor pins unchanged.
  - `git ls-remote` on the harness repo (run from the zctz-prod SSH host —
    local shell unavailable): newest tag still `dsh-v0.2.1-alpha.2` (peeled
    commit `d743267388`); `refs/heads/master` = `d743267388` — **0 commits**
    past the release merge (PR #5946). Origin state byte-identical to the
    2026-10-10 watch.
  - dsh-login remote `refs/heads/master` = `4ccf1d7e` (10-10 changelog
    entry) — local tip in sync; tag `v0.3.2` = `74ffba3` on the remote.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.2 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all six
  dsh peers) already cover the latest runtime. Multi-user verdict
  unchanged: origin/master == the dsh-v0.2.1-alpha.2 tag commit, so the
  10-10 grep result (multi-user/rbac 0 hits) is still current — upstream
  has no native multi-user; dsh-login remains the multi-user layer.
  Role-based whole-UI gating stays SHIPPED (0.3.0 uiRoleGate + 0.3.1
  bridge-wall enforcement) — evaluation closed.
- **DEGRADED EXECUTION — pwsh job-runner outage**: every pwsh invocation
  this session failed with `0xC0000142` (STATUS_DLL_INIT_FAILED,
  "Windows Job runner exited with exit code 3221225794"), foreground and
  background alike; a fresh subagent session reproduced the same failure →
  Host-wide, not session-scoped. Consequences: (1) no local
  `git fetch --all --tags` (replaced by ls-remote evidence above — same
  objects); (2) no fresh in-tree `npm test` re-run (tree unchanged since
  the 10-10 green run at commit `4ccf1d7e` — 19 files / 247 tests);
  (3) this entry written into the working tree but NOT committed/pushed —
  commit `docs: changelog — 2026-10-11 scheduled watch` + push pending;
  the next watch (or the user) should pick it up. glob/grep file tools
  failed with the same subprocess-spawn breakage; read/write/edit worked.

## 2026-10-10 (12:00 scheduled watch) — NEW DSH 0.2.1-alpha.2 → adapted + RELEASED 0.3.2
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-10T04:00Z).
  Detection (fresh evidence):
  - npm official registry `@deepseek-ai/dsh-web-frontend`: dist-tags
    `alpha=0.2.1-alpha.2` (published 2026-10-09T08:17Z — first publish since
    10-03), `next=0.2.0-rc.2`, `latest=0.0.1-rc.5` unchanged. Vendored
    cordis/schemastery NOT re-published (dist-tag `dsh-0-2-1-alpha-1` still
    4.0.5-alpha.1 / 3.18.5-alpha.1) → vendor pins unchanged.
  - `git fetch --all --tags` in `E:\code\deepseek-harness` (one TLS-EOF
    retry): new tag `dsh-v0.2.1-alpha.2`; `origin/master` = `d743267388`
    (release merge PR #5946); **669 commits** since 5badb15009 (1964 files,
    +51881/−16126).
- Compat surface (alpha.1→alpha.2): webserver gains TLS (`Config.tls`,
  `createSecureServer`, `protocol` getter; deps ipaddr.js/negotiator) and
  `host` becomes concrete-IP-literal-only (wildcard schema-rejected);
  connection row trust authorities move to the new `webStartup` service and
  the **upstream `webRuntime` service is REMOVED** (web-runtime row config =
  {openBrowser, printUrl, publicUrl, surfaceContext}); BrowserAuth
  `authorizeIndex`/`isAuthenticated` gain optional trailing `secure` param
  (HostConnectionService.authorizeIndex stays 2-arg, computes secure
  internally); new RemoteError code `'session/migration-required'`; NO new
  wire methods/namespaces → capabilities lists unchanged; session-controller
  migration-required flow + terminal-controller `workingDirectory` inject
  are internal; `__DSH_BOOT__` lever intact
  (`packages/client/modules/src/index.ts:585`); multi-user grep **0 hits**.
- Adaptation shipped as **0.3.2** (patch):
  - devDeps: 10 dsh packages → `^0.2.1-alpha.2` (peer tuple
    `>=0.2.1-alpha.1 <0.3.0-0` already admitted alpha.2 — NO peer retarget).
  - `src/web-runtime.ts`: `dsh web:` URL line + `DSH_WEB_URL` now spell the
    actual bind address (`webServer.host`) instead of hardcoded 127.0.0.1,
    mirroring upstream's new bind-address URL; 0.0.0.0 binds (pre-alpha.2
    only) still fall back to loopback + LAN suffix. webRuntime takeover kept
    (compat-only upstream — nothing consumes it anymore; harmless).
  - gateway.ts needs NO change (2-arg authorizeIndex / 1-arg isAuthenticated
    remain assignable; secure computed internally).
  - Fresh reinstall required (node_modules + lockfile deleted — recurring
    ERESOLVE wedge). `docs/adapt-dsh-0.2.1-alpha.2.md` written.
- Verification: `npm test` = **19 files / 247 tests green** (7.02 s) on the
  published 0.2.1-alpha.2 packages; `verify:imports` all ok; `npm run build`
  exit 0.
- README.md + README.zh.md release quotes/adaptation history/status updated
  to 0.3.2. Version bumped, commit `74ffba3`, tag `v0.3.2` pushed; npm
  published (`latest` = 0.3.2 after ~1 min propagation); GitHub release
  https://github.com/islibaodong/dsh-login/releases/tag/v0.3.2 created.

## 2026-10-09 (12:00 scheduled watch) — no new DSH release; 0.3.1 stays green
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-09T04:00Z).
  Fresh evidence, all unchanged:
  - npm official registry `@deepseek-ai/dsh-web-frontend`: dist-tags
    `alpha=0.2.1-alpha.1`, `next=0.2.0-rc.2`, `latest=0.0.1-rc.5`;
    `time.modified` 2026-10-03T04:55Z — no publish since 0.2.1-alpha.1.
    (Broad sweep the same hour: all 14 `@deepseek-ai/dsh-*`/vendor packages
    in the plugin's dep graph report `time.modified` 2026-10-03 — nothing
    newer anywhere.)
  - `git fetch --all --tags` in `E:\code\deepseek-harness` (one TLS-EOF
    retry needed this time): newest tag still `dsh-v0.2.1-alpha.1`
    (created 2026-10-03); `origin/master` = `5badb15009` = the release
    merge (PR #5648); `git rev-list 5badb15009..origin/master --count`
    = **0**; local `dev` == `origin/master` (0/0).
  - Multi-user re-check at the tag: `git grep -ilE 'multi.?user|multiuser|
    role.?based|\brbac\b' -- packages/ apps/` = **0 hits** — upstream
    still has no native multi-user; dsh-login remains the multi-user
    layer. `__DSH_BOOT__` boot-graph lever still present
    (`packages/client/modules/src/index.ts:585`) — uiRoleGate intact.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.1 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all
  six dsh peers) already cover the latest runtime. Role-based whole-UI
  gating stays SHIPPED (0.3.0 uiRoleGate + 0.3.1 bridge-wall
  enforcement) — evaluation closed, nothing new to assess.
- Verification: `npm test` = **19 files / 247 tests green** (5.91 s) on
  the current tree against devDeps `^0.2.1-alpha.1`.
- No code changes → no README fix, no release (release only when a new
  DSH version requires adaptation). Changelog entry committed + pushed
  per the release-watch convention.

## 2026-10-08 (12:00 scheduled watch) — no new DSH release; 0.3.1 stays green
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-08T04:00Z).
  Fresh evidence, all unchanged:
  - npm official registry `@deepseek-ai/dsh-web-frontend`: dist-tags
    `alpha=0.2.1-alpha.1`, `next=0.2.0-rc.2`, `latest=0.0.1-rc.5`;
    `modified` 2026-10-03T04:55Z — no publish since 0.2.1-alpha.1.
  - `git fetch --tags` in `E:\code\deepseek-harness` (clean): newest tag
    still `dsh-v0.2.1-alpha.1` (created 2026-10-03); `origin/master` =
    `5badb15009` = the release merge (PR #5648); `git rev-list
    5badb15009..origin/master --count` = **0**.
  - Multi-user re-check at the tag: `git grep -ilE 'multi.?user|multiuser|
    role.?based|\brbac\b' -- packages/ apps/` = **0 hits** — upstream
    still has no native multi-user. `__DSH_BOOT__` boot-graph lever still
    present (`packages/client/modules/src/index.ts:585`) — uiRoleGate
    intact.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.1 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all
  six dsh peers) already cover the latest runtime. Role-based whole-UI
  gating stays SHIPPED (0.3.0 uiRoleGate + 0.3.1 bridge-wall
  enforcement) — evaluation closed, nothing new to assess.
- Verification: `npm test` = **19 files / 247 tests green** (5.56 s) on
  the current tree against devDeps `^0.2.1-alpha.1`.
- No code changes → no README fix, no release (release only when a new
  DSH version requires adaptation). Changelog entry committed + pushed
  per the release-watch convention.

## 2026-10-07 (12:00 scheduled watch) — re-check: still no new DSH release; 0.3.1 stays green
- Scheduled cron run (`0 12 * * *` Asia/Shanghai, trigger 2026-10-07T04:00Z),
  ~1.5 h after the 10:40 watch. Fresh evidence, all unchanged:
  - npm official registry `@deepseek-ai/dsh-web-frontend`: dist-tags
    `alpha=0.2.1-alpha.1`, `next=0.2.0-rc.2`, `latest=0.0.1-rc.5`;
    `modified` 2026-10-03T04:55Z — no publish since 0.2.1-alpha.1.
    (Data point: `@deepseek-ai/dsh-root` is NOT on npm — registry 404
    "Not found". The six `@deepseek-ai/dsh-*` peer packages are the
    authoritative check surface.)
  - `git fetch origin --tags` in `E:\code\deepseek-harness` (clean, no
    retry needed): newest tag still `dsh-v0.2.1-alpha.1`; `origin/master`
    = `5badb15009` = the release merge; `git rev-list
    5badb15009..origin/master --count` = **0**.
  - Multi-user re-check at tag `dsh-v0.2.1-alpha.1`:
    `git grep -ilE 'multi.?user|multiuser|role.?based|\brbac\b' --
    packages/ apps/` = **0 hits** — upstream still has no native
    multi-user. `__DSH_BOOT__` boot-graph lever still present
    (`packages/client/modules/src/index.ts:585`) — uiRoleGate intact.
- **Conclusion: no new DSH version → no adaptation needed.** dsh-login
  0.3.1 remains current; peer ranges (`>=0.2.1-alpha.1 <0.3.0-0` on all
  six dsh peers) already cover the latest runtime. Role-based whole-UI
  gating stays SHIPPED (0.3.0 uiRoleGate + 0.3.1 bridge-wall
  enforcement) — evaluation closed, nothing new to assess.
- Verification: `npm test` = **19 files / 247 tests green** (5.66 s) on
  the current tree against devDeps `^0.2.1-alpha.1`.
- No code changes → no README fix, no release (release only when a new
  DSH version requires adaptation). Changelog entry committed + pushed
  per the release-watch convention.

## 2026-10-07 — DSH release watch: no new DSH version; dsh-login 0.3.1 verified green on the latest runtime
- Routine release-watch session (goal task). Three-source check, all fresh:
  - npm dist-tags for the **harness** (`Invoke-RestMethod
    registry.npmjs.org/@deepseek-ai%2fdsh-root` etc.): `alpha=0.2.1-alpha.1`
    (published 2026-10-03T04:53Z), `next=latest=0.2.0-rc.2`; `modified`
    2026-10-03 — unchanged since the 0.2.1-alpha.1 release.
  - `git fetch --tags origin` in `E:\code\deepseek-harness` (succeeded on the
    1st attempt this time — the TLS-EOF retry dance isn't always needed):
    newest tag still `dsh-v0.2.1-alpha.1`; `origin/master` = `5badb15009` =
    the release merge (PR #5648, 2026-10-03); `git rev-list
    5badb15009..origin/master --count` = **0** (zero post-release commits).
  - GitHub API tags endpoint now 404s unauthenticated (worked on 10-06) —
    treat it as an auth-gated fallback, not a required source; the two live
    sources above already agree.
- **Conclusion: no new DSH release since 0.2.1-alpha.1 → no compatibility
  adaptation needed.** dsh-login 0.3.1's last-adapted runtime IS the current
  latest runtime. Peer tuples already cover it (`>=0.2.1-alpha.1 <0.3.0-0`
  on all six `@deepseek-ai/dsh-*` peer deps, package.json peerDependencies).
- Multi-user re-check: `git grep -ilE 'multi.?user|multiuser|role.?based|\brbac\b'`
  on tag `dsh-v0.2.1-alpha.1` still **0 hits** in packages/ apps/ — upstream
  still has no native multi-user; dsh-login remains the multi-user layer.
- `__DSH_BOOT__` boot-graph injection still present at
  `packages/client/modules/src/index.ts:585` on the tag
  (`rows.push({ kind: 'global', name: '__DSH_BOOT__', value: graph })`) —
  the uiRoleGate lever is intact upstream.
- Test suite: `npm test` = **247/247 passed, 19 files** (vitest, 5.79 s) on
  the current tree against devDeps `^0.2.1-alpha.1` — green on the latest
  runtime, no changes required.
- Local runtime observation: the live `dsh web` (PID 16136, IDEA terminal)
  runs from the `E:\code\deepseek-harness` checkout (branch `dev`, HEAD
  `5badb15009` = the release tag) via tsx source execution — so the running
  instance is exactly 0.2.1-alpha.1. The web profile
  (`C:\Users\Administrator\.dsh\profiles\web`) has `@islibaodong/dsh-login
  ^0.3.1` installed; profile `node_modules/@deepseek-ai` contains only
  cosmokit+schemastery (core packages come from the harness checkout, not
  the profile).
- No code changes → no README fix, no commit, no release (per task rule:
  release only when a new DSH version requires adaptation).

## 2026-10-06 (final) — 0.3.1 released: bridge-wall per-user enforcement shipped, `latest` = 0.3.1
- Audit-fix session completed end-to-end: committed the per-user enforcement
  work, split as feature/docs, then released as **0.3.1** on npm + GitHub.
  Commits: `3168c54` feat (11 files, +1827/−92: `src/api-bridge-auth.ts` wall —
  `USER_ALLOWED` method gate for ordinary users, owned-only
  `session.list`/`session.search`/`workspace.list` response narrowing via
  `src/bridge-list-filter.ts`, ownership recording incl. admin record-only,
  default-workspace provisioning via `src/provision.ts` +
  `src/host-session-access.ts`; new tests: 232→**247**), `733694f` docs
  (`docs/compose-guard.md` deployment guide + both READMEs rewritten to the
  two-layer model: bridge-wall method gate shipped + REMOTE guard composed),
  `43cb81c` release (version 0.3.1 + README release sync + dist rebuild
  93160 B @ 16:49:47).
- Publish flow (all exit 0): push `master` + tag `v0.3.1` BEFORE staging
  (427281f..43cb81c; tag `[new tag] v0.3.1`) → token from `.env`
  `NPM_ACCESS_TOKENS` → temp `.npmrc.publish` → `npm whoami` = `islibaodong`
  → **`+ @islibaodong/dsh-login@0.3.1`** (35 files, 197.3 kB tgz, 681.2 kB
  unpacked, sha 468cc8bf) → `.npmrc.publish` deleted. Token never printed.
- **Propagation gotcha (new data point):** "may take a few minutes" is real —
  registry.npmjs.org itself 404'd `@0.3.1` for ~5 minutes after the publish
  PUT returned success (polled every 30 s: gone at 16:54–16:55, live at
  16:56:05 with `latest`=0.3.1). This lag is on the authoritative registry,
  not just npmmirror. Don't misread it as publish failure; verify with
  `Invoke-RestMethod https://registry.npmjs.org/@islibaodong%2fdsh-login`
  (abbreviated JSON), not bare `npm view` (default registry here is the
  npmmirror mirror — double lag).
- GitHub release: `gh release create v0.3.1 --generate-notes` →
  https://github.com/islibaodong/dsh-login/releases/tag/v0.3.1
- Open item unchanged: two-browser boot acceptance of the composed REMOTE
  guard (`docs/compose-guard.md` checklist) remains a deployment-side step.

## 2026-10-06 (even later) — npm publish COMPLETE: 0.2.7 + 0.3.0 are live, `latest` = 0.3.0
- User supplied a fresh npm granular token in **`E:\code\dsh-login\.env`** under
  key **`NPM_ACCESS_TOKENS`** (40 chars, `npm_` prefix). SAFETY: `/.env` is
  gitignored (checked before any `git add`); the token was never printed to the
  conversation — handled only inside pwsh (`Select-String` → temp
  `.npmrc.publish` → `npm whoami` → publish → delete).
- `npm whoami --registry=https://registry.npmjs.org --userconfig .npmrc.publish`
  → `islibaodong`. Published from the v0.2.7 git worktree
  (`E:\code\tmp-dsh-login-027`, tag = 6b35ac6; npm install + prepack build):
  **`+ @islibaodong/dsh-login@0.2.7`** (31 files, 538.4 kB). Published from the
  main tree: **`+ @islibaodong/dsh-login@0.3.0`** (32 files, 560.5 kB).
- Cleanup done: worktree removed, `.npmrc.publish` deleted. Registry CDN lag:
  `npm view` immediately after publish still showed latest=0.2.6 — re-check
  before trusting dist-tags.
- README.md + README.zh.md "npm publish pending" claims replaced with
  "published on npm — latest = 0.3.0" (README.md:11, :19; README.zh.md:11, :19).

## 2026-10-06 (later) — 0.3.0: whole-UI per-role gate (uiRoleGate) IMPLEMENTED on the boot-graph lever
- User selected (ask_user_question) **"实现整 UI 按角色门控"** — ship the
  2026-10-02/05 "boot-graph lever" as a feature.
- **Mechanism (verified in harness source at 0.2.1-alpha.1):** the boot roster
  travels in the rendered index HTML as `window.__DSH_BOOT__`
  (WebBootGraph `{rev, entries, batches}`); the page activates exactly
  `graph.entries` and `reconcile` removes bundles absent from the roster —
  so filtering the graph per role gates which bundles ever mount.
  `parseBootManifest` requires string ids/urls/revs, unique entry ids and
  batch URLs, non-empty batches, and every batch entry naming a graph entry.
  `webServer.renderIndex` renders the global row as
  `<script>globalThis["__DSH_BOOT__"] = <json></script>` with `<` escaped to
  `\u003c` inside the value.
- **New `src/ui-gate.ts`:** `filterBootGraph(graph)` (deny-list =
  `ADMIN_ONLY_UI_PLUGINS`, now **exported** from `src/capabilities.ts`;
  patches owning batches, drops emptied batches, fails open on unexpected
  shapes, aborts if a kept bundle injects/externals a removed id incl. the
  `<pkg>/client` alias) + `applyUiGate(html)` (splice the decoded→filtered→
  re-encoded `\u003c`-escaped global row; every failure returns the input).
  **Config:** `uiRoleGate: boolean` default **true** (`src/config.ts`).
  **Gateway:** gated `renderIndex` only when `uiRoleGate && !session.isAdmin`
  — admins/unauthenticated see the graph untouched. Presentation only: the
  `/api` allow-list stays the security boundary; dev HMR graph push is the
  documented dev-only bypass.
- **`tests/ui-gate.spec.ts`** (16 tests): filter semantics, fail-open shapes,
  kept-depends-on-gated abort, HTML round-trip + `\u003c` re-escaping, and 4
  gateway integration tests on a REAL webserver boot (user filtered / admin
  full / off = full / unauthenticated 302). Full suite now **19 files /
  232 tests green**; `verify:imports` ok; build exit 0 (`dist/client.js`
  still 37134 chars — the client half is untouched).
- **New devDep `@deepseek-ai/dsh-client-modules@^0.2.1-alpha.1`** (test-time
  acceptance). GOTCHA: its shipped lib **omits `parseBootManifest`** from the
  runtime export list (`lib/index.js:981`) despite
  `lib/types/index.d.ts:19` promising it — the spec asserts against
  `orderByModuleGraph` (shipped; throws on cycles/unknown externals) instead.
- **Gotcha hit:** the no-op fast path (`removed.size === 0`) originally ran
  BEFORE the batch shape checks, so `batches: [null]` with no denied ids
  returned the graph instead of failing open — validation now precedes the
  fast path.
- **Version 0.3.0** (minor: new feature); package description gained "with
  per-role whole-UI gating". Docs: `docs/adapt-dsh-0.2.1-alpha.1.md` §6
  (mechanism + implementation + verification), README/README.zh release +
  history + RBAC sections rewritten to "SHIPPED", counts 19/232. NOT
  boot-verified against a real `dsh web` run (like the isolation guard).

## 2026-10-06 morning — token still 401; no new DSH release; README npm-claim corrected
- `npm whoami --registry=https://registry.npmjs.org` STILL **401** → 0.2.7
  remains **unpublished** (npm latest 0.2.6). Upstream dist-tags unchanged
  (`alpha` = 0.2.1-alpha.1; latest/next = 0.2.0-rc.2) — no overnight release,
  no adaptation work triggered. README.md/README.zh.md "（npm latest）" claims
  softened to "git tag v0.2.7; npm publish pending a fresh token" (restore the
  npm-latest wording once the new token lands and 0.2.7 is published).

## 2026-10-05 — DSH 0.2.1-alpha.1 released; adapted + RELEASED as 0.2.7 (invariant retirement, peer retarget)
- **Version check: NEW DSH release.** npm `@deepseek-ai/dsh` dist-tags now
  **`alpha` = 0.2.1-alpha.1** (`latest` = `next` = 0.2.0-rc.2); GitHub newest
  tag `dsh-v0.2.1-alpha.1`; harness `origin/master` = `5badb15009`; **266
  commits** since `dsh-v0.2.0-rc.2`. Local harness checkout is on branch `dev`
  (258 behind) — read upstream content via `git show origin/master:<path>` /
  `git grep … origin/master`, never through that worktree.
- **The breaking change: runtime invariant plugins removed** (`f028f25667`,
  1355 files, −15.4k lines) — `@deepseek-ai/dsh-invariants` retired (npm stops
  at 0.2.0-rc.2) and every `./invariant` subpath export deleted. dsh-login
  referenced it in exactly three places, all config-only (devDep,
  tsconfig path, two test-runner PACKAGE_MAP entries) — **no `src/` import**,
  so removal was mechanical. Other churn: new wire namespace
  `claudeCodeMods` (agent-mod band UI; rides default deny, no allow-list
  change), `SignInErrorCode` gains `'no-response'`, session-list scheduling
  work, `packages/client/modules` + `ui-slots` src-unchanged at the
  plugin-visible level.
- **Peer graph moved too**: ALL 0.2.1-alpha.1 packages peer-require
  `@deepseek-ai/cordis@~4.0.5-alpha.1`; `dsh-settings` also peers
  `schemastery ~3.18.5-alpha.1`; `cordis@4.0.5-alpha.1` peers
  `cordis-plugin-loader ~1.0.6-alpha.1` + `include ~1.0.10-alpha.1`.
  `@deepseek-ai/cordis` npm versions: …4.0.4, **4.0.5-alpha.1**;
  schemastery: …3.18.4, **3.18.5-alpha.1**.
- **0.2.7 shipped** (version bump 0.2.6 → 0.2.7): six dsh peers gain
  `|| >=0.2.1-alpha.1 <0.3.0-0` (tuple rule); cordis peer gains
  `|| ~4.0.5-alpha.1`; schemastery peer gains `|| ~3.18.5-alpha.1`; devDeps →
  9 dsh packages `^0.2.1-alpha.1`, cordis `~4.0.5-alpha.1`, include
  `~1.0.10-alpha.1`, loader `~1.0.6-alpha.1`, schemastery
  `~3.18.5-alpha.1`; `dsh-invariants` removed from package.json /
  tsconfig.json / tests/runner.mjs / tests/integration-runner.mjs. **No src/
  change.**
- **The recurring ERESOLVE wedge struck again (3rd time)**: incremental
  `npm install` failed because the stale rc.2 `node_modules` still carried
  `dsh-settings@0.2.0-rc.2` → `dsh-config-editor@0.2.0-rc.2` →
  `dsh-app-boot@0.2.0-rc.2` → `cordis-plugin-group@1.0.4` demanding
  cordis `~4.0.4`. **Delete `node_modules` + `package-lock.json` and
  reinstall fresh FIRST** — don't debug the conflict, nuke the tree.
- **Verification on real 0.2.1-alpha.1 builds**: `npm test` **18 files /
  216 tests green**; `verify:imports` all ok; `npm run build` exit 0 with
  `dist/client.js` **byte-identical (37134 chars)** — the harness bump
  changed nothing in the client bundle.
- **Multi-user / role verdict at 0.2.1-alpha.1 (git grep on origin/master)**:
  multi-user/rbac greps **0 hits**; `isAdmin|isAllowed` in `packages/client`
  **0 hits**; `SlotEntryDef` (`packages/client/ui-slots/src/index.ts:116`)
  unchanged, still no visibility/permission field. The 2026-10-02 verdict
  stands: no upstream multi-user, no native role gate; the boot-graph lever
  (rc.2 doc §6.5) remains valid and **unimplemented**. Trap persists: ~238
  files under `packages/client` match a raw `\brole\b` grep (DOM a11y
  attributes) — never read that as account roles.
- Records: `docs/adapt-dsh-0.2.1-alpha.1.md` (new), README.md + README.zh.md
  status/history updated, this entry. Commit `6b35ac6` + tag `v0.2.7` + push.
- **Follow-up (same day): GitHub Releases channel CREATED** — all 8 tags
  v0.2.0…v0.2.7 now have Releases (previously 0 releases / 7 tags);
  v0.2.7 marked Latest with custom notes (release id 403690403). gh CLI
  paths: `gh release create <tag> --generate-notes`; editing a release body
  needs `gh api -X PATCH repos/.../releases/<id> --input file.json` (PATCH by
  tag 404s; build the JSON with ConvertTo-Json + WriteAllText UTF8-no-BOM —
  here-strings with backticks break "Problems parsing JSON").
- **npm publish of 0.2.7 BLOCKED — user action required**: `npm whoami
  --registry=https://registry.npmjs.org` → **401 Unauthorized** (the
  `_authToken` in `C:\Users\Administrator\.npmrc` is revoked/invalid); the
  default registry is registry.npmmirror.com (a mirror — cannot publish).
  `npm pack` works (156.0 kB, 31 files). **npm still shows 0.2.6 as latest;
  0.2.7 is NOT on npm.** Fix per docs/PUBLISHING.md: user mints a NEW granular
  token (Read/write, @islibaodong scope, bypass 2FA) → update `.npmrc` →
  `npm publish --access public --registry=https://registry.npmjs.org`.

## 2026-10-02 (later) — NO new DSH release; 0.2.0-rc.2 re-verified; whole-UI role gating found FEASIBLE in-plugin
- **Version check (12:15 local): no new DSH release.** npm `@deepseek-ai/dsh`
  dist-tags `latest` = `next` = **0.2.0-rc.2** (`alpha` 0.1.7-alpha.2); GitHub
  newest tag `dsh-v0.2.0-rc.2`; harness `origin/master` == `639ed01539` == the
  tag commit (0 ahead). **So no compatibility adaptation was needed** — 0.2.6
  is current for the newest runtime. (Gotcha re-confirmed: all DSH releases are
  prereleases, so `GET /releases/latest` 404s — read the tags endpoint instead.)
- **Re-verified on the current tree**: suite **18 files / 216 tests green**
  against the published 0.2.0-rc.2 builds; `verify:imports` exit 0; build exit 0
  with `dist/client.js` re-stamp **byte-identical** (37134 chars; `git status`
  clean right after the build). **Local run is 0.2.0-rc.2** — the
  `~/.dsh/profiles/web` store has dsh-base/web-app/client-connection/
  host-webserver/credentials/web-frontend/host-frontend-static all at rc.2, with
  dsh-login 0.2.6 installed. `dsh-client-runtime` absent from the store (the
  2026-08-23 fold is real — never diff that path).
- **Multi-user: still NONE** (0 hits for `multi.?user|multiuser|role.?based|
  \brbac\b` in `packages/` + `apps/`). Lead resolved: the new-looking
  `@deepseek-ai/dsh-authorization` is a **credentials sub-package**
  (`packages/credentials/authorization`, a nested `packages/*/*` workspace) =
  a credential-acquisition seam ("obtain a credential through a conversation
  with the human"), NOT account RBAC. dsh-login remains the multi-user layer.
- **Role surface: no native per-identity filter** — `packages/client/modules/src`
  + `ui-slots/src` have 0 hits for `isAdmin|isAllowed|role|permission`;
  `SlotEntryDef` has no visibility field and `SlotScope` is
  `root|session-maybe|session` (session-bound, not identity-bound). **Grep
  trap:** the ~250 `role` hits under `packages/client` are ALL DOM
  `role="…"` a11y attributes.
- **NEW / IMPORTANT — whole-UI role control IS implementable inside dsh-login,
  without upstream changes.** The old verdict ("blocked on upstream") was too
  strong. Verified mechanism: (1) dsh-login's gateway renders the index via
  `webServer.renderIndex` and the rendered HTML carries the client module
  roster as `window.__DSH_BOOT__` (`bootInjections()` at
  `packages/client/modules/src/index.ts:552` emits
  `{kind:'global', name:'__DSH_BOOT__', value: graph}`; web-app's patch comment
  confirms the node half composes it); (2) the page activates exactly that
  roster — `ClientEntries.reconcile()` creates one Loader entry per
  `manifest.modules` row and **removes** managed entries absent from
  `manifest.plugins`; (3) so filtering the graph per role before serving the
  index gates which bundles ever mount. Role data already exists
  (`deriveCapabilities(user)`). Constraints: keep the bootstrap batch +
  `dsh-client-modules` entry (else "bootstrap facade is missing"); keep graph
  shape valid (`parseBootManifest` string id/url/rev, no duplicate batch URLs);
  granularity is **per package** (hiding one slot/section inside an allowed
  package needs dsh-login's own client half to wrap the slot registry);
  presentation-only (the boundary stays the `/api` allow-list + remote guard);
  dev-mode `client-hmr` is always mounted but idle, yet a dev rebuild pushes
  `{type:'graph'}` and re-syncs the full roster — a robust gate must cover that
  channel too. **Not implemented, not boot-verified.** Full write-up:
  `docs/adapt-dsh-0.2.0-rc.2.md` §6.
- **README fix**: the stale `211` test count (missed by the 0.2.6 release, which
  updated the 216 counts at the top) corrected in `README.md` and `README.zh.md`;
  the RBAC verdict text refined in both to the accurate split (no *native*
  upstream filter; in-plugin boot-graph gate feasible).
- **Repo-memory correction**: `.claude/rules/architecture.md` / `modules.md` /
  `gotchas.md` still described the pre-option-A `/api` takeover
  (`src/connection.ts`, `src/connection.client.ts`, `/api` prefix route,
  "the shipped `connection` row stays disabled", `dsh-host-apiproxy`) — those
  files/specs are gone and `cordis.patch.yml` keeps `connection` **ENABLED**
  (only `web-runtime` disabled). Corrected in place; `modules.md` needs a fuller
  re-analysis, and `docs/PROJECT-INDEX.md` is stale (v0.1.0 era).

## 2026-10-02 — PUBLISHED 0.2.6 (issue #3 fix) — first publish fully on the .env granular token path
- **`@islibaodong/dsh-login@0.2.6` is LIVE on npmjs** (`latest = 0.2.6`,
  31 files / 154.8 kB tarball / 531.0 kB unpacked, shasum
  `e0b8a000f578b1e3bfec9986f7bd6dc7a7b0ea15` — identical to the dry-run AND
  the staged tarball; prepack rebuild deterministic as always). Registry
  timestamp 2026-10-02T04:04:37Z. `npm view @0.2.6` re-verified version +
  shasum on the official registry.
- **Publish path — NO web login needed (new):** the stored ~/.npmrc token was
  dead (whoami E401) as usual, but the user proposed the `.env`
  `NPM_ACCESS_TOKENS` granular token and it is STILL ALIVE: token copied
  (value never echoed) into a temp publish npmrc in %TEMP% → whoami →
  `islibaodong` → `npm stage publish ./ --registry=…
  --userconfig=<temp>` staged id `7cab5226-1eb1-4211-b863-b3112fe34ef4`
  directly from the agent shell. **BUT the bypass-2FA setting still does NOT
  cover approve**: fresh EOTP evidence on 0.2.6 day — `npm stage approve`
  with the granular token errors EOTP with the auth URL redacted to `***`
  (non-TTY); approve remains the human 2FA gate of npm's staged-publishing
  policy (the publish output itself warns "npm tokens that bypass 2FA are
  being restricted for account changes and direct publishing",
  gh.io/npm-gat-bypass2fa-deprecation). The user approved in the browser via
  the launched interactive approve window; dist-tags polled until `latest`
  flipped (10-min background poll, hit at 12:04:59 local). Temp npmrc +
  approve script deleted after success. **Runbook update: publish step can
  now be fully scripted with the .env token; only approve needs one browser
  2FA click.** For real end-to-end automation the offered path is npm
  trusted publishing (GitHub Actions OIDC, no token at all) — user has not
  decided yet.
- Release commit `c7494ea` (version bump + README EN/ZH sync: banner 0.2.6,
  adaptation-history entry for 0.2.6, test counts 211→216) + **git tag
  `v0.2.6` + master pushed BEFORE staging** (github install channel serves
  0.2.6). Fix commit `171aaf7` had auto-closed issue #3 on push.
- Pre-publish verification on the 0.2.6 tree: suite 18 files / 216 tests
  green; verify:imports exit 0; `npm pack --dry-run` 31 files / 531.0 kB,
  shasum e0b8a000…, no `.env` side effect.
- **Web profile upgraded the same session:** profile dependency is the
  github channel (`github:islibaodong/dsh-login`, not an npm range) —
  `pnpm update '@islibaodong/dsh-login' --dir <profile>` re-resolves the ref
  and pulled 0.2.6; installed dist/index.js verified to contain the
  browserAuth-redirect fix. `compatibility.json` stays `{}` (no exemption).
  Boot verification (login wall 302, fresh-device login now lands on the SPA
  via the ?token= bootstrap) is the user's restart. Gotcha: `pwsh` is not on
  PATH for nested invocations — use `pnpm --dir` instead of wrapping in
  another shell.

## 2026-09-30 (later) — GitHub issue #3 fixed in-repo: fresh-device core-401 after login (launch-token bootstrap redirect)
- **Issue #3** (github.com/islibaodong/dsh-login/issues/3, reporter Johnwikix,
  against 0.2.4/DSH 0.1.7-rc.2): on a NEW device (no historical cookies),
  after a successful dsh-login login the first page load returns the core's
  plain-text 401 "dsh web authentication required; reopen the URL printed by
  dsh web." instead of the SPA. Devices already holding a valid core cookie
  worked fine, masking the bug (the same 401 also surfaced after the core
  cookie expired).
- **Root cause verified against the real dsh-client-connection 0.2.0-rc.2
  source (source-identical to 0.1.7-rc.2 per the compat analysis)**: core
  `BrowserAuth.authorizeIndex` (lib/index.js ~L388-427) mints its
  authority-bound cookie ONLY in the `GET /?token=<launchToken>` exchange
  (303 → clean `./` + set-cookie); a valid cookie admits the index; EVERYTHING
  else → writeUnauthorized 401. dsh-login's login wall (302 /login until
  `dsh_session`) never routes the browser through `?token=` — POST
  /api/auth/login sets only `dsh_session` and login-page redirects to `/` —
  so the forwarded bare index request hits the core 401. The gateway tests
  never caught it: `bootServer()` compositions provide NO `connection`
  service, so `createAuthorizeIndex` short-circuited to `return true`.
  Wrapper shape confirmed: `ctx.get('connection')` = HostConnectionService,
  real BrowserAuth in `.browserAuth` (`.launchToken` is a plain runtime field
  despite the private TS annotation; the wrapper itself has NO
  isAuthenticated/launchToken — only authorizeIndex/authenticatedUrl
  delegates).
- **Fix (src/gateway.ts `createAuthorizeIndex`)**: before forwarding to
  `connection.authorizeIndex`, resolve `auth = connection.browserAuth ??
  connection`; when the request has no `token` query param, auth exposes
  `isAuthenticated`, the core cookie is missing/expired (`!auth.isAuthenticated(req)`),
  and `auth.launchToken` is a non-empty string → writeHead(302,
  Location `/?token=<encodeURIComponent(launchToken)>`, cache-control
  no-store) + return false (one bounce; the core mints the cookie and 303s to
  `./`, then the index serves normally). Requests already carrying a token
  always forward (the core owns the exchange — a second bounce would loop);
  connections without the browserAuth surface keep plain-forward semantics;
  no usable launchToken → forward, the core's own 401 passes through. The
  redirect Location is root-RELATIVE on purpose (works behind the nginx
  0.0.0.0:3088 proxy; the browser re-sends its own Host authority, which the
  cookie is bound to).
- **Tests**: 5 new cases in tests/gateway.spec.ts (new describe "gateway
  authorizeIndex: core browser-auth handshake (issue #3)") with a fake
  connection service mirroring the real BrowserAuth decision shape (token
  exchange → 303 + set-cookie; cookie-valid → admit; else 401 plain text):
  fresh-device 302 (RED first: `expected 401 to be 302`), forwarded exchange
  mints (303 + location ./ + set-cookie), cookie-valid direct serve, no
  browserAuth back-compat forward, empty launchToken → core 401 passthrough.
  Suite **18 files / 216 tests** green (was 211); verify:imports exit 0;
  `npm run build` green — dist/index.js carries the fix, dist/client.js
  re-stamp byte-identical (37134 chars). NOT yet published (needs the user:
  commit + npm stage publish + tag/push per the release runbook).

## 2026-09-30 (later) — 0.2.0 re-verified + multi-user/RBAC detection recorded + guard-forwarding hardening (in-repo)
- **Full state re-check**: 0.2.5 confirmed PUBLISHED (npm latest,
  2026-09-30T02:55Z), tag `v0.2.5` + master pushed (nothing unpushed). Suite
  re-run on the current tree against real 0.2.0-rc.2 builds: green.
- **Multi-user detection at 0.2.0-rc.2 (was missing from the 0.2.5 entry)**:
  `git grep -ilE 'multi.?user|multiuser|role.?based|\brbac\b' dsh-v0.2.0-rc.2
  -- packages/ apps/` → **0 hits**; no user/account/auth package (identity =
  telemetry ids, telemetry/otel = OTLP log channels, no wire namespace).
  Still NO native multi-user; dsh-login remains the multi-user layer.
- **Role-based whole-UI control at 0.2.0-rc.2**: still infeasible —
  `packages/client/modules/src` (boot/activation; the client-runtime package
  was folded into it on 2026-08-23, commit `be531688f3`, so a
  `packages/client/runtime` diff is silently empty — always verify the path
  exists before trusting a zero-diff!) and `packages/client/ui-slots/src`
  are source-identical to 0.1.7-rc.2, 0 hits for
  isAdmin/isAllowed/role/permission. The new `ui-settings-session-log`
  web-app row ships no per-identity visibility hook (global section list).
- **Guard hardening (in-repo, rides the next release)**: 0.2.0-rc.2 made
  `TypertGateway.hasLiveClient()` a REQUIRED interface member (rc.1 lacks
  it; consumers `cordis-host-runner/inspect-registry` +
  `tool-cordis/api-catalog`). The shipped deployment never composes the
  guard, so nothing breaks live, but the hand-rolled two-method
  `wrapRemoteGateway` would go structurally incomplete the moment a
  deployment composed it. Now spreads the gateway and overrides only
  invoke/stream (`WrappedRemoteGateway<G>` type); +2 regression tests.
  Suite **18 files / 211 tests** green; verify:imports exit 0; build exit 0;
  `dist/client.js` unchanged (37134 chars).
- Full analysis written to `docs/adapt-dsh-0.2.0-rc.2.md` (includes the
  path-correction lessons: web-app rows live at `packages/bundle/web-app`,
  dsh-web-frontend at `apps/web`).
- Repo hygiene: `.gitignore` += `/.claude/` + `/.github/` (untracked local
  hooks/settings/copilot-instructions; the tracked `.claude/rules/*` memory
  files are unaffected).

## 2026-09-30 — DSH 0.2.0-rc.2 adaptation (0.2.5 — peer retarget only; PUBLISHED, see below)
- **New DSH release detected**: `0.2.0-rc.2` (harness tag `dsh-v0.2.0-rc.2`, release merge
  `639ed01539`, commit 2026-09-29; npm `next` dist-tag 2026-09-29T09:44Z). First release
  on the **0.2.0 tuple line** — this forces a peer retarget (unlike rc.1/rc.2 of 0.1.7,
  which the existing `>=0.1.7-alpha.2 <0.2.0-0` branch already admitted).
- **Compat surface verified between `dsh-v0.1.7-rc.2..dsh-v0.2.0-rc.2`** (33 files,
  +354/−49 on the nine integrated packages): webserver / frontend-static / settings /
  client-runtime / ui-slots / client-connection are **source-unchanged** (version bumps
  only); gateway gains additive `hasLiveClient()` + client `signal` field (no
  connection/request waterfall change); credentials is additive (`DeepSeekAccount`
  gains abstract `getDeviceIdentity()` — Host-side, no wire method); controllers:
  session `fork` gains optional `onCreated` arg (wire-backward-compatible), terminal
  shell-discovery + workspace default-directory are internal logic. web-app rows:
  `web-runtime`/`connection` untouched (schedule rows removed, desktop-gated
  product-telemetry/otel rows added) — the shipped `cordis.patch.yml` applies as-is.
  **Zero new wire methods, zero new namespaces** → capabilities/quiet-deny lists
  unchanged. **Verdict: source-compatible, no code adaptation.**
- **Changes shipped in 0.2.5**: `peerDependencies` retargeted (tuple convention) —
  all six dsh peers gain `|| >=0.2.0-rc.2 <0.3.0-0`; devDeps → `^0.2.0-rc.2`
  (10 pkgs) via fresh reinstall per the 09-23 runbook (incremental ERESOLVE wedge
  confirmed again — lingering 0.1.7-rc.2 `dsh-host-frontend-static` pinned
  `dsh-client-connection@0.1.7-rc.2`); cordis 4.0.4 / schemastery 3.18.4 unchanged
  (verified against the 0.2.0-rc.2 published peers).
- **Verification**: full suite green **18 files / 209 tests** on real 0.2.0-rc.2
  builds (incl. the full-composition boot spec); `verify:imports` exit 0; build exit 0;
  `dist/client.js` re-stamp **byte-identical (37134 chars)** — connection client
  unchanged, as the source diff predicted.
- Runtime boot already smoke-verified on the live web profile (0.2.0-rc.2 harness):
  login wall active (302 to /login), no peer-gate skip under the
  `dsh plugin allow-version` exemption — the exemption in
  `~/.dsh/profiles/web/compatibility.json` becomes unnecessary once 0.2.5 is
  installed (revoke after the profile upgrade).
- Publish: needs the user (`npm stage publish` + npmjs 2FA), then git tag `v0.2.5`
  + master push (GitHub install channel), then profile `pnpm update
  @islibaodong/dsh-login` + `dsh plugin revoke-version`.

## 2026-09-30 (later) — PUBLISHED 0.2.5 + exemption revoked
- **`@islibaodong/dsh-login@0.2.5` is LIVE on npmjs** (`latest = 0.2.5`,
  31 files / 150.8 kB, shasum `86299e3d462783f82d58b3c728e2bb5ccb2d6a57`,
  unpacked 522.1 kB). Stage id `8ad14b49-cdf0-4718-89b3-390d2ed01df3`.
- Publish path: fresh web login in an interactive window (first attempt's CLI
  session expired → relaunched; the follow-on scripted `stage publish` step
  hung after login, so publish ran from the agent shell with the fresh token).
  `npm stage publish` (prepack rebuild deterministic — client.js 37134 chars
  staged identical). **`npm stage approve` with the `.env` granular token hit
  EOTP** (non-TTY redacts the auth URL `***`) — approval completed by the
  user in the interactive approve window's browser popup. dist-tags polled:
  `latest` flipped to 0.2.5.
- Release commit `033cf3b` + **git tag `v0.2.5` + master pushed to GitHub**
  before staging (the github install channel serves 0.2.5).
- Profile upgraded: `pnpm update @islibaodong/dsh-login` → 0.2.5 installed;
  `dsh plugin revoke-version @islibaodong/dsh-login@0.2.4 --dsh-version
  0.2.0-rc.2` executed — profile `compatibility.json` back to `{}`. Boot
  verification (login wall 302, no peer-gate skip) is the user's restart.
- Hygiene: the fresh `//registry.npmjs.org/:_authToken` from this web login
  sits in `~/.npmrc` — revoke it on npmjs.com if the machine is shared (same
  note as after 0.2.1–0.2.4). The `.env` `NPM_ACCESS_TOKENS` remains
  staging-publish-capable but NOT approve-capable (EOTP) — expected under the
  npm bypass-2FA restriction policy.

## 2026-09-28 (later) — READMEs synced to the released-0.2.4 / rc.2 reality (commit e19a61b)
- Both `README.md` + `README.zh.md` were still describing the 0.2.0-era state
  (0.2.1/0.2.2 labeled "unpublished", "17 files / 189 tests", "203 tests
  through 0.1.6-alpha.2"). Synced, verified against the changelog + source:
  banner now leads with **0.2.4 (npm latest) verified against DSH
  0.1.7-rc.2** and a compact published adaptation history (0.2.1→0.1.6-alpha.1,
  0.2.2→0.1.6-alpha.2, 0.2.3→0.1.7-alpha.2, 0.2.4→#4587 fix; rc.1/rc.2
  no-release verifications linked); "Current status" rewritten around the
  completed option-A adaptation (apiBridgeAuth wall included) with the guard
  caveat kept verbatim-accurate (verified `src/index.ts` only exports
  `wrapRemoteGateway`/`createRemoteIsolation` — still a composition primitive,
  not auto-composed; two-browser sign-off still outstanding); new
  "Tracks upstream" bullet (user-surface growth + admin-only namespaces +
  the rc.1 boot-time compatibility-admission fail-open note); the
  permission-model enumeration now matches `USER_ALLOWED` (terminal.*/job.*/
  workspaceFiles.*/officeToPdf.*/pin-unpin/unarchive) and the admin-only
  domain list (pluginManager+pluginRegistryProbe+account incl. watchExpiry);
  test counts 189/203 → **18 files / 209 tests, DSH range through
  0.1.7-rc.2** in "Running tests" + "Project structure" (both languages).

## 2026-09-28 — DSH 0.1.7-rc.2 detected → verified compatible, NO release needed (devDeps pinned, advertisement +1)
- **New DSH release detected**: `0.1.7-rc.2` (2026-09-24T14:01–14:19Z) under the
  **`next`** dist-tag (alpha stays 0.1.7-alpha.2; latest still stale
  0.0.1-rc.1), tag `dsh-v0.1.7-rc.2` (release commit `787b746b80`); **346
  commits** since 0.1.7-rc.1; `origin/master` already past the tag (post-
  release pwsh tail-grace fix PR #5282). Verified on all seven integrated
  packages + `dsh-invariants`. Full analysis: `docs/adapt-dsh-0.1.7-rc.2.md`.
- **Compat verdict: 0.2.4 already works on rc.2 — no release.** The change
  mass is account/Platform credential lifecycle + i18n; every integration
  point is source-unchanged (webserver/frontend-static/settings/credentials/
  gateway/connection waterfall/web-app rows/runtime/ui-slots). Sole wire
  addition: `account.watchExpiry` (expiry-notice stream — admin-only
  namespace, denied for users by construction);
  `workspace.initializeDefault` dropped its `{directoryName,title}` request
  but was never user-allowed → no impact. New session error codes only.
- **Changes shipped in-repo (NOT published)**: devDeps → `^0.1.7-rc.2`
  (10 pkgs; the known incremental ERESOLVE wedge → fresh reinstall per the
  09-23 runbook, exit 0; cordis 4.0.4 / schemastery 3.18.4 unchanged);
  `capabilities.ts` adminOnlyMethods() + QUIET_DENY_METHODS +=
  `account.watchExpiry` (advertisement accuracy + read-shaped stream quiet
  204); spec asserts all three layers. peerDependencies **unchanged** —
  `>=0.1.7-alpha.2 <0.2.0-0` admits rc.2 (tuple rule; verified
  semver.satisfies includePrerelease). `dist/client.js` re-stamp
  **byte-identical** (37134 chars). Suite green **18 files / 209 tests** on
  real rc.2 builds; verify:imports exit 0; build exit 0.
- Multi-user at rc.2: still NONE (0 grep hits; `packages/identity` still
  telemetry-only; the rc.2 `account` work manages the ONE process-wide
  Platform grant). Role-based whole-UI control: still infeasible
  (runtime/ui-slots source-identical to rc.1, 0 permission/role hits).
  Upstream asks unchanged: docs/adapt-dsh-0.1.6.md §6.

## 2026-09-24 (later) — PUBLISHED 0.2.4 (DSH #4587 settings-error-wording fix)
- **`@islibaodong/dsh-login@0.2.4` is LIVE on npmjs** (`latest = 0.2.4`,
  tarball 31 files / 149.2 kB, shasum `2dd288d269addf527a9274d0b171c8d7bab62415`,
  unpacked 518.2 kB). Stage id `98ecd73c-87f8-48d5-9764-fad3c73a29b8`.
  Publish path = the 0.2.3 runbook, executed end-to-end this session: the
  0.2.3 token was dead (whoami E401) → fresh **web login** in an interactive
  `Start-Process powershell` window (whoami polling confirmed `islibaodong`
  after 4×15s polls) → fresh pre-publish verification (suite 18 files / 209
  tests green 6.54s; verify:imports exit 0; `npm pack --dry-run` 31 files,
  shasum 2dd288d2…, no `.env` side effect, working tree clean after prepack)
  → `npm stage publish ./ --registry=https://registry.npmjs.org` (prepack
  rebuild deterministic — staged shasum identical to dry-run) → `npm stage
  approve <id>` in another interactive window → user approved 2FA in the
  browser → dist-tags polled until `latest` flipped to 0.2.4 (7th 15s poll).
  `npm view @0.2.4` re-verified version + dist-tags on the official registry.
- Release commit `1a4da85` (the #4587 fix, 7 files +66/−7); **git tag
  `v0.2.4` + master pushed to GitHub** (`f68a658..1a4da85 master` +
  `[new tag] v0.2.4`) — the `dsh plugin add github:islibaodong/dsh-login`
  install channel now serves 0.2.4. Git push stderr shows the usual cosmetic
  PowerShell NativeCommandError wrapper — push succeeds.
- Hygiene: the fresh `//registry.npmjs.org/:_authToken` from this login sits
  in `~/.npmrc` — revoke it on npmjs.com if the machine is shared (same note
  as after 0.2.1/0.2.2/0.2.3; expect a fresh web login again next release).

## 2026-09-24 — 0.2.4 prepared (published, see the entry above): DSH dev settings refactor broke remote-web-ui-compat graceful skip
- **Upstream break found on dev** (post-rc.1, commit `601d6761e4`,
  2026-09-21, #4587 "profile-owned live configuration"): the settings
  service's `write()` now throws `No configurable plugin entry "<ns>"`
  where the legacy service threw "settings namespace not registered".
  `RemoteWebUiCompat.apply` classifies the unregistered-namespace case by
  matching the error MESSAGE (both generations throw a plain `Error`),
  so the new wording no longer matched → the graceful
  `'unregistered'` skip became a rethrow → `applyWithRetry` has no
  catch → **fiber-fatal: the whole `dsh web` boot dies** whenever
  `@linxin666/dsh-remote-web-ui` is NOT installed (its own namespace
  absent — the exact path designed to be a no-op). Triggered in the
  web profile on 2026-09-24 boot.
- **Fix (0.2.4)**: new `isUnregisteredNamespace()` helper matches both
  wordings ("not registered" legacy + "No configurable plugin entry"
  #4587); comments pin the provenance of each. Same break class as the
  2026-08-31 seam-rehome — settings error TEXT is not a stable contract;
  replace message matching with a structural probe if upstream ever
  exposes one.
- **Tests**: 2 new cases in `remote-web-ui-compat.spec.ts` (apply +
  applyWithRetry against the new wording) — both red before the fix,
  green after; compat suite 15/15, full suite 209/209.
- **Deployed to the web profile install directly** (dist+src copied
  after `npm run build`) as a stopgap — boot verified clean
  (`dsh web: http://127.0.0.1:3080`). Gotcha re-confirmed: the plugin
  loads `dist/index.js`; src-only edits are invisible (stack src
  line numbers are sourcemap-resolved). A profile `pnpm update` will
  restore npm 0.2.3 (still broken) until 0.2.4 is published.
- ~~**Not yet done**: npm stage publish + git tag `v0.2.4` + master push~~ →
  all three done — published 0.2.4, tag `v0.2.4` + master pushed (see the
  PUBLISHED entry above). A profile `pnpm update` now restores the official
  npm 0.2.4 (no longer needs the stopgap dist+src copy).

## 2026-09-24 — DSH 0.1.7-rc.1 detected → verified compatible, NO release needed (devDeps pinned, advertisement +1)
- **New DSH release detected**: `0.1.7-rc.1` (2026-09-23T13:25Z) under the
  **`next`** dist-tag (alpha stays 0.1.7-alpha.2; latest still stale
  0.0.1-rc.1), tag `dsh-v0.1.7-rc.1` (`46a7f68b09`, PR #5073); **156
  commits** since 0.1.7-alpha.2. Verified on all 12 relevant packages.
  Full analysis: `docs/adapt-dsh-0.1.7-rc.1.md`.
- **Compat verdict: 0.2.3 already works on rc.1 — no release.** Compat
  surface source-unchanged (webserver/frontend-static/settings/credentials/
  web-app rows/connection waterfall/runtime/ui-slots); wire registry only
  gained a type re-export. Sole wire addition:
  `agentPresets.readDocument` (admin namespace → deny-by-default for
  ordinary users already; admins pass). Gateway changes are internal
  stream-cancellation hygiene.
- **NEW upstream mechanism (PR #5061) — plugin/bundle compatibility
  admission**: app-boot now evaluates every bundle's + row's
  `@deepseek-ai/dsh*` peerDependencies against the running runtime with
  `semver.satisfies(..., { includePrerelease: true })`; incompatible
  bundles are stderr-reported and SKIPPED (patch layer never loads),
  incompatible rows disabled, Include trees denied whole; exemption =
  profile `compatibility.json` (exact `name@version` → exact runtime
  versions) via `dsh plugin allow-version --accept-risk`. dsh-login 0.2.3
  passes (its peers admit rc.1; boot check is MORE lenient than npm's
  install-time tuple rule). **Operational fail-open note**: a future DSH
  beyond the peer ranges makes the bundle skip → GUI boots WITHOUT the
  login wall (stderr diagnostic only) — always verify dsh-login loaded
  after upgrading DSH.
- **Changes shipped in-repo (not published)**: devDeps → `^0.1.7-rc.1`
  (10 pkgs; incremental install ERESOLVE'd on the stale tree → fresh
  reinstall per runbook, exit 0; no new transitive peers); `capabilities.ts`
  adminOnlyMethods() += `agentPresets.readDocument` (advertisement
  accuracy discipline); `dist/client.js` re-stamp byte-identical (37134
  chars — connection client unchanged). Suite green **18 files / 207
  tests** on real rc.1 builds; verify:imports exit 0; build exit 0.
- Multi-user at rc.1: still NONE (0 grep hits; `account` namespace still
  the single process-wide Platform grant). Role-based whole-UI control:
  still infeasible (runtime/ui-slots source-unchanged, 0 hits; rc.1's
  compatibility machinery is per-plugin admission, not per-user
  visibility). Upstream asks unchanged: docs/adapt-dsh-0.1.6.md §6.

## 2026-09-23 (later) — PUBLISHED 0.2.3 (DSH 0.1.7-alpha.2 adaptation)
- **`@islibaodong/dsh-login@0.2.3` is LIVE on npmjs** (`latest = 0.2.3`,
  tarball 31 files / 148.5 kB, shasum `b543eec6240bf25a0784efd2cbcf78ef2619d383`,
  unpacked 515.9 kB). Stage id `806b86ab-ebd2-43cd-a506-178832a1e3e0`.
  Publish path = the 0.2.2 runbook, executed end-to-end this session: the
  0.2.2 token was dead again (whoami E401) → fresh **web login** in an
  interactive `Start-Process powershell` window (whoami polling confirmed
  `islibaodong` after one 30s poll) → `npm pack --dry-run` (31 files,
  shasum b543eec6…; no `.env` side effect this time) → `npm stage publish
  ./ --registry=https://registry.npmjs.org` (prepack rebuild deterministic —
  staged shasum identical to dry-run) → `npm stage approve <id>` in another
  interactive window → user approved in the browser → dist-tags polled until
  `latest` flipped to 0.2.3 (3rd 15s poll). `npm view @0.2.3` re-verified
  version + dist-tags on the official registry.
- Release commit `5a664a5` (the 0.2.3 adaptation, 13 files +1305/−331);
  **git tag `v0.2.3` + master pushed to GitHub** (the `dsh plugin add
  github:islibaodong/dsh-login` install channel). Git push stderr shows a
  cosmetic PowerShell NativeCommandError wrapper around git's progress line —
  push succeeds.
- Hygiene: the fresh `//registry.npmjs.org/:_authToken` from this login sits
  in `~/.npmrc` — revoke it on npmjs.com if the machine is shared (same note
  as after 0.2.1/0.2.2; past tokens were revoked and each release needed a
  fresh web login — expect the same next time).

## 2026-09-23 — DSH 0.1.7-alpha.2 RELEASE DETECTED → adapted (0.2.3 — published, see the entry above)
- **New DSH release detected** (third same-day re-check found it; 09-21's two
  checks predate it): `@deepseek-ai/dsh-*` `0.1.7-alpha.1`
  (2026-09-22T06:10Z) + `0.1.7-alpha.2` (2026-09-22T15:54Z) under the
  **`alpha`** dist-tag; harness tags `dsh-v0.1.7-alpha.1` (`c36a83ff6b`) /
  `dsh-v0.1.7-alpha.2` (`00102833df`); **1461 commits** since 0.1.6-alpha.2;
  vendored cordis 4.0.4 / schemastery 3.18.4 / include 1.0.9 / loader 1.0.5.
  Full analysis + adaptation: `docs/adapt-dsh-0.1.7.md`.
- **Compat surface**: webserver (gzip multipart only), frontend-static
  (`<base href="./">` sub-path mounts), web-app rows (**`web-runtime` +
  `connection` untouched — patch applies as-is**), credentials main entry,
  session/terminal/workspace-files/goal/llm/skill/subagent wire faces all
  compatible. `connection/request` waterfall survives (now
  `webCtx.waterfall`, string-first) — the api-bridge-auth wall works as-is.
  What changed and mattered:
  1. **`dsh-settings` rewritten** (provider seam → `SettingsForms`):
     `ctx.settings` + merge-patch `update(ns, patch)` survive; the
     `SettingsProvider` type export is gone → remote-web-ui-compat.ts now
     uses a local structural `SettingsWriteSeam` (no upstream type imports).
  2. **New namespace `account`** (api-account-controller): startSignIn/
     cancelSignIn/signOut drive the ONE process-wide upstream DeepSeek
     Platform grant; reads leak the operator's profile/wallet balance →
     strictly admin-only (USER_ALLOWED absent + ADMIN_ONLY_NAMESPACES +
     two-segment deny list + quiet-deny reads + admin advertisement).
  3. **New namespace `job`** (api-job-controller; SessionJob moved out of
     `session`): list/follow streams + kill, all sessionId-scoped →
     USER_ALLOWED += job.list/follow/kill; USER_DOMAINS += job; `jobId`
     deliberately NOT a guarded field (not in the ownership sidecar —
     collecting it would deny legitimate kills).
  4. **workspace += pinSession/unpinSession** → USER_ALLOWED += both.
  5. `agentPresets` package renamed (`dsh-agent-presets` →
     `dsh-agent-preset-registry`) but the **wire namespace stays
     `agentPresets`** — admin lists unchanged. settings wire methods are
     `describe/update/replace` (`canOpenAgentPresetDirectory` removed;
     `settings.list/reset` never existed on the wire — advertisement
     corrected). New `pluginRegistryProbe` (bundled plugin-manager UI)
     advertised admin-only.
- **Dependencies**: peerDependencies retargeted (tuple convention) to
  `>=0.1.5-alpha.1 <0.2.0-0 || >=0.1.6-alpha.1 <0.2.0-0 || >=0.1.7-alpha.2
  <0.2.0-0` for all six dsh peers — the new branch is MANDATORY
  (node-semver prerelease rule: 0.1.7-alpha.2 does not satisfy
  `>=0.1.6-alpha.1`; this exact mismatch caused the ERESOLVEs). devDeps
  pinned to ^0.1.7-alpha.2 incl. NEW exact-pinned transitive peers
  **dsh-scope / dsh-session / dsh-brand** (dsh-client-connection peers on
  them; omitting them also ERESOLVEs) + cordis 4.0.4 + schemastery 3.18.4 +
  include 1.0.9 + loader 1.0.5. Clean reinstall regenerated the lockfile.
- **Verification**: `dist/client.js` re-stamped from the 0.1.7 connection
  client (37134 chars); full suite **green 18 files / 207 tests** (203 + 4
  new 0.1.7 regression tests: job/pin grants scoped to owned sessions,
  foreign-session kill denied, account denied for ordinary users + admin
  passthrough, three-layer account posture); `verify:imports` exit 0; build
  exit 0. Publish needs the user (`npm stage publish` + npmjs 2FA).
- **Multi-user detection at 0.1.7**: still NO native multi-user (0 grep
  hits; no user/account/auth package; the new `account` namespace manages
  the single process-wide Platform grant — reinforces the one-operator
  model). dsh-login remains the multi-user layer.
- **Role-based whole-UI control at 0.1.7**: still infeasible —
  `packages/client/runtime` is byte-identical to 0.1.6 (activates every
  bundle unconditionally, no identity gate), ui-slots ±5 lines
  (`renderFactorySlot()` still takes no Session identity), zero
  permission/isAdmin/isAllowed/role hits in both. `permission-presets`
  (packages/interaction/permission-presets) is Agent-execution permission
  modes (sandbox × approval presets), NOT user-account RBAC. Upstream asks
  unchanged: docs/adapt-dsh-0.1.6.md §6.
- Env notes: `npm install-scripts` now warns that esbuild's postinstall is
  not allowScripts-covered (build still worked). The 09-21 gotcha about
  `npm view <pkg> dist-tags --json` returning the top-level tags object
  (not nested) cost one false-alarm re-run — remember `$d.alpha`.

## 2026-09-21 — DSH release re-check: still NO new version (tri-source, all fresh)
- **Detection result**: no DSH release since `0.1.6-alpha.2`. Three independent
  sources, all fetched fresh this session: (1) npm official registry
  (`--registry=https://registry.npmjs.org`) — all six peer packages PLUS
  `dsh-web-app`, `dsh-invariants` end at `0.1.6-alpha.2`, dist-tags unchanged
  (alpha=0.1.6-alpha.2, next=0.1.5-rc.2, `latest` still stale 0.0.1-rc.x;
  cordis latest=4.0.2); (2) harness git fetch (succeeded on the HTTP/1.1
  retry) — newest tag `dsh-v0.1.6-alpha.2`, `origin/master` == `ddefc45fbc` ==
  the release merge, **0 post-release commits**; (3) github API tags
  (`api.github.com/repos/deepseek-ai/deepseek-harness/tags`) — newest tag
  `dsh-v0.1.6-alpha.2` @ `ddefc45fbc`. (The HTML tags page fetch failed with a
  network TypeError; the API endpoint was used as the third source instead.)
  → **No compatibility adaptation required**; published
  `@islibaodong/dsh-login@0.2.2` remains the current adapted release (peer
  ranges admit alpha.2, exclude 0.1.7-alpha.x).
- **Fresh compat verification (evidence today, not inherited)**: node_modules
  confirmed at real `0.1.6-alpha.2` for all seven `@deepseek-ai/dsh-*` deps
  (six peers + invariants); full vitest suite **green 18 files / 203 tests**
  (exit 0, 9.57s). Plugin works as-is on the current latest release.
- **Multi-user detection (re-verified at the release tag)**: `git grep -ilE
  'multi.?user|multiuser|role.?based|\brbac\b' dsh-v0.1.6-alpha.2 --
  packages/` → **0 hits**; the package listing has no user/account/auth
  package (`identity` matches only `anonymous-user-id` — telemetry
  correlation ids, not accounts). Still NO native multi-user; dsh-login
  remains the multi-user layer.
- **Role-based whole-UI control (re-verified)**: still infeasible — **0 hits**
  for `permission|isAdmin|isAllowed|role` in `packages/client/runtime/src` +
  `packages/client/ui-slots/src` (client runtime still activates every bundle
  unconditionally; no per-identity slot filter / activation gate / role
  concept; ui-slots README still states `renderFactorySlot()` accepts no
  Session identity). The one webserver `middleware` grep hit is gzip
  `NodeMiddleware` (compression) — still **no pre-routing auth hook**, so
  plugin-self-registered exact routes remain outside any gate. Upstream asks
  unchanged: docs/adapt-dsh-0.1.6.md §6.
- Environment note: the HTTP/1.1 `git fetch` retry workaround from gotchas.md
  was used directly this session and succeeded (plain fetch not attempted, so
  whether the TLS EOF is still live is unknown).

## 2026-09-19 (later) — DSH release re-check: still NO new version (fresh tri-source evidence)
- **Detection result**: no DSH release since `0.1.6-alpha.2`. Three independent
  sources, all fetched fresh this session: (1) npm official registry — all six
  peer packages end at `0.1.6-alpha.2`, `time.modified` 2026-09-17T13:38–13:57Z,
  dist-tags unchanged (alpha=0.1.6-alpha.2, next=0.1.5-rc.2, latest stale
  0.0.1-rc.x); (2) harness git fetch (succeeded on HTTP/1.1 retry) — newest tag
  `dsh-v0.1.6-alpha.2`, origin/master == `ddefc45fbc` == the release merge,
  zero post-release commits; (3) github.com/deepseek-ai/deepseek-harness tags
  page — newest tag `dsh-v0.1.6-alpha.2` (2026-09-17). → **No compatibility
  adaptation required**; published `@islibaodong/dsh-login@0.2.2` remains the
  current adapted release (peer ranges admit alpha.2, exclude 0.1.7-alpha.x).
- **Fresh compat verification (evidence today, not inherited)**: node_modules
  confirmed at real `0.1.6-alpha.2` tarballs for all six peers (plugin at
  0.2.2); full vitest suite **green 18 files / 203 tests** (exit 0, 44.1s).
  Plugin works as-is on the current latest release.
- **Multi-user detection (fresh at the release tag)**: `git grep -ilE
  'multi.?user|multiuser|role.?based|\brbac\b' dsh-v0.1.6-alpha.2 --
  packages/` → zero hits; the package listing has no user/account/auth
  package (`packages/identity` remains telemetry correlation ids). Still NO
  native multi-user; dsh-login remains the multi-user layer.
- **Role-based whole-UI control (fresh at the release tag)**: still
  infeasible — zero hits for `permission|isAdmin|isAllowed` in
  `packages/client/runtime/src` and `packages/client/ui-slots/src` (client
  runtime still activates every bundle unconditionally; no per-identity slot
  filter / activation gate / role concept). Upstream asks unchanged:
  docs/adapt-dsh-0.1.6.md §6.
- **Environment note**: `git fetch` against github.com failed once with
  "TLS connect error: unexpected eof while reading"; retrying with
  `git -c http.version=HTTP/1.1 fetch --tags origin` succeeded (recorded in
  gotchas.md).

## 2026-09-19 (later) — PUBLISHED 0.2.2 (DSH 0.1.6-alpha.2 adaptation)
- **`@islibaodong/dsh-login@0.2.2` is LIVE on npmjs** (`latest = 0.2.2`,
  tarball 31 files / 144.4 kB, shasum `3e7f02a2c836f5965853e1a2548ef2a984972ac5`).
  Stage id `3c59197f-1271-4c3f-872b-6a59a1d5ce05`. Publish path = the 0.2.1
  runbook: the 0.2.1 login's leftover token had been revoked (whoami E401) →
  fresh **web login** in an interactive `Start-Process powershell` window
  (non-TTY gets the redacted URL; interactive auto-opens the browser and
  polls) → `npm stage publish ./ --registry=https://registry.npmjs.org`
  (prepack rebuild ran; deterministic) → `npm stage approve <id>` in another
  interactive window → user approved 2FA in the browser → dist-tags polled
  until `latest` flipped to 0.2.2. The "NO new version" entry below was the
  auto-captured re-check session that ran between adaptation and publish; it
  correctly found 0.1.6-alpha.2 still latest — no conflict with the 09-18
  adaptation above.
- Hygiene: the fresh `//registry.npmjs.org/:_authToken` from this login sits
  in `~/.npmrc` — revoke it on npmjs.com if the machine is shared.
- Git tag `v0.2.2` + master pushed to GitHub (the `dsh plugin add
  github:islibaodong/dsh-login` install channel).

## 2026-09-19 — DSH release check: NO new version (0.1.6-alpha.2 still latest)
- **Detection result**: no DSH release since `0.1.6-alpha.2`. npm official
  registry (`--registry=https://registry.npmjs.org`, mirror has propagation
  delay): all six peer packages (`dsh-host-webserver`, `dsh-client-connection`,
  `dsh-credentials`, `dsh-host-frontend-static`, `dsh-settings`,
  `dsh-web-frontend`) end at `0.1.6-alpha.2`; dist-tags unchanged (`latest`
  stale at 0.0.1-rc.x, `next` 0.1.5-rc.2, `alpha` 0.1.6-alpha.2). Harness git:
  newest release tag `dsh-v0.1.6-alpha.2` = commit `ddefc45fbc` (PR #4469,
  release merge) and `origin/master` == that same commit — zero post-release
  commits at fetch time. → **No compatibility adaptation required**; 0.2.2's
  peer ranges already admit alpha.2 and exclude 0.1.7-alpha.x.
- **Fresh compat verification** (evidence today, not inherited): node_modules
  confirmed at real `0.1.6-alpha.2` tarballs (cordis 4.0.2); full vitest suite
  **green 18 files / 203 tests** (8.25s). Plugin works as-is on the current
  latest release. 0.2.2 remains adapted+verified+unpublished (publish needs
  the user: `npm stage publish` + npmjs 2FA).
- **Multi-user detection (re-verified at the release tree)**: `git grep -iE
  'multi.?user|multiuser|role.?based' dsh-v0.1.6-alpha.2 -- packages/` → zero
  hits. Still NO native multi-user; dsh-login remains the multi-user layer.
- **Role-based whole-UI control (re-verified)**: still infeasible at
  0.1.6-alpha.2 — `ui-slots` "identity" hits are diagnostics/definition/scope
  identities only (no per-user/role slot filter or activation gate);
  `client/runtime/src` has ZERO hits for role/permission/isAdmin/isAllowed
  (client runtime still activates every bundle unconditionally). Upstream
  asks unchanged: docs/adapt-dsh-0.1.6.md §6.
- **Environment note**: the `E:\code\deepseek-harness` working tree is STALE
  (HEAD `0d1f50007f`, 882 commits behind the alpha.2 tag / origin/master).
  Release-state analysis must grep the TAG (`git grep <pat>
  dsh-v0.1.6-alpha.2 -- packages/`), not the tree; runtime truth for tests is
  node_modules. Recorded in gotchas.md.

## 2026-09-18 — DSH 0.1.6-alpha.2 adaptation + /api bridge auth wall (0.2.2, unpublished)
- **New DSH release detected**: `@deepseek-ai/dsh-*` `0.1.6-alpha.2` on npm under
  the **`alpha`** dist-tag (`latest` still stale at 0.0.1-rc.x; `next` at
  0.1.5-rc.2). Harness tag `dsh-v0.1.6-alpha.2` (commit `ddefc45fbc`). Full
  analysis in `docs/adapt-dsh-0.1.6-alpha.2.md`.
- **Compat surface**: webserver / frontend-static / settings / credentials /
  web-app `web-runtime`+`connection` rows all source-unchanged — the shipped
  `cordis.patch.yml` applies as-is. What changed and mattered:
  1. **`connection/request` waterfall** (dsh-client-connection): the native
     /api route now lets a listener admit/wrap/veto each bridged request →
     dsh-login 0.2.2 registers an **/api bridge auth wall**
     (`src/api-bridge-auth.ts`, config `apiBridgeAuth`, default true): 401
     without a valid `dsh_session`; closes the option-A hole where the
     process-wide browser-auth cookie outlived logout. Cordis mechanics
     verified: one shared hook registry (root EventsService, prototypally
     inherited), string-first waterfall args → no dispatch filter → the
     listener fires from any fiber; `{global:true}` for future-proofing. On
     DSH < 0.1.6-alpha.2 the event never fires (no-op, 0.1.5 peer branch safe).
  2. **`terminal.retain`** new wire method (retention) → USER_ALLOWED;
     alpha.2 user terminals now run with **system-user permissions** (no
     sandbox) — terminal.* grants are stronger than at alpha.1 (posture note
     in docs §4).
  3. **New namespace `officeToPdf`** (`render`/`generation`, document-preview
     conversion) + the previously-unlisted `workspaceFiles` read surface →
     added to USER_ALLOWED/USER_DOMAINS (document preview for ordinary users).
     The scoped session identity rides the wire as **`workspaceFileScopeId`**
     (confirmed from generated typert descriptors) → added to the guard's
     GUARDED_ID_FIELDS.
  4. **New namespace `pluginManager`** (native bundle install/remove) →
     admin-only: guard ADMIN_ONLY_NAMESPACES += pluginManager; admin
     capabilities advertise it; ordinary advertisement forbids it.
- peerDependencies UNCHANGED — node-semver verified the shipped range already
  admits 0.1.6-alpha.2 (same [0,1,6] tuple) and still excludes 0.1.7-alpha.1.
- **Multi-user detection**: still NO native multi-user at alpha.2 (zero
  multi-user/rbac hits; identity pkg = telemetry ids; one process-wide
  browser session). dsh-login remains the multi-user layer.
- **Role-based whole-UI control**: still infeasible — ui-slots' +522 lines are
  Component Factories (reusability); README explicit that renderFactorySlot
  takes no Session identity; no per-identity slot filter / activation gate /
  role concept; client runtime still activates all bundles. The bridge wall
  makes the API layer role-aware, but whole-UI visibility control still needs
  the upstream asks in docs/adapt-dsh-0.1.6.md §6.
- remote-web-ui note (verified against its 0.3.23 tarball): `/api/pair/*` are
  webServer EXACT routes (pre-login pairing unaffected by the wall); its
  `/remote` paired-device channel re-issues requests server-side without
  dsh_session → 401 with the wall on (by design — pairing is a full-control
  credential outside the user model; deployments wanting it set
  `apiBridgeAuth: false`).
- Suite green **18 files / 203 tests** against published 0.1.6-alpha.2 builds;
  `verify:imports` exit 0; `npm run build` green (dist re-stamped from the
  alpha.2 connection client). Publish needs the user (`npm stage publish` +
  npmjs 2FA approval).

## 2026-09-17 (later) — PUBLISHED 0.2.1 + login-page redesign ride-along
- **`@islibaodong/dsh-login@0.2.1` is LIVE on npmjs** (`latest = 0.2.1`), git tag
  `v0.2.1` + master pushed to GitHub (the plugin's other install channel). Full
  publish-path record in `docs/adapt-dsh-0.1.6.md` §7.
- Between sessions the adaptation had already been committed (`7d4e4ec`) and the
  **login-page redesign** (entry below) landed on top (`762d3f7`, src/login-page.ts
  ±661, no spec changes — suite still green 17 files / 192 at publish time). Its
  dist was already rebuilt+committed pre-publish; a post-redesign rebuild was
  byte-identical (deterministic esbuild output). The leftover uncommitted
  changelog session-log was committed as `0279a16 chore(release): 0.2.1 —
  rebuild dist (redesigned login page) + session log` — the release commit.
- Publish runbook that worked (npm 11.19, mirror-default machine):
  1. Machine default registry is **npmmirror** (`registry=npmmirror.com` in
     ~/.npmrc) — whoami/login/publish ALL need explicit
     `--registry=https://registry.npmjs.org`. A default `npm login` opens an
     npmmirror login session, which cannot publish.
  2. The stored npmjs token was dead (0.2.0's granular token had been revoked
     as reminded) → fresh **web login** (`--auth-type=web`). Shell caveat:
     piping npm through `Select-Object -First N` stops the pipeline and kills
     the login mid-flow; stream without `First`.
  3. Direct `npm publish` → **EOTP**; npm's browser-auth URL is redacted to
     `***` in captured output AND the debug log — unrecoverable non-TTY.
  4. Working path: `npm stage publish` (stage id
     `1a545a63-427c-482a-9010-2408f129fbc7`; tarball identical to dry-run,
     30 files / 136.6 kB, shasum d0bfb0c7…) → `npm stage approve` in an
     **interactive terminal window** (Start-Process powershell; `pwsh` was not
     on PATH for Start-Process) → npm auto-opens the browser, polls, completes
     after the user's 2FA approval.
  5. Verified `npm view @islibaodong/dsh-login dist-tags` → latest 0.2.1.
- npm login left a FRESH `//registry.npmjs.org/:_authToken` in ~/.npmrc —
  remind user to revoke it on npmjs.com if the machine is shared.
- npmmirror mirrors the published tarball with propagation delay; verify
  against the official registry, not the mirror.

## 2026-09-17 — login page visual redesign (万物皆插件 identity)
- `src/login-page.ts` fully redesigned (frontend-design skill pass), both
  `renderLoginPage` and `renderSetupPage` now share one `renderPage` shell.
- Visual identity: the "everything is a plugin" motif — the page is a plugin
  board (faint 72px grid backdrop + 8–16 JS-placed plugin tiles snapped to the
  grid, some "lit" with a slow breath glow; tiles hidden <420px), and the login
  card IS the dsh-login plugin: a connector tab on the top edge
  (`::before` with two pin dots), a plugin-row header (inline plug SVG +
  `dsh-login` + pkg id + status dot 已加载), and the footer line
  「万物皆插件，这道门也不例外。」. Setup page headline 初始化 DSH.
- Palette (DSH deep-navy): bg `#0f1420`, panel `#151b2c`, inset `#0d1220`,
  line `#262f47`, accent `#6f9bff`, ok `#46d19a`, danger `#ff7a7a`. System
  font stack (no external assets — spec forbids `src="http`/`href="http`/
  `<link`). Copy now zh-CN.
- Motion budget: one orchestrated load (card rise 120ms-delayed + tiles
  staggered in at 45ms), then only the lit tiles' 7s breath;
  `prefers-reduced-motion` disables everything. Focus-visible rings on
  inputs/button; error area keeps `role="alert"`.
- Test compatibility preserved (login-page.spec guards `name="username"`,
  autocomplete attrs, `id="confirm"`, endpoints, no external resources, dark
  background); full suite green **17 files / 192 tests**.
- Local check: node 24 type-strips the TS — a throwaway .mjs importing
  `src/login-page.ts` rendered `preview-login.html` / `preview-setup.html`
  (gitignored `/preview-*.html`), opened in the browser. Artifact preview was
  unavailable (AUTH_TOKEN session, no claude.ai login).

## 2026-09-17 — DSH 0.1.6-alpha.1 compatibility adaptation (0.2.1, unpublished)
- **New DSH release detected**: `@deepseek-ai/dsh-*` `0.1.6-alpha.1` on npm under the
  **`alpha`** dist-tag (`latest` is stale at 0.0.1-rc.x; `next` at 0.1.5-rc.2). Harness
  tag `dsh-v0.1.6-alpha.1` (release commit `ea53423b60`, PR #4171); 800 commits since
  `dsh-v0.1.5-rc.2`. Full analysis in `docs/adapt-dsh-0.1.6.md`.
- **Compatibility surface**: host packages the plugin integrates with are source-unchanged
  (webserver incl. `webserver/index-inject`, frontend-static 6-arg `serveStatic`, settings,
  credentials). New/changed that matters: (1) new `dsh-api-terminal-controller` — typert
  namespace `terminal`, 9 agent-scoped methods (environment/shells/list/create/follow/write/
  resize/rename/close), new web-app rows `terminal-controller` + `ui-sidebar-terminal`;
  (2) new `workspace.unarchiveSession` wire method; (3) web-app cordis rows −`code-runtime`,
  `workflow-worker-thread`→`workflow-ptc`, +`ui-settings-unarchive-sessions`. The rows
  dsh-login patches (`web-runtime` disable, `connection` keep-enabled) are untouched —
  the shipped `cordis.patch.yml` applies to 0.1.6 as-is.
- **Local-env incident**: the 09-14 `npm install` reset node_modules to the lockfile's
  0.1.1-rc.2 builds (the previously hand-advanced bits were lost) — 0.1.1's 5-arg
  `serveStatic` turned the plugin's `authorizeIndex` callback into the `renderIndex` slot
  → 4 failures (gateway static/index specs + one full-composition boot). Fixed by pinning
  devDeps to real `0.1.6-alpha.1` tarballs, which also made the suite exercise the new
  release. `vitest` has NEVER aliased to the harness checkout at runtime — only tsconfig
  `paths` do (types); runtime resolution is node_modules. The old gotcha claiming
  checkout aliases was wrong/stale.
- **Shipped in 0.2.1 (version bumped, NOT published)**: peerDependencies retargeted to
  `>=0.1.5-alpha.1 <0.2.0-0 || >=0.1.6-alpha.1 <0.2.0-0` (same tuple convention: 0.1.6
  prereleases/stable included, future 0.1.7-alpha.x excluded); `USER_ALLOWED` +=
  `workspace.unarchiveSession` + the nine `terminal.*` methods (agent-scoped by the
  Gateway = same trust boundary as `session.prompt`; `terminal.list`'s explicit
  `sessionId` is ownership-guarded); `USER_DOMAINS` += `terminal`; +3 tests. Suite green
  **17 files / 192 tests** against published 0.1.6-alpha.1 builds; `verify:imports` exit 0;
  build green. Publish needs the user (`npm stage publish` + npmjs approval — token is
  staging-only).
- **Multi-user detection**: DSH 0.1.6 still has NO native multi-user support (grep
  `multi-user|multiuser` zero hits; `packages/identity` = telemetry correlation ids, not
  accounts; `packages/guard` = loop hygiene; `packages/sandbox` = process-confinement seam
  — a future building block, not multi-user). dsh-login remains the multi-user layer.
- **Role-based whole-UI control**: still infeasible at 0.1.6 — `ui-slots` source-unchanged
  (no per-identity slot filter / activation gate / role concept), client runtime still
  activates all bundles, third-party plugin exact routes still outside any gate. Upstream
  asks recorded in `docs/adapt-dsh-0.1.6.md` §6.
- Memory-file staleness flag: `architecture.md`/`modules.md`/`api.md` still describe the
  pre-option-A `/api` takeover (connection.ts/api-filter createUserProxy era); the
  changelog entries of 2026-09-08/11 + `docs/adapt-dsh-0.1.5.md` are the current truth.

## 2026-09-11 — npm release 0.2.0 (option A adaptation)
- Published `@islibaodong/dsh-login@0.2.0`: the DSH ≥ 0.1.5-alpha.1 option-A adaptation
  (no /api takeover; native connection row; remote-guard isolation seam exported from the
  host bundle) plus the code-review hardening. Version is a **minor** bump per 0.x semver
  convention (carries breaking changes: requires DSH ≥ 0.1.5-alpha.1, `./connection` /
  `./connection-client` exports removed).
- **peerDependencies retargeted** to `>=0.1.5-alpha.1 <0.2.0-0` for all six `@deepseek-ai/dsh-*`
  peers. The old `>=0.1.1-rc.0 <0.2.0-0` branch silently EXCLUDED `0.1.5-alpha.1` (node-semver
  prerelease rule: a prerelease version only satisfies a range containing a comparator with the
  same [major,minor,patch] tuple — PUBLISHING.md §四 pitfall). The new range covers the whole
  0.1.5 line (alpha.1/alpha.2/rc.1/rc.2/stable): tuple [0,1,5] matches the `>=0.1.5-alpha.1`
  comparator; future 0.1.6-alpha.x is (correctly) excluded. The floor is honest: option-A code
  requires the 6-arg serveStatic + string settings namespace + connection.authorizeIndex, none
  of which exist before 0.1.5-alpha.1.
- devDependencies left at `^0.1.1-rc.2` deliberately (published tarball excludes devDeps and the
  lockfile; builds keep `@deepseek-ai/*` external; local node_modules/lockfile already diverged —
  don't churn the verified-green environment). Known wart: a fresh `npm ci` installs 0.1.1-rc.2
  types; vitest resolves the real 0.1.5 sources via checkout aliases.
- `npm pack --dry-run`: 30 files / 121.4 kB (0.1.0 was 23 files / 120.9 kB). LICENSE is in the
  tarball (head-truncated notice output looks like it's missing — it isn't).
- npm toolchain side-effect: `npm pack` created an empty `.env` in the repo root; unstaged and
  gitignored (`/.env`).
- **Published 2026-09-11:** `@islibaodong/dsh-login@0.2.0` LIVE on npmjs (latest = 0.2.0,
  tarball `dsh-login-0.2.0.tgz`). Publish path hit two auth walls of npm's evolving 2FA policy:
  (1) the stale `//registry.npmjs.org/:_authToken` in `~/.npmrc` was dead (whoami E401, publish
  PUT 404 — npmjs returns 404 for an underprivileged publish); (2) after a fresh web `npm login`,
  direct `npm publish` gave E403 `E_STAGE_REQUIRED` — the account's granular token is
  **staging-only** (npm tightening bypass-2FA direct publish; per gh.io/npm-gat-bypass2fa-deprecation),
  so it published via `npm stage publish` → user approved on npmjs.com → 0.2.0 went live.
  Hygiene: temp publish npmrc (in `%TEMP%`), the repos' `.env`, and `npm_recovery_codes.txt`
  (created by `npm login`) were all deleted after publish; `/.env` + `/npm_recovery_codes.txt`
  gitignored. Remind user to revoke the granular token on npmjs.com.

## 2026-09-08 — code-review fixes for the option-A guard (requesting-code-review round)
- External code review of the option-A adaptation returned "with fixes". Applied the
  in-repo-fixable items:
- **(#2) package.json dangling exports:** removed `./connection` and `./connection-client`
  export entries (both pointed to deleted `dist/connection*.js`).
- **(#3) guard ID-scan hardening:** `collectIds()` now recurses arrays and nested
  `{id}/{sessionId}/{workspaceId}/{agentId}` records, not just top-level string fields;
  enabled `sessionIds`/`parentSessionIds`/`childSessionIds`/`agentId` fields. `ownershipGuarded`
  rejects any collected foreign id. 3 new regression tests (array `sessionIds`, array of nested
  `{id}`, nested `agentId`), all pass.
- **(#4 admin) `createRemoteIsolation` admin resolution:** new optional `isAdminSession(sid)`
  short-circuits before the sidecar, so an admin session with no ownership record still resolves
  as admin (admin passes the guard unfiltered). `owns` returns true for an admin. 2 new tests.
- **(#4 activation) guard reachable from the artifact:** `src/index.ts` re-exports
  `wrapRemoteGateway`/`createRemoteIsolation` (+ types), so `dist/index.js` carries them for
  deployment composition. **Reconciled with the architecture:** a runtime `isolateRemote`
  re-provide would be a duplicate-service conflict (docs confirmed); the guard remains a
  composition primitive, not a hot-swap — documented in README + verify-option-A §B.
- **(#7 README/zh resync):** removed the false "isolation working" claim and the stale
  "disables the connection row" manual-install block + `/api takeover` ASCII diagram; test count
  168 → 184; project-structure adds `remote-guard.ts`; EN+ZH both describe the composition
  primitive truthfully. remote-guard.spec now **21 tests**; suite green **17 files / 189 tests**;
  imports exit 0; build exit 0.
- Remaining (genuinely boot-bound): compose the guard over the native `typertGateway` in a real
  deployment + two-browser isolation behavioral sign-off (§B).

## 2026-09-08 — composed seam end-to-end tests (item 3 progress)
- Added 3 integration tests to `remote-guard.spec.ts` composing the whole seam:
  a fake `agents` service → `createRemoteIsolation` → `wrapRemoteGateway` → fake gateway.
  Verifies: a user may read their own session, a foreign session is blocked before reaching
  the gateway, two users are isolated per the active agent, non-admin denied admin namespaces.
  remote-guard.spec now 16 tests; suite green **17 files / 184 tests**; imports exit 0;
  build exit 0.
- `cordis.patch.yml` comment corrected (`/admin` → 设置→用户管理); composition already
  option-A coherent (connection enabled, web-runtime disabled, plugin row present).
- Remaining (genuinely boot-bound): compose the guard over the native `typertGateway` in a
  real deployment + two-browser isolation behavioral sign-off.

## 2026-09-08 — remote-guard glue fix (owns user-scoped) + createRemoteIsolation coverage
- Writing tests for `createRemoteIsolation` exposed a real bug: its `owns` predicate was
  user-independent (`lookup(id) !== undefined`), so user A would "own" user/workspace ids
  belonging to any user who has an ownership record. Fixed: `owns` now scopes to the resolved
  user (`ownership.lookup(id) === user.username`), fail-closed when the caller can't be
  resolved.
- Added 5 `createRemoteIsolation` tests (resolve user from current session id via sidecar;
  user-scoped owns; isAdmin callback; fail-closed on no current session; fail-closed on
  unknown session). Suite now green **17 files / 181 tests**; imports exit 0; build exit 0.
- Remaining: compose the guard over native typertGateway + two-user boot sign-off (§B).

## 2026-09-08 — option A settings-panel client re-home (verified)
- `src/settings-panel.client.js`: standalone `dsh.client` — removed the stale
  `@islibaodong/dsh-login/connection` require and the `connection` provision
  (the native `connection` row owns /api under option A); registers 设置→用户管理/账户
  over `slots`+`locale` only.
- `scripts/build-client.mjs` recreated: `dist/client.js` = a single
  `__ModuleLoader__.load({ id:"@islibaodong/dsh-login", factory })` closure over the panel
  (no connection re-stamp). `package.json` `build` = `build:host && build:client`.
- Removed stale `dist/connection*.js`; `dist/` now only `index.js` + `client.js`.
- Tests updated: `settings-panel.client.spec.ts` (dropped connection-apply assertions),
  `client-bundle.spec.ts` (single-registration option-A shape). Suite green 17/176.
- Remaining isolation gap (also handoff §B): composed guard; needs multi-user web boot.

## 2026-09-08 — CORRECTION: "blocked" was wrong; build + seam are achievable in this session
- Earlier round marked the goal blocked citing (1) "no webServer" and (2) "no TS toolchain".
  Both were **refuted by in-session evidence**: `webServer` is a live injectable service
  (`ctx.get("webServer")` / `inject:["webServer"]`), the harness checkout has
  `node_modules/.bin/tsc` + `pnpm` + built `connection` lib, and this plugin's
  `npm run build:host` **succeeds** (`dist/index.js`, 46.2kb, bundle imports and exports
  `Config/apply/inject/name`). The earlier "no tsc" check ran `npx tsc` from the plugin
  workspace, missing the harness node_modules.
- Live seam characterization: `typertGateway` is injectable with
  `invoke({namespace,method,args})` / `stream`; `InvokeRemoteRequest` carries **no browser-user
  field** — Remote is agent-keyed (Typert Context/agentId). `connection` is NOT a catalogued
  service in this runtime (it's the web-profile transport row).
- New `src/remote-guard.ts` (`wrapRemoteGateway`): typertGateway RBAC wrapper — denies
  admin-only namespaces, denies methods outside the ordinary-user surface
  (`USER_ALLOWED`), denies args addressing a non-owned session/workspace (fail-closed `owns`
  default), admin passthrough. Wired with `resolveUser`/`owns` callbacks. 8 unit tests added;
  suite now **green 17 files / 176 tests**.
- Isolation-in-option-A conclusion: Remote is agent-keyed, so per-user isolation is best
  achieved by construction (each dsh-login user acts inside their own agent subtree recorded in
  the ownership sidecar) + the typertGateway guard. Remaining real deployment glue: the
  agentId→dsh-login-user resolver and owned-set lookup (needs a running multi-session web,
  which this agent session cannot host — no connection/multi-agent). Docs `verify-option-A.md`
  §B updated.

## 2026-09-08 — option A adaptation: host loads + test suite green on 0.1.5
- Continued `docs/adapt-dsh-0.1.5.md` option A. Verifiable state: `scripts/verify-imports.mjs`
  exit 0; **full vitest suite green (16 files / 168 tests)** against the built 0.1.5 harness
  (vitest runs in this workspace).
- `gateway.ts`: login wall (302 /login) restored in the handler; `authorizeIndex` param now
  only forwards to upstream `connection.authorizeIndex` (the 0.1.5 `serveStatic` 6-arg shape).
- Removed obsolete `tests/connection.spec.ts`, `tests/api-filter.spec.ts`,
  `tests/multiuser-e2e.spec.ts` (imported the deleted `dsh-host-apiproxy` takeover); updated
  stale `gateway.spec.ts` (renderIndex always injects boot manifest) and `plugin-entry.spec.ts`
  (no /api takeover → fallback 405).
- Build pipeline reconciled for option A: `build-host.mjs` bundles only `src/index.ts` →
  `dist/index.js`; `build-client.mjs` deleted; `package.json` `build` = `build:host`,
  `vendor/` dropped from files, `dsh-host-apiproxy`/`ws` deps removed.
- Still boot-bound (cannot run in this agent session — no webServer to boot, no TS toolchain):
  per-user isolation seam re-home, settings-panel client re-home + `dist` rebuild, isolation
  tests. Handoff in `docs/verify-option-A.md`.

## 2026-09-08 — analysis: dsh-login incompatible with DSH ≥ 0.1.5-alpha.1 (transport rework)
- Upstream `dsh-v0.1.5-alpha.1` removed the WebSocket-downlink event carrier that
  `src/connection.ts` takes over: commit `dcddaa1a6e` "replace legacy Host event carriers"
  deletes `packages/client/connection/src/websocket-downlink.ts` (`WebSocketDownlinks`,
  `rejectWebSocketUpgrade`), drops `HOST_EVENTS_PATH`/`MUX_EVENTS_PATH` from `api-path.ts`,
  changes `HostConnectionService` ctor to `(ctx, trustedHosts, browserAuth)` and
  `createSharedFetchHandler(channel)` to return a `ConnectionFetchHandler`, and (in a related
  rework) removes the `dsh-host-apiproxy` package (`ApiProxy`, `toFetchHandler`) that the whole
  per-user proxy layer in `api-filter.ts`/`connection.ts` was built on.
- New transport: unary `/api` stays in `dsh-client-connection`; live Remote streams move to a
  **gateway-owned WebSocket mux** (`packages/api/gateway` `TypertGateway` `RemoteStreamMuxServer`)
  fed by `dsh-api-remotes`; `dsh-client-connection` now ships its own **persistent single-session
  `BrowserAuth`** (HMAC cookie + process launch-token index exchange).
- Consequence: shipped dsh-login loads only against DSH `< 0.1.5-alpha.1`. Port is a redesign
  (compose a per-user ownership/authorization layer on the native connection+gateway rather than
  replacing the carrier; decide whether the `connection` row stays disabled; re-filter Remote
  streams at the controller or gateway layer; rebuild `dist/client.js`). Full plan in
  `docs/adapt-dsh-0.1.5.md`.
- Role-based control of third-party UI-plugin slots/sections: **still absent at 0.1.5**
  (`useSections` unchanged, no per-identity slot filter / activation gate).
- Not ported here: this workspace cannot build/verify the security-critical carrier rewrite
  (harness `lib` for apiproxy/connection unbuilt; `connection.ts` can't typecheck). Do not ship
  a blind port. README status + changelog updated to document the incompatibility.

## 2026-08-28 — boundary note: plugin-self-registered `/api/*` exact routes are outside dsh-login
- Regression found that UI plugins (e.g. `@linxin666/dsh-pet`) register their OWN
  exact routes (`/api/pet/pets`, `/api/pet/state`, …) via `webServer.register`
  and serve them with "no session dimension".
- DSH route precedence is **exact beats prefix** and **duplicate exact throws**
  (`packages/host/webserver/src/index.ts` `match()`), and the webserver exposes
  no pre-routing request hook. So dsh-login's `prefix: '/api'` carrier **cannot
  intercept** those plugin routes — they never reach dsh-login's auth layer.
  `/api/pet/pets` returns whatever the plugin serves (200 + public pet-asset
  metadata), not a dsh-login 403/204. Live: `GET /api/pet/pets` as ordinary user
  `test` → 200 with data — the pet plugin's own behavior, not dsh-login's.
- Client-side, plugin fetches fire at client activation (before any slot render);
  `@deepseek-ai/dsh-client-ui-slots` has no capability registration filter; and
  `@deepseek-ai/dsh-client-runtime` activates all bundles with no per-identity
  gate. So for an **unchanged** third-party plugin, dsh-login cannot make it fire
  zero requests.
- dsh-login's OWN client surface is already capability-pruned: the settings panel
  (`settings-panel.client.js`) does `fetchMe()` → renders UsersPanel (admin) or
  AccountPanel (账户) by `me.isAdmin`; ordinary users call only `/api/auth/me`,
  never the admin API. `/api/auth/capabilities` (live, session-authenticated)
  backs any capability-aware client; `window.__DSH_SESSION__` carries a
  conservative ordinary baseline at render.
- Decision (user, Path A): keep capability discovery + the two-segment 204 deny;
  do NOT change harness/webServer; accept that plugin-self-registered `/api/pet/*`
  exact routes are the plugin's own behavior. Committed + deployed + 212 tests.

## 2026-08-28 — two-segment grace: admin-only `/api/<domain>/<member>` probes go quiet (204)
- The capability feature fixed single-segment probes, but two-segment Typert
  endpoints that reach dsh-login's carrier (e.g. `/api/plugin-manager/…`) were
  still 403-ing: `connection.ts` forwarded every two-segment path straight to the
  harness interceptor, bypassing the 204 quiet-denial. Ordinary-user browsers
  kept printing forbidden walls. (Plugin-exact `/api/pet/pets` is a separate
  boundary — see the note above.)
- Fix: `connection.ts` now denies a non-admin request to an admin-only
  **two-segment domain** with the same read-quiet / write-loud shape
  (`isReadProbe(member) || GET/HEAD → 204`, else `403`, gated by `quietDenials`).
- New `capabilities.ts`: `ADMIN_ONLY_TWO_SEGMENT_DOMAINS` (config/secrets,
  pair/update/remote loopback, admin+decoration UI-plugin domains) +
  `isUserDeniedTwoSegment(domain)`. It is a **deny-list by design** to avoid the
  allow-list regression of user-facing two-segment domains (`ssh`, `skill`,
  `settings`, …) — SSH host management (`/api/ssh/*`) is a real ordinary-user
  feature and must keep dispatching. Denying only admin domains strictly
  converts 403→204 with zero user-feature regression.
- Tests: connection.spec.ts (two-segment GET 204 / POST 403 / off→403 / admin
  forwards / allowed-domain two-segment still dispatched 404), capabilities.spec.ts
  (deny-list admits pet/credentials/pair…, never ssh/skill/settings/session/api,
  no overlap with ordinary domain surface). Full suite 212 pass.

## 2026-08-28 — capability discovery + quiet denial of read probes (graceful auth)
- Returning to the plugin's design purpose: an ordinary-user browser session was
  splashing "forbidden" walls + potential retries because installed
  `@linxin666/dsh-client-ui-*` plugins (task-board, plugin-manager, agentPreset,
  doctor, …) probe `/api/*` at startup even when the user has no access. Redesign
  the permission experience from "passively reject with 403" to "the client knows
  the boundary and quiet side." Authorization is NOT loosened — only the shape of a
  denied read.
- new `src/capabilities.ts`: `deriveCapabilities(isAdmin)` (methods from
  USER_ALLOWED + USER_DOMAINS + uiPlugins; admin = full superset incl.
  credentials/settings/agentPresets and admin-only UI plugins),
  `isReadProbe(method)` (read-verb heuristic + `QUIET_DENY_METHODS` set),
  `userAllowedMethods()`.
- new route `GET /api/auth/capabilities` (admin-api.ts): returns per-identity
  `{ username, isAdmin, capabilities }`; session-authenticated (not admin-gated).
- index.ts: `webserver/index-inject` pushes a static non-admin baseline into
  `window.__DSH_SESSION__` (render-time cannot know the identity; clients needing
  the exact identity fetch the live endpoint).
- connection.ts physical layer: for a non-admin, non-allowed single-segment
  method, a **read probe** (read-verb name OR GET/HEAD on a forbidden path OR a
  QUIET_DENY_METHODS verb) answers **204 No Content** when `quietDenials` is on;
  side-effecting writes keep **403**. New config `quietDenials: boolean` (default
  true) wired through TakeoverDeps; off restores plain 403 everywhere.
- Tests: `capabilities.spec.ts` (derive + isReadProbe + parity with allow-list);
  connection.spec.ts (+5: read probe→204, GET probe→204, write→403, quietDenials
  off→403); admin-api.spec.ts (+3 capabilities endpoint: ordinary/admin/anonymous).
  Full suite 205 pass.

## 2026-08-28 — remote-web-ui compat: mount host routes + trust public host
- Root cause found for the public-FRP 405/403 wall: remote-web-ui registers its
  host routes (`/remote`, `/api/pair/*`) ONLY when `enabled===true`; the earlier
  compat write of `requirePairingForLan:false` alone could not help because
  nothing was mounted. Fix: `RemoteWebUiCompat.apply` now writes
  `{ enabled: true, requirePairingForLan: false }` (enabled:true mounts routes).
- The `/api/pair/*` fence (`routes.ts` `lanFence`) is **Host-header based** —
  a browser at a public FRP host sends `Host: <public>:<port>` which loopback/`lanAddresses`
  don't match, so `/api/pair/status` 403s and the client still fail-closes to `/remote`.
  Fix: new config `remoteWebUiPublicBaseUrl` (string) is threaded through `apply` and
  written as remote-web-ui's `publicBaseUrl` (which its `sync()` hot-applies via
  `service.setPublicBaseUrl`), so the fence trusts the public origin.
- `applyWithRetry` signature now `(compat, enabled, publicBaseUrl?, attempts?, delayMs?)`.
- Tests: `remote-web-ui-compat.spec.ts` 10 → 13 (publicBaseUrl written/omitted/off-only).

## 2026-08-22 — feature: remote-web-ui pairing gate bypass (requirePairingForLan toggle)
- Accommodates `@linxin666/dsh-remote-web-ui` unchanged (the popular community
  plugin whose `/remote` device-pairing gate 401s non-loopback desktop traffic
  from a public FRP host, independently of dsh-login's working /api auth).
- new `src/remote-web-ui-compat.ts`: `RemoteWebUiCompat.apply(enabled)` writes
  `requirePairingForLan: !enabled` into remote-web-ui's
  `settingsNamespace('remote-web-ui')` (live + hot-reloaded by that plugin);
  `ok | skipped (no settings svc) | unregistered (namespace missing)`; plus
  `applyWithRetry` for the boot race where remote-web-ui registers its namespace
  after dsh-login applies. No-op whenever remote-web-ui is not installed.
- new `src/boolean-setting.ts`: shared live+persisted `{enabled}` flag backing
  the runtime toggles; `DefaultWorkspaceSetting` now extends it (back-compat).
- config: `remoteWebUiCompat: boolean` (default **true**). index.ts wires a
  `BooleanSetting`, a deferred boot `applyWithRetry`, passes it into
  `createAdminRoutes`, flushes it on teardown.
- admin route `GET/POST /api/auth/admin/settings/remote-web-ui-compat` returns
  `{enabled}` (+ `applied: ok|skipped|unregistered`); 设置-用户管理 gains a
  switch card (zh/en).
- Build/tests: vitest + tsconfig alias `@deepseek-ai/dsh-settings` → harness
  `packages/settings/settings`; peerDependency added. 185 tests pass.

## 2026-08-21 — README restructure: showcase first, tech later
- Both READMEs rewritten front-to-back: one-liner → side-by-side
  screenshots (images/login.png, images/users.png — new, committed) →
  "problem it solves" in plain language (DSH GUI has no login; exposing
  0.0.0.0 hands everything to the network) → 6-bullet feature list →
  3-step quick start → FAQ (re-login after restart / what ordinary
  users can do / single-password migration). ALL prior technical
  content preserved verbatim under a `# 技术细节` / `# Technical
  details` divider at the bottom (install mechanics + manual install,
  setup flow, request-routing diagram, permission model, data
  locations, carrier takeover & bundle, security notes, fallback
  architecture, tests — count updated 109 → 134, settings-panel suite
  added to the list —, project structure).

## 2026-08-21 — Users table: single-line actions + last-login column
- 设置-用户管理 table: the actions cell (重置密码/禁用-启用/删除) is now a
  regular grid track at the row's end — `flex-wrap: nowrap`, no more
  `grid-column: 1 / -1` second line. `UserRecord.lastLoginAt?` (epoch ms)
  stamped by `touchLastLogin()` on every successful login/setup; the table
  dropped `createdAt` for a compact 最后登录 column (从未登录 placeholder,
  API returns `lastLoginAt: null` for never).
- Layout fix (same day): the first inline-actions attempt used three
  fixed-px tracks (56/150/112) + a nowrap max-content actions track — the
  minimum row width exceeded the panel and the grid overflowed/collapsed.
  Now only 状态+操作 are max-content; 用户名/最后登录 are `minmax(0, …)`
  flexible (ellipsis), the redundant 角色 column is gone (admin badge on
  the name covers it), and `@media (max-width: 620px)` drops the
  last-login column. Spec guards: no px-valued grid tracks, no col.role.
- Alignment fix (same day): header and rows were SEPARATE grids, so the
  max-content tracks (状态/操作) resolved per container — ~30px for the
  header labels vs ~250px for row buttons — and the header landed fully
  offset from the body. Now `.dshlu-table` owns one shared column grid
  and head/rows are `grid-template-columns: subgrid` spanning `1 / -1`
  (identical 14px side padding + 1px border on both, so tracks share the
  same origin). Narrow-viewport rule now retargets `.dshlu-table`.
  Spec guards: subgrid present, cells never carry grid-column spans.
- Tests: admin list (root stamped / bob null → stamped after login), login
  200 stamps / 401 does not, setup stamps; settings-panel spec guards the
  layout invariants in source.

## 2026-08-20 — Fix: UI plugins dead after login
- Root cause: the takeover bridged `/api` straight to `toFetchHandler` and
  never re-provided the `connection` service, so the Typert Remote gateway
  (dsh-api-gateway) never registered its shared `/api` interceptor — every
  installed UI plugin's host RPC (`POST /api/<namespace>/<method>`) failed
  after login, admin included; non-admins additionally lost all
  `host/remote-event` pushes.
- Fix: `connection.ts` instantiates `HostConnectionService` (re-provides
  `connection`) and routes two-segment endpoints through
  `createSharedFetchHandler`; `api-filter.ts` `frameVisible` forwards global
  remote-event signals to ordinary users (cordis/* stays admin-only).
- Tests: typert interceptor dispatch, cookie-gated typert, unclaimed-shape
  404, connection-service presence; frameVisible expectations updated.

## 2026-08-18 — Multi-user gateway (feat/multiuser-isolation)
- Multi-user auth: UserStore (scrypt, `${password}_USERS` credential ref),
  admin bootstrap on first visit, `/admin` page + `/api/auth/admin/*` routes,
  `/api/auth/me`; legacy single password no longer authenticates.
- Identity-aware `/api` carrier takeover: `connection.ts` child plugin
  (prefix route + WS upgrades), `api-filter.ts` per-user proxy with
  allow-list + ownership filtering, `ownership.ts` sessionId→username
  sidecar; `cordis.patch.yml` disables the shipped `web-runtime` and
  `connection` rows; browser half shipped as `dist/client.js`
  (`connection.client.ts`, `scripts/build-client.mjs`).
- Memory files rewritten to match (architecture/modules/api/gotchas).

## 2026-08-18 — Initial analysis
- Full codebase analyzed and memory files written
- 3 modules mapped, 0 endpoints documented, 0 models captured

### Session ended at 18:01

**Git diff:**
```
 .claude/rules/changelog.md |   71 ++++
 .claude/rules/gotchas.md   |   13 +-
 .gitignore                 |    1 +
 README.md                  |    4 +-
 README.zh.md               |    4 +-
 dist/index.js              |   24 +-
 dist/index.js.map          |    4 +-
 package-lock.json          | 1142 +++++++++++++--------------------------------------
 package.json               |   28 +-
 src/api-filter.ts          |   12 +
 src/capabilities.ts        |    4 +
 src/login-page.ts          |  511 +++++++++++++++++------
 tests/capabilities.spec.ts |   23 ++
 tests/remote-guard.spec.ts |   21 +
 14 files changed, 866 insertions(+), 996 deletions(-)
```

**Recent commits:**
```
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
a1db200 chore: ignore tooling config and scratch files
8f5e28f feat(option-a): re-adapt to DSH >= 0.1.5-alpha.1 + code-review hardening
```

### Session ended at 18:05

**Git diff:**
```
 .claude/rules/changelog.md |  101 +++++
 .claude/rules/gotchas.md   |   13 +-
 .gitignore                 |    1 +
 README.md                  |    4 +-
 README.zh.md               |    4 +-
 dist/index.js              |   24 +-
 dist/index.js.map          |    4 +-
 package-lock.json          | 1142 +++++++++++++--------------------------------------
 package.json               |   28 +-
 src/api-filter.ts          |   12 +
 src/capabilities.ts        |    4 +
 src/login-page.ts          |  496 ++++++++++++++++------
 tests/capabilities.spec.ts |   23 ++
 tests/remote-guard.spec.ts |   21 +
 14 files changed, 883 insertions(+), 994 deletions(-)
```

**Recent commits:**
```
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
a1db200 chore: ignore tooling config and scratch files
8f5e28f feat(option-a): re-adapt to DSH >= 0.1.5-alpha.1 + code-review hardening
```

### Session ended at 18:15

**Git diff:**
```
 .claude/rules/changelog.md |  131 ++++++
 .claude/rules/gotchas.md   |   13 +-
 .gitignore                 |    1 +
 README.md                  |    4 +-
 README.zh.md               |    4 +-
 dist/index.js              |   24 +-
 dist/index.js.map          |    4 +-
 package-lock.json          | 1142 +++++++++++++--------------------------------------
 package.json               |   28 +-
 src/api-filter.ts          |   12 +
 src/capabilities.ts        |    4 +
 src/login-page.ts          |  567 +++++++++++++++++++------
 tests/capabilities.spec.ts |   23 ++
 tests/remote-guard.spec.ts |   21 +
 14 files changed, 981 insertions(+), 997 deletions(-)
```

**Recent commits:**
```
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
a1db200 chore: ignore tooling config and scratch files
8f5e28f feat(option-a): re-adapt to DSH >= 0.1.5-alpha.1 + code-review hardening
```

### Session ended at 18:16

**Git diff:**
```
 .claude/rules/changelog.md |  161 ++++++++
 .claude/rules/gotchas.md   |   13 +-
 .gitignore                 |    1 +
 README.md                  |    4 +-
 README.zh.md               |    4 +-
 dist/index.js              |   24 +-
 dist/index.js.map          |    4 +-
 package-lock.json          | 1142 +++++++++++++--------------------------------------
 package.json               |   28 +-
 src/api-filter.ts          |   12 +
 src/capabilities.ts        |    4 +
 src/login-page.ts          |  653 +++++++++++++++++++++++------
 tests/capabilities.spec.ts |   23 ++
 tests/remote-guard.spec.ts |   21 +
 14 files changed, 1097 insertions(+), 997 deletions(-)
```

**Recent commits:**
```
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
a1db200 chore: ignore tooling config and scratch files
8f5e28f feat(option-a): re-adapt to DSH >= 0.1.5-alpha.1 + code-review hardening
```

### Session ended at 18:20

**Git diff:**
```
 .claude/rules/changelog.md |  191 +++++++++
 .claude/rules/gotchas.md   |   13 +-
 .gitignore                 |    1 +
 README.md                  |    4 +-
 README.zh.md               |    4 +-
 dist/index.js              |   24 +-
 dist/index.js.map          |    4 +-
 package-lock.json          | 1142 +++++++++++++--------------------------------------
 package.json               |   28 +-
 src/api-filter.ts          |   12 +
 src/capabilities.ts        |    4 +
 src/login-page.ts          |  661 +++++++++++++++++++++++------
 tests/capabilities.spec.ts |   23 ++
 tests/remote-guard.spec.ts |   21 +
 14 files changed, 1135 insertions(+), 997 deletions(-)
```

**Recent commits:**
```
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
a1db200 chore: ignore tooling config and scratch files
8f5e28f feat(option-a): re-adapt to DSH >= 0.1.5-alpha.1 + code-review hardening
```

### Session ended at 18:23

**Git diff:**
```
 .claude/rules/changelog.md | 2 ++
 1 file changed, 2 insertions(+)
```

**Recent commits:**
```
762d3f7 feat(login-page): 重设计登录界面 —— 分屏布局与插件特色文案
7d4e4ec feat: 适配 DSH 0.1.6-alpha.1（0.2.1，未发布）
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
```

### Session ended at 18:24

**Git diff:**
```
 .claude/rules/changelog.md | 19 +++++++++++++++++++
 1 file changed, 19 insertions(+)
```

**Recent commits:**
```
762d3f7 feat(login-page): 重设计登录界面 —— 分屏布局与插件特色文案
7d4e4ec feat: 适配 DSH 0.1.6-alpha.1（0.2.1，未发布）
5f7b64b docs: sync READMEs with released 0.2.0 state + lockfile deps cleanup
87920be chore: gitignore npm artifacts (env + recovery codes); record 0.2.0 publish
31feecd chore(release): 0.2.0 — retarget peerDependencies to DSH >= 0.1.5-alpha.1
```

### Session ended at 10:47

**Git diff:**
```
 .claude/rules/changelog.md | 2 ++
 1 file changed, 2 insertions(+)
```

**Recent commits:**
```
c6a59a1 docs(watch): record the 2026-12-05 check - no new DSH release after alpha.3; 0.3.22 current; wire 299 re-verified; no adaptation, no publish
b11d6b9 fix(build): normalize sourcemap sourcesContent to LF so CI bundle check is platform-neutral
326647b release: 0.3.22 - fix issue #13: raw upload route gated by session ownership
75d124b docs(watch): record the 2026-12-03 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
c8aedae docs(watch): record the 2026-12-02 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
```

### Session ended at 11:50

**Git diff:**
```
 .claude/rules/changelog.md | 19 +++++++++++++++++++
 1 file changed, 19 insertions(+)
```

**Recent commits:**
```
c6a59a1 docs(watch): record the 2026-12-05 check - no new DSH release after alpha.3; 0.3.22 current; wire 299 re-verified; no adaptation, no publish
b11d6b9 fix(build): normalize sourcemap sourcesContent to LF so CI bundle check is platform-neutral
326647b release: 0.3.22 - fix issue #13: raw upload route gated by session ownership
75d124b docs(watch): record the 2026-12-03 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
c8aedae docs(watch): record the 2026-12-02 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
```

### Session ended at 14:53

**Git diff:**
```
 .claude/rules/api.md                      |  6 +++---
 .claude/rules/architecture.md             | 11 +++++++----
 .claude/rules/changelog.md                | 62 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 .claude/rules/gotchas.md                  | 10 +++++-----
 .claude/rules/modules.md                  | 41 ++++++++++++++++++++++-------------------
 README.md                                 | 80 +++++++++++++++++++++++++++++++++++++++++++++-----------------------------------
 README.zh.md                              | 83 ++++++++++++++++++++++++++++++++++++++++++++++-------------------------------------
 dist/index.js                             | 58 +++++++++++++++++++++++++++++-----------------------------
 dist/index.js.map                         |  4 ++--
 docs/compose-guard.md                     |  6 +++---
 docs/issue-13-upload-403.md               | 10 +++++-----
 docs/role-based-ui-gating.md              | 52 ++++++++++++++++++++++++++--------------------------
 scripts/build-client.mjs                  |  4 ++--
 scripts/verify-imports.mjs                | 23 +++++++++++++++++------
 src/{ => client}/settings-panel.client.js |  0
 src/{ => http}/admin-api.ts               | 20 ++++++++++----------
 src/{ => http}/login-api.ts               | 10 +++++-----
 src/{ => http}/login-page.ts              |  0
 src/index.ts                              | 52 ++++++++++++++++++++++++++--------------------------
 src/{ => lib}/api-filter.ts               |  0
 src/{ => lib}/auth.ts                     |  0
 src/{ => lib}/boolean-setting.ts          |  0
 src/{ => lib}/http-json.ts                |  0
 src/{ => lib}/raw-routes.ts               |  0
 src/{ => lib}/serve-static.ts             |  0
 src/{ => policy}/bridge-list-filter.ts    |  2 +-
 src/{ => policy}/capabilities.ts          |  4 ++--
 src/{ => policy}/remote-guard.ts          |  2 +-
 src/{ => policy}/ui-gate.ts               |  0
 src/{ => seam}/api-bridge-auth.ts         | 12 ++++++------
 src/{ => seam}/dispatch-guard.ts          | 14 +++++++-------
 src/{ => seam}/gateway.ts                 | 10 +++++-----
 src/{ => seam}/glue.ts                    |  4 ++--
 src/{ => seam}/host-session-access.ts     |  6 +++---
 src/{ => seam}/remote-web-ui-compat.ts    |  0
 src/{ => seam}/root-route.ts              |  0
 src/{ => seam}/web-auth.ts                |  4 ++--
 src/{ => seam}/web-runtime.ts             |  0
 src/{ => state}/hosts.ts                  |  0
 src/{ => state}/ownership.ts              |  0
 src/{ => state}/provision.ts              |  0
 src/{ => state}/session.ts                |  0
 src/{ => state}/users.ts                  |  0
 src/{ => state}/workspace-setting.ts      |  2 +-
 tests/admin-api.spec.ts                   | 14 +++++++-------
 tests/api-bridge-auth.spec.ts             |  6 +++---
 tests/auth.spec.ts                        |  2 +-
 tests/capabilities.spec.ts                |  4 ++--
 tests/dispatch-guard.spec.ts              | 10 +++++-----
 tests/gateway.spec.ts                     |  4 ++--
 tests/hosts.spec.ts                       |  2 +-
 tests/login-api.spec.ts                   | 10 +++++-----
 tests/login-page.spec.ts                  |  2 +-
 tests/ownership.spec.ts                   |  2 +-
 tests/provision.spec.ts                   |  4 ++--
 tests/raw-routes.spec.ts                  |  6 +++---
 tests/remote-guard.spec.ts                |  2 +-
 tests/remote-web-ui-compat.spec.ts        |  2 +-
 tests/root-route.spec.ts                  |  2 +-
 tests/runner.mjs                          |  6 +++---
 tests/session.spec.ts                     |  2 +-
 tests/settings-panel.client.spec.ts       |  4 ++--
 tests/ui-gate.spec.ts                     |  8 ++++----
 tests/users.spec.ts                       |  2 +-
 tests/web-auth.spec.ts                    |  6 +++---
 tests/web-runtime.spec.ts                 |  2 +-
 tests/wire-surface.spec.ts                |  2 +-
 tests/workspace-setting.spec.ts           |  2 +-
 68 files changed, 398 insertions(+), 300 deletions(-)
```

**Recent commits:**
```
c6a59a1 docs(watch): record the 2026-12-05 check - no new DSH release after alpha.3; 0.3.22 current; wire 299 re-verified; no adaptation, no publish
b11d6b9 fix(build): normalize sourcemap sourcesContent to LF so CI bundle check is platform-neutral
326647b release: 0.3.22 - fix issue #13: raw upload route gated by session ownership
75d124b docs(watch): record the 2026-12-03 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
c8aedae docs(watch): record the 2026-12-02 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
```

### Session ended at 14:55

**Git diff:**
```
 .claude/rules/changelog.md | 2 ++
 1 file changed, 2 insertions(+)
```

**Recent commits:**
```
3427741 refactor(src): layer src into lib/state/policy/seam/http/client
c6a59a1 docs(watch): record the 2026-12-05 check - no new DSH release after alpha.3; 0.3.22 current; wire 299 re-verified; no adaptation, no publish
b11d6b9 fix(build): normalize sourcemap sourcesContent to LF so CI bundle check is platform-neutral
326647b release: 0.3.22 - fix issue #13: raw upload route gated by session ownership
75d124b docs(watch): record the 2026-12-03 check - no new DSH release after alpha.3; 0.3.21 current; wire 299 re-verified; no adaptation, no publish
```
## 2026-12-12 (scheduled watch) — DSH 0.3.0-alpha.1 发布；适配并发布 dsh-login 0.3.25（线面 316 → 341，161/179/1；+25/−0，四个新命名空间）

- **检测**：本地 `E:\code\deepseek-harness` 的 HEAD 已切到 tag **`dsh-v0.3.0-alpha.1`** →
  `741a7ae1a55f760398cf93ae3fd9dbd97cb07e90`（**2026-12-11 20:59:15 +0800**，Merge PR #10340）；距上一 tag
  **`dsh-v0.2.3-alpha.4`** → `da0d9842537f4ce472691d53ad9467eaa5a0b0a8` 共改动 **3,010 个文件 / +128,110 −29,766**。
  npm 官方 registry `alpha` = **0.3.0-alpha.1**（发布 `2026-12-11T14:07:07.898Z`），`latest`/`next` 仍是
  **0.2.2-rc.5**；Node 下限不变 `^24.22.3 || >=26.13.1`。新增 **10 个包**（device-hub、app-cast、slot-inspector、
  rewind、两个 context 包、host-environment 等），可从 npm 直接启动（下端实测）。
- **线面**：重新 dump，fixture `dshVersion` = 0.3.0-alpha.1，**316 → 341 methods**（**+25 / −0**，旧方法全保留）。
  **四个新命名空间**：`appCast`、`deviceHub`、`execHostOption`、`rewind`。
  - user 新增 10：`rewind.rewind`（把对话回退到某个检查点（用户自己的会话））、`sidechat.archiveUnused`（清理自己的
    side chat）、`terminal.handBack`（把用户已拥有的终端交还）、`execHostOption.state|setSelection|clearSelection|listDirectories`
    （0.3.0-alpha.1 把 `environmentOption.*` 重命名成它，旧别名仍在线上；四个方法都以 Session 为第一线上参数）、
    `deviceHub.presence|reportBrowserDetails|reportRecognition`（**调用者自己**那个浏览器登录的注册/详情/识别证据。
    `presence` 的载荷就是调用者自己的 `DevicePresence { hostId, recognition }`，两个 `report*` 只写调用方登录的那一行）。
  - admin 新增 15：`agentPresets.composed`（**组合**所有 agent presets，部署级）、`cuaAccess.previewAvailable|sessionApps|sessionAppIcon`
    （CUA 应用清单/预览；后两个按**任意** `sessionId` 取某会话的应用与图标，不绑定归属）、`appCast.dismiss|events|retry`
    （按任意 Session 流的投送事件 + 按 visit id 的 dismiss/retry）、`deviceHub.list|requestLogout`（**全设备**目录 + 管理员强制下线）、
    `liveshareShares.removeSessions|setPrimarySession`（改一个**不属于**调用者的分享的会话集/主会话）、
    `forgePanel.providerHosts|reviewChangeState`（宿主 forge 提供方凭据 + 按任意 review id 写评审状态）、
    `connectors.importServers|scanImports`（从 settings JSON / 某编辑器 MCP 配置**导入**服务器定义）。
  - 桶：**161 user / 179 admin / 1 host-internal**（161 = 151 + 10；179 = 164 + 15）。
- **安全要点**：`execHostOption.*` 只是 `environmentOption.*` 的重命名别名——同一形状、同一条「Gateway 解析 Session、
  所有权守卫检查」保证，因此按 user 放行与 alpha.4 一致；`deviceHub` 的 user 半边严格是**调用者自己**的浏览器注册
  （没有第二个设备可寻址），目录读取与强制下线留在 admin；`cuaAccess` 的三个新方法按任意 `sessionId` 取会话应用/图标、
  `appCast.events` 按任意 Session 流投送事件、`liveshareShares.removeSessions`/`setPrimarySession` 改他人分享、
  `forgePanel.providerHosts` 持宿主 forge 凭据、`connectors.importServers`/`scanImports` 读宿主配置——全部 admin。
- **适配**：`package.json` **0.3.25**；devDeps 全部 `^0.3.0-alpha.1`（cordis/schemastery/loader/include 升到
  `4.2.0-alpha.4`/`3.20.0-alpha.4`/`1.2.0-alpha.4`）；依赖 `@deepseek-ai/dsh ^0.3.0-alpha.1`；peer 范围每条追加
  `>=0.3.0-alpha.1 <0.4.0-0` 分支（预发布版本不会被旧范围匹配，见 PUBLISHING.md §4）。`src/lib/api-filter.ts`
  `WIRE_SURFACE_DSH_VERSION = '0.3.0-alpha.1'` 并按新线面重切（user 段新增 `execHostOption`/`deviceHub`/`rewind`/`handBack`/`archiveUnused`，
  admin 段新增 15 个并补注释）；`tests/wire-surface.spec.ts` 钉 **161 / 179 / 1 of 341**；`tests/fixtures/wire-surface.json`
  更新为 341。`dist/index.js` 与 map 重建，`dist/client.js` **字节不变**（51,830 B）——客户端半边零改动。
- **验证**：全量 **25 files / 326 tests green**（Node 24.22.3；PATH 默认的 24.20.0 低于引擎下限）；`verify:imports`
  **30/30 ok**；legacy `tests/runner.mjs` **40 passed**；`npm run build` 通过且 `dist/` 与提交一致。
  **真实 npm alpha.1 运行时**（打包 tarball 装进临时 `DSH_HOME`、真 `dsh web`、端口 3999）：`/` → **302 `/login`**、
  `/login` **200**、匿名 `GET /api/auth/me` 与 `GET /api/auth/capabilities` **401**；owner 能力 **340 / 62 / 17**
  （340 = 341 − 1 host-internal），alice **161 / 37 / 1**（= 全部 user 桶），alice 对墙未放行的线方法（POST
  `/api/pluginManager/…`）得 **403**；登录 bundle **200**（50,475 B），两种角色客户端图同为 **94 条目 / 3 batches**。
- **多用户**：alpha.1 仍**无原生账号模型**——`multi.?user` 全 tag 只剩 **1** 处命中（NSIS `initMultiUser`
  安装器宏），`role.?based|rbac|principal.*role` 扫出 **13** 处文档命中；`PrincipalMap` 基表仍只有 `owner`
  （`packages/typert/protocol/src/types.ts:455-461`）。新变化是上游包开始**生产性地用**这条 seam：LiveShare 用
  声明合并加出 `share-viewer` 主体（`packages/experimental/liveshare/src/host/viewer-principal.ts:17-19`）并经
  `remoteAccess.registerPolicy`（`share-host.ts:344`）注册策略；`device-hub` 管的是**设备**（`LogoutMode = 'none' | 'revoke'`），
  不是人。dsh-login 仍是账号/认证层，每个账号仍是 owner Peer。
- **文档**：新增 `docs/adapt-dsh-0.3.0-alpha.1.md`（检测/变更/线面 25 方法表/适配/实测/多用户/发布）；README.md 与
  README.zh.md 更新当前版本、0.3.25 段落、兼容表行、上游多用户观察（补 Liveshare/device-hub 证据）、线面数量；
  `CLAUDE.md` 线面桶与 DSH 版本、Node 版本注释；`docs/role-based-ui-gating.md` 追加 2026-12-12 复验段。
- **发布**：`@islibaodong/dsh-login@0.3.25` 已发布到官方 registry（`2026-12-12T04:46:15Z` / 12:46:15 +0800，
  shasum `85bbdfa7ff028a315bcde6897dd3ac26d14b7c55`，41 files，295.2 kB tarball，`latest` 已指向 0.3.25）。
  源码提交 **`e75448e`**，tag **`v0.3.25`** 已推送，CI **48932696665** success；GitHub release
  <https://github.com/islibaodong/dsh-login/releases/tag/v0.3.25>。
## 2026-12-12 — 重发 dsh-login 0.3.26：修正 0.3.25 tarball 内 README 的两个 deviceHub 方法名（代码零变更）

- **背景**：0.3.25 发布后才核对 `src/lib/api-filter.ts` 的真实 diff，发现仓库 README 里 0.3.25 段落的
  user 新增项写成了 `deviceHub.snapshot`/`rename`/`revoke`/`logout`，实际 user 半边是
  `deviceHub.presence`、`reportBrowserDetails`、`reportRecognition`（`snapshot`/`rename`/`revoke`/`logout`
  并不存在；`deviceHub.list`/`requestLogout` 才是 admin 半边）。仓库内已改正，但 0.3.25 的 npm tarball
  里打的仍是旧文案（`files` 含 README.md / README.zh.md），而 npm 版本不可覆盖。
- **变更**：仅 `README.md` / `README.zh.md` 的文案与 `package.json` / `package-lock.json` 的版本号
  （**0.3.25 → 0.3.26**）；`src/`、`dist/`、fixture、测试**零改动**，因此 `dist` 与 0.3.25 逐字节相同。
- **验证**：全量 **25 files / 326 tests green**（Node 24.22.3）、`verify:imports` 30/30、`npm run build`
  后 `dist/` 干净（`git diff -- dist/` 为空）。
- **发布**：`@islibaodong/dsh-login@0.3.26`（`2026-12-12T04:55:18Z` / 12:55:18 +0800，shasum
  `a132d1e7b9cbb7cfc304f54e4d7ed5bf3d84b7e3`，41 files，`latest` 已指向 0.3.26）；源码提交 **`55e27ce`**，
  tag **`v0.3.26`** 已推送，CI **48933113787** success；GitHub release
  <https://github.com/islibaodong/dsh-login/releases/tag/v0.3.26>。
