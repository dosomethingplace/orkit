import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rarity } from '../plugins/pod/src/traits.ts'

const plugins = new URL('../plugins/', import.meta.url)

// The width, the height and the names of the chunks in a PNG.
function png(data) {
  assert.equal(data.toString('latin1', 1, 4), 'PNG')
  const chunks = []
  for (let at = 8; at < data.length; at += 12 + data.readUInt32BE(at)) chunks.push(data.toString('latin1', at + 4, at + 8))
  return { size: [data.readUInt32BE(16), data.readUInt32BE(20)], chunks }
}

for (const [name, count] of Object.entries({ tide: 2, marks: 2, pod: 4 })) {
  test(name + ' has a cover and ' + count + ' screenshots that fit the listing page', () => {
    const folder = new URL(name + '/', plugins)
    const { cover, screenshots = [] } = JSON.parse(readFileSync(new URL('orca-plugin.json', folder), 'utf8'))
    assert.equal(screenshots.length, count)
    for (const { path, alt } of [cover, ...screenshots]) {
      const { size, chunks } = png(readFileSync(new URL(path, folder)))
      assert.deepEqual(size, [1600, 1000], path)
      assert.ok(alt, path + ' needs a description')
      // Orca refuses to install a plugin with a longer one.
      assert.ok(alt.length <= 160, path + ' has a description of ' + alt.length + ' characters')
      // Text, camera data and display profiles can name the person or the computer.
      for (const chunk of ['tEXt', 'zTXt', 'iTXt', 'eXIf', 'iCCP']) assert.ok(!chunks.includes(chunk), path + ' contains ' + chunk)
    }
    // Orca also refuses a caption of more than 120.
    for (const { path, caption } of screenshots) assert.ok(caption && caption.length <= 120, path + ' needs a caption of at most 120 characters')
  })
}

test('the description of Pod’s rarity picture gives the odds that Pod uses', () => {
  const { screenshots } = JSON.parse(readFileSync(new URL('pod/orca-plugin.json', plugins), 'utf8'))
  const { alt } = screenshots.find(({ path }) => path === 'images/rarity.png')
  const written = Object.fromEntries([...alt.matchAll(/(\w+) ([\d.]+)%/g)].map(([, tier, share]) => [tier, Number(share)]))
  const steps = 100000
  const counts = {}
  for (let i = 0; i < steps; i++) {
    const tier = rarity((i * 1000) / steps)
    counts[tier] = (counts[tier] || 0) + 1
  }
  const actual = Object.fromEntries(Object.entries(counts).map(([tier, count]) => [tier, (count * 100) / steps]))
  assert.deepEqual(written, actual)
})
