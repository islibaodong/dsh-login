import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { endpointFromUrl } from '../src/seam/api-bridge-auth.ts'
import { WIRE_SURFACE, isKnownWireMethod, isUserAllowed } from '../src/lib/api-filter.ts'
import { ADMIN_ONLY_RAW_PATHS, RAW_ROUTES, matchRawRoute } from '../src/lib/raw-routes.ts'

describe('raw route table (issue #13)', () => {
  it('recognizes the browser upload path as a raw POST route', () => {
    const match = matchRawRoute('/api/session/uploadFileBinary?sessionId=sess-1&name=report.pdf', 'POST')
    expect(match?.rule.path).toBe('/api/session/uploadFileBinary')
    expect(match?.sessionId).toBe('sess-1')
  })

  it('does not match another method, another path spelling, or a non-/api URL', () => {
    expect(matchRawRoute('/api/session/uploadFileBinary?sessionId=sess-1', 'GET')).toBeUndefined()
    expect(matchRawRoute('/api/session/uploadFileBinary/?sessionId=sess-1', 'POST')).toBeUndefined()
    expect(matchRawRoute('/api/session/uploadFileBinaryExtra?sessionId=sess-1', 'POST')).toBeUndefined()
    expect(matchRawRoute('/api/session.uploadFileBinary?sessionId=sess-1', 'POST')).toBeUndefined()
    expect(matchRawRoute('/login', 'POST')).toBeUndefined()
    expect(matchRawRoute(undefined, 'POST')).toBeUndefined()
    // The method is compared case-insensitively so Node's normalized spelling
    // cannot slip past the table.
    expect(matchRawRoute('/api/session/uploadFileBinary?sessionId=sess-1', 'post')?.sessionId).toBe('sess-1')
  })

  it('matches session export GET/HEAD routes with sessionId ownership and no other methods', () => {
    for (const path of ['/api/session.export', '/api/session.markdown']) {
      for (const method of ['GET', 'HEAD', 'get', 'head']) {
        expect(matchRawRoute(`${path}?sessionId=sess-9&includeDescendants=true`, method)?.sessionId).toBe('sess-9')
      }
      expect(matchRawRoute(`${path}?sessionId=sess-9`, 'POST')).toBeUndefined()
      expect(matchRawRoute(path, 'GET')?.sessionId).toBeUndefined()
    }
  })

  it('keeps ADMIN_ONLY_RAW_PATHS unique, under /api, and disjoint from RAW_ROUTES', () => {
    expect(ADMIN_ONLY_RAW_PATHS.size).toBe(14)
    const rawPaths = new Set(RAW_ROUTES.map(r => r.path))
    for (const path of ADMIN_ONLY_RAW_PATHS) {
      expect(path.startsWith('/api/')).toBe(true)
      expect(rawPaths.has(path)).toBe(false)
    }
  })

  it('reports a missing or empty sessionId as undefined (never as "no check needed")', () => {
    expect(matchRawRoute('/api/session/uploadFileBinary', 'POST')?.sessionId).toBeUndefined()
    expect(matchRawRoute('/api/session/uploadFileBinary?sessionId=', 'POST')?.sessionId).toBeUndefined()
    expect(matchRawRoute('/api/session/uploadFileBinary?sessionId', 'POST')?.sessionId).toBeUndefined()
  })

  it('keeps every raw route disjoint from the wire surface and the allow-list', () => {
    const names = RAW_ROUTES.map(rule => endpointFromUrl(rule.path))
    expect(new Set(RAW_ROUTES.map(rule => rule.path)).size).toBe(RAW_ROUTES.length)
    for (const [index, rule] of RAW_ROUTES.entries()) {
      // The pathname must still be an /api path the bridge sees...
      const name = names[index]
      expect(name, `${rule.path} must be an /api path`).toBeTypeOf('string')
      // ...but never a wire method: a raw name in the wire buckets would break
      // the snapshot invariant and mis-trigger the stale-allow-list warning.
      expect(WIRE_SURFACE).not.toContain(name)
      expect(isKnownWireMethod(name!)).toBe(false)
      expect(isUserAllowed(name!)).toBe(false)
      // The browser spelling the wall matches is the dotted form the
      // endpointFromUrl helper derives, not the raw pathname.
      expect(['session.uploadFileBinary', 'session.export', 'session.markdown']).toContain(name)
    }
  })
})

describe('upstream upload client (drift radar)', () => {
  it('still posts the binary route the wall admits', () => {
    // Resolve the installed package (a transitive dependency of
    // @deepseek-ai/dsh) so a hoisted or nested install both work.
    const require = createRequire(import.meta.url)
    const packageRoot = dirname(require.resolve('@deepseek-ai/dsh-client-file-upload/package.json'))
    const client = readFileSync(join(packageRoot, 'lib', 'client.js'), 'utf8')

    // If any of these disappear, the browser stopped using this raw route (or
    // upstream renamed it): the wall rule is then either dead or stale, and
    // ordinary users would silently fall back to the 403 from issue #13.
    expect(client).toContain('/api/session/uploadFileBinary')
    expect(client).toContain('application/octet-stream')
    expect(client).toContain('sessionId')
  })
})
