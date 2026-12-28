import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertReleaseSurface } from './assert-release-lib.mjs'

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const hostBundle = readFileSync(resolve(root, 'dist/index.js'), 'utf8')
const hostMap = JSON.parse(readFileSync(resolve(root, 'dist/index.js.map'), 'utf8'))

try {
  assertReleaseSurface({ pkg, hostBundle, hostMapSources: hostMap.sources })
} catch (error) {
  console.error(`[assert-release] FAILED: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}

if (process.exitCode !== 1) {
  console.log(`[assert-release] OK — @islibaodong/dsh-login@${pkg.version} has no host deps/peers, bounded engines.dsh (${pkg.engines.dsh}), self-contained dist/index.js, and repo-local sourcemap sources`)
}
