import { ellipse, whale } from './whale'
import type { Swim, Bubble } from './motion'

const { PI, sin, cos } = Math
export function portrait(
  c: CanvasRenderingContext2D,
  s: Swim,
  b: Bubble,
  t: number,
  light: boolean,
  awake: boolean
) {
  if (b.radius < 1) return
  const paper = light ? '#fffcf3' : '#102236'
  const ink = light ? '#102236' : '#fbf8ef'
  const cycle = (t + s.phase * 2) % 11
  const yawn = !awake && cycle > 9.9
  c.save()
  c.translate(b.x, b.y)
  c.scale(b.radius / 30, b.radius / 30)
  c.fillStyle = paper
  c.strokeStyle = awake ? '#ff6939' : light ? '#102236' : '#fbf8ef'
  c.lineWidth = awake ? 2.6 : 1.6
  c.beginPath()
  c.arc(0, 0, 29, PI + 0.23, 3 * PI - 0.23)
  c.lineTo(-38, 0)
  c.closePath()
  c.fill()
  c.stroke()
  c.save()
  c.beginPath()
  c.arc(0, 0, 26, 0, 2 * PI)
  c.clip()
  ellipse(c, light ? '#a6e3d8' : '#779dbf', 0, 0, 26)
  c.translate(s.pet.body === 'Baby' ? -14 : -19, awake ? 3 : 5 + sin(t * 1.45 + s.phase))
  c.rotate(awake ? -0.14 : yawn ? 0.12 : 0)
  c.scale(0.83, 0.83)
  whale(
    c,
    s.pet,
    t,
    0,
    !awake && cycle > 0.45,
    light,
    awake || cycle <= 0.45 ? 'awake' : yawn ? 'yawn' : 'sleep'
  )
  c.restore()
  if (!awake) {
    c.fillStyle = ink
    c.textAlign = 'center'
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.32 + s.phase + i * 0.5) % 1
      c.globalAlpha = sin(PI * u)
      c.font = 'bold ' + (10 + u * 6) + 'px system-ui'
      c.fillText(i ? 'z' : 'Z', 31 + u * 15, -9 - u * 24)
    }
  }
  c.restore()
}

export function burst(c: CanvasRenderingContext2D, b: Bubble, u: number, light: boolean) {
  c.save()
  c.globalAlpha = 1 - u
  c.strokeStyle = light ? '#fffefa' : '#d7ffff'
  c.lineWidth = 2
  c.beginPath()
  c.arc(b.x, b.y, b.radius * (1 + 0.6 * u), 0, 2 * PI)
  c.stroke()
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      r = b.radius * (1 + u * (i % 2 ? 1.2 : 0.9))
    ellipse(c, '#fbf8ef', b.x + cos(a) * r, b.y + sin(a) * r, 2.5 * (1 - u))
  }
  c.restore()
}
