import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const semver = require('semver') as typeof import('semver')
const YAML = require('yaml') as { parse(text: string): unknown }

interface ReleasePackageJson {
  version: string
  engines?: { node?: string; dsh?: string }
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  scripts?: Record<string, string>
}

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)))
const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8')) as ReleasePackageJson

/**
 * Release surface contract: installing or upgrading this plugin inside a DSH
 * profile must never pull a second core tree, never shadow host packages, and
 * never be admitted by DSH's host gate on an unverified DSH major line.
 */
describe('release surface (package manifest, patch, release gate)', () => {
  it('declares no runtime dependencies and no peerDependencies', () => {
    expect(pkg.dependencies ?? {}).toEqual({})
    expect(pkg.peerDependencies ?? {}).toEqual({})
  })

  it('keeps DSH dev tooling pinned in devDependencies only', () => {
    expect(pkg.devDependencies?.['@deepseek-ai/dsh']).toBeDefined()
    expect(pkg.devDependencies?.['@deepseek-ai/schemastery']).toBeDefined()
  })

  it('declares engines.dsh scoped to the tested 0.4 line (0.4.0-rc.1 through 0.4.1-alpha.1; older alpha and next major excluded)', () => {
    const range = pkg.engines?.dsh
    expect(typeof range).toBe('string')
    for (const ok of ['0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.1-alpha.1']) {
      expect(semver.satisfies(ok, range!, { includePrerelease: true }), `${ok} should satisfy ${range}`).toBe(true)
    }
    for (const bad of ['0.3.0-rc.4', '0.3.0-rc.5', '0.3.1', '0.4.0-alpha.1', '0.4.0-alpha.2', '0.4.0-alpha.3', '0.5.0-0', '0.5.0-alpha.1', '1.0.0']) {
      expect(semver.satisfies(bad, range!, { includePrerelease: true }), `${bad} must not satisfy ${range}`).toBe(false)
    }
  })

  it('declares engines.node matching the DSH 0.4 runtime floor (^24.22.3 || >=26.13.1)', () => {
    const range = pkg.engines?.node
    expect(typeof range).toBe('string')
    expect(semver.satisfies('24.22.3', range!)).toBe(true)
    expect(semver.satisfies('24.20.0', range!)).toBe(false)
    expect(semver.satisfies('24.9.0', range!)).toBe(false)
    expect(semver.satisfies('22.19.0', range!)).toBe(false)
  })

  it('cordis.patch.yml leaves native web-runtime enabled and does not force webApp takeover', () => {
    const patches = YAML.parse(readFileSync(resolve(rootDir, 'cordis.patch.yml'), 'utf8')) as Array<Record<string, unknown>>
    expect(Array.isArray(patches)).toBe(true)
    for (const patch of patches) {
      if (patch.id === 'web-runtime') {
        expect(patch.disabled).not.toBe(true)
      }
    }
    const insert = patches.find(p => Array.isArray(p.insert))?.insert as Array<{ name?: string; config?: Record<string, unknown> }> | undefined
    const row = insert?.find(r => r.name === '@islibaodong/dsh-login')
    expect(row).toBeDefined()
    expect(row?.config?.takeOverWebRuntime ?? false).toBe(false)
  })

  it('wires assert:release into scripts, prepack, and CI with a supported Node matrix', () => {
    expect(pkg.scripts?.['assert:release']).toBeTruthy()
    expect(pkg.scripts?.prepack ?? '').toContain('assert:release')
    const ci = readFileSync(resolve(rootDir, '.github/workflows/ci.yml'), 'utf8')
    expect(ci).toContain('assert:release')
    expect(ci).not.toContain("'24.9.0'")
    expect(ci).not.toContain('"24.9.0"')
  })

  it('assertReleaseSurface rejects bad manifests and external host imports in dist/index.js', () => {
    const { assertReleaseSurface } = require('../scripts/assert-release-lib.mjs') as {
      assertReleaseSurface: (input: { pkg: ReleasePackageJson; hostBundle: string }) => void
    }
    const goodPkg: ReleasePackageJson = {
      version: '0.3.33',
      engines: { node: '^24.22.3 || >=26.13.1', dsh: '>=0.4.0-rc.1 <0.5.0-0' },
      dependencies: {},
      peerDependencies: {},
    }
    expect(() => assertReleaseSurface({ pkg: goodPkg, hostBundle: 'export const x = 1\n' })).not.toThrow()

    expect(() => assertReleaseSurface({ pkg: { ...goodPkg, dependencies: { '@deepseek-ai/dsh': '^0.4.0-alpha.1' } }, hostBundle: '' })).toThrow(/dependencies/)
    expect(() => assertReleaseSurface({ pkg: { ...goodPkg, dependencies: { leftpad: '1.0.0' } }, hostBundle: '' })).toThrow(/dependencies/)
    expect(() => assertReleaseSurface({ pkg: { ...goodPkg, peerDependencies: { '@deepseek-ai/dsh-host-webserver': '>=0.4.0-alpha.1' } }, hostBundle: '' })).toThrow(/peerDependencies/)
    expect(() => assertReleaseSurface({ pkg: { ...goodPkg, peerDependencies: { schemastery: '^3.0.0' } }, hostBundle: '' })).toThrow(/peerDependencies/)

    for (const badRange of [undefined, '*', '>=0.3.0-alpha.1', '>=0.4.0-alpha.1', '>=0.4.0-alpha.1 <0.5.0-0', '>=0.4.0-alpha.1 <1.0.0']) {
      const badPkg: ReleasePackageJson = { ...goodPkg, engines: { ...goodPkg.engines, dsh: badRange } }
      expect(() => assertReleaseSurface({ pkg: badPkg, hostBundle: '' }), `range ${String(badRange)}`).toThrow(/engines\.dsh/)
    }

    expect(() => assertReleaseSurface({ pkg: goodPkg, hostBundle: 'import z from "@deepseek-ai/schemastery"\n' })).toThrow(/dist\/index\.js/)
    expect(() => assertReleaseSurface({ pkg: goodPkg, hostBundle: 'const c = require("@deepseek-ai/dsh-credentials")\n' })).toThrow(/dist\/index\.js/)
    expect(() => assertReleaseSurface({ pkg: goodPkg, hostBundle: 'await import("@deepseek-ai/cordis")\n' })).toThrow(/dist\/index\.js/)
  })

  it('the built dist/index.js and package.json pass assertReleaseSurface', () => {
    const { assertReleaseSurface } = require('../scripts/assert-release-lib.mjs') as {
      assertReleaseSurface: (input: { pkg: ReleasePackageJson; hostBundle: string; hostMapSources?: string[] }) => void
    }
    const hostBundle = readFileSync(resolve(rootDir, 'dist/index.js'), 'utf8')
    expect(() => assertReleaseSurface({ pkg, hostBundle })).not.toThrow()
  })

  it('build-host.mjs isolates esbuild from tsconfig paths so local and CI builds resolve node_modules', () => {
    const script = readFileSync(resolve(rootDir, 'scripts/build-host.mjs'), 'utf8')
    expect(script).toContain('tsconfigRaw')
  })

  it('assertReleaseSurface rejects sourcemaps that escape into sibling checkouts via tsconfig paths', () => {
    const { assertReleaseSurface } = require('../scripts/assert-release-lib.mjs') as {
      assertReleaseSurface: (input: { pkg: ReleasePackageJson; hostBundle: string; hostMapSources?: string[] }) => void
    }
    const goodPkg: ReleasePackageJson = {
      version: '0.3.34',
      engines: { node: '^24.22.3 || >=26.13.1', dsh: '>=0.4.0-rc.1 <0.5.0-0' },
      dependencies: {},
      peerDependencies: {},
    }
    const cleanSources = [
      '../src/index.ts',
      '../src/config.ts',
      '../node_modules/@deepseek-ai/schemastery/lib/index.mjs',
      '../node_modules/@deepseek-ai/cosmokit/lib/index.mjs',
    ]
    expect(() => assertReleaseSurface({ pkg: goodPkg, hostBundle: 'export const x = 1\n', hostMapSources: cleanSources })).not.toThrow()
    expect(() =>
      assertReleaseSurface({
        pkg: goodPkg,
        hostBundle: 'export const x = 1\n',
        hostMapSources: ['../src/index.ts', '../../deepseek-harness/vendor/schemastery/src/index.ts'],
      }),
    ).toThrow(/sourcemap/i)
    expect(() => assertReleaseSurface({ pkg: goodPkg, hostBundle: 'export const x = 1\n', hostMapSources: [] })).toThrow(/sourcemap/i)
  })

  it('the committed host sourcemap sources stay inside repo src/ and node_modules/ (no tsconfig paths leakage)', () => {
    const map = JSON.parse(readFileSync(resolve(rootDir, 'dist/index.js.map'), 'utf8')) as { sources: string[] }
    expect(Array.isArray(map.sources)).toBe(true)
    for (const source of map.sources) {
      expect(source.startsWith('../src/') || source.startsWith('../node_modules/'), `unexpected map source ${source}`).toBe(true)
    }
  })
})
