import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import render from '../scripts/render-tide.cjs'
import { behind, colorsIn, hardest, mp4, png } from './water.mjs'

const { colors: inksOf, night, paint, seconds, start, video } = render

const file = path => readFileSync(new URL('../plugins/tide/' + path, import.meta.url))
const data = path => JSON.parse(file(path))
// Written by scripts/render-tide.cjs together with the pictures and videos.
const record = JSON.parse(readFileSync(new URL('./fixtures/tide-water.json', import.meta.url)))

for (const [name, mode] of [['Deep', 'dark'], ['Salt', 'light']]) {
  const { tokens, background } = data('themes/' + mode + '.json')
  const { terminal } = data('terminal/' + mode + '.json')
  const picture = file(background.path)
  const still = png(picture)

  // https://github.com/stablyai/orca/blob/v1.4.318/docs/reference/plugin-themes.md#background-image
  test('The water of ' + name + ' is a picture and a video that Orca accepts', () => {
    assert.equal(background.opacity, 1, 'the picture itself is quiet enough')
    assert.ok(picture.length <= 2 * 1024 * 1024, 'picture of ' + picture.length + ' bytes')
    assert.ok(still.still, 'the picture may not move')
    // The video fades in over the picture, so both have the same shape.
    assert.deepEqual([still.width, still.height], [1920, 1200])

    const { bytes, seconds: length, tracks } = mp4(file(background.videoPath))
    assert.equal(tracks.length, 1, 'one track, without sound')
    const [{ kind, codec, width, height, frames }] = tracks
    assert.equal(kind, 'vide')
    // The only codec that Orca found decoded in hardware everywhere.
    assert.equal(codec, 'avc1')
    assert.ok(bytes <= 8 * 1024 * 1024, bytes + ' bytes')
    // One night. Orca refuses more.
    assert.equal(length, 60)
    assert.ok(width >= 640 && height >= 360 && width * height <= 2304000, width + '×' + height)
    assert.equal(width / height, still.width / still.height)
    // Every frame repaints the window.
    assert.ok(frames / length <= 20, frames / length + ' frames a second')
    assert.deepEqual([width, height, frames], [video.width, video.height, seconds * video.fps], 'run node scripts/render-tide.cjs')
  })

  // The video needs a decoder, so scripts/render-tide.cjs checks its frames when it makes them.
  test('Every terminal color is legible on the water of ' + name + ' itself', () => {
    const seen = colorsIn(still.pixels)
    for (const colors of [seen, behind(seen, terminal.background, 0.3)]) {
      const { ratio, ink, on } = hardest(colors, terminal)
      assert.ok(ratio >= 4.5, ink + ' on ' + on + ' = ' + ratio.toFixed(2))
    }
  })

  // The hash below ties these numbers to the video they were measured on.
  test('The whole night of ' + name + ' was measured as legible, without a jump', () => {
    const { frames, hardest: bare, hardestInTerminal, usualStep, loopStep, pictureToVideo } = record[mode].measured
    assert.equal(frames, seconds * video.fps)
    for (const { ratio, ink, on } of [bare, hardestInTerminal]) assert.ok(ratio >= 4.5, ink + ' on ' + on + ' = ' + ratio)
    for (const kind of ['most', 'average']) assert.ok(loopStep[kind] <= usualStep[kind], 'the loop shows')
    assert.ok(pictureToVideo.most <= usualStep.most && pictureToVideo.average < 1, 'the video does not start with the picture')
  })

  test('The water of ' + name + ' was drawn with the colors that the theme has now', () => {
    const { colors, picture: drawn, video } = record[mode]
    const again = 'run node scripts/render-tide.cjs'
    assert.ok(Object.keys(colors).length, again)
    for (const [token, color] of Object.entries(colors)) assert.equal(color, tokens[token], token + ' has changed, ' + again)
    const hash = path => createHash('sha256').update(file(path)).digest('hex')
    assert.equal(hash(background.path), drawn, background.path + ' is not the picture drawn for ' + name)
    assert.equal(hash(background.videoPath), video, background.videoPath + ' is not the video drawn for ' + name)
  })

  test('The sky of ' + name + ' in the picture has the color of the theme', () => {
    const sky = tokens[mode === 'dark' ? '--sidebar' : '--background']
    assert.equal('#' + still.pixels.toString('hex', 0, 3).toUpperCase(), sky, 'run node scripts/render-tide.cjs')
  })
}

// What paint() does to a canvas, as a list, so that the drawing can be compared without a browser.
function strokes(mode, time) {
  const list = []
  const canvas = new Proxy({}, {
    get: (_, name) => (...values) => list.push([name, ...values]),
    set: (_, name, value) => list.push([name, value])
  })
  globalThis.night = night
  try {
    paint(canvas, inksOf(mode), time, seconds)
  } finally {
    delete globalThis.night
  }
  return list
}
// The largest difference between two drawings, or infinity when they are not made of the same shapes.
function apart(one, two) {
  if (one.length !== two.length) return Infinity
  return Math.max(...one.flatMap((stroke, i) => stroke.map((value, j) =>
    typeof value === 'number' ? Math.abs(value - two[i][j]) : value === two[i][j] ? 0 : Infinity)))
}

for (const mode of ['dark', 'light']) {
  test('The drawing in ' + mode + ' is the same after a minute and moves smoothly across the end', () => {
    for (const time of [0, start, 30]) assert.ok(apart(strokes(mode, time), strokes(mode, time + seconds)) < 1e-6, 'second ' + time)
    // The sky glows where the moon is, and below the sea the moon goes back to the left. That may not show.
    const alpha = time => {
      const list = strokes(mode, time)
      const at = list.findIndex(([kind]) => kind === 'ellipse')
      return list[at + 1][1]
    }
    assert.equal(alpha(seconds - 0.001), 0)
    assert.equal(alpha(0), 0)
  })
}

test('The moon rises from the sea and sinks back into it once in a night', () => {
  const out = Array.from({ length: seconds * 10 }, (_, i) => night(i / 10, seconds).out)
  assert.equal(out[0], 0)
  assert.ok(night(30, seconds).high > 0.95, 'highest in the middle of the night')
  const rises = out.filter((now, i) => now > 0 && !out[(i || out.length) - 1])
  assert.equal(rises.length, 1)
  const away = out.filter(now => now === 0).length / 10
  assert.ok(away > 5 && away < 15, away + ' seconds without a moon')
})

// The share of the moon that shows, with the picture as Orca lays it: as large as the window, from the bottom.
function shows([width, height], [left, top, right, bottom], time) {
  const { moon, sea } = night(time, seconds)
  const scale = Math.max(width / 1920, height / 1200)
  let inside = 0, all = 0
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
    if (i * i + j * j > 400) continue
    all++
    const y = moon.y + (j * moon.r) / 20
    const [across, down] = [width / 2 + (moon.x + (i * moon.r) / 20 - 960) * scale, height + (y - 1200) * scale]
    if (y < sea && across > left && across < right && down > top && down < bottom) inside++
  }
  return inside / all
}
// Where Orca 1.4.323 puts the terminal, with both sidebars open.
const windows = {
  'the whole of 1440×900': [[1440, 900], [281, 63, 1090, 891], 45],
  'the whole of 1920×1080': [[1920, 1080], [280, 65, 1570, 1070], 45],
  'the lower half of 1440×900': [[1440, 900], [281, 507, 1090, 891], 24],
  'the lower half of 1920×1080': [[1920, 1080], [280, 596, 1570, 1070], 21],
  'the whole of 1000×900': [[1000, 900], [284, 65, 646, 881], 43, 0.5]
}
for (const [name, [size, terminal, least, still = 0.9]] of Object.entries(windows)) {
  test('A terminal in ' + name + ' shows the moon of the still picture, and at least ' + least + ' seconds of moon a minute', () => {
    assert.ok(shows(size, terminal, start) > still, 'the picture shows ' + shows(size, terminal, start).toFixed(2) + ' of the moon')
    const visible = Array.from({ length: seconds * 4 }, (_, i) => shows(size, terminal, i / 4)).filter(share => share > 0.02).length / 4
    assert.ok(visible >= least, visible + ' seconds')
  })
}
