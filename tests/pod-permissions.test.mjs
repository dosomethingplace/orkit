import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('Pod is a sandboxed panel with only workspace and agent read access', () => {
  const manifest = JSON.parse(readFileSync(new URL('../plugins/pod/orca-plugin.json', import.meta.url)))
  assert.equal(manifest.execution, 'sandboxed-ui')
  assert.equal(manifest.main, undefined)
  assert.deepEqual(manifest.capabilities.map(c => c.kind).sort(), ['agent:read', 'workspace:read'])
  assert.deepEqual(Object.keys(manifest.contributes), ['panels'])
})
