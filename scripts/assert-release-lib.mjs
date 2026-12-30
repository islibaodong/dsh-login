import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const semver = require('semver')

const KNOWN_SUPPORTED_BASELINE = '0.4.1-alpha.1'
const FORBIDDEN_RELEASE_SAMPLES = ['0.3.0-rc.4', '0.3.0-rc.5', '0.4.0-alpha.1', '0.4.0-alpha.3', '0.5.0-0', '0.5.0-alpha.1', '1.0.0']

function isNonEmptyPlainObject(value) {
  return value !== undefined && value !== null && typeof value === 'object' && Object.keys(value).length > 0
}

function hasExternalDshImport(bundleText) {
  if (typeof bundleText !== 'string' || bundleText.length === 0) return true
  const patterns = [
    /\bfrom\s*["']@deepseek-ai\//,
    /\bimport\s*\(\s*["']@deepseek-ai\//,
    /\brequire\s*\(\s*["']@deepseek-ai\//,
    /^\s*import\s*["']@deepseek-ai\//m,
  ]
  return patterns.some(pattern => pattern.test(bundleText))
}

function isRepoLocalMapSource(source) {
  return typeof source === 'string' && (source.startsWith('../src/') || source.startsWith('../node_modules/'))
}

/**
 * Assert that a built dsh-login release cannot pull a private copy of DSH core
 * into a profile, cannot be rejected/misjudged by DSH's host compatibility
 * gate, and carries zero external `@deepseek-ai/*` imports in `dist/index.js`.
 * When `hostMapSources` (from `dist/index.js.map` `sources`) is provided, also
 * asserts every mapped source lives under repo `src/` or `node_modules/` — i.e.
 * esbuild did not follow tsconfig `paths` into a local sibling checkout.
 * Throws `Error` with a descriptive field name on violation.
 */
export function assertReleaseSurface({ pkg, hostBundle, hostMapSources }) {
  if (pkg === null || typeof pkg !== 'object') throw new Error('package.json must be an object')
  if (isNonEmptyPlainObject(pkg.dependencies)) {
    throw new Error(`package.json dependencies must be empty (host resolves runtime packages): found ${Object.keys(pkg.dependencies).join(', ')}`)
  }
  if (isNonEmptyPlainObject(pkg.peerDependencies)) {
    throw new Error(`package.json peerDependencies must be empty (use engines.dsh instead): found ${Object.keys(pkg.peerDependencies).join(', ')}`)
  }
  const dshRange = pkg.engines?.dsh
  if (typeof dshRange !== 'string' || dshRange.trim() === '' || dshRange.trim() === '*' || !semver.validRange(dshRange)) {
    throw new Error(`package.json engines.dsh must be a bounded semver range, got ${String(dshRange)}`)
  }
  if (!semver.satisfies(KNOWN_SUPPORTED_BASELINE, dshRange, { includePrerelease: true })) {
    throw new Error(`package.json engines.dsh "${dshRange}" does not satisfy ${KNOWN_SUPPORTED_BASELINE}`)
  }
  for (const sample of FORBIDDEN_RELEASE_SAMPLES) {
    if (semver.satisfies(sample, dshRange, { includePrerelease: true })) {
      throw new Error(`package.json engines.dsh "${dshRange}" too broad: admits incompatible host version ${sample}`)
    }
  }
  if (hasExternalDshImport(hostBundle)) {
    throw new Error('dist/index.js must not contain external @deepseek-ai/* imports or requires (bundle them or erase to type-only)')
  }
  if (hostMapSources !== undefined) {
    if (!Array.isArray(hostMapSources) || hostMapSources.length === 0) {
      throw new Error('sourcemap (dist/index.js.map) sources must be a non-empty array')
    }
    const outside = hostMapSources.filter(source => !isRepoLocalMapSource(source))
    if (outside.length > 0) {
      throw new Error(`sourcemap (dist/index.js.map) sources must stay inside repo src/ or node_modules/ (tsconfig paths leakage?): ${outside.slice(0, 3).join(', ')}`)
    }
  }
}
