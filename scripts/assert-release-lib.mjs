import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const semver = require('semver')

const KNOWN_SUPPORTED_BASELINE = '0.4.0-alpha.1'
const FORBIDDEN_RELEASE_SAMPLES = ['0.3.0-rc.4', '0.3.0-rc.5', '0.5.0-0', '0.5.0-alpha.1', '1.0.0']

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

/**
 * Assert that a built dsh-login release cannot pull a private copy of DSH core
 * into a profile, cannot be rejected/misjudged by DSH's host compatibility
 * gate, and carries zero external `@deepseek-ai/*` imports in `dist/index.js`.
 * Throws `Error` with a descriptive field name on violation.
 */
export function assertReleaseSurface({ pkg, hostBundle }) {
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
}
