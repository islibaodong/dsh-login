#!/usr/bin/env node
// Build the dsh-login host bundle (option A, DSH ≥ 0.1.5-alpha.1).
//
// The /api carrier takeover (`src/connection.ts`) and its client re-stamp
// (`src/connection.client.ts`) were removed; the native `connection` row owns
// /api. Only `src/index.ts` (the Cordis plugin) is bundled to `dist/index.js`.
// package.json `main` = `dist/index.js`.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const entries = [
  ['src/index.ts', 'dist/index.js'],
]

await mkdir(resolve(repoRoot, 'dist'), { recursive: true })

for (const [, output] of entries) {
  await rm(resolve(repoRoot, output), { force: true })
  await rm(resolve(repoRoot, `${output}.map`), { force: true })
}

for (const [entry, output] of entries) {
  await build({
    absWorkingDir: repoRoot,
    entryPoints: [entry],
    outfile: output,
    bundle: true,
    // Never inherit tsconfig.json from disk: its compilerOptions.paths points
    // @deepseek-ai/* at a local sibling checkout (E:/code/deepseek-harness/...)
    // for IDE type-checking. If esbuild reads it, local builds bundle
    // ../../deepseek-harness/vendor/* while CI bundles node_modules/* — breaking
    // the CI `git diff --exit-code -- dist/` gate and build reproducibility.
    // tsconfigRaw replaces on-disk tsconfig.json for this build; paths is empty
    // so every runtime dependency resolves from this repo's node_modules.
    tsconfigRaw: {
      compilerOptions: {
        target: 'es2022',
        useDefineForClassFields: true,
      },
    },
    // Bundle every runtime dependency (e.g. schemastery) into dist/index.js so
    // the published tarball has ZERO external @deepseek-ai/* runtime imports
    // and never resolves a profile-local copy of host packages.
    platform: 'node',
    format: 'esm',
    target: 'node22',
    sourcemap: true,
    legalComments: 'none',
    logLevel: 'info',
  })
}

// Normalize the sourcemap's embedded sourcesContent to LF so the committed
// artifact is byte-identical whether it was built from a CRLF (Windows)
// checkout or an LF one (CI). Only the line terminators inside the embedded
// sources differ; esbuild's mappings do not depend on them.
for (const [, output] of entries) {
  const mapPath = resolve(repoRoot, `${output}.map`)
  const text = await readFile(mapPath, 'utf8')
  await writeFile(mapPath, text.replace(/\r\n/g, '\n'))
}
