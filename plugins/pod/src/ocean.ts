import { portrait } from './portrait'
import { water } from './water'
import { whale, ellipse } from './whale'
import { asking, attention, type Activity, type Board } from './activity'
import { failedSign, roles } from './colors'
import { entranceSeconds, headStart, paintBeam, paintEntrance, paintTier, type Entrance } from './entrance'
import {
  restingBubble,
  echoSeconds,
  echoes,
  course,
  layout,
  namedSize,
  reconcile,
  type Swim
} from './motion'

const { sin, min, max, PI } = Math

// The sign of an agent that needs a person.
export function badge(c: CanvasRenderingContext2D, a: Activity, light: boolean) {
  // The outer disc keeps the badge apart from the sun, the moon and the waves.
  ellipse(c, light ? '#fbf8ef' : '#10161c', -38, -31, 13.5)
  const theme = light ? 'salt' : 'deep'
  ellipse(c, asking(a) ? '#ff6939' : roles[theme].failed, -38, -31, 11)
  c.textAlign = 'center'
  c.font = 'bold 15px system-ui'
  c.fillStyle = asking(a) ? '#080d11' : failedSign[theme]
  c.fillText(asking(a) ? '?' : '!', -38, -26)
}
export const ringColor = (light: boolean) => (light ? '#dd541e' : '#ff935e')

export function ocean(
  canvas: HTMLCanvasElement,
  select: (key: string) => void,
  hover: (key: string) => void,
  // The entrance is over.
  ended: () => void = () => {}
) {
  const c = canvas.getContext('2d')!
  let names = new Map<string, string>()
  let pointer: { x: number; y: number } | null = null
  let light = false
  let school: Swim[] = [],
    workspace: string | undefined,
    picked = '',
    over = ''
  let w = 0,
    h = 0,
    t = 0,
    last = 0,
    paused = false,
    // Whether the logbook lies over the sea.
    covered = false,
    frame = 0,
    ratio = 1
  let positions = layout([], 0, 0, 0)
  let entrance: Entrance | undefined
  let curtain: ReturnType<typeof setTimeout> | undefined
  function enter(key: string) {
    const s = school.find((s) => s.key === key)
    if (!s) return
    const seen = Number.isFinite(s.x)
    const start = t - s.born < 0.1 ? t : t - headStart
    const end = start + entranceSeconds
    const beat = course(s, w, positions, paused ? t : end)?.beat ?? 0
    entrance = { key, seed: s.agent.seed, start, seen, still: paused, beat }
    if (paused) hold()
  }
  // Without motion, the outline and the fins just show for a while.
  function hold() {
    clearTimeout(curtain)
    curtain = setTimeout(() => {
      leave()
      paint(0)
    }, 4000)
  }
  function leave() {
    if (!entrance) return
    clearTimeout(curtain)
    entrance = undefined
    queueMicrotask(ended)
  }
  function arrange() {
    positions = layout(school, w, h, t)
  }
  // A paused scene skips to where everyone ends up: no arrivals, echoes or departures.
  function settle() {
    school = school.filter((s) => s.left < 0)
    for (const s of school) {
      s.born = s.finishedAt = -10
      s.x = NaN
    }
  }
  function resize() {
    const before = { w, h }
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    ratio = min(devicePixelRatio, 2)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    c.scale(ratio, ratio)
    if (entrance) entrance.pieces = undefined
    light = document.documentElement.classList.contains('light')
    arrange()
    // Stretch positions with the sea, so companions swim to their new lanes instead of jumping.
    const across = w / (before.w || w),
      down = h / (before.h || h)
    for (const s of school) {
      if (paused) s.x = NaN
      s.x *= across
      s.y *= down
      s.originX *= across
      s.originY *= down
      if (s.bubble) {
        s.bubble.x *= across
        s.bubble.y *= down
      }
    }
    paint(0)
  }

  function swim(s: Swim, dt: number) {
    const a = s.agent
    const pet = s.pet
    const pose = course(s, w, positions, t, over === s.key && pet.mood === 'Shy' ? null : pointer)
    if (!pose) {
      s.x = NaN
      return
    }
    const { x, y, tilt, beat, sleeping, join } = pose

    const k = paused ? 0 : 1 - Math.exp(-dt * 5)
    if (isNaN(s.x)) s.scale = s.size
    else s.scale += (s.size - s.scale) * k
    const direct = isNaN(s.x) || a.state === 'done' || s.left >= 0 || join < 2.4
    s.x = direct ? x : s.x + (x - s.x) * k
    s.y = direct ? y : s.y + (y - s.y) * k
    const active = s.key === picked || s.key === over
    c.save()
    c.globalAlpha = pose.opacity
    c.translate(s.x, s.y)
    const grow = s.wake && join < 0.7 ? 0.48 + 0.52 * Math.sin((PI * 0.5 * join) / 0.7) : 1
    c.scale(s.scale * grow, s.scale * grow)
    c.save()
    c.rotate(tilt)
    const blink = sleeping || (t + s.phase) % 5 < 0.15
    if (entrance?.key === s.key) paintEntrance(c, entrance, s, t, light, blink, s.size * ratio)
    else whale(c, pet, t, beat, blink, light)
    c.restore()
    if (a.state === 'working') {
      const count = { Pair: 2, Stream: 5, Ripple: 3 }[pet.trail]
      for (let i = 0; i < count; i++) {
        const u = (t * 0.38 + i / count + s.phase) % 1
        c.globalAlpha = (1 - u) * 0.87
        const bx = -(57 + u * 40) + sin(t + i) * 3
        c.beginPath()
        c.arc(bx, -u * 32 - 4, 1.5 + (i % 3) * 0.93, 0, PI * 2)
        c.lineWidth = 1.25
        c.strokeStyle = light ? '#ffffff' : pet.accent
        c.stroke()
      }
      c.globalAlpha = 1
    }
    if (attention(a)) badge(c, a, light)
    c.restore()
    const named = s.left < 0 && (s.size >= namedSize || active) && a.state !== 'done' && join >= 2.4
    const name = named ? label(a.key, s.x, s.y + (attention(a) ? 47 : 37) * s.scale, active) : undefined
    if (entrance?.key === s.key) paintTier(c, entrance, s, t, w, h, name)
  }
  function label(key: string, x: number, top: number, active: boolean) {
    const name = names.get(key)!
    c.font = '600 12px system-ui'
    c.textAlign = 'center'
    const width = c.measureText(name).width + 20
    const middle = max(width / 2 + 4, min(w - width / 2 - 4, x))
    top = min(top, h - 23)
    if (active) {
      c.fillStyle = light ? '#10161c' : '#fbf8ef'
      c.beginPath()
      c.roundRect(middle - width / 2, top, width, 21, 11)
      c.fill()
    }
    c.fillStyle = light !== active ? '#10161c' : '#fbf8ef'
    c.fillText(name, middle, top + 15)
    return { left: middle - width / 2, right: middle + width / 2, top }
  }
  function ripple(kind: 'done' | 'waiting' | 'wake', x: number, y: number, age: number, reach: number) {
    const rings = echoes(kind, age)
    if (!rings.length) return
    c.save()
    c.strokeStyle =
      kind === 'waiting'
        ? ringColor(light)
        : kind === 'wake'
          ? '#fbf8ef'
          : light
            ? '#008774'
            : '#83ffe1'
    for (const u of rings) {
      const radius = 12 + reach * (1 - (1 - u) ** 1.45)
      c.globalAlpha = Math.min(1, u * 8) * (1 - u) ** 1.2
      c.lineWidth = 2.3 - u
      c.beginPath()
      c.arc(x, y, radius, 0, PI * 2)
      c.stroke()
    }
    c.restore()
  }
  function paint(dt: number) {
    if (!w || !h || covered) return
    // A move to another display changes the pixel ratio without a resize event.
    if (ratio !== min(devicePixelRatio, 2)) return resize()
    if (t >= positions.nextLayout) arrange()
    water(c, w, h, positions.surface, t, light)
    let star = entrance && school.find((s) => s.key === entrance!.key)
    // Whoever stops working stops the show, because what it needs now comes first. So does another
    // session in the same terminal, which has an orca of its own.
    if (
      entrance &&
      (star?.agent.state !== 'working' ||
        star.agent.seed !== entrance.seed ||
        (!entrance.still && t - entrance.start >= entranceSeconds))
    )
      leave()
    if (entrance && star) paintBeam(c, entrance, star, t, w, positions.surface, light)
    else star = undefined
    // Paint all rings behind the pod so they never obscure another face or label.
    for (const s of school) {
      if (paused) {
        // Still rings, around the spot where their companion is about to be placed.
        const at = asking(s.agent) && course(s, w, positions, t)
        if (at) ripple('waiting', at.x, at.y, 1.3, 74 * s.size)
      } else if (s.agent.state === 'done') {
        if (t - s.finishedAt < echoSeconds)
          ripple(
            'done',
            Number.isFinite(s.originX) ? s.originX : w * s.ahead,
            Number.isFinite(s.originY) ? s.originY : s.lane,
            t - s.finishedAt,
            Math.min(112, 93 * s.scale)
          )
      } else if (s.left < 0) {
        if (asking(s.agent) && Number.isFinite(s.x))
          ripple('waiting', s.x, s.y, t + s.phase, 74 * s.scale)
        if (s.wake && t - s.born < 1.4) ripple('wake', s.wake.x, s.wake.y, t - s.born, 80)
      }
    }
    // Sleepers come next, so whoever swims past their letters stays in front.
    for (const s of school) {
      const previous = s.bubble
      s.bubble = restingBubble(s, positions, t)
      if (!s.bubble) continue
      if (previous && !paused) {
        const rest = Math.exp(-dt * 4)
        s.bubble.x += (previous.x - s.bubble.x) * rest
        s.bubble.y += (previous.y - s.bubble.y) * rest
        s.bubble.radius += (previous.radius - s.bubble.radius) * rest
      }
      portrait(c, s, s.bubble, t, light, s.key === over || s.key === picked)
    }
    // Names go over every bubble, and the one in use over everything.
    const sleepers = school.filter((s) => s.bubble && s.bubble.radius > 5)
    const active = sleepers.filter((s) => s.key === over || s.key === picked)
    const name = (s: Swim) =>
      label(s.key, s.bubble!.x, s.bubble!.y + s.bubble!.radius + 3, active.includes(s))
    for (const s of sleepers) if (positions.slots.get(s)!.named && !active.includes(s)) name(s)
    // Nothing about an entrance covers whoever needs a person.
    const inFront = (s: Swim) => (s === star ? 1 : attention(s.agent) ? 2 : 0)
    for (const s of star ? [...school].sort((a, b) => inFront(a) - inFront(b)) : school) swim(s, dt)
    active.forEach(name)
  }
  function loop(now: number) {
    if (paused || covered) return
    if (now - last >= 15) {
      const dt = min(0.08, (now - last) / 1000)
      last = now
      t += dt
      paint(dt)
    }
    frame = requestAnimationFrame(loop)
  }
  function hit(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    const bubble = school.find((s) => {
      if (!s.bubble) return false
      const { x, y, radius } = s.bubble
      const dx = Math.abs(e.clientX - rect.left - x),
        dy = e.clientY - rect.top - y
      // The name below a sleeper counts as part of it.
      const name = positions.slots.get(s)?.named && dx <= 38 && dy > 0 && dy <= radius + 24
      return name || Math.hypot(dx, dy) <= radius + 3
    })
    if (bubble) return bubble.key
    return (
      school.find(
        (s) =>
          s.left < 0 &&
          s.agent.state !== 'done' &&
          Math.abs(e.clientX - rect.left - s.x) < 61 * s.scale &&
          Math.abs(e.clientY - rect.top - s.y) < (attention(s.agent) ? 70 : 52) * s.scale + 6
      )?.key || ''
    )
  }
  canvas.onpointermove = (e) => {
    if (!paused) pointer = { x: e.offsetX, y: e.offsetY }
    const key = hit(e)
    if (key === over) return
    over = key
    canvas.style.cursor = key ? 'pointer' : 'default'
    hover(key)
    paint(0)
  }
  canvas.onpointerleave = () => {
    pointer = null
    over = ''
    hover('')
    paint(0)
  }
  canvas.onclick = (e) => select(hit(e))
  new ResizeObserver(resize).observe(canvas)
  orca.on('theme', resize)
  return {
    update(board: Board | null, nicknames: Map<string, string>, star?: string) {
      names = nicknames
      const reset = workspace !== board?.id
      if (reset) pointer = null
      const target = board?.agents.find((a) => a.key === over)
      const wasResting = school.some((s) => s.key === over && s.bubble)
      if (over && (reset || !target || wasResting !== (target.state === 'done'))) {
        over = ''
        canvas.style.cursor = 'default'
        hover('')
      }
      workspace = board?.id
      school = reconcile(reset ? [] : school, board?.agents || [], t, reset)
      if (paused) settle()
      arrange()
      if (star !== undefined) enter(star)
      paint(0)
    },
    enter(key: string) {
      enter(key)
      paint(0)
    },
    busy: () => !!entrance,
    // Rest while something else lies over the sea.
    cover(value: boolean) {
      cancelAnimationFrame(frame)
      covered = value
      if (covered) return
      paint(0)
      last = performance.now()
      if (!paused) frame = requestAnimationFrame(loop)
    },
    pick(key: string) {
      picked = key
      paint(0)
    },
    // Whether a companion swims in the lower half, where a card at the bottom would hide it.
    low(key: string) {
      const s = school.find((s) => s.key === key)
      return (s?.bubble?.y ?? s?.y ?? 0) > h / 2
    },
    pause(value: boolean) {
      cancelAnimationFrame(frame)
      paused = value
      if (paused) {
        settle()
        arrange()
        const star = entrance?.key
        leave()
        if (star !== undefined) enter(star)
        paint(0)
        return
      }
      // The outline of a paused sea has done its part.
      if (entrance?.still) leave()
      if (!covered) frame = requestAnimationFrame(loop)
    }
  }
}
