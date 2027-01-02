/**
 * Pure physical-layer permission predicates for the dsh-login gateway.
 *
 * In DSH ≥ 0.1.5-alpha.1 dsh-login no longer takes over the `/api` carrier
 * (see docs/adapt-dsh-0.1.5.md, option A): the native `connection` +
 * `api-gateway` transport owns `/api`, and dsh-login composes its login wall
 * and — via the remote/controller layer — its per-user ownership enforcement on
 * top. What remains here is the pure, package-independent predicate surface that
 * `capabilities.ts`, the `/api` bridge wall and the remote guard rely on.
 *
 * ── 0.3.6: the allow-list is now the *real* wire surface ─────────────────────
 * Until 0.3.5 this set still carried the pre-0.1.5 `RpcMethodMap` spellings
 * (`session.history`, `session.models`, `llm.providers`, `skill.list`,
 * `goal.*`, `respond`, `host.describe`, …). Upstream had long since renamed
 * every one of them, so ~20 entries were dead and the live methods they were
 * meant to describe were denied — which is exactly what issue #4 reports
 * (choosing a model, picking a workspace directory, and the settings→models
 * page all landed on a `forbidden` envelope for ordinary users).
 *
 * The lists below are transcribed from the typert wire registry of DSH
 * 0.2.3-alpha.1 (`TypertRemoteMap`, one `'<namespace>/<method>'` key per
 * endpoint, 264 in total). The 0.2.2 line was 226 methods (byte-identical
 * across rc.3 → rc.4 → rc.5); alpha.1 adds 38 and removes one
 * (`forgePanel.branches`). The additions are four new namespaces —
 * `connectorAccounts` (host connector credentials), `remoteConnection`
 * (pairing/QR login and host network exposure), `pluginEvents` (the live
 * plugin-graph stream) and `sessionStatus` (the per-session read/unread mark
 * stream) — plus the global `forgePanel.review*` family (a code-host review
 * controller addressed by URL, not by Session, whose host credentials can
 * merge any pull request), `permissionPresets.set` (the per-session approval
 * policy write behind the picker) and four session-scoped forge panel reads
 * (`changesLens`, `extensions`, `revisit`, `worktreeBases`). They
 * are a **total, disjoint classification** of that surface.
 *
 * 0.2.3-alpha.3 keeps every alpha.1 spelling and adds 35 methods (no
 * removals): 299 total. Four are admin-side connector-server writes
 * (`connectors.saveServer|removeServer|setServerEnabled|watchServers`,
 * the instance-wide custom-MCP registry behind the Connectors tab), three
 * belong to the global URL-addressed forge review controller
 * (`reviewActivity`, `reviewComment`, `reviewSetAutoMerge`) and
 * `forgePanel.hostReadiness` reads the operator's forge sign-in state.
 * `officePreview.*` (16) and `frameForwarding.*` (2) bring native document
 * preview: unlike the session-scoped `officeKit.*` reads, their
 * `documentId` handle is *not* bound to the calling peer upstream (`events`
 * even streams every open document's events), so a non-admin could observe
 * or drive another user's preview; they stay admin until upstream scopes
 * them per peer. `readAloud.*` (5) synthesizes speech with the host's own
 * TTS provider (billed to the operator; upstream declares the surface
 * owner-only), and `liveshareShares.reconnect` continues the relay family.
 * The three user additions are session-scoped: `forgePanel.localWrite`
 * (writes inside the Session's own checkout), `forgePanel.setAutoMerge`
 * (auto-merge of the Session's bound change request) and
 * `subagents.selectModelByUser` (the model of a child Session in the
 * caller's own agent tree).
 *
 *   - {@link USER_ALLOWED}        – per-user, session/agent-scoped features.
 *   - {@link ADMIN_ONLY_METHODS}  – host configuration, credentials, plugin
 *                                   management, admin UI surfaces, host-side
 *                                   code execution.
 *   - {@link HOST_INTERNAL_METHODS} – never browser-initiated (first-use host
 *                                   plumbing); denied to ordinary users and not
 *                                   advertised to admins either.
 *
 * 0.2.3-alpha.4 moves the model-default and open-folder surfaces and adds a
 * batch of experimental namespaces: 299 → 316 methods (+22 / −5).
 * `session.modelCatalog` becomes `models.catalog`; `session.initializeDefaultModel`
 * — which alpha.3 admitted to ordinary users although it wrote the HOST-WIDE
 * agent default — becomes `models.initializeDefaultModel` and moves admin-side,
 * closing that boundary leak. The open-folder trio
 * (`session.canOpenWorkspacePath|openWorkspacePath|workspacePathApplications`)
 * is replaced by `desktopFiles.canOpen|open|applications`, which take raw host
 * paths, are not bound to the calling peer, and can launch host applications;
 * they too stay admin-only. The new user surfaces are session/workspace-scoped:
 * `environmentOption.*` (the execution-environment option, Session resolved by
 * the Gateway), `sidechat.fork` (forks the caller's own Session) and
 * `workspace.archiveAllSessions` (the guard ownership-checks the workspace).
 * The experimental host-wide surfaces stay admin-side: `cuaAccess`'s
 * system-input controls, the `imConnector` bot registry and
 * `sessionAutoResume`'s cross-Session watch/decide stream.
 *
 * 0.3.0-alpha.1 is a structural release (Cordis 4, new `packages/experimental`
 * and `packages/account` trees) but moves no auth seam: the webserver,
 * frontend-static, credentials and settings packages changed only their
 * package version. The wire surface grows 316 → 341 methods (+25 / −0), so no
 * earlier classification is invalidated. `execHostOption.*` is the renamed
 * `environmentOption.*` (the execution-host rename keeps the old alias on the
 * wire for now), and the new experimental namespaces split on the usual test —
 * Session-scoped or self-scoped stays user-side, host-wide or peer-unbound
 * stays admin-side. The user additions are `execHostOption` (4, the alias of
 * an already-admitted family), the self-scoped device-hub browser registration
 * (`presence` plus the two `report*` writers, 3), `rewind.rewind` (starts a
 * replacement Session, guard-checked), `sidechat.archiveUnused` (one source
 * Session) and `terminal.handBack`. Everything else is admin-only: the device
 * directory (`list`, `requestLogout`), `appCast` (shared-texture app previews
 * whose AppCastId is not peer-bound), the `connectors` import/scan writers, the
 * Session-addressed `cuaAccess` consent reads, the host forge provider stream
 * and the URL-addressed `reviewChangeState`, the `liveshareShares` membership
 * writers and `agentPresets.composed`.
 *
 * 0.3.0-rc.1 is the first release candidate of that line and **shrinks** the
 * wire: 341 → 340, +0 / −1. `@deepseek-ai/dsh-client-ui-rewind` was deleted
 * (`refactor(experimental)!: remove …`), taking its one `@Remote` method with
 * it, so `rewind/rewind` no longer exists and its user entry is dropped here.
 * Nothing else moved: every file under `packages/api`, `packages/typert` and
 * the five admission seams is byte-identical apart from its `version` field
 * (the vendored Cordis source is likewise unchanged; only `4.2.0-alpha.4` →
 * `4.2.0` in each vendored package's manifest). A deleted package is the one
 * drift that cannot be caught by a rename test, hence the explicit total pin.
 *
 * 0.3.0-rc.2 is a consolidation cut of the same line: content moves (the
 * computer-use packages leave `packages/experimental` for
 * `packages/computer-use`) but the admission seams and Cordis 4.2.0 stay
 * API-stable. The wire shrinks again to 337 methods (+1 / −4): the deprecated
 * `environmentOption.*` alias family is removed (its `execHostOption.*`
 * rename stays), and `cuaAccess.animationsAvailable` — a host-wide
 * display-preference read with no session argument, alongside the rest of the
 * host-native `cuaAccess` controls — joins the admin bucket.
 *
 * 0.4.0-alpha.1 is a large structural release (new workspace *environments*,
 * a worktree-UI extraction, host-addressed execution hosts, account packages)
 * but it moves the wire by only +17 / −10 over rc.5 → 346 methods. rc.5 itself
 * is a wire no-op: 339 methods, byte-identical to rc.4. The worktree split
 * renames six Session-scoped `forgePanel` worktree calls to `worktreeUi.*`,
 * adds four more Session-scoped ones (`follow`, `requestWorktree`,
 * `restoreWorktree`, `revisit`; all ten are user-side like the calls they
 * mirror), and removes the old six. `workspace.checkResources` (existence
 * probe of the caller-supplied folder list — same trust as the already-admitted
 * `directoryPicker.list`) and `session.resumeQueue` (wakes the caller's own
 * Session queue, like `session.updateQueue`) are user additions.
 * `agentPresets.label` (display metadata for a Session preset) stays
 * admin-side with the rest of its namespace, whose roster is already
 * admin-only. `workspace.updateEnvironment`
 * rewrites a Workspace's environments — raw host directories, addressed by
 * `environmentId`, which is **not** a Session/Workspace id the ownership guard
 * could check — so it stays admin-side, like the directory choice behind
 * `workspace.create`. `execHostOption.*` is now host-addressed: `watchHosts`,
 * `connect`, `listDirectories` and `createWorkspace` enumerate/connect every
 * configured execution host and create placeholder Workspaces, so the whole
 * namespace moves admin-only (its session-addressed `clearSelection`,
 * `setSelection`, `state` are gone). `session.page` is gone too. Result:
 * **159 user / 186 admin / 1 host-internal** = 346.
 *
 * 0.4.0-alpha.2 → 0.4.0-rc.1: the unary `session.search` call is replaced by
 * the streamed `session/searchStream` (`@Remote({ mode: 'stream' })` on the
 * same session controller). Its request carries no `sessionId` and upstream
 * filters hits through `remoteAccess.allows(...)`, which returns `true` for
 * every `{ kind: 'owner' }` Peer — so dsh-login narrows each `matches` frame's
 * `items` to the caller's owned-session closure in `src/seam/dispatch-guard.ts`
 * (`filterSessionSearchFrames`). Method count is unchanged:
 * **159 user / 186 admin / 1 host-internal** = 346.
 *
 * 0.4.1-alpha.1: the DeepSeek account notification trio moves from the
 * `account` namespace to `accountNotifications` (same three operations,
 * arguments and results). All three stay admin-only. The `account.*` spellings
 * are still served by the `0.4.0-rc.1` / `0.4.0-rc.2` line, which the plugin
 * engine range continues to admit, so the classifier maps that legacy trio to
 * its `accountNotifications.*` equivalent below. WIRE_SURFACE itself remains
 * the exact 346-method snapshot of the newest pinned release.
 *
 * 0.4.1-alpha.2 moves the wire by +3 / −1 to 348 methods:
 * `sidechat.archiveUnused` is replaced by `sidechat.deleteUnused` (same
 * Session-scoped cleanup of an unused side conversation; the old operation
 * archived, the new one permanently deletes only when the Host still finds it
 * unused); `workspace.deleteSession` permanently deletes the caller's Session
 * together with its subagent and side-conversation descendants (the request's
 * `sessionId` is ownership-checked); and `workspaceFiles.writeBytes` is the
 * editor's save path for a text file on a host authorized by the caller's
 * Session `workspaceFileScopeId`. All three are user-side. `writeBytes` adds
 * no new host authority: like the already admitted `readBytes` and
 * `terminal.*`, single-file access may name an absolute path on the authorized
 * host rather than staying inside the workspace root; the scope id is still
 * guarded, and directory listing/search/changes remain root-confined upstream.
 * The result is **161 user / 186 admin / 1 host-internal** = 348.
 *
 * `USER_ALLOWED ∪ ADMIN_ONLY_METHODS ∪ HOST_INTERNAL_METHODS` must equal the
 * registry exactly. tests/wire-surface.spec.ts enforces that against the
 * vendored snapshot (tests/fixtures/wire-surface.json) and, when a harness
 * checkout is reachable, against the live registry — so an upstream rename
 * fails the build instead of silently denying a user feature.
 */

export interface AuthUser { username: string; isAdmin: boolean }

/** DSH release the snapshots in this file were transcribed from. */
export const WIRE_SURFACE_DSH_VERSION = '0.4.1-alpha.2'

/**
 * Names that previous supported wire generations served, mapped to their
 * current spelling. This is a narrow compatibility alias, not part of the
 * exact newest-generation snapshot: those legacy methods still exist on hosts
 * admitted by our `engines.dsh`. The rc.x account notifications must stay
 * admin-only; the alpha.1 sidechat cleanup must stay available to its owner.
 */
const LEGACY_WIRE_ALIASES: ReadonlyMap<string, string> = new Map([
  ['account.getNotificationContent', 'accountNotifications.getNotificationContent'],
  ['account.getNotifications', 'accountNotifications.getNotifications'],
  ['account.reportNotificationEvent', 'accountNotifications.reportNotificationEvent'],
  ['sidechat.archiveUnused', 'sidechat.deleteUnused'],
])

/** Resolve a wire spelling from either the current or the rc.2 generation. */
function canonicalWireMethod(method: string): string {
  return LEGACY_WIRE_ALIASES.get(method) ?? method
}

/**
 * The user-facing wire surface: every method an ordinary (non-admin) user may
 * call through the `/api` carrier.
 *
 * Rule of thumb: a method belongs here when it acts *within* the caller's own
 * user scope — their sessions, workspaces, goals, terminals, uploads, speech
 * preferences, scheduled runs — or reads a catalog the client needs to render
 * (llm provider/model catalogs, permission presets, skills, slash commands).
 * Anything that reconfigures the instance, exposes operator credentials, or
 * executes host-side code is in {@link ADMIN_ONLY_METHODS} instead.
 *
 * Note: the wall only gates POST (the unary RPC carrier). Stream methods
 * (`*.follow`, `terminal.attach`, `userQuestions.attachWait`, …) travel over
 * the `/api/events.mux` WebSocket, but they are listed here anyway so the
 * remote guard — which denies at the dispatch layer, streams included — stays
 * consistent with the bridge wall.
 */
export const USER_ALLOWED: ReadonlySet<string> = new Set([
  // ── session: the conversation surface ─────────────────────────────────────
  // `page` replaced the old `session.history`; `selectModel` is the per-Session
  // model picker; `control` is the per-session steering stream; `projections`
  // is the timeline projection. 0.2.3-alpha.4 retired `initializeDefaultModel`
  // (the host-wide default is now the admin-only `models.initializeDefaultModel`)
  // and the open-folder trio (now the admin-only `desktopFiles.*`), so none of
  // them is admitted here.
  'session.attachment', 'session.cancel', 'session.control', 'session.create',
  'session.events', 'session.follow', 'session.fork', 'session.list',
  'session.observeEvent', 'session.observeProjections', 'session.observeState',
  'session.projections', 'session.prompt', 'session.rename',
  'session.searchStream', 'session.selectModel', 'session.state',
  'session.updateQueue', 'session.resumeQueue', 'session.wait',
  // ── rewind: gone in 0.3.0-rc.1 ────────────────────────────────────────────
  // 0.3.0-alpha.1 shipped `rewind.rewind` (retract a sent message into a
  // replacement Session, guard-checked like `session.fork`). rc.1 deleted the
  // owning package `@deepseek-ai/dsh-client-ui-rewind`, so the method is off
  // the wire entirely; it is classified nowhere and the chat UI's retract
  // control no longer renders. If upstream restores it, add it back here.
  // ── sidechat: fork a side conversation from the caller's own Session ───────
  // 0.2.3-alpha.4: `fork(sessionId)` forks the named source into a child that
  // joins the source's Workspace; the Session id is Gateway-resolved and the
  // dispatch guard ownership-checks it. 0.3.0-alpha.1 added `archiveUnused`;
  // 0.4.1-alpha.2 replaces it with `deleteUnused` ({ sessionId }): the Host
  // permanently deletes a still-unused side conversation addressed by its own
  // Session id. The ownership guard checks that id; the legacy alias above
  // keeps the alpha.1 spelling working.
  'sidechat.deleteUnused', 'sidechat.fork',
  // ── workspace: the sidebar tree (read + the user's own mutations) ─────────
  // `follow` is the tree snapshot stream (the old `workspace.list`); every
  // mutation carries ids the guard ownership-checks.
  'workspace.archiveSession', 'workspace.create', 'workspace.delete',
  'workspace.follow', 'workspace.insertBefore', 'workspace.insertSessionBefore',
  'workspace.pinSession', 'workspace.rename', 'workspace.unarchiveSession',
  'workspace.unpinSession',
  // 0.4.1-alpha.2: delete the caller's own Session together with its subagents
  // and side conversations. The request carries the root `sessionId`; the
  // dispatch guard checks it before the Host cascades to descendants.
  'workspace.deleteSession',
  // 0.2.3-alpha.4 adds the bulk archive for one Workspace. The guard
  // ownership-checks `workspaceId` (dsh-login records it on `workspace.create`),
  // and workspaces are per-user in this deployment, so this stays user-side.
  'workspace.archiveAllSessions',
  // 0.4.0-alpha.1: existence probe for the caller-supplied folder list the
  // workspace-environment editor shows — no host state is changed and the
  // same directory visibility is already open through `directoryPicker.list`.
  // The write half (`workspace.updateEnvironment`) stays admin-side below.
  'workspace.checkResources',
  // ── goals: per-session goal tracking (renamed from `goal.*`) ──────────────
  'goals.clear', 'goals.complete', 'goals.create', 'goals.edit', 'goals.get',
  'goals.pause', 'goals.resume',
  // ── subagents: the caller's own agent subtree ─────────────────────────────
  // 0.2.2-rc.2 renames `interruptByParent` → `interruptByUser` (the human
  // interrupting their own tree; same session scope). 0.2.3-alpha.3 adds
  // `selectModelByUser`, which sets the model of a child Session
  // (`childSessionId`) inside the caller's own agent subtree — the same
  // resource `subagents.prompt` already addresses.
  'subagents.interruptByUser', 'subagents.selectModelByUser', 'subagents.prompt',
  // ── agentTeams: the caller's own root session's Team mode ─────────────────
  // 0.2.2-rc.2 adds the single-method namespace: toggling Team tools for the
  // root Session (`agentId: SessionId`, resolved and ownership-checked like
  // `session.*`; descendants are rejected server-side).
  'agentTeams.setEnabled',
  // ── actionCards: user actions on in-chat cards ─────────────────────────────
  // `act` applies one verb to one card of the displayed Session; the Gateway
  // resolves `agent` server-side from the Session id, so it reaches only the
  // caller's own conversation (same trust shape as `terminal.*`).
  'actionCards.act',
  // ── forgePanel: the per-session git worktree / change-request panel ────────
  // Every method below is Session-scoped (first wire arg `sessionId: SessionId`,
  // a resource the Gateway resolves and the remote guard ownership-checks): it
  // inspects the Session's own checkout, follows, reviews or merges the
  // Session's bound change requests (0.2.2-alpha.3 adds the CI-checks read
  // `changeRequestChecks` and the review publisher `submitReview`; 0.2.2-rc.2
  // adds the commit/review/diff-base/reviewer reads, the review writer
  // `changeRequestReviewWrite`, the branch update, rerun-checks, per-file
  // viewed state and worktree cleanup — the same trust shape as the
  // already-admitted `merge`/`markReady`/`submitReview`, since they act on the
  // Session's own code host exactly like merging does),
  // and creates/enters worktrees for that Session — the same
  // trust shape as `terminal.*` (the agent can already run git/shell for the
  // user inside the Session's world). Host-wide secrets are not touched; the
  // sign-in probe reports only the state of the code host of the Session's
  // own checkout.
  //
  // 0.2.3-alpha.1 moves the *global* review controller (every `review*` method,
  // addressed by repository URL with no Session resource) into the same
  // namespace. Those are NOT Session-scoped: they act through the host's forge
  // credentials on whatever pull request the URL names, `reviewMerge` included,
  // so they are classified admin-only below. The four alpha.1 additions kept
  // here (`changesLens`, `extensions`, `revisit`, `worktreeBases`) are
  // Session-scoped reads like their neighbours. `forgePanel.branches` was
  // retired upstream in this release. 0.2.3-alpha.3 adds two Session-scoped
  // writers: `localWrite` (writes a file inside the Session's own checkout
  // with stale/replaced-path guards) and `setAutoMerge` (auto-merge of the
  // change request the Session is bound to, rejected server-side for a CR the
  // Session does not own). The review writes and `hostReadiness` stay
  // admin-only below.
  'forgePanel.changeRequestChecks', 'forgePanel.changeRequestCommits',
  'forgePanel.changeRequestDiff', 'forgePanel.changeRequestReview',
  'forgePanel.changeRequestReviewWrite', 'forgePanel.changeRequestStates',
  'forgePanel.changeRequestText', 'forgePanel.changeRequestViewed',
  'forgePanel.changesLens',
  'forgePanel.diffBases',
  'forgePanel.dismiss', 'forgePanel.extensions', 'forgePanel.follow',
  'forgePanel.localCommits', 'forgePanel.localDiff', 'forgePanel.localText',
  'forgePanel.localWrite',
  'forgePanel.markReady', 'forgePanel.merge', 'forgePanel.refresh',
  'forgePanel.requestReviews', 'forgePanel.requestWorktree',
  'forgePanel.restoreWorktree',
  'forgePanel.rerunChecks', 'forgePanel.reviewerCandidates',
  'forgePanel.revisit', 'forgePanel.setAutoMerge', 'forgePanel.setFileViewed',
  'forgePanel.submitReview', 'forgePanel.track',
  'forgePanel.updateBranch',
  // ── worktreeUi: the extracted per-Session worktree controller (0.4.0-alpha.1) ─
  // Every method is Session-scoped (first wire arg is a Gateway-resolved,
  // guard ownership-checked `sessionId`). These are the worktree half that
  // moved out of `forgePanel` (cancelWorktree, continueInProject,
  // retryWorktree, stopCreation, worktreeBases, worktreeCleanup) plus the
  // follow/revisit/requestWorktree/restoreWorktree set — same trust shape as
  // the Session's own shell/git (`terminal.*`).
  'worktreeUi.cancelWorktree', 'worktreeUi.continueInProject',
  'worktreeUi.follow', 'worktreeUi.requestWorktree',
  'worktreeUi.restoreWorktree', 'worktreeUi.retryWorktree',
  'worktreeUi.revisit', 'worktreeUi.stopCreation',
  'worktreeUi.worktreeBases', 'worktreeUi.worktreeCleanup',
  // ── llm: the provider/model catalogs the picker renders ───────────────────
  // (`llm.providers`/`llm.models` never existed on this wire line; these are
  // the real names — discovery is what settings→models failed on in issue #4.)
  'llm.discoverModels', 'llm.listConfigurableProviders', 'llm.listProviders',
  // 0.2.3-alpha.4 replaces the removed `session.modelCatalog` with
  // `models.catalog`, a read-only projection of the live provider registry
  // (it also discloses the deployment default, which the picker already shows).
  // The write half, `models.initializeDefaultModel`, changes the host-wide
  // default and is admin-only below.
  'models.catalog',
  // ── skills: the slash-command skill list (`skills.list`) ──────────────────
  'skills.list',
  // ── job: the background job controller ────────────────────────────────────
  'job.follow', 'job.kill', 'job.list',
  // ── terminal: the sidebar terminal ────────────────────────────────────────
  // Every method is session-agent-scoped by the Gateway (the `agent` argument
  // is supplied server-side, never by the browser), so it stays inside the
  // caller's own agent subtree — the same trust boundary as `session.prompt`
  // (an agent can already run shell for the user). `list`/`retain` address a
  // session explicitly and are ownership-checked. NOTE: since 0.1.6-alpha.2
  // user terminals run with the execution environment's system-user
  // permissions (no Agent sandbox); a stricter deployment subtracts these
  // (docs/adapt-dsh-0.1.6-alpha.2.md §4).
  // `handBack` (0.3.0-alpha.1) releases a terminal an Agent took over back to
  // the user (`agentId` is Gateway-resolved and the terminal id is
  // ownership-checked, like the rest of the family).
  'terminal.attach', 'terminal.close', 'terminal.create', 'terminal.environment',
  'terminal.handBack', 'terminal.list', 'terminal.rename', 'terminal.retain',
  'terminal.shells', 'terminal.watch',
  // ── remoteAccess: the client's own grant snapshot stream ──────────────────
  // The gateway always allows it and it answers with only the caller's own
  // grants, so admitting it keeps the mount silent on every page load.
  'remoteAccess.follow',
  // ── Files surface: preview/read/search/edit + Office rendering kit ─────────
  // Each call carries the scoped session identity (workspaceFileScopeId),
  // resolved and ownership-checked by the Gateway. 0.4.1-alpha.2 adds the
  // editor save path `writeBytes`; like `readBytes`/`terminal.*`, its
  // single-file host access can use an absolute path outside the workspace
  // root, so the scope id — not path confinement — is the ownership boundary.
  // 0.2.2-rc.2 renames `officeToPdf` → `officeKit` (same two methods, same
  // `workspaceFileScopeId` scope).
  'workspaceFiles.changes', 'workspaceFiles.list', 'workspaceFiles.read',
  'workspaceFiles.readBytes', 'workspaceFiles.search', 'workspaceFiles.stat',
  'workspaceFiles.writeBytes',
  'officeKit.generation', 'officeKit.render',
  // ── speech: per-user dictation preferences + transcription ────────────────
  // `configure` persists the caller's own recognizer settings.
  'speech.cancelPreparation', 'speech.catalog', 'speech.configure',
  'speech.follow', 'speech.prepare', 'speech.transcribe',
  // ── schedule: the user's own scheduled runs ───────────────────────────────
  // 0.2.2-alpha.3 reshaped the surface: the retired `update`/`delete` pair is
  // folded into `edit` (one call updates or deletes a task), and `create`,
  // `run` (deliver one task now), `view` (read one task) and `deliveryLimits`
  // (the recurrence picker's interval constraint) join the already-admitted
  // `catalog`/`list`/`history` reads. Same trust shape as before: tasks are
  // addressed by id on the Host's shared schedule domain (upstream models no
  // per-task ownership — the pre-existing reads already expose it), and the
  // host-wide sweep `deleteInactive` stays admin-only.
  'schedule.catalog', 'schedule.create', 'schedule.deliveryLimits',
  'schedule.edit', 'schedule.history', 'schedule.list', 'schedule.run',
  'schedule.view',
  // ── composer + pickers the GUI calls on ordinary-user pages ───────────────
  // `directoryPicker.*` is the "add workspace" directory chooser
  // (`ui-workspace/src/client/navigation.ts`), i.e. issue #4 symptom 1. It is
  // admitted because the capability class is already open to ordinary users
  // (`terminal.*` runs shell as the same system user), and because the
  // dangerous half — registering the picked directory — stays guarded:
  // `workspace.create` is confined to the caller's sandbox by the workspace
  // mutation guard, so a pick outside it is rejected at that call, not here.
  'commands.execute', 'commands.list',
  'directoryPicker.createDirectory', 'directoryPicker.list', 'directoryPicker.pick',
  // `execHostOption.*` moved admin-only in 0.4.0-alpha.1: its methods now take
  // a host handle, enumerate/connect every configured execution host, and
  // create placeholder Workspaces — see ADMIN_ONLY_METHODS below.
  // ── device directory: the caller's own browser registration (alpha.1) ──────
  // `presence` is the per-connection stream every browser tab opens (its
  // payload is the caller's own `DevicePresence { hostId, recognition }`), and
  // the two `report*` writers stamp browser details and recognition evidence on
  // the calling login's own row. No other device is addressable here; the
  // directory read and sign-out half stays admin-only below.
  'deviceHub.presence', 'deviceHub.reportBrowserDetails', 'deviceHub.reportRecognition',
  // ── attachments, references, feedback, telemetry ──────────────────────────
  'fileReferences.list', 'fileUploads.upload',
  'messageFeedback.delete', 'messageFeedback.list', 'messageFeedback.put',
  'sessionFeedback.record',
  'sessionReferenceResolver.candidates',
  // `permissionPresets.set` (0.2.3-alpha.1) switches the approval policy of the
  // caller's own Session through `switchPreset`; `sessionStatus.mark` /
  // `sessionStatus.follow` read and write the per-Session read/unread state
  // (the Gateway resolves `sessionId` and `ctx.remoteAccess.allows` filters the
  // stream), so both stay inside the same per-user scope as `session.*`.
  'permissionPresets.catalog', 'permissionPresets.set',
  'sessionStatus.follow', 'sessionStatus.mark',
  'productAnalytics.enabled', 'productAnalytics.report', 'productAnalytics.watchPolicy',
  // ── chain-of-thought translation (a per-user reading aid) ─────────────────
  'cotTranslation.limits', 'cotTranslation.translate',
  // ── pluginRecommendations: the enable-official-plugin card's text ──────────
  // `describe` reads the catalog text behind one logged card; `agent` is
  // Gateway-resolved and the `callId` must name a live card of that Session,
  // so it is session-scoped like `actionCards.act`.
  'pluginRecommendations.describe',
  // ── the agent's ask-the-user dialog ───────────────────────────────────────
'userQuestions.answer', 'userQuestions.attachWait', 'userQuestions.holdTimeout', 'userQuestions.watchTimeout',
  // ── toolResults: the Session's own tool-result trajectory stream ──────────
  'toolResults.watch',
  // ── deepseek-chat-import: the conversation-archive importer's limits ───────
  // 0.2.2-rc.3 adds the chat-import feature (#8342). `limits` reports the
  // upload constraints the browser checks before posting an exported archive;
  // upstream declares the surface owner-only, and under dsh-login every
  // signed-in browser user is an owner principal, so the read always
  // succeeds — a harmless per-user read, same trust shape as the
  // schedule/session catalog reads. The archive upload itself is an HTTP POST
  // route (`/api/deepseek-chat-import/archive`), not a wire method, so it is
  // outside this registry's scope.
  'deepseekChatImport.limits',
])

/**
 * Instance-level wire surface: never reachable by an ordinary user.
 *
 * Grouped by why:
 *  - `account`              – the process-wide upstream DeepSeek Platform grant
 *                             (sign-in/out, balance, profile): operator data.
 *  - `credentials`          – secret storage describe/set/unset.
 *  - `settings`             – host configuration documents.
 *  - `agentPresets`         – preset definitions (system prompts + plugin
 *                             composition) get injected into new sessions; they
 *                             are authoring surface, kept admin-only even
 *                             though the client half reads/selects them.
 *  - `pluginManager` / `pluginMarket` / `pluginInventory` /
 *    `pluginRegistryProbe`  – install/enable/remove bundles, rewrite the
 *                             instance-wide market index list, enumerate the
 *                             host's plugin tree.
 *  - `liveshareShares`      – publishing sessions to external viewers through
 *                             the Liveshare server, the host's relay
 *                             connection and owner identity, and the share
 *                             audit trail (upstream declares the whole surface
 *                             "owner-only").
 *  - `mcpManager` / `web`   – host-wide MCP server lifecycle and the
 *                             instance's registered web search/fetch provider
 *                             registry (0.2.2-rc.2 additions).
 *  - `dynamicCordisRunner`  – runs arbitrary host-side plugin code.
 *  - `desktopFiles`         – opens/reveals raw host paths in host
 *                             applications; upstream binds no peer to the
 *                             path (0.2.3-alpha.4).
 *  - `imConnector`          – the instance-wide IM bot registry and its
 *                             credential writes (0.2.3-alpha.4).
 *  - `cuaAccess`            – host-native permission, application-consent and
 *                             system-input controls.
 *  - `sessionAutoResume`    – the host-wide interrupted-Session watch/decide
 *                             stream (0.2.3-alpha.4).
 *  - `models` (default write) – the agent default every unconfigured Session
 *                             inherits (0.2.3-alpha.4).
 *  - `appCast`              – app-window preview streams over Desktop shared
 *                             textures; the handle is not peer-bound
 *                             (0.3.0-alpha.1).
 *  - `connectors` (import)  – bulk import/scan of the instance-wide custom MCP
 *                             registry (0.3.0-alpha.1).
 *  - `deviceHub`            – the host-wide device directory and its per-device
 *                             sign-out (0.3.0-alpha.1).
 *  - `cuaAccess` (Session)  – application-consent reads addressed by a
 *                             sessionId upstream does not bind to the caller
 *                             (0.3.0-alpha.1).
 */
export const ADMIN_ONLY_METHODS: ReadonlySet<string> = new Set([
  'account.cancelSignIn', 'account.getBalance', 'account.getProfile', 'account.getState',
  'account.hasRunningAccountTasks', 'account.signOut', 'account.startSignIn', 'account.watch', 'account.watchExpiry',
  // 0.4.1-alpha.1 moved this trio out of `account`; DeepSeek Platform account
  // notification data remains operator-side (same classification as before).
  'accountNotifications.getNotificationContent', 'accountNotifications.getNotifications',
  'accountNotifications.reportNotificationEvent',
  'agentPresets.composed', 'agentPresets.label', 'agentPresets.list', 'agentPresets.read', 'agentPresets.select',
  // ── workspace.updateEnvironment: rewrite a Workspace's raw host folders ────
  // 0.4.0-alpha.1. Addressed by `environmentId`, which the ownership index
  // cannot map to a Workspace (no Session id in the args), so it stays
  // operator-side exactly like the directory choice in `workspace.create`.
  // The read-only existence probe (`workspace.checkResources`) is user-side.
  'workspace.updateEnvironment',
  // ── execHostOption: host-addressed execution-host controls (0.4.0-alpha.1) ─
  // `watchHosts` lists every configured execution host, `connect` opens one,
  // `listDirectories` reads its filesystem, `createWorkspace` writes a
  // placeholder Workspace in its store. No Session scope remains after rc.2
  // retired the session-addressed trio, so the namespace is admin-only.
  'execHostOption.connect', 'execHostOption.createWorkspace',
  'execHostOption.listDirectories', 'execHostOption.watchHosts',
  'claudeCodeMods.pressBand', 'claudeCodeMods.watchBand',
  'credentials.describe', 'credentials.set', 'credentials.unset',
  'dynamicCordisRunner.getClientCode', 'dynamicCordisRunner.inventory',
  'dynamicCordisRunner.invoke', 'dynamicCordisRunner.reportClientGuardFailure',
  'dynamicCordisRunner.reportRenderFailure',
  'dynamicCordisRunner.resolveInspectQuery',
  'dynamicCordisRunner.resolveRequestRun', 'dynamicCordisRunner.runHostHalf',
  'dynamicCordisRunner.settleUserRun', 'dynamicCordisRunner.stopFromPanel',
  'dynamicCordisRunner.syncInspectManifest', 'dynamicCordisRunner.undefineFromPanel',
  // ── mcpManager: host-wide MCP server lifecycle (0.2.2-rc.2) ────────────────
  // Probe by server name, restart, and watch every managed server's view.
  // MCP servers are instance configuration, so the whole namespace is
  // operator territory (same reasoning as `settings.*`).
  'mcpManager.probe', 'mcpManager.restart', 'mcpManager.watch',
  // ── web: the host's search/fetch provider registry (0.2.2-rc.2) ────────────
  // `listProviders` is read-only, but it enumerates the instance's registered
  // web providers — a host configuration view; the selection itself lives in
  // settings, which is already admin-only.
  'web.listProviders',
  'pluginInventory.list',
  'pluginManager.cancelInstall', 'pluginManager.inspect',
  'pluginManager.installBundle', 'pluginManager.listBundles',
  'pluginManager.listPlugins', 'pluginManager.listVersionExemptions',
  'pluginManager.listVersions', 'pluginManager.readBundleDetail',
  'pluginManager.registries', 'pluginManager.removeBundle',
  'pluginManager.setBundleEnabled', 'pluginManager.setPluginEnabled',
  'pluginManager.setVersionExemption', 'pluginManager.updateBundle', 'pluginManager.waitForInstall',
  'pluginMarket.listIndexes', 'pluginMarket.readEntryDetail', 'pluginMarket.search', 'pluginMarket.setIndexes',
  'pluginRegistryProbe.fastest',
  // ── cuaAccess: host-native permission and application consent controls ────
  // The whole surface drives the HOST machine (macOS privacy prompts through
  // the native helper, the shared application-consent store, and the
  // host-wide PTC profile edit behind `enablePersistentPtc`), so it stays
  // operator territory even though the client page lives in a Session.
  'cuaAccess.applicationIcons', 'cuaAccess.applications',
  'cuaAccess.enablePersistentPtc', 'cuaAccess.openSettings',
  'cuaAccess.ptcConfiguration', 'cuaAccess.requestPermission',
  'cuaAccess.retryApproval', 'cuaAccess.revoke', 'cuaAccess.systemStatus',
  // 0.2.3-alpha.4 adds the host system-input controls:
  // `systemInputConfiguration` reads/writes the machine's input-blocking profile
  // and `setSystemInputBlocked` flips it — host-wide, not Session-scoped.
  'cuaAccess.setSystemInputBlocked', 'cuaAccess.systemInputConfiguration',
  // 0.3.0-alpha.1 adds three Session-addressed reads: `sessionApps` and
  // `sessionAppIcon` enumerate (and read the icon of) the applications a
  // Session's Agent may use, `previewAvailable` reports whether app preview is
  // supported. They take a `sessionId` the upstream service does not bind to
  // the calling peer, so they stay with the rest of the consent surface.
  'cuaAccess.previewAvailable', 'cuaAccess.sessionAppIcon', 'cuaAccess.sessionApps',
  // 0.3.0-rc.2 adds `animationsAvailable`, a host-wide display-preference read
  // (`ui-cua.blockAnimations` in the current profile) that takes no Session; it
  // stays with the host-native cuaAccess controls above.
  'cuaAccess.animationsAvailable',
  // ── appCast: an application window's preview stream (0.3.0-alpha.1) ────────
  // `events(sessionId)` follows the window a Session's Agent selected, captured
  // through the Desktop's shared textures; `dismiss`/`retry` take an AppCastId +
  // visit that upstream binds to no peer. Like `officePreview`, the handle is
  // not tied to the caller, so a non-admin could observe or control another
  // user's application window; the namespace stays admin-side until upstream
  // scopes it per principal.
  'appCast.dismiss', 'appCast.events', 'appCast.retry',
  // ── desktopFiles: open/reveal host paths in desktop applications (alpha.4) ─
  // The replacement for the retired session.* open-folder trio. `open` takes a
  // raw host path and the upstream check only verifies that the path maps into
  // the environment's filesystem; it never binds the path to the calling peer.
  // `open` can also launch an application, and `applications` lists the host's
  // installed apps. In a multi-user deployment any signed-in user could
  // therefore open another user's file or launch host programs, so the
  // namespace stays admin-side until upstream scopes it per principal.
  'desktopFiles.applications', 'desktopFiles.canOpen', 'desktopFiles.open',
  // ── deviceHub: the host-wide device directory (0.3.0-alpha.1) ──────────────
  // `list` enumerates every device registered on the Host (host UUID included)
  // and `requestLogout` signs out any device by id. Operator territory, even
  // though the caller's own registration stays user-side above.
  'deviceHub.list', 'deviceHub.requestLogout',
  // ── imConnector: the instance-wide IM bot registry (alpha.4) ───────────────
  // Create/update/remove/watch messaging bots and write their secrets into the
  // Host credentials store; one bot serves every Session on the Host, so this
  // is operator configuration (the Connectors/MCP boundary).
  'imConnector.check', 'imConnector.create', 'imConnector.provision',
  'imConnector.removeBot', 'imConnector.setSecret', 'imConnector.update',
  'imConnector.watch',
  // ── liveshareShares: the host's share publishing and relay management ──────
  // Upstream declares the whole surface the "Owner-only Remote surface over
  // the share-management operations": publishing Sessions to external viewers
  // through the Liveshare server, the host's relay connection, its owner
  // identity and the share audit trail. That is operator territory in a
  // multi-user deployment (external exposure + host-wide state), so the whole
  // namespace stays admin-side; a future user-scoped subset would need
  // per-share ownership checks dsh-login does not model yet.
  'liveshareShares.addSessions', 'liveshareShares.audit', 'liveshareShares.capabilities',
  'liveshareShares.create', 'liveshareShares.identity',
  'liveshareShares.list', 'liveshareShares.relay', 'liveshareShares.reconnect',
  'liveshareShares.removeSessions',
  'liveshareShares.setCapabilities', 'liveshareShares.setPrimarySession', 'liveshareShares.setRelay',
  'liveshareShares.stop', 'liveshareShares.testPublish',
  'liveshareShares.testRelay', 'liveshareShares.updatePermissions',
  // `deleteInactive` sweeps every ended task across the whole Host domain
  // (no Session scope on the wire), so it is an operator action even though
  // the rest of `schedule.*` is the caller's own surface.
  'schedule.deleteInactive',
  // ── 0.2.3-alpha.1: the global code-host review controller ────────────────
  // The `review*` family is the same forge panel service, but addressed by
  // repository URL with no Session resource: it lists, reads, stages and
  // SUBMITS/MERGES pull requests through the host's own code-host credentials
  // (`reviewMerge`, `reviewRerunChecks`), i.e. it can touch repositories no
  // Session owns. Operator territory, like `liveshareShares.*`.
  'forgePanel.reviewChangeRequest', 'forgePanel.reviewChecks',
  'forgePanel.reviewCommits', 'forgePanel.reviewCount',
  'forgePanel.reviewDescription', 'forgePanel.reviewDiff',
  'forgePanel.reviewLists', 'forgePanel.reviewMarkReady',
  'forgePanel.reviewMerge', 'forgePanel.reviewPoll',
  'forgePanel.reviewRefresh', 'forgePanel.reviewRequestReviews',
  'forgePanel.reviewRerunChecks', 'forgePanel.reviewReviewerCandidates',
  'forgePanel.reviewSetViewed', 'forgePanel.reviewStage',
  'forgePanel.reviewSubmit', 'forgePanel.reviewText',
  'forgePanel.reviewThreadWrite', 'forgePanel.reviewThreads',
  'forgePanel.reviewUpdateBranch', 'forgePanel.reviewViewed',
  // 0.2.3-alpha.3 extends the same controller: `reviewActivity` reads a pull
  // request's activity, `reviewComment` posts a comment, `reviewSetAutoMerge`
  // toggles auto-merge — all by repository URL through the host's
  // credentials. `hostReadiness` reports the sign-in state of the operator's
  // configured forge hosts (no Session resource): credential state.
  'forgePanel.hostReadiness', 'forgePanel.reviewActivity',
  'forgePanel.reviewComment', 'forgePanel.reviewSetAutoMerge',
  // 0.3.0-alpha.1 adds `providerHosts` (the host's forge provider stream) and
  // `reviewChangeState(id, change)` (a URL-addressed change-state writer) — the
  // same no-Session-resource controller as their neighbours.
  'forgePanel.providerHosts', 'forgePanel.reviewChangeState',
  // ── connectors: the instance-wide custom MCP server registry (alpha.3) ───
  // `saveServer`/`removeServer`/`setServerEnabled` write the Host's custom
  // connector list and `watchServers` streams it. MCP servers run on the Host
  // for every Session, so the registry is operator configuration — the same
  // boundary as `mcpManager.*`.
  'connectors.removeServer', 'connectors.saveServer',
  'connectors.setServerEnabled', 'connectors.watchServers',
  // 0.3.0-alpha.1 adds `importServers` (bulk import into the same registry from
  // settings JSON or an editor's MCP config) and `scanImports` (lists the
  // importable servers found in the host's editor configs).
  'connectors.importServers', 'connectors.scanImports',
  // ── officePreview + frameForwarding: native document preview (alpha.3) ───
  // `officePreview.open` does resolve a Session-scoped workspace file, but the
  // returned `documentId` is an opaque Host handle later calls do NOT bind to
  // the calling peer upstream: `events` streams every open document's events
  // (making other users' ids learnable) and `paint`/`pagePreview`/`selection`/
  // `values` would then read another user's file. Until upstream scopes the
  // handle per peer this surface stays admin-side; `frameForwarding.*`
  // forwards Desktop shared-texture frames keyed by host-wide receiver ids and
  // travels with it.
  'officePreview.availability', 'officePreview.command', 'officePreview.events',
  'officePreview.info', 'officePreview.input', 'officePreview.open',
  'officePreview.pagePreview', 'officePreview.paint', 'officePreview.part',
  'officePreview.presentation', 'officePreview.reconnect',
  'officePreview.release', 'officePreview.retain', 'officePreview.selection',
  'officePreview.values', 'officePreview.viewport',
  'frameForwarding.events', 'frameForwarding.viewport',
  // ── readAloud: Host TTS synthesis (alpha.3) ─────────────────────────────
  // `plan`/`synthesize` cut a finalized assistant message into segments, but
  // the audio is synthesized by the Host's configured TTS provider and billed
  // to the operator; upstream declares the whole namespace owner-only.
  'readAloud.configure', 'readAloud.follow', 'readAloud.plan',
  'readAloud.sample', 'readAloud.synthesize',
  // ── connectorAccounts: host connector credentials (0.2.3-alpha.1) ────────
  // Start/cancel/watch the sign-in flows of the host's configured connectors
  // (code host, cloud storage, …); the tokens belong to the instance, not to a
  // browser user.
  'connectorAccounts.cancel', 'connectorAccounts.start',
  'connectorAccounts.watch',
  // ── remoteConnection: host network pairing (0.2.3-alpha.1) ───────────────
  // Pairing requests, QR/login URLs and connection status of the Host's
  // remote-access service: exposing the host to other devices is operator
  // territory (the same boundary `liveshareShares.*` sits behind).
  'remoteConnection.cancel', 'remoteConnection.create',
  'remoteConnection.decidePairing', 'remoteConnection.loginUrl',
  'remoteConnection.pairingRequests', 'remoteConnection.status',
  // ── pluginEvents: the host plugin-graph stream (0.2.3-alpha.1) ───────────
  // `follow` streams every plugin-graph/rebuild event of the instance (the
  // client-hmr surface). In a multi-user deployment the boot manifest is what
  // dsh-login's whole-UI role gate filters, so handing non-admins the live
  // graph would let them re-activate bundles the gate omits; admin-only.
  'pluginEvents.follow',
  // ── models: the host-wide default model (alpha.4) ──────────────────────────
  // `initializeDefaultModel` saves `agentDefaultModel` (the selection every
  // unconfigured Session inherits) after account login. Alpha.3 exposed the
  // same operation as `session.initializeDefaultModel`, which ordinary users
  // could reach; the rename plus this classification closes that leak.
  'models.initializeDefaultModel',
  // ── sessionAutoResume: host-wide interrupted-Session recovery (alpha.4) ────
  // `watch` streams every interrupted Session on the Host (ids and titles) and
  // `decide` resumes or dismisses any one of them by id; upstream models no
  // per-peer scope here, so admitting it would leak other users' Sessions.
  'sessionAutoResume.decide', 'sessionAutoResume.watch',
  'settings.describe', 'settings.mutate', 'settings.openSettingsDocument',
  'settings.replace', 'settings.update',
])

/**
 * Host-internal methods: neither a user action nor an admin UI action. They
 * exist for first-use host plumbing (`workspace.initializeDefault` derives both
 * the directory name and title server-side), so they are denied to ordinary
 * users and deliberately not advertised anywhere.
 */
export const HOST_INTERNAL_METHODS: ReadonlySet<string> = new Set([
  'workspace.initializeDefault',
])

/**
 * The complete wire surface these buckets classify. Kept as a derived union so
 * the three sets above have one build-time invariant to satisfy and callers
 * have one place to ask "is this a method upstream actually ships?".
 */
export const WIRE_SURFACE: ReadonlySet<string> = new Set([
  ...USER_ALLOWED,
  ...ADMIN_ONLY_METHODS,
  ...HOST_INTERNAL_METHODS,
])

/** How a wire method is classified for an ordinary user. */
export type WireMethodClass = 'user' | 'admin' | 'host-internal' | 'unknown'

/** Classify one wire method against the buckets in this module. */
export function classifyWireMethod(method: string): WireMethodClass {
  const canonical = canonicalWireMethod(method)
  if (USER_ALLOWED.has(canonical)) return 'user'
  if (ADMIN_ONLY_METHODS.has(canonical)) return 'admin'
  if (HOST_INTERNAL_METHODS.has(canonical)) return 'host-internal'
  return 'unknown'
}

/**
 * Whether the method is part of the wire surface this build knows about. An
 * `unknown` answer for a real `/api` call usually means upstream renamed a
 * method the allow-list still spells the old way — the exact failure mode issue
 * #4 hit — so the bridge wall reports those for diagnosis.
 */
export function isKnownWireMethod(method: string): boolean {
  return WIRE_SURFACE.has(canonicalWireMethod(method))
}

/** May an ordinary (non-admin) user call this wire method? */
export function isUserAllowed(method: string): boolean {
  return USER_ALLOWED.has(canonicalWireMethod(method))
}
