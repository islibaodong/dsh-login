# Adapting dsh-login to DSH 0.3.0-rc.4

0.3.0-rc.4 is a **small stabilization cut on the 0.3.0 line**, not an architectural move. It is the
rc.3 tree plus the release version bump and a backported bash runtime-description fix
(`#10729`); the `connection`/`webserver`/`typert` contracts dsh-login's five seams write against
did not change shape. The eleven admission seam packages differ from rc.3 only in `package.json`
version fields (17 files, +17 / −17), the vendor stack is unchanged, and the wire surface is
**identical at 339 methods**. The adaptation is therefore a re-pin and a live re-verification — no
`src/seam/` change and no `src/lib/` classification change. Released as
`@islibaodong/dsh-login@0.3.30`.

## 1. Version detection

| | Value |
|---|---|
| Tag | **`dsh-v0.3.0-rc.4`** = `22a53e17f6b4c38096bfa655da76c46f2f9887b3`, 2026-12-17 18:45:39 +0800 (merge commit of PR #10727) |
| npm | `@deepseek-ai/dsh` **`next` = 0.3.0-rc.4**, published **2026-12-17T12:17:16.542Z** (= 20:17 +0800); `latest` remains **0.3.0-rc.3**, and `alpha` stays on `0.3.0-alpha.1` |
| GitHub | release `dsh-v0.3.0-rc.4` (prerelease), published 2026-12-17T11:51:53Z |
| Meaning | an upgrade inside the same 0.3.0 line (rc.3 → rc.4), not a new line |
| Distance from rc.3 | **4 commits (2 non-merge), 462 files, +526 / −488** (`packages` + `apps` only: 460 files, +523 / −485) |
| Bootable | yes — a full `dsh web` was booted from the packed tarball against a fresh `DSH_HOME` (§5) |
| Node floor | `^24.22.3 \|\| >=26.13.1` (unchanged); tests run under `D:\NVM\nvm\v24.22.3\node.exe` because the default `node` on PATH is **24.20.0**, below that floor |

## 2. What changed

**Character:** release housekeeping plus one backport. The range contains two non-merge commits:

- `8cf7820f06 fix(bash): backport optional runtime descriptions to DSH 0.3.0` (merged as PR #10729) —
  touches `packages/shell/tool-bash` and `packages/client/ui-tool` (runtime description plumbing in
  `tool-bash` and the terminal card model/tests), plus the matching session snapshot;
- `8039a8d2a7 release(dsh): 0.3.0-rc.4` (merged as PR #10727) — the version bump across the tree.

Neither commit declares or changes an `@Remote` method. No package was added or removed, and the
vendor stack (cordis `4.2.1`, schemastery `3.20.1`, cordis-plugin-include/loader `1.2.1`) and
`pnpm-lock.yaml` are unchanged from rc.3.

**Seam stability (checked with `git diff` against the rc.3 tag, not assumed):** `packages/api/**`,
`packages/typert/**`, `packages/host/webserver`, `packages/host/frontend-static`,
`packages/client/ui-settings`, `packages/client/locale`, `packages/host/credentials`,
`packages/host/settings`, `packages/host/session`, `packages/host/scope`, `packages/connection`
= **17 changed files, +17 / −17, every one a `package.json` version field**. `PrincipalMap`
(`packages/typert/protocol/src/types.ts:455-461`) is still `owner: { readonly kind: 'owner' }` only,
so all five enforcement seams keep working unmodified: `gateway.ts`, `root-route.ts`,
`api-bridge-auth.ts`, `dispatch-guard.ts`, `web-auth.ts`.

## 3. Wire surface: 339 → 339 methods (+0 / −0)

`node scripts/dump-wire-surface.mjs` was run against the tag (Typert artifacts regenerated from the
source checkout with `scripts/generate-typert.ts`); the fixture is **identical** to rc.3:

| Bucket | rc.3 | rc.4 |
|---|---|---|
| `USER_ALLOWED` | 158 | **158** |
| `ADMIN_ONLY_METHODS` | 180 | **180** |
| `HOST_INTERNAL_METHODS` | 1 | **1** |
| total | 339 | **339** |

`WIRE_SURFACE_DSH_VERSION` moves to `'0.3.0-rc.4'`; the fixture's `dshVersion` follows, and
`tests/wire-surface.spec.ts` keeps its pins at 158 / 180 / 1 / 339. No allow-list entry changed.

## 4. Multi-user / RBAC: still absent in rc.4

A case-insensitive sweep over `packages apps` at the RC.4 tag:

- `multi.?user|multiuser` → **one** hit: `apps/desktop/scripts/windows-directory-installer.mjs:109`
  (`initMultiUser`, an NSIS per-user-install flag for the desktop app);
- `role.?based|\brbac\b` → **one** hit: `packages/api/remote-access/README.md:2` — "role-based
  policy decisions" describing the **non-owner** Peer policy of remote sharing.

There is no account store, no role field, no login surface and no identity UI in DSH rc.4. The only
principal kinds the protocol models are `owner` (`PrincipalMap`,
`packages/typert/protocol/src/types.ts:455-461`) and LiveShare's `share-viewer`. **dsh-login remains
the only multi-user / per-role gate**: users in the DSH credentials system, per-user
session/workspace ownership, the 158-method user wire, the binary admin/ordinary whole-UI role gate
(`uiRoleGate` filtering `window.__DSH_BOOT__`).

**Whole-UI role gating evaluation:** rc.4 does not move the index-transform seam, so the existing
evaluation in [`docs/role-based-ui-gating.md`](role-based-ui-gating.md) stands — the shipped gate is
binary admin vs ordinary; arbitrary named roles are still feasible entirely in-plugin (role field in
`users.ts`, per-role UI policy resolver, per-role wire policy, role echoed by capabilities, one shared
policy module) at roughly 1–2 days, with the `/api` allow-list remaining the real security boundary
and the page gate presentation-only. Upstream's non-owner RBAC is not reusable for dsh-login users
because every dsh-login user arrives as an owner Peer.

## 5. Live verification (fresh DSH_HOME, packed tarball)

`DSH_HOME=E:\code\dsh-login\.tmp-live-rc4\home`, packed `islibaodong-dsh-login-0.3.30.tgz`
installed in a fresh `web` profile, `dsh web --host 127.0.0.1 --port 3999 --no-open` on the rc.4
CLI (`node_modules/@deepseek-ai/dsh/lib/bin.js` in the profile), Node 24.22.3:

| Probe | Result |
|---|---|
| anonymous `GET /` | **302 → `/login`** (the gateway wall, not core auth) |
| `GET /login` | **200** |
| anonymous `GET /api/auth/me` | **401** |
| `GET /?token=bogus` | **401** |
| anonymous `POST /api/pluginManager.listPlugins` | **401** |
| first-visit setup → `{"ok":true}` + `Set-Cookie` | **200** |
| admin `GET /api/auth/me` | `{"username":"root","isAdmin":true,"usersSidebarVisible":true}` |
| admin capabilities | **338 methods** (339 surface minus the one `HOST_INTERNAL`) |
| create ordinary user `alice` | **201** |
| `alice` login / capabilities | **200** / **158 methods** (strict subset of the admin set) |
| `alice` wire-denied call `POST /api/pluginManager.listPlugins` | **403** (wall denies before the upstream) |
| admin same call | **404** — passes the wall, upstream does not route that path in this profile |
| `alice` `GET /api/auth/admin/users` | **403** |
| admin `GET /` | **200** (55,982 B), page contains `__DSH_BOOT__` |

The 338 / 158 pair is a **live confirmation of the fixture counts** (339 total, 158 user-reachable)
and of `deriveCapabilities`' admin/ordinary split.

**Boot note:** booting `dsh web` directly from the source checkout failed before any profile loaded
(`dsh: startup failed: 1 required plugin did not activate`; `client-modules: 78 client packages
failed to compose: client bundles not found; run pnpm run build before launch`, plus `cua-windows`
needing a .NET SDK). That is a source-checkout build precondition, not a dsh-login failure; the
packed tarball in the installed profile boots and serves correctly, which is what the probes above
exercise.

## 6. Repo verification

| Gate | Result |
|---|---|
| `npm install` against rc.4 | 391 packages changed, lockfile updated (only npm install-script visibility warnings) |
| `npx vitest run` | **25 files / 326 tests green**, exit 0 (Node 24.22.3) |
| `node --import tsx/esm tests/runner.mjs` | **40 passed** |
| `npm run verify:imports` | ok |
| `npm run build` | clean; `dist/client.js` **byte-identical** (50,396 B), only `dist/index.js` + map move (the version string) |
| `git diff --exit-code -- dist/` (CI gate) | satisfied after the rebuild, `dist/` committed with the source change |
