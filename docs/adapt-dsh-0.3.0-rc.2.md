# Adapting dsh-login to DSH 0.3.0-rc.2

0.3.0-rc.2 is a **stabilization / cleanup release candidate on the 0.3.0 line**, not a new
architectural move. The `connection`/`webserver`/`typert` contracts dsh-login's five seams write
against did not change shape: the eleven seam packages differ from rc.1 only in version fields,
documentation text, two comments, and the typert generator's documentation-link renderer. The wire
surface changes in both directions (adds one `cuaAccess` host flag, retires four legacy
`environmentOption.*` aliases), and the computer-use packages are moved out of `packages/experimental/`.
The adaptation is therefore a re-pin, a re-classification, and a live re-verification — no
`src/seam/` change. Released as `@islibaodong/dsh-login@0.3.28`.

## 1. Version detection

| | Value |
|---|---|
| Tag | **`dsh-v0.3.0-rc.2`** = `3c8592f5417a5cb74e52832ac656260f3a3b58ee`, 2026-12-14 15:17:45 +0800 (merge commit of PR #10504) |
| npm | `@deepseek-ai/dsh` **`latest` = `next` = 0.3.0-rc.2**, published **2026-12-14T08:54:51.188Z** (= 16:54:51 +0800); the `alpha` tag stays on `0.3.0-alpha.1` (2026-12-11T14:07:07.898Z) |
| Meaning | an upgrade inside the same 0.3.0 minor line (rc.1 → rc.2), not a new line |
| Distance from rc.1 | **68 commits (43 non-merge), 4,112 files, +19,767 / −56,664** (`packages` + `apps` only: 1,727 files, +3,692 / −4,705) |
| Bootable | yes — a full `dsh web` was booted from the packed tarball against a fresh `DSH_HOME` (§5) |
| Node floor | `^24.22.3 \|\| >=26.13.1` (unchanged); tests run under `D:\NVM\nvm\v24.22.3\node.exe` because the default `node` on PATH is **24.20.0**, below that floor |

## 2. What changed

**Character:** stabilization and package cleanup. The computer-use packages moved from
`packages/experimental/` into `packages/computer-use/` (`cua-*`, `app-cast`), and the experimental
`cua-bundle` package was removed (its platform test now lives under `packages/bundle/web-app/tests/`).
No runtime admission contract moved.

**Seam stability (checked with `git diff` against the rc.1 tag, not assumed):** `packages/api/**`,
`packages/typert/**`, `packages/host/webserver`, `packages/host/frontend-static`,
`packages/client/ui-settings`, `packages/client/locale`, `packages/host/credentials`,
`packages/host/settings`, `packages/host/session`, `packages/host/scope`, `packages/connection`
= **48 changed files, +83 / −704**. Apart from `package.json` version fields these are README/doc
and i18n text, two comments (`packages/client/ui-settings/src/client/index.ts` persistence-policy
comment; `packages/api/session-controller/src/client/sessions/projection-store.ts` notes path), the
typert generator's documentation source-link renderer (`packages/typert/generator/src/cordis-catalog.ts`),
and its test/fixture updates. No `@Remote` declaration changed, and no runtime admission seam
changed. `PrincipalMap` (`packages/typert/protocol/src/types.ts:455-461`) is still
`owner: { readonly kind: 'owner' }` only, so all five enforcement seams keep working unmodified:
`gateway.ts`, `root-route.ts`, `api-bridge-auth.ts`, `dispatch-guard.ts`, `web-auth.ts`.

**Vendor:** no framework change from rc.1 (cordis `4.2.0`, schemastery `3.20.0` hold), and
dsh-login's peer ranges are unchanged.

## 3. Wire surface: 340 → 337 methods (+1 / −4)

`node scripts/dump-wire-surface.mjs` was run against the tag; the fixture diff is:

- **added** `cuaAccess.animationsAvailable` — a host-wide availability read with no `sessionId`, so
  it joins `ADMIN_ONLY_METHODS` with the rest of the host-wide `cuaAccess` surface (the
  session-addressed `cuaAccess` reads stay user-accessible);
- **removed** `environmentOption.clearSelection`, `environmentOption.listDirectories`,
  `environmentOption.setSelection`, `environmentOption.state` — the four legacy aliases in
  `USER_ALLOWED`; `execHostOption.*` remains the live surface.

| Bucket | rc.1 | rc.2 |
|---|---|---|
| `USER_ALLOWED` | 160 | **156** |
| `ADMIN_ONLY_METHODS` | 179 | **180** |
| `HOST_INTERNAL_METHODS` | 1 | **1** |
| total | 340 | **337** |

`WIRE_SURFACE_DSH_VERSION` moves to `'0.3.0-rc.2'`; the fixture's `dshVersion`/`count` follow, and
`tests/wire-surface.spec.ts` pins 156 / 180 / 1 / 337.

## 4. Multi-user / RBAC: still absent in rc.2

A case-insensitive sweep over `packages apps`:

- `multi.?user|multiuser` → **one** hit: `apps/desktop/scripts/windows-directory-installer.mjs:109`
  (`initMultiUser`, an NSIS per-user-install flag for the desktop app);
- `role.?based|\brbac\b` → **one** hit: `packages/api/remote-access/README.md:2` — "role-based
  policy decisions" describing the **non-owner Peer** policy of remote sharing.

There is no account store, no role field, no login surface and no identity UI in DSH rc.2. The only
principal kinds the protocol models are `owner` (`PrincipalMap`, `packages/typert/protocol/src/types.ts:455-461`)
and LiveShare's `share-viewer`. **dsh-login remains the only multi-user / per-role gate**: users in
the DSH credentials system, per-user session/workspace ownership, the 156-method user wire, the
binary admin/ordinary whole-UI role gate (`uiRoleGate` filtering `window.__DSH_BOOT__`).

**Whole-UI role gating evaluation:** rc.2 does not move the index-transform seam, so the existing
evaluation in [`docs/role-based-ui-gating.md`](role-based-ui-gating.md) stands — the shipped gate is
binary admin vs ordinary; arbitrary named roles are still feasible entirely in-plugin (role field in
`users.ts`, per-role UI policy resolver, per-role wire policy, role echoed by capabilities, one shared
policy module) at roughly 1–2 days, with the `/api` allow-list remaining the real security boundary
and the page gate presentation-only. Upstream's non-owner RBAC is not reusable for dsh-login users
because every dsh-login user arrives as an owner Peer.

## 5. Live verification (fresh DSH_HOME, packed tarball)

`DSH_HOME=E:\code\dsh-login\.tmp-live-rc2\home`, packed `islibaodong-dsh-login-0.3.28.tgz` installed
in a fresh `web` profile, `dsh web --host 127.0.0.1 --port 3999 --no-open` on the rc.2 CLI, Node 24.22.3:

| Probe | Result |
|---|---|
| anonymous `GET /` | **302 → `/login`** (the gateway wall, not core auth) |
| `GET /login` | **200** |
| anonymous `GET /api/auth/me` | **401** |
| `GET /?token=bogus` | **401** |
| anonymous `GET /api/pluginManager.listPlugins` | **401** |
| first-visit setup → `{"ok":true}` + `Set-Cookie` | **200** |
| admin `GET /api/auth/me` | `{"username":"root","isAdmin":true,"usersSidebarVisible":true}` |
| admin capabilities | **336 methods** (337 surface minus the one `HOST_INTERNAL`), includes `cuaAccess.animationsAvailable` |
| create ordinary user `alice` | **201** |
| `alice` login / capabilities | **200** / **156 methods** (strict subset of the admin set) |
| `alice` wire-denied call `POST /api/pluginManager.listPlugins` | **403** (wall denies before the upstream) |
| admin same call | **404** — passes the wall, upstream does not route that path in this profile |
| `alice` `GET /api/auth/admin/users` | **403** |
| admin `GET /` | **200** (54,790 B), page contains `__DSH_BOOT__` |

The 336 / 156 pair is a **live confirmation of the fixture counts** (337 total, 156 user-reachable)
and of `deriveCapabilities`' admin/ordinary split.

**Open item (not attributable to dsh-login, carried over from rc.1):** in this hand-wired profile the
SPA shell is served but every client-plugin module URL (including dsh-login's own
`/plugins/@islibaodong/dsh-login/client.js`) answers **404**; the browser half stays covered by
`tests/client-bundle.spec.ts`. The canonical installer (`dsh plugin --profile web add <tarball>`)
still aborts with `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: @deepseek-ai/dsh-subprocess-local,
koffi, node-pty, protobufjs`, so the profile is wired by hand (`dsh.profile.bundles` plus the
plugin's patch layer, with `ignoredBuiltDependencies` in the profile's `pnpm-workspace.yaml`).

## 6. Repo verification

| Gate | Result |
|---|---|
| `npm install` against rc.2 | 390 packages changed, lockfile updated (npm warned about 6 install scripts not covered by allowScripts, not about peer ranges) |
| `npx vitest run` | **25 files / 326 tests green**, exit 0 (Node 24.22.3) |
| `node --import tsx/esm tests/runner.mjs` | **40 passed** |
| `npm run verify:imports` | all ok |
| `npm run build` | clean; `dist/client.js` **byte-identical** (51,830 B), only `dist/index.js` + map move (the version string) |
| `git diff --exit-code -- dist/` (CI gate) | satisfied after the rebuild, `dist/` committed with the source change |
