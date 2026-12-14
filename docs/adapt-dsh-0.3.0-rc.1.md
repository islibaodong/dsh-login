# Adapting dsh-login to DSH 0.3.0-rc.1

0.3.0-rc.1 is a **release-candidate line finishing the 0.3.0 wave, not a new architectural move**: the
`connection`/`webserver`/`typert` contracts dsh-login's five seams write against are byte-identical
to 0.3.0-alpha.1 (only `version` fields moved), and the wire surface **shrinks by exactly one method**
because the rewind feature package was deleted. The adaptation is therefore a re-pin, a one-method
re-classification, and a live re-verification — no `src/seam/` change.

## 1. Version detection

| | Value |
|---|---|
| Tag | **`dsh-v0.3.0-rc.1`** = `bb6cdc38265d7e445b9ae6e18ff025cc918a9b87`, 2026-12-12 18:18:00 +0800 (merge commit of `worktree-release-dsh-0.3.0-rc.1`, PR #10360) |
| npm | `@deepseek-ai/dsh` **`latest` = `next` = 0.3.0-rc.1**, published **2026-12-12T11:59:11.336Z** (= 19:59:11 +0800); the `alpha` tag stays on `0.3.0-alpha.1` (2026-12-11T14:07:07.898Z) |
| Meaning | moving `latest` from 0.3.0-alpha.1 to 0.3.0-rc.1 is an **upgrade inside the same minor line**, not the alpha→rc reset of a previous cycle |
| Distance from alpha.1 | **21 commits, 693 files, +3,342 / −3,647** (`packages` + `apps` only: 624 files, +3,203 / −3,404) — the release removes more than it adds |
| Bootable | yes — a full `dsh web` was booted from the published tarball against a fresh `DSH_HOME` (§5) |
| Node floor | `^24.22.3 \|\| >=26.13.1` (unchanged); tests run under `D:\NVM\nvm\v24.22.3\node.exe` because the default `node` on PATH is **24.20.0**, below that floor |

## 2. What changed

**Character:** release hygiene on the 0.3.0 feature set. Two packages appear, one is deleted, and no
file that declares an `@Remote` method was added:

| New package | What it is | Wire surface |
|---|---|---|
| `packages/client/ui-subagent` | Sub-agent UI surface | none |
| `packages/experimental/cua-windows` | Windows computer-use backend | none |
| **Removed** `packages/experimental/client-ui-rewind` | Rewind UI | **−1** (`rewind/rewind`) |

**Seam stability (checked with `git diff` against the alpha.1 tag, not assumed):** `packages/api/**`,
`packages/typert/**`, `packages/host/webserver`, `packages/host/frontend-static`,
`packages/client/ui-settings`, `packages/client/locale`, `packages/host/credentials`,
`packages/host/settings`, `packages/host/session`, `packages/host/scope`, `packages/connection`
= **36 changed files, +36 / −36, all of them `package.json` version fields**.
`PrincipalMap` (`packages/typert/protocol/src/types.ts:455-458`) is still
`owner: { readonly kind: 'owner' }` only, so all five enforcement seams keep working unmodified:
`gateway.ts`, `root-route.ts`, `api-bridge-auth.ts`, `dispatch-guard.ts`, `web-auth.ts`.

**Vendor bumps:** the vendored Cordis **source is unchanged**; only the manifests move —
cordis `4.2.0-alpha.4` → **4.2.0** (release cut), schemastery `3.20.0-alpha.4` → **3.20.0**,
`cordis-plugin-loader`/`include` `1.2.0-alpha.4` → **1.2.0**, cosmokit `1.10.0-alpha.4` → `1.10.0`.
dsh-login's peer ranges gain `|| ~4.2.0` / `|| ~3.20.0` arms so an install against the release cut
resolves without a peer warning.

## 3. Wire surface: 341 → 340 methods (+0 / −1)

`node scripts/dump-wire-surface.mjs` was run against the tag; the fixture diff is the single
specifier `rewind.rewind`, which disappears with `client-ui-rewind`. Nothing was renamed and nothing
was added, so the classification is mechanical:

| Bucket | alpha.1 | rc.1 |
|---|---|---|
| `USER_ALLOWED` | 161 | **160** |
| `ADMIN_ONLY_METHODS` | 179 | **179** |
| `HOST_INTERNAL_METHODS` | 1 | **1** |
| total | 341 | **340** |

`WIRE_SURFACE_DSH_VERSION` moves to `'0.3.0-rc.1'`; the fixture's `dshVersion`/`count` follow, and
`tests/wire-surface.spec.ts` pins 160 / 179 / 1 / 340.

## 4. Multi-user / RBAC: still absent in rc.1

A case-insensitive sweep for `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` returns
**exactly two informational hits**, neither of which is an account model:

- `apps/desktop/scripts/windows-directory-installer.mjs:109` — `!insertmacro initMultiUser`, an NSIS
  per-user-install flag for the desktop app;
- `packages/api/remote-access/README.md:2` — "role-based policy decisions" describing the **non-owner
  Peer** policy of remote sharing.

There is no account store, no role field, no login surface and no identity UI in DSH rc.1. The only
principal kinds the protocol models are `owner` (`PrincipalMap`, `packages/typert/protocol/src/types.ts:455-458`)
and LiveShare's `share-viewer`. **dsh-login remains the only multi-user / per-role gate**, and its
`admin` + ordinary-user split is still entirely its own layer (users in the DSH credentials system,
per-user session/workspace ownership, 160-method user wire, whole-UI role gate).

## 5. Live verification (fresh DSH_HOME, published tarball)

`DSH_HOME=E:\code\dsh-login\.tmp-live\home`, `dsh web --host 127.0.0.1 --port 3999 --no-open`:

| Probe | Result |
|---|---|
| anonymous `GET /` | **302 → `/login`** (the gateway wall, not core auth) |
| `GET /login` | **200**, 16,444 B setup/login page |
| anonymous `GET /api/auth/me`, `/api/auth/capabilities` | **401 / 401** |
| `GET /?token=bogus` | **401**, 68 B |
| first-visit setup → `{"ok":true}`, then `POST /api/auth/login` | **200 / 200** |
| admin `GET /api/auth/me` | `{"username":"admin","isAdmin":true,"usersSidebarVisible":true}` |
| admin capabilities | **339 methods** (340 surface minus the one `HOST_INTERNAL`) |
| create ordinary user `alice` | **201** |
| `alice` `me` / capabilities | `isAdmin:false` / **160 methods**, a strict subset of the admin set |
| `alice` wire-denied call `POST /api/pluginManager.listPlugins` | **403 `forbidden`** (wall denies before the upstream) |
| admin same call | **404** — passes the wall, upstream does not route that path in this profile, which is the expected "allowed → falls through" shape |

The 339 / 160 pair is a **live confirmation of the fixture counts** (340 total, 160 user-reachable) and
of `deriveCapabilities`' admin/ordinary split.

**Open item (not attributable to dsh-login):** in this hand-wired profile the SPA shell is served
(`/assets/index-*.js` → 200) but every client-plugin module URL (`/plugins/@deepseek-ai/…/client.js`,
the combined `/plugins/??…` list, and dsh-login's own `/plugins/@islibaodong/dsh-login/client.js`)
answers **404 — with the plugin row and without it**. So the browser-half 404 is a property of this
profile, not of the plugin seams: the canonical installer (`dsh plugin --profile web add <tarball>`)
never completed here, because pnpm aborts the profile install with
`[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: @deepseek-ai/dsh-subprocess-local, koffi, node-pty, protobufjs`
— neither `npm_config_strict_dep_builds=false` nor `ignoredBuiltDependencies` in the profile's
`pnpm-workspace.yaml` silences it, so the profile had to be wired by hand (bundle list plus the plugin's
own patch layer, both verified through `dsh --profile web --dump-config`). The client panel path stays
covered by `tests/client-bundle.spec.ts` (manifest + artifact), and the host-side seams are covered
live by the table above.

## 6. Repo verification

| Gate | Result |
|---|---|
| `npm install` against rc.1 | 386 packages changed, no peer warnings for dsh-login's own ranges |
| `npx vitest run` | **25 files / 326 tests green**, exit 0 (Node 24.22.3) |
| `node --import tsx/esm tests/runner.mjs` | **40 passed** |
| `npm run verify:imports` | all ok |
| `npm run build` | clean; `dist/client.js` **byte-identical** (51,830 B), only `dist/index.js` + map move (the version string) |
| `git diff --exit-code -- dist/` (CI gate) | satisfied after the rebuild, `dist/` committed with the source change |
