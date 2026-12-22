import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { failedSign, roles } from '../plugins/pod/src/colors.ts'

const data = path => JSON.parse(readFileSync(new URL('../plugins/tide/' + path, import.meta.url), 'utf8'))
const mix = (rows, color) => rows.map(row => row.reduce((sum, weight, i) => sum + weight * color[i], 0))

function linear(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i)
  return hex.slice(1).match(/../g).map(byte => {
    const value = parseInt(byte, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
}

function contrast(one, two) {
  const [dark, light] = [one, two].map(hex => mix([[.2126, .7152, .0722]], linear(hex))[0]).sort((a, b) => a - b)
  return (light + .05) / (dark + .05)
}

// The same formula and matrices as in appearance.test.mjs: Machado, Oliveira and Fernandes (2009) at
// full severity, then the OKLab distance times 100.
const colorBlind = {
  protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]]
}

function distance(one, two, vision) {
  const [a, b] = [one, two].map(hex => {
    const seen = mix(colorBlind[vision], linear(hex)).map(value => Math.min(1, Math.max(0, value)))
    const cones = mix([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566],
      [.0883024619, .2817188376, .6299787005]], seen).map(Math.cbrt)
    return mix([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099],
      [.0259040371, .7827717662, -.8086757660]], cones)
  })
  return 100 * Math.hypot(...a.map((value, i) => value - b[i]))
}

for (const [name, mode] of [['deep', 'dark'], ['salt', 'light']]) {
  const t = data('themes/' + mode + '.json').tokens
  const ansi = data('terminal/' + mode + '.json').terminal
  const { attention, failed, working, done, focus } = roles[name]

  test('Pod in ' + name + ' uses the colors of Tide', () => {
    const same = (color, tide, role) => assert.equal(color.toLowerCase(), tide.toLowerCase(), role)
    same(attention, t['--chart-1'], 'attention')
    same(failed, t['--git-decoration-deleted'], 'failed')
    same(failed, ansi.red, 'failed, in the terminal')
    same(working, t['--chart-4'], 'working')
    same(working, ansi.blue, 'working, in the terminal')
    same(done, t['--chart-2'], 'done')
    same(done, ansi.cyan, 'done, in the terminal')
    same(focus, t['--ring'], 'focus')
  })

  test('Pod in ' + name + ' keeps its states apart for red-green color blindness', () => {
    const states = Object.entries({ attention, failed, working, done })
    for (const vision of Object.keys(colorBlind))
      states.forEach(([one, a], i) => states.slice(i + 1).forEach(([two, b]) => {
        const gap = distance(a, b, vision)
        assert.ok(gap >= 5, one + ' and ' + two + ' with ' + vision + ' = ' + gap.toFixed(1))
      }))
  })

  test('Pod in ' + name + ' stays legible, and the focus stays visible', () => {
    const enough = (ink, paper, least, what) => {
      const ratio = contrast(ink, paper)
      assert.ok(ratio >= least, what + ' = ' + ratio.toFixed(2))
    }
    for (const [state, color] of Object.entries({ attention, failed, working, done }))
      enough(color, t['--background'], 4.5, state)
    enough(failedSign[name], failed, 4.5, 'the sign of a failure')
    enough(focus, t['--background'], 3, 'focus')
    // A row under the pointer, or a chosen one.
    enough(focus, t['--accent'], 3, 'focus on a chosen row')
  })
}
