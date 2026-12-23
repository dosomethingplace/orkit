import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { colorsIn, hardest, mp4, png } from './water.mjs'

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

    const { bytes, seconds, tracks } = mp4(file(background.videoPath))
    assert.equal(tracks.length, 1, 'one track, without sound')
    const [{ kind, codec, width, height, frames }] = tracks
    assert.equal(kind, 'vide')
    // The only codec that Orca found decoded in hardware everywhere.
    assert.equal(codec, 'avc1')
    assert.ok(bytes <= 8 * 1024 * 1024, bytes + ' bytes')
    assert.ok(seconds <= 60, seconds + ' seconds')
    assert.ok(width >= 640 && height >= 360 && width * height <= 2304000, width + '×' + height)
    assert.equal(width / height, still.width / still.height)
    // Every frame repaints the window.
    assert.ok(frames / seconds <= 20, frames / seconds + ' frames a second')
  })

  // The video needs a decoder, so scripts/render-tide.cjs checks its frames when it makes them.
  test('Every terminal color is legible on the water of ' + name + ' itself', () => {
    const { ratio, ink, on } = hardest(colorsIn(still.pixels), terminal)
    assert.ok(ratio >= 4.5, ink + ' on ' + on + ' = ' + ratio.toFixed(2))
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
