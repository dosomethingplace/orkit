// Run with Playwright, Chromium and esbuild available. No Orca workspace or agent is contacted.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const { join } = require('node:path')
const root = process.argv[2] || 'plugins/pod'
const code = buildSync({ entryPoints: [join(root, 'src/panel.ts')], bundle: true, write: false })
  .outputFiles[0].text

// Use the same panel renderer and session seeds for the two halves of the cover.
async function renderCover(browser, output) {
  const header = require('node:fs').readFileSync(
    join(__dirname, '../assets/brand/artwork/pod-cover.svg'),
    'utf8'
  )
  const bundle = buildSync({
    stdin: {
      contents: "import {ocean} from './src/ocean'; window.ocean = ocean",
      resolveDir: require('node:path').resolve(root)
    },
    bundle: true,
    write: false
  }).outputFiles[0].text
  const page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 2 })
  await page.setContent(`<style>
    * { margin: 0 }
    header { height: 188px; overflow: hidden }
    svg { width: 800px; height: 500px }
    main { display: flex }
    section { position: relative }
    b { position: absolute; top: 16px; left: 39px; font: 700 25px Arial; color: #fbf8ef }
    section + section b { color: #10161c }
    canvas { display: block; width: 400px; height: 312px }
  </style>
  <header>${header}</header>
  <main><section><canvas></canvas><b>Deep</b></section><section><canvas></canvas><b>Salt</b></section></main>`)
  await page.addScriptTag({ content: bundle })
  await page.evaluate(async () => {
    const raf = window.requestAnimationFrame.bind(window)
    window.orca = { on: () => {} }
    // Step the animation clock manually after the canvas has received its initial size.
    for (const [index, canvas] of [...document.querySelectorAll('canvas')].entries()) {
      const light = index === 1
      document.documentElement.classList.toggle('light', light)
      let frame
      window.requestAnimationFrame = (callback) => {
        frame = callback
        return 1
      }
      const noop = () => {}
      const pod = window.ocean(canvas, noop, noop, noop)
      const seeds = light ? [1, 37] : [19, 8, 11]
      const states = light ? ['working', 'done'] : ['waiting', 'working', 'done']
      const agents = seeds.map((seed, i) => ({
        key: String(seed),
        seed,
        agent: 'Codex',
        title: 'Sample',
        state: states[i],
        since: 0
      }))
      pod.update({ id: 'preview', name: 'Orkit', agents })
      pod.pause(false)
      await new Promise((resolve) => raf(() => raf(resolve)))
      for (let n = 1; n <= (light ? 110 : 42); n++) frame((n * 1000) / 30)
    }
    window.requestAnimationFrame = raf
  })
  await page.screenshot({ path: join(output, 'pod-cover.png') })
  await page.close()
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    page.setDefaultTimeout(2500)
    await page.evaluate(() => {
      window.calls = []
      window.board = {
        id: 'one',
        name: 'Orkit',
        agents: [
          { key: '1', title: 'Review the release plan', agent: 'Codex', seed: 13, state: 'waiting' },
          { key: '2', title: 'Refine the sidebar', agent: 'Codex', state: 'working' },
          { key: '3', title: 'Check icon contrast', agent: 'Codex', state: 'working' }
        ].map((a, i) => ({ ...a, since: Date.now() - (i + 1) * 62000 }))
      }
      const events = {}
      window.refresh = () => events['workspace.changed']()
      window.orca = {
        on: (name, cb) => {
          events[name] = cb
          if (name === 'theme') window.theme = cb
        },
        host: {
          call: async (method, params) => {
            if (method === 'workspace.readContext')
              return (
                window.board && {
                  workspaceId: window.board.id,
                  displayName: window.board.name,
                  terminals: [],
                  branch: 'main'
                }
              )
            if (method === 'agents.list' && params.workspaceId === window.board.id)
              return {
                agents: window.board.agents.map((a) => ({
                  ...a,
                  terminalId: a.key,
                  agent: a.agent.toLowerCase(),
                  stateStartedAt: a.since
                }))
              }
            window.calls.push(method)
            throw Error('Unexpected host call ' + method)
          }
        }
      }
      window.statusChange = () =>
        events['agent.status.changed']({ workspaceId: 'two', state: 'done', terminalId: '3' })
    })
    await page.addScriptTag({ content: code })
    const click = (selector) => page.click(selector)
    await page.waitForSelector('.row')
    const shot = async (name) => {
      if (process.env.POD_SHOTS)
        await page.screenshot({ path: join(process.env.POD_SHOTS, name + '.png') })
    }
    await page.waitForTimeout(380)
    await shot('night')
    const liveFrame = await page.evaluate(() => document.querySelector('canvas').toDataURL())
    await page.waitForTimeout(180)
    assert.ok(
      await page.evaluate((old) => document.querySelector('canvas').toDataURL() !== old, liveFrame),
      'swimming scene should animate'
    )
    const roster = await page.locator('.meta b').allTextContents()
    assert.equal(new Set(roster).size, 3)
    await page.evaluate(async () => {
      window.board.agents.reverse()
      await window.refresh()
    })
    assert.deepEqual(await page.locator('.meta b').allTextContents(), [roster[0], roster[2], roster[1]])
    await page.evaluate(async () => {
      window.board.agents.reverse()
      await window.refresh()
    })
    await click('#motion')
    const snapshot = () => page.evaluate(() => document.querySelector('canvas').toDataURL())
    const still = await snapshot()
    await page.waitForTimeout(120)
    assert.equal((await snapshot()) === still, true)
    const rect = await page.locator('canvas').boundingBox()
    await page.mouse.click(rect.x + rect.width / 2, rect.y + Math.min(158, rect.height * 0.225) + 12)
    assert.equal(await page.textContent('#detail strong'), 'Review the release plan')
    await click('[data-key="terminal:2"]')
    assert.equal(await page.textContent('#detail strong'), 'Refine the sidebar')
    assert.ok((await page.textContent('#identity')).includes(roster[1]))
    assert.ok((await page.textContent('#traits')).length > 0)
    await page.evaluate(() => {
      document.documentElement.className = 'light'
      window.theme()
    })
    await shot('day')
    await page.evaluate(async () => {
      const original = window.board.agents
      window.board.agents = ['codex', 'claude', 'gemini', 'other'].map((agent, i) => ({
        ...original[1],
        agent,
        key: 'pet' + i
      }))
      await window.refresh()
      window.board.agents = original
      await window.refresh()
    })
    assert.equal(await page.locator('form,textarea,select,#actions,#history,#new').count(), 0)
    assert.equal(await page.locator('main button:not(.row)').count(), 0)
    await click('#refresh')
    await page.evaluate(async () => {
      window.board.id = 'two'
      await window.refresh()
      window.board.agents[2].state = 'done'
      await window.statusChange()
    })
    assert.equal(await page.isVisible('#detail'), false)
    assert.deepEqual(await page.locator('h2').allTextContents(), [
      'Needs attention1',
      'Working1',
      'Completed1'
    ])
    await click('#motion')
    await page.evaluate(async () => {
      window.board.agents.splice(1)
      await window.refresh()
    })
    await page.setViewportSize({ width: 290, height: 1080 })
    await page.waitForTimeout(160)
    await shot('tall')
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    await page.evaluate(async () => {
      window.board.agents = []
      await window.refresh()
    })
    assert.match(await page.textContent('#list'), /No agents/)
    await page.evaluate(async () => {
      window.board.id = 'solo'
      window.board.agents = [
        { key: 'solo', title: 'Review changes', agent: 'Codex', state: 'working', since: Date.now() }
      ]
      await window.refresh()
    })
    await page.waitForTimeout(160)
    await shot('solo')
    assert.match(await page.textContent('#list'), /Review changes/)
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    await page.evaluate(async () => {
      window.board.id = 'rest'
      window.board.agents = ['Check icons', 'Review colors', 'Update docs'].map((title, i) => ({
        key: String(i),
        title,
        agent: 'Codex',
        state: 'done',
        since: Date.now()
      }))
      await window.refresh()
    })
    await page.waitForTimeout(150)
    await shot('rest')
    const sea = await page.locator('canvas').boundingBox()
    const x = sea.x + 40,
      y = sea.y + (158 + sea.height * 0.91) / 2
    await page.mouse.move(x, y)
    assert.equal(await page.textContent('#detail strong'), 'Review colors')
    assert.equal(await page.isVisible('#detail'), true)
    await page.mouse.click(x, y)
    await page.mouse.move(x + 160, y)
    assert.equal(await page.getAttribute('[data-key="terminal:1"]', 'aria-pressed'), 'true')
    await shot('awake')
    await page.mouse.click(x + 160, y)
    await page.evaluate(async () => {
      window.board.agents[1].state = 'working'
      await window.refresh()
    })
    await page.waitForTimeout(260)
    await shot('burst')
    await page.evaluate(async () => {
      window.board = null
      await window.refresh()
    })
    assert.deepEqual(await page.evaluate(() => window.calls), [])
    assert.match(await page.textContent('#list'), /Open a workspace/)
    // Render a contact sheet of the real companions with reproducible example seeds.
    if (process.env.POD_SHOTS) {
      await renderCover(browser, process.env.POD_SHOTS)
      const sheet = await browser.newPage({ viewport: { width: 880, height: 680 } })
      const draw = buildSync({
        stdin: {
          contents: `
        import {whale} from './src/whale'
        import {traits} from './src/traits'
        const canvas=document.createElement('canvas')
        canvas.width=880;canvas.height=680
        document.body.style.margin='0'
        document.body.append(canvas)
        const c=canvas.getContext('2d')
        c.fillStyle='#284965';c.fillRect(0,0,880,340)
        c.fillStyle='#b1e8dc';c.fillRect(0,340,880,340)
        c.textAlign='center'
        const seeds=[1,11,5,92,37,19,8,58,14,10,13,121,35,15,618,459]
        seeds.forEach((seed,i)=>{
          const x=i%4*220,y=Math.floor(i/4)*170
          const p=traits({agent:'Codex',seed})
          const light=i>=8
          c.save()
          c.translate(x+116,y+69)
          c.scale(1.19,1.19)
          whale(c,p,0,i*.71,false,light)
          c.restore()
          c.fillStyle=light?'#10161c':'#fbf8ef';c.font='bold 16px system-ui'
          c.fillText(p.name,x+110,y+133)
          c.fillStyle=light?'#29495e':'#dbe9f7';c.font='12px system-ui'
          c.fillText(p.coat.name+' · '+(p.accessory==='None'?p.pattern:p.accessory),x+110,y+152)
        })
      `,
          resolveDir: require('node:path').resolve(root)
        },
        bundle: true,
        write: false
      }).outputFiles[0].text
      await sheet.addScriptTag({ content: draw })
      await sheet.screenshot({ path: join(process.env.POD_SHOTS, 'school.png') })
    }
    assert.deepEqual(errors, [])
    console.log('Browser interactions passed')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
