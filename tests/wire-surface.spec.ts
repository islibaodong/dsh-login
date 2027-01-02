import { readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import snapshot from './fixtures/wire-surface.json'
import {
  ADMIN_ONLY_METHODS,
  HOST_INTERNAL_METHODS,
  USER_ALLOWED,
  WIRE_SURFACE,
  WIRE_SURFACE_DSH_VERSION,
  classifyWireMethod,
  isKnownWireMethod,
  isUserAllowed,
} from '../src/lib/api-filter.ts'
import { enumerateWireSurface } from '../scripts/dump-wire-surface.mjs'

/**
 * Issue #4 regression: the allow-list had drifted a whole DSH wire generation
 * behind, so live methods (`session.modelCatalog`, `llm.listProviders`, …) fell
 * through `USER_ALLOWED` and the bridge wall answered `not permitted for this
 * user` to ordinary users. These tests keep the three buckets a *total,
 * disjoint* classification of the wire surface, so any upstream rename shows up
 * as a failing build instead of a silently broken user feature.
 */

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const snapshotMethods: readonly string[] = snapshot.methods

/** A DSH checkout to cross-check against, when one is reachable. */
function liveCheckout(): string | undefined {
  const candidates = [
    process.env.DSH_HARNESS_CHECKOUT,
    join(repoRoot, '..', 'deepseek-harness'),
  ].filter((c): c is string => typeof c === 'string' && c !== '')
  return candidates.find(c => statSync(join(c, 'packages'), { throwIfNoEntry: false })?.isDirectory() === true)
}

describe('wire surface classification', () => {
  it('pins the snapshot to a DSH release', () => {
    expect(snapshot.dshVersion).toBe(WIRE_SURFACE_DSH_VERSION)
    expect(snapshot.count).toBe(snapshotMethods.length)
    expect(new Set(snapshotMethods).size).toBe(snapshotMethods.length)
    expect(snapshotMethods.length).toBeGreaterThan(100)
  })

  it('covers the snapshot exactly — no unclassified wire method', () => {
    const classified = new Set([...USER_ALLOWED, ...ADMIN_ONLY_METHODS, ...HOST_INTERNAL_METHODS])
    const missing = snapshotMethods.filter(m => !classified.has(m))
    expect(missing).toEqual([])
    expect(classified.size).toBe(snapshotMethods.length)
    expect([...WIRE_SURFACE].sort()).toEqual([...snapshotMethods].sort())
  })

  it('has no dead entries — every classified method exists on the wire', () => {
    const live = new Set(snapshotMethods)
    const dead = [...WIRE_SURFACE].filter(m => !live.has(m)).sort()
    expect(dead).toEqual([])
  })

  it('keeps the three buckets disjoint', () => {
    const user = [...USER_ALLOWED]
    const overlapWithAdmin = user.filter(m => ADMIN_ONLY_METHODS.has(m))
    const overlapWithInternal = user.filter(m => HOST_INTERNAL_METHODS.has(m))
    const adminInternal = [...ADMIN_ONLY_METHODS].filter(m => HOST_INTERNAL_METHODS.has(m))
    expect(overlapWithAdmin).toEqual([])
    expect(overlapWithInternal).toEqual([])
    expect(adminInternal).toEqual([])
  })

  it('keeps the bucket sizes deliberate', () => {
    // A silent shrink here means a user feature was demoted without a test
    // change; a silent growth means the admin boundary moved.
    expect(USER_ALLOWED.size).toBe(161)
    expect(ADMIN_ONLY_METHODS.size).toBe(186)
    expect(HOST_INTERNAL_METHODS.size).toBe(1)
  })

  it('keeps the 0.4.0-rc.1 session.search → session.searchStream rename', () => {
    expect(isUserAllowed('session.searchStream')).toBe(true)
    expect(classifyWireMethod('session.searchStream')).toBe('user')
    expect(isKnownWireMethod('session.search')).toBe(false)
    expect(classifyWireMethod('session.search')).toBe('unknown')
  })

  it('pins the 0.4.1-alpha.1 accountNotifications namespace and admits the legacy names as admin-only', () => {
    expect(WIRE_SURFACE_DSH_VERSION).toBe('0.4.1-alpha.2')
    const operations = ['getNotificationContent', 'getNotifications', 'reportNotificationEvent']
    for (const operation of operations) {
      const current = `accountNotifications.${operation}`
      const legacy = `account.${operation}`
      expect(WIRE_SURFACE.has(current), `${current} is in the current snapshot`).toBe(true)
      expect(classifyWireMethod(current), `${current} stays admin-only`).toBe('admin')
      expect(isUserAllowed(current), `${current} must not reach ordinary users`).toBe(false)
      // rc.1 and rc.2 are still inside engines.dsh; their wire names must
      // remain known and admin-only even though they left the newest snapshot.
      expect(WIRE_SURFACE.has(legacy), `${legacy} is a compatibility alias only`).toBe(false)
      expect(isKnownWireMethod(legacy), `${legacy} is valid on supported rc hosts`).toBe(true)
      expect(classifyWireMethod(legacy), `${legacy} stays admin-only`).toBe('admin')
      expect(isUserAllowed(legacy), `${legacy} must not reach ordinary users`).toBe(false)
    }
  })

  it('cross-checks the live registry when a DSH checkout is reachable', () => {
    const checkout = liveCheckout()
    if (checkout === undefined) {
      // No checkout on this machine: the vendored snapshot is the authority.
      expect(snapshotMethods.length).toBe(348)
      return
    }
    let checkoutVersion: unknown
    try {
      checkoutVersion = (JSON.parse(readFileSync(join(checkout, 'package.json'), 'utf8')) as { version?: unknown }).version
    } catch {
      checkoutVersion = undefined
    }
    if (typeof checkoutVersion === 'string' && checkoutVersion !== WIRE_SURFACE_DSH_VERSION) {
      // A checkout pinned to another release tag is not comparable against
      // this snapshot even when method count matches (0.4.0-alpha.1 and
      // 0.4.0-rc.1 both expose 346 methods while swapping `session.search`
      // for `session.searchStream`).
      return
    }
    const live = enumerateWireSurface(checkout)
    if (live.length !== snapshotMethods.length) {
      // A checkout of a different wire generation (a dev tree, an older or
      // newer release) is not comparable against this pinned snapshot: the
      // strict total/disjoint checks above stay authoritative, and the next
      // watch re-pins the snapshot. Without this guard the default
      // `../deepseek-harness` dev checkout would fail every test run between
      // watches.
      return
    }
    const unclassified = live.filter(m => !isKnownWireMethod(m)).sort()
    const vanished = snapshotMethods.filter(m => !live.includes(m)).sort()
    expect(unclassified).toEqual([])
    expect(vanished).toEqual([])
  })

  it('classifies the 0.4.1-alpha.2 session-delete, sidechat-cleanup and file-save additions as user-side', () => {
    for (const method of ['workspace.deleteSession', 'sidechat.deleteUnused', 'workspaceFiles.writeBytes']) {
      expect(WIRE_SURFACE.has(method), `${method} is in the alpha.2 snapshot`).toBe(true)
      expect(classifyWireMethod(method), `${method} is user-scoped`).toBe('user')
      expect(isUserAllowed(method)).toBe(true)
    }
    // alpha.1 hosts are still inside engines.dsh: classification-only alias
    // preserves their older sidechat spelling without adding it to the snapshot.
    expect(WIRE_SURFACE.has('sidechat.archiveUnused')).toBe(false)
    expect(isKnownWireMethod('sidechat.archiveUnused')).toBe(true)
    expect(isUserAllowed('sidechat.archiveUnused')).toBe(true)
    expect(classifyWireMethod('sidechat.archiveUnused')).toBe('user')
  })

  it('grants every method issue #4 reported as denied', () => {
    // The three symptoms: choosing a model, adding a workspace directory, and
    // the settings→models provider catalog.
    for (const method of [
      'models.catalog',
      'session.selectModel',
      'models.catalog',
      'llm.listProviders',
      'llm.listConfigurableProviders',
      'llm.discoverModels',
      'directoryPicker.pick',
      'directoryPicker.list',
      'directoryPicker.createDirectory',
      'workspace.create',
      'workspace.follow',
      'skills.list',
      'goals.create',
    ]) {
      expect(isUserAllowed(method), `${method} must be user-reachable`).toBe(true)
      expect(classifyWireMethod(method)).toBe('user')
    }
  })

  it('keeps the retired pre-0.1.5 spellings out of the allow-list', () => {
    // These names appeared in dsh-login ≤ 0.3.5 and never existed on this wire
    // line; leaving them in is what made the allow-list look complete.
    for (const method of [
      'session.history', 'session.models', 'subagent.list', 'subagent.history',
      'subagent.prompt', 'subagent.interrupt', 'host.describe', 'workspace.list',
      'workspaceFiles.readAll', 'workspaceFiles.readRelated', 'skill.list',
      'llm.providers', 'llm.models', 'goal.create', 'goal.edit', 'goal.pause',
      'goal.resume', 'goal.complete', 'goal.clear', 'respond',
    ]) {
      expect(isUserAllowed(method), `${method} must not be allow-listed`).toBe(false)
      expect(isKnownWireMethod(method), `${method} is not on the wire`).toBe(false)
    }
  })

  it('denies the admin-only surface to ordinary users', () => {
    for (const method of [
      'credentials.set', 'settings.update', 'agentPresets.select',
      'pluginManager.installBundle', 'pluginMarket.setIndexes',
      'account.startSignIn', 'dynamicCordisRunner.invoke', 'pluginInventory.list',
    ]) {
      expect(isUserAllowed(method)).toBe(false)
      expect(classifyWireMethod(method)).toBe('admin')
    }
  })

  it('classifies the 0.4.0-alpha.1 workspace-environment and worktree additions', () => {
    // New session/workspace-scoped members of the user surface.
    for (const method of [
      'session.resumeQueue', 'workspace.checkResources',
      'worktreeUi.follow', 'worktreeUi.requestWorktree', 'worktreeUi.revisit',
    ]) {
      expect(classifyWireMethod(method), `${method} should be user-side`).toBe('user')
    }
    // Host-addressed surfaces (raw workspace folders, every execution host)
    // stay operator-side; the retired spellings must not linger as dead entries.
    for (const method of [
      'workspace.updateEnvironment',
      'agentPresets.label',
      'execHostOption.connect', 'execHostOption.createWorkspace',
      'execHostOption.listDirectories', 'execHostOption.watchHosts',
    ]) {
      expect(classifyWireMethod(method), `${method} should be admin-side`).toBe('admin')
    }
    for (const method of [
      'session.page', 'forgePanel.cancelWorktree', 'forgePanel.continueInProject',
      'forgePanel.retryWorktree', 'forgePanel.stopCreation',
      'forgePanel.worktreeBases', 'forgePanel.worktreeCleanup',
      'execHostOption.clearSelection', 'execHostOption.setSelection', 'execHostOption.state',
    ]) {
      expect(isKnownWireMethod(method), `${method} was retired in 0.4.0-alpha.1`).toBe(false)
    }
  })
})
