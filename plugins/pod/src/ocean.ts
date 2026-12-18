import { portrait, burst } from './rest'
import { water } from './art'
import { whale, ellipse } from './whale'
import { nicknames } from './traits'
import { attention, restingBubble, breachSeconds, course, layout, reconcile, type Swim } from './motion'
import type { Board } from './protocol'

const { sin, min, PI } = Math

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
    const { surface } = positions
    const a = s.agent
    const pet = s.pet
    const pose = course(s, w, positions, t, over === s.key && pet.mood === 'Shy' ? null : pointer)
    if (!pose) {
      s.x = NaN
      return
    }
    const { x, y, tilt, beat, sleeping, join } = pose
    const jump = (t - s.jump) / breachSeconds
    const direct = isNaN(s.x) || a.state === 'done' || s.left >= 0 || join < 2.4
    const k = direct ? 1 : paused ? 0 : 1 - Math.exp(-dt * 5)
    s.x = k === 1 ? x : s.x + (x - s.x) * k
    s.y = k === 1 ? y : s.y + (y - s.y) * k
    const active = s.key === picked || s.key === over
    c.save()
    c.translate(s.x, s.y)
    const grow = s.wake && join < 0.7 ? 0.48 + 0.52 * Math.sin((PI * 0.5 * join) / 0.7) : 1
    c.scale(s.size * grow, s.size * grow)
    c.save()
    c.rotate(tilt)
    whale(c, pet, t, beat, sleeping || (t + s.phase) % 5 < 0.15, light)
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
    if (attention(a)) {
      ellipse(c, a.state === 'waiting' ? (light ? '#10161c' : '#fbf8ef') : '#ff6939', -38, -31, 11)
      c.textAlign = 'center'
      c.font = 'bold 15px system-ui'
      c.fillStyle = light && a.state === 'waiting' ? '#fff' : '#080d11'
      c.fillText(a.state === 'waiting' ? '?' : '!', -38, -26)
    }
    if (jump >= 0.64 && jump < 0.86 && a.state === 'done') {
      const u = (jump - 0.64) / 0.22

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
    if (s.left < 0 && s.size > 0.55 && a.state !== 'done' && join >= 2.4) {
      const name = names.get(a.key) || pet.name
      c.font = '600 12px system-ui'
      c.textAlign = 'center'
      const width = c.measureText(name).width + 20
      const top = s.y + (attention(a) ? 47 : 37) * s.size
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
    for (const s of school) swim(s, dt)
    for (const s of school) {
      const previous = s.bubble
      s.bubble = restingBubble(s, positions, t)
      if (s.bubble && previous && !paused) {
        s.bubble.y += (previous.y - s.bubble.y) * Math.exp(-dt * 4)
      }
      if (s.bubble) portrait(c, s, s.bubble, t, light, s.key === over || s.key === picked)
      if (s.wake && s.left < 0 && t - s.born < 0.48) burst(c, s.wake, (t - s.born) / 0.48, light)
    }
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
    const bubble = school.find(
      ({ bubble: b }) =>
        b && Math.hypot(e.clientX - rect.left - b.x, e.clientY - rect.top - b.y) <= b.radius + 3
    )
    if (bubble) return bubble.key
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
      if (reset) pointer = null
      const target = board?.agents.find((a) => a.key === over)
      const wasResting = school.some((s) => s.key === over && s.bubble)
      if (over && (reset || !target || (wasResting && target.state !== 'done'))) {
        over = ''
        canvas.style.cursor = 'default'
        hover('')
      }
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
        for (const s of school) {
          s.born = s.jump = -10
          s.x = NaN
        }
        paint(0)
      } else frame = requestAnimationFrame(loop)
    }
  }
}
