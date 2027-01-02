# Role-based whole-UI gating — evaluation (2026-11-10; re-verified through 2027-01-02 — see the log at the end)

**Status: binary whole-UI gate shipped (admin vs ordinary, `uiRoleGate`);
arbitrary named roles evaluated, not implemented.** Upstream DSH still exposes no
per-role UI control (no native accounts, no identity UI, no role model), so any
role model is dsh-login's own — and today's gate is binary: **admin** vs
**ordinary user**.

## 1. What ships today (verified at dsh-login 0.3.12 / DSH 0.2.2-rc.1)

| Layer | Module | Model |
|-------|--------|-------|
| Page / whole UI | `src/policy/ui-gate.ts` (`applyUiGate` → `filterBootGraph`) | `ADMIN_ONLY_UI_PLUGINS` deny-list applied to `window.__DSH_BOOT__` entries + batches |
| Wire / `/api` | `src/lib/api-filter.ts` (`classifyWireMethod`) | `USER_ALLOWED` (124 of 204) / `ADMIN_ONLY_METHODS` (79) / host-internal |
| Two-segment domains | `src/policy/capabilities.ts` (`ADMIN_ONLY_TWO_SEGMENT_DOMAINS`) | admin-only deny-list |
| Identity | `src/state/users.ts` (`isAdmin: boolean`), `src/state/session.ts` | boolean, no role field |
| Discovery | `src/policy/capabilities.ts` (`deriveCapabilities`) | per-identity methods/domains/uiPlugins, echoed by `GET /api/auth/capabilities` |

Enforcement seams: the `/api` bridge wall (`apiBridgeAuth`), the dispatch-seam
guard (`dispatch-guard.ts` — `dispatchRpc`/`openWireStream`, issue #11), and the
page gate (`uiRoleGate`). All three resolve identity to `isAdmin`.

The boot-graph half is already a **pure per-entry JSON transform**: `entries`
rows are kept or dropped by id, batches are re-emitted with the surviving ids,
empty batches disappear, and every unexpected shape fails open (serving the
original HTML). Nothing about it is hard-wired to two roles — only the
`DENIED_IDS` set is a constant.

## 2. What "整个 UI 按角色权限控制" would require

1. **Role storage** — `users.ts` record gains `role: string` (the JSON store is
   `${password}_USERS`); `isAdmin` becomes `role === 'admin'`, kept as a derived
   accessor so every existing seam keeps working during migration; the first
   user is forced admin exactly as today.
2. **Role → UI plugin policy** — `DENIED_IDS` becomes a per-role resolver
   (`uiPolicyFor(role)`), and `applyUiGate(html, role)` selects it. The filter
   itself needs no change (per-entry, per-batch, fail-open).
3. **Role → wire policy** — `classifyWireMethod` already returns one of three
   buckets; a role policy adds a bucket per role (`USER_ALLOWED` subsets) and
   `deriveCapabilities(role)` derives the advertised surface from the same
   policy, so UI and API cannot disagree.
4. **Admin surface** — the settings panel needs a role editor (assign a role per
   user) and `GET /api/auth/capabilities` should echo `role` next to `isAdmin`.
5. **Single policy source** — the three seams must consume one module
   (`rolePolicy.ts`), otherwise a role added at the page gate but not at the
   dispatch seam produces "UI hidden, API open" drift (the exact failure class
   issue #11 fixed in the other direction).

## 3. Feasibility verdict

**Feasible without any upstream change.** The three hard parts already exist:
a per-request boot-graph rewrite, a bucketed wire classifier, and a JSON user
store. Adding a role field and a policy resolver is additive work in
`users.ts` + `ui-gate.ts` + `capabilities.ts` + `api-filter.ts` + the settings
panel bundle, plus tests. Rough effort: **1–2 days**, dominated by tests and the
settings-panel UI rather than by the gate itself.

**Bounds that do not go away:**

- *Per-package granularity only* — hiding one slot/section inside an allowed
  bundle still needs dsh-login's own client half to wrap the slot registry.
- *Presentation-only* — the `/api` allow-list stays the security boundary; a
  role that hides a plugin from the page does not remove the method from a
  hand-crafted call.
- *Dev-mode HMR bypass* — a `pnpm run dev:web` rebuild re-syncs the full roster.
- *Upstream RBAC is not a substitute* — `packages/api/remote-access` authorizes
  **non-owner** peers only; every dsh-login user arrives as an owner principal,
  so its role engine never applies to them.

## 4. Recommendation

Do not implement on speculation: the two-role split already covers the
login-gateway use case, and the `feat/harden-workspace-mutations` branch is
explicitly paused waiting for upstream per-role UI control. Revisit when either
(a) upstream ships a role/principal model that gives dsh-login users a
non-owner identity, or (b) a deployment needs more than admin/ordinary (e.g.
per-team plugin visibility). At that point the change is the five items in §2,
with `rolePolicy.ts` as the one source of truth for all three seams.

Status of (a) as of 2026-11-18, re-checked 2026-11-19: upstream has implemented
an unreleased Peer-based authentication Provider registry
(`connection.authentication`) that lets a plugin supply its own
Peer/principal — the *mechanism* for a non-owner identity now exists in the
backlog, but no role or authorization model sits on top of it, and the seam is
still absent at `dsh-v0.2.2-rc.5`, so (a) is still open (§5, 11-18 and 11-19
entries).

## 5. Re-verification log

**2026-11-11 (scheduled watch)** — re-checked against upstream master tip
`fcc0ad4621` (still 811 commits past the newest tag `dsh-v0.2.2-rc.1`; still no
`dsh-v0.2.2` stable tag, no new release on npm):

| Claim in §2 | Re-verified evidence at the master tip |
|---|---|
| Page gate is a per-request transform | `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`; the graph row `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` at `packages/client/modules/src/index.ts:635`; `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139` |
| No upstream role model to reuse | `git grep -nEi 'multi.?user\|multiuser\|role.?based\|\brbac\b' origin/master -- packages apps` = 1 hit, `packages/api/remote-access/README.md:2`; that engine "never checks" the owner principal, and every dsh-login user is an owner |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.12: 124 / 79 / 1 of 204 (`src/lib/api-filter.ts`) |
| No upstream RFC pending | upstream repo public, 0 open issues, `pushed_at` 2026-11-04T13:06:39Z; issue search for multi-user / rbac / login+accounts = 0 hits |

One new observation: upstream now renders index pages **per Peer**
(`snapshotFor(peer.principal)`, so a liveshare viewer page opens with that
viewer's grants). That makes the page-render seam peer-aware, which is the shape
a future role model would ride — but dsh-login identities are owner principals,
so it carries no role for them today. Verdict and effort estimate in §3/§4
stand; do not implement until (a) or (b) in §4 fires.

**2026-11-14 (scheduled watch, DSH 0.2.2-rc.3 → dsh-login 0.3.14)** — re-checked
at the rc.3 tag `38a6a5c965`:

| Claim in §2 | Re-verified evidence at the rc.3 tag |
|---|---|
| Page gate is a per-request transform | `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`; the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`; `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139` — **all three at the same lines as 11-11** |
| No upstream role model to reuse | `git grep -nEi 'multi.?user\|multiuser\|role.?based\|\brbac\b' dsh-v0.2.2-rc.3 -- packages apps` = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline); no account store exists upstream |
| Wire classifier is bucketed | now 140 / 85 / 1 of 226 at dsh-login 0.3.14 (`src/lib/api-filter.ts`) — the +1 (`deepseekChatImport.limits`) is owner-only upstream and lands in USER because every dsh-login user is an owner principal |

New radar item that touches this evaluation: the unreleased master backlog
(`rc.3..origin/master`) contains an in-progress **authentication-provider seam
in the gateway** (`packages/api/gateway` stream-server/client rewrites plus a
new `tests/authentication-provider.host.spec.ts`). If a future release ships a
non-owner principal model on that seam, condition (a)/(b) in §4 could fire with
an upstream-provided principal instead of a dsh-login-declared one — re-read
§3/§4 when the next DSH release carries it. Verdict and effort estimate
unchanged today.

**2026-11-15 (scheduled watch)** — no new DSH release (npm `next` still
0.2.2-rc.3; newest tag still `dsh-v0.2.2-rc.3`; origin/master tip still
`39163dd30f` — byte-identical to the 11-14 state, so the 11-14 table's evidence
carries over; re-confirmed by grep anyway):

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`; the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`; `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139` — re-grepped at the `dsh-v0.2.2-rc.3` tag, same lines as 11-14 |
| No upstream role model to reuse | `git grep -nEi 'multi.?user\|multiuser\|role.?based\|\brbac\b' 39163dd30f -- packages apps` = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline); backlog past rc.3 still 608 commits, tip unchanged |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.14: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`); drift radar at the rc.3 checkout = 226 == 226, added [] removed [] |

Verdict and effort estimate in §3/§4 unchanged; the gateway auth-provider radar
(11-14) still stands — tip unchanged, nothing new to re-read.

**2026-11-15 (scheduled watch)** — re-checked after the 11-14 rc.3 adaptation
(dsh-login 0.3.14): **zero upstream movement since the 11-14 watch** —
origin/master tip still `39163dd30f` (2026-11-13 15:37 +0800), backlog still
608 commits past `dsh-v0.2.2-rc.3`, no new tag, every npm peer `next` still
0.2.2-rc.3, `@islibaodong/dsh-login` `latest` still 0.3.14.

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | all three levers confirmed at the same lines as 11-14: `renderIndex(html, peer)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', …)` at `packages/api/remote-access/src/index.ts:139` |
| No upstream role model to reuse | grep at BOTH `origin/master` tip and the rc.3 tag = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline) |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.14: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`) |

Nothing new to act on. The gateway auth-provider WIP is unchanged (same tip,
no new commits), so §4's condition (a)/(b) has not fired. Verdict and effort
estimate unchanged.

**2026-11-16 (scheduled watch)** — no new DSH release (newest tag still
`dsh-v0.2.2-rc.3`; origin/master tip still `39163dd30f` — zero upstream movement
since the 11-14 watch; every npm peer `next` still 0.2.2-rc.3;
`@islibaodong/dsh-login` `latest` still 0.3.14):

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | at the rc.3 tag all three levers sit at the same lines as 11-14: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', …)` at `packages/api/remote-access/src/index.ts:139`. NEW tip-level look at `39163dd30f`: the `renderIndex` implementation has moved to `packages/host/webserver/src/index.ts:867` and the inject logic now lives in `packages/host/webserver/src/injections.ts` (`renderIndexInjections`) — unreleased-backlog refactor only, signature and per-request transform shape unchanged, lever intact |
| No upstream role model to reuse | recurring grep at BOTH the master tip and the rc.3 tag = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline) |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.14: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`); drift radar at the rc.3 checkout = 226 == 226, added [] removed [] |

Nothing new to act on: the gateway auth-provider WIP is unchanged (same tip),
so §4's condition (a)/(b) has not fired. Verdict and effort estimate unchanged.


**2026-11-17 (scheduled watch)** — no new DSH release (newest tag still
`dsh-v0.2.2-rc.3` → `38a6a5c965`; origin/master tip still `39163dd30f`, backlog
still 608 commits; every npm peer `next` still 0.2.2-rc.3;
`@islibaodong/dsh-login` `latest` now 0.3.15). dsh-login 0.3.15 (the 用户管理
main-sidebar rework) is current, released 2026-11-17.

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | at the rc.3 tag all three levers sit at the same lines as 11-14: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', …)` at `packages/api/remote-access/src/index.ts:139`. Tip-level look at `39163dd30f` still shows the unreleased refactor: `renderIndex` at `packages/host/webserver/src/index.ts:867`, inject logic in `packages/host/webserver/src/injections.ts` (`renderIndexInjections`) — signature/shape unchanged, lever intact |
| No upstream role model to reuse | recurring grep at BOTH the master tip `39163dd30f` and the `dsh-v0.2.2-rc.3` tag = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline) |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.15: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`, pinned by `tests/wire-surface.spec.ts`); drift radar at the rc.3 checkout = 226 == 226, added [] removed [] |

Nothing new to act on: the tip is byte-identical to 11-14/15/16, so the gateway
auth-provider WIP has not moved and §4's condition (a)/(b) has not fired.
Verdict and effort estimate (≈1–2 days) unchanged.

**2026-11-18 (scheduled watch, DSH 0.2.2-rc.4 → dsh-login 0.3.17)** — new release
`dsh-v0.2.2-rc.4` → `3f321d32bf`; origin/master tip moved `39163dd30f` →
`ca33fd6843` (backlog 608 → **1407** commits). dsh-login 0.3.17 is the re-pin onto
rc.4 (226 → 226, buckets 140 / 85 / 1 unchanged — see
[`docs/adapt-dsh-0.2.2-rc.4.md`](adapt-dsh-0.2.2-rc.4.md)).

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | at the rc.4 tag all three levers sit at the same lines as 11-14: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139`. Tip `ca33fd6843`: `renderIndex` at `packages/host/webserver/src/index.ts:867`, inject logic in `packages/host/webserver/src/injections.ts` — same unreleased refactor, signature/transform shape unchanged, lever intact |
| No upstream role model to reuse | recurring grep at the `dsh-v0.2.2-rc.4` tag AND the new tip `ca33fd6843` = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline). No account store, no role field, no permission matrix |
| Wire classifier is bucketed | at dsh-login 0.3.17: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`, pinned by `tests/wire-surface.spec.ts`); drift radar at the checkout = 226 == 226, added [] removed [] (the rc.3→rc.4 range touches no remote-decorated source) |

**The 11-14 "gateway auth-provider WIP" radar has graduated**: it is now an
*implemented, unreleased* architecture — Peer-based authentication Providers.
`ConnectionAuthentication` sits at `packages/client/connection/src/lib/authentication.ts:14`
as service `connection.authentication`, injected at
`packages/client/connection/src/index.ts:129` and consumed at
`packages/client/connection/src/rpc-host.ts:80`; the rationale note is
`.agents/notes/implemented/architecture/2026-11-07-browser-authentication-providers.md`
(+ `.zh.md` / `.i18n.yaml`), covered by
`packages/api/gateway/tests/authentication-provider.host.spec.ts`. An
`AuthenticationProvider` synchronously returns an **existing live Peer** or
`undefined`; Providers are tried in registration order; the **Host fixes
`peer.principal` at Peer creation**, and the note is explicit that the
**Remote product itself is not implemented** (no role model, no invitation UI).
None of it exists at rc.4 (greps for `connection.authentication` at the tag
return nothing).

Why this matters here, and why §4's condition (a) still has not fired:

- It gives a plugin a way to mint its **own** Peer/principal instead of arriving
  as the default owner Token Peer — the mechanical half of condition (a). What
  it does **not** give is any role/authorization model above the Peer: no
  admin/ordinary split, no per-package visibility rule. So the five items in §2
  are unchanged, and the role store stays dsh-login's.
- It is a **compatibility** item first: when that seam ships, all five
  `webserver/*` events become instance-scoped (the `webServer` service is the
  dispatch subject; `global: true` is the opt-out), and route registration gains
  explicit `anonymous` / `required` / `deny` policy with omission meaning
  `required`. The `webserver/index-inject` listener this plugin mounts is an
  ordinary listener, so it would be filtered by server instance rather than
  broadcasting from the Cordis root — exactly the kind of change that silently
  narrows a UI gate. Re-check it in the first release that carries the seam.

Nothing new to act on today: verdict and effort estimate (≈1–2 days) stand; the
next watch should read the authentication note's integration counterpart
(`2026-11-07-browser-authentication-development.md`) before deciding whether a
Provider-based identity is worth adopting over the current login wall.

**2026-11-19 (scheduled watch, DSH 0.2.2-rc.5 → dsh-login 0.3.18)** — new release
`dsh-v0.2.2-rc.5` → `9c2670d3bc`; origin/master tip moved `ca33fd6843` →
`2e39e70496` (backlog 1407 → **1640** commits). dsh-login 0.3.18 is the re-pin
onto rc.5 (226 → 226, buckets 140 / 85 / 1 unchanged — see
[`docs/adapt-dsh-0.2.2-rc.5.md`](adapt-dsh-0.2.2-rc.5.md)).

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | at the rc.5 tag all three levers sit at the same lines as 11-18: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139`. The `rc.5..origin/master` backlog (1640 commits) is where the instance-scoping refactor lives; **none of it is in the release** |
| No upstream role model to reuse | recurring grep at the `dsh-v0.2.2-rc.5` tag = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline). No account store, no role field, no permission matrix. `git grep connection.authentication` at the tag returns **nothing** (exit 1) — the auth-Provider registry is still unreleased |
| Wire classifier is bucketed | at dsh-login 0.3.18: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`, pinned by `tests/wire-surface.spec.ts`); drift radar at the checkout = 226 == 226, added [] removed [] (the rc.4→rc.5 range's one behaviour change — route-aware web-search provider selection — touches no remote-decorated source) |

Condition (a) has not fired: the mechanism is still backlog-only, and no role
model sits above the Peer. Verdict and effort estimate (≈1–2 days) unchanged.
The compatibility item from the 11-18 entry — `webserver/index-inject` becoming
instance-scoped — also has **not** shipped; re-check it in the first release
whose tag contains `connection.authentication`. Live evidence that the current
three-lever design still enforces under rc.5 is in the adaptation doc (§4:
owner 225 / user 140, alice 403 on the admin route).

**2026-11-20 (scheduled watch)** — **zero upstream movement since 11-19**: newest tag still
`dsh-v0.2.2-rc.5` → `9c2670d3bc`, origin/master tip still `2e39e70496`, backlog still
1640 commits past rc.5; npm `latest`/`next` both 0.2.2-rc.5 (`latest` promoted from rc.1, a
dist-tag move only). dsh-login 0.3.18 stays current.

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | at the rc.5 tag all three levers sit at the same lines as 11-19: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139`; the instance-scoping refactor in `injections.ts` is still backlog-only |
| No upstream role model to reuse | `git grep -nEi 'multi.?user\|multiuser\|role.?based\|\brbac\b' 9c2670d3bc -- packages apps` = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline); `git grep connection.authentication` at the tag returns nothing — no auth-Provider seam, no account store, no role field |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.18: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`, pinned by `tests/wire-surface.spec.ts`); no upstream commits since 11-19, so the 226 == 226 radar stands |

Verdict (feasible) and effort estimate (≈1–2 days) unchanged; §4 condition (a) still has not
fired, and the `webserver/index-inject` instance-scoping compatibility item has not shipped.

**2026-11-21 (scheduled watch)** — **zero upstream movement since 11-20**: newest tag still
`dsh-v0.2.2-rc.5` → `9c2670d3bc`, origin/master tip still `2e39e70496`, backlog still
1640 commits past rc.5; npm `latest`/`next` both 0.2.2-rc.5; GitHub's newest release is still
`dsh-v0.2.2-rc.5`. dsh-login 0.3.18 stays current.

| Claim in §2 | Re-verified evidence |
|---|---|
| Page gate is a per-request transform | at the rc.5 tag all three levers sit at the same lines as 11-20: `renderIndex(html: string, peer: PeerScope)` at `packages/host/webserver/src/index.ts:738`, the `{ kind: 'global', name: '__DSH_BOOT__', value: graph }` row at `packages/client/modules/src/index.ts:635`, `webCtx.on('webserver/index-inject', (table, peer) => …)` at `packages/api/remote-access/src/index.ts:139`; the master-tip refactor (`renderIndex` at `packages/host/webserver/src/index.ts:867`, inject rows in `packages/host/webserver/src/injections.ts`) is still unreleased |
| No upstream role model to reuse | `git grep -nEi 'multi.?user\|multiuser\|role.?based\|\brbac\b' dsh-v0.2.2-rc.5 -- packages apps` = exactly 1 hit, `packages/api/remote-access/README.md:2` (the standing baseline); `git grep connection.authentication` at the tag returns nothing — no auth-Provider seam in the release, no account store, no role field |
| Wire classifier is bucketed | unchanged at dsh-login 0.3.18: 140 / 85 / 1 of 226 (`src/lib/api-filter.ts`, pinned by `tests/wire-surface.spec.ts`); live `enumerateWireSurface` = 226 == 226, added [] removed [] (zero upstream commits since 11-18) |

Verdict (feasible) and effort estimate (≈1–2 days) unchanged; §4 condition (a) still has not
fired, and the `webserver/index-inject` instance-scoping compatibility item has not shipped.
Live evidence that the current three-lever design still enforces under rc.5: `/` 302, `/login` 200,
anonymous capabilities 401 on the running GUI (source-link install of 0.3.18).

### 2026-11-22 — re-checked at DSH **0.2.3-alpha.1**

New release: `dsh-v0.2.3-alpha.1` (`d98f5d6851`); dsh-login 0.3.19. The admission architecture
changed (see [`docs/adapt-dsh-0.2.3-alpha.1.md`](adapt-dsh-0.2.3-alpha.1.md) §2–§3), but the
whole-UI gating seams are the same shape:

| Claim in §2 | Re-verified evidence at the alpha.1 tag |
|---|---|
| Page gate is a per-request transform | `renderIndex(html, peer: PeerScope)` still per request (`packages/host/webserver/src/index.ts`); `webserver/index-inject` now emits `(table, peer)` and the table row is still the mutable `__DSH_BOOT__` splice point (`packages/client/modules/src/index.ts:604-639`); `graphFor(peer.principal)` at `client/modules/src/index.ts:720-722` |
| Filtering must be consistent | `packages/client/modules/src/manifest.ts:101-113` still requires every `WebBootEntry` to belong to exactly one `WebBootBatch`; trimming `entries` without matching `batches` still breaks activation |
| HMR re-send survives only one seam | `packages/client/hmr/src/plugin-events.ts:77,97` re-sends `graphFor(follower.principal)`, so an `index-inject`-only splice would be undone on the next rebuild — wrapping `clientModules.graphFor` remains required |
| `webserver/authorize` cannot gate roles | the bail event sees `WebAuthRequest` (headers/method/url/transport) and a policy string, **not** a resolved principal; it can allow/deny traffic, not choose a role's UI |
| No upstream role model to reuse | `PrincipalMap` still declares only `owner` (`packages/typert/protocol/src/types.ts:455`); the new `connection.authentication` registry landed, so a plugin *can* mint Peers with its own principal kind — but every business package must then register a policy for that kind through `remoteAccess.registerPolicy(kind, policy)`, and `/api` exact routes stay owner-only |
| Wire classifier is bucketed | 146 / 117 / 1 of **264** (`src/lib/api-filter.ts`, pinned by `tests/wire-surface.spec.ts`); fixture dumped from the tag worktree, `dshVersion 0.2.3-alpha.1` |

Verdict (feasible, ≈1–2 days) and §4 condition (a) unchanged: implementation still means one shared
role policy feeding the boot-graph filter, the `graphFor` wrapper and the wire allow-list. The
provider registry makes a *custom* non-owner principal kind technically possible for the first time,
but it does not give the browser a role: dsh-login users remain owner Peers, and package-level
filtering stays enforcement-by-omission (bundles are served anonymously).


### 2026-11-25 — re-checked at DSH 0.2.3-alpha.2 (no movement since 11-22)

No release after alpha.2: tag `dsh-v0.2.3-alpha.2` → `4b399c39a6` is still the `origin/master`
tip (0 commits past the tag), npm `alpha` = 0.2.3-alpha.2 and `latest`/`next` = 0.2.2-rc.5;
dsh-login 0.3.20 stays current. The 11-22 table therefore carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.2 tag |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and the `__DSH_BOOT__` row stays the mutable splice point; since alpha.1 core owns an exact `/` route, so 0.3.20 additionally claims GET/HEAD `/` on `webserver/request` (see `docs/adapt-dsh-0.2.3-alpha.2.md`) — the gate itself is unchanged |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455-458`); narrow grep for `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro). No account store, login, role field or identity UI |
| Wire classifier is bucketed | 146 / 117 / 1 of **264** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.2`, pinned by `tests/wire-surface.spec.ts`) |

Verdict (feasible in-plugin, ≈1–2 days) and §4 condition (a) unchanged: every dsh-login user
still arrives as an owner Peer, and upstream RBAC still authorizes non-owner Peers only.


### 2026-11-26 — re-checked at DSH 0.2.3-alpha.2 (still no movement since 11-22)

Third consecutive watch with no new release (11-24, 11-25, 11-26): tag `dsh-v0.2.3-alpha.2` → `4b399c39a6` is still the
`origin/master` tip (0 commits past the tag), npm `alpha` = 0.2.3-alpha.2 (`2026-11-22T09:57Z`)
and `latest`/`next` = 0.2.2-rc.5; dsh-login 0.3.20 stays current. The 11-22 table therefore
carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.2 tag |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and the `__DSH_BOOT__` row stays the mutable splice point; the core exact `/` route still means 0.3.20 claims GET/HEAD `/` on `webserver/request` — the gate itself is unchanged |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455-458`); narrow grep for `multi.?user|multiuser|role.?based|\bRBAC\b` over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro). No account store, login, role field or identity UI |
| Wire classifier is bucketed | 146 / 117 / 1 of **264** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.2`, pinned by `tests/wire-surface.spec.ts`) |

Verdict (feasible in-plugin, ≈1–2 days) and §4 condition (a) unchanged: no upstream movement,
so the three-lever design (boot-graph filter + `clientModules.graphFor` wrapper + wire allow-list)
remains the implementation path, with the `/api` allow-list as the real boundary.

### 2026-11-27 — re-checked at DSH 0.2.3-alpha.2 (fourth consecutive watch without a release)

Still no release after alpha.2: tag `dsh-v0.2.3-alpha.2` → `4b399c39a6` is the `origin/master` tip
(0 commits past it, `git ls-remote` authoritative), npm `alpha` = 0.2.3-alpha.2 and
`latest`/`next` = 0.2.2-rc.5, GitHub's newest release = alpha.2; dsh-login 0.3.20 stays current.
The 11-22 table carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.2 tag |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and the `__DSH_BOOT__` row stays the mutable splice point; the core exact `/` route still means 0.3.20 claims GET/HEAD `/` on `webserver/request` — and with the harness checkout now ON the alpha.2 tag this hook is verified **live**, not only by tests: `/` → 302 `/login`, `/login` 200, anonymous `/api/auth/capabilities` 401 on 127.0.0.1:3080 |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`); narrow grep for `multi.?user\|multiuser\|role.?based\|\bRBAC\b` over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro). No account store, login, role field or identity UI |
| Wire classifier is bucketed | 146 / 117 / 1 of **264** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.2`, pinned by `tests/wire-surface.spec.ts`); the live `enumerateWireSurface('E:/code/deepseek-harness')` cross-check now runs against the alpha.2 checkout and stays **264 == 264**, `added []` `removed []` |

Verdict (feasible in-plugin, ≈1–2 days) and §4 condition (a) unchanged: every dsh-login user still
arrives as an owner Peer (upstream RBAC authorizes non-owner Peers only), so the implementation
path remains one shared role policy feeding the boot-graph filter, the `clientModules.graphFor`
wrapper and the wire allow-list.

### 2026-11-30 — re-checked at DSH 0.2.3-alpha.3 (first feature release after alpha.2)

Alpha.3 shipped (`dsh-v0.2.3-alpha.3` → `841f76d3c5`, npm `alpha` published
2026-11-28T12:35:25.749Z; 1150 commits). It is a feature release (Office preview, read-aloud,
connectors, IM, voice input; vendor bump to cordis 4.2.0-alpha.2 / schemastery 3.20.0-alpha.2 /
loader 1.2.0-alpha.2), so the table was re-verified **on the new tag**, including the first
client-module change since the gate shipped:

| Claim in §2 | Re-verified evidence at the alpha.3 tag (`841f76d3c5`) |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is still the wrapper dsh-login uses; the `__DSH_BOOT__` global row is unchanged. Live alpha.3 boot (npm runtime, port 52136): `/` → **302** `/login`, `/login` **200**, anonymous `/api/auth/capabilities` **401**; `applyUiGate` on the real alpha.3 alice page preserves `rev`/`release`/88 entries/3 batches, and removing a synthetic `@linxin666` id from the graph hides it while core + login entries survive |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`); same narrow grep over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser`). The only production augmentation is Liveshare `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:17`). The `remoteAccess` seam (`registerPolicy`/`decide`/`snapshotFor`, owner bypass, `__DSH_REMOTE_ACCESS__` snapshot) is **unchanged**: `git diff alpha.2..alpha.3 -- packages/api/gateway packages/api/remote-access` = 11 files / **+52 −14**, refactor + tests |
| Wire classifier is bucketed | **149 / 149 / 1 of 299** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.3`); live `enumerateWireSurface('E:/code/deepseek-harness-wt-023a1')` = **299 == 299**, `added []` `removed []`. New namespaces: `officePreview` 16 + `readAloud` 5 + `connectors` 4 + `frameForwarding` 2 + `liveshareShares.reconnect` 1 admin, `forgePanel` 6 split, `subagents.selectModelByUser` 1 user |

New risk checked: alpha.3 loads `ui-slots` / `ui-primitives` / `ui-dockkit` as **immediately
dynamic client plugins** (`#9451`), so the served graph can now carry immediate bundles beyond
the login seam. The gate operates on entry **ids**, not on a fixed roster, so it still holds —
proven on the live graph. Caveat recorded for §4: the scratch verification profile installs only
base + web-app + login, so owner and alice graphs are identical there; filtering was exercised by
the composition/unit suite plus the synthetic-id run, not by hiding a real admin bundle.

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. Graduating to **upstream resource-level** policy
would require minting a non-owner principal kind, which the connection layer fixes at Peer
creation — an upstream change, not a config one.

### 2026-12-01 — re-checked at DSH 0.2.3-alpha.3 (no newer release; first watch after the 11-30 adaptation)

No release after alpha.3: tag `dsh-v0.2.3-alpha.3` → `841f76d3c5` is still the `origin/master` tip
(0 commits past the tag, `git ls-remote` authoritative), npm `alpha` = 0.2.3-alpha.3 and
`latest`/`next` = 0.2.2-rc.5, GitHub's newest release = alpha.3; dsh-login 0.3.21 stays current.
The 11-30 table carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.3 tag (`841f76d3c5`) |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is still the wrapper dsh-login uses; the `__DSH_BOOT__` global row is unchanged. The live 11-30 alpha.3 boot proved `/` → **302 `/login`**, `/login` **200**, anonymous `/api` **401**, and that `applyUiGate` preserves `rev`/`release`/88 entries/3 batches while hiding a synthetic admin bundle id. The running 0.2.3-alpha.2 dev tree at **127.0.0.1:3080** (this scheduler session's GUI) confirms the same wall live today: `/` 302, `/login` 200, anonymous `/api/auth/capabilities` 401. |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); narrow grep `multi.?user\|multiuser\|role.?based\|\bRBAC\b` over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`). The only production augmentation is LiveShare `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role field or identity UI. |
| Wire classifier is bucketed | **149 / 149 / 1 of 299** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.3`); re-dump from worktree `E:\code\deepseek-harness-wt-023a1` = **299 == 299**, fixture byte-identical (`added []` / `removed []`), pinned by `tests/wire-surface.spec.ts`. |

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. The alpha.3 release did not change the conclusion:
every dsh-login user still arrives as an **owner Peer**, and upstream RBAC still authorizes
non-owner Peers only.

### 2026-12-02 — re-checked at DSH 0.2.3-alpha.3 (no newer release; second watch after the 11-30 adaptation)

No release after alpha.3: tag `dsh-v0.2.3-alpha.3` → `841f76d3c5` is still the `origin/master` tip
(0 commits past the tag, `git ls-remote` authoritative), npm `alpha` = 0.2.3-alpha.3
(`latest`/`next` = 0.2.2-rc.5), GitHub's newest release = alpha.3; dsh-login 0.3.21 stays current.
The 11-30 table carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.3 tag (`841f76d3c5`) |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is still the wrapper dsh-login uses; the `__DSH_BOOT__` global row is unchanged. The 11-30 live alpha.3 boot proved `/` → **302 `/login`**, `/login` **200**, anonymous `/api` **401**, and that `applyUiGate` preserves `rev`/`release`/88 entries/3 batches while hiding a synthetic admin bundle id. Today's running 0.2.3-alpha.2 dev tree at **127.0.0.1:3080** confirms the same wall live: `/` 302, `/login` 200, anonymous `/api/auth/capabilities` and `/api/auth/me` 401. |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); narrow grep `multi.?user\|multiuser\|role.?based\|\bRBAC\b` over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`). The only production augmentation is LiveShare `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role field or identity UI. |
| Wire classifier is bucketed | **149 / 149 / 1 of 299** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.3`); re-dump from worktree `E:\code\deepseek-harness-wt-023a1` = **299 == 299**, fixture byte-identical (`added []` / `removed []`), pinned by `tests/wire-surface.spec.ts`. |

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. No release and no upstream change since 12-01, so the
conclusion stands: every dsh-login user still arrives as an **owner Peer**, and upstream RBAC still
authorizes non-owner Peers only.

### 2026-12-03 — re-checked at DSH 0.2.3-alpha.3 (no newer release; third watch after the 11-30 adaptation)

No release after alpha.3: tag `dsh-v0.2.3-alpha.3` → `841f76d3c5` is still the `origin/master` tip
(0 commits past the tag, `git ls-remote` authoritative), npm `alpha` = 0.2.3-alpha.3
(`latest`/`next` = 0.2.2-rc.5), GitHub's newest release = alpha.3; dsh-login 0.3.21 stays current
and its `master` == `origin/master` == `c8aedae`. The 11-30 table carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.3 tag (`841f76d3c5`) |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is still the wrapper dsh-login uses; the `__DSH_BOOT__` global row is unchanged. The 11-30 live alpha.3 boot proved `/` → **302 `/login`**, `/login` **200**, anonymous `/api` **401**, and that `applyUiGate` preserves `rev`/`release`/88 entries/3 batches while hiding a synthetic admin bundle id. Today's running 0.2.3-alpha.2 dev tree at **127.0.0.1:3080** (PID 4284) confirms the same wall live: `/` 302, `/login` 200, anonymous `/api/auth/capabilities` and `/api/auth/me` 401. |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); narrow grep `multi.?user\|multiuser\|role.?based\|\bRBAC\b` (case-insensitive) over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`). The only production augmentation is LiveShare `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role field or identity UI. |
| Wire classifier is bucketed | **149 / 149 / 1 of 299** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.3`); re-dump from worktree `E:\code\deepseek-harness-wt-023a1` = **299 == 299**, fixture byte-identical (SHA-256 `32A636D4…B9659DD`, `added []` / `removed []`), pinned by `tests/wire-surface.spec.ts:74-75,83`. |

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. No release and no upstream change since 12-02, so the
conclusion stands: every dsh-login user still arrives as an **owner Peer**, and upstream RBAC still
authorizes non-owner Peers only.

### 2026-12-04 — re-checked at DSH 0.2.3-alpha.3 (no newer release; fourth watch after the 11-30 adaptation)

No release after alpha.3: tag `dsh-v0.2.3-alpha.3` → `841f76d3c5` is still the `origin/master` tip
(0 commits past the tag, `git ls-remote` authoritative), npm `alpha` = 0.2.3-alpha.3
(`latest`/`next` = 0.2.2-rc.5). At check time dsh-login **0.3.21** was the published latest and its
`master` was `75d124b`; the tree also carried the finished issue #13 fix, released as **0.3.22** in
this run. That release is a pure `/api`-wall change (a raw-route ownership gate for the browser's
`POST /api/session/uploadFileBinary`; see `docs/issue-13-upload-403.md`) — the index-inject gate,
`uiRoleGate`, the `ADMIN_ONLY_UI_PLUGINS` list and the `__DSH_BOOT__` filter are untouched. The 11-30
table carries over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.3 tag (`841f76d3c5`) |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is still the wrapper dsh-login uses; the `__DSH_BOOT__` global row is unchanged. The running dev GUI at **127.0.0.1:3080** (DSH 0.2.3-alpha.2 tree) still proves the wall live: `/` → **302**, `/login` **200**, anonymous `/api/auth/capabilities` and `/api/auth/me` **401**. |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); narrow grep `multi.?user\|multiuser\|role.?based\|\bRBAC\b` (case-insensitive) over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`). The only production augmentation is LiveShare `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). |
| Wire classifier is bucketed | **149 / 149 / 1 of 299** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.3`), pinned against the alpha.3 worktree `E:\code\deepseek-harness-wt-023a1` by `tests/wire-surface.spec.ts` (green in today's 25/325 run; no method added or removed by 0.3.22). |

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. 0.3.22 hardens that boundary (owned-session check on
one raw upload route) without changing the role model, so the conclusion stands: every dsh-login user
still arrives as an **owner Peer**, and upstream RBAC still authorizes non-owner Peers only.

### 2026-12-05 — re-checked at DSH 0.2.3-alpha.3 (no newer release; fifth watch after the 11-30 adaptation)

No release after alpha.3: tag `dsh-v0.2.3-alpha.3` → `841f76d3c5` is still the `origin/master` tip
(0 commits past the tag, `git ls-remote` authoritative; the remote tag list ends at alpha.3), npm
`alpha` = 0.2.3-alpha.3 (`latest`/`next` = 0.2.2-rc.5), GitHub's newest release = alpha.3. dsh-login
**0.3.22** stays current and its `master` == `origin/master` == `b11d6b9`. The 11-30 table carries
over unchanged:

| Claim in §2 | Re-verified evidence at the alpha.3 tag (`841f76d3c5`) |
|---|---|
| Page gate is a per-request transform | `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is still the wrapper dsh-login uses; the `__DSH_BOOT__` global row is unchanged. The running dev GUI at **127.0.0.1:3080** (PID 4284, DSH 0.2.3-alpha.2 tree) still proves the wall live: `/` → **302 `/login`**, `/login` **200**, anonymous `/api/auth/capabilities` and `/api/auth/me` **401**. |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`); narrow grep `multi.?user\|multiuser\|role.?based\|\bRBAC\b` (case-insensitive) over `packages apps` = **2 informational hits** (`packages/api/remote-access/README.md:2`, NSIS `initMultiUser` at `apps/desktop/scripts/windows-directory-installer.mjs:109`). The only production augmentation is LiveShare `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:19`). No account store, login, role field or identity UI. |
| Wire classifier is bucketed | **149 / 149 / 1 of 299** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.3`); re-dump from worktree `E:\code\deepseek-harness-wt-023a1` = **299 == 299**, fixture byte-identical (SHA-256 `32A636D4…B9659DD`, `added []` / `removed []`), pinned by `tests/wire-surface.spec.ts:74-75,83` and green in today's 25/325 run. |

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. The gate that ships today is already role-based at
**package granularity** for the two roles dsh-login owns (`admin` / ordinary — `uiRoleGate` filters
the served `__DSH_BOOT__` graph per request); generalising it to arbitrary named roles is the §2
work (role field, per-role plugin/wire policy, role editor, one shared `rolePolicy.ts`), still
additive and still presentation-only. Every dsh-login user remains an **owner Peer**, and upstream
RBAC still authorizes non-owner Peers only.

### 2026-12-07 — re-checked at DSH 0.2.3-alpha.4 (feature release; adapted as dsh-login 0.3.23)

DSH moved: tag `dsh-v0.2.3-alpha.4` → `da0d9842537f4ce472691d53ad9467eaa5a0b0a8` (737 commits after
alpha.3), npm `alpha` = 0.2.3-alpha.4 (`latest`/`next` = 0.2.2-rc.5). dsh-login 0.3.23 re-cut the
wire to **151 / 164 / 1 of 316**. The §2 table holds:

| Claim in §2 | Re-verified evidence at the alpha.4 tag (`da0d984253`) |
|---|---|
| Page gate is a per-request transform | `packages/host/webserver` and `frontend-static` change by package version only; `webserver/index-inject` still emits `(table, peer)` and `webserver.renderIndex(html, peer)` is unchanged. Live npm alpha.4 boot at **127.0.0.1:52137**: `/` → **302 `/login`**, `/login` **200**, anonymous `/api/auth/capabilities` and `/api/auth/me` **401**; login entry served `immediately`, bundle **200** (51,909 bytes). |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:457`); narrow grep over `packages apps` = **2 informational hits** (remote-access README, NSIS `initMultiUser`). No account store, login, role field or identity UI. alpha.4's new `desktopFiles`, `imConnector` and `sessionAutoResume` surfaces are all host-wide and are admin-only behind dsh-login. |
| Wire classifier is bucketed | **151 / 164 / 1 of 316** (`src/lib/api-filter.ts`, fixture `dshVersion 0.2.3-alpha.4`); live npm alpha.4 capabilities: owner **315 / 58 / 17**, alice **151 / 34 / 1**, owner − alice = exactly **164**. |

Live gate check on the alpha.4 graph: **91 entries / 3 batches**, rev `cc17289bc1ac`, release
`0.2.3-alpha.4`; `@islibaodong/dsh-login/client.js` still injects immediately; a synthetic
`@linxin666/dsh-client-ui-plugin-manager` added to entries + batch 0 is removed by
`filterBootGraph` while 91/3 and the login/settings entries survive, and `applyUiGate(html)`
re-parses to the same graph.

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. Every dsh-login user is still an **owner Peer**,
and upstream RBAC still authorizes non-owner Peers only.

### 2026-12-08 — daily watch at DSH 0.2.3-alpha.4 (no newer release)

No release after alpha.4: `origin/master` is still `da0d984253` (the `dsh-v0.2.3-alpha.4` tag, 0
commits past), npm `alpha` = 0.2.3-alpha.4 (`latest`/`next` = 0.2.2-rc.5), and GitHub's newest release
is alpha.4. dsh-login **0.3.23** stays current (`master` == `origin/master` == `c1e8ff2`). The
2026-12-07 table carries over unchanged; today's re-checks: wire re-dump **316 == 316** (fixture
byte-identical, buckets **151 / 164 / 1**), `PrincipalMap` still **owner only**
(`packages/typert/protocol/src/types.ts:455`, entry at `:457`), the same **2 informational
multi-user/RBAC hits** in `packages apps`, and the full suite **25 files / 325 tests green**.

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-25 — daily watch at DSH 0.4.0-alpha.1 (no newer release)

No release after alpha.1: npm `alpha` = **0.4.0-alpha.1** (`2026-12-23T14:38:31.628Z`),
`next` = 0.3.0-rc.5, `latest` = 0.3.0-rc.4, with the published version list still ending at
alpha.1. GitHub's newest release is `dsh-v0.4.0-alpha.1` (`2026-12-23T13:50:08Z`), and
`origin/master` is still the tag commit `e018ed8b99` (0 commits after it). dsh-login **0.3.32**
stays current (`master` == `origin/master` == `91a3cfe`; tag `v0.3.32` → `91a3cfe`). Today's
re-checks: wire re-dump **346 == 346** (fixture byte-identical, SHA-256
`0A4B267C5D2DCFA9EC068DA1B2ECC23ECD3DD812403E799B15310508190ECDAF`, buckets **159 / 186 / 1**),
`PrincipalMap` still **owner only** (`packages/typert/protocol/src/types.ts:455-461`), and the same
**2 informational multi-user/RBAC hits** in `packages apps`
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`). The full suite is **26 files / 341
tests green** (Node 24.22.3; imports 31/31, legacy runner 40, `dist/` byte-clean). The default
running GUI is still DSH 0.3.0-rc.4 with dsh-login 0.3.31 and was not restarted; the alpha.1 live
check of 0.3.32 used an isolated DSH_HOME and port 3991.

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-24 — DSH 0.4.0-alpha.1 released (also rc.5); adapted as dsh-login 0.3.32

New releases appeared: npm `alpha` = **0.4.0-alpha.1** (`2026-12-23T14:38:31.628Z`; tag
`dsh-v0.4.0-alpha.1` → `e018ed8b99`), and `next` = **0.3.0-rc.5** (`2026-12-23T08:53:49.713Z`;
tag → `42235f1263`); `latest` remains 0.3.0-rc.4. dsh-login **0.3.32** (`v0.3.31` → `33a50a1`
was the previous latest). rc.4 → rc.5 is a wire no-op (339); rc.5 → alpha.1 moves the wire
**339 → 346** (+17 / −10), buckets **159 user / 186 admin / 1 host-internal**
(`workspace.checkResources`, `session.resumeQueue` and ten `worktreeUi.*` user-side;
`workspace.updateEnvironment`, `agentPresets.label` and the host-addressed `execHostOption.*`
family admin-side). `WIRE_SURFACE_DSH_VERSION` = `0.4.0-alpha.1`.

The whole-UI gate levers did **not** move at alpha.1: `webserver` only moved its
`IndexInjection` types to `src/types.ts`; `clientModules.graphFor(principal)` and the
`webserver/index-inject` two-argument per-peer hook are unchanged, so the shipped binary
`uiRoleGate` keeps working (live verified: admin `/` returns the boot graph; alice capabilities
159 vs admin 345). The dispatch guard did change for the new workspace-environment follow frames
(see [`docs/adapt-dsh-0.4.0-alpha.1.md`](adapt-dsh-0.4.0-alpha.1.md) §2.1) — not a role model.

**No upstream role model:** `PrincipalMap` still declares only `owner`
(`packages/typert/protocol/src/types.ts:455-461`); `git grep` over `packages apps` still yields
**1** `multi.?user|multiuser` hit (NSIS `initMultiUser`, `apps/desktop/scripts/windows-directory-installer.mjs:109`)
and **1** `role.?based|\brbac\b` hit (`packages/api/remote-access/README.md:2`). The new
`packages/account` packages (`deepseek-account` / `deepseek-auth` / `deepseek-chat-import`) are a
single-host **DeepSeek cloud account sign-in**, not local multi-user accounts, roles, or
per-local-user permissions.

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-23 — daily watch at DSH 0.3.0-rc.4 (no newer release)

No release after rc.4: npm `latest`/`next` = 0.3.0-rc.4 (`2026-12-17T12:17:16Z`), `alpha` =
0.3.0-alpha.1, the version list still ends at rc.4, and GitHub's newest release is
`dsh-v0.3.0-rc.4` (`2026-12-17T11:51:53Z`). `origin/master` remains `9e7a095561` with no newer tag.
dsh-login **0.3.31** is latest (`master` == `origin/master` == `763e5e5`; tag `v0.3.31` → `33a50a1`).
Today's re-checks: wire re-dump **339 == 339** (fixture byte-identical, SHA-256
`5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`, buckets **158 / 180 / 1**),
`PrincipalMap` still **owner only** (`packages/typert/protocol/src/types.ts:455-458`), the same
**2 informational multi-user/RBAC hits** in `packages apps`
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **26 files / 338
tests green** (imports 31/31, legacy runner 40, `dist/` byte-clean, Node 24.22.3). The local GUI at
127.0.0.1:3080 still serves dsh-login **0.3.31** under DSH **0.3.0-rc.4** (profile dist == repo
dist): `/` → 302 `/login`, `/login` → 200 (zh `DSH 登录`, 25,902 bytes, `dsh-login 已加载` marker),
anonymous `/api/auth/me` and `/api/auth/capabilities` → 401.

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-22 — daily watch at DSH 0.3.0-rc.4 (no newer release)

No release after rc.4: npm `latest`/`next` = 0.3.0-rc.4 (`2026-12-17T12:17:16Z`), `alpha` =
0.3.0-alpha.1, the version list still ends at rc.4, and GitHub's newest release is
`dsh-v0.3.0-rc.4` (`2026-12-17T11:51:53Z`). `origin/master` remains `9e7a095561` with no newer tag.
dsh-login **0.3.31** is latest (`master` was one docs commit ahead of `origin/master`; pushed with
this watch; tag `v0.3.31` → `33a50a1`). Today's re-checks: wire re-dump **339 == 339** (fixture
byte-identical, SHA-256 `5E0E0B7464AF82619B546780A3B6441ED089C16CDDDBD0FBE33752970DBC7E3F`, buckets
**158 / 180 / 1**), `PrincipalMap` still **owner only**
(`packages/typert/protocol/src/types.ts:455-461`), the same **2 informational multi-user/RBAC hits**
in `packages apps` (`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **26 files / 338
tests green** (imports 31/31, legacy runner 40, `dist/` byte-clean, Node 24.22.3). **New live
evidence:** the local GUI at 127.0.0.1:3080 now serves dsh-login (profile 0.3.31): `/` → 302
`/login`, `/login` → 200 (zh `DSH 登录` page with the `dsh-login 已加载` marker), anonymous
`/api/auth/me` → 401; previous watches saw core auth only (`/` 401, `/login` 404).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-21 — daily watch at DSH 0.3.0-rc.4 (no newer release)

No release after rc.4: npm `latest`/`next` = 0.3.0-rc.4 (`2026-12-17T12:17:16Z`), `alpha` =
0.3.0-alpha.1, and GitHub's newest release is `dsh-v0.3.0-rc.4` (`2026-12-17T11:51:53Z`).
`origin/master` remains `9e7a095561` with no newer tag. dsh-login **0.3.30** stays current
(`master` == `origin/master` == `e150dec1d3`; tag `v0.3.30` → `266a3f5`; PR #15 i18n merged on
master, unpublished). Today's re-checks: wire re-dump **339 == 339** (fixture byte-identical,
buckets **158 / 180 / 1**), `PrincipalMap` still **owner only**
(`packages/typert/protocol/src/types.ts:455-461`) on both the rc.4 tag and `origin/master`, the
same **2 informational multi-user/RBAC hits** in `packages apps`
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **26 files / 338
tests green** (imports 31/31, legacy runner 40, `dist/` byte-clean, Node 24.22.3).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-20 — daily watch at DSH 0.3.0-rc.4 (no newer release)

No release after rc.4: npm `latest`/`next` = 0.3.0-rc.4 (`2026-12-17T12:17:16Z`), `alpha` =
0.3.0-alpha.1, and GitHub's newest release is `dsh-v0.3.0-rc.4` (`2026-12-17T11:51:53Z`).
`origin/master` remains `9e7a095561` with no newer tag. dsh-login **0.3.30** stays current
(`master` == `origin/master` == `c6f5f99ff9`, tag `v0.3.30` → `266a3f5`). Today's re-checks: wire
re-dump **339 == 339** (fixture byte-identical, buckets **158 / 180 / 1**), `PrincipalMap` still
**owner only** (`packages/typert/protocol/src/types.ts:455-461`), the same **2 informational
multi-user/RBAC hits** in `packages apps` (`packages/api/remote-access/README.md:2` and the NSIS
`initMultiUser` macro at `apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full
suite **25 files / 326 tests green** (imports 30/30, legacy runner 40, `dist/` byte-clean, Node
24.22.3).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-19 — daily watch at DSH 0.3.0-rc.4 (no newer release)

No release after rc.4: npm `latest`/`next` = 0.3.0-rc.4 (`2026-12-17T12:17:16Z`), `alpha` =
0.3.0-alpha.1, and GitHub's newest release is `dsh-v0.3.0-rc.4` (`2026-12-17T11:51:53Z`).
`origin/master` remains `9e7a095561` (2026-12-17 19:31 +0800) with no newer tag. dsh-login **0.3.30**
stays current (`master` == `origin/master` == `44f1fb9be2`, tag `v0.3.30` → `266a3f5`). Today's
re-checks: wire re-dump **339 == 339** (fixture byte-identical, buckets **158 / 180 / 1**),
`PrincipalMap` still **owner only** (`packages/typert/protocol/src/types.ts:455-461`) on both the
rc.4 tag and `origin/master`, the same **2 informational multi-user/RBAC hits** in `packages apps`
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **25 files / 326
tests green** (imports 30/30, legacy runner 40, `dist/` byte-clean, Node 24.22.3).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-18 — DSH 0.3.0-rc.4 released (adapted as dsh-login 0.3.30)

DSH moved: `dsh-v0.3.0-rc.3` → `dsh-v0.3.0-rc.4` = `22a53e17f6b4c38096bfa655da76c46f2f9887b3`
(2026-12-17 18:45:39 +0800, merge of PR #10727); npm `next` = 0.3.0-rc.4 (published
2026-12-17T12:17:16Z), `latest` stays 0.3.0-rc.3, `alpha` stays 0.3.0-alpha.1. The range is
**4 commits (2 non-merge), 462 files, +526/−488**: the release version bump and a backported bash
runtime-description fix (`tool-bash` / `ui-tool`), neither `@Remote`-decorated. dsh-login **0.3.30**
keeps the wire at **158 / 180 / 1 of 339** (fixture re-dumps identically); the eleven seam packages
changed only `package.json` version fields (17 files, +17/−17), so the index transform seam did not
move. `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455-461`),
and the same **2 informational multi-user/RBAC hits** remain
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`). Repo checks: full suite **25 files /
326 tests green**, legacy runner 40, imports ok, `dist/` byte-clean, `dist/client.js` byte-identical
(50,396 B), Node 24.22.3. Live packed-tarball boot on the rc.4 CLI: anonymous `/` → **302 `/login`**,
`/login` **200**, anonymous `/api/auth/me` **401**, `/?token=bogus` **401**, admin capabilities
**338** vs alice **158** (strict subset), alice **403** on `pluginManager.listPlugins` and on
`/api/auth/admin/users`, admin **404** on `pluginManager.listPlugins`.

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-17 — DSH 0.3.0-rc.3 released (adapted as dsh-login 0.3.29)

DSH moved: `dsh-v0.3.0-rc.2` → `dsh-v0.3.0-rc.3` = `181d6850adc0aee018af2e4d66def7f42f23e3be`
(2026-12-16 14:24:43 +0800, merge of PR #10635); npm `latest`/`next` = 0.3.0-rc.3 (published
2026-12-16T08:47:19Z), `alpha` stays 0.3.0-alpha.1. dsh-login **0.3.29** re-cut the wire to
**158 / 180 / 1 of 339**: `userQuestions.holdTimeout` and `userQuestions.watchTimeout` were added
(both agent-scoped, `assertLiveRoot(agent)`, so both user-reachable), nothing removed. The eleven
seam packages changed only `package.json` version fields (17 files, +17/−17), so the index
transform seam did not move; `PrincipalMap` still declares **owner only**
(`packages/typert/protocol/src/types.ts:455-461`), and the same **2 informational multi-user/RBAC
hits** remain (`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`). Repo checks: full suite **25 files /
326 tests green**, legacy runner 40, imports ok, `dist/` byte-clean, Node 24.22.3. Live packed-tarball
boot on the rc.3 CLI: anonymous `/` → **302 `/login`**, `/login` **200**, anonymous `/api/auth/me`
**401**, admin capabilities **338** vs alice **158** (strict subset, both new methods), alice **403**
on `pluginManager.listPlugins`, admin **404** on the same call.

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-16 — daily watch at DSH 0.3.0-rc.2 (no newer release)

No release after rc.2: npm `latest`/`next` = 0.3.0-rc.2 (`2026-12-14T08:54:51Z`), `alpha` =
0.3.0-alpha.1, and GitHub's newest release is `dsh-v0.3.0-rc.2` (`2026-12-14T08:36:36Z`).
`origin/master` is 40 commits past the tag with no newer tag. dsh-login **0.3.28** stays current
(`master` == `origin/master` == `81992ed978`, tag `v0.3.28` → `117bfe7`). Today's re-checks:
wire re-dump **337 == 337** (fixture byte-identical, buckets **156 / 180 / 1**), `PrincipalMap`
still **owner only** (`packages/typert/protocol/src/types.ts:455-461`), the same **2
informational multi-user/RBAC hits** in `packages apps`
(`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **25 files / 326
tests green** (imports 30/30, legacy runner 40, `dist/` byte-clean, Node 24.22.3).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**. Post-rc.2 `master` adds the
`account-greeting` home headline (`8af1ae3c02`), cosmetic and not multi-user.

### 2026-12-12 — re-checked at DSH 0.3.0-alpha.1 (feature wave; adapted as dsh-login 0.3.25)

DSH moved: tag `dsh-v0.3.0-alpha.1` → `741a7ae1a55f760398cf93ae3fd9dbd97cb07e90` (3,010 files after
alpha.4), npm `alpha` = 0.3.0-alpha.1 (`latest`/`next` = 0.2.2-rc.5). dsh-login 0.3.25 re-cut the
wire to **161 / 179 / 1 of 341**. The §2 table holds:

| Claim in §2 | Re-verified evidence at the alpha.1 tag (`741a7ae1`) |
|---|---|
| Page gate is a per-request transform | `host/webserver`, `host/frontend-static`, `client/ui-settings`, `client/locale` and `typert/*` are byte-identical apart from version fields, so the index transform seam did not move. Live npm alpha.1 boot from the packed tarball at **127.0.0.1:3999**: `/` → **302 `/login`**, `/login` **200**, anonymous `GET /api/auth/me` + `GET /api/auth/capabilities` **401**; login bundle **200** (50,475 B), login entry served `immediately`. |
| No upstream role model to reuse | `PrincipalMap` still declares **owner only** (`packages/typert/protocol/src/types.ts:455-461`); a full re-grep of the tag yields **one** `multi.?user` hit (the NSIS `initMultiUser` macro, `apps/desktop/scripts/windows-directory-installer.mjs:109`) and **13** `role.?based\|rbac\|principal.*role` documentation hits describing the same non-owner resource policy. What is new: LiveShare ships a production non-owner kind by declaration merging (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-19`) plus `remoteAccess.registerPolicy('share-viewer', …)` (`packages/experimental/liveshare/src/host/share-host.ts:344`), and `device-hub` models **devices** (`LogoutMode = 'none' \| 'revoke'`), not people. |
| Wire classifier is bucketed | **161 / 179 / 1 of 341** (`src/lib/api-filter.ts`, fixture `dshVersion 0.3.0-alpha.1`); live npm alpha.1 capabilities: owner **340 / 62 / 17**, alice **161 / 37 / 1**, owner − alice = exactly **179**. |

Live gate check on the alpha.1 graph: **94 entries / 3 batches** for both the owner and the ordinary
account (the graph is the same for every role today), login entry injects `immediately`, bundle 200;
an alice call to a wire method the wall does not allow (`POST /api/pluginManager/…`) is answered
**403**. The new namespaces are bucketed as in the compatibility doc (`rewind`, `execHostOption` and
the deviceHub self-service half as user; `appCast`, `cuaAccess`'s per-`sessionId` app reads,
`liveshareShares`, `forgePanel` host credentials and `connectors` import as admin).

Verdict unchanged (§4 condition (a) still unmet): feasible in-plugin, ≈1–2 days, presentation-only,
with the `/api` allow-list as the real boundary. Every dsh-login user is still an **owner Peer**;
upstream's non-owner machinery (share-viewer) authorizes a kind it mints itself, not a third party's
accounts.

### 2026-12-11 — daily watch at DSH 0.2.3-alpha.4 (no newer release)

No release after alpha.4: `origin/master` is still `da0d984253` (the `dsh-v0.2.3-alpha.4` tag, 0
commits past), 47 remote tags with none newer, npm `alpha` = 0.2.3-alpha.4 (`latest`/`next` =
0.2.2-rc.5), and GitHub's newest release is alpha.4. dsh-login **0.3.24** stays current (`master`
== `origin/master` == `069786c`, tag `v0.3.24` → `861f09f`). The 2026-12-07 table carries over
unchanged; today's re-checks: wire re-dump **316 == 316** (fixture byte-identical, buckets
**151 / 164 / 1**), `PrincipalMap` still **owner only**
(`packages/typert/protocol/src/types.ts:455-458`), the same **2 informational multi-user/RBAC hits**
in `packages apps` (`packages/api/remote-access/README.md:2` and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **25 files / 326
tests green** (imports 30/30, legacy runner 40, `dist/` byte-clean).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-09 — daily watch at DSH 0.2.3-alpha.4 (no newer release)

No release after alpha.4: `origin/master` is still `da0d984253` (the `dsh-v0.2.3-alpha.4` tag, 0
commits past), 46 remote tags with none newer, npm `alpha` = 0.2.3-alpha.4 (`latest`/`next` =
0.2.2-rc.5), and GitHub's newest release is alpha.4. dsh-login **0.3.23** stays current (`master`
== `origin/master` == `117febc`). The 2026-12-07 table carries over unchanged; today's re-checks:
wire re-dump **316 == 316** (fixture byte-identical, buckets **151 / 164 / 1**), `PrincipalMap`
still **owner only** (`packages/typert/protocol/src/types.ts:455`, entry at `:457`), the same
**2 informational multi-user/RBAC hits** in `packages apps` (`packages/api/remote-access/README.md:2`
and the NSIS `initMultiUser` macro at
`apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full suite **25 files / 325
tests green** (imports 30/30, `dist/` byte-clean).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-10 — daily watch at DSH 0.2.3-alpha.4 (no newer release)

No release after alpha.4: `origin/master` is still `da0d984253` (the `dsh-v0.2.3-alpha.4` tag, 0
commits past), 47 remote tags with none newer, npm `alpha` = 0.2.3-alpha.4 (`latest`/`next` =
0.2.2-rc.5), and GitHub's newest release is alpha.4. dsh-login **0.3.24** stays current (`master`
== `origin/master` == `74753c0`, tag `v0.3.24` → `861f09f`). The 2026-12-07 table carries over
unchanged; today's re-checks: wire re-dump **316 == 316** (fixture byte-identical, buckets
**151 / 164 / 1**), `PrincipalMap` still **owner only**
(`packages/typert/protocol/src/types.ts:455`, entry at `:457`), the same **2 informational
multi-user/RBAC hits** in `packages apps` (`packages/api/remote-access/README.md:2` and the NSIS
`initMultiUser` macro at `apps/desktop/scripts/windows-directory-installer.mjs:109`), and the full
suite **25 files / 326 tests green** (imports 30/30, legacy runner 40, `dist/` byte-clean).

Verdict unchanged (§4 condition (a) still unmet): the binary whole-UI gate ships today; arbitrary
named roles remain the §2 work (≈1–2 days, presentation-only, `/api` allow-list is the real
boundary), and every dsh-login user is still an **owner Peer**.

### 2026-12-26 — scheduled watch at DSH 0.4.0-alpha.1 (dsh-login 0.3.34 released; supersedes 0.3.33)

No newer upstream DSH release after `0.4.0-alpha.1` (published `2026-12-23T13:50:08Z`; npm
`@deepseek-ai/dsh` dist-tags `latest=0.3.0-rc.4`, `next=0.3.0-rc.5`, `alpha=0.4.0-alpha.1`).
dsh-login **0.3.33** (host-safe startup hardening) passed local live checks, but its `dist/` had been
built on a machine whose `tsconfig.json` `paths` pointed at a local `E:/code/deepseek-harness`
checkout, failing CI's `git diff --exit-code -- dist/` reproducibility gate. It was superseded the
same day by **0.3.34** (`tsconfigRaw` build isolation + sourcemap-source release gate), published to
npm after CI went green, tagged `v0.3.34` (GitHub Release `v0.3.34`); `0.3.33` was deprecated on
npm (`npm deprecate` exit 0, registry `deprecated` field verified pointing to `0.3.34`). Both `0.3.33` and `0.3.34` tarballs were
live-verified against DSH `0.4.0-alpha.1` (packed `0.3.34` tarball: **26/26 checks** on isolated
`DSH_HOME`); suite **29 files / 380 tests** green.

Today's re-checks at `0.4.0-alpha.1`:

- **No native local human accounts or roles.** `PrincipalMap` base still declares only `owner`
  (`packages/typert/protocol/src/types.ts:455-461`, entry at `:457`). Non-owner principal kinds
  still come only from module augmentations for LiveShare's `share-viewer` (experimental,
  `packages/experimental/liveshare/src/host/viewer-principal.ts:16-35`, Relay-asserted
  `providerId`/`tenantId`/`subjectId` triple, `displayName` attribution-only) and `device-hub`
  devices — not people, and not attached to dsh-login accounts.
- **Remote-access RBAC still never gates owner principals.**
  `remoteAccess.registerPolicy(kind, policy)` still rejects `'owner'`
  (`packages/api/remote-access/src/index.ts:153` and `packages/api/gateway/src/index.ts:478`),
  so adopting it for dsh-login users would require minting a new non-owner principal kind and
  re-plumbing every bridge/dispatch assumption (dsh-login's `USER_ALLOWED` allow-list and
  ownership sidecar would still have to do the work, since remote-access policies are opt-in
  per package, not an exhaustive 346-method policy).
- **Wire surface unchanged and exhaustive.** Re-dump on the built DSH checkout: **346** methods,
  buckets **159 user / 186 admin / 1 host-internal** (identical to `0.3.32`; fixture matches).
  Filtering all 346 method names for `principal|user|role|auth|multi|team|member` yields only
  `agentTeams.setEnabled`, `dynamicCordisRunner.settleUserRun`, `subagents.interruptByUser`,
  `subagents.selectModelByUser`, and `userQuestions.answer` / `attachWait` / `holdTimeout` /
  `watchTimeout` — zero upstream multi-user account/role management endpoints.
- **Plugin-side role gate re-verified live on 0.4.0-alpha.1.** `GET /api/auth/capabilities`
  advertises 345 methods to admin vs 159 to an ordinary user (strict subset, plus `username` /
  `isAdmin`); `applyUiGate` / `filterBootGraph` transforms the real native `webServer.readResource`
  HTML boot graph correctly (`entries` and `batches[].entries` trimmed together; `<base href="./">`
  and `<script>globalThis["__DSH_BOOT__"] = ` marker intact). All three seams (`uiRoleGate` on
  `webserver/request` index serving, `apiBridgeAuth` on `connection/request`, and
  `dispatch-guard` on `dispatchRpc`/`openWireStream`) still resolve to `isAdmin` and remain
  aligned.

Verdict unchanged (§4 condition (a) still unmet): **can** whole-UI be controlled by role today?
Yes — for dsh-login's own roles, without upstream changes: the binary admin/ordinary whole-UI gate
already ships on by default (`uiRoleGate`), and arbitrary named roles are the additive §2 work
(≈1–2 days, dominated by tests and the settings-panel role editor; one shared `rolePolicy.ts` must
drive page `applyUiGate`, bridge `apiBridgeAuth` and `dispatch-guard` so hidden UI never means open
API). Bounds stay per-package granularity, presentation-only security (the `/api` allow-list is the
boundary), and dev-mode HMR re-sync bypass. Per §4 we do not implement named roles on speculation;
every dsh-login user remains an **owner Peer**.

### 2026-12-27 — DSH `0.4.0-rc.1` re-verification (dsh-login `0.3.35`)

Checked on built worktree `E:\code\deepseek-harness-wt-04rc1` (tag `dsh-v0.4.0-rc.1`, commit
`a27af8b2726eccfcbdbffc1c79b5100248bb81bc`) vs `dsh-v0.4.0-alpha.1` (`e018ed8b…`); full evidence in
[`docs/adapt-dsh-0.4.0-rc.1.md`](./adapt-dsh-0.4.0-rc.1.md) §4–§5. Trigger: scheduled watch
`0 12 * * *` Asia/Shanghai (2026-12-27); npm dist-tags moved to `latest = 0.3.0-rc.5`,
`next = 0.4.0-rc.1`, `alpha = 0.4.0-alpha.3` (intermediate `alpha.2` and `alpha.3` shipped on 2026-12-26).

- **Upstream still has no native local human accounts or roles (§4 condition (a) still unmet).**
  - Exact narrow greps at tag unchanged from `0.4.0-alpha.1`: `multi.?user|multiuser` **1** hit in
    `packages`/`apps` and full tree (NSIS `initMultiUser` macro, `apps/desktop/scripts/windows-directory-installer.mjs:109`);
    `role.?based|\brbac\b` **1** hit in `packages`/`apps` (`packages/api/remote-access/README.md:2`).
  - `package.json` count `450 → 457` (+7 / −0): `@deepseek-ai/dsh-client-commands`,
    `@deepseek-ai/dsh-client-input-trigger`, `session-search` + `session-search-sqlite`,
    `typert/api-extractor`, `util/text-detection`, `util/text-secrets` — zero `user`/`role`/`member`/
    `principal` packages. `packages/account/*` is still DeepSeek cloud sign-in (version-only diff).
  - `PrincipalMap` base still only `owner` (`packages/typert/protocol/src/types.ts:455-458`); protocol
    types byte-identical (`declare module` Context block merely moved `types.ts` → `index.ts`). Only
    non-owner production `PrincipalMap` augmentation and only non-owner Peer minter is still LiveShare
    `share-viewer` (`packages/experimental/liveshare/src/host/viewer-principal.ts:16-35`). Token,
    desktop, browser cookie and remote-connection QR/pairing all still mint `{ kind: 'owner' }` Peers
    (`rpc-host.ts:81`, `authentication-token/src/index.ts:118`, `authentication-desktop/src/index.ts:25`,
    `remote-connection/src/remote-sessions.ts:137`).
  - `RemoteAccessRole` (`packages/api/remote-access/src/types.ts:29-36`) is a named action set over a
    **resource kind** (`global` / `session` / `workspace`), not a human role (`evaluate` ignores `name`
    at `src/index.ts:320-321`). "Access roles" in the search guide are those resource-kind action lists.
  - **Why moving dsh-login users to a non-owner principal kind still actively breaks them at rc.1:**
    `/api` exact Fetch routes hard-403 all non-owners with no override (`rpc-host.ts:157` — breaks
    `/api/session/uploadFileBinary` and `/api/file`); `remoteAccess.decide` is `no-allow` fail-closed
    without a policy and `allows()`/`grantsFor()` evaluate with `args: undefined` (`:243`, `:371`), with
    one policy per kind (`:155` throws on duplicate); client `whenAccess` hooks (e.g. HMR
    `whenAccess('pluginEvents/follow')`, `ui-settings-account` `account/watch`) would run a second policy
    system; `open-in-app`/`deepseek-chat-import`/`device-hub`/`remote-connection` refuse non-owners
    explicitly; non-owner Peers cannot answer forwarded Remote events (`$events/result` `gateway/invocation-unavailable`,
    `gateway/src/index.ts:481-488`, `answers: false` at `:568`); `session.prompt` writes non-owner
    `principal` into durable message sources; `clientModules.graphFor` strips owner-set `config` to schema
    defaults for non-owners (`config-sync.ts:94-101`). Decision: keep tagged `{ kind: 'owner' }` Peers.

- **Web / boot pipeline at `0.4.0-rc.1` (verified compatible with existing binary gate).**
  - `packages/host/webserver/src` and `packages/host/frontend-static/src`: **zero `src/` diff**
    alpha.1→rc.1. `readResource(request, peer)` (`webserver/src/index.ts:571`), `renderIndex` (`:862`),
    `webserver/request` waterfall (`:63`, `:649` before `authorize`), `webserver/index-inject` (`:85`,
    `(table, peer)`), route `auth` default `'required'` (`:775-777`), `frontend-static` `<base href="./">`
    (`frontend-static/src/index.ts:136`) unchanged. `BOOT_MARKER` `<script>globalThis["__DSH_BOOT__"] = `
    still matches `injections.ts` (`<` escaped `\u003c`).
  - `clientModules` has `graph()` (`client/modules/src/index.ts:634`) and `graphFor(principal)` (`:644`)
    (no `snapshotFor` — that's `remoteAccess`). `graphFor` only strips `config` for non-owners; it never
    filters `entries`/`batches`, and receives `{kind:'owner'}` (or `undefined` in HMR `pluginEvents/follow`
    `principalOf`, `packages/client/hmr/src/plugin-events.ts:72`) for all dsh-login users — so `graphFor`
    cannot separate admin from ordinary. `bootInjections` moved verbatim to `boot-graph.ts:72-99`.
    `parseBootManifest` (`protocol.ts:267-361`) unchanged: `filterBootGraph` output passes at rc.1.
  - **HMR `graph` frames vs HTML-only filtering:** `pluginEvents/follow` pushes `{ type: 'graph', graph }`
    (`plugin-events.ts:97`) and client `entries.sync` → `reconcile` (`packages/client/modules/src/client/entries.ts:282-300`)
    calls `loader.remove(entry.id)` on managed entries omitted from `manifest.plugins`. In dsh-login
    `pluginEvents.follow` is in `ADMIN_ONLY_METHODS`, so non-admin clients are denied `pluginEvents/follow`
    at the dispatch seam and **never receive HMR `graph` pushes** — initial `applyUiGate` HTML filtering
    holds for non-admins. If a future named-role design grants HMR to non-admins, it must also filter
    `frame.graph` per tagged `Peer` in `shadowStream` (not via `graphFor`).
  - `client-commands` (`ctx.commandUi`) and `input-trigger` (`inputTriggers`) are new shared service rows
    in `web-app/cordis.patch.yml:492-499`; `applyUiGate` deny-list leaves them active (never deny them in
    any role policy — consumers' `inject` depends on them).

- **Wire allow-list & isolation updates in `0.3.35` (relevant to any role policy).**
  Wire count stays **346** (only rename `session.search` → `session.searchStream`; buckets still
  **159 user / 186 admin / 1 host-internal**). `session.searchStream` has no `sessionId` argument and
  runs over `/api/remote.mux` — `0.3.35` admits it in `USER_ALLOWED` **with** per-frame `matches.items`
  ownership narrowing in `shadowStream` (plus new per-user filtering of pre-existing cross-user leaks on
  `session/control`, `sessionStatus/follow` and `$events` waterfalls/session-emit broadcasts), raw-route
  ownership on `/api/session.export` and `/api/session.markdown`, `ADMIN_ONLY_RAW_PATHS`, and admin-only
  `/open-in-app/open`. Any role method set must stay a subset of `USER_ALLOWED` for non-admins and be
  enforced identically in `api-bridge-auth` and `dispatchVerdict`.

- **Granularity, scope & effort for arbitrary named roles (conclusion unchanged: feasible, not implemented).**
  Binary admin/ordinary whole-UI gate ships on by default and remains the enforced UI gate; `ADMIN_ONLY_UI_PLUGINS`
  currently lists 15 `@linxin666/*` community bundles and **0** `@deepseek-ai/*` official bundles (official
  admin capabilities are enforced by the wire allow-list; bundle hiding is presentation-only because
  `/plugins/*` is `auth: 'anonymous'` at `client/modules/src/index.ts:620`). Arbitrary named roles remain
  plugin-local work (`users.ts` `role` + live role lookup on role change instead of frozen Peer tags,
  single `role-policy.ts` driving `applyUiGate`/`filterBootGraph`, `classifyWireMethod` in bridge and
  dispatch seams, raw-route policy, `deriveCapabilities` + `/api/auth/capabilities`, settings-panel role
  editor). Estimated **~2–3 developer-days** at bundle granularity (up from ~1–2 days on alpha.1), plus
  ~0.5–1 day per slot family if slot-level hiding inside allowed bundles is wanted. Per §4 condition (a)
  unmet, not implemented speculatively.

#### Live rc.1 measurement on a real vanilla web profile (2026-12-27, `dsh-login@0.3.35`)

- Fetched real admin `GET /` HTML from the built `0.4.0-rc.1` host: `window.__DSH_BOOT__` has **101 entries** (**100** official `@deepseek-ai/*` bundles + `@islibaodong/dsh-login`), **3 batches**, `<base href="./">` and `window.__DSH_SESSION__`.
- `ADMIN_ONLY_UI_PLUGINS` length = **15**, of which **0** appear in the vanilla graph (`presentDenyInVanilla` = `[]`). Consequently `applyUiGate` on unaugmented vanilla HTML changes **0** entries (`101 → 101`); on a pure vanilla profile an ordinary user's UI reduction comes from `window.__DSH_SESSION__` (`isAdmin: false` → `settings-panel.client.js` registers only 账户 with logout, hides 用户管理 and its sidebar entry) plus the wire allow-list (**159** ordinary vs **345** admin methods). `applyUiGate` HTML output passed upstream `parseBootManifest` (`101` parsed plugins, `3` batches).
- When 3 real `ADMIN_ONLY_UI_PLUGINS` ids were injected into that real graph (`104` entries, `4` batches, one deny entry alone in a new batch), `filterBootGraph`/`applyUiGate` reduced to `101` entries and `3` batches (emptied batch dropped), kept every real entry, kept the target bundles' dependencies intact (none of those 3 is depended on by kept entries) and passed upstream `parseBootManifest` (`101` plugins). Malformed HTML (no boot graph) was returned byte-identical (fail-open).
- Implication for named roles (§2–§4): on deployments without `@linxin666/*` plugins the boot-graph deny-list is a no-op today, so *visible* role-based UI separation on vanilla DSH relies on `window.__DSH_SESSION__` client-branching and slot/bundle selection. A future per-role UI policy that also hides official admin pages should either curate audited official bundle ids (checking `inject`/`external` reverse edges and slot dependencies so shared slots like `settings`/`settings.section` or `layout` slots never break) or use per-entry slot/component gates inside already-mounted bundles — never blind-deny-list all official settings bundles.

### 2026-12-28 — DSH `0.4.0-rc.1` re-verification (dsh-login `0.3.35`)

Checked on clean built worktree `E:\code\deepseek-harness-wt-04rc1` (tag `dsh-v0.4.0-rc.1`, commit
`a27af8b2726eccfcbdbffc1c79b5100248bb81bc`; `origin/master` still 0 commits past the tag). Trigger:
scheduled watch `0 12 * * *` Asia/Shanghai (2026-12-28). Full evidence in
[`docs/adapt-dsh-0.4.0-rc.1.md`](./adapt-dsh-0.4.0-rc.1.md) §1 update note and §4.1.

- **Release state change, not a new version:** `0.4.0-rc.1` remains the newest DSH version (published
  2026-12-26; GitHub newest release still prerelease `v0.4.0-rc.1`; no `rc.2`/final or newer alpha). npm
  `@deepseek-ai/dsh` dist-tags moved: **`latest` is now `0.4.0-rc.1`** (promoted from `0.3.0-rc.5` since the
  2026-12-27 watch), so `latest` = `next` = `0.4.0-rc.1`, `alpha` = `0.4.0-alpha.3`. Extra `stage` tag points
  to `0.0.0-stage.1` (published `2026-12-27T15:02:40.837Z`), an empty trusted-publishing bootstrap package
  ("Install a released version instead"), not a DSH release. `dsh-login@0.3.35` already matches both
  `latest` and `next` (`engines.dsh` `>=0.4.0-rc.1 <0.5.0-0`), so **no code change, version bump or npm
  publish** was needed.
- **§4 condition (a) still unmet — no native local human accounts or roles:**
  - Greps in `packages`/`apps` at `dsh-v0.4.0-rc.1` re-run verbatim: `multi.?user|multiuser` = **1** hit
    (`apps/desktop/scripts/windows-directory-installer.mjs:109`, NSIS `initMultiUser`);
    `role.?based|\brbac\b` = **1** hit (`packages/api/remote-access/README.md:2`). Tracked
    `packages/**/package.json` count (`git ls-files`) = **457**, unchanged; no user/role/member/principal packages.
  - `PrincipalMap` base still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`).
    Repo-wide `git grep "interface PrincipalMap" -- packages` finds no new production augmentation: only
    LiveShare `'share-viewer'` (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-24`), 19
    `tests/` declarations and one serialized API-catalog string (`cordis-host-runner/src/api-catalog.ts:11767`).
  - Blockers to non-owner principals are unchanged at exact 1-based lines: `registerPolicy` excludes
    `'owner'` in its parameter type (`packages/api/remote-access/src/index.ts:153`) and throws on duplicate
    kind (`:155`); `/api` exact Fetch routes hard-403 non-owner Peers with no override
    (`packages/client/connection/src/rpc-host.ts:157`); plus owner-only `whenAccess` hooks, explicit
    non-owner refusals (`open-in-app`/`deepseek-chat-import`/`device-hub`/`remote-connection`), no
    non-owner event answering (`answers: false`), non-owner `principal` persisted in `session.prompt`
    sources, and `graphFor` stripping `config` for non-owners. Keep tagged `{ kind: 'owner' }` Peers.
- **Whole-UI role-gate status and named-role granularity (unchanged):**
  - Binary `uiRoleGate` remains on by default. `ADMIN_ONLY_UI_PLUGINS` (`src/policy/capabilities.ts:107-123`)
    is still **15** `@linxin666/*` ids and **0** `@deepseek-ai/*` ids → on vanilla rc.1 HTML (101 boot
    entries, 3 batches, measured 2026-12-27) `applyUiGate` changes **0** entries. Visible separation on a
    vanilla profile continues to come from `window.__DSH_SESSION__` (`isAdmin: false` → only 账户/logout in
    settings panel, 用户管理 and sidebar entry hidden) plus the wire allow-list (**159** ordinary vs
    **345** admin-reachable methods; **186** `ADMIN_ONLY_METHODS`, **1** `HOST_INTERNAL_METHODS`, **346** total).
  - Wire surface verified live today by read-only `enumerateWireSurface` against the rc.1 worktree:
    **346** methods, **0 added / 0 removed** vs `tests/fixtures/wire-surface.json`; fixture SHA-256
    `C81C45ED2060A9E19A277B38C779788FAB12525E042CEBD4D1EB361B44F41A23` (pure LF, unchanged). Live
    checkout cross-check in `tests/wire-surface.spec.ts` ran against `E:\code\deepseek-harness-wt-04rc1`
    (`DSH_HARNESS_CHECKOUT` set) and passed **11/11**; full suite **29 files / 394 tests** green on Node
    `24.22.3`, legacy smoke **40/40**, `verify:imports` / `build` / `assert:release` green and `dist/`
    byte-identical (`git diff --exit-code -- dist/` exit 0).
  - `pluginEvents/follow` remains in `ADMIN_ONLY_METHODS`, so non-admins still receive no HMR `graph`
    pushes and HTML-only boot filtering holds. If a future named-role policy ever grants HMR to non-admins,
    `frame.graph` must additionally be filtered per tagged `Peer` in `shadowStream` (never via
    `clientModules.graphFor`, which cannot distinguish two `kind: 'owner'` users).
  - Named-role cost stays **~2–3 developer-days** at bundle granularity (one `rolePolicy` driving page
    `applyUiGate`/`filterBootGraph`, `classifyWireMethod` in `api-bridge-auth` + `dispatchVerdict`, raw-route
    policy, `deriveCapabilities` + `/api/auth/capabilities`, settings-panel role editor, and **live** role
    resolution rather than frozen `Peer`-tag snapshots) plus **~0.5–1 day per slot family** for in-bundle
    slot gating. Not implemented speculatively while §4 condition (a) is unmet.

### 2026-12-29 — DSH `0.4.0-rc.1` re-verification (dsh-login `0.3.35`)

Checked on the clean built worktree `E:\code\deepseek-harness-wt-04rc1` at tag `dsh-v0.4.0-rc.1`
(`a27af8b2726eccfcbdbffc1c79b5100248bb81bc`; `origin/master` still has 0 commits past the tag).
Trigger: scheduled watch `0 12 * * *` Asia/Shanghai (2026-12-29). Full evidence in
[`docs/adapt-dsh-0.4.0-rc.1.md`](./adapt-dsh-0.4.0-rc.1.md) §1 update note and §4.2.

- **Release state unchanged since 2026-12-28:** `0.4.0-rc.1` remains the newest DSH release and
  newest real npm version; GitHub's newest release is still prerelease `v0.4.0-rc.1`; npm has
  `latest=next=0.4.0-rc.1`, `alpha=0.4.0-alpha.3`, and only the unchanged empty
  `stage=0.0.0-stage.1` trusted-publishing placeholder. `dsh-login@0.3.35` already matches it, so
  **no code adaptation, version bump or npm publish** is needed; `.env` was not read or used.
- **§4 condition (a) still unmet — no native local human accounts or roles.** Fresh greps on the
  tag still produce **1** hit each for `multi.?user|multiuser` (NSIS installer macro
  `apps/desktop/scripts/windows-directory-installer.mjs:109`) and `role.?based|\brbac\b`
  (`packages/api/remote-access/README.md:2`); tracked `packages/**/package.json` count remains
  **457**. `PrincipalMap` still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`);
  the only production augmentation remains LiveShare's experimental `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-24`). Non-owner principals are
  still refused by `remoteAccess.registerPolicy` (`packages/api/remote-access/src/index.ts:153`)
  and hard-403ed on exact `/api` Fetch routes (`packages/client/connection/src/rpc-host.ts:157`),
  so dsh-login keeps tagged `{ kind: 'owner' }` Peers and its own account/ownership layer.
- **Whole-UI role-gating status unchanged.** The binary admin/ordinary gate (`uiRoleGate`) remains
  shipped and enabled by default. `ADMIN_ONLY_UI_PLUGINS` (`src/policy/capabilities.ts:107-123`)
  still contains **15** `@linxin666/*` bundles and **0** `@deepseek-ai/*` bundles; on the vanilla
  rc.1 profile measured 2026-12-27 (101 boot entries / 3 batches), `applyUiGate` removed no entries.
  Ordinary-user UI reduction there comes from `window.__DSH_SESSION__` client branching plus the
  wire allow-list (**159** user / **186** admin-only / **1** host-internal = **346**), with
  `pluginEvents/follow` still admin-only so non-admins receive no unfiltered HMR graph pushes.
  Arbitrary named roles remain **feasible purely in-plugin at bundle granularity**, estimated
  **~2–3 developer-days** (one shared `rolePolicy` across page `applyUiGate`/`filterBootGraph`,
  bridge + dispatch guards, raw routes, capability advertisement and a role editor, with live role
  lookup), plus **~0.5–1 day per slot family** for in-bundle slot gating. Still not implemented
  speculatively while §4 condition (a) is unmet.
- **Fresh verification (Node `24.22.3`):** full suite **29 files / 394 tests passed**; live wire
  cross-check against the built rc.1 worktree **11/11 passed**; legacy smoke **40/40 passed**;
  `verify:imports` / `build` / `assert:release` passed and rebuilt `dist/` is byte-identical to the
  tracked output. Fixture remains `dshVersion: "0.4.0-rc.1"`, **346** methods, pure LF, SHA-256
  `C81C45ED2060A9E19A277B38C779788FAB12525E042CEBD4D1EB361B44F41A23`.

### 2026-12-30 — DSH `0.4.1-alpha.1` re-verification (dsh-login `0.3.37`)

Trigger: scheduled watch `0 12 * * *` Asia/Shanghai, 2026-12-30. Upstream's new release is
prerelease `dsh-v0.4.1-alpha.1` (commit `c66d095128`); npm tags are `alpha=0.4.1-alpha.1`,
`latest=next=0.4.0-rc.2`, `stage=0.0.0-stage.1`.

- **Verdict unchanged — no native local multi-user accounts or human role model.** The base
  `PrincipalMap` still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`);
  the only shipped production augmentation is LiveShare's experimental `share-viewer`
  (`packages/experimental/liveshare/src/host/viewer-principal.ts:17-25`), scoped to a share and
  actor, not a local human role. `remoteAccess.registerPolicy` excludes `owner`
  (`packages/api/remote-access/src/index.ts:153`), owner short-circuits the baseline (`:202`, `:255`),
  and exact `/api` Fetch routes still return 403 to non-owner peers
  (`packages/client/connection/src/rpc-host.ts:157`). `RemoteAccessRole` remains a
  global/session/workspace resource-action vocabulary. Source search still finds only the NSIS
  `initMultiUser` macro and the non-owner remote-access “role-based” description.
- **No new local-user/role endpoint.** The alpha's account-notification change only renames the
  process-wide Platform account notification trio to `accountNotifications.*`; all three remain
  admin-only. dsh-login 0.3.37 aliases the old `account.*` spellings for rc.x hosts without
  admitting them to ordinary users.
- **Whole-UI role gating:** arbitrary named roles remain feasible in-plugin at per-bundle
  granularity (one shared `rolePolicy` across page/UI filtering, bridge raw + wire gates,
  dispatch/stream checks, capabilities and a role editor), estimated **~2–3 dev-days**, plus
  **~0.5–1 day per slot family** for finer in-bundle hiding. This remains an assessment; the
  shipped gate stays binary admin/ordinary while §4 condition (a) is unmet.
- **Verification (Node 24.22.3):** full suite **29 files / 400 tests passed** including the
  alpha.1 live-registry cross-check; legacy smoke **40/40**; `verify:imports` / `build` /
  `assert:release` passed; rebuilt `dist/` clean. Snapshot is alpha.1, 346 methods
  (**159 / 186 / 1**), with only the notification trio renamed. Details in
  [`adapt-dsh-0.4.1-alpha.1.md`](adapt-dsh-0.4.1-alpha.1.md).

### 2026-12-31 — scheduled recheck (dsh-login `0.3.37`; no upstream release movement)

Trigger: scheduled watch `0 12 * * *` Asia/Shanghai, 2026-12-31. Upstream Git refs/releases and
official npm packages were rechecked: no DSH release newer than `0.4.1-alpha.1` exists, and the
local `E:\code\deepseek-harness` checkout resolves to
`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`. There is no new release whose source evidence
would supersede the 2026-12-30 assessment below.

- **No native local multi-user account store or human-role model.** The released alpha.1 evidence
  in the 2026-12-30 entry still applies: `owner` is the sole base `PrincipalMap` principal;
  LiveShare's `share-viewer` is an experimental sharing principal, not a local user role; and
  `RemoteAccessRole` is a resource-action vocabulary. No local account/role assignment API or
  endpoint shipped. The notification rename is still process-wide Platform-account plumbing.
- **Whole-UI RBAC assessment unchanged.** The shipped gate remains binary admin/ordinary over a
  shared policy boundary (page/boot filtering, bridge and dispatch checks, raw routes, and
  capabilities). Arbitrary named roles and a role editor remain feasible purely in dsh-login at
  per-bundle granularity, estimated **~2–3 developer-days**, plus **~0.5–1 day per slot family**
  for finer in-bundle hiding. No speculative implementation was added in this watch.
- **Validation on Node 24.22.3:** **29 files / 400 tests**, legacy smoke **40/40**,
  `verify:imports`, `build`, and `assert:release` all passed; tracked `dist/` stayed unchanged.
  This recheck made no source or version change. The npm publication state is tracked separately
  in [`adapt-dsh-0.4.1-alpha.1.md`](adapt-dsh-0.4.1-alpha.1.md) §5–§6.

### 2027-01-01 — scheduled recheck (dsh-login `0.3.37`; no upstream release movement)

Trigger: scheduled watch `0 12 * * *` Asia/Shanghai, 2027-01-01. GitHub releases/tags, remote
`master`, and official npm were rechecked: `dsh-v0.4.1-alpha.1` (`c66d0951`) is still newest,
remote `master` equals that commit, and npm reports `latest=next=0.4.0-rc.2`,
`alpha=0.4.1-alpha.1`; no newer DSH release exists. The local `E:\code\deepseek-harness` checkout
is detached at `dsh-v0.4.0-alpha.1` (`e018ed8b99eca2bef24dcd5299146e4e9ab002c4`); validation used
the built `E:\code\deepseek-harness-wt-041a1` worktree at `dsh-v0.4.1-alpha.1`. The hash in the
2026-12-31 entry above was corrected to the actual checkout commit.

- **No native local multi-user account store or human-role model.** The alpha.1 evidence in the
  2026-12-30 entry still applies: `owner` is the sole base `PrincipalMap` principal; LiveShare's
  `share-viewer` is an experimental sharing principal, not a local user role; and
  `RemoteAccessRole` is a resource-action vocabulary. Fresh alpha.1 source searches still find
  only the NSIS `initMultiUser` installer macro for multi-user and the remote-access README's
  `role-based` description for RBAC. No local account/role assignment API or endpoint shipped.
- **Whole-UI RBAC assessment unchanged.** The shipped gate remains binary admin/ordinary over a
  shared policy boundary (page/boot filtering, bridge and dispatch checks, raw routes, and
  capabilities). Arbitrary named roles and a role editor remain feasible purely in dsh-login at
  per-bundle granularity, estimated **~2–3 developer-days**, plus **~0.5–1 day per slot family**
  for finer in-bundle hiding. No speculative implementation was added in this watch.
- **Validation on Node 24.22.3:** **29 files / 400 tests**, legacy smoke **40/40**,
  `verify:imports`, `build`, and `assert:release` all passed; tracked `dist/` stayed unchanged.
  This recheck made no source or version change. The npm publication state (stage still `staged`,
  approval retry still `E404`, official `latest=0.3.35`) is tracked in
  [`adapt-dsh-0.4.1-alpha.1.md`](adapt-dsh-0.4.1-alpha.1.md) §6.

### 2027-01-02 — DSH `0.4.1-alpha.2`: new operations, still no native roles (dsh-login `0.3.38`)

Trigger: scheduled watch `0 12 * * *` Asia/Shanghai, 2027-01-02. Upstream released
`dsh-v0.4.1-alpha.2` (`361c7c02f1cdfd9afb63042cbbdf7f909d127754`), and official npm
`alpha` moved to `0.4.1-alpha.2`; this required an adaptation rather than a no-change
recheck. Validation used the built `E:\code\deepseek-harness-wt-041a2` worktree.

- **Still no native local multi-user accounts or human-role model.** Base `PrincipalMap`
  still declares only `owner` (`packages/typert/protocol/src/types.ts:455-458`);
  experimental LiveShare `share-viewer` is a sharing principal, not a local user role.
  `remoteAccess.registerPolicy` still excludes `owner` and short-circuits it in `allows()`;
  `RemoteAccessRole` remains resource-action policy. `accountNotifications.*` is still
  process-level Platform-account plumbing, not per-local-user authorization.
- **New wire operations are scoped ordinary-user actions, not multi-user features.**
  The surface is **348 = 161 user / 186 admin / 1 host-internal** (+3 / −1):
  `sidechat.deleteUnused` replaces `sidechat.archiveUnused` (the alpha.1 spelling is a
  narrow legacy alias); `workspace.deleteSession` deletes a Session and its owned
  descendants; `workspaceFiles.writeBytes` saves an editor file under the guarded
  `workspaceFileScopeId`. Dispatch ownership checks cover the request `sessionId` /
  `workspaceFileScopeId`; new tests cover own calls reaching the host and foreign-id calls
  denied before dispatch. `writeBytes` adds no new class of single-file host access beyond
  the existing `readBytes` and `terminal.*`; it does not grant access to another user.
- **Whole-UI RBAC assessment unchanged.** The shipped gate is still binary admin/ordinary,
  driven across page/boot filtering, bridge/dispatch checks, raw routes and capabilities.
  Arbitrary named roles and a role editor remain feasible purely in dsh-login at
  per-bundle granularity, about **2–3 developer-days**, plus **~0.5–1 day per slot family**
  for finer in-bundle hiding. No speculative role system was added in this watch.
- **Verification on Node 24.22.3:** **29 files / 402 tests**, legacy smoke **40/40**,
  `verify:imports`, `build` and `assert:release` passed, including the live-registry
  cross-check against alpha.2. The adaptation and full RBAC evidence are recorded in
  [`adapt-dsh-0.4.1-alpha.2.md`](adapt-dsh-0.4.1-alpha.2.md); npm state is tracked in
  `README.md` and [`PUBLISHING.md`](PUBLISHING.md).
