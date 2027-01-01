# dsh-login 0.3.37 — DSH 0.4.1-alpha.1 compatibility

Checked on **2026-12-30**, rechecked **2026-12-31** and **2027-01-01** (Asia/Shanghai). Release: `dsh-login@0.3.37`.

## 1. What changed upstream

- GitHub tag: `dsh-v0.4.1-alpha.1`, commit `c66d0951286d8351e85186dc50d660ae2703ba4c` (2026-12-29).
- npm at the time of checking: `alpha=0.4.1-alpha.1`, `latest=next=0.4.0-rc.2`, `stage=0.0.0-stage.1`.
- `0.4.1-alpha.1` remains a prerelease on the npm `alpha` tag. The previous stable/next release is `0.4.0-rc.2`.
- The built checkout was `E:\code\deepseek-harness-wt-041a1` at the tag above. The wire fixture was dumped from that built checkout, not from the npm tarball (the tarball lacks the generated Remote declaration).

The alpha's wire surface is still **346** methods: **159 USER_ALLOWED / 186 ADMIN_ONLY / 1 HOST_INTERNAL**. The only delta from the rc.1 snapshot is:

| rc.1 spelling | 0.4.1-alpha.1 spelling | bucket |
|---|---|---|
| `account.getNotifications` | `accountNotifications.getNotifications` | admin-only |
| `account.getNotificationContent` | `accountNotifications.getNotificationContent` | admin-only |
| `account.reportNotificationEvent` | `accountNotifications.reportNotificationEvent` | admin-only |

No runtime seam, bootstrap graph shape, service key, or ownership contract used by dsh-login changed in this release.

## 2. Adaptation

- `package.json`: version `0.3.37`; DSH `devDependencies` retargeted to `^0.4.1-alpha.1`, Cordis to `~4.3.1-alpha.1`, the Cordis include/loader plugins to `~1.3.1-alpha.1`, and `schemastery` to `~3.21.1-alpha.1`. `engines.dsh` stays `>=0.4.0-rc.1 <0.5.0-0`, the Node range is unchanged, and `dependencies` / `peerDependencies` remain empty.
- `src/lib/api-filter.ts`: the current admin-only set uses the three `accountNotifications.*` methods; the rc.x spellings are not part of the exact snapshot. Because the host gate deliberately continues to admit `0.4.0-rc.1` and `0.4.0-rc.2`, a narrow `LEGACY_WIRE_ALIASES` map canonicalizes those old notifications to their `accountNotifications.*` names. Classification and admission use the canonical name, so the aliases stay known, admin-only, and never become user-allowed. The snapshot remains exactly the 346 methods from alpha.1.
- `src/lib/api-filter.ts` version pin and `tests/fixtures/wire-surface.json`: alpha.1 / 346.
- `scripts/assert-release-lib.mjs`: `KNOWN_SUPPORTED_BASELINE` moves to `0.4.1-alpha.1`; older baselines still pass where intended. The release `engines` floor is intentionally still `0.4.0-rc.1`.
- `tests/wire-surface.spec.ts`: bootstraps/capability tests read the new snapshot; a regression pins the alpha.1 admin trio, verifies legacy rc.x aliases are known, canonicalize to the new names, and are never user-allowed. The live-registry cross-check was exercised against the built alpha.1 checkout.
- Rebuilt and committed `dist/index.js` and `dist/index.js.map`; `dist/client.js` is unchanged.
- No page gate, bridge wall, dispatch guard, UI gate, auth provider, or config schema source changed. The alpha does not require a new seam.

## 3. Multi-user / role-based whole-UI assessment

**Result: DSH 0.4.1-alpha.1 still has no native local multi-user accounts or human-role model.** Its account notification change belongs to the single process-wide DeepSeek Platform account, not local GUI operators.

Evidence from the tagged source:

- `packages/typert/protocol/src/types.ts:455-458`: the default `PrincipalMap` has only `owner`. Other packages can augment the interface (LiveShare does), but that is not a native local-user store or role system.
- The only shipped additional principal used as a non-owner end-user is LiveShare's experimental `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-25`); it is scoped to a share and an actor, not a local administrator/user role.
- `packages/api/remote-access/src/index.ts:153`: `registerPolicy` rejects `'owner'`. `:202` / `:255`: owner is short-circuited through the baseline, so this RBAC layer governs non-owner peers only. DSH dsh-login users are tagged as owner principals, which is why dsh-login adds ownership narrowing at its seams.
- `packages/client/connection/src/rpc-host.ts:157`: exact `/api` Fetch routes return 403 for non-owner peers. Moving local users to a non-owner principal would therefore break native client routes; keeping them owners is intentional.
- `RemoteAccessRole` is a resource-action policy vocabulary (`global` / `session` / `workspace`), not a human role.
- Case-insensitive source searches for multi-user / role-based / RBAC wording yield only the NSIS `initMultiUser` installer macro and the description of the non-owner remote-access engine. The three new `accountNotifications.*` methods are process-wide admin-only methods, not local-user management.
- No local-account, role, or role-assignment HTTP/Remote endpoint was added.

**Feasibility:** arbitrary named roles and role-specific whole-UI gating can still be implemented entirely in dsh-login without upstream changes. A minimal design would add role definitions/assignments to the existing user store, one shared `rolePolicy` for page/UI boot filtering, bridge method/raw-route decisions, dispatch/stream ownership checks and capabilities, plus an admin role editor and invalidation when roles change. Estimated effort is about **2–3 dev-days** for arbitrary named roles including the editor and tests. Risk is concentrated in keeping every seam on one policy (a UI-only change is not security). The current implementation deliberately remains **binary admin / ordinary user**, with the shared policy concept documented in [`role-based-ui-gating.md`](role-based-ui-gating.md).

## 4. Verification

Run with Node 24.22.3 (`D:\NVM\nvm\v24.22.3` on PATH), in `E:\code\dsh-login`:

- clean `npm install` resolved the alpha tree without `--force` / legacy peer flags;
- `npm test` with `DSH_HARNESS_CHECKOUT=E:\code\deepseek-harness-wt-041a1`: **29 files / 400 tests passed** (including the updated snapshot/capability tests and live-registry cross-check);
- `node --import tsx/esm tests/runner.mjs`: **40 passed, 0 failed**;
- `npm run verify:imports`: ok;
- `npm run build`: host/client build ok; rebuilt tracked `dist/`;
- `npm run assert:release`: ok for 0.3.37;
- `git diff --exit-code -- dist/` after a final rebuild: clean (CI gate).

The upgrade instructions and multi-user watch in both READMEs are updated. The source release is pushed as commit `f6a083958666805983d8b264eaa58b4a8586abc3`, tag `v0.3.37`, and CI run [`52677298550`](https://github.com/islibaodong/dsh-login/actions/runs/52677298550) passed both Node 24 jobs. The intended install command after publication is `dsh plugin --profile web add @islibaodong/dsh-login@0.3.37`; on a host outside the `engines.dsh` floor, DSH will skip it as designed.

**Publication status (2026-12-30, superseded — kept as history): blocked.** Before and after the push, the public npm package still had `latest=0.3.35`, with neither `0.3.36` nor `0.3.37` published. The publish attempt prepared the tarball successfully, but the official registry rejected the configured `NPM_ACCESS_TOKENS`: `npm whoami` returned HTTP 401 and `npm publish` returned HTTP 404 on its PUT for `@islibaodong/dsh-login@0.3.37`. Hence `0.3.37` is present in Git (tag and green CI) but is **not installable from npm yet**. Refresh the npm credential and retry after the credential is accepted. Once published, `0.3.37` also delivers the `0.3.36` ownership/`$events` repairs and becomes the single npm upgrade target.

## 5. 2026-12-31 scheduled recheck

- **Upstream:** Rechecked upstream Git refs/releases and official npm packages at the scheduled run. No DSH release newer than `0.4.1-alpha.1` was found; the local `E:\code\deepseek-harness` checkout resolves to `e018ed8b99eca2bef24dcd5299146e4e9ab002c4`. Wire surface, compatible seams, engines, and `dsh-login@0.3.37` are unchanged. No source or `dist/` change was needed.
- **Repeated validation (Node 24.22.3):** `npm test` passed **29 files / 400 tests**; legacy smoke passed **40/40**; `verify:imports`, `build`, and `assert:release` passed. Tracked `dist/` stayed unchanged.
- **RBAC:** The section 3 verdict is unchanged. DSH still has no native local multi-user account store or human-role model. dsh-login remains binary admin/ordinary user with its shared policy seams; named roles and a role editor are feasible (estimated 2–3 dev-days) but were not added for this check.
- **npm release:** The configured credential now works for the account (`npm whoami` → `islibaodong`) but is stage-only. Direct `npm publish` returned `E403 E_STAGE_REQUIRED`. The same watch had already staged `0.3.37` as public/`latest`: stage `20abde1d-3321-4f63-972c-8e28fa8b0593`, created `2026-12-31T04:00:26.267Z`, SHA-1 `f3b8f0daeb442ace7049f8bc918777b1b5c4278f`. Downloading and comparing the tarball matched all **42 files** byte-for-byte with the source tree. Approval with this token returned `E404`; the external registry still shows `latest=0.3.35` and the stage remains queued. Approval requires a maintainer with account 2FA at npm's Staged Packages page or an interactive `npm stage approve`; do not restage (`E409`). The stage is **not published** yet. Its immutable tarball predates this documentation correction and still carries the older blocked note; this repository's documentation is authoritative.

## 6. 2027-01-01 scheduled recheck

- **Upstream:** GitHub releases/tags and `git ls-remote` still show `dsh-v0.4.1-alpha.1` at `c66d0951286d8351e85186dc50d660ae2703ba4c`; remote `master` is the same commit (0 commits after the tag). Official npm still reports `latest=next=0.4.0-rc.2`, `alpha=0.4.1-alpha.1`, `stage=0.0.0-stage.1`, with no newer version. The local `E:\code\deepseek-harness` checkout is detached at `dsh-v0.4.0-alpha.1` (`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`) — the 2026-12-31 entry's `7463577…` hash was not an object in the repo and is corrected here. Validation used the built `E:\code\deepseek-harness-wt-041a1` worktree at `dsh-v0.4.1-alpha.1` (`c66d0951`). No source, version, dependency or `dist/` change.
- **Repeated validation (Node 24.22.3):** `npm test` passed **29 files / 400 tests**; legacy smoke passed **40/40**; `verify:imports`, `build`, and `assert:release` passed. `git diff --exit-code -- dist/` clean.
- **RBAC:** The section 3 verdict is unchanged. DSH still has no native local multi-user account store or human-role model (`PrincipalMap` declares only `owner`; LiveShare `share-viewer` is experimental; `RemoteAccessRole` is a resource-action vocabulary). dsh-login remains binary admin/ordinary; arbitrary named roles and a role editor remain feasible (estimated 2–3 dev-days plus ~0.5–1 day per slot family) but were not added for this check.
- **npm release:** Official `latest` is still `0.3.35`. Stage `20abde1d-3321-4f63-972c-8e28fa8b0593` for `0.3.37` remains `staged`. A fresh approval attempt with the supplied stage-only token again returned `E404`; the stage status and registry tags did not change. A maintainer with account 2FA must approve it in npm's Staged Packages UI (or interactively with `npm stage approve`); do not restage (`E409`). The stage is **not published** yet.
