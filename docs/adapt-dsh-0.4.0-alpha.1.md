# Adapting dsh-login to DSH 0.4.0-alpha.1

0.4.0-alpha.1 is the **first cut of a new 0.4.0 line** (rc.5 → alpha.1: 32,423 commits, 21,183
non-merge, 5,486 files, +159,633 / −100,495). It is the first meaningful `@Remote` movement since
0.3.0-rc.3: the wire goes 339 → **346** (+17 / −10), and one enforcement seam (`dispatch-guard.ts`)
has to learn the new **workspace environments** delivery model. Everything else about the five
seams is unchanged. Released as `@islibaodong/dsh-login@0.3.32`.

The 0.3.0-rc.5 cut that landed six hours earlier is a no-op for dsh-login: 7 commits (5 non-merge),
472 files, +749 / −530, wire **339 → 339** byte-identical (the seam packages only change their
version fields). The dependency range added here covers it as well.

## 1. Version detection

| | Value |
|---|---|
| Tag (target) | **`dsh-v0.4.0-alpha.1`** = `e018ed8b99eca2bef24dcd5299146e4e9ab002c4`, 2026-12-23 21:11 +0800 (merge of PR #11071) |
| npm | `alpha` = **0.4.0-alpha.1**, published **2026-12-23T14:38:31.628Z**; `next` = **0.3.0-rc.5** (`2026-12-23T08:53:49.713Z`), tag `42235f1263a2e7bd2e07617d27f498dcbb77a261`, 14:40:44 +0800; `latest` remains **0.3.0-rc.4** |
| GitHub | newest release **`v0.4.0-alpha.1`** (prerelease), 2026-12-23T13:50:08Z; then `v0.3.0-rc.5` (2026-12-23T08:32:45Z) |
| Meaning | new minor line (0.3.0 → 0.4.0), alpha; the rc.5 stabilization cut is between the last pinned rc.4 and it |
| Distance rc.5 → alpha.1 | **32,423 commits** (21,183 non-merge), **5,486 files**, +159,633 / −100,495 (packages only: 3,565 files, +94,465 / −54,066) |
| Distance rc.4 → rc.5 | 7 commits (5 non-merge), 472 files, +749 / −530; no `@Remote` change |
| Node floor | `^24.22.3 || >=26.13.1` (unchanged); tests run under `D:\NVM\nvm\v24.22.3\node.exe` |
| dsh-login | **0.3.32**; dependency ranges: DSH deps `^0.4.0-alpha.1`, peers append `|| >=0.4.0-alpha.1 <0.5.0-0`; vendored cordis `~4.2.2-alpha.3`, include/loader `~1.2.2-alpha.3`, schemastery `~3.20.2-alpha.3` |

## 2. What changed, and what dsh-login does about it

**Character:** the largest DSH change since dsh-login existed. The 11 `docs/upgrade-guide/v0.4.0-alpha.1`
guides are `cordis-associate-colon`, `cordis-event-options`, `workspace-client-environments`,
`workspace-environment`, `workspace-identity-by-id`, `agent-carrier`, `auxiliary-models`,
`job-registry-detach`, `new-file-preview-removal`, `pi-ai-1-11-model-catalog`,
`subagent-parent-options`. Only three touch dsh-login's seams:

1. **Workspace environments (the behavioural change).** `Workspace.path` is gone from the model;
   a workspace carries `defaultEnvironmentId` and the registry owns a 1:1 set of environments per
   workspace. `workspace.follow` `baseline`/`replace` values gain
   `environments: readonly EnvironmentView[]` (one per delivered workspace, same order);
   `WorkspaceFollowIncrement` gains `environment { environment: EnvironmentView }` and
   `environmentRemoved { environmentId }`; new wire methods are
   `workspace.updateEnvironment` and `workspace.checkResources`.
   **`src/seam/dispatch-guard.ts` was updated** to keep mirroring upstream's per-principal
   delivery exactly (see §2.1). `src/state/provision.ts` only ever used `workspace.id`
   (still present) and `registry.create(path, title)` (still present) — no change.
2. **Worktree UI split.** The six Session-scoped `forgePanel.*Worktree*` calls become ten
   Session-scoped `worktreeUi.*` calls (`worktreeUi.*` is a separate package now):
   `cancelWorktree`, `continueInProject`, `follow`, `requestWorktree`, `restoreWorktree`,
   `retryWorktree`, `revisit`, `stopCreation`, `worktreeBases`, `worktreeCleanup`.
   `session.page` is also removed from the wire.
3. **Host-addressed execution hosts.** `execHostOption.*` no longer takes a session; it now takes
   a host handle: `connect`, `createWorkspace`, `listDirectories`, `watchHosts` replace the old
   session-addressed `clearSelection` / `setSelection` / `state` (which are gone).
   `agentPresets.label` is a new method; `session.resumeQueue` is a new Session-scoped method.

Other things checked, not changed: `webserver` only moved its `IndexInjection` types into
`src/types.ts` (no semantic change; the `webserver/index-inject` two-argument callback is
unchanged); `connection`'s authentication service contract is unchanged (the service key spelling
`connection:authentication` is normalized from the dotted property by cordis; `register(provider)`
still returns a disposer and the provider still receives the full request); `frontend-static` is
comment-only; `credentials` read path is unchanged (`credentials-local` gained an internal
document-recovery module). `PrincipalMap` is still owner-only (`packages/typert/protocol/src/types.ts:455-461`),
so the identity seam still tags every dsh-login user as an owner Peer.

### 2.1 `workspace.follow` environments — guard mirror

`dispatch-guard.ts`'s `filterWorkspaceFollowFrames` now:

- **tracks environments per workspace** (`Map<environmentId, environmentView>`, populated
  from the delivered part of each `baseline`/`replace`, and resets on each baseline);
- **baseline / replace**: keeps only `environments` whose `environmentId` is the
  `defaultEnvironmentId` of an included (owned) workspace, and overrides `delivered` for every
  included workspace. A synthesized `replace` (visibility loss resync) carries the filtered
  environments and rebuilds `delivered` from the items;
- **upsert of a newly delivered workspace**: upstream emits `environment` *before* the `upsert`
  that introduces the workspace (its own `delivered` set is already updated). The guard therefore
  records the environment view and replays `{ type: 'environment' }` before the narrowed `upsert`
  when the workspace was not previously delivered, so a client never sees an order its upstream
  peer would not have seen;
- **environment**: only forwarded when at least one *visible, delivered* workspace still points at
  it; any other case is dropped (and the non-visible case is answered with the synthesized
  `replace` resync, exactly like upstream);
- **environmentRemoved**: forwarded unconditionally (opaque id only, same as upstream);
- **unknown frame types still fail closed**; `environmentId` is opaque and not an ownership key,
  so the id-argument guard is unchanged.

`src/lib/api-filter.ts` and `tests/wire-surface.spec.ts` are re-pinned. `WIRE_SURFACE_DSH_VERSION`
is now `'0.4.0-alpha.1'`; `tests/fixtures/wire-surface.json` is the fresh dump (346 methods).
`tests/dispatch-guard.spec.ts` covers the new environment ordering/filtering; `tests/remote-guard.spec.ts`
no longer uses the retired `session.page` as a user-allowed sample.

## 3. Wire surface: 339 → 346 methods (+17 / −10)

`node scripts/dump-wire-surface.mjs --checkout <built 0.4.0-alpha.1 worktree> --version 0.4.0-alpha.1`
after `pnpm run build` / `tsx scripts/generate-typert.ts` on the tag. rc.5 re-dumped
byte-identical at 339.

| Bucket | rc.5 | alpha.1 |
|---|---|---|
| `USER_ALLOWED` | 158 | **159** |
| `ADMIN_ONLY_METHODS` | 180 | **186** |
| `HOST_INTERNAL_METHODS` | 1 | **1** |
| total | 339 | **346** |

Removed (10, all previously user-side): `session.page`; `forgePanel.cancelWorktree`,
`forgePanel.continueInProject`, `forgePanel.retryWorktree`, `forgePanel.stopCreation`,
`forgePanel.worktreeBases`, `forgePanel.worktreeCleanup`;
`execHostOption.clearSelection`, `execHostOption.setSelection`, `execHostOption.state`.

Added (17):

| Bucket | Methods |
|---|---|
| user (12) | `worktreeUi.cancelWorktree`, `worktreeUi.continueInProject`, `worktreeUi.follow`, `worktreeUi.requestWorktree`, `worktreeUi.restoreWorktree`, `worktreeUi.retryWorktree`, `worktreeUi.revisit`, `worktreeUi.stopCreation`, `worktreeUi.worktreeBases`, `worktreeUi.worktreeCleanup` (the split counterparts, still Session-scoped); `workspace.checkResources` (read-only existence probe over a caller-supplied folder list — same trust as the already-admitted `directoryPicker.list`); `session.resumeQueue` (wakes the caller's own Session queue, like `session.updateQueue`) |
| admin (5 new + 1 moved) | `workspace.updateEnvironment` (rewrites *raw host directories* addressed by `environmentId`, which is not a Session/Workspace id the ownership guard could check); `agentPresets.label` (stays admin-side with the rest of its namespace); `execHostOption.connect`, `createWorkspace`, `watchHosts`; and **`execHostOption.listDirectories` moves user → admin** — the namespace is host-addressed now: it enumerates/connects every configured execution host and can create placeholder workspaces |

**Whole-UI gating** sees no new UI mounting surface from environment fields; the binary
`uiRoleGate` and `uiRoleAgent` policies are untouched. (See §4 for the role evaluation.)

## 4. Multi-user / RBAC at 0.4.0-alpha.1

A case-insensitive sweep over `packages apps` at the tag still returns exactly the standing
baseline:

- `multi.?user|multiuser` → **1** hit, the NSIS `initMultiUser` installer macro
  (`apps/desktop/scripts/windows-directory-installer.mjs:109`);
- `role.?based|\brbac\b` → **1** hit, `packages/api/remote-access/README.md:2` — the non-owner
  Peer policy description.

**New but not local accounts:** `packages/account/` adds DeepSeek **cloud account** sign-in:
`@deepseek-ai/dsh-deepseek-account` ("Sign in to DeepSeek and manage account credentials and
notifications"), `@deepseek-ai/dsh-deepseek-auth` (chooses between the API key and the account
sign-in for one DeepSeek request), and `@deepseek-ai/dsh-deepseek-chat-import` (imports chat
exports as Sessions). This is one DeepSeek Platform credential per host — not a user store, not
roles, not per-local-user permissions. `PrincipalMap` remains
`owner: { readonly kind: 'owner' }` only (`packages/typert/protocol/src/types.ts:455-461`).

**Role-based whole-UI evaluation:** unchanged in substance. Upstream still has no local role
model to reuse; dsh-login's binary admin/ordinary gate already ships and the three existing
levers (boot-graph filter, `graphFor`, wire allow-list) are the right places for arbitrary named
roles. Feasible entirely in-plugin at roughly 1–2 days (role field in `users.ts`, per-role UI
policy resolver, per-role wire policy, roles echoed by capabilities, one shared policy module),
with the `/api` allow-list remaining the real security boundary and page/UI filtering
presentation-only. §4 condition (a) in [`docs/role-based-ui-gating.md`](role-based-ui-gating.md)
is still unmet at 0.4.0-alpha.1.

## 5. Live verification (fresh DSH_HOME, packed tarball, 0.4.0-alpha.1)

`DSH_HOME=E:\code\dsh-login\.tmp-live-alpha\home`, packed `islibaodong-dsh-login-0.3.32.tgz`
installed into a fresh `web` profile, `dsh web --host 127.0.0.1 --port 3991 --no-open` on the
alpha CLI (profile `node_modules/@deepseek-ai/dsh/lib/bin.js`), Node 24.22.3.

| Probe | Result |
|---|---|
| anonymous `GET /` | **302 → `/login`** |
| `GET /login` | **200** |
| anonymous `GET /api/auth/me` | **401** |
| `GET /?token=bogus` | **401** |
| anonymous `POST /api/pluginManager.listPlugins` | **401** |
| first-visit setup → `{"ok":true}` + `Set-Cookie` | **200** |
| admin `GET /api/auth/me` | `{"username":"root","isAdmin":true,"usersSidebarVisible":true}` |
| admin capabilities | **345 methods** (346 surface minus the one `HOST_INTERNAL`) |
| create ordinary user `alice` / login | **201** / **200** |
| `alice` capabilities | **159 methods** (strict subset of the admin set; includes all ten `worktreeUi.*`, `session.resumeQueue`, `workspace.checkResources`; no new admin method; none of the 10 retired names) |
| `alice` `POST /api/pluginManager.listPlugins` | **403** |
| admin same (dot-form endpoint) | **404** — dot path is not the alpha HTTP route |
| `alice` `GET /api/auth/admin/users` | **403** |
| admin `GET /` | **200** (56,281 B), contains `__DSH_BOOT__` |

The alpha slash-form endpoints were also probed as ordinary user and admin (the path is
`/api/<method>`, e.g. `/api/workspace/checkResources`):

| Endpoint (as `/api/...`) | alice | admin |
|---|---|---|
| `workspace/checkResources` | 200 `ok:true` (returns the missing-folder `unavailable` shape) | 200 `ok:true` |
| `workspace/updateEnvironment` | wire-correct **forbidden** envelope | passes the wall: upstream `workspace/environment…not-found` |
| `session/resumeQueue` | passes the wall: upstream `session/not-found` | same |
| `agentPresets/label` | wire-correct **forbidden** envelope | upstream `session/not-found` |
| `session/page` (retired) | forbidden envelope | **404** — not on the alpha wire |

**Profile setup note (environment, not a plugin defect):** the alpha CLI's `dsh plugin --profile web add`
created the profile but pnpm 11.28.5 refused the four build scripts
(`@deepseek-ai/dsh-subprocess-local@0.4.0-alpha.1`, `koffi@3.1.1`, `node-pty@1.2.0-beta.15`,
`protobufjs@7.6.6`; `ERR_PNPM_IGNORED_BUILDS`). Adding an `allowBuilds` map for those four to the
profile's `pnpm-workspace.yaml` made the add complete, but the profile's `dsh.json` did not gain
the bundle automatically, so `@islibaodong/dsh-login` was appended to `dsh.profile.bundles` by
hand (the profile's manifest is plain JSON). The server log (`server.log`) had no errors.

## 6. Repo verification

| Gate | Result |
|---|---|
| dependency re-pin | `devDependencies` → dsh packages `^0.4.0-alpha.1`, cordis `~4.2.2-alpha.3`, include/loader `~1.2.2-alpha.3`, schemastery `~3.20.2-alpha.3`; `@deepseek-ai/dsh` dependency → `^0.4.0-alpha.1`; peer ranges append `|| >=0.4.0-alpha.1 <0.5.0-0`; lockfile regenerated with a fresh `npm install` (710 packages) after removing the old lock + `node_modules` (the incremental install first hit an ERESOLVE between old locked cordis 4.2.1 and the new dev pin) |
| `npx vitest run` | **26 files / 341 tests green**, exit 0 (Node 24.22.3) |
| `node --import tsx/esm tests/runner.mjs` | **40 passed** |
| `npm run verify:imports` | ok |
| `npm run build` | clean; `dist/client.js` byte-identical (55,024 B); `dist/index.js` + map moved; `dist/` committed with the source change |
| `git diff --exit-code -- dist/` (CI gate) | satisfied after commit |
