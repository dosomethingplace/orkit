import { assert, test } from 'orca/testing'
import { traits, rarity, nicknames } from './traits'
import type { Activity } from './protocol'

const task: Activity = {
  agent: 'Codex',
  key: 'terminal:1',
  title: 'Preview',
  state: 'working',
  since: 37,
  seed: 466
}
test('a pet follows its seed, independent of status, task, order and provider counter', () => {
  const original = traits(task)
  assert.equal(original.species, 'Orca')
  assert.deepEqual(
    traits({
      ...task,
      agent: 'Codex · 8',
      key: 'terminal:6',
      title: 'Changed',
      state: 'done',
      since: 90
    }),
    original
  )
})
test('a group of Codex sessions varies in silhouette, coloring, markings and behavior', () => {
  const school = Array.from({ length: 64 }, (_, seed) => traits({ ...task, seed }))
  for (const trait of [
    'body',
    'palette',
    'pattern',
    'accessory',
    'fin',
    'mood',
    'eyes',
    'trail'
  ] as const) {
    assert.ok(new Set(school.map((p) => p[trait])).size >= 3, trait)
  }
})
test('identical names get distinct labels and terminal-only sessions use stable fallback traits', () => {
  const a = { ...task, seed: undefined }
  const b = { ...a, key: 'terminal:2' }
  assert.deepEqual(traits(a), traits({ ...a, state: 'waiting' }))
  assert.ok(traits(a).seed !== traits(b).seed)
  const names = nicknames([task, { ...task, key: 'other' }])
  assert.equal(new Set(names.values()).size, 2)
})
test('rarity bands use parts per thousand', () => {
  const rolls = Array.from({ length: 1000 }, (_, i) => rarity(i))
  for (const [tier, count] of Object.entries({
    Common: 650,
    Uncommon: 230,
    Rare: 90,
    Epic: 28,
    Legendary: 2
  })) {
    assert.equal(rolls.filter((r) => r === tier).length, count)
  }
})

test('all products share the same orca and colors for a given seed', () => {
  for (const agent of ['Claude', 'Gemini', 'Other']) {
    assert.deepEqual(traits({ ...task, agent }), traits(task))
  }
})

test('ordinary sessions vary body color independently of accent in both themes', () => {
  const school = Array.from({ length: 128 }, (_, seed) => traits({ ...task, seed })).filter(
    (p) => p.tier === 'Common'
  )
  for (const mode of ['salt', 'deep'] as const) {
    assert.ok(new Set(school.map((p) => p.coat[mode])).size >= 5)
    const peers = school.filter((p) => p.palette === school[0].palette)
    assert.ok(new Set(peers.map((p) => p.coat[mode])).size > 1)
  }
})
