// Reads the pictures and videos behind Tide, for the tests and for scripts/render-tide.cjs.
import { inflateSync } from 'node:zlib'
import { blend, luminance } from './color.mjs'

// The pixels of a PNG with 8 bits per channel and no interlacing, as Chromium writes them.
export function png(file) {
  const [width, height] = [file.readUInt32BE(16), file.readUInt32BE(20)]
  const channels = { 2: 3, 6: 4 }[file[25]]
  if (file.toString('latin1', 1, 4) !== 'PNG' || file[24] !== 8 || !channels || file[28]) throw Error('Unexpected kind of PNG')
  const parts = []
  let still = true
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    const kind = file.toString('latin1', at + 4, at + 8)
    if (kind === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)))
    if (kind === 'acTL') still = false
  }
  const data = inflateSync(Buffer.concat(parts))
  const row = width * channels
  const out = Buffer.alloc(row * height)
  const pixels = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++) {
    const filter = data[y * (row + 1)]
    for (let x = 0; x < row; x++) {
      const left = x < channels ? 0 : out[y * row + x - channels]
      const up = y ? out[(y - 1) * row + x] : 0
      const corner = y && x >= channels ? out[(y - 1) * row + x - channels] : 0
      const guess = left + up - corner
      const [a, b, c] = [left, up, corner].map(value => Math.abs(guess - value))
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner
      out[y * row + x] = data[y * (row + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter]
    }
    for (let x = 0; x < width; x++) out.copy(pixels, (y * width + x) * 3, y * row + x * channels, y * row + x * channels + 3)
  }
  return { width, height, still, pixels }
}

// What Orca reads from the headers of an MP4 before it plays one.
export function mp4(file) {
  const boxes = (from, to) => {
    const found = []
    for (let at = from; at + 8 <= to;) {
      let size = file.readUInt32BE(at), start = at + 8
      if (size === 1) [size, start] = [Number(file.readBigUInt64BE(at + 8)), at + 16]
      if (size === 0) size = to - at
      if (size < 8) throw Error('Broken MP4')
      found.push({ kind: file.toString('latin1', at + 4, at + 8), start, end: at + size })
      at += size
    }
    return found
  }
  const inside = (box, ...path) => path.reduce((from, kind) => boxes(from.start, from.end).find(box => box.kind === kind), box)
  const movie = inside({ start: 0, end: file.length }, 'moov')
  const time = box => {
    const long = file[box.start] === 1
    return (long ? Number(file.readBigUInt64BE(box.start + 24)) : file.readUInt32BE(box.start + 16)) / file.readUInt32BE(box.start + (long ? 20 : 12))
  }
  const tracks = boxes(movie.start, movie.end).filter(box => box.kind === 'trak').map(track => {
    const media = inside(track, 'mdia'), table = inside(media, 'minf', 'stbl')
    const entry = inside(table, 'stsd').start + 8
    return {
      kind: file.toString('latin1', inside(media, 'hdlr').start + 8, inside(media, 'hdlr').start + 12),
      codec: file.toString('latin1', entry + 4, entry + 8),
      width: file.readUInt16BE(entry + 32),
      height: file.readUInt16BE(entry + 34),
      frames: file.readUInt32BE(inside(table, 'stsz').start + 8)
    }
  })
  return { bytes: file.length, seconds: time(inside(movie, 'mvhd')), tracks }
}

const hex = value => '#' + value.toString(16).padStart(6, '0')

// Every color in some RGB pixels, as numbers. Give it the same `seen` again to add those of another frame.
export function colorsIn(pixels, seen = new Set()) {
  const known = flags.get(seen) ?? flags.set(seen, new Uint8Array(1 << 24)).get(seen)
  for (let i = 0; i < pixels.length; i += 3) {
    const color = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
    if (!known[color]) {
      known[color] = 1
      seen.add(color)
    }
  }
  return seen
}
// Asking a set about every pixel of a video takes minutes.
const flags = new WeakMap()

// The same colors through a terminal with this background and Background opacity.
export function behind(seen, background, opacity) {
  return new Set([...seen].map(color => parseInt(blend(background, opacity, hex(color)).slice(1), 16)))
}

// The terminal color that is hardest to read on any of these colors.
export function hardest(seen, terminal) {
  const inks = Object.entries(terminal).filter(([name]) => !/background|cursor|selection/i.test(name))
    .map(([ink, color]) => ({ ink, light: luminance(color) }))
  let worst = { ratio: Infinity }
  for (const color of seen) {
    const light = luminance(hex(color))
    for (const one of inks) {
      const ratio = (Math.max(light, one.light) + .05) / (Math.min(light, one.light) + .05)
      if (ratio < worst.ratio) worst = { ratio, ink: one.ink, on: hex(color) }
    }
  }
  return worst
}
