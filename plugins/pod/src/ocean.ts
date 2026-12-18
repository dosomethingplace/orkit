import { scenery, water } from './art'
import { makeSprite, stamp } from './sprite'
import { nicknames, type Pet } from './traits'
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
  const world = backdrop.getContext('2d')!
  const sprites = new WeakMap<Swim, { pet: Pet; tiles: Map<number, HTMLCanvasElement> }>()
  let names = new Map<string, string>()
  let pointer: { x: number; y: number } | null = null
  let light = false,
    seaLine = 0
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
  let cached: HTMLCanvasElement | undefined
  function getScenery() {
    if (!cached) {
      cached = document.createElement('canvas')
      cached.width = backdrop.width
      cached.height = backdrop.height
      scenery(cached.getContext('2d')!, cached.width, cached.height, seaLine, light)
    }
    return cached
  }
  function resize() {
    cached = undefined
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    const scale = min(devicePixelRatio, 2)
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    c.scale(scale, scale)
    c.imageSmoothingEnabled = false
    const unit = min(3, max(2, Math.round(w / 130)))
    backdrop.width = Math.ceil(w / unit)
    backdrop.height = Math.ceil(h / unit)
    light = document.documentElement.classList.contains('light')
    positions = layout(school, w, h)
    seaLine = Math.round((positions.surface * backdrop.height) / h)
    for (const s of school) s.x = NaN
    paint(0)
  }

  function swim(s: Swim, dt: number) {
    const { surface, waiting, cols, drift } = positions
    const a = s.agent
    const waitingIndex = waiting.indexOf(s)
    const pet = s.pet
    const mood = pet.mood
    const rhythm = { Lazy: 0.17, Curious: 0.31, Hyper: 0.53, Shy: 0.28, Social: 0.32, Sleepy: 0.2 }[mood]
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
      tilt = -0.67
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
    if (active) {
      const glow = c.createRadialGradient(0, 0, 8, 0, 0, 70)
      glow.addColorStop(0, '#adfff959')
      glow.addColorStop(1, '#adfff900')
      c.fillStyle = glow
      c.fillRect(-70, -70, 140, 140)
    }
    const dir = facing >= 0 ? 1 : -1
    const beat =
      a.state === 'failed'
        ? 0
        : Math.floor((t * (sleeping ? 1 : a.state === 'done' ? 3 : rhythm * 21) + pet.phase) % 6)
    const blink = sleeping || (t + s.phase) % 5 < 0.16
    let atlas = sprites.get(s)
    if (!atlas || atlas.pet.seed !== pet.seed || atlas.pet.species !== pet.species) {
      atlas = { pet, tiles: new Map() }
      sprites.set(s, atlas)
    }
    const frameKey = beat + (blink ? 6 : 0)
    if (!atlas.tiles.has(frameKey)) atlas.tiles.set(frameKey, makeSprite(pet, beat, blink))
    const unit = pet.body === 'Baby' ? 2.24 : pet.body === 'Jumbo' ? 3.08 : 2.78
    c.save()
    c.scale(dir, 1)
    c.rotate(Math.round(tilt * 12) / 12)
    if (pet.palette === 'Ghost') c.globalAlpha = 0.81
    if (pet.tier === 'Epic' || pet.tier === 'Legendary') {
      c.shadowBlur = 12
      c.shadowColor = pet.colors[1]
    }
    c.drawImage(atlas.tiles.get(frameKey)!, -26 * unit, -23 * unit, 52 * unit, 40 * unit)
    c.restore()
    if (sleeping && !attention(a)) {
      c.fillStyle = '#fff'
      c.font = 'bold 14px monospace'
      c.fillText('zZ', dir * 44, -30 + sin(t) * 3)
    }
    if (a.state === 'working') {
      for (let i = 0; i < 5; i++) {
        const u = (t * 0.41 + i * 0.2 + s.phase) % 1
        c.save()
        c.globalAlpha = (1 - u) * 0.9
        c.translate(Math.round(-dir * (21 * unit + u * 25) + sin(t + i) * 5), Math.round(-u * 58))
        c.scale(2, 2)
        const grid = {
          Bubbles: '.xx./x..x/x..x/.xx.',
          Hearts: 'xx.xx/xxxxx/.xxx./..x..',
          Stars: '..x../..x../xxxxx/..x../..x..',
          Rainbow: 'xxx/xxx'
        }[pet.trail]
        stamp(c, -2, -2, grid, {
          x:
            pet.trail === 'Rainbow'
              ? ['#ff8264', '#ffdd56', '#95f89a', '#84cbff', '#e7aaff'][i]
              : pet.trail === 'Hearts'
                ? '#ff96b1'
                : pet.trail === 'Stars'
                  ? '#fff5a7'
                  : '#cefbff'
        })
        c.restore()
      }
    }
    if (waitingIndex >= 0) {
      c.fillStyle = '#142343'
      c.fillRect(-45, -50, 24, 25)
      c.fillStyle = a.state === 'waiting' ? '#ffdc73' : '#ff8d7f'
      c.fillRect(-43, -48, 20, 21)
      c.textAlign = 'center'
      c.font = 'bold 16px monospace'
      c.fillStyle = '#132640'
      c.fillText(a.state === 'waiting' ? '?' : '!', -33, -32)
    }
    if (jump >= 0.67 && jump < 0.94 && a.state === 'done') {
      const u = (jump - 0.67) / 0.27
      c.fillStyle = '#ddffffbb'
      for (let i = 0; i < 12; i++)
        c.fillRect(
          (i - 6) * u * 11,
          (surface - s.y) / s.size - sin(PI * u) * (14 + 32 * sin(i) ** 2),
          3,
          3
        )
    }
    c.restore()
    if (s.left < 0 && s.size > 0.55 && jump > 1 && enter === 1) {
      const name = (a.state === 'done' ? '✓ ' : '') + (names.get(a.key) || pet.name)
      c.font = 'bold 12px monospace'
      c.textAlign = 'center'
      const width = c.measureText(name).width + 24
      const top = s.y + (waitingIndex >= 0 ? 53 : 38) * s.size
      c.beginPath()
      c.roundRect(s.x - width / 2, top, width, 19, 3)
      c.fillStyle = active ? '#e6fbff' : '#05203cbb'
      c.fill()
      c.fillStyle = active ? '#07233b' : '#f3fcff'
      c.fillText(name, s.x, top + 13)
    }
  }

  function paint(dt: number) {
    if (!w || !h) return
    const bw = backdrop.width,
      bh = backdrop.height
    const staticLayer = getScenery()
    world.drawImage(staticLayer, 0, 0)
    water(world, bw, bh, seaLine, t, light)
    c.drawImage(backdrop, 0, 0, w, h)
    for (const s of school) if (s.left < 0 || (!paused && t - s.left < 1.4)) swim(s, dt)
  }
  function loop(now: number) {
    if (paused) return
    if (now - last >= 40) {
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
