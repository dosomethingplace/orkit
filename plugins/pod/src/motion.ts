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
export const color = (agent: string) =>
  /claude/i.test(agent)
    ? '#ff8766'
    : /gemini/i.test(agent)
      ? '#79b6ff'
      : /codex/i.test(agent)
        ? '#ffffff'
        : '#72e0c5'

export function elapsed(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) return seconds + 's'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'
  return Math.floor(seconds / 3600) + 'h ' + (Math.floor(seconds / 60) % 60) + 'm'
}

export type Swim = {
  key: string
  agent: Activity
  phase: number
  born: number
  jump: number
  left: number
  lane: number
  x: number
  y: number
  size: number
}

export function reconcile(old: Swim[], agents: Activity[], time: number, initial: boolean) {
  const byKey = new Map(old.map((s) => [s.key, s]))
  const next = agents.map((agent, i) => {
    const prior = byKey.get(agent.key)
    if (!prior)
      return {
        key: agent.key,
        agent,
        phase: 1.1 + i * 2.4,
        born: initial ? -10 : time,
        jump: -10,
        left: -1,
        lane: 0,
        x: NaN,
        y: NaN,
        size: 0
      }
    byKey.delete(agent.key)
    if (agent.state === 'done' && prior.agent.state !== 'done') prior.jump = time
    prior.agent = agent
    prior.left = -1
    return prior
  })
  for (const s of byKey.values()) {
    if (s.left < 0) s.left = time
    if (time - s.left < 1.4) next.push(s)
  }
  return next
}

// Reserve the surface for agents awaiting input and separate the swimmers by depth.
export function layout(school: Swim[], width: number, height: number) {
  const surface = Math.min(158, height * 0.225)
  const waiting = school.filter((s) => attention(s.agent) && s.left < 0)
  const others = school.filter((s) => !attention(s.agent) && s.left < 0)
  const cols = Math.max(1, Math.floor(width / 104))
  const rows = Math.ceil(waiting.length / cols)
  const step = Math.min(87, (height * 0.36) / Math.max(1, rows))
  const top = surface + (rows ? step * (rows - 0.14) : 10)
  const bottom = height * 0.87
  const gap = (bottom - top) / Math.max(1, others.length)
  waiting.forEach((s, i) => {
    s.lane = surface + 14 + Math.floor(i / cols) * step
    s.size = Math.min(1.05, width / 260, step / 88)
  })
  others.forEach((s, i) => {
    s.lane = top + gap * (i + 0.5)
    s.size = Math.min(1.24, width / 242, gap / 110)
  })
  return {
    surface,
    waiting,
    cols,
    drift:
      others.length === 1
        ? gap * 0.29
        : Math.max(0, (gap - 98 * Math.min(1.24, width / 242, gap / 110)) / 2)
  }
}
