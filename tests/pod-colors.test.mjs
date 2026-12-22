import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { failedSign, roles } from '../plugins/pod/src/colors.ts'
import { colorBlind, contrast, distance } from './color.mjs'

const panel = readFileSync(new URL('../plugins/pod/src/panel.ts', import.meta.url), 'utf8')

const data = path => JSON.parse(readFileSync(new URL('../plugins/tide/' + path, import.meta.url), 'utf8'))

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

  // Pod's pictures show these too, because they are taken without Orca.
  test('Pod in ' + name + ' falls back to the colors of Tide when Orca sends no theme', () => {
    const rule = panel.split('\n').find(line => line.startsWith(name === 'deep' ? ':root{' : ':root.light{'))
    const colors = [...rule.matchAll(/var\(--orca-([a-z-]+),(#[0-9a-f]{6})\)/g)]
    assert.deepEqual(colors.map(match => match[1]), ['background', 'foreground', 'muted-foreground', 'border', 'accent'])
    for (const [, token, color] of colors) assert.equal(color, t['--' + token].toLowerCase(), token)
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
