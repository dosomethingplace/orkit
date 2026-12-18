import { ellipse } from './whale'
type Context = CanvasRenderingContext2D

// Flat overlapping contours, in the same palette as the catalog covers.
export function water(c: Context, w: number, h: number, sea: number, t: number, light: boolean) {
  const { sin, cos, min } = Math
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
      ellipse(c, '#fbf8ef', w * x, sea * y, radius)
    }
  }
  // A single moving Bézier seam separates the two surface swells.
  function wave(color: string, y: number, amp: number, phase: number, tilt: number) {
    const slope = cos(phase) * amp
    c.beginPath()
    c.moveTo(0, y - tilt + slope * 0.3)
    c.bezierCurveTo(
      w * 0.34,
      y - tilt + amp * sin(phase),
      w * 0.56,
      y + tilt - slope,
      w,
      y + tilt - amp * sin(phase) * 0.46
    )
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  const k = min(w / 360, h / 580, 1.65)
  wave(light ? '#67cfc3' : '#82b8ff', sea - 12 * k, 22 * k, t * 0.49, -17 * k)
  wave(sky, sea + 1 * k, 20 * k, t * 0.57 + 2, 7 * k)
  wave(light ? '#b1e8dc' : '#365b7b', sea + 4 * k, 20 * k, t * 0.57 + 2, 7 * k)
  const depth = h - sea
  wave(light ? '#90d8d1' : '#284965', sea + depth * 0.34, 33 * k, t * 0.18, depth * 0.083)
  wave(light ? '#70c5c1' : '#1d3851', sea + depth * 0.69, 35 * k, t * 0.19 + 1.4, -depth * 0.092)
  wave(light ? '#419d9d' : '#142c42', h - 42 * k, 18 * k, t * 0.2, 16 * k)

  // Small, rounded coral branches echo Reef.
  function fan(x: number, y: number, scale: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(scale, Math.abs(scale))
    c.strokeStyle = color
    c.lineWidth = 7
    c.lineCap = 'round'
    c.stroke(
      new Path2D(
        'M0 4V-41Q0 -54 9 -60T17 -77M0 -38Q-18 -38 -18 -58M0 -20Q28 -20 28 -46M25 -32Q43 -32 43 -54M0 -10Q-34 -10 -34 -39M-30 -20Q-46 -20 -46 -30'
      )
    )
    c.restore()
  }
  const bottom = light ? '#16636c' : '#0c1e30'
  fan(w * 0.13, h - 9 * k, k * 0.95, bottom)
  fan(w * 0.87, h - 4 * k, -k * 0.65, light ? '#e9f6da' : '#386379')
  wave(bottom, h - 12 * k, 12 * k, t * 0.22, 6 * k)
  for (let i = 0; i < 14; i++) {
    const z = (i * 0.618 + t * (0.012 + (i % 3) * 0.003)) % 1
    ellipse(
      c,
      light ? '#fffefa9e' : '#c9f1ff66',
      w * ((i * 0.3721) % 1) + sin(i + t * 0.38) * 6,
      h - 12 - (depth - 27) * z,
      1 + (i % 3) * 0.62
    )
  }
}
