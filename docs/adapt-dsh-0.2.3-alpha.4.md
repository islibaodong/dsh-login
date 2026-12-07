# Adapting dsh-login to DSH 0.2.3-alpha.4 (→ released as 0.3.23)

> DSH 0.2.3-alpha.4 is a **feature release**: 737 commits after `dsh-v0.2.3-alpha.3`, adding
> environment options, sidechat forks, whole-workspace archiving, host desktop-file access, IM
> connectors, CUA system-input control, session auto-resume and a models catalog. The wire surface
> grows **299 → 316** (+22 / −5), re-cut to **151 user / 164 admin / 1 host-internal**; five retired
> `session.*` methods leave the surface, and `models.initializeDefaultModel` stops being an ordinary
> user operation (it writes the host-wide default every unconfigured Session inherits). No admission
> seam changed shape. Upstream still ships **no native multi-user model** — `PrincipalMap` is still
> owner-only, so every dsh-login account is still an owner Peer. dsh-login **0.3.23** adapts the
> bucket list and re-pins the toolchain; behaviour, config and the client bundle are unchanged.

## 1. Version detection

| Channel | Result |
|---|---|
| Local checkout `E:\code\deepseek-harness` | detached at tag **`dsh-v0.2.3-alpha.4`** → `da0d9842537f4ce472691d53ad9467eaa5a0b0a8`, committed **2026-12-05 20:54:56 +0800** ("Merge pull request #9900 from deepseek-harness/worktree-release-dsh-0.2.3-alpha.4") |
| Previous tag | **`dsh-v0.2.3-alpha.3`** → `841f76d3c5`; **737 commits** between the tags |
| npm | `@deepseek-ai/dsh` **`alpha` = 0.2.3-alpha.4**; `latest` = `next` = 0.2.2-rc.5; `@deepseek-ai/dsh-web-frontend` `alpha` = 0.2.3-alpha.4 |
| npm publish time | not exposed by the per-version packument key (the `time.0.2.3-alpha.4` lookup returned empty), so no timestamp is claimed here |
| Bootable from npm | **yes** — live-booted from the published tarball below (no checkout required) |
| Node floor | unchanged: `^24.22.3 \|\| >=26.13.1`; verification ran on **Node 24.22.3** |

The local checkout already carried the built `packages/**/lib/typert.remote-client.d.ts` files, which
is all the fixture dump needs (npm tarballs still lack that generated file):

```bash
node scripts/dump-wire-surface.mjs --checkout E:\code\deepseek-harness --version 0.2.3-alpha.4
```

## 2. What changed

The range is a normal feature release, not an architecture change. The pieces dsh-login mounts are
**byte-stable**: `packages/host/webserver`, `packages/host/frontend-static`, the credentials packages
and `packages/settings/settings` only bump their package versions. The two real upstream changes are
auth-neutral:

- `packages/client/connection` reworks stream recovery/generation tracking (new
  `followsBrowserNetwork` getter, gated `watchBrowserNetwork`, http-bridge/recovery/rpc tweaks). No
  principal, cookie or admission change; `dist/client.js` stays byte-identical.
- The Remote-stream mux learns generation/socket-loss handling (`RemoteStreamSocketLostError`,
  `lostGeneration`, generation-aware `RemoteStreamMuxClient`) without changing the principal model.

New remote-decorated source lands eight namespaces. The security-relevant one is the **model default
move**: alpha.3 exposed `session.initializeDefaultModel` to ordinary users (it writes
`ctx.agentDefaultModel.saveSelection(...)`, the host-wide default every later Session inherits). That
method is gone in alpha.4; its replacement, `models.initializeDefaultModel`, writes the same
host-wide record, while `models.catalog` is the read-only provider/model projection. `desktopFiles`
is a new host-path surface (`verifyDesktopPath` only checks filesystem canonicalization, never peer
binding, and `open` can launch applications), `imConnector` is the instance-wide bot
registry/secrets API, and `sessionAutoResume.watch` streams every interrupted Session on the host.

Vendor bumps: cordis **4.2.0-alpha.3**, schemastery **3.20.0-alpha.3**, cordis-plugin-loader /
include / hmr **1.2.0-alpha.3**.

## 3. Wire surface: 299 → 316

### Added (22)

| Namespace | Methods | Bucket | Rationale |
|---|---|---|---|
| `environmentOption` | `state`, `setSelection`, `clearSelection`, `listDirectories` | **user** | Session-scoped environment selection; `set()` only writes that Session's `workspace-root/change`, listing reads the registered environments |
| `sidechat` | `fork` | **user** | `fork(request.sessionId)` only forks the caller's Session; the child joins the source Workspace |
| `models` | `catalog` | **user** | Read-only provider/model projection |
| `workspace` | `archiveAllSessions` | **user** | Works on one `workspaceId`, ownership-checked like every other workspace mutation |
| `desktopFiles` | `applications`, `canOpen`, `open` | **admin** | Host paths are not peer-bound; `open` can launch host applications — a cross-user file/desktop risk |
| `imConnector` | `check`, `create`, `provision`, `removeBot`, `setSecret`, `update`, `watch` | **admin** | Instance-wide IM bot registry with credentials/secrets |
| `sessionAutoResume` | `decide`, `watch` | **admin** | `watch` exposes every interrupted Session (ids/titles) and `decide` resumes/dismisses any of them by id |
| `models` | `initializeDefaultModel` | **admin** | Writes the host-wide default model inherited by every unconfigured Session |
| `cuaAccess` | `setSystemInputBlocked`, `systemInputConfiguration` | **admin** | Host system-input profile |

### Removed (5)

`session.initializeDefaultModel`, `session.modelCatalog`, `session.openWorkspacePath`,
`session.canOpenWorkspacePath`, `session.workspacePathApplications`. The model reads/writes moved to
`models.*`; the path operations moved to the host-side `desktopFiles` surface (admin here).

### Arithmetic

```
USER_ALLOWED        = 149 − 5 retired session methods + 7 new user methods      = 151
ADMIN_ONLY_METHODS  = 149 + 15 new admin methods                               = 164
HOST_INTERNAL       =   1                                                      =   1
                                                                       total = 316
```

`src/lib/api-filter.ts` was re-cut with per-namespace comments; `tests/wire-surface.spec.ts` pins the
**151 / 164 / 1 of 316** split, `tests/fixtures/wire-surface.json` is the alpha.4 snapshot, and the
issue-#4 test now admits `models.catalog` instead of the removed `session.modelCatalog`.

## 4. Adaptation

- `package.json`: **0.3.23**; devDeps `^0.2.3-alpha.4`, cordis `~4.2.0-alpha.3`,
  include/loader `~1.2.0-alpha.3`, schemastery `~3.20.0-alpha.3`; dependency
  `@deepseek-ai/dsh ^0.2.3-alpha.4`. Peer ranges stay `>=0.2.3-alpha.1 <0.3.0-0` /
  `~4.2.0-alpha.2` / `~3.20.0-alpha.2` — they already admit alpha.4.
- `src/lib/api-filter.ts`: the 5 retired methods removed, the 7 Session/Workspace-scoped additions
  allow-listed, the 15 host-wide additions moved to admin, header/docstring updated for alpha.4.
- `tests/wire-surface.spec.ts` + `tests/api-bridge-auth.spec.ts`: bucket pins and the issue-#4
  admission fixture updated; **25 files / 325 tests** pass.
- `dist/index.js` + map rebuilt (host bundle 139,833 bytes); `dist/client.js` rebuilds
  **byte-identical** (51,830 bytes) because no client-half source changed.
- Operational note: a fresh profile install of alpha.4 under pnpm 11 needs
  `--config.dangerously-allow-all-builds=true`; without it pnpm reports
  `ERR_PNPM_IGNORED_BUILDS` for `dsh-subprocess-local`, `koffi`, `node-pty` and `protobufjs`, and the
  bundle is never activated.

## 5. Verification (live, npm alpha.4, Node 24.22.3)

| Check | Result |
|---|---|
| Boot | `dsh web --host 127.0.0.1 --port 52137` from the published alpha.4 tarball; server up |
| Login wall | `/` **302 → `/login`**; `/index.html` **302**; `/login` **200**; `/?token=bogus` **401** |
| Anonymous API | `GET /api/auth/capabilities` **401** (`authentication required`) |
| Owner | setup + login 200; `me` = admin; capabilities **315 methods / 58 domains / 17 uiPlugins** |
| Ordinary user (alice) | login 200; `me` = non-admin; capabilities **151 methods / 34 domains / 1 uiPlugin**; admin route **403** |
| Bucket arithmetic, live | owner − alice = exactly **164**; removed 5 absent for both; new 7 user methods present for both; checked admin additions owner-only |
| Client graph | owner and alice graphs both **91 entries / 3 batches**, release `0.2.3-alpha.4`, rev `cc17289bc1ac`; login entry `plugins/??@islibaodong/dsh-login/client.js&rev=f0d77be8279b`, `immediately: true`; bundle **200**, 51,909 bytes |
| UI gate | with a synthetic `@linxin666/dsh-client-ui-plugin-manager` added to entries + batch 0, `filterBootGraph` removes it and preserves 91/3, login + settings entries; `applyUiGate(html)` re-parses to the same 91/3/rev |
| Alice graph | zero `@linxin666/*` entries; embedded `__DSH_SESSION__.capabilities` = 151 methods / 1 uiPlugin |
| Suite | **25 files / 325 tests** green (Node 24.22.3); legacy smoke **40 passed**; `verify:imports` 30/30 ok |
| Build | `npm run build` clean; client bundle byte-identical to 0.3.22 |

## 6. Multi-user / RBAC

No native multi-user model was added. A case-insensitive `multi.?user|multiuser|role.?based|RBAC`
grep over `packages` and `apps` at the alpha.4 tag still yields exactly **two informational hits**
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro in
`apps/desktop/scripts/windows-directory-installer.mjs:109`); `packages/typert/protocol/src/types.ts:457`
still declares only `owner: { readonly kind: 'owner' }`. There is no account store, login, role field
or identity UI. Every dsh-login account is still mapped to an **owner Peer**, and upstream RBAC still
authorizes non-owner Peers only.

alpha.4 actually reinforces the gap: its new `desktopFiles`, `imConnector`, `sessionAutoResume` and
`models.initializeDefaultModel` surfaces are all host-wide and are therefore admin-only behind
dsh-login. The per-role whole-UI gate remains feasible at **package granularity** with no upstream
change (`uiRoleGate` filtered the 91-entry alpha.4 graph, including the synthetic deny-list check);
generalising it to arbitrary named roles still needs a role field, a per-role plugin/wire policy, a
role editor and one shared `rolePolicy.ts` feeding all three seams — ≈1–2 days, presentation-only,
with the `/api` allow-list remaining the security boundary. See
[`docs/role-based-ui-gating.md`](role-based-ui-gating.md).

## 7. Release

**dsh-login 0.3.23** — re-pin to DSH 0.2.3-alpha.4 and re-cut the wire allow-list. No config, cookie,
route or client-bundle change; upgrading from 0.3.22 is a version bump only.

```bash
npm install @islibaodong/dsh-login@0.3.23
```

Requires DSH 0.2.3-alpha.4 (peer range also admits 0.2.3-alpha.1 … 0.3.0-0) and Node
`^24.22.3 || >=26.13.1`.
