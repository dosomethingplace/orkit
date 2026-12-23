import { passingX } from './motion'
import { ellipse } from './whale'
type Context = CanvasRenderingContext2D
const { sin, cos, min, max } = Math

// Adjacent cubic segments share tangents, including across the repeat boundary.
function swell(
  c: Context,
  w: number,
  h: number,
  color: string,
  y: number,
  amp: number,
  period: number,
  shift: number
) {
  const start = -(shift % period)
  c.beginPath()
  c.moveTo(start, y)
  for (let x = start; x < w; x += period) {
    c.bezierCurveTo(x + period * 0.18, y - amp, x + period * 0.32, y - amp, x + period * 0.5, y)
    c.bezierCurveTo(x + period * 0.68, y + amp, x + period * 0.82, y + amp, x + period, y)
  }
  c.lineTo(w, h)
  c.lineTo(0, h)
  c.closePath()
  c.fillStyle = color
  c.fill()
}

function island(c: Context, x: number, sea: number, k: number, light: boolean) {
  c.save()
  c.translate(x, sea)
  c.scale(k, k)
  c.fillStyle = light ? '#699f9f' : '#344f6c'
  c.fill(new Path2D('M-88 5Q-78 -14 -52 -20C-27 -25 -28 -45 -4 -45S18 -27 36 -23Q73 -21 94 6Z'))
  c.fillStyle = light ? '#347681' : '#213853'
  c.fill(new Path2D('M-99 7Q-89 -24 -44 -29C-10 -34 -11 -13 23 -11L53 10Z'))
  c.restore()
}

const coral = new Path2D(
  'M0 4V-41Q0 -54 9 -60T17 -77M0 -38Q-18 -38 -18 -58M0 -20Q28 -20 28 -46M25 -32Q43 -32 43 -54M0 -10Q-34 -10 -34 -39M-30 -20Q-46 -20 -46 -30'
)
function fan(c: Context, x: number, y: number, scale: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(scale, Math.abs(scale))
  c.strokeStyle = color
  c.lineWidth = 7
  c.lineCap = 'round'
  c.stroke(coral)
  c.restore()
}

const fish = new Path2D('M-10 -4Q-6 -3 -5 -1Q2 -6 9 0Q2 6 -5 1Q-6 3 -10 4Q-8 0 -10 -4')
// `corals` puts the four corals at fixed places instead of letting them pass by.
export function water(
  c: Context,
  w: number,
  h: number,
  sea: number,
  t: number,
  light: boolean,
  corals?: number[]
) {
  const sky = light ? '#fbf8ef' : '#111d2b'
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  const r = min(sea * 0.46, w * 0.172)
  ellipse(c, light ? '#ff6939' : '#fbf8ef', w * 0.73, sea - r * 0.69, r)
  if (!light) {
    for (const [x, y, radius] of [
      [0.11, 0.64, 1.3],
      [0.36, 0.21, 1.65],
      [0.49, 0.57, 0.88],
      [0.23, 0.44, 0.8],
      [0.92, 0.29, 1.1]
    ]) {
      ellipse(c, '#fbf8ef', passingX(w, 3, 1.2, t, w * x), sea * y, radius)
    }
  }
  const k = min(w / 360, h / 580, 1.65)
  const unit = max(0.7, k)
  const depth = h - sea
  const x = passingX(w, 110 * k, 6 * unit, t, w * 0.12, w * 0.65)
  island(c, x, sea, k, light)
  // Horizon, water column and seafloor all travel left at different speeds.
  swell(c, w, h, light ? '#67cfc3' : '#82b8ff', sea - 12 * k, 20 * k, w * 1.2, 21 * t * unit + w * 0.55)
  const surfaceShift = 31 * t * unit + w * 0.06
  swell(c, w, h, sky, sea + 1 * k, 14 * k, w * 1.16, surfaceShift)
  swell(c, w, h, light ? '#b1e8dc' : '#365b7b', sea + 4 * k, 14 * k, w * 1.16, surfaceShift)
  swell(
    c,
    w,
    h,
    light ? '#90d8d1' : '#284965',
    sea + depth * 0.34,
    depth * 0.105,
    w * 1.65,
    13 * t * unit + w * 0.17
  )
  swell(
    c,
    w,
    h,
    light ? '#70c5c1' : '#1d3851',
    sea + depth * 0.69,
    depth * 0.093,
    w * 1.48,
    19 * t * unit + w * 0.9
  )

  for (let i = 0; i < 20; i++) {
    const plane = i % 3
    const height = (i * 0.618 + t * (0.009 + plane * 0.002)) % 1
    c.globalAlpha = min(1, height * 12, (1 - height) * 12)
    ellipse(
      c,
      light ? '#fffefaad' : '#d7ffff7a',
      passingX(w, 4, (19 + plane * 11) * unit, t, w * ((i * 0.3721) % 1)),
      h - 12 - (depth - 28) * height,
      1 + plane * 0.65
    )
  }
  c.globalAlpha = 1
  const shoal = passingX(w, 95 * unit, 17 * unit, t, w * 0.87, w * 0.5)
  c.fillStyle = light ? '#28778099' : '#85b5cb99'
  for (const [i, j, scale] of [
    [0, 0, 0.83],
    [-26, 12, 0.65],
    [-53, -8, 0.54],
    [27, -12, 0.58],
    [17, 18, 0.42],
    [-72, 7, 0.41]
  ]) {
    c.save()
    c.translate(
      shoal + (i + sin(t + i) * 4) * unit,
      sea + depth * 0.775 + (j + sin(t * 1.1 + i) * 4) * unit
    )
    c.scale(unit * scale, unit * scale)
    c.rotate(cos(t + i) * 0.12)
    c.fill(fish)
    c.restore()
  }
  const bottom = light ? '#16636c' : '#0c1e30'
  const ridge = 26 * t * unit
  swell(c, w, h, light ? '#419d9d' : '#142c42', h - 36 * k, 20 * k, w * 1.17, ridge)
  for (const [off, scale, i] of [
    [0.7, -0.63, 0],
    [0.17, 0.42, 1]
  ]) {
    fan(
      c,
      corals?.[i] ?? passingX(w, 55 * k, 32 * unit, t, w * off, 110 * k),
      h - 6 * k,
      k * scale,
      light ? '#9fded1' : '#39627b'
    )
  }
  const near = 48 * t * unit
  for (const [off, scale, i] of [
    [0.2, 1, 2],
    [0.92, -0.74, 3]
  ]) {
    fan(c, corals?.[i] ?? passingX(w, 58 * k, 48 * unit, t, w * off, 65 * k), h - 4 * k, k * scale, bottom)
  }
  swell(c, w, h, bottom, h - 12 * k, 10 * k, w * 1.08, near)
}
