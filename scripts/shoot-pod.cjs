// Render Pod's pictures from its own sources: node scripts/shoot-pod.cjs [folder]
// Without a folder they replace the ones in the repository.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { basename, dirname, join } = require('node:path')

const folder = process.argv[2]
const root = join(__dirname, '..')
const bundle = (contents) =>
  buildSync({
    stdin: { contents, resolveDir: join(root, 'plugins/pod/src') },
    bundle: true,
    write: false,
    // Pod's own settings extend a file that only the Orca CLI writes.
    tsconfigRaw: {}
  }).outputFiles[0].text
const panelCode = bundle("import './panel'")
const parts = bundle(`
  import { ocean } from './ocean'
  import { nicknames, rarity, traits } from './traits'
  import { water } from './water'
  import { whale } from './whale'
  Object.assign(window, { ocean, nicknames, rarity, traits, water, whale })`)

function save(path, data) {
  const target = folder ? join(folder, basename(path)) : join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, data)
  console.log(target, Math.round(data.length / 1024) + ' KB')
}

// The live ocean on the cover. Each half starts at a second when nothing crosses a name or a label.
// These seeds suit a loop: every companion is back in almost the same pose 5.8 seconds later.
const halves = [
  // Wider than its half of the cover, so the moon stays clear of the waiting orca.
  { width: 440, start: 63, cast: [[11017, 'waiting'], [8930, 'working'], [2861, 'working']] },
  { width: 400, start: 79, cast: [[5615, 'working'], [10976, 'done'], [5824, 'done']] }
]
const loop = 5.8

// Deep and Salt under a frame with the header and the labels. window.show moves both to a second.
async function stage(browser, deviceScaleFactor) {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor })
  const frame = readFileSync(join(root, 'assets/brand/artwork/pod-cover.svg'), 'base64')
  await page.setContent(`<style>
    body { margin: 0; overflow: hidden }
    canvas { position: absolute; top: 188px; height: 312px }
    canvas + canvas { left: 400px }
    img { position: absolute; width: 800px; height: 500px }
  </style>
  <canvas></canvas><canvas></canvas><img src="data:image/svg+xml;base64,${frame}">`)
  await page.addScriptTag({ content: parts })
  await page.evaluate(async (halves) => {
    const raf = window.requestAnimationFrame.bind(window)
    let paint
    window.requestAnimationFrame = (callback) => (paint = callback)
    window.orca = { on() {} }
    const clocks = []
    for (const [i, { width, start, cast }] of halves.entries()) {
      const canvas = document.querySelectorAll('canvas')[i]
      canvas.style.width = width + 'px'
      document.documentElement.classList.toggle('light', i === 1)
      const agents = cast.map(([seed, state], n) => ({
        key: String(n),
        seed,
        agent: 'Codex',
        title: 'Sample',
        state,
        since: 0
      }))
      const pod = window.ocean(canvas, () => {}, () => {})
      pod.update({ id: 'sample', name: 'Sample', agents }, window.nicknames(agents))
      pod.pause(false)
      // Pod reads its size and theme a moment later.
      await new Promise((resolve) => raf(() => raf(resolve)))
      // Step the animation by hand, so every run draws the same frames.
      const step = paint
      let now = 0
      clocks.push((second) => {
        while (now < start + second) step((now = Math.min(start + second, now + 0.05)) * 1000)
      })
    }
    window.show = (second) => clocks.forEach((play) => play(second))
  }, halves)
  return page
}

async function cover(browser) {
  const page = await stage(browser, 2)
  await page.evaluate(() => window.show(0))
  save('plugins/pod/images/cover.png', await page.screenshot())
}

// The cover in motion: 100 images of 60 ms. The last ones fade into the moments before the first,
// so the loop has no cut.
async function clip(browser) {
  const page = await stage(browser, 1)
  const images = await page.evaluate((loop) => {
    const count = 100
    const fade = 14
    const [deep, salt] = document.querySelectorAll('canvas')
    const frame = document.querySelector('img')
    const sheet = (height) => {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = height
      return canvas.getContext('2d', { alpha: false })
    }
    const seas = []
    for (let i = -fade; i < count; i++) {
      window.show((i * loop) / count)
      const c = sheet(312)
      c.drawImage(deep, 0, 0)
      c.drawImage(salt, 400, 0)
      c.drawImage(frame, 0, -188, 800, 500)
      seas.push(c)
    }
    const before = seas.splice(0, fade)
    return seas.map((c, i) => {
      const n = i - (count - fade)
      if (n >= 0) {
        c.globalAlpha = (n + 1) / (fade + 1)
        c.drawImage(before[n].canvas, 0, 0)
      }
      if (i) return c.canvas.toDataURL('image/webp', 0.6)
      // The header never changes, so only the first image contains it.
      const whole = sheet(500)
      whole.drawImage(frame, 0, 0, 800, 500)
      whole.drawImage(c.canvas, 0, 188)
      return whole.canvas.toDataURL('image/webp', 0.6)
    })
  }, loop)
  const stills = images.map((url) => Buffer.from(url.split(',')[1], 'base64'))
  save('assets/pod.webp', animate(stills, 800, 500, 60))
}

// Join WebP images into an animation that repeats forever. An image less tall sits at the bottom.
// The format: https://developers.google.com/speed/webp/docs/riff_container
function animate(stills, width, height, milliseconds) {
  const number = (value, bytes) => {
    const buffer = Buffer.alloc(bytes)
    buffer.writeUIntLE(value, 0, bytes)
    return buffer
  }
  const chunk = (name, ...data) => {
    const body = Buffer.concat(data)
    return Buffer.concat([Buffer.from(name), number(body.length, 4), body, Buffer.alloc(body.length % 2)])
  }
  const frames = stills.map((still) => {
    // Keep only the picture, without the color profile that Chromium adds before it.
    const image = still.subarray(still.indexOf('VP8 '))
    const w = image.readUInt16LE(14)
    const h = image.readUInt16LE(16)
    // Positions count in steps of two pixels, and the last byte means: replace what is below.
    const place = [0, (height - h) / 2, w - 1, h - 1, milliseconds].map((value) => number(value, 3))
    return chunk('ANMF', ...place, number(2, 1), image)
  })
  const canvas = chunk('VP8X', number(2, 4), number(width - 1, 3), number(height - 1, 3))
  return chunk('RIFF', Buffer.from('WEBP'), canvas, chunk('ANIM', number(0, 6)), ...frames)
}

// Made-up sessions. The agent and the session id decide how each companion looks.
const sample = {
  Mango: { agent: 'codex', sessionId: 'sample-14', title: 'Choose a date format' },
  Dango: { agent: 'gemini', sessionId: 'sample-11', title: 'Approve the database change' },
  Pudding: { agent: 'claude', sessionId: 'sample-127', title: 'Add a dark mode switch' },
  Muffin: { agent: 'claude', sessionId: 'sample-79', title: 'Write tests for the cart' },
  Sumi: { agent: 'codex', sessionId: 'sample-10', title: 'Speed up the search page' },
  Kelp: { agent: 'codex', sessionId: 'sample-34', title: 'Fix the login redirect' },
  Sunny: { agent: 'codex', sessionId: 'sample-3', title: 'Update the README' }
}

// The real panel with [name, state, minutes] for each agent, some seconds after it opened. `met` opens
// the logbook with these seeds, and `show` points at one of its cells.
async function panel(browser, cast, { light = false, choose, met, show, width = 360, height = 652, scale = 1, seconds }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
  // Pod remembers only where a page has a storage, and a blank one has none.
  await page.route('**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }))
  await page.goto('http://pod.test')
  const now = Date.parse('2026-01-01T09:00:00Z')
  await page.clock.install({ time: now - 1000 })
  await page.clock.pauseAt(now)
  const agents = cast.map(([name, state, minutes]) => ({
    ...sample[name],
    state,
    stateStartedAt: now - minutes * 60000
  }))
  await page.evaluate(
    ({ agents, light, met }) => {
      if (met) localStorage.setItem('logbook', JSON.stringify({ v: 1, met, shown: [] }))
      document.documentElement.classList.toggle('light', light)
      const workspace = { workspaceId: 'sample', displayName: 'sample-app', branch: 'main', terminals: [] }
      window.orca = {
        locale: 'en',
        on() {},
        host: { call: async (method) => (method === 'agents.list' ? { agents } : workspace) }
      }
    },
    { agents, light, met }
  )
  await page.addScriptTag({ content: panelCode })
  if (choose) await page.locator('.row', { hasText: sample[choose].title }).dispatchEvent('click')
  // Pod redraws the sea a moment after its size changes.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    return canvas.height === Math.round(canvas.clientHeight * devicePixelRatio)
  })
  await page.clock.runFor(seconds * 1000)
  if (met) await page.click('#book')
  // Without a cell to show, leave the pointer where nothing reacts to it.
  if (show) await page.hover(`[data-cell="${show}"]`)
  else await page.mouse.move(width / 2, 2)
  return page.screenshot()
}

async function preview(browser) {
  const cast = [['Mango', 'waiting', 1], ['Pudding', 'working', 4], ['Muffin', 'working', 12], ['Kelp', 'done', 26]]
  save('assets/pod-preview.png', await panel(browser, cast, { height: 900, seconds: 5.2 }))
}

// Two panels side by side on Pod's brand color.
async function pair(browser, path, ...panels) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  const shots = await Promise.all(
    panels.map(([cast, options]) => panel(browser, cast, { ...options, scale: 486 / (options.width ?? 360) }))
  )
  await page.setContent(`<style>
    body { margin: 0; height: 1000px; background: #82b8ff }
    body { display: flex; gap: 64px; align-items: center; justify-content: center }
    svg { position: absolute; inset: 0; z-index: -1 }
    img { width: 486px; border-radius: 22px }
  </style>
  <svg viewBox="0 0 1600 1000"><path fill="#3472bd" d="M0 820Q300 700 760 760T1600 690V1000H0Z"/></svg>
  ${shots.map((shot) => `<img src="data:image/png;base64,${shot.toString('base64')}">`).join('')}`)
  save(path, await page.screenshot())
}

function deep(browser) {
  const few = [['Mango', 'waiting', 1], ['Pudding', 'working', 4], ['Muffin', 'working', 12]]
  const many = [
    ...few,
    ['Dango', 'blocked', 3],
    ['Sumi', 'working', 15],
    ['Kelp', 'done', 26],
    ['Sunny', 'done', 40]
  ]
  return pair(browser, 'plugins/pod/images/panel-deep.png', [few, { seconds: 5.2 }], [many, { seconds: 4.5 }])
}

// The same workspace fourteen minutes apart.
function salt(browser) {
  const before = [['Pudding', 'working', 4], ['Muffin', 'working', 12], ['Kelp', 'done', 26]]
  const after = [['Muffin', 'waiting', 1], ['Pudding', 'done', 2], ['Kelp', 'done', 40]]
  const options = { light: true, choose: 'Pudding' }
  return pair(
    browser,
    'plugins/pod/images/panel-salt.png',
    [before, { ...options, seconds: 1.5 }],
    [after, { ...options, seconds: 4 }]
  )
}

// Two logbooks, one just begun and one almost full. Nobody has met the Legendary one, which stays a
// silhouette in every picture.
function logbooks(browser) {
  const begun = { Coral: 19, Kelp: 6, Cobalt: 34, Berry: 17, Cup: 24, Duck: 65 }
  const full = {
    ...begun,
    ...{ Amber: 0, Lagoon: 13, Iris: 9, Ink: 45, Sprout: 61, Cap: 60, Headphones: 5, Crown: 436, Pearl: 3148 }
  }
  // Wide and tall enough for the whole logbook, in the shape of the other pictures.
  const options = { width: 420, height: 761, seconds: 1 }
  return pair(
    browser,
    'plugins/pod/images/logbook.png',
    [[['Mango', 'waiting', 1], ['Pudding', 'working', 4]], { ...options, met: begun }],
    [[['Pudding', 'working', 4], ['Muffin', 'working', 12]], { ...options, light: true, met: full, show: 'Pearl' }]
  )
}

// How often each kind of orca comes up, counted from the code that picks them.
// The Legendary one stays a silhouette. Set this to false to show it.
const veiled = true
// One real orca of each kind, by its seed.
const finds = [
  { tier: 'Common', seed: 407, sign: 'Nothing on its head', color: '#d1e0e4', size: 54 },
  { tier: 'Uncommon', seed: 3466, sign: 'Cup, cap or sprout', color: '#75ded0', size: 62 },
  { tier: 'Rare', seed: 151, sign: 'Crown, duck or headphones', color: '#8fc4ff', size: 72 },
  { tier: 'Epic', seed: 10866, sign: 'Pearl or frost body', color: '#c3b2ff', size: 84 },
  { tier: 'Legendary', seed: 1233492, sign: 'Golden markings', color: '#efb953' }
]
async function rarities(browser) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.setContent(`<style>
    body { margin: 0; height: 1000px; background: #82b8ff; color: #fbf8ef; font-family: system-ui }
    body { display: flex; gap: 48px; align-items: center; justify-content: center }
    body > svg { position: absolute; inset: 0; z-index: -1 }
    section { position: relative; width: 660px; height: 880px; border-radius: 22px; overflow: hidden }
    canvas { position: absolute; width: 660px; height: 880px }
    h1 { position: absolute; left: 40px; top: 34px; margin: 0; font-size: 46px; line-height: 54px; font-weight: 700 }
    article { position: absolute; left: 320px; transform: translateY(-50%) }
    h2 { margin: 0; font-size: 22px; line-height: 26px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase }
    b { display: block; line-height: 1.08; font-weight: 800; letter-spacing: -.03em }
    p { margin: 0; font-size: 23px; line-height: 30px; font-weight: 500 }
    #best { left: 0; width: 100%; top: 34px; text-align: center; transform: none }
    #best h2 { font-size: 32px; line-height: 40px }
    #best b { font-size: 216px; line-height: 206px }
    #best p { position: absolute; top: 558px; width: 100%; font-size: 32px; line-height: 40px; font-weight: 600 }
    #best p + p { top: 790px; color: #efb953 }
  </style>
  <svg viewBox="0 0 1600 1000"><path fill="#3472bd" d="M0 820Q300 700 760 760T1600 690V1000H0Z"/></svg>
  <section><canvas width="660" height="880"></canvas><h1>New session,<br>new orca.</h1></section>
  <section><canvas width="660" height="880"></canvas></section>`)
  await page.addScriptTag({ content: parts })
  await page.evaluate(
    ({ finds, veiled }) => {
      const steps = 100000
      const count = {}
      for (let i = 0; i < steps; i++) {
        const tier = window.rarity((i * 1000) / steps)
        count[tier] = (count[tier] || 0) + 1
      }
      const [sea, abyss] = [...document.querySelectorAll('canvas')].map((c) => c.getContext('2d'))
      const sections = document.querySelectorAll('section')
      const add = (parent, tag, text, style = {}) => {
        const node = document.createElement(tag)
        node.textContent = text
        Object.assign(node.style, style)
        return parent.appendChild(node)
      }
      const draw = (c, pet, x, y, scale, beat) => {
        c.save()
        c.translate(x, y)
        c.scale(scale, scale)
        window.whale(c, pet, 0, beat, false, false)
        c.restore()
      }
      // At this second no star sits behind the title.
      window.water(sea, 660, 880, 178, 240, false)
      // Far below the surface.
      abyss.translate(0, -420)
      window.water(abyss, 660, 1300, 300, 79, false)
      abyss.setTransform(1, 0, 0, 1, 0, 0)

      finds.forEach(({ tier, seed, sign, color, size }, i) => {
        const pet = window.traits({ seed })
        if (pet.tier !== tier) throw Error('Seed ' + seed + ' is ' + pet.tier + ', not ' + tier)
        const share = +((100 * count[tier]) / steps).toFixed(3) + '%'
        if (tier !== 'Legendary') {
          const y = 274 + i * 162
          draw(sea, pet, 176, y, 1.75 + i * 0.13, i * 1.9)
          const row = add(sections[0], 'article', '', { top: y + 'px' })
          add(row, 'h2', tier, { color })
          add(row, 'b', share, { fontSize: size + 'px' })
          add(row, 'p', sign)
          return
        }
        const shade = abyss.createLinearGradient(0, 0, 0, 880)
        shade.addColorStop(0, '#080d11')
        shade.addColorStop(1, '#080d1199')
        abyss.fillStyle = shade
        abyss.fillRect(0, 0, 660, 880)
        const glow = abyss.createRadialGradient(330, 440, 40, 330, 440, 330)
        glow.addColorStop(0, color + '99')
        glow.addColorStop(1, color + '00')
        abyss.fillStyle = glow
        abyss.fillRect(0, 0, 660, 880)
        const paint = (fill) => {
          const canvas = document.createElement('canvas')
          canvas.width = 660
          canvas.height = 880
          const c = canvas.getContext('2d')
          draw(c, pet, 336, 462, 3.9, 0.4)
          if (fill) {
            c.globalCompositeOperation = 'source-in'
            c.fillStyle = fill
            c.fillRect(0, 0, 660, 880)
          }
          return canvas
        }
        const rim = paint(color)
        for (let a = 0; a < 48; a++) {
          abyss.drawImage(rim, Math.cos((a * Math.PI) / 24) * 5, Math.sin((a * Math.PI) / 24) * 5)
        }
        abyss.drawImage(paint(veiled && '#080d11'), 0, 0)

        // A shoal with one golden fish for every so many others.
        const every = Math.round(steps / count[tier])
        const columns = 50
        const golden = Math.round(every * 0.63)
        for (let n = 0; n < every; n++) {
          const x = 36 + (n % columns) * 12
          const y = 668 + Math.floor(n / columns) * 12 + Math.sin(x / 70) * 7
          abyss.fillStyle = n === golden ? color : '#85b5cb80'
          abyss.beginPath()
          abyss.arc(x, y, n === golden ? 8 : 3, 0, Math.PI * 2)
          abyss.fill()
        }
        const best = add(sections[1], 'article', '')
        best.id = 'best'
        add(best, 'h2', tier, { color })
        add(best, 'b', share, { color })
        add(best, 'p', sign + (veiled ? '. No spoilers.' : ''))
        add(best, 'p', '1 in ' + every)
      })
    },
    { finds, veiled }
  )
  save('plugins/pod/images/rarity.png', await page.screenshot())
}

// A contact sheet of sixteen companions, eight for each theme.
async function school(browser) {
  const page = await browser.newPage({ viewport: { width: 880, height: 680 } })
  await page.setContent('<body style="margin:0"><canvas width="880" height="680"></canvas>')
  await page.addScriptTag({ content: parts })
  await page.evaluate(() => {
    const c = document.querySelector('canvas').getContext('2d')
    c.fillStyle = '#284965'
    c.fillRect(0, 0, 880, 340)
    c.fillStyle = '#b1e8dc'
    c.fillRect(0, 340, 880, 340)
    c.textAlign = 'center'
    const seeds = [1, 11, 5, 92, 37, 19, 8, 58, 14, 10, 13, 121, 35, 15, 618, 459]
    seeds.forEach((seed, i) => {
      const x = (i % 4) * 220
      const y = Math.floor(i / 4) * 170
      const pet = window.traits({ agent: 'Codex', seed })
      const light = i >= 8
      c.save()
      c.translate(x + 116, y + 69)
      c.scale(1.19, 1.19)
      window.whale(c, pet, 0, i * 0.71, false, light)
      c.restore()
      c.fillStyle = light ? '#10161c' : '#fbf8ef'
      c.font = 'bold 16px system-ui'
      c.fillText(pet.name, x + 110, y + 133)
      c.fillStyle = light ? '#29495e' : '#dbe9f7'
      c.font = '12px system-ui'
      const detail = pet.accessory === 'None' ? pet.pattern : pet.accessory
      c.fillText(pet.coat.name + ' · ' + detail, x + 110, y + 152)
    })
  })
  save('assets/pod-school.png', await page.screenshot())
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  try {
    await Promise.all([cover, clip, deep, rarities, logbooks, salt, preview, school].map((shoot) => shoot(browser)))
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
