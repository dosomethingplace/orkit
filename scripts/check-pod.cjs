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
          { key: '1', title: 'Review the release plan', agent: 'Claude Code', state: 'waiting' },
          { key: '2', title: 'Refine the sidebar', agent: 'Codex', state: 'working' },
          { key: '3', title: 'Check icon contrast', agent: 'Gemini', state: 'working' }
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
