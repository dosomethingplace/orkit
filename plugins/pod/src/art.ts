import { color } from './motion'

type Ctx = CanvasRenderingContext2D
const tau = Math.PI * 2
const { sin, cos } = Math
function shape(c: Ctx, fill: string, d: string) {
  c.fillStyle = fill
  c.fill(new Path2D(d))
}
export function oval(c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx, angle = 0) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, tau)
  c.fill()
}

function gradient(c: Ctx, y: number, end: number, colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  return g
}

// Paint the stationary layers once per size and theme. All positions are in CSS pixels.
export function scenery(c: Ctx, w: number, h: number, sea: number, light: boolean) {
  let seed = 5781
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sun = w * 0.72
  const r = Math.min(w * 0.077, sea * 0.208)
  const sy = sea * 0.62
  c.fillStyle = gradient(
    c,
    0,
    sea,
    light ? ['#8cd6fa', '#fce8c4', '#ffba89'] : ['#0b1635', '#213663', '#6269a1', '#f49f95']
  )
  c.fillRect(0, 0, w, sea + 2)
  if (!light) for (let i = 0; i < 75; i++) oval(c, '#f3ffffa0', w * rand(), sea * rand(), rand() * 0.86)
  for (let i = 4; i > 0; i--) oval(c, '#ffebb515', sun, sy, r * (1 + i * 0.48))
  oval(c, light ? '#fffbd9' : '#fff8dc', sun, sy, r)
  for (let i = 0; i < 12; i++) {
    const x = rand() * w,
      y = sea * (0.5 + rand() * 0.43)
    oval(c, '#ffebd52e', x, y, rand() * w * 0.14, rand() * 1.7)
  }
  // Layered coastal headlands on the horizon.
  c.save()
  c.scale(w / 360, sea / 120)
  shape(
    c,
    light ? '#809ab1' : '#414879',
    'M0 82L27 80 56 92 84 88 127 104 161 107 193 121H0Z M360 83L327 92 309 105 274 117 263 121H360Z'
  )
  shape(
    c,
    light ? '#386b80' : '#1d3157',
    'M0 76L19 83 39 100 79 106 102 119H0Z M360 99L333 104 325 113 299 120H360Z'
  )
  for (const [x, y, k] of [
    [122, 69, 1],
    [141, 61, 0.7],
    [152, 74, 0.5]
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    shape(c, '#1d3157', 'M-9 -3Q-3 -3 0 0Q4 -4 9 -3Q3 -2 0 3Q-4 -2 -9 -3')
    c.restore()
  }
  c.restore()
  c.fillStyle = gradient(
    c,
    sea,
    h,
    light
      ? ['#39c9ce', '#159bb4', '#126990', '#15375d']
      : ['#228fa8', '#14547c', '#10365e', '#0c2248', '#071831']
  )
  c.fillRect(0, sea, w, h - sea)
  c.save()
  c.beginPath()
  c.rect(0, sea, w, h - sea)
  c.clip()
  c.fillStyle = gradient(c, sea, h * 0.82, ['#b9ffff25', '#93eafa00'])
  for (let i = 0; i < 17; i++) {
    const x = rand() * w,
      spread = rand() * w * 0.12,
      shift = (x - sun) * 0.8 - w * 0.21
    c.beginPath()
    c.moveTo(x, sea)
    c.lineTo(x + spread, sea)
    c.lineTo(x + shift + 2 * spread, h * 0.82)
    c.lineTo(x + shift, h * 0.82)
    c.fill()
  }
  for (let i = 0; i < 260; i++) {
    const y = rand() ** 2 * sea * 0.45
    oval(c, '#b2fff945', rand() * w, sea + y, 1 + rand() * w * 0.06, rand() * 1.25)
  }
  for (let i = 0; i < 60; i++) {
    const y = rand() ** 2 * sea * 0.58
    oval(c, '#fff4c770', sun + (rand() - 0.5) * (r * 2 + y), sea + y, 1 + rand() * 11, rand() * 1.25)
  }
  c.restore()
  // Distant shelf, boulders, ribbon kelp and branching fan corals.
  for (let i = 0; i < 55; i++) {
    const x = rand() * w
    oval(
      c,
      '#05234235',
      x,
      h * 0.99,
      rand() * w * 0.17,
      h * (rand() * 0.12 + 0.18 * Math.abs(x / w - 0.5))
    )
  }
  const unit = Math.min(w / 350, h / 510, 1.65)
  function fan(x: number, y: number, scale: number, ink: string) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.strokeStyle = ink
    c.lineCap = 'round'
    function branch(length: number, level: number) {
      c.lineWidth = level * 1.36
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(2, -length * 0.4, 0, -length)
      c.stroke()
      if (level <= 1) return
      for (const dir of [-1, 1]) {
        c.save()
        c.translate(0, -length * (0.72 + rand() * 0.28))
        c.rotate(dir * (0.17 + rand() * 0.67))
        branch(length * (0.64 + rand() * 0.22), level - 1)
        c.restore()
      }
    }
    branch(26, 5)
    c.restore()
  }
  for (const side of [0, 1]) {
    c.save()
    c.translate(side * w, h)
    c.scale(side ? -unit : unit, unit)
    for (let i = 0; i < 20; i++) {
      c.save()
      c.translate(rand() * 101, 0)
      c.rotate(rand() * 0.72 - 0.26)
      c.scale(0.5 + rand(), 0.43 + rand() * 0.89)
      shape(
        c,
        ['#146477', '#187985', '#10435e', '#219496'][i % 4],
        'M0 0Q-12 -37 -2 -63T-5 -124Q17 -103 9 -66T15 0Z'
      )
      c.restore()
    }
    fan(64, -28, 0.97, side ? '#ed766c' : '#61cebd')
    fan(124, -12, 0.61, side ? '#39a4a9' : '#ff8970')
    for (let i = 0; i < 25; i++) {
      const x = rand() * 176
      oval(
        c,
        ['#0b2744', '#123b55', '#09223c'][i % 3],
        x,
        -3,
        16 + rand() * 22,
        7 + rand() * 40 * (1 - x / 190)
      )
    }
    fan(15, -6, 0.83, side ? '#51c7b4' : '#ed766c')
    c.restore()
  }
  c.fillStyle = gradient(c, h * 0.92, h, ['#07162500', '#061325b0'])
  c.fillRect(0, h * 0.92, w, h * 0.08)
}

export function water(c: Ctx, w: number, h: number, sea: number, t: number) {
  c.lineWidth = 1.5
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    for (let x = 0; x <= w + 5; x += 4)
      c.lineTo(x, sea + j * 3 + 1.7 * sin(x * 0.043 + t + j) + sin(x * 0.084 - t))
    c.strokeStyle = ['#dcfffbb5', '#aaffff62', '#97fffd22'][j]
    c.stroke()
  }
  for (let i = 0; i < 64; i++) {
    const depth = (i * 0.618 + t * (0.012 + (i % 7) * 0.002)) % 1
    oval(
      c,
      '#deffff48',
      ((i * 0.7123) % 1) * w + sin(i + t * 0.5) * 7,
      h - (h - sea) * depth,
      0.42 + (i % 4) * 0.21
    )
  }
  // A small, translucent bloom drifting behind the agents.
  for (let i = 0; i < 3; i++) {
    const phase = t * 0.75 + i * 2.4
    const x = w * (0.79 - i * 0.075) + sin(phase * 0.4) * 12
    const y = h * (0.69 - i * 0.051) + cos(phase * 0.42) * 12
    c.save()
    c.translate(x, y)
    c.scale(1 - i * 0.21, 1 - i * 0.21)
    c.strokeStyle = '#abe7ff50'
    c.lineWidth = 1
    for (let j = -2; j <= 2; j++) {
      c.beginPath()
      c.moveTo(j * 3, 0)
      c.bezierCurveTo(
        j * 3 + sin(phase) * 6,
        9,
        j * 4 - 5,
        11,
        j * 4 + sin(phase + j) * 4,
        18 + cos(j) * 3
      )
      c.stroke()
    }
    c.scale(1 + 0.12 * sin(phase), 1 - 0.12 * sin(phase))
    shape(c, '#a6dffd52', 'M-11 0C-12 -17 11 -17 11 0Q7 3 4 0Q0 4 -4 0Q-7 3 -11 0')
    oval(c, '#f9ffff70', -4, -8, 2.5, 1, -0.5)
    c.restore()
  }
  for (let i = 0; i < 9; i++) {
    const x = ((w * 0.17 + i * 19 + t * 8) % (w + 160)) - 65
    const y = h * 0.79 + sin(i * 7 + t * 0.52) * 11 + (i % 3) * 6
    c.save()
    c.translate(x, y)
    c.scale(0.5 + (i % 4) * 0.1, 0.6)
    shape(c, '#83cdda54', 'M-9 -4L-4 -1Q2 -6 8 0Q2 6 -4 1L-9 4Z')
    c.restore()
  }
}

// Side profile in local coordinates. The peduncle flexes before the flukes.
export function dolphin(c: Ctx, agent: string, beat: number, blink: boolean) {
  const orca = /codex/i.test(agent)
  const ink = orca ? '#101c31' : color(agent)
  const shade = orca
    ? '#050e20'
    : /claude/i.test(agent)
      ? '#be4a46'
      : /gemini/i.test(agent)
        ? '#3754be'
        : '#187b84'
  const bend = sin(beat) * 8
  c.save()
  c.translate(-34, bend * 0.42)
  c.rotate(-bend * 0.032)
  c.translate(-18, 0)
  c.rotate(-sin(beat - 1.5) * 0.48)
  shape(c, shade, 'M4 1Q-2 -13 -16 -11Q-10 -3 -4 0Q-13 1 -17 10Q-1 9 4 1')
  c.restore()
  shape(c, shade, 'M8 6Q9 19 25 25Q27 16 22 8Z')
  shape(c, ink, 'M-19 -10Q-8 -16 -13 -33Q-3 -31 6 -15Z')
  const body = new Path2D(
    'M-55 ' +
      (bend - 3) +
      ' Q-42 ' +
      (bend + 1) +
      ' -24 -10 C-5 -23 29 -23 38 -6 ' +
      (orca ? 'Q47 12 24 16' : 'Q54 -6 50 0Q46 6 36 8Q33 14 24 16') +
      ' Q2 23 -24 5 Q-39 ' +
      (bend + 1) +
      ' -55 ' +
      (bend + 3) +
      'Z'
  )
  c.fillStyle = gradient(c, -19, 18, [orca ? '#314158' : ink, ink, shade])
  c.fill(body)
  c.save()
  c.clip(body)
  shape(c, '#f5f8ef', 'M-26 0C-10 0 -3 7 11 8Q33 11 54 -3L49 25H-20Z')
  shape(c, '#ffffff23', 'M-23 -9Q9 -29 35 -9Q7 -24 -23 -9')
  if (orca) oval(c, '#fffbee', 14, -8, 9, 3.8, -0.32)
  c.restore()
  c.save()
  c.translate(6, 8)
  c.rotate(sin(beat - 0.5) * 0.19)
  shape(c, shade, 'M5 0Q-1 19 -17 18Q-14 11 -8 -2Z')
  c.restore()
  oval(c, '#04132b', 28, -1, 2.25, blink ? 0.45 : 2.4)
  if (!blink) oval(c, 'white', 28.6, -1.8, 0.74)
  c.strokeStyle = shade
  c.lineWidth = 1.05
  c.beginPath()
  c.moveTo(29, 5)
  c.quadraticCurveTo(33, 8, orca ? 40 : 45, 4)
  c.stroke()
}
