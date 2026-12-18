import { dolphin, oval, scenery, water } from './art'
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
  const backdrop = document.createElement('canvas')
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
    canvas.width = backdrop.width = Math.round(w * scale)
    canvas.height = backdrop.height = Math.round(h * scale)
    c.scale(scale, scale)
    const bg = backdrop.getContext('2d')!
    bg.scale(scale, scale)
    positions = layout(school, w, h)
    scenery(bg, w, h, positions.surface, document.documentElement.classList.contains('light'))
    for (const s of school) s.x = NaN
    paint(0)
  }

  function swim(s: Swim, dt: number) {
    const { surface, waiting, cols, drift } = positions
    const a = s.agent
    const waitingIndex = waiting.indexOf(s)
    const phase = t * (a.state === 'done' ? 0.17 : 0.32) + s.phase
    let facing = cos(phase)
    let x = w * 0.5 + sin(phase) * max(0, w * 0.5 - 76 * s.size)
    let y = s.lane + sin(phase * 1.85) * drift
    let tilt = cos(phase * 1.85) * 0.21
    if (waitingIndex >= 0) {
      const count = min(cols, waiting.length - Math.floor(waitingIndex / cols) * cols)
      x = (w * ((waitingIndex % cols) + 0.5)) / count
      y = s.lane + (a.state === 'failed' ? 0 : sin(t * 1.8 + s.phase) * 3)
      facing = 1
      tilt = -0.88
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
    const k = paused || isNaN(s.x) ? 1 : 1 - Math.exp(-dt * (jump < 1 ? 14 : 4))
    s.x = k === 1 ? x : s.x + (x - s.x) * k
    s.y = k === 1 ? y : s.y + (y - s.y) * k
    const active = s.key === picked || s.key === over
    c.save()
    c.translate(s.x, s.y)
    c.scale(s.size, s.size)
    if (active) {
      const glow = c.createRadialGradient(0, 0, 8, 0, 0, 70)
      glow.addColorStop(0, '#adfff959')
      glow.addColorStop(1, '#adfff900')
      c.fillStyle = glow
      c.fillRect(-70, -70, 140, 140)
    }
    const dir = facing > 0 ? 1 : -1
    c.save()
    c.scale(dir * (0.68 + 0.32 * min(1, Math.abs(facing) * 5)), 1)
    c.rotate(tilt)
    dolphin(
      c,
      a.agent,
      a.state === 'failed' ? 0 : t * (a.state === 'working' ? 3.5 : 1.9) + s.phase,
      (t + s.phase) % 5 < 0.12
    )
    c.restore()
    if (a.state === 'working') {
      for (let i = 0; i < 5; i++) {
        const u = (t * 0.48 + i * 0.2 + s.phase) % 1
        c.strokeStyle = 'rgba(206,251,255,' + 0.65 * (1 - u) + ')'
        c.beginPath()
        c.arc(-dir * (49 + u * 19) + sin(t + i) * 5, -u * 65, 1.2 + i * 0.55, 0, 2 * PI)
        c.stroke()
      }
    }
    if (waitingIndex >= 0) {
      if (s.lane - surface < 20) oval(c, '#edffff90', -9, -9, 34, 2.1)
      oval(c, '#ffdd99', -20, -34, 11)
      c.textAlign = 'center'
      c.font = 'bold 15px system-ui'
      c.fillStyle = '#132640'
      c.fillText(a.state === 'waiting' ? '?' : '!', -20, -29)
    }
    if (jump >= 0.67 && jump < 0.94 && a.state === 'done') {
      const u = (jump - 0.67) / 0.27
      for (let i = 0; i < 12; i++)
        oval(
          c,
          '#ddffffbb',
          (i - 6) * u * 11,
          (surface - s.y) / s.size - sin(PI * u) * (14 + 32 * sin(i) ** 2),
          2 * (1 - u)
        )
    }
    c.restore()
    if (s.left < 0 && s.size > 0.55 && jump > 1 && enter === 1) {
      const name = (a.state === 'done' ? '✓ ' : '') + a.agent.replace(' Code', '').slice(0, 13)
      c.font = '600 11px system-ui'
      c.textAlign = 'center'
      const width = c.measureText(name).width + 24
      const top = s.y + (waitingIndex >= 0 ? 51 : 32) * s.size
      c.beginPath()
      c.roundRect(s.x - width / 2, top, width, 19, 10)
      c.fillStyle = active ? '#e6fbff' : '#05203cbb'
      c.fill()
      c.fillStyle = active ? '#07233b' : '#f3fcff'
      c.fillText(name, s.x, top + 13)
    }
  }

  function paint(dt: number) {
    if (!w || !h) return
    c.drawImage(backdrop, 0, 0, w, h)
    water(c, w, h, positions.surface, t)
    for (const s of school) if (s.left < 0 || (!paused && t - s.left < 1.4)) swim(s, dt)
  }
  function loop(now: number) {
    if (paused) return
    if (now - last >= 32) {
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
    const key = hit(e)
    if (key === over) return
    over = key
    canvas.style.cursor = key ? 'pointer' : 'default'
    hover(key)
    paint(0)
  }
  canvas.onpointerleave = () => {
    over = ''
    hover('')
    paint(0)
  }
  canvas.onclick = (e) => select(hit(e))
  new ResizeObserver(resize).observe(canvas)
  orca.on('theme', resize)
  return {
    update(board: Board | null) {
      const reset = workspace !== board?.id
      workspace = board?.id
      school = reconcile(reset ? [] : school, board?.agents || [], t, reset)
      if (paused) {
        school = school.filter((s) => s.left < 0)
        for (const s of school) s.born = s.jump = -10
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
