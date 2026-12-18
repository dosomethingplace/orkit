// Run with Playwright, Chromium and esbuild available. No Orca workspace or agent is contacted.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const { join } = require('node:path')
const root = process.argv[2] || 'plugins/pod'
const code = buildSync({ entryPoints: [join(root, 'src/panel.ts')], bundle: true, write: false })
  .outputFiles[0].text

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
      window.orca = {
        on: (_, cb) => (window.theme = cb),
        plugin: {
          on: (_, cb) => (window.refresh = cb),
          request: async (name, input) => {
            if (name === 'pod.board') return structuredClone(window.board)
            window.calls.push([name, input])
            if (name === 'pod.history')
              return [
                {
                  sessionId: 'old',
                  agent: 'codex',
                  title: 'Refine sidebar',
                  running: false,
                  updatedAt: Date.now()
                }
              ]
            return { started: false }
          }
        }
      }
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
    await click('[data-key="2"]')
    assert.equal(await page.textContent('#detail strong'), 'Refine the sidebar')
    assert.ok((await page.textContent('#identity')).includes(roster[1]))
    assert.ok((await page.textContent('#traits')).length > 0)
    await page.evaluate(() => {
      document.documentElement.className = 'light'
      window.theme()
    })
    await shot('day')
    await click('#new')
    await page.fill('textarea', 'First task')
    await page.evaluate(async () => {
      window.board.id = 'two'
      window.board.agents[2].state = 'done'
      await window.refresh()
    })
    assert.equal(await page.isVisible('form'), false)
    assert.deepEqual(await page.locator('h2').allTextContents(), [
      'Needs attention1',
      'Working1',
      'Completed1'
    ])
    await click('#new')
    assert.equal(await page.inputValue('textarea'), '')
    await page.selectOption('select', 'gemini')
    await page.fill('textarea', 'Check')
    const calls = () => page.evaluate(() => window.calls)
    assert.deepEqual(await calls(), [])
    await click('form button')
    assert.deepEqual(await calls(), [['pod.start', { id: 'two', agent: 'gemini', prompt: 'Check' }]])
    await click('#history')
    assert.deepEqual((await calls()).slice(1), [['pod.history', { id: 'two' }]])
    await click('#recent button')
    assert.deepEqual((await calls())[2], ['pod.resume', { id: 'two', agent: 'codex', sessionId: 'old' }])
    assert.equal(await page.textContent('#message'), 'Session already running.')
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
      window.board = null
      await window.refresh()
    })
    assert.equal(await page.isVisible('#new'), false)
    // Render a contact sheet of the real sprites with reproducible example seeds.
    if (process.env.POD_SHOTS) {
      const sheet = await browser.newPage({ viewport: { width: 880, height: 680 } })
      const draw = buildSync({
        stdin: {
          contents: `
        import {makeSprite} from './src/sprite'
        import {traits} from './src/traits'
        const canvas=document.createElement('canvas')
        canvas.width=880;canvas.height=680
        document.body.style.margin='0'
        document.body.append(canvas)
        const c=canvas.getContext('2d')
        const g=c.createLinearGradient(0,0,0,680)
        g.addColorStop(0,'#23648c');g.addColorStop(1,'#10193b')
        c.fillStyle=g;c.fillRect(0,0,880,680)
        c.imageSmoothingEnabled=false
        c.textAlign='center'
        const seeds=[1,11,5,92,37,4,8,13,14,10,58,121,35,15,618,459]
        seeds.forEach((seed,i)=>{
          const x=i%4*220,y=Math.floor(i/4)*170
          const p=traits({agent:'Codex',seed})
          const u=p.body==='Baby'?3:4
          c.drawImage(makeSprite(p,i%6,false),x+110-u*26,y+72-u*23,52*u,40*u)
          c.fillStyle='#f4fff8';c.font='bold 16px monospace'
          c.fillText(p.name,x+110,y+133)
          c.fillStyle='#bddefd';c.font='12px monospace'
          c.fillText(p.mood+' · '+p.accessory,x+110,y+152)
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
