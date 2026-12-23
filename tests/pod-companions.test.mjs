import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { traits } from '../plugins/pod/src/traits.ts'

const { companions, first, sha256 } = JSON.parse(
  readFileSync(new URL('fixtures/pod-1.0.1-companions.json', import.meta.url), 'utf8')
)

test('every session keeps the orca it had in Pod 1.0.1', () => {
  // A few of every kind say what changed. The digest covers the rest.
  for (const [seed, companion] of Object.entries(companions)) assert.deepEqual(traits({ seed: Number(seed) }), companion, seed)
  const all = Array.from({ length: first }, (_, seed) => traits({ seed }))
  assert.equal(createHash('sha256').update(JSON.stringify(all)).digest('hex'), sha256)
})
