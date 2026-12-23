import { assert, test } from 'orca/testing'
import type { Activity } from './activity'
import { cast, cellOf, levels, logbook, models, petOf } from './logbook'

// Orcas of a known kind, by their seeds.
const coral = 19,
  otherCoral = 407,
  sprout = 61,
  pearl = 3148,
  frost = 201,
  otherEpic = 10866,
  legendary = 1233492
const agent = (seed: number | undefined, state: Activity['state'] = 'working'): Activity => ({
  key: 'terminal:' + seed,
  seed,
  title: 'A secret title',
  agent: 'Codex',
  state,
  since: 7
})
// A storage of its own for each case. `broken` refuses to write.
function storage(entries: { [key: string]: string } = {}, broken = false) {
  const kept = new Map(Object.entries(entries))
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem(key: string, value: string) {
        if (broken) throw Error('full')
        kept.set(key, value)
      },
      removeItem: (key: string) => kept.delete(key)
    }
  })
  return kept
}
const saved = (kept: Map<string, string>) => JSON.parse(kept.get('logbook')!)

test('there are 17 cells: 8, 3, 3, 2 and 1 from Common to Legendary', () => {
  assert.deepEqual(
    levels.map(([tier, cells]) => [tier, cells.length]),
    [['Common', 8], ['Uncommon', 3], ['Rare', 3], ['Epic', 2], ['Legendary', 1]]
  )
  assert.equal(new Set(levels.flatMap(([, cells]) => cells)).size, 17)
})

test('every orca belongs to a cell of its own tier, and every cell can be met', () => {
  const met = new Set<string>()
  const home = new Map(levels.flatMap(([tier, cells]) => cells.map((cell) => [cell, tier] as const)))
  for (let seed = 0; seed < 20000; seed++) {
    const pet = petOf(seed)
    assert.equal(home.get(cellOf(pet)), pet.tier)
    met.add(cellOf(pet))
  }
  assert.equal(met.size, 17)
})

test('the sign of a cell is the color, what is on the head, or the gold, as the picture of the odds says', () => {
  const like = (tier: string, more: object) => ({ tier, coat: { name: 'Coral' }, accessory: 'Cup', ...more }) as any
  assert.equal(cellOf(like('Common', { accessory: 'None' })), 'Coral')
  assert.equal(cellOf(like('Uncommon', {})), 'Cup')
  assert.equal(cellOf(like('Rare', { accessory: 'Crown' })), 'Crown')
  assert.equal(cellOf(like('Epic', { coat: { name: 'Pearl' }, accessory: 'Crown' })), 'Pearl')
  assert.equal(cellOf(like('Legendary', { accessory: 'Crown' })), 'Legendary')
})

test('each cell shows the shape of an orca that belongs there', () => {
  assert.deepEqual(Object.keys(models).sort(), levels.flatMap(([, cells]) => cells).sort())
  for (const [cell, seed] of Object.entries(models)) assert.equal(cellOf(petOf(seed)), cell)
})

test('the first orca met keeps its cell, also when the panel opens again', () => {
  storage()
  logbook().arrive([agent(coral), agent(sprout, 'done')], true)
  assert.deepEqual(logbook().met(), { Coral: coral, Sprout: sprout })
  logbook().arrive([agent(otherCoral)], true)
  assert.deepEqual(logbook().met(), { Coral: coral, Sprout: sprout })
})

test('of two that are there on opening, the one listed as older was met first', () => {
  storage()
  // Orca lists the newest status first.
  logbook().arrive([agent(otherCoral), agent(coral)], true)
  assert.deepEqual(logbook().met(), { Coral: coral })
})

test('an orca without a known session is not entered', () => {
  storage()
  const book = logbook()
  assert.equal(book.arrive([agent(undefined)], true), undefined)
  assert.deepEqual(book.met(), {})
})

test('only seeds are kept, together with a version', () => {
  const kept = storage({ paused: 'true' })
  logbook().arrive([agent(coral), agent(pearl)], true)
  assert.deepEqual([...kept.keys()].sort(), ['logbook', 'paused'])
  assert.deepEqual(saved(kept), { v: 1, met: { Coral: coral, Pearl: pearl }, shown: [pearl] })
})

test('an Epic or Legendary orca makes one entrance, ever', () => {
  storage()
  const book = logbook()
  assert.equal(book.arrive([agent(coral)], true), undefined, 'the others never do')
  assert.equal(book.arrive([agent(pearl), agent(coral)], true)?.seed, pearl)
  assert.equal(book.arrive([agent(pearl)], true), undefined)
  assert.equal(logbook().arrive([agent(pearl)], true), undefined, 'also after the panel was closed')
  assert.equal(book.arrive([agent(otherEpic)], true)?.seed, otherEpic, 'although its cell is taken')
})

test('one that needs a person puts its entrance off until it works', () => {
  storage()
  const book = logbook()
  book.arrive([], true)
  for (const state of ['waiting', 'blocked', 'failed'] as const)
    assert.equal(book.arrive([agent(legendary, state)], true), undefined, state)
  assert.deepEqual(book.met(), { Legendary: legendary }, 'but it is met')
  assert.equal(book.arrive([agent(legendary)], true)?.seed, legendary)
})

test('one that sleeps already is only entered', () => {
  storage()
  const book = logbook()
  book.arrive([], true)
  assert.equal(book.arrive([agent(pearl, 'done')], true), undefined)
  assert.deepEqual(book.met(), { Pearl: pearl })
  assert.equal(book.arrive([agent(pearl)], true), undefined, 'also when it wakes up')
})

test('of several at once only the rarest makes an entrance', () => {
  storage()
  const book = logbook()
  book.arrive([], true)
  assert.equal(book.arrive([agent(pearl), agent(legendary), agent(frost)], true)?.seed, legendary)
  assert.equal(book.arrive([agent(pearl), agent(legendary), agent(frost)], true), undefined)
})

test('whoever was there before the logbook shares a single entrance', () => {
  storage()
  const book = logbook()
  // The rarest one waits, so nobody goes on in its place.
  assert.equal(book.arrive([agent(pearl), agent(legendary, 'waiting'), agent(frost, 'waiting')], true), undefined)
  assert.equal(Object.keys(book.met()).length, 3)
  assert.equal(book.arrive([agent(pearl), agent(legendary, 'waiting'), agent(frost)], true), undefined)
  assert.equal(book.arrive([agent(pearl), agent(legendary), agent(frost)], true)?.seed, legendary)
})

test('while the stage is taken, an entrance waits and everybody is still entered', () => {
  storage()
  const book = logbook()
  book.arrive([], true)
  assert.equal(book.arrive([agent(pearl)], false), undefined)
  assert.deepEqual(book.met(), { Pearl: pearl })
  assert.equal(book.arrive([agent(pearl)], true)?.seed, pearl)
})

test('one session in two terminals makes one entrance', () => {
  const { star, missed } = cast([agent(pearl), agent(pearl)], [], false)
  assert.equal(star?.seed, pearl)
  assert.deepEqual(missed, [])
})

test('damaged or strange entries are dropped, and the rest stays', () => {
  const met = {
    Coral: coral, Amber: 'x', Kelp: -1, Iris: 1.5, Ink: null, Unicorn: 3, constructor: 4,
    // Not a Berry.
    Berry: coral,
    Pearl: 2 ** 40
  }
  storage({ logbook: JSON.stringify({ v: 1, met, shown: [pearl, 'x', null, -3, 2 ** 40], more: 'else' }) })
  const book = logbook()
  assert.deepEqual(book.met(), { Coral: coral })
  assert.equal(book.arrive([agent(pearl)], true), undefined, 'it was shown')
  for (const text of ['{"v":1,', '7', '"x"', '[]', '{}', '{"v":"1"}', '{"v":1}', '{"v":1,"met":[1],"shown":{}}', 'null']) {
    storage({ logbook: text })
    const book = logbook()
    assert.equal(book.works(), true, text)
    assert.deepEqual(book.met(), {}, text)
    book.arrive([agent(coral)], true)
    assert.deepEqual(book.met(), { Coral: coral }, text)
  }
})

test('what a later version of Pod wrote is left alone', () => {
  const later = JSON.stringify({ v: 2, orcas: ['?'] })
  const kept = storage({ logbook: later })
  const book = logbook()
  assert.equal(book.works(), false)
  assert.equal(book.arrive([agent(pearl)], true), undefined)
  assert.equal(kept.get('logbook'), later)
})

test('without a storage there is neither a logbook nor an entrance', () => {
  storage({}, true)
  const book = logbook()
  assert.equal(book.works(), false)
  assert.equal(book.arrive([agent(pearl)], true), undefined)
  // Or it fills up later on.
  storage()
  const later = logbook()
  assert.equal(later.works(), true)
  storage({}, true)
  assert.equal(later.arrive([agent(pearl)], true), undefined, 'an entrance that would come again')
  assert.equal(later.works(), false)
})

test('two open panels add to the same logbook', () => {
  storage()
  const [one, two] = [logbook(), logbook()]
  one.arrive([agent(coral)], true)
  two.arrive([agent(sprout)], true)
  assert.deepEqual(one.met(), { Coral: coral, Sprout: sprout })
  assert.equal(one.arrive([agent(pearl)], true)?.seed, pearl)
  assert.equal(two.arrive([agent(pearl)], true), undefined)
})

test('the list of entrances does not grow without end', () => {
  const shown = Array.from({ length: 400 }, (_, i) => i)
  const kept = storage({ logbook: JSON.stringify({ v: 1, met: {}, shown }) })
  logbook().arrive([agent(pearl)], true)
  assert.equal(saved(kept).shown.length, 256)
  assert.equal(saved(kept).shown.at(-1), pearl)
})
