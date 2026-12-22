// Run Pod's unit tests without the Orca CLI, as CI does. `orca plugin test` runs the same files.
import { globSync } from 'node:fs'
import { registerHooks } from 'node:module'

const testing =
  "export { test } from 'node:test'; export { default as assert } from 'node:assert/strict'"
registerHooks({
  resolve(name, context, next) {
    if (name === 'orca/testing') return { url: 'data:text/javascript,' + testing, shortCircuit: true }
    // Pod's sources leave out .ts, which Orca adds.
    return next(/^\.\/\w+$/.test(name) ? name + '.ts' : name, context)
  }
})
const source = new URL('../plugins/pod/src/', import.meta.url)
for (const file of globSync('*.test.ts', { cwd: source })) await import(new URL(file, source))
