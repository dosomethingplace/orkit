import { assert, test } from 'orca/testing'
import { elapsed, layout, reconcile } from './motion'
import type { Activity } from './protocol'

const swim: Activity = { key: 'a', agent: 'Codex', state: 'working', since: 10, title: 'Build' }
const done: Activity = { ...swim, state: 'done' }

test('only a transition into completed triggers a jump, even across list reordering', () => {
  const past = { ...done, key: 'past' }
  let school = reconcile([], [swim, past], 0, true)
  assert.ok(school.every((s) => s.jump < 0))
  school = reconcile(school, [past, done], 5, false)
  assert.equal(school[1].jump, 5)
  school = reconcile(school, [done, past], 9, false)
  assert.equal(school[0].jump, 5)
  assert.ok(school[1].jump < 0)
})

test('an agent enters once, swims away and is removed after its exit', () => {
  const school = reconcile([], [swim], 10, false)
  assert.equal(school[0].born, 10)
  const leaving = reconcile(school, [], 13, false)
  assert.equal(leaving[0].left, 13)
  assert.deepEqual(reconcile(leaving, [], 15, false), [])
})

test('input requests stay near the surface while taller panels increase swimming depth', () => {
  const school = reconcile(
    [],
    [swim, { ...done, key: 'b' }, { ...swim, key: 'c', state: 'blocked' }],
    0,
    true
  )
  const small = layout(school, 300, 420)
  const depth = school[1].lane
  const tall = layout(school, 300, 940)
  assert.ok(school[2].lane < tall.surface + 25)
  assert.ok(school[0].lane > school[2].lane)
  assert.ok(school[1].lane > depth + 200)
  assert.ok(tall.drift > small.drift)
  assert.equal(tall.waiting[0].key, 'c')
})
test('elapsed time is readable for new and long-running tasks', () => {
  assert.equal(elapsed(-10), '0s')
  assert.equal(elapsed(61000), '1m 1s')
  assert.equal(elapsed(3661000), '1h 1m')
})
