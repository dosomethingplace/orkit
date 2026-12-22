import { assert, test } from 'orca/testing'
import {
  layout,
  reconcile,
  course,
  restingBubble,
  passingX,
  echoes,
  echoSeconds,
  namedSize,
  type Swim
} from './motion'
import type { Activity } from './activity'

const swim: Activity = { key: 'a', agent: 'Codex', state: 'working', since: 10, title: 'Build' }
const done: Activity = { ...swim, state: 'done' }

test('only a transition into completed triggers an echo, even across list reordering', () => {
  const past = { ...done, key: 'past' }
  let school = reconcile([], [swim, past], 0, true)
  assert.ok(school.every((s) => s.finishedAt < 0))
  school = reconcile(school, [past, done], 5, false)
  assert.equal(school[1].finishedAt, 5)
  school = reconcile(school, [done, past], 9, false)
  assert.equal(school[0].finishedAt, 5)
  assert.ok(school[1].finishedAt < 0)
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
  const small = layout(school, 300, 420, 0)
  const depth = school[1].lane
  const tall = layout(school, 300, 940, 0)
  assert.ok(school[2].lane < tall.surface + 25)
  assert.ok(school[0].lane > school[2].lane)
  assert.ok(school[1].lane > depth + 200)
  assert.ok(tall.drift > small.drift)
})

test('an agent asking for a person swims the same way whether Orca calls it waiting or blocked', () => {
  const pose = (state: Activity['state']) => {
    const school = reconcile([], [{ ...swim, state }], 0, true)
    return course(school[0], 320, layout(school, 320, 720, 0), 4)
  }
  assert.deepEqual(pose('blocked'), pose('waiting'))
  assert.ok(pose('failed')!.tilt !== pose('waiting')!.tilt)
})

test('companions keep their lanes when Orca moves the latest status to the top of its list', () => {
  const agents = ['c', 'a', 'd', 'b'].map((key) => ({ ...swim, key }))
  let school = reconcile([], agents, 0, true)
  const lanes = () => {
    layout(school, 360, 640, 0)
    return Object.fromEntries(school.map((s) => [s.key, s.lane]))
  }
  const before = lanes()
  const [c, a, d, b] = agents
  school = reconcile(school, [{ ...d, state: 'waiting' }, c, a, b], 1, false)
  lanes()
  school = reconcile(school, [d, c, a, b], 2, false)
  assert.deepEqual(lanes(), before)
})

test('new companions join from the left and face forward at different depths', () => {
  const school = reconcile([], [swim, { ...swim, key: 'b' }], 0, false)
  const lanes = layout(school, 320, 720, 0)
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
test('completion fades in place even if the task disappears during its echoes', () => {
  const school = reconcile([], [swim], 0, true)
  const lanes = layout(school, 320, 720, 0)
  const start = course(school[0], 320, lanes, 5)!
  school[0].x = start.x
  school[0].y = start.y
  const finished = reconcile(school, [done], 5, false)
  const removed = reconcile(finished, [], 5.5, false)
  const fading = course(removed[0], 320, layout(removed, 320, 720, 6), 6)!
  assert.equal(fading.x, start.x)
  assert.equal(fading.y, start.y)
  assert.ok(fading.opacity > 0 && fading.opacity < 1)
  assert.equal(course(removed[0], 320, lanes, 5 + echoSeconds), null)
  assert.deepEqual(reconcile(removed, [], 9, false), [])
})
test('simultaneous completions keep independent centers and preserve the remaining swimmer’s lane', () => {
  const agents = [swim, { ...swim, key: 'b' }, { ...swim, key: 'c' }]
  const school = reconcile([], agents, 0, true)
  const lanes = layout(school, 310, 720, 0)
  const before = school.map((s) => course(s, 310, lanes, 3)!)
  school.forEach((s, i) => {
    s.x = before[i].x
    s.y = before[i].y
  })
  const survivor = course(school[2], 310, lanes, 4)!
  const next = reconcile(school, [done, { ...done, key: 'b' }, agents[2]], 3, false)
  const during = layout(next, 310, 720, 4)
  assert.deepEqual(course(next[2], 310, during, 4), survivor)
  for (const i of [0, 1]) {
    const pose = course(next[i], 310, during, 4)!
    assert.equal(pose.y, before[i].y)
    assert.equal(pose.x, before[i].x)
    assert.equal(restingBubble(next[i], during, 4), undefined)
  }
  const after = layout(next, 310, 720, 6)
  assert.ok(restingBubble(next[0], after, 6)!.y < restingBubble(next[1], after, 6)!.y)
})
test('two rings expand once on completion and resume, only waiting repeats', () => {
  assert.equal(echoes('done', 0.25).length, 1)
  const pair = echoes('done', 0.8)
  assert.equal(pair.length, 2)
  assert.ok(pair[0] > pair[1] && echoes('done', 1)[0] > pair[0])
  assert.equal(echoes('done', 4).length, 0)
  assert.equal(echoes('wake', 0.55).length, 2)
  assert.equal(echoes('wake', 4).length, 0)
  assert.ok(echoes('waiting', 4).length > 0)
})
test('without a rendered bubble, completed history resumes from offscreen', () => {
  const school = reconcile([], [done], 0, true)
  assert.equal(course(school[0], 320, layout(school, 320, 720, 0), 0), null)
  const resumed = reconcile(school, [swim], 2, false)
  const lanes = layout(resumed, 320, 720, 0)
  assert.ok(course(resumed[0], 320, lanes, 2)!.x < 0)
  assert.ok(course(resumed[0], 320, lanes, 5)!.x > 0)
})
test('near scenery passes faster and wraps beyond the visible edges', () => {
  assert.ok(passingX(320, 20, 48, 1, 100) < passingX(320, 20, 6, 1, 100))
  assert.ok(passingX(320, 20, 10, 4, 20) <= -20)
  assert.ok(passingX(320, 20, 10, 4.1, 20) > 320)
})

test('the last echo fades before a face appears, and removed agents leave no bubble', () => {
  const school = reconcile(reconcile([], [swim], 0, true), [done], 5, false)
  const lanes = layout(school, 290, 620, 9)
  assert.equal(restingBubble(school[0], lanes, 7), undefined)
  assert.ok(restingBubble(school[0], lanes, 9)!.radius > 20)
  assert.deepEqual(reconcile(school, [], 10, false), [])
})

test('a resumed session swims out of its own bubble, even across terminals', () => {
  for (const key of ['a', 'new-terminal']) {
    // Beside a swimmer it sleeps at the left edge, so it has some way to go.
    const other = { ...swim, key: 'other' }
    const school = reconcile([], [{ ...done, seed: 37 }, other], 0, true)
    const face = restingBubble(school[0], layout(school, 320, 620, 0), 1)!
    school[0].bubble = face
    const resumed = reconcile(school, [{ ...swim, key, seed: 37 }, other], 1, false)
    const lanes = layout(resumed, 320, 620, 0)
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
  const lanes = layout(school, 290, 680, 0)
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

test('with nobody swimming, sleepers gather around the middle and a few show their names', () => {
  const sleep = (count: number, width: number, height: number) => {
    const agents = Array.from({ length: count }, (_, i) => ({ ...done, key: String(i) }))
    const lanes = layout(reconcile([], agents, 0, true), width, height, 0)
    return { surface: lanes.surface, slots: [...lanes.slots.values()] }
  }
  for (const count of [1, 2, 3, 5, 8, 18, 30])
    for (const [width, height] of [[220, 230], [290, 414], [400, 720], [523, 933], [900, 400]]) {
      const { slots, surface } = sleep(count, width, height)
      const where = `${count} in ${width}×${height}`
      assert.equal(slots.length, count, where)
      const left = Math.min(...slots.map((s) => s.x - s.radius))
      const right = Math.max(...slots.map((s) => s.x + s.radius))
      assert.ok(Math.abs(left + right - width) < 1, where + ' is off center')
      for (const s of slots) {
        // The tail of a bubble reaches out to the left, its Zs to the right.
        assert.ok(s.x - 1.27 * s.radius >= 0 && s.x + 1.27 * s.radius <= width, where)
        assert.ok(s.radius >= 5 && s.y - s.radius >= surface, where)
        assert.ok(s.y + s.radius + (s.named ? 22 : 0) <= height, where)
      }
    }
  for (const [count, height] of [[5, 414], [7, 368], [8, 320], [9, 368]])
    assert.ok(sleep(count, 290, height).slots.every((s) => s.named), count + ' at ' + height)
})

test('a different session reusing the same terminal enters from offscreen', () => {
  const school = reconcile([], [{ ...done, seed: 37 }], 0, true)
  school[0].bubble = restingBubble(school[0], layout(school, 320, 620, 0), 1)
  const next = reconcile(school, [{ ...swim, seed: 11 }], 1, false)
  assert.ok(course(next[0], 320, layout(next, 320, 620, 0), 1)!.x < 0)
})

// The space a companion takes on the canvas, with the name below it.
function box(a: Swim, width: number, lanes: ReturnType<typeof layout>, t: number) {
  const bubble = restingBubble(a, lanes, t)
  if (bubble) {
    const { x, y, radius } = bubble
    const named = lanes.slots.get(a)!.named
    const across = named ? Math.max(radius, 38) : radius
    return { left: x - across, right: x + across, top: y - radius, bottom: y + radius + (named ? 22 : 0) }
  }
  const { x, y } = course(a, width, lanes, t)!
  return {
    left: x - 58 * a.size,
    right: x + 50 * a.size,
    top: y - 36 * a.size,
    bottom: y + (a.size < namedSize ? 26 * a.size : 37 * a.size + 19)
  }
}
const crew = (counts: Partial<Record<Activity['state'], number>>) =>
  Object.entries(counts).flatMap(([state, count]) =>
    Array.from({ length: count }, (_, i): Activity => ({
      ...swim,
      key: state + i,
      seed: i * 7919 + count,
      state: state as Activity['state']
    }))
  )
test('companions, names and bubbles never cover each other or leave the sea', () => {
  for (const [width, height] of [
    [220, 230],
    [220, 322],
    [290, 322],
    [350, 414],
    [480, 520]
  ])
    for (const counts of [
      { waiting: 1, working: 2 },
      { working: 4 },
      { waiting: 2, working: 3, done: 3 },
      { waiting: 3, working: 4, done: 1 },
      { waiting: 2, failed: 1, working: 7, done: 6 },
      { done: 5 },
      { done: 16 }
    ]) {
      const school = reconcile([], crew(counts), 0, true)
      const lanes = layout(school, width, height, 0)
      for (let t = 3; t < 40; t++) {
        const boxes = school.map((s) => box(s, width, lanes, t))
        boxes.forEach((a, i) => {
          const where = JSON.stringify({ width, height, ...counts, t, who: school[i].key })
          assert.ok(a.left > -4 && a.right < width + 4 && a.top > 0 && a.bottom < height, where)
          for (const b of boxes.slice(i + 1))
            assert.ok(
              Math.min(a.right, b.right) - Math.max(a.left, b.left) < 4 ||
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) < 4,
              where
            )
        })
      }
    }
})

test('a handful of companions keep their names, even in a short panel', () => {
  for (const [width, height, waiting, working] of [
    [290, 230, 1, 2],
    [290, 322, 1, 3],
    [350, 414, 1, 4],
    [350, 414, 3, 4]
  ]) {
    const school = reconcile([], crew({ waiting, working, done: 1 }), 0, true)
    layout(school, width, height, 0)
    for (const s of school.slice(0, -1)) assert.ok(s.size >= namedSize, s.key + ' at ' + height)
  }
})
