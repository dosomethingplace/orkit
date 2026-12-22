import { traits, type Pet } from './traits'
import { asking, attention, type Activity } from './activity'

export type Bubble = { x: number; y: number; radius: number }
// Where a sleeper belongs, and whether there is room for its name below.
export type Slot = Bubble & { named: boolean }
export type Swim = {
  // Who it is.
  key: string
  agent: Activity
  pet: Pet
  phase: number
  // Its life so far, kept by reconcile.
  born: number
  left: number
  finishedAt: number
  previousState?: Activity['state']
  originX: number
  originY: number
  wake?: Bubble
  // Its place in the sea, set by layout.
  lane: number
  ahead: number
  size: number
  // Where the ocean last drew it.
  x: number
  y: number
  scale: number
  bubble?: Bubble
}

export function reconcile(old: Swim[], agents: Activity[], time: number, initial: boolean) {
  const byKey = new Map(old.map((s) => [s.key, s]))
  // Follow a resumed session across terminals only when its former entry is gone.
  const keys = new Set(agents.map((a) => a.key))
  const sleepers = new Map(
    old
      .filter((s) => s.bubble && s.agent.seed !== undefined && !keys.has(s.key))
      .map((s) => [s.agent.seed, s])
  )
  const next = agents.map((agent): Swim => {
    const prior =
      byKey.get(agent.key) ??
      (agent.state !== 'done' && agent.seed !== undefined ? sleepers.get(agent.seed) : undefined)
    const pet = traits(agent)
    if (!prior)
      return {
        key: agent.key,
        agent,
        pet,
        phase: pet.phase,
        born: initial ? -10 : time,
        left: -1,
        finishedAt: -10,
        originX: NaN,
        originY: NaN,
        lane: 0,
        ahead: 0.5,
        size: 0,
        x: NaN,
        y: NaN,
        scale: 0
      }
    byKey.delete(prior.key)
    if (prior.key !== agent.key) {
      sleepers.delete(agent.seed)
      prior.key = agent.key
    }
    if (agent.state === 'done' && prior.agent.state !== 'done') {
      prior.wake = undefined
      prior.previousState = prior.agent.state
      prior.finishedAt = time
      prior.originX = prior.x
      prior.originY = prior.y
    }
    if (agent.state !== 'done' && prior.agent.state === 'done') {
      prior.wake = prior.agent.seed === agent.seed ? prior.bubble : undefined
      prior.bubble = undefined
      prior.born = time
      prior.finishedAt = -10
      prior.x = NaN
    }
    prior.pet = pet
    prior.phase = pet.phase
    prior.agent = agent
    prior.left = -1
    return prior
  })
  for (const s of byKey.values()) {
    if (s.agent.state === 'done') {
      if (time - s.finishedAt < echoSeconds) {
        if (s.left < 0) s.left = time
        next.push(s)
      }
      continue
    }
    if (s.left < 0) {
      s.left = time
      s.originX = s.x
      s.originY = s.y
    }
    if (time - s.left < 1.4) next.push(s)
  }
  return next
}

// Companions drawn smaller than this swim without a name.
export const namedSize = 0.55
// How large to draw a companion in a row of the sea. It takes `height` units, or `tight` units and
// no water to drift in when that saves the name below it.
function inRow(row: number, height: number, tight = height) {
  if ((row - 21) / tight < namedSize) return Math.min(namedSize - 0.01, row / height)
  return Math.max(namedSize, (row - 21) / height)
}

// Pick how many columns to use. An option has to draw the group clearly larger than the ones before it.
function columns(count: number, options: number[], size: (columns: number, rows: number) => number) {
  const drawn = (n: number) => size(n, Math.ceil(count / n))
  return options
    .filter((n) => n <= Math.max(1, count))
    .reduce((best, n) => (drawn(n) > drawn(best) * 1.1 ? n : best))
}

// With nobody swimming, the sleepers gather in the middle of the open sea, named where that fits.
function moor(resting: Swim[], width: number, top: number, bottom: number, slots: Map<Swim, Slot>) {
  const across = (n: number) => (width - 24) / n
  const down = (rows: number) => (bottom - top) / rows
  // In a short sea, stay small enough for the card to open beside a sleeper.
  const named = (n: number, rows: number) =>
    across(n) < 84 ? 0 : Math.min(42, across(n) / 2 - 12, (down(rows) - 30) / 2, (bottom - top) / 4)
  const plain = (n: number, rows: number) => Math.min(30, across(n) / 2 - 7, down(rows) * 0.42)
  const fit = (size: typeof named) => {
    const cols = columns(resting.length, [1, 2, 3, 4, 5, 6], size)
    const rows = Math.ceil(resting.length / cols)
    return { cols, rows, radius: size(cols, rows) }
  }
  // Names matter more than size, down to a face that still reads well.
  const best = fit(named)
  const label = best.radius >= 18
  const { cols, rows, radius } = label ? best : fit(plain)
  const wide = Math.min(across(cols), 2 * radius + 56)
  const tall = Math.min(down(rows), 2 * radius + (label ? 54 : 24))
  resting.forEach((s, i) => {
    const row = Math.floor(i / cols)
    const count = Math.min(cols, resting.length - row * cols)
    slots.set(s, {
      x: width / 2 + ((i % cols) - (count - 1) / 2) * wide,
      y: (top + bottom) / 2 + (row - (rows - 1) / 2) * tall - (label ? 11 : 0),
      radius,
      named: label
    })
  })
}

// Reserve each finishing companion's lane until its last echo fades.
export function layout(school: Swim[], width: number, height: number, time: number) {
  const surface = Math.min(158, height * 0.225)
  const bottom = height * 0.9
  const waiting: Swim[] = [],
    working: Swim[] = [],
    resting: Swim[] = []
  let nextLayout = Infinity
  // Orca lists the newest status first. Place by key, so one change does not reshuffle the lanes.
  for (const s of [...school].sort((a, b) => (a.key < b.key ? -1 : 1))) {
    let state = s.agent.state
    if (state === 'done' && s.previousState && time < s.finishedAt + echoSeconds) {
      nextLayout = Math.min(nextLayout, s.finishedAt + echoSeconds)
      state = s.previousState
    } else if (s.left >= 0) continue
    if (state === 'working') working.push(s)
    else if (state === 'done') resting.push(s)
    else waiting.push(s)
  }

  // Sleepers line up on the left, clear of the swimmers.
  const spacing = (rows: number) => Math.min(86, (height * 0.91 - surface) / Math.max(1, rows))
  const face = (stacks: number, rows: number) =>
    Math.min(
      stacks === 1 ? 30 : 16,
      spacing(rows) * 0.39,
      width * 0.105,
      (width - 20) / stacks / 2 - 7
    )
  const stacks = columns(resting.length, [1, 2], (n, rows) => Math.min(14, face(n, rows)))
  const stack = Math.ceil(resting.length / stacks)
  const radius = face(stacks, stack)
  const slots = new Map<Swim, Slot>()
  if (waiting.length || working.length)
    resting.forEach((s, i) =>
      slots.set(s, {
        x: radius + 10 + Math.floor(i / stack) * (2 * radius + 14),
        y: (surface + height * 0.91) / 2 + ((i % stack) - (stack - 1) / 2) * spacing(stack),
        radius,
        named: false
      })
    )
  else moor(resting, width, surface + 6, height * 0.91, slots)
  const inset = resting.length ? stacks * (2 * radius + 14) + 2 : 0
  const span = Math.max(0, width - inset)

  // Whoever needs a person comes up to the surface.
  const step = (rows: number) =>
    Math.min(115, (working.length ? height * (rows > 1 ? 0.42 : 0.3) : bottom - surface) / rows)
  const raised = (n: number, rows: number) =>
    Math.min(1.04, span / n / 143, rows > 1 ? inRow(step(rows), 92) : (step(1) - 35) / 47)
  // One row leaves the most water for the others, so use more only when that row would lose its names.
  const abreast = Math.max(1, waiting.length)
  const oneRow = working.length && abreast <= 4 && raised(abreast, 1) >= namedSize
  const cols = columns(waiting.length, oneRow ? [abreast] : [4, 3, 2, 1], raised)
  const rows = Math.ceil(waiting.length / cols)
  waiting.forEach((s, i) => {
    const row = Math.floor(i / cols)
    const count = Math.min(cols, waiting.length - row * cols)
    s.lane = surface + 14 + row * step(rows)
    s.ahead = ((i % cols) + (asking(s.agent) ? 0.54 : 0.44)) / count
    s.size = raised(cols, rows)
  })

  // Everyone else shares the water below.
  const top = surface + (rows ? (rows - 1) * step(rows) + 47 * raised(cols, rows) + 38 : 8)
  const solo = working.length === 1
  const swimming = (n: number, rows: number) =>
    Math.min(solo ? 1.45 : 1.27, span / (n > 1 ? n * 160 : 230), inRow((bottom - top) / rows, 98, 80))
  const wide = columns(working.length, [1, 2, 3, 4, 5, 6], swimming)
  const depth = Math.max(1, Math.ceil(working.length / wide))
  const gap = (bottom - top) / depth
  const base = swimming(wide, depth)
  working.forEach((s, i) => {
    const row = Math.floor(i / wide)
    const count = Math.min(wide, working.length - row * wide)
    // Let the front swimmer lead from the far side of each loose diagonal.
    const rank = working.length === 2 ? i : (i % 3) / 2
    s.ahead = solo
      ? 0.49
      : wide > 1
        ? ((i % wide) + 0.42 + 0.16 * (row % 2)) / count
        : 0.65 - 0.3 * rank
    s.lane = top + gap * (row + 0.5)
    s.size = base * (wide === 1 && !solo && base > 0.7 ? 0.81 + 0.19 * rank : 1)
  })
  for (const s of resting) s.lane = bottom
  return {
    surface,
    nextLayout,
    slots,
    inset,
    // Swimmers roam only as far as their row and column allow.
    drift: Math.max(0, Math.min(solo ? 67 : 35, (gap - base * 80 - 21) / 2)),
    sway: Math.min(23, (width * 0.055) / wide)
  }
}

const { sin, cos, min, max, PI } = Math
const ease = (x: number) => (1 - cos(PI * min(1, max(0, x)))) / 2
const pulseSeconds = 1.55
const secondPulse = 0.6
export const echoSeconds = pulseSeconds + secondPulse

// Normalized radii for independent rings. Only input requests repeat.
export function echoes(kind: 'waiting' | 'done' | 'wake', age: number) {
  if (age < 0) return []
  if (kind === 'waiting') age = age % 3.8
  const speed = kind === 'wake' ? 1.65 : kind === 'waiting' ? 0.68 : 1
  return [0, secondPulse]
    .map((delay) => (age * speed - delay) / pulseSeconds)
    .filter((u) => u >= 0 && u < 1)
}

export function restingBubble(s: Swim, positions: ReturnType<typeof layout>, time: number) {
  const slot = positions.slots.get(s)
  const age = time - s.finishedAt - echoSeconds
  if (!slot || age < 0 || s.left >= 0) return
  const radius = slot.radius * ease(age / 0.38)
  return { x: slot.x, y: slot.y + Math.min(3, radius * 0.12) * sin(time * 1.45 + s.phase), radius }
}

// All distances are relative to a camera travelling alongside the pod.
export function course(
  s: Swim,
  width: number,
  positions: ReturnType<typeof layout>,
  t: number,
  pointer: { x: number; y: number } | null = null
) {
  const { drift, sway } = positions
  const { pet, phase, agent } = s
  const waiting = attention(agent)
  const rhythm = { Lazy: 0.17, Curious: 0.27, Hyper: 0.42, Shy: 0.23, Social: 0.25, Sleepy: 0.19 }[
    pet.mood
  ]
  const sleeping = pet.mood === 'Sleepy' && sin(t * 0.65 + phase) > 0.62
  const progress = t * rhythm + phase
  const beat = t * (waiting ? 1.22 : sleeping ? 1.16 : 1.75 + rhythm * 3) + phase
  let x = width * s.ahead + sway * sin(progress)
  let y = s.lane + drift * sin(progress * 1.46) + s.size * 2.5 * sin(beat - 0.7)
  let tilt = 0.105 * cos(progress * 1.46) + 0.06 * cos(beat - 0.9)
  if (pet.mood === 'Lazy') y = s.lane + drift * (0.58 + 0.37 * sin(progress))
  if (pet.mood === 'Hyper') x += 9 * sin(t * 1.47 + phase)
  if (pet.mood === 'Social') x = width * s.ahead + min(19, sway) * sin(t * 0.27)
  if (sleeping) {
    y = s.lane + 3 * sin(progress * 2)
    tilt = 0.025 * cos(beat)
  }
  if (pointer && !waiting) {
    const dx = pointer.x - x,
      dy = pointer.y - y
    const range = Math.hypot(dx, dy)
    const pull = pet.mood === 'Curious' ? 0.28 : pet.mood === 'Shy' && range > 60 ? -0.22 : 0
    if (range < 180) {
      x += pull * dx
      y += pull * dy
    }
  }
  if (waiting) {
    x = width * s.ahead + 5 * sin(progress)
    y = s.lane + sin(beat) * 3
    tilt = asking(agent) ? -0.45 + 0.08 * cos(beat) : -0.16
  } else y = max(s.lane - drift - 4, min(s.lane + drift + 4, y))
  const inset = positions.inset
  if (inset && width > 0) x = inset + (x / width) * (width - inset)
  x = max(inset + 78 * s.size, min(width - 66 * s.size, x))
  const join = t - s.born
  if (join < 2.4) {
    const u = s.wake ? 1 - (1 - join / 2.4) ** 3 : ease(join / 2.4)
    const from = s.wake?.x ?? -110
    x = from + (x - from) * u
    if (s.wake) y = s.wake.y + (y - s.wake.y) * u
  }
  let opacity = 1
  if (agent.state === 'done') {
    const age = t - s.finishedAt
    if (age >= echoSeconds) return null
    x = Number.isFinite(s.originX) ? s.originX : width * s.ahead
    y = Number.isFinite(s.originY) ? s.originY : s.lane
    tilt = 0
    opacity = 1 - ease((age - 0.45) / 1.25)
  } else if (s.left >= 0) {
    const u = (t - s.left) / 1.4
    if (u >= 1) return null
    const start = Number.isFinite(s.originX) ? s.originX : x
    x = start + (width + 130 - start) * ease(u)
    if (Number.isFinite(s.originY)) y = s.originY
    tilt = 0
  }
  return { x, y, tilt, beat, sleeping, join, opacity }
}

// Wrap only after the entire shape has moved past the left edge.
export function passingX(
  width: number,
  margin: number,
  speed: number,
  t: number,
  offset: number,
  gap = 0
) {
  const span = width + margin * 2 + gap
  const distance = t * speed
  return ((((offset + margin - distance) % span) + span) % span) - margin
}
