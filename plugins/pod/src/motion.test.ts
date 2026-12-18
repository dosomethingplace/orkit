import { assert, test } from 'orca/testing'
import { elapsed, layout, reconcile, course, restingBubble, passingX, breachSeconds } from './motion'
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

test('new companions join from the left and face forward at different depths', () => {
  const school = reconcile([], [swim, { ...swim, key: 'b' }], 0, false)
  const lanes = layout(school, 320, 720)
  const [lead, rear] = school
  assert.ok(course(lead, 320, lanes, 0)!.x < 0)
  for (let t = 3; t < 30; t++) {
    const a = course(lead, 320, lanes, t)!
    const b = course(rear, 320, lanes, t)!
    assert.ok(a.x > b.x && b.x > 0 && a.x < 320)
    assert.ok(a.y < b.y && lead.size < rear.size)
    assert.ok(Math.abs(a.tilt) < Math.PI / 2 && Math.abs(b.tilt) < Math.PI / 2)
  }
})
test('a completion clears the surface once and exits even when the task disappears', () => {
  let school = reconcile([], [swim], 0, true)
  let lanes = layout(school, 320, 720)
  const start = course(school[0], 320, lanes, 5)!
  school[0].x = start.x
  school[0].y = start.y
  school = reconcile(school, [done], 5, false)
  lanes = layout(school, 320, 720)
  assert.equal(course(school[0], 320, lanes, 5)!.y, start.y)
  const peak = course(school[0], 320, lanes, 6.5)!
  assert.ok(peak.y < lanes.surface && peak.x > start.x)
  const removed = reconcile(school, [], 6.6, false)
  assert.ok(course(removed[0], 320, lanes, 8.2)!.x > 320)
  assert.equal(course(removed[0], 320, lanes, 5 + breachSeconds), null)
  assert.deepEqual(reconcile(removed, [], 9, false), [])
})
test('without a rendered bubble, completed history resumes from offscreen', () => {
  const school = reconcile([], [done], 0, true)
  assert.equal(course(school[0], 320, layout(school, 320, 720), 0), null)
  const resumed = reconcile(school, [swim], 2, false)
  const lanes = layout(resumed, 320, 720)
  assert.ok(course(resumed[0], 320, lanes, 2)!.x < 0)
  assert.ok(course(resumed[0], 320, lanes, 5)!.x > 0)
})
test('near scenery passes faster and wraps beyond the visible edges', () => {
  assert.ok(passingX(320, 20, 48, 1, 100) < passingX(320, 20, 6, 1, 100))
  assert.ok(passingX(320, 20, 10, 4, 20) <= -20)
  assert.ok(passingX(320, 20, 10, 4.1, 20) > 320)
})

test('a leap finishes before a face appears, and removed agents leave no bubble', () => {
  const school = reconcile(reconcile([], [swim], 0, true), [done], 5, false)
  const lanes = layout(school, 290, 620)
  assert.equal(restingBubble(school[0], lanes, 7), undefined)
  assert.ok(restingBubble(school[0], lanes, 9)!.radius > 20)
  assert.deepEqual(reconcile(school, [], 10, false), [])
})

test('a resumed session swims out of its own bubble, even across terminals', () => {
  for (const key of ['a', 'new-terminal']) {
    const school = reconcile([], [{ ...done, seed: 37 }], 0, true)
    const face = restingBubble(school[0], layout(school, 320, 620), 1)!
    school[0].bubble = face
    const resumed = reconcile(school, [{ ...swim, key, seed: 37 }], 1, false)
    const lanes = layout(resumed, 320, 620)
    const start = course(resumed[0], 320, lanes, 1)!
    assert.equal(start.x, face.x)
    assert.equal(start.y, face.y)
    assert.equal(restingBubble(resumed[0], lanes, 1), undefined)
    assert.ok(course(resumed[0], 320, lanes, 2)!.x > face.x + 40)
  }
})
test('sleepers fit along the left edge clear of working and waiting companions', () => {
  const history = Array.from({ length: 8 }, (_, i) => ({ ...done, key: String(i) }))
  const school = reconcile([], [...history, swim, { ...swim, key: 'wait', state: 'waiting' }], 0, true)
  const lanes = layout(school, 290, 680)
  let bottom = lanes.surface
  for (const s of school.slice(0, 8)) {
    const b = restingBubble(s, lanes, 0)!
    assert.ok(b.x - b.radius >= 0 && b.x + b.radius < 75)
    assert.ok(b.y - b.radius > bottom)
    bottom = b.y + b.radius
  }
  assert.ok(bottom < 680)
  for (const s of school.slice(8)) assert.ok(course(s, 290, lanes, 0)!.x > 100)
})

test('a different session reusing the same terminal enters from offscreen', () => {
  const school = reconcile([], [{ ...done, seed: 37 }], 0, true)
  school[0].bubble = restingBubble(school[0], layout(school, 320, 620), 1)
  const next = reconcile(school, [{ ...swim, seed: 11 }], 1, false)
  assert.ok(course(next[0], 320, layout(next, 320, 620), 1)!.x < 0)
})
