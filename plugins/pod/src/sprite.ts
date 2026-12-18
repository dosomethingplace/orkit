import type { Pet } from './traits'

type Ctx = CanvasRenderingContext2D
const ink = '#0a1230'
const cream = '#fff9d7'
const pink = '#ff7191'
const items = {
  None: '',
  Crown: 'y...y...y/yy.yyy.yy/yooyyyoyy/.yyyyyyy./.oroybro.',
  Sprout: '.....ggg/gGg.ggG./.gggg.../...G..../...G....',
  Duck: '....yyy./...yykyy/...yyyyoo/y..yyyy./yyyyyyy./.yoyoy../..ooo...',
  Coffee: '..w.w../.w.w.../..w.w../wwwwww./wccccww/wpppp.w/wwwwwww/.wwww..',
  Bandage: '....cc/..cwc./.cwc../cc....',
  Box: 'cccycccc/coyyccco/coccccco/cckkckcc/coocccco/oooooooo',
  Nightcap: '....w../...bbw./..bbB.w/.bwbB../bbBbbb./wwwwwww',
  Flame: '...o.../..oo.../..or.o./.orrro./royyoro/oryyyro/.oyyyo.',
  Bug: '.k..k./..kk../.rrrr./rrkkrr/krkrkk/.rrrr./k....k',
  Bow: 'rr...rr/rpr.rpr/rprrrpr/rrprprr/r..r..r',
  Glasses: 'kkkkkkkkkkk/kbbkkkbbkkk/kkbkk.kkbkk/.kkk...kkk.',
  Headphones:
    '...kkkkkk../..kbbbbbbk./.kb......kb/kb.......kb/kb..kkk..kb/k..kbbbk..k/...kbwbk.../...kbbbk.../....kkk....',
  'Straw hat': '...yyy..../..yyyyy../.cyyyyyc./.rrrrrrr./yyyyyyyyy/.ccccccc.'
}
const pixels: Record<string, string> = {
  k: ink,
  w: cream,
  y: '#ffdf49',
  r: '#ff435e',
  o: '#f8832b',
  g: '#a8ef57',
  G: '#319e58',
  c: '#c0854c',
  b: '#6aeafa',
  B: '#6676de',
  p: pink
}
export function stamp(
  c: Ctx,
  x: number,
  y: number,
  grid: string,
  colors: Record<string, string>,
  outline = false
) {
  const rows = grid.split('/')
  function draw(border: boolean) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const fill = colors[row[i]]
        if (!fill) continue
        c.fillStyle = border ? ink : fill
        if (border) c.fillRect(x + i - 1, y + j - 1, 3, 3)
        else c.fillRect(x + i, y + j, 1, 1)
      }
    })
  }
  if (outline) draw(true)
  draw(false)
}

// Render a small sprite sheet lazily. The body is built from horizontal pixel runs,
// with a separate tail pose and eyelid for each frame.
export function makeSprite(p: Pet, pose: number, blink: boolean) {
  const tile = document.createElement('canvas')
  tile.width = 52
  tile.height = 40
  const c = tile.getContext('2d')!
  c.translate(26, 23)
  const [base, shine, shade, belly] = p.colors
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  const body = p.body
  const height = body === 'Sleek' ? 6 : body === 'Round' ? 10 : body === 'Chubby' ? 9 : 8
  const end = body === 'Round' ? 13 : body === 'Sleek' ? 17 : 15
  const head = p.species === 'Dolphin'
  const dy = [-3, -1, 2, 3, 2, 0][pose]
  const fin = { Tall: 6, Curved: 5, Tiny: 2, Round: 4 }[p.fin]
  const mask = { a: base, b: shine, c: shade, w: belly }
  // Forked tail flukes wave vertically, with the tip leading the stem.
  stamp(
    c,
    -23,
    dy - 5,
    'bbba.../.baaa../..aaaa./...aaa./....aaa/....aaa/...aaa./..acca./.acc.../cc.....',
    mask,
    true
  )
  for (let x = -18; x < -5; x++) {
    const y = Math.round((dy * (-x - 6)) / 12)
    const half = Math.floor((x + 19) * 0.33) + 1
    rect(x, y - half - 1, 2, 2 * half + 3, ink)
    rect(x, y - half, 2, 2 * half + 1, base)
    rect(x, y + half, 2, 1, shade)
  }
  for (let i = 0; i < fin + 3; i++) {
    const x = -6 + (p.fin === 'Curved' ? Math.floor(i / 2) : 0)
    const w = 2 + i + (p.fin === 'Round' ? 2 : 0)
    rect(x - 1, i - height - fin, w + 2, 3, ink)
  }
  for (let i = 0; i < fin + 2; i++) {
    const x = -6 + (p.fin === 'Curved' ? Math.floor(i / 2) : 0)
    const w = 2 + i + (p.fin === 'Round' ? 2 : 0)
    rect(x, i - height - fin + 1, w, 1, base)
    rect(x, i - height - fin + 1, 1, 1, shine)
  }
  // Round forehead, dark back, contrasting belly.
  for (let y = -height; y <= height; y++) {
    const u = y / height
    const width = Math.sqrt(1 - u * u * 0.985)
    const left = Math.round(2 - 15 * width)
    const right = Math.round(2 + (end - 2) * Math.pow(width, 0.67))
    rect(left - 1, y - 1, right - left + 3, 3, ink)
  }
  for (let y = -height; y <= height; y++) {
    const u = y / height
    const width = Math.sqrt(1 - u * u * 0.985)
    const left = Math.round(2 - 15 * width),
      right = Math.round(2 + (end - 2) * Math.pow(width, 0.67))
    for (let x = left; x <= right; x++) {
      let col =
        y >= height * 0.51 + Math.sin((x - 2) * 0.28) * 1.6
          ? belly
          : y > 2 && x < end - 10
            ? shade
            : base
      if (y < 0 && (x - 2) ** 2 / 196 + u * u > 0.73) col = shine
      if (y === height || (y === height - 1 && x < 2)) col = '#94c9db'
      if (p.palette === 'Stardust' && (x * 29 + y * 11) % 37 === 0) col = cream
      if (p.palette === 'Aurora' && y < -3) col = (x + y) % 5 === 0 ? '#d2f8ff' : '#43e0b5'
      rect(x, y, 1, 1, col)
    }
  }
  if (head) stamp(c, end - 1, -1, 'aaaaaa/accccc/wwww..', mask, true)
  if (p.species === 'Orca') stamp(c, 0, -height + 3, '..www/.wwww/www..', mask)
  else if (p.species === 'Porpoise') stamp(c, 1, -height + 3, 'bb..bb/.bbbb.', mask)
  const patterns = {
    Spots: 'aa...a/aa..../...aa./...aa.',
    Stars: '..a.../.aaa../..a..a',
    Heart: 'aa.aa/aaaaa/.aaa./..a..',
    Stripes: 'a..a../a..a../.a..a./.a..a.',
    Marble: 'a...aa/.aaa../....../aa..aa/..aa..',
    Freckles: 'a..a../..a..a/a..a..'
  }
  stamp(c, -9, -3, patterns[p.pattern], { a: p.pattern === 'Heart' ? pink : belly })
  stamp(c, -5, height - 5 + Math.round(dy / 3), '..ccccc/.caaac./caacc../ccc....', { a: base, c: ink })
  const ex = end - 7
  const closed = blink || p.eyes === 'Sleepy'
  const eye = closed
    ? 'k...k/.kkk.'
    : p.eyes === 'Cool'
      ? 'kkkkk/.kkk./.kwk.'
      : p.eyes === 'Wink'
        ? '.kkk./k...k'
        : ' .kk./kwkk/kkkk/.kk.'
  stamp(c, ex, -2, eye, { ...pixels, k: '#050b1e' })
  rect(ex - 2, 2, 3, 1, pink)
  stamp(c, end - 3, 2, 'k..k/.kk.', { k: '#070f2a' })
  const item = items[p.accessory]
  if (item) {
    const face = p.accessory === 'Glasses' || p.accessory === 'Bandage' || p.accessory === 'Headphones'
    const x =
      p.accessory === 'Glasses'
        ? ex - 3
        : p.accessory === 'Headphones'
          ? ex - 7
          : p.accessory === 'Bandage'
            ? -9
            : 2
    const y =
      p.accessory === 'Glasses'
        ? -2
        : p.accessory === 'Headphones'
          ? -height - 3
          : p.accessory === 'Bandage'
            ? -1
            : -height - item.split('/').length + 1
    stamp(c, x, y, item, pixels, !face)
  }
  return tile
}
