import { describe, expect, it } from 'vitest'
import { installAdmitShadow, installDispatchShadows, filterWorkspaceFollowFrames, filterSessionSearchFrames, filterSessionControlFrames, filterSessionStatusFrames, filterRemoteEventFrames, peerUser, deniedRpc } from '../src/seam/dispatch-guard.ts'
import { collectIds } from '../src/policy/remote-guard.ts'
import { SessionStore } from '../src/state/session.ts'
import { OwnershipIndex } from '../src/state/ownership.ts'
import { buildCookieHeader } from '../src/lib/auth.ts'
import { tmpFile } from './helpers.ts'
import type { IncomingMessage } from 'node:http'

function fakeRequest(cookie?: string): IncomingMessage {
  return { headers: cookie === undefined ? {} : { cookie } } as unknown as IncomingMessage
}

interface Harness {
  store: SessionStore
  ownership: OwnershipIndex
  browserPeer: { id: string; principal: { kind: string }; interactions: string; signal: AbortSignal }
  apiPeer: { id: string; principal: { kind: string }; interactions: string; signal: AbortSignal }
  admit: (request: IncomingMessage) => { peer?: unknown; rejection?: number }
  gateway: {
    dispatchRpc: (endpoint: string, payload: unknown, signal: AbortSignal, peer: unknown) => Promise<unknown>
    openWireStream: (endpoint: string, payload: unknown, uplink: AsyncIterable<unknown>, peer: unknown, signal: AbortSignal, control: unknown, window: unknown) => Promise<unknown>
  }
  uninstalls: Array<() => void>
}

function harness(sessionSource?: Parameters<typeof installDispatchShadows>[1]['sessionSource']): Harness {
  const store = new SessionStore(3600)
  const ownership = new OwnershipIndex(tmpFile())
  const browserPeer = { id: 'browser-peer', principal: { kind: 'owner' }, interactions: 'answer', signal: new AbortController().signal }
  const apiPeer = { id: 'api-peer', principal: { kind: 'owner' }, interactions: 'none', signal: new AbortController().signal }
  const connection = {
    browserPeer,
    admit(request: IncomingMessage): { peer?: unknown; rejection?: number } {
      // Mirrors the upstream admit(): a v1 browser cookie → the shared peer,
      // a v2 API credential → the per-connection peer, anything else → 401.
      const cookie = request.headers.cookie
      if (cookie === undefined) return { rejection: 401 }
      if (cookie.includes('dsh-auth-v2=')) return { peer: apiPeer }
      if (cookie.startsWith('dsh-auth-')) return { peer: browserPeer }
      return { rejection: 401 }
    },
  }
  const dispatchCalls: Array<{ endpoint: string; payload: unknown }> = []
  const streamCalls: Array<{ endpoint: string; payload: unknown }> = []
  const gateway = {
    dispatchRpc: async (endpoint: string, payload: unknown) => {
      dispatchCalls.push({ endpoint, payload })
      return { ok: true, value: null }
    },
    openWireStream: async (endpoint: string, payload: unknown) => {
      streamCalls.push({ endpoint, payload })
      return async function* stream(): AsyncGenerator<unknown> {
        yield { type: 'baseline', value: { items: [], archivedSessionIds: [], pinnedSessionIds: [] } }
      }()
    },
  }
  const warns: string[] = []
  const deps = { store, ownership, sessionSource: sessionSource ?? (() => undefined) }
  const warn = (message: string): void => { warns.push(message) }
  const uninstalls = [
    installAdmitShadow(connection as never, deps, warn),
    installDispatchShadows(gateway as never, deps, warn),
  ]
  const h = {
    store,
    ownership,
    browserPeer,
    apiPeer,
    admit: (request: IncomingMessage) => connection.admit(request),
    gateway: {
      dispatchRpc: gateway.dispatchRpc.bind(gateway),
      openWireStream: gateway.openWireStream.bind(gateway),
    },
    uninstalls,
  } as Harness
  ;(h as Harness & { dispatchCalls: unknown[]; streamCalls: unknown[]; warns: string[] }).dispatchCalls = dispatchCalls
  ;(h as Harness & { dispatchCalls: unknown[]; streamCalls: unknown[]; warns: string[] }).streamCalls = streamCalls
  ;(h as Harness & { dispatchCalls: unknown[]; streamCalls: unknown[]; warns: string[] }).warns = warns
  return h
}

function calls(h: Harness): { dispatchCalls: Array<{ endpoint: string; payload: unknown }>; streamCalls: Array<{ endpoint: string; payload: unknown }>; warns: string[] } {
  return h as unknown as { dispatchCalls: Array<{ endpoint: string; payload: unknown }>; streamCalls: Array<{ endpoint: string; payload: unknown }>; warns: string[] }
}

describe('admit shadow (issue #11)', () => {
  const coreV1 = 'dsh-auth-v1=valid'

  it('tags the browser peer with the dsh-login user and reuses the wrapper per session', () => {
    const h = harness()
    const { token } = h.store.create('alice', false)
    const first = h.admit(fakeRequest(`${coreV1}; ${buildCookieHeader(token, 3600)}`))
    expect(first.rejection).toBeUndefined()
    expect(peerUser(first.peer)).toEqual({ username: 'alice', isAdmin: false })
    const second = h.admit(fakeRequest(`${coreV1}; ${buildCookieHeader(token, 3600)}`))
    expect(second.peer).toBe(first.peer)
    expect((first.peer as { id: string }).id).toBe(h.browserPeer.id)
  })

  it('rejects browser-path admissions without a live dsh-login session (upgrade-wall gap)', () => {
    const h = harness()
    for (const cookie of [undefined, 'other=1', 'dsh_session=deadbeef', `${coreV1}; dsh_session=deadbeef`]) {
      const admission = h.admit(fakeRequest(cookie))
      expect(admission.rejection).toBe(401)
      expect(admission.peer).toBeUndefined()
    }
  })

  it('wraps an api-credential peer only when a dsh-login session rides along', () => {
    const h = harness()
    const { token } = h.store.create('bob', false)
    const without = h.admit(fakeRequest('dsh-auth-v2=credential'))
    expect(without.peer).toBe(h.apiPeer)
    expect(peerUser(without.peer)).toBeUndefined()
    const withSession = h.admit(fakeRequest(`dsh-auth-v2=credential; ${buildCookieHeader(token, 3600)}`))
    expect(withSession.peer).not.toBe(h.apiPeer)
    expect(peerUser(withSession.peer)).toEqual({ username: 'bob', isAdmin: false })
  })

  it('treats an expired session as unauthenticated on the browser path', () => {
    const h = harness()
    const { token } = new SessionStore(-1).create('alice', false)
    const admission = h.admit(fakeRequest(`${coreV1}; ${buildCookieHeader(token, 3600)}`))
    expect(admission.rejection).toBe(401)
  })

  it('uninstall restores the original admit', () => {
    const h = harness()
    h.uninstalls[0]!()
    expect((h.admit(fakeRequest(`${coreV1}; ${buildCookieHeader(h.store.create('alice', false).token, 3600)}`))).peer).toBe(h.browserPeer)
  })
})

describe('dispatch shadows (issue #11)', () => {
  const coreV1 = 'dsh-auth-v1=valid'
  const tagAs = (h: Harness, user: string, isAdmin: boolean): unknown => {
    const { token } = h.store.create(user, isAdmin)
    return h.admit(fakeRequest(`${coreV1}; ${buildCookieHeader(token, 3600)}`)).peer
  }

  it('passes untagged peers through untouched (CLI/SDK, owner)', async () => {
    const h = harness()
    await h.gateway.dispatchRpc('credentials/list', { args: {} }, new AbortController().signal, h.apiPeer)
    await h.gateway.openWireStream('workspace/follow', { args: {} }, undefined as never, h.apiPeer, new AbortController().signal, {}, {})
    expect(calls(h).dispatchCalls).toHaveLength(1)
    expect(calls(h).streamCalls).toHaveLength(1)
  })

  it('passes admins unconditionally', async () => {
    const h = harness()
    const peer = tagAs(h, 'root', true)
    await h.gateway.dispatchRpc('credentials/list', { args: {} }, new AbortController().signal, peer)
    await h.gateway.openWireStream('credentials/list', { args: {} }, undefined as never, peer, new AbortController().signal, {}, {})
    expect(calls(h).dispatchCalls).toHaveLength(1)
    expect(calls(h).streamCalls).toHaveLength(1)
  })

  it('denies admin-only methods for tagged non-admins with the wall envelope', async () => {
    const h = harness()
    const peer = tagAs(h, 'alice', false)
    const result = await h.gateway.dispatchRpc('credentials/list', { args: {} }, new AbortController().signal, peer)
    expect(result).toEqual(deniedRpc())
    expect(calls(h).dispatchCalls).toHaveLength(0)
  })

  it('denies unknown wire methods for tagged non-admins (fail closed) and warns once', async () => {
    const h = harness()
    const peer = tagAs(h, 'alice', false)
    await h.gateway.dispatchRpc('session/futureMethod', { args: {} }, new AbortController().signal, peer)
    await h.gateway.dispatchRpc('session/futureMethod', { args: {} }, new AbortController().signal, peer)
    expect(calls(h).dispatchCalls).toHaveLength(0)
    expect(calls(h).warns).toHaveLength(1)
  })

  it('lets the $events endpoints through for tagged users (UI event stream)', async () => {
    const h = harness()
    const peer = tagAs(h, 'alice', false)
    await h.gateway.openWireStream('$events', { args: {} }, undefined as never, peer, new AbortController().signal, {}, {})
    await h.gateway.dispatchRpc('$events/result', { args: {} }, new AbortController().signal, peer)
    expect(calls(h).streamCalls).toHaveLength(1)
    expect(calls(h).dispatchCalls).toHaveLength(1)
  })

  it('denies id-carrying calls for sessions the user does not own', async () => {
    const h = harness()
    h.ownership.record('victim-session', 'root')
    const peer = tagAs(h, 'alice', false)
    const result = await h.gateway.dispatchRpc('session/state', { args: { sessionId: 'victim-session' } }, new AbortController().signal, peer)
    expect(result).toEqual(deniedRpc())
    expect(calls(h).dispatchCalls).toHaveLength(0)
  })

  it('allows id-carrying calls the user owns', async () => {
    const h = harness()
    h.ownership.record('alice-session', 'alice')
    const peer = tagAs(h, 'alice', false)
    const result = await h.gateway.dispatchRpc('session/state', { args: { sessionId: 'alice-session' } }, new AbortController().signal, peer)
    expect(result).toEqual({ ok: true, value: null })
    expect(calls(h).dispatchCalls).toHaveLength(1)
  })

  it('throws a forbidden stream error on denied stream opens', async () => {
    const h = harness()
    const peer = tagAs(h, 'alice', false)
    await expect(h.gateway.openWireStream('credentials/list', { args: {} }, undefined as never, peer, new AbortController().signal, {}, {}))
      .rejects.toMatchObject({ code: 'forbidden' })
    expect(calls(h).streamCalls).toHaveLength(0)
  })
})

describe('workspace.follow stream filtering (issue #11)', () => {
  type Frame = Record<string, unknown>

  async function collect(gen: AsyncIterable<unknown>): Promise<Frame[]> {
    const frames: Frame[] = []
    for await (const frame of gen) frames.push(frame as Frame)
    return frames
  }

  const environment = (environmentId: string): Frame => ({
    environmentId,
    resources: [{ kind: 'main', path: `E:/host/${environmentId}` }],
    createdAt: 0,
    updatedAt: 0,
  })

  const workspace = (
    workspaceId: string,
    sessionIds: string[],
    title = workspaceId,
    defaultEnvironmentId = `env-${workspaceId}`,
  ): Frame => ({
    workspaceId,
    defaultEnvironmentId,
    path: `E:/host/${workspaceId}`,
    title,
    sessionIds,
    createdAt: 0,
    updatedAt: 0,
  })

  const baseline = (items: Frame[], environments: Frame[] = items.map(item => environment(String(item.defaultEnvironmentId)))): Frame => ({
    type: 'baseline',
    value: { items, environments, archivedSessionIds: [], pinnedSessionIds: [] },
  })

  it('narrows the baseline to the user’s workspaces and owned sessions', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('ws-alice', 'alice')
    ownership.record('s-alice-1', 'alice')
    ownership.record('s-alice-2', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline([workspace('ws-alice', ['s-alice-1']), workspace('ws-root', ['s-root-1']), workspace('ws-shared', ['s-alice-2', 's-root-2'])])
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    expect(frames).toHaveLength(1)
    const value = frames[0]!.value as { items: Array<{ workspaceId: string; sessionIds: string[] }> }
    expect(value.items.map(item => item.workspaceId)).toEqual(['ws-alice', 'ws-shared'])
    expect(value.items[1]!.sessionIds).toEqual(['s-alice-2'])
  })

  it('drops foreign upserts and delivers a replace resync when a delivered workspace loses visibility', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('ws-alice', 'alice')
    ownership.record('s-alice', 'alice')
    ownership.record('s-alice-2', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline([workspace('ws-alice', ['s-alice']), workspace('ws-shared', ['s-alice', 's-root'])])
      // Foreign workspace upsert: silently dropped.
      yield { type: 'upsert', workspace: workspace('ws-root', ['s-root']) }
      // ws-shared loses the last owned session → visibility is gone → replace resync.
      yield { type: 'upsert', workspace: workspace('ws-shared', ['s-root']) }
      // Owned workspace upsert: forwarded narrowed.
      yield { type: 'upsert', workspace: workspace('ws-alice', ['s-alice', 's-alice-2']) }
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    expect(frames.map(frame => frame.type)).toEqual(['baseline', 'replace', 'upsert'])
    const resync = frames[1]!.value as { items: Array<{ workspaceId: string }> }
    expect(resync.items.map(item => item.workspaceId)).toEqual(['ws-alice'])
    const upsert = frames[2]!.workspace as { workspaceId: string; sessionIds: string[] }
    expect(upsert.sessionIds).toEqual(['s-alice', 's-alice-2'])
  })

  it('forwards removes only for delivered workspaces and resyncs order on revocation', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('ws-alice', 'alice')
    ownership.record('ws-shared', 'alice')
    ownership.record('s-alice', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline([workspace('ws-alice', ['s-alice']), workspace('ws-shared', ['s-alice'])])
      yield { type: 'order', workspaceIds: ['ws-shared', 'ws-alice'] }
      // Foreign remove: not delivered → dropped.
      yield { type: 'remove', workspaceId: 'ws-root' }
      // Delivered remove: forwarded.
      yield { type: 'remove', workspaceId: 'ws-alice' }
      // ws-shared visibility is revoked (workspace + its last owned session
      // both change hands) → no longer visible → replace resync.
      ownership.record('ws-shared', 'root')
      ownership.record('s-alice', 'root')
      yield { type: 'order', workspaceIds: ['ws-shared'] }
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    expect(frames.map(frame => frame.type)).toEqual(['baseline', 'order', 'remove', 'replace'])
    expect((frames[1] as { workspaceIds: string[] }).workspaceIds).toEqual(['ws-shared', 'ws-alice'])
    expect((frames[2] as { workspaceId: string }).workspaceId).toBe('ws-alice')
    const resync = frames[3]!.value as { items: Array<{ workspaceId: string }> }
    expect(resync.items.map(item => item.workspaceId)).toEqual([])
  })

  it('narrows archived/pinned frames and drops unknown frame types', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('s-alice', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline([])
      yield { type: 'archived', archivedSessionIds: ['s-alice', 's-root'] }
      yield { type: 'pinned', pinnedSessionIds: ['s-root'] }
      yield { type: 'mystery', value: { items: ['everything'] } }
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    expect(frames.map(frame => frame.type)).toEqual(['baseline', 'archived', 'pinned'])
    expect((frames[1] as { archivedSessionIds: string[] }).archivedSessionIds).toEqual(['s-alice'])
    expect((frames[2] as { pinnedSessionIds: string[] }).pinnedSessionIds).toEqual([])
  })

  it('picks up newly owned sessions mid-stream (ownership refresh per frame)', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('ws-alice', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline([workspace('ws-alice', [])])
      ownership.record('s-alice-new', 'alice')
      yield { type: 'upsert', workspace: workspace('ws-alice', ['s-alice-new']) }
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    const upsert = frames[1]!.workspace as { sessionIds: string[] }
    expect(upsert.sessionIds).toEqual(['s-alice-new'])
  })

  it('delivers only the environments of the user’s own workspaces in a baseline', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('ws-alice', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline(
        [workspace('ws-alice', []), workspace('ws-root', [])],
        [environment('env-ws-alice'), environment('env-ws-root')],
      )
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    const value = frames[0]!.value as { items: Array<{ workspaceId: string }>; environments: Array<{ environmentId: string }> }
    expect(value.items.map(item => item.workspaceId)).toEqual(['ws-alice'])
    expect(value.environments.map(item => item.environmentId)).toEqual(['env-ws-alice'])
  })

  it('replays the pre-upsert environment frame for a newly visible workspace, and drops foreign environments', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('ws-new', 'alice')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield baseline([])
      // Upstream order: the new Workspace's environment arrives before its upsert.
      yield { type: 'environment', environment: environment('env-ws-new') }
      yield { type: 'upsert', workspace: workspace('ws-new', []) }
      // A foreign workspace's environment never becomes visible.
      yield { type: 'environment', environment: environment('env-ws-root') }
      yield { type: 'upsert', workspace: workspace('ws-root', []) }
      // A live environment increment for an already-delivered workspace passes through.
      yield { type: 'environment', environment: environment('env-ws-new') }
      yield { type: 'environmentRemoved', environmentId: 'env-ws-new' }
    })()
    const frames = await collect(filterWorkspaceFollowFrames(source, deps, { username: 'alice', isAdmin: false }))
    expect(frames.map(frame => frame.type)).toEqual(['baseline', 'environment', 'upsert', 'environment', 'environmentRemoved'])
    expect((frames[1] as { environment: { environmentId: string } }).environment.environmentId).toBe('env-ws-new')
    expect((frames[3] as { environment: { environmentId: string } }).environment.environmentId).toBe('env-ws-new')
    expect(frames[4]).toEqual({ type: 'environmentRemoved', environmentId: 'env-ws-new' })
  })
})

describe('dispatch guard regression coverage (issue #11)', () => {
  it('checks every guarded id field in args, not just the first', async () => {
    const h = harness()
    h.ownership.record('alice-session', 'alice')
    h.ownership.record('root-ws', 'root')
    const { token } = h.store.create('alice', false)
    const peer = h.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer as unknown
    // The sessionId is owned but the workspaceId is not: the call is denied.
    const result = await h.gateway.dispatchRpc('session/state', { args: { sessionId: 'alice-session', workspaceId: 'root-ws' } }, new AbortController().signal, peer)
    expect(result).toEqual(deniedRpc())
    expect(calls(h).dispatchCalls).toHaveLength(0)
  })

  // Every other test here passes `args: { sessionId }`; real session calls nest the id,
  // which is how the ownership check went unnoticed as a no-op for them.
  it('checks ids nested in args.request, the shape DSH puts on the wire', async () => {
    const h = harness()
    h.ownership.record('s-alice', 'alice')
    h.ownership.record('s-bob', 'bob')
    const { token } = h.store.create('alice', false)
    const peer = h.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer
    const signal = new AbortController().signal
    const call = (endpoint: string, request: unknown): Promise<unknown> =>
      h.gateway.dispatchRpc(endpoint, { args: { request } }, signal, peer)
    for (const [endpoint, request] of [
      ['session/prompt', (id: string) => ({ sessionId: id, content: [] })],
      ['session/rename', (id: string) => ({ sessionId: id, title: 'x' })],
      ['session/events', (id: string) => ({ address: { kind: 'session', sessionId: id } })],
    ] as const) {
      expect(await call(endpoint, request('s-bob'))).toEqual(deniedRpc())
      expect(await call(endpoint, request('s-alice'))).toEqual({ ok: true, value: null })
    }
    const follow = (id: string): Promise<unknown> => h.gateway.openWireStream('session/follow',
      { args: { request: { address: { kind: 'session', sessionId: id } } } }, null as never, peer, signal, undefined, undefined)
    await expect(follow('s-bob')).rejects.toThrow(/forbidden stream/)
    await expect(follow('s-alice')).resolves.toBeDefined()
  })

  // Two users can open the same directory; the index then keeps only the last one as owner.
  it('lets a user create a session in a shared workspace, but not reuse or manage what others own', async () => {
    const h = harness()
    h.ownership.record('ws-shared', 'bob')
    h.ownership.record('s-bob', 'bob')
    const { token } = h.store.create('alice', false)
    const peer = h.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer
    const call = (endpoint: string, request: unknown): Promise<unknown> =>
      h.gateway.dispatchRpc(endpoint, { args: { request } }, new AbortController().signal, peer)
    expect(await call('session/create', { workspaceId: 'ws-shared' })).toEqual({ ok: true, value: null })
    expect(await call('session/create', { workspaceId: 'ws-shared', sessionId: 's-bob' })).toEqual(deniedRpc())
    expect(await call('session/create', { workspaceId: 's-bob', sessionId: 's-bob' })).toEqual(deniedRpc())
    for (const endpoint of ['workspace/rename', 'workspace/delete', 'workspace/archiveAllSessions']) {
      expect(await call(endpoint, { workspaceId: 'ws-shared' })).toEqual(deniedRpc())
    }
  })

  // The children are only known to the session list, not to the ownership index.
  it('admits a new subagent of an owned session, but not one of a foreign session', async () => {
    const h = harness(() => ({
      invoke: async () => ({ items: [
        { sessionId: 's-child-a', parentSessionId: 's-alice' },
        { sessionId: 's-child-b', parentSessionId: 's-bob' },
      ] }),
    }))
    h.ownership.record('s-alice', 'alice')
    h.ownership.record('s-bob', 'bob')
    const { token } = h.store.create('alice', false)
    const peer = h.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer
    const events = (parentSessionId: string, childSessionId: string): Promise<unknown> => h.gateway.dispatchRpc('session/events',
      { args: { request: { address: { kind: 'subagent', parentSessionId, childSessionId } } } }, new AbortController().signal, peer)
    expect(await events('s-alice', 's-child-a')).toEqual({ ok: true, value: null })
    // Naming an owned parent does not help to reach someone else's child.
    expect(await events('s-alice', 's-child-b')).toEqual(deniedRpc())
    expect(await events('s-bob', 's-child-b')).toEqual(deniedRpc())
  })

  it('ownership-checks the 0.4.1-alpha.2 save, session-delete and sidechat-cleanup methods before dispatch', async () => {
    const h = harness()
    const { token } = h.store.create('alice', false)
    const peer = h.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer
    h.ownership.record('s-alice', 'alice')
    h.ownership.record('s-bob', 'bob')
    const invocations: Array<{ endpoint: string; argsFor: (sessionId: string) => unknown }> = [
      { endpoint: 'workspaceFiles/writeBytes', argsFor: sessionId => ({ sessionId, location: { path: 'E:/notes/a.txt', hostId: 'h-1' }, data: 'aGVsbG8=' }) },
      { endpoint: 'workspace/deleteSession', argsFor: sessionId => ({ sessionId }) },
      { endpoint: 'sidechat/deleteUnused', argsFor: sessionId => ({ sessionId }) },
      // alpha.1 remains inside engines.dsh; its former name stays classified.
      { endpoint: 'sidechat/archiveUnused', argsFor: sessionId => ({ sessionId }) },
    ]
    for (const { endpoint, argsFor } of invocations) {
      const own = await h.gateway.dispatchRpc(endpoint, { args: argsFor('s-alice') }, new AbortController().signal, peer)
      expect(own, `${endpoint} admits its owner`).toEqual({ ok: true, value: null })
      const foreign = await h.gateway.dispatchRpc(endpoint, { args: argsFor('s-bob') }, new AbortController().signal, peer)
      expect(foreign, `${endpoint} denies another user's Session`).toEqual(deniedRpc())
    }
    expect(calls(h).dispatchCalls).toHaveLength(4)
  })

  it('collectIds reads scalar and nested id values', () => {
    expect(collectIds('s1')).toEqual(['s1'])
    expect(collectIds({ sessionId: 's1' })).toEqual(['s1'])
    expect(collectIds([{ id: 's1' }, { id: 's2' }])).toEqual(['s1', 's2'])
  })
})

describe('session.searchStream filtering (DSH 0.4.0-rc.1)', () => {
  type Frame = Record<string, unknown>

  async function collect(gen: AsyncIterable<unknown>): Promise<Frame[]> {
    const frames: Frame[] = []
    for await (const frame of gen) frames.push(frame as Frame)
    return frames
  }

  it('narrows matches items to caller-owned sessions and passes done frames through', async () => {
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('s-alice-1', 'alice')
    ownership.record('s-bob-1', 'bob')
    const deps = { store: new SessionStore(3600), ownership, sessionSource: () => undefined }
    const source = (async function* (): AsyncGenerator<Frame> {
      yield {
        type: 'matches',
        items: [
          { sessionId: 's-alice-1', snippet: 'mine' },
          { sessionId: 's-bob-1', snippet: 'theirs' },
          { sessionId: 's-unknown', snippet: 'unknown' },
          { snippet: 'no-session-id' },
          null,
        ],
      }
      yield { type: 'unexpected-frame', items: [{ sessionId: 's-alice-1' }] }
      yield { type: 'matches', items: [{ sessionId: 's-alice-1', snippet: 'mine again' }] }
      yield { type: 'done', hasMore: false, available: true, complete: true }
    })()
    const frames = await collect(filterSessionSearchFrames(source, deps, { username: 'alice', isAdmin: false }))
    expect(frames).toHaveLength(3)
    expect((frames[0]!.items as Array<{ sessionId: string }>).map(item => item.sessionId)).toEqual(['s-alice-1'])
    expect((frames[1]!.items as Array<{ sessionId: string }>).map(item => item.sessionId)).toEqual(['s-alice-1'])
    expect(frames[2]).toEqual({ type: 'done', hasMore: false, available: true, complete: true })
  })

  it('wraps openWireStream(session/searchStream) for tagged non-admins, not admins or untagged peers', async () => {
    const store = new SessionStore(3600)
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('s-alice', 'alice')
    ownership.record('s-bob', 'bob')
    const bp = { id: 'bp', principal: { kind: 'owner' }, interactions: 'answer', signal: new AbortController().signal }
    const connection = {
      browserPeer: bp,
      admit(request: IncomingMessage): { peer?: unknown; rejection?: number } {
        return (request.headers.cookie ?? '').startsWith('dsh-auth-') ? { peer: bp } : { rejection: 401 }
      },
    }
    const gateway = {
      dispatchRpc: async () => ({ ok: true }),
      openWireStream: async () => (async function* (): AsyncGenerator<Frame> {
        yield { type: 'matches', items: [{ sessionId: 's-alice' }, { sessionId: 's-bob' }] }
        yield { type: 'done', hasMore: false, available: true, complete: true }
      })(),
    }
    const deps = { store, ownership, sessionSource: () => undefined }
    const uninstallAdmit = installAdmitShadow(connection as never, deps, () => {})
    const uninstallDispatch = installDispatchShadows(gateway as never, deps, () => {})
    try {
      const admitAs = (username: string, isAdmin: boolean): unknown => {
        const { token } = store.create(username, isAdmin)
        return connection.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer
      }
      const alicePeer = admitAs('alice', false)
      const adminPeer = admitAs('root', true)
      const liveOpen = (peer: unknown): Promise<unknown> =>
        (gateway.openWireStream as unknown as (...args: unknown[]) => Promise<unknown>)(
          'session/searchStream', { args: { query: 'q' } }, undefined, peer, new AbortController().signal, {}, {},
        )

      const aliceFrames = await collect(await liveOpen(alicePeer) as AsyncIterable<unknown>)
      expect(aliceFrames).toHaveLength(2)
      expect((aliceFrames[0]!.items as Array<{ sessionId: string }>).map(i => i.sessionId)).toEqual(['s-alice'])

      const adminFrames = await collect(await liveOpen(adminPeer) as AsyncIterable<unknown>)
      expect((adminFrames[0]!.items as Array<{ sessionId: string }>).map(i => i.sessionId)).toEqual(['s-alice', 's-bob'])

      const untaggedFrames = await collect(await liveOpen({ principal: { kind: 'owner' } }) as AsyncIterable<unknown>)
      expect((untaggedFrames[0]!.items as Array<{ sessionId: string }>).map(i => i.sessionId)).toEqual(['s-alice', 's-bob'])
    } finally {
      uninstallDispatch()
      uninstallAdmit()
    }
  })

  it('ownership-checks explicit-hostid workspaceFiles args through top-level sessionId', async () => {
    const store = new SessionStore(3600)
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('s-alice', 'alice')
    const gateway = {
      dispatchRpc: async () => ({ ok: true, value: 'contents' }),
      openWireStream: async () => (async function* (): AsyncGenerator<never> {})(),
    }
    const peer = { principal: { kind: 'owner' } }
    const connection = { browserPeer: peer, admit: () => ({ peer }) }
    const deps = { store, ownership, sessionSource: () => undefined }
    const u1 = installAdmitShadow(connection as never, deps, () => {})
    const u2 = installDispatchShadows(gateway as never, deps, () => {})
    try {
      const { token } = store.create('alice', false)
      const admitted = connection.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)) as { peer: unknown }
      const callRpc = (sessionId: string): Promise<unknown> =>
        Promise.resolve((gateway.dispatchRpc as unknown as (...args: unknown[]) => unknown)(
          'workspaceFiles/read',
          { args: { sessionId, location: { path: 'E:/notes/a.txt', hostId: 'h-1' } } },
          new AbortController().signal,
          admitted.peer,
        ))
      await expect(callRpc('s-alice')).resolves.toEqual({ ok: true, value: 'contents' })
      await expect(callRpc('s-bob')).resolves.toEqual(deniedRpc())
    } finally {
      u2()
      u1()
    }
  })

})

describe('broadcast stream & $events isolation (session.control, sessionStatus.follow, $events)', () => {
  type Frame = Record<string, unknown>

  async function collect(gen: AsyncIterable<unknown>): Promise<Frame[]> {
    const frames: Frame[] = []
    for await (const frame of gen) frames.push(frame as Frame)
    return frames
  }

  function depsWith(owned: Record<string, string>, items: Array<{ sessionId: string; parentSessionId?: string }> = []) {
    const ownership = new OwnershipIndex(tmpFile())
    for (const [sid, owner] of Object.entries(owned)) ownership.record(sid, owner)
    const sessionSource = () => ({ invoke: async () => ({ items }) })
    return { store: new SessionStore(3600), ownership, sessionSource }
  }

  it('session.control narrows baseline projections and projection frames to owned sessions', async () => {
    const deps = depsWith({ 's-alice': 'alice', 's-bob': 'bob' })
    const source = (async function* (): AsyncGenerator<unknown> {
      yield { type: 'baseline', value: { projections: { 's-alice': { title: 'a' }, 's-bob': { title: 'b' } } } }
      yield { type: 'projection', sessionId: 's-alice', seq: 1, changes: [] }
      yield { type: 'projection', sessionId: 's-bob', seq: 2, changes: [] }
      yield { type: 'bogus', sessionId: 's-alice' }
      yield null
    })()
    const frames = await collect(filterSessionControlFrames(source, deps, { username: 'alice' }, 0))
    expect(frames).toHaveLength(2)
    expect(frames[0]).toEqual({ type: 'baseline', value: { projections: { 's-alice': { title: 'a' } } } })
    expect(frames[1]).toMatchObject({ type: 'projection', sessionId: 's-alice' })
  })

  it('sessionStatus.follow narrows baseline items and changed state to owned sessions', async () => {
    const deps = depsWith({ 's-alice': 'alice', 's-bob': 'bob' })
    const source = (async function* (): AsyncGenerator<unknown> {
      yield { type: 'baseline', items: [{ sessionId: 's-alice', readTurn: 1 }, { sessionId: 's-bob', readTurn: 2 }] }
      yield { type: 'changed', state: { sessionId: 's-bob', readTurn: 3 } }
      yield { type: 'changed', state: { sessionId: 's-alice', readTurn: 4 } }
      yield { type: 'weird' }
    })()
    const frames = await collect(filterSessionStatusFrames(source, deps, { username: 'alice' }, 0))
    expect(frames).toEqual([
      { type: 'baseline', items: [{ sessionId: 's-alice', readTurn: 1 }] },
      { type: 'changed', state: { sessionId: 's-alice', readTurn: 4 } },
    ])
  })

  it('$events filters session emits, drops operator emits, scopes waterfalls by agentId, and pairs cancel frames', async () => {
    const deps = depsWith({ 's-alice': 'alice', 's-bob': 'bob' }, [
      { sessionId: 's-alice' },
      { sessionId: 's-alice-sub', parentSessionId: 's-alice' },
      { sessionId: 's-bob-sub', parentSessionId: 's-bob' },
    ])
    const warnings: string[] = []
    const source = (async function* (): AsyncGenerator<unknown> {
      // Before ready: must be dropped fail-closed.
      yield { type: 'emit', event: 'api-session/status', args: ['s-alice', true] }
      yield { type: 'ready', clientId: 'client-1', host: { home: '/home/op' } }
      yield { type: 'ready', clientId: 'client-dup', host: { home: '/home/op' } }
      yield { type: 'emit', event: 'api-session/activity', args: ['s-alice', 123] }
      yield { type: 'emit', event: 'api-session/activity', args: ['s-bob', 456] }
      yield { type: 'emit', event: 'api-session/added', args: [{ sessionId: 's-bob', title: 'secret bob title' }] }
      yield { type: 'emit', event: 'goal/activation-changed', args: [{ sessionId: 's-alice-sub', goal: { id: 'g1' } }] }
      yield { type: 'emit', event: 'agent-preset/selected', args: ['s-bob', 'standard'] }
      yield { type: 'emit', event: 'commands/change', args: [] }
      yield { type: 'emit', event: 'credentials/reference-updated', args: ['API_KEY'] }
      yield { type: 'emit', event: 'credentials/reference-updated', args: ['OTHER_KEY'] }
      yield { type: 'emit', event: 'plugin-manager/changed', args: [{ id: 'x' }] }
      yield { type: 'emit', event: 'cordis/request-run', args: [{ id: 'run' }] }
      yield { type: 'emit', event: 'future-unknown-event', args: ['secret'] }
      yield { type: 'waterfall', event: 'approval/request', eventId: 'w-alice', agentId: 's-alice', request: { toolName: 'bash' } }
      yield { type: 'waterfall', event: 'approval/request', eventId: 'w-bob', agentId: 's-bob', request: { toolName: 'bash' } }
      yield { type: 'waterfall', event: 'user-questions/request', eventId: 'w-sub', agentId: 's-alice-sub', request: { questions: [] } }
      yield { type: 'waterfall', event: 'user-questions/request', eventId: 'w-bob-sub', agentId: 's-bob-sub', request: { questions: [] } }
      yield { type: 'cancel', eventId: 'w-bob' } // never delivered -> drop
      yield { type: 'cancel', eventId: 'w-alice' } // delivered -> forward once
      yield { type: 'cancel', eventId: 'w-alice' } // already cancelled -> drop
      yield { type: 'cancel', eventId: 'w-sub' } // delivered subagent waterfall -> forward
    })()
    const frames = await collect(filterRemoteEventFrames(source, deps, { username: 'alice' }, m => warnings.push(m), new Set(), 0))
    expect(frames).toEqual([
      { type: 'ready', clientId: 'client-1', host: { home: '/home/op' } },
      { type: 'emit', event: 'api-session/activity', args: ['s-alice', 123] },
      { type: 'emit', event: 'goal/activation-changed', args: [{ sessionId: 's-alice-sub', goal: { id: 'g1' } }] },
      { type: 'emit', event: 'commands/change', args: [] },
      { type: 'waterfall', event: 'approval/request', eventId: 'w-alice', agentId: 's-alice', request: { toolName: 'bash' } },
      { type: 'waterfall', event: 'user-questions/request', eventId: 'w-sub', agentId: 's-alice-sub', request: { questions: [] } },
      { type: 'cancel', eventId: 'w-alice' },
      { type: 'cancel', eventId: 'w-sub' },
    ])
    // Each dropped event name warned at most once.
    expect(warnings.filter(w => w.includes('credentials/reference-updated'))).toHaveLength(1)
    expect(warnings.some(w => w.includes('future-unknown-event'))).toBe(true)
  })

  it('openWireStream shadows filter control/status/$events for non-admins only, not admins or untagged peers', async () => {
    const store = new SessionStore(3600)
    const ownership = new OwnershipIndex(tmpFile())
    ownership.record('s-alice', 'alice')
    ownership.record('s-bob', 'bob')
    const bp = { id: 'bp', principal: { kind: 'owner' }, interactions: 'answer', signal: new AbortController().signal }
    const connection = {
      browserPeer: bp,
      admit(request: IncomingMessage): { peer?: unknown; rejection?: number } {
        return (request.headers.cookie ?? '').startsWith('dsh-auth-') ? { peer: bp } : { rejection: 401 }
      },
    }
    const gateway = {
      dispatchRpc: async () => ({ ok: true }),
      openWireStream: async (endpoint: string) => (async function* (): AsyncGenerator<Frame> {
        if (endpoint === 'session/control') {
          yield { type: 'baseline', value: { projections: { 's-alice': { t: 1 }, 's-bob': { t: 2 } } } }
          yield { type: 'projection', sessionId: 's-bob', seq: 1, changes: [] }
        } else if (endpoint === 'sessionStatus/follow') {
          yield { type: 'baseline', items: [{ sessionId: 's-alice' }, { sessionId: 's-bob' }] }
        } else {
          yield { type: 'ready', clientId: 'c', host: { home: '/h' } }
          yield { type: 'emit', event: 'api-session/status', args: ['s-bob', true] }
          yield { type: 'emit', event: 'api-session/status', args: ['s-alice', true] }
        }
      })(),
    }
    const deps = { store, ownership, sessionSource: () => undefined }
    const u1 = installAdmitShadow(connection as never, deps, () => {})
    const u2 = installDispatchShadows(gateway as never, deps, () => {})
    try {
      const admitAs = (username: string, isAdmin: boolean): unknown => {
        const { token } = store.create(username, isAdmin)
        return connection.admit(fakeRequest(`dsh-auth-v1=valid; ${buildCookieHeader(token, 3600)}`)).peer
      }
      const alicePeer = admitAs('alice', false)
      const adminPeer = admitAs('root', true)
      const open = (endpoint: string, peer: unknown): Promise<AsyncIterable<unknown>> =>
        (gateway.openWireStream as unknown as (...args: unknown[]) => Promise<AsyncIterable<unknown>>)(
          endpoint, { args: {} }, undefined, peer, new AbortController().signal, {}, {},
        )

      const aliceControl = await collect(await open('session/control', alicePeer))
      expect(aliceControl).toHaveLength(1)
      expect(Object.keys((aliceControl[0]!.value as { projections: Record<string, unknown> }).projections)).toEqual(['s-alice'])
      for (const peer of [adminPeer, { principal: { kind: 'owner' } }]) {
        const adminControl = await collect(await open('session/control', peer))
        expect(adminControl).toHaveLength(2)
        expect(Object.keys((adminControl[0]!.value as { projections: Record<string, unknown> }).projections)).toEqual(['s-alice', 's-bob'])
      }

      const aliceStatus = await collect(await open('sessionStatus/follow', alicePeer))
      expect(aliceStatus).toHaveLength(1)
      expect(aliceStatus[0]!.items).toHaveLength(1)
      for (const peer of [adminPeer, { principal: { kind: 'owner' } }]) {
        const adminStatus = await collect(await open('sessionStatus/follow', peer))
        expect(adminStatus).toHaveLength(1)
        expect(adminStatus[0]!.items).toHaveLength(2)
      }

      const aliceEvents = await collect(await open('$events', alicePeer))
      expect(aliceEvents).toHaveLength(2)
      expect(aliceEvents[0]!.type).toBe('ready')
      expect(aliceEvents[1]!.args).toEqual(['s-alice', true])
      for (const peer of [adminPeer, { principal: { kind: 'owner' } }]) {
        expect(await collect(await open('$events', peer))).toHaveLength(3)
      }
    } finally {
      u2()
      u1()
    }
  })
})
