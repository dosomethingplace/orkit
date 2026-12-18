import { water } from './art'
import { whale, ellipse } from './whale'
import { nicknames } from './traits'
import { attention, layout, reconcile, type Swim } from './motion'
import type { Board } from './protocol'

const { sin, cos, min, max, PI } = Math
const ease = (n: number) => (1 - cos(PI * min(1, max(0, n)))) / 2

export function ocean(
  canvas: HTMLCanvasElement,
  select: (key: string) => void,
  hover: (key: string) => void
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
    frame = 0
  let positions = layout([], 0, 0)
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    const scale = min(devicePixelRatio, 2)
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    c.scale(scale, scale)
    light = document.documentElement.classList.contains('light')
    positions = layout(school, w, h)
    for (const s of school) s.x = NaN
    paint(0)
  }

  function swim(s: Swim, dt: number) {
    const { surface, waiting, cols, drift } = positions
    const a = s.agent
    const waitingIndex = waiting.indexOf(s)
    const pet = s.pet
    const mood = pet.mood
    const rhythm = { Lazy: 0.14, Curious: 0.24, Hyper: 0.39, Shy: 0.22, Social: 0.25, Sleepy: 0.16 }[
      mood
    ]
    const phase =
      t * rhythm * (a.state === 'done' ? 0.6 : 1) +
      s.phase +
      (mood === 'Hyper' ? 0.35 * sin(t * 1.4) : 0)
    let facing = cos(phase)
    let x = w * 0.5 + sin(phase) * max(0, w * 0.5 - 76 * s.size)
    let y = s.lane + sin(phase * 1.85) * drift
    let tilt = cos(phase * 1.85) * 0.21
    const sleeping = mood === 'Sleepy' && sin(t * 0.65 + s.phase) > 0.62
    if (mood === 'Lazy') y = s.lane + drift * (0.6 + 0.38 * sin(phase * 1.85))
    if (mood === 'Social') {
      const buddy = school.find((o) => o !== s && o.left < 0 && Number.isFinite(o.x))
      if (buddy) {
        x = x * 0.32 + buddy.x * 0.68
        facing = x - s.x
      }
    }
    if (pointer && !attention(a)) {
      const dx = pointer.x - s.x,
        dy = pointer.y - s.y
      const range = Math.hypot(dx, dy)
      if (mood === 'Curious' && range < 235) {
        x = pointer.x
        y = pointer.y
        facing = Math.abs(dx) < 8 ? 1 : dx
      }
      if (mood === 'Shy' && range < 110 && range > 38 && s.key !== over) {
        x = s.x - Math.sign(dx) * 78
        y = s.y - Math.sign(dy) * 45
        facing = -dx
      }
    }
    if (sleeping && Number.isFinite(s.x) && !paused) {
      x = s.x
      y = s.lane + 3 * sin(t)
      tilt = 0.04
    }
    x = max(66 * s.size, min(w - 66 * s.size, x))
    y = max(s.lane - drift, min(s.lane + drift, y))
    if (waitingIndex >= 0) {
      const count = min(cols, waiting.length - Math.floor(waitingIndex / cols) * cols)
      x = (w * ((waitingIndex % cols) + 0.5)) / count
      y = s.lane + (a.state === 'failed' ? 0 : sin(t * 1.8 + s.phase) * 3)
      facing = 1
      tilt = -0.79
    }
    if (s.left >= 0) {
      x = w + 120
      y = Number.isFinite(s.y) ? s.y : s.lane
      facing = 1
      tilt = 0
    }
    const enter = paused ? 1 : ease((t - s.born) / 1.65)
    const jump = paused ? 2 : (t - s.jump) / 1.9
    if (enter < 1 && waitingIndex < 0) {
      y = surface + enter * (y - surface)
      tilt = (1 - enter) * 1.08
    }
    if (jump < 1 && s.left < 0 && a.state === 'done') {
      const arc = sin(PI * jump)
      y = y * (1 - arc) + surface * 0.45 * arc
      x = w * 0.5 + (jump - 0.5) * w * 0.48
      tilt = -1.15 * cos(PI * jump)
      facing = 1
    }
    const k = isNaN(s.x) ? 1 : paused ? 0 : 1 - Math.exp(-dt * (jump < 1 ? 14 : 4))
    s.x = k === 1 ? x : s.x + (x - s.x) * k
    s.y = k === 1 ? y : s.y + (y - s.y) * k
    const active = s.key === picked || s.key === over
    c.save()
    c.translate(s.x, s.y)
    c.scale(s.size, s.size)
    // Ease a change of heading even when a cursor or a neighbour changes direction abruptly.
    const target = facing >= 0 ? 1 : -1
    if (isNaN(s.heading)) s.heading = target
    if (!paused) s.heading += max(-dt * 3.6, min(dt * 3.6, target - s.heading))
    const dir = s.heading >= 0 ? 1 : -1
    const beat =
      a.state === 'failed'
        ? 0
        : t * (sleeping ? 0.93 : a.state === 'done' ? 1.45 : 1.6 + rhythm * 5) + pet.phase
    c.save()
    c.scale(dir * (0.32 + 0.68 * sin((Math.abs(s.heading) * PI) / 2)), 1)
    c.rotate(tilt)
    whale(c, pet, t, beat, sleeping || (t + s.phase) % 5 < 0.15, light)
    c.restore()
    if (a.state === 'working') {
      const count = { Pair: 2, Stream: 5, Ripple: 3 }[pet.trail]
      for (let i = 0; i < count; i++) {
        const u = (t * 0.38 + i / count + s.phase) % 1
        c.globalAlpha = (1 - u) * 0.87
        const bx = -dir * (58 + u * 10) + sin(t + i) * 4
        c.beginPath()
        c.arc(bx, -u * 53 - 5, 1.5 + (i % 3) * 0.93, 0, PI * 2)
        c.lineWidth = 1.25
        c.strokeStyle = light ? '#ffffff' : pet.accent
        c.stroke()
      }
      c.globalAlpha = 1
    }
    if (waitingIndex >= 0) {
      ellipse(c, a.state === 'waiting' ? (light ? '#10161c' : '#fbf8ef') : '#ff6939', -38, -31, 11)
      c.textAlign = 'center'
      c.font = 'bold 15px system-ui'
      c.fillStyle = light && a.state === 'waiting' ? '#fff' : '#080d11'
      c.fillText(a.state === 'waiting' ? '?' : '!', -38, -26)
    }
    if (jump >= 0.67 && jump < 0.94 && a.state === 'done') {
      const u = (jump - 0.67) / 0.27

      for (let i = 0; i < 12; i++)
        ellipse(
          c,
          '#fbf8ef',
          (i - 6) * u * 11,
          (surface - s.y) / s.size - sin(PI * u) * (14 + 32 * sin(i) ** 2),
          2 * (1 - u)
        )
    }
    c.restore()
    if (s.left < 0 && s.size > 0.55 && jump > 1 && enter === 1) {
      const name = (a.state === 'done' ? '✓ ' : '') + (names.get(a.key) || pet.name)
      c.font = '600 12px system-ui'
      c.textAlign = 'center'
      const width = c.measureText(name).width + 20
      const top = s.y + (waitingIndex >= 0 ? 57 : 37) * s.size
      if (active) {
        c.fillStyle = light ? '#10161c' : '#fbf8ef'
        c.beginPath()
        c.roundRect(s.x - width / 2, top, width, 21, 11)
        c.fill()
      }
      c.fillStyle = light !== active ? '#10161c' : '#fbf8ef'
      c.fillText(name, s.x, top + 15)
    }
  }
  function paint(dt: number) {
    if (!w || !h) return
    water(c, w, h, positions.surface, t, light)
    for (const s of school) if (s.left < 0 || (!paused && t - s.left < 1.4)) swim(s, dt)
  }
  function loop(now: number) {
    if (paused) return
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
    return (
      school.find(
        (s) =>
          s.left < 0 &&
          Math.abs(e.clientX - rect.left - s.x) < 61 * s.size &&
          Math.abs(e.clientY - rect.top - s.y) < (attention(s.agent) ? 70 : 52) * s.size + 6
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
    update(board: Board | null) {
      names = nicknames(board?.agents || [])
      const reset = workspace !== board?.id
      workspace = board?.id
      school = reconcile(reset ? [] : school, board?.agents || [], t, reset)
      if (paused) {
        school = school.filter((s) => s.left < 0)
        for (const s of school) {
          s.born = s.jump = -10
          s.x = NaN
        }
      }
      positions = layout(school, w, h)
      paint(0)
    },
    pick(key: string) {
      picked = key
      paint(0)
    },
    pause(value: boolean) {
      cancelAnimationFrame(frame)
      paused = value
      if (paused) {
        school = school.filter((s) => s.left < 0)
        for (const s of school) s.born = s.jump = -10
        paint(0)
      } else frame = requestAnimationFrame(loop)
    }
  }
}
