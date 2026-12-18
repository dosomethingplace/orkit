import { traits, type Pet } from './traits'
import type { Activity } from './protocol'

export const labels = {
  working: 'Working',
  waiting: 'Waiting',
  blocked: 'Blocked',
  done: 'Completed',
  failed: 'Failed'
}
export const attention = (a: Activity) =>
  a.state === 'waiting' || a.state === 'blocked' || a.state === 'failed'
export function elapsed(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) return seconds + 's'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'
  return Math.floor(seconds / 3600) + 'h ' + (Math.floor(seconds / 60) % 60) + 'm'
}

export type Bubble = { x: number; y: number; radius: number }
export type Swim = {
  bubble?: Bubble
  wake?: Bubble
  key: string
  agent: Activity
  pet: Pet
  phase: number
  ahead: number
  originX: number
  originY: number
  born: number
  previousState?: Activity['state']
  finishedAt: number
  left: number
  lane: number
  x: number
  y: number
  size: number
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
        ahead: 0.5,
        originX: NaN,
        originY: NaN,
        born: initial ? -10 : time,
        finishedAt: -10,
        left: -1,
        lane: 0,
        x: NaN,
        y: NaN,
        size: 0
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

// Reserve each finishing companion's lane until its last echo fades.
export function layout(school: Swim[], width: number, height: number, time: number) {
  const surface = Math.min(158, height * 0.225)
  const waiting: Swim[] = [],
    working: Swim[] = [],
    resting: Swim[] = []
  let nextLayout = Infinity
  for (const s of school) {
    let state = s.agent.state
    if (state === 'done' && s.previousState && time < s.finishedAt + echoSeconds) {
      nextLayout = Math.min(nextLayout, s.finishedAt + echoSeconds)
      state = s.previousState
    } else if (s.left >= 0) continue
    if (state === 'working') working.push(s)
    else if (state === 'done') resting.push(s)
    else waiting.push(s)
  }
  const slots = new Map<Swim, Bubble>()
  const spacing = Math.min(86, (height * 0.91 - surface) / Math.max(1, resting.length))
  const radius = Math.min(30, spacing * 0.39, width * 0.105)
  resting.forEach((s, i) =>
    slots.set(s, {
      x: radius + 10,
      y: (surface + height * 0.91) / 2 + (i - (resting.length - 1) / 2) * spacing,
      radius
    })
  )
  const inset = resting.length ? 2 * radius + 16 : 0
  const span = Math.max(0, width - inset)
  const cols = Math.max(1, Math.floor(span / 130))
  const rows = Math.ceil(waiting.length / cols)
  const step = Math.min(115, (height * 0.42) / Math.max(1, rows))
  const top = surface + (rows ? step * rows : 8)
  const bottom = height * 0.86
  const gap = (bottom - top) / Math.max(1, working.length)
  waiting.forEach((s, i) => {
    const count = Math.min(cols, waiting.length - Math.floor(i / cols) * cols)
    s.lane = surface + 14 + Math.floor(i / cols) * step
    s.ahead = ((i % cols) + (s.agent.state === 'waiting' ? 0.54 : 0.37)) / count
    s.size = Math.min(1.04, span / count / 143, step / 114)
  })
  const solo = working.length === 1
  const base = Math.min(solo ? 1.45 : 1.27, span / 230, gap / 133)
  working.forEach((s, i) => {
    // Let the front swimmer lead from the far side of each loose diagonal.
    const rank = solo ? 0.5 : working.length === 2 ? i : (i % 3) / 2
    s.ahead = solo ? 0.49 : 0.65 - 0.3 * rank
    s.lane = top + gap * (i + 0.5)
    s.size = base * (solo ? 1 : 0.81 + 0.19 * rank)
  })
  for (const s of resting) s.lane = bottom
  return {
    surface,
    nextLayout,
    minHeight: Math.min(
      2400,
      Math.max(resting.length * 68 + 105, rows * 220, working.length * 155 + rows * 126)
    ),
    slots,
    inset,
    waiting,
    cols,
    drift: solo ? Math.min(67, gap * 0.18) : Math.max(0, Math.min(35, (gap - base * 111) * 0.38))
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
  const { drift } = positions
  const { pet, phase, agent } = s
  const waiting = attention(agent)
  const rhythm = { Lazy: 0.17, Curious: 0.27, Hyper: 0.42, Shy: 0.23, Social: 0.25, Sleepy: 0.19 }[
    pet.mood
  ]
  const sleeping = pet.mood === 'Sleepy' && sin(t * 0.65 + phase) > 0.62
  const progress = t * rhythm + phase
  const beat = t * (waiting ? 1.22 : sleeping ? 1.16 : 1.75 + rhythm * 3) + phase
  let x = width * s.ahead + min(23, width * 0.055) * sin(progress)
  let y = s.lane + drift * sin(progress * 1.46) + s.size * 2.5 * sin(beat - 0.7)
  let tilt = 0.105 * cos(progress * 1.46) + 0.06 * cos(beat - 0.9)
  if (pet.mood === 'Lazy') y = s.lane + drift * (0.58 + 0.37 * sin(progress))
  if (pet.mood === 'Hyper') x += 9 * sin(t * 1.47 + phase)
  if (pet.mood === 'Social') x = width * s.ahead + min(19, width * 0.05) * sin(t * 0.27)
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
    tilt = agent.state === 'waiting' ? -0.45 + 0.08 * cos(beat) : -0.16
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
