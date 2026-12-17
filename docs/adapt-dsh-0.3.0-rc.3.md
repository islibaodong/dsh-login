# Adapting dsh-login to DSH 0.3.0-rc.3

0.3.0-rc.3 is a **small stabilization candidate on the 0.3.0 line**, not a new architectural move.
The `connection`/`webserver`/`typert` contracts dsh-login's five seams write against did not change
shape: the eleven seam packages differ from rc.2 only in `package.json` version fields (17 files,
+17 / −17). The release carries a vendor bump (cordis `4.2.1`, schemastery `3.20.1`, include/loader
`1.2.1`) and computer-use / approval-timeout work; the wire surface grows by **two** methods, both on
`userQuestions` (the question-deadline feature): `userQuestions.holdTimeout` and
`userQuestions.watchTimeout`. The adaptation is therefore a re-pin, a re-classification, and a live
re-verification — no `src/seam/` change. Released as `@islibaodong/dsh-login@0.3.29`.

## 1. Version detection

| | Value |
|---|---|
| Tag | **`dsh-v0.3.0-rc.3`** = `181d6850adc0aee018af2e4d66def7f42f23e3be`, 2026-12-16 14:24:43 +0800 (merge commit of PR #10635) |
| npm | `@deepseek-ai/dsh` **`latest` = `next` = 0.3.0-rc.3**, published **2026-12-16T08:47:19.301Z** (= 16:47 +0800); the `alpha` tag stays on `0.3.0-alpha.1` |
| Meaning | an upgrade inside the same 0.3.0 minor line (rc.2 → rc.3), not a new line |
| Distance from rc.2 | **98 commits (84 non-merge), 713 files, +6,445 / −1,665** (`packages` + `apps` only: 628 files, +5,259 / −1,139) |
| Bootable | yes — a full `dsh web` was booted from the packed tarball against a fresh `DSH_HOME` (§5) |
| Node floor | `^24.22.3 \|\| >=26.13.1` (unchanged); tests run under `D:\NVM\nvm\v24.22.3\node.exe` because the default `node` on PATH is **24.20.0**, below that floor |

## 2. What changed

**Character:** stabilization plus a computer-use / approval-timeout feature wave. Merged PRs in the
range include the vendor cut (`#10629`), the release cut (`#10630`), `#10592 feat/cua-approval-timeout`
— which added the two `userQuestions` wire methods plus `question-deadline.ts` — CUA default-enable
work (`#10585`, `#10396`) and a run of CUA / app-cast fixes, and `#10622 chat-web-tools-only-030`.
No new or deleted packages; no runtime admission contract moved.

**Seam stability (checked with `git diff` against the rc.2 tag, not assumed):** `packages/api/**`,
`packages/typert/**`, `packages/host/webserver`, `packages/host/frontend-static`,
`packages/client/ui-settings`, `packages/client/locale`, `packages/host/credentials`,
`packages/host/settings`, `packages/host/session`, `packages/host/scope`, `packages/connection`
= **17 changed files, +17 / −17, every one a `package.json` version field**. No `@Remote` declaration
changed in a seam package, and no runtime admission seam changed. `PrincipalMap`
(`packages/typert/protocol/src/types.ts:455-461`) is still `owner: { readonly kind: 'owner' }` only,
so all five enforcement seams keep working unmodified: `gateway.ts`, `root-route.ts`,
`api-bridge-auth.ts`, `dispatch-guard.ts`, `web-auth.ts`.

**Vendor:** cordis `4.2.0 → 4.2.1`, schemastery `3.20.0 → 3.20.1`, `cordis-plugin-include` and
`cordis-plugin-loader` `1.2.0 → 1.2.1`; all sit inside dsh-login's existing peer ranges, so no peer
range moved.

## 3. Wire surface: 337 → 339 methods (+2 / −0)

`node scripts/dump-wire-surface.mjs` was run against the tag (Typert artifacts regenerated from the
source checkout with `scripts/generate-typert.ts`); the fixture diff is:

- **added** `userQuestions.holdTimeout` — `holdTimeout(agent: Agent, id: QuestionTimeoutId): boolean`;
- **added** `userQuestions.watchTimeout` — `@Remote({ mode: 'stream' }) async *watchTimeout(agent:
  Agent, id: QuestionTimeoutId, signal: AbortSignal): AsyncIterable<QuestionTimeoutEvent>`.

Both are agent-scoped exactly like the existing `userQuestions.answer` / `userQuestions.attachWait`
(each begins `this.assertLiveRoot(agent)`, and the timeout id is minted per agent question), so both
join `USER_ALLOWED`. Nothing was removed.

| Bucket | rc.2 | rc.3 |
|---|---|---|
| `USER_ALLOWED` | 156 | **158** |
| `ADMIN_ONLY_METHODS` | 180 | **180** |
| `HOST_INTERNAL_METHODS` | 1 | **1** |
| total | 337 | **339** |

`WIRE_SURFACE_DSH_VERSION` moves to `'0.3.0-rc.3'`; the fixture's `dshVersion`/`count` follow, and
`tests/wire-surface.spec.ts` pins 158 / 180 / 1 / 339.

## 4. Multi-user / RBAC: still absent in rc.3

A case-insensitive sweep over `packages apps`:

- `multi.?user|multiuser` → **one** hit: `apps/desktop/scripts/windows-directory-installer.mjs:109`
  (`initMultiUser`, an NSIS per-user-install flag for the desktop app);
- `role.?based|\brbac\b` → **one** hit: `packages/api/remote-access/README.md:2` — "role-based
  policy decisions" describing the **non-owner** Peer policy of remote sharing.

There is no account store, no role field, no login surface and no identity UI in DSH rc.3. The only
principal kinds the protocol models are `owner` (`PrincipalMap`,
`packages/typert/protocol/src/types.ts:455-461`) and LiveShare's `share-viewer`. **dsh-login remains
the only multi-user / per-role gate**: users in the DSH credentials system, per-user
session/workspace ownership, the 158-method user wire, the binary admin/ordinary whole-UI role gate
(`uiRoleGate` filtering `window.__DSH_BOOT__`).

**Whole-UI role gating evaluation:** rc.3 does not move the index-transform seam, so the existing
evaluation in [`docs/role-based-ui-gating.md`](role-based-ui-gating.md) stands — the shipped gate is
binary admin vs ordinary; arbitrary named roles are still feasible entirely in-plugin (role field in
`users.ts`, per-role UI policy resolver, per-role wire policy, role echoed by capabilities, one shared
policy module) at roughly 1–2 days, with the `/api` allow-list remaining the real security boundary
and the page gate presentation-only. Upstream's non-owner RBAC is not reusable for dsh-login users
because every dsh-login user arrives as an owner Peer.

## 5. Live verification (fresh DSH_HOME, packed tarball)

`DSH_HOME=E:\code\dsh-login\.tmp-live-rc3\home`, packed `islibaodong-dsh-login-0.3.29.tgz` installed
in a fresh `web` profile, `dsh web --host 127.0.0.1 --port 3999 --no-open` on the rc.3 CLI, Node
24.22.3:

| Probe | Result |
|---|---|
| anonymous `GET /` | **302 → `/login`** (the gateway wall, not core auth) |
| `GET /login` | **200** |
| anonymous `GET /api/auth/me` | **401** |
| `GET /?token=bogus` | **401** |
| anonymous `POST /api/pluginManager.listPlugins` | **401** |
| first-visit setup → `{"ok":true}` + `Set-Cookie` | **200** |
| admin `GET /api/auth/me` | `{"username":"root","isAdmin":true,"usersSidebarVisible":true}` |
| admin capabilities | **338 methods** (339 surface minus the one `HOST_INTERNAL`), includes `userQuestions.holdTimeout` / `userQuestions.watchTimeout` |
| create ordinary user `alice` | **201** |
| `alice` login / capabilities | **200** / **158 methods** (strict subset of the admin set, includes both new `userQuestions` methods) |
| `alice` wire-denied call `POST /api/pluginManager.listPlugins` | **403** (wall denies before the upstream) |
| admin same call | **404** — passes the wall, upstream does not route that path in this profile |
| `alice` `GET /api/auth/admin/users` | **403** |
| admin `GET /` | **200** (55,982 B), page contains `__DSH_BOOT__` |

The 338 / 158 pair is a **live confirmation of the fixture counts** (339 total, 158 user-reachable)
and of `deriveCapabilities`' admin/ordinary split.

**Open item (not attributable to dsh-login, carried over from rc.1/rc.2):** in this hand-wired
profile the SPA shell is served but every client-plugin module URL (including dsh-login's own
`/plugins/@islibaodong/dsh-login/client.js`) answers **404** (re-checked: **404**); the browser half
stays covered by `tests/client-bundle.spec.ts`. The profile is wired by hand exactly as in rc.2
(`dsh.profile.bundles` plus the plugin's patch layer, with `ignoredBuiltDependencies` and
`minimumReleaseAgeExclude` in the profile's `pnpm-workspace.yaml`); the canonical installer's
`[ERR_PNPM_IGNORED_BUILDS]` failure from rc.2 was not re-exercised this time.

## 6. Repo verification

| Gate | Result |
|---|---|
| `npm install` against rc.3 | 403 packages changed, lockfile updated (npm warned about 6 install scripts not covered by allowScripts, not about peer ranges) |
| `npx vitest run` | **25 files / 326 tests green**, exit 0 (Node 24.22.3) |
| `node --import tsx/esm tests/runner.mjs` | **40 passed** |
| `npm run verify:imports` | ok |
| `npm run build` | clean; `dist/client.js` **byte-identical**, only `dist/index.js` + map move (the version string) |
| `git diff --exit-code -- dist/` (CI gate) | satisfied after the rebuild, `dist/` committed with the source change |
