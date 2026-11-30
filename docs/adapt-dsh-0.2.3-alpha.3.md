# Adapting dsh-login to DSH 0.2.3-alpha.3 (→ released as 0.3.21)

> Follow-up to [`docs/adapt-dsh-0.2.3-alpha.2.md`](adapt-dsh-0.2.3-alpha.2.md) (0.3.20).
> Watch cycle 2026-11-30 (scheduled `0 12 * * *` Asia/Shanghai); released as
> **0.3.21**.
>
> 0.2.3-alpha.3 is a **feature release**, not a vendor-only re-pin: 1150 commits
> since alpha.2, a framework bump to cordis 4.2.0-alpha.2 / schemastery
> 3.20.0-alpha.2 / loader 1.2.0-alpha.2, and six new or extended experimental
> remote namespaces. The wire registry grows **264 → 299** (+35 / −0) and the
> buckets re-cut to **149 ordinary / 149 admin / 1 host-internal**. No seam
> dsh-login mounts changed, so the only adaptation is the classifier plus the
> version pin. Still **no native multi-user support** (§6).

## 1. Version detection

| source | value at detection (2026-11-30 12:00 +08) |
|---|---|
| npm dist-tags | `@deepseek-ai/dsh` `alpha` → **0.2.3-alpha.3**, published `2026-11-28T12:35:25.749Z` (20:35 +08, ~2 days before the trigger). `latest` = `next` = **0.2.2-rc.5** unchanged. |
| git tags | `dsh-v0.2.3-alpha.3` → **`841f76d3c5`** (release merge of PR #9462, commit date 2026-11-28 19:40:37 +0800; previous newest tag `dsh-v0.2.3-alpha.2` → `4b399c39a6`). |
| commits between | alpha.2 → alpha.3: **1150 commits** (feature work plus the release/vendor merges). |
| GitHub release | `dsh-v0.2.3-alpha.3`, prerelease, published `2026-11-28T12:36:49Z`. |
| semver fit | `0.2.3-alpha.3` already satisfies the peer union 0.3.20 shipped (`>=0.2.3-alpha.1 <0.3.0-0`); only the runtime `dependencies` pin and devDeps needed a retarget. The vendor peers needed new comparators (`~4.2.0-alpha.2` cordis, `~3.20.0-alpha.2` schemastery). |
| Node floor | unchanged at `^24.22.3 \|\| >=26.13.1`. |
| bootable on npm | **yes** — `npm install @deepseek-ai/dsh@0.2.3-alpha.3` succeeds and the CLI boots; every verification below ran on that tarball, not on the source checkout. |
| dump source | the npm tarball carries no `typert.remote-client.d.ts`, so the wire was dumped from worktree `E:\code\deepseek-harness-wt-023a1` checked out at the tag and built (`pnpm exec tsx scripts/generate-typert.ts`; 48 d.ts files, 2026-11-29). The main checkout `E:\code\deepseek-harness` stayed at the alpha.2 tag and was not touched. |

## 2. What alpha.3 actually changed

- **New feature plugins, each with a remote surface**: Office native preview
  (16 `officePreview.*` methods), experimental read-aloud / TTS (5
  `readAloud.*`), IM messaging (no new remote namespace of its own), voice
  input, and the plugin manager's **connectors** tab (4 `connectors.*` plus
  `connectorAccounts` reuse).
- **Review / forge work**: staged local files and worktrees, centralized GitHub
  PR and GitLab MR review (`forgePanel.review*`, `hostReadiness`,
  `localWrite`, `setAutoMerge`), and a sub-agent model picker
  (`subagents.selectModelByUser`).
- **Vendored framework bump** (`d26338f662`, `dd5516e9b6`): cordis
  **4.2.0-alpha.2**, schemastery **3.20.0-alpha.2**, loader/include/hmr/
  group/fetch-file **1.2.0-alpha.2**, cosmokit 1.10.0-alpha.2, element
  0.3.1-alpha.2.
- **Client module system**: three client packages (`ui-slots`, `ui-primitives`,
  `ui-dockkit`) now load as **immediately dynamic plugins** (`#9451`,
  `6480899de0`); dependency stylesheets publish their `url()` assets; the
  module table normalizes `<specifier>/client` and its build preset. This is
  the first alpha where the boot graph can contain immediately-loaded dynamic
  bundles beyond the host seam — the login entry (`immediately: true`) is one
  of them, and it is still injected correctly (§5).
- **Non-owner access layer is unchanged.** `git diff
  dsh-v0.2.3-alpha.2 dsh-v0.2.3-alpha.3 -- packages/api/gateway
  packages/api/remote-access` is 11 files / **+52 −14**, all package refactors
  and test churn. No new principal kind, policy hook or session-identity field.

## 3. Wire surface 264 → 299 (+35 / −0)

| namespace | added | bucket | why |
|---|---:|---|---|
| `officePreview` | 16 | **admin** | office preview resolves files by a `documentId` handle that is **not peer-bound upstream**, so an ordinary user could reach another user's opened document; admin-only until upstream binds the handle to the caller. |
| `readAloud` | 5 | **admin** | synthesizes with the **host's TTS credentials/quota** (host-scoped billing), configures host voices. |
| `connectors` | 4 | **admin** | instance-wide custom MCP server registry (`saveServer` / `removeServer` / `setServerEnabled` / `watchServers`); also added to `ADMIN_ONLY_TWO_SEGMENT_DOMAINS`. |
| `frameForwarding` | 2 | **admin** | host-side relay of preview frames and viewports for the Office surface. |
| `forgePanel` | 6 | **split** | `localWrite` / `setAutoMerge` are session-scoped and stay **ordinary**; `hostReadiness` / `reviewActivity` / `reviewComment` / `reviewSetAutoMerge` act on PR/MR URLs with **host credentials** and are admin. |
| `liveshareShares` | 1 | **admin** | `reconnect` drives the host's share relay. |
| `subagents` | 1 | **ordinary** | `selectModelByUser` only changes the model of the caller's own child Session. |

Buckets recompute to **149 ordinary / 149 admin / 1 host-internal**
(`workspace.initializeDefault`). The owner advertisement is therefore
**298 methods / 52 domains / 17 UI plugins**; an ordinary user gets
**149 / 31 / 1**.

## 4. Adaptation (source diff)

- `package.json`: **0.3.20 → 0.3.21**; devDeps and the `@deepseek-ai/dsh`
  dependency retargeted to `^0.2.3-alpha.3`; cordis **~4.2.0-alpha.2**,
  include/loader **~1.2.0-alpha.2**, schemastery **~3.20.0-alpha.2**; peer
  ranges gain the new comparators. The six plugin peer ranges are unchanged
  (`>=0.2.3-alpha.1 <0.3.0-0` covers alpha.3).
- `src/api-filter.ts`: `WIRE_SURFACE_DSH_VERSION` → `0.2.3-alpha.3`; the 35
  additions classified as above (header comment lists the exact diff).
- `src/capabilities.ts`: `ADMIN_ONLY_TWO_SEGMENT_DOMAINS` gains `connectors`; the
  UI deny-list is unchanged (no new admin-only UI package in this release).
- `tests/fixtures/wire-surface.json`: rebuilt at 299 / alpha.3.
  `tests/wire-surface.spec.ts`: pinned bucket sizes 149 / 149 / 1.
- `dist/index.js` + map rebuilt; **`dist/client.js` is byte-identical** after
  `build:client` (the connection client did not change).
- No change to `src/gateway.ts`, `src/root-route.ts`, `src/identity.ts` or the
  admission seams: alpha.3 leaves `webserver/request`, `webserver/renderIndex`
  and the `__DSH_BOOT__` splice point byte-stable.

## 5. Verification (npm alpha.3 runtime, Node 24.22.3)

- `npm install --registry=https://registry.npmjs.org` in this repo: 371 packages
  changed, `@deepseek-ai/dsh@0.2.3-alpha.3`, cordis 4.2.0-alpha.2,
  schemastery 3.20.0-alpha.2.
- `npm test`: **24 files / 315 tests green**, exit 0, 5.87 s (composition tests
  boot real HTTP servers on the alpha.3 APIs).
- `npm run build`: host `dist/index.js` 134,408 bytes; client 51,830 bytes
  (unchanged).
- Live boot from the **npm alpha.3 CLI** (`E:\code\dsh-login\.tmp-a3`) with a
  scratch `DSH_HOME` and the packed 0.3.21 tarball installed into the `web`
  profile, port `52136`:

| check | result |
|---|---|
| anonymous `/`, `/index.html` | **302** → `/login` |
| anonymous `/login` | **200** |
| anonymous `/api/auth/capabilities` | **401** `authentication required` |
| `/?token=bogus` | **401** |
| owner / alice login | **200**, `me` = `{isAdmin:true}` / `{isAdmin:false}` |
| alice on `/api/auth/admin/users` | **403** `admin required` |
| owner capabilities | **298 methods / 52 domains / 17 UI plugins** |
| alice capabilities | **149 / 31 / 1** |
| new namespaces: owner vs alice | owner has `officePreview`, `readAloud`, `connectors`, `frameForwarding`, `liveshareShares`, `subagents.selectModelByUser`; alice has **none of the admin ones** and **does** have `subagents.selectModelByUser`, `forgePanel.localWrite`, `forgePanel.setAutoMerge` |
| boot graph | `release.version = 0.2.3-alpha.3`, rev `9a3390c1a6ca`, 88 root entries / 3 batches; login entry `plugins/??@islibaodong/dsh-login/client.js&rev=e8fa8b4203fa`, injects `ui-settings` + `locale`, `immediately: true` |
| plugin client bundle | **200**, 51,909 bytes, starts `;window.__ModuleLoader__.load({ id: "@islibaodong/dsh-login", …` |
| UI gate | applying the shipped `applyUiGate` to the **live alpha.3 graph** preserves rev/release/88 entries/3 batches; injecting a synthetic `@linxin666/dsh-client-ui-plugin-manager` id removes it and keeps the core settings + login entries |

The scratch profile installs only base + web-app + login, so no admin-only
`@linxin666` client bundle is present and owner/alice boot graphs are identical
there; the gate's filtering is proven by the composition/unit suite and by the
synthetic-id run on the live graph, not by hiding a bundle this profile does not
ship.

## 6. Multi-user / RBAC at alpha.3

- **Still no native multi-user model.** Case-insensitive grep over `packages
  apps` at `841f76d3c5` returns **2 informational hits** — the
  `remote-access` README's "role-based … non-owner Peers" description and the
  NSIS `initMultiUser` macro. `PrincipalMap` declares **owner only**
  (`packages/typert/protocol/src/types.ts:455`); the only production
  augmentation is LiveShare's `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:17`). No
  account store, no login page, no user/role UI, no session→user link.
- **The generic non-owner seam is real but not a user system.**
  `@deepseek-ai/dsh-api-remote-access` offers `registerPolicy` /
  `decide` / `snapshotFor`; the gateway consults it for **non-owner** Peers
  after argument validation, and every rendered index carries the per-Peer
  snapshot (`__DSH_REMOTE_ACCESS__`). Owner calls bypass it entirely. alpha.3
  changes none of this.
- **dsh-login's users are still owner Peers**, so upstream `whenAccess` always
  answers `true` for them and cannot separate alice from bob. dsh-login already
  enforces the boundary itself: advertised allow-list, dispatch-seam guard and
  the `/api` wall.
- **Whole-UI role control: feasible and already shipped in-plugin** —
  `uiRoleGate` filters a non-admin's served `window.__DSH_BOOT__` graph for the
  admin-only UI package deny-list, per request, with core packages kept. It is
  presentation-only; the real boundary stays the method/domain allow-list. To
  graduate to upstream **resource-level** policy, a plugin would have to mint
  its own non-owner principal kind and register a policy — the connection
  layer fixes `principal` at Peer creation, so that is an upstream change, not
  a configuration one. Evaluation refreshed in
  [`docs/role-based-ui-gating.md`](role-based-ui-gating.md) §5.

## 7. Release

- npm `@islibaodong/dsh-login@0.3.21`, git tag `v0.3.21`, GitHub release.
- Suite 315, wire 299 (149 / 149 / 1), live npm alpha.3 boot verified.
