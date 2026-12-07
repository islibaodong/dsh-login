#!/usr/bin/env node
import { readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src')

function walk(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (entry.name.endsWith('.ts')) out.push(full)
  }
  return out
}

const files = walk(root).sort()
let bad = 0
for (const f of files) {
  const name = f.slice(root.length + 1).replaceAll(String.fromCharCode(92), '/')
  try {
    await import(pathToFileURL(f).href)
    console.log('ok   ', name)
  } catch (e) {
    bad++
    console.log('FAIL ', name, '::', e.message)
  }
}
process.exit(bad === 0 ? 0 : 1)
