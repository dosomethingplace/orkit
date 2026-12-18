import { stamp } from './sprite'
type Ctx = CanvasRenderingContext2D
const { sin, cos, floor, round, min, max } = Math
const colors = {
  w: '#fff2bc',
  f: '#ffe389',
  y: '#ffbd43',
  o: '#e67047',
  r: '#be4354',
  k: '#101635',
  b: '#28426a',
  d: '#633457',
  m: '#965652',
  s: '#ff9581',
  t: '#3addc9',
  a: '#157790',
  p: '#b590ff'
}
function box(c: Ctx, color: string, x: number, y: number, w = 1, h = 1) {
  c.fillStyle = color
  c.fillRect(round(x), round(y), round(w), round(h))
}
function dot(c: Ctx, color: string, x: number, y: number, r: number) {
  for (let dy = -r; dy <= r; dy++) {
    const dx = floor(Math.sqrt(r * r - dy * dy))
    box(c, color, x - dx, y + dy, dx * 2 + 1)
  }
}
function bands(c: Ctx, w: number, top: number, end: number, stops: string[]) {
  const g = c.createLinearGradient(0, top, 0, end)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  c.fillStyle = g
  c.fillRect(0, top, w, end - top)
}
// Paint at the scene's native pixel resolution. The background is cached until resize.
export function scenery(c: Ctx, w: number, h: number, sea: number, light: boolean) {
  let seed = 791
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const xSun = round(w * 0.73),
    ySun = round(sea * 0.53),
    r = round(min(w * 0.088, sea * 0.24))
  bands(
    c,
    w,
    0,
    sea,
    light
      ? ['#59c1ff', '#8ce7ff', '#ffefc1', '#ffbd8e']
      : ['#111535', '#312b6c', '#905896', '#ec8296', '#ffbd78']
  )
  if (!light) for (let i = 0; i < w * 0.4; i++) box(c, '#fff8dfaa', rand() * w, rand() * sea * 0.73)
  for (let i = 4; i > 0; i--) dot(c, '#ffe59111', xSun, ySun, r + i * 3)
  dot(c, '#fff4c4', xSun, ySun, r)
  if (!light) {
    for (let i = 0; i < 5; i++)
      dot(c, '#ffe1a6', xSun + r * 0.9 * (rand() - 0.5), ySun + r * 0.95 * (rand() - 0.5), i % 3)
  }
  for (let i = 0; i < 8; i++) {
    const x = rand() * w,
      y = sea * (0.18 + 0.65 * rand())
    if (Math.abs(x - xSun) < r * 1.45) continue
    for (let j = 0; j < 6; j++)
      box(
        c,
        light ? '#fff6e9a8' : '#ffa8b345',
        x + j * 3,
        y - 2 * min(j, 5 - j),
        rand() * 11 + 4,
        max(1, min(j, 5 - j) * 2)
      )
    box(c, light ? '#fff6e9' : '#ffb29470', x - 4, y, 33)
  }
  for (let i = 0; i < w; i++) {
    const far = round(
      (0.5 + 0.5 * sin(i * 0.136) + 0.2 * sin(i * 0.55)) * sea * 0.12 +
        Math.abs(i / w - 0.6) * sea * 0.22
    )
    box(c, light ? '#8dacbf' : '#634578', i, sea - far, 1, far)
    const close = round(
      sea * max(0, 0.32 - Math.abs(i / w - 0.146), i / w - 0.82) * (0.67 + 0.12 * sin(i * 0.36))
    )
    box(c, light ? '#4b7596' : '#292554', i, sea - close, 1, close)
  }
  const lighthouse =
    '.....k...../....rrr..../...rrrrr.../..kkkkkkk../...kwfwk.../...kfyfk.../..kkkkkkk../...bwwwb.../...bwwwb.../...drrrd.../...drrrd.../..bwwwwwb../..bwwwwwb../..drrrrrd../..drrrrrd../..bwwwwwb../..bwwkwwb../..bwkkkwb../.kkkkkkkkk.'
  const tower = round(w * 0.16)
  stamp(c, tower - 5, sea - 20, lighthouse, colors)
  for (let i = -14; i < 15; i++)
    box(c, '#182443', tower + i, sea - 1, 1, -max(1, round((14 - Math.abs(i)) * 0.34)))
  stamp(c, round(w * 0.41), round(sea * 0.47), 'kk...kk/..k.k../...k...', colors)
  stamp(c, round(w * 0.48), round(sea * 0.36), 'kk.kk/..k..', colors)
  bands(
    c,
    w,
    sea,
    h,
    light
      ? ['#3adddc', '#1cb4cb', '#1679ad', '#205382', '#1c264f']
      : ['#2599b4', '#1e6fa1', '#164780', '#152b60', '#0d1536']
  )
  for (let j = 0; j < 19; j++) {
    const start = rand() * w
    const wide = 1 + rand() * w * 0.088
    for (let i = 0; i < (h - sea) * 0.73; i++) {
      const factor = i / (h - sea)
      c.globalAlpha = (1 - factor / 0.73) * 0.065
      box(c, '#a5fff4', start - factor * (xSun - start + 18), sea + i, wide * (1 + factor))
    }
  }
  c.globalAlpha = 1
  for (let i = 0; i < w * 1.2; i++)
    box(c, '#b4fffc55', rand() * w, sea + rand() ** 2 * 18, 1 + rand() * 8)
  // Distant reef terraces, a listing wreck and sand.
  for (let i = 0; i < w; i++) {
    const depth = round(
      h * (0.066 + 0.24 * Math.abs(i / w - 0.5) + 0.035 * sin(i * 0.13) + rand() * 0.012)
    )
    box(c, '#101e4644', i, h - depth, 1, depth)
  }
  const floorY = h - 9
  const ship = round(w * 0.26)
  stamp(
    c,
    ship,
    floorY - 22,
    '..........b...../..........brrr../..........br..../..........b...../.........wb...../........wwb...../.......wwwb...../......wwwwb...../.....wwwwwb...../....wwwwwwb...../...wwwwwwwb...../..........b...../...bb.....b...../..bbbb....b....bb/..bbbbbbbbbbbbbb/.bkbkbkbkbkbkbkbb/..bbbbbbbbbbbbbb/....bbbbbbbbbb../......bbbbbb....',
    { b: '#27416a', w: '#386698', k: '#85acc4', r: '#bf637e' }
  )
  for (let i = 0; i < w; i++) {
    const y = floorY + round(1.5 * sin(i * 0.12) + rand())
    box(c, '#1e3e6c', i, y - 4, 1, h - y + 4)
    box(c, '#46759b', i, y, 1, h - y)
    box(c, '#7699b3', i, y)
    box(c, '#264b78', i, y + rand() * 9, 2)
  }
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    for (let j = 0; j < 12; j++) {
      const x = rand() * w * 0.21
      const len = min(h * 0.23, 48) * (0.42 + rand() * 0.58)
      for (let i = 0; i < len; i++) {
        const dx = x + 2 * sin(i * 0.32 + j)
        box(c, ['#114570', '#115576', '#117887'][j % 3], dx, h - i, 2)
        if (i % 5 === 1) box(c, '#2c9595', dx + (i % 2 ? 1 : -2), h - i - 1, 3, 2)
      }
    }
    for (let j = 0; j < 18; j++) {
      const x = rand() * w * 0.27
      const n = 3 + rand() * 8
      dot(c, '#13244a', x, h - 3 - rand() * 6, round(n))
      box(c, '#365880', x - 3, h - 9 - n * 0.5, 4, 2)
    }
    function coral(x: number, y: number, dy: number, n: number, paint: string) {
      for (let i = 0; i < dy; i++) {
        x += i % 3 === 0 ? round(rand() * 2 - 1) : 0
        box(c, paint, x, y - i, n)
        box(c, '#fff7d052', x, y - i)
      }
      if (n > 1)
        for (const direction of [-1, 1]) {
          const branch = y - dy + rand() * 5
          box(c, paint, x, branch, direction * 4, n - 1)
          coral(x + direction * 4, branch, dy * 0.77, n - 1, paint)
        }
    }
    coral(w * 0.12, h - 7, 10, 4, side ? '#ff7666' : '#f75d89')
    coral(w * 0.22, h - 5, 6, 3, side ? '#6bdcba' : '#ffa775')
    coral(1, h - 4, 12, 3, side ? '#c979ea' : '#31d5b5')
    c.restore()
  }
  stamp(
    c,
    round(w * 0.62),
    h - 15,
    '..ddddddddd./.myyyyyyyyym/mymmmmyymmym/myrrrryyrrym/kkkkkkkkkkkk/myoooyfyooym/myrrryyyrrym/myrrrrrrrrym/.dddddddddd.',
    colors,
    true
  )
  stamp(c, round(w * 0.39), h - 7, '...y.../...o.../yoooooy/..oso../.oo.oo./.o...o.', colors)
}
export function water(c: Ctx, w: number, h: number, sea: number, t: number, light: boolean) {
  for (let x = 0; x < w; x++) {
    const y = round(sin(t + x * 0.19) + 0.48 * cos(x * 0.3 - t * 2))
    box(c, '#75f8ed', x, sea + y, 1, 2)
    if (y <= 0) box(c, '#fefbdc', x, sea + y)
    if (!light && x % 6 === 1 && cos(t * 1.4 + x * 13) > 0.82)
      stamp(c, x, round(((x * 0.37) % 1) * sea * 0.6), '.w./www/.w.', colors)
  }
  for (let i = 0; i < 19; i++)
    box(
      c,
      '#fff1bb99',
      w * 0.73 + sin(i * 5 + t * 0.42) * (5 + i * 0.62),
      sea + 2 + i,
      2 + sin(i + t) * 2
    )
  for (let i = 0; i < 62; i++) {
    const y = (i * 0.618 + t * (0.012 + (i % 7) * 0.002)) % 1
    const x = ((i * 0.7123) % 1) * w + sin(i + t * 0.5) * 3
    box(c, '#c0f8ff69', x, h - (h - sea) * y)
  }
  for (let i = 0; i < 3; i++) {
    const phase = t * 0.75 + i * 2.4
    const x = round(w * (0.84 - i * 0.07) + sin(phase * 0.46) * 6)
    const y = round(h * (0.71 - i * 0.037) + cos(phase) * 3)
    const jelly = { a: '#70cbff75', b: '#b6ffffaa', d: '#ae91ff66' }
    stamp(c, x, y, sin(phase) > 0 ? '..bbb../.baaaa./baaaaaa/addadda' : '.bbb./baaaa/baaaa/addda', jelly)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 5; k++) box(c, jelly.d, x + j * 2 + sin(phase + j + k), y + 4 + k)
  }
  for (let i = 0; i < 8; i++) {
    const x = round((i * 7 + t * 3) % (w + 75)) - 8,
      y = round(h * 0.79 + sin(i * 7 + t * 0.7) * 4 + (i % 3) * 2)
    stamp(c, x, y, 'a.aaa/.aaab/a....', { a: '#76cbdd99', b: '#e0ffe7ac' })
  }
  if (sin(t * 2) > 0.35) stamp(c, round(w * 0.62) + 9, h - 19, '.w./www/.w.', colors)
}
