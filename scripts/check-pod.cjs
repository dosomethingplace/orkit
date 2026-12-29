// Check the Pod panel in Chromium against a stand-in for Orca. No workspace or agent is contacted.
// Pass a folder to check another copy of Pod, such as an earlier version.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { after, before, describe, test } = require('node:test')

const pod = process.argv[2] || join(__dirname, '../plugins/pod')
const code = buildSync({
  entryPoints: [join(pod, 'src/panel.ts')],
  bundle: true,
  write: false,
  // Pod's own settings extend a file that only the Orca CLI writes.
  tsconfigRaw: {}
}).outputFiles[0].text
// One browser per system setting for motion. Playwright stops emulating a setting while it closes a page.
// A panel that is still there takes that for a change of the system, which rightly ends a person's choice.
// With the same setting in the browser itself, closing a page changes nothing.
let browsers
before(async () => {
  const launch = (setting) =>
    chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--force-prefers-' + setting] })
  const [full, reduced] = await Promise.all([launch('no-reduced-motion'), launch('reduced-motion')])
  browsers = { full, reduced }
})
after(() => Promise.all(Object.values(browsers ?? {}).map((browser) => browser.close())))

// Runs in the page. Answers like Orca 1.4.313, including the parts that are easy to get wrong:
// events name a workspace by another id than readContext does and arrive from every workspace,
// the list has the newest status first, and each subscriber first gets the current context.
function standIn({ states, titles = [], chats, sessions = [], stored, locale, outage, latency }) {
  const listeners = {}
  const tell = (name, payload) => Promise.all(listeners[name].map((listener) => listener(payload)))
  for (const [key, value] of Object.entries(stored ?? {})) localStorage.setItem(key, value)
  if (stored === null)
    Storage.prototype.setItem = () => {
      throw Error('This storage is closed')
    }
  window.calls = 0
  window.outage = outage
  window.latency = latency ?? {}
  window.workspace = { workspaceId: 'identity:orkit', displayName: 'Orkit', branch: 'main', terminals: [] }
  window.agents = states.map((state, i) => ({
    terminalId: chats ? null : 'terminal' + i,
    sessionId: chats === 'new' ? null : (sessions[i]?.[1] ?? 'session' + i),
    title: chats ? null : (titles[i] ?? 'Task ' + i),
    agent: sessions[i]?.[0] ?? 'claude',
    state,
    stateStartedAt: Date.now() - 754000 - i
  }))
  window.report = (i, details) => {
    const { terminalId, sessionId, title, state, stateStartedAt } = window.agents[i]
    tell('agent.status.changed', {
      workspaceId: 'repo::/orkit',
      workspaceListId: 'identity:orkit',
      paneKey: 'pane' + i,
      terminalId: terminalId ?? undefined,
      sessionId: sessionId ?? undefined,
      title: title ?? undefined,
      state,
      receivedAt: Date.now(),
      // A terminal's agent keeps its own clock. A chat's status and its agent share one.
      mainAgent: { state, stateStartedAt: terminalId ? stateStartedAt - 1 : stateStartedAt },
      ...details
    })
  }
  window.become = (i, state) => {
    Object.assign(window.agents[i], { state, stateStartedAt: Date.now() })
    window.report(i)
  }
  // Orca also reports the workspace when a terminal opens, closes or gets another title.
  window.renameTerminal = () => void tell('workspace.changed', { context: window.workspace })
  // Resolves once the panel has loaded the workspace.
  window.focusWorkspace = (workspace, agents = []) => {
    Object.assign(window, { workspace, agents })
    return tell('workspace.changed', { context: workspace })
  }
  window.useTheme = (mode) => {
    document.documentElement.className = mode
    tell('theme')
  }
  const answers = {
    'workspace.readContext': () => window.workspace,
    'agents.list': ({ workspaceId }) => {
      if (workspaceId !== window.workspace.workspaceId) throw Error('No such workspace')
      return { agents: [...window.agents].sort((a, b) => b.stateStartedAt - a.stateStartedAt) }
    }
  }
  window.orca = {
    locale,
    on(name, listener) {
      ;(listeners[name] ??= []).push(listener)
      if (name === 'workspace.changed') queueMicrotask(() => listener({ context: window.workspace }))
    },
    host: {
      async call(method, params) {
        window.calls++
        const { outage, latency } = window
        if (outage && (outage.method ?? method) === method) throw Object.assign(Error(outage.code), outage)
        // A slow answer describes the moment of the question.
        const answer = structuredClone(answers[method](params))
        if (latency[method]) await new Promise((resolve) => setTimeout(resolve, latency[method]))
        return answer
      }
    }
  }
}

// Open a panel with one agent per state, twelve minutes old. Its clock moves only when a case says so.
async function openPanel(t, states, options = {}) {
  const { width = 290, height = 700, reduced, style = '', font, locale = 'en', titles, chats, sessions, stored, outage, latency } = options
  let { context } = options
  if (!context) {
    context = await browsers[reduced ? 'reduced' : 'full'].newContext({ viewport: { width, height } })
    context.setDefaultTimeout(5000)
    await context.clock.install({ time: '2026-01-01T09:00:00Z' })
    await context.clock.pauseAt('2026-01-01T09:00:01Z')
  }
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  // Everything the panel logs. A case removes what it expects, and nothing may be left.
  page.errors = []
  page.on('pageerror', (error) => page.errors.push(error.message))
  page.on('console', (entry) => entry.type() === 'error' && page.errors.push(entry.text()))
  t.after(async () => {
    await context.close()
    assert.deepEqual(page.errors, [])
  })
  // Orca gives every plugin an origin of its own, which localStorage needs.
  const body = `<!doctype html><html class="dark" style="${style}${font ? `;--orca-font-sans:${font}` : ''}"><body></body></html>`
  await page.route('**', (route) => route.fulfill({ contentType: 'text/html', body }))
  await page.goto('http://pod.test')
  await page.evaluate(standIn, { states, titles, chats, sessions, stored, locale, outage, latency })
  await page.addScriptTag({ content: code })
  await fitted(page)
  return page
}
// Let an agent report or change its state. The panel answers a burst of reports with one refresh.
async function report(page, i, details) {
  await page.evaluate(([i, details]) => window.report(i, details), [i, details])
  await page.clock.runFor(300)
}
async function become(page, i, state) {
  await page.evaluate(([i, state]) => window.become(i, state), [i, state])
  await page.clock.runFor(300)
}
// The sea is redrawn a moment after its size changes.
const fitted = (page) =>
  page.waitForFunction(() => {
    const { width, height, clientWidth, clientHeight } = document.querySelector('canvas')
    const ratio = Math.min(devicePixelRatio, 2)
    return width === Math.round(clientWidth * ratio) && height === Math.round(clientHeight * ratio)
  })
const picture = (page) => page.evaluate(() => document.querySelector('canvas').toDataURL())
const headings = (page) => page.locator('h2').allTextContents()
const row = (page, i) => page.locator(`[data-key="terminal:terminal${i}"]`)
const chosen = (page) => page.locator('.row[aria-pressed=true]')

// Point at every part of the sea. Returns where each companion is and how much of the sea it takes,
// by the title on its card.
const companions = (page) =>
  page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const card = document.querySelector('#detail')
    const { left, top, right, bottom } = canvas.getBoundingClientRect()
    const point = (type, clientX, clientY) =>
      canvas.dispatchEvent(new PointerEvent(type, { clientX, clientY }))
    const found = {}
    for (let y = top; y < bottom; y += 6)
      for (let x = left; x < right; x += 6) {
        point('pointermove', x, y)
        if (!card.hidden) (found[card.querySelector('strong').textContent] ??= []).push([x, y])
      }
    point('pointerleave', 0, 0)
    const middle = (spots, axis) => spots.reduce((sum, spot) => sum + spot[axis], 0) / spots.length
    return Object.fromEntries(
      Object.entries(found).map(([title, spots]) => [
        title,
        { x: middle(spots, 0), y: middle(spots, 1), area: spots.length }
      ])
    )
  })

// Sessions whose companions are known: an Epic one, another, and a Legendary one.
const echo = ['claude', 'sample-28']
const pudding = ['claude', 'sample-124']
const soda = ['gemini', 'sample-30']
// Count what an entrance paints, because nothing else pastes pieces into the sea. Also note whether a
// sign for whoever needs a person came before the last of them.
const watchEntrance = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('#sea>canvas').getContext('2d')
    window.entrance = { pieces: 0, paints: 0, covered: 0 }
    let asked = false
    const { drawImage, fillText, fillRect } = c
    c.drawImage = (...args) => {
      window.entrance.pieces++
      if (asked) window.entrance.covered++
      drawImage.apply(c, args)
    }
    c.fillText = (...args) => ((asked ||= args[0] === '?'), fillText.apply(c, args))
    // The sky comes first in every image.
    c.fillRect = (...args) => (window.entrance.paints++, (asked = false), fillRect.apply(c, args))
  })
const entrance = (page) =>
  page.evaluate(() => {
    const seen = window.entrance
    window.entrance = { pieces: 0, paints: 0, covered: 0 }
    return seen
  })
const openBook = async (page) => {
  await page.click('#book')
  await page.waitForFunction(() => document.querySelector('#water')?.width > 0)
}
const cell = (page, name) => page.locator(`[data-cell="${name}"]`)
const active = (page) => page.evaluate(() => document.activeElement.getAttribute('aria-label'))

const long = 'Move the billing worker to the new queue '.repeat(3).trim()

// Letters are wider on Linux than on a Mac, so everything has to fit in a wide font too.
const fonts = { 'the system font': undefined, 'a wide font': "Verdana,'DejaVu Sans',sans-serif" }
for (const [name, font] of Object.entries(fonts)) describe('Pod panel in ' + name, { concurrency: 4 }, () => {
  const open = (t, states, options) => openPanel(t, states, { font, ...options })
  const other = { workspaceId: 'identity:other', displayName: 'Other', branch: 'main', terminals: [] }
  const rowCount = (page) => page.locator('.row').count()
  const show = (page, visible) =>
    page.evaluate((visible) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: !visible })
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: visible ? 'visible' : 'hidden'
      })
      document.dispatchEvent(new Event('visibilitychange'))
    }, visible)
  const calls = (page) => page.evaluate(() => window.calls)

  test('a failure in a Git worktree needs attention until the agent runs again', async (t) => {
    const page = await open(t, ['done', 'working'])
    await report(page, 0, { mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 1 } })
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    assert.match(await row(page, 0).textContent(), /Failed/)

    await page.close()
    const reopened = await open(t, ['done', 'working'], { context: page.context() })
    assert.deepEqual(await headings(reopened), ['Needs attention1', 'Working1'], 'remembered')
    await reopened.clock.runFor(1000)
    await become(reopened, 0, 'working')
    await become(reopened, 0, 'done')
    assert.deepEqual(await headings(reopened), ['Working1', 'Completed1'])
  })

  test('a failure stays when Orca loses the terminal or gives it a new number', async (t) => {
    const page = await open(t, ['done', 'working'])
    await report(page, 0, { mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 1 } })
    for (const terminalId of [null, 'terminal9']) {
      await page.evaluate((terminalId) => (window.agents[0].terminalId = terminalId), terminalId)
      await page.click('#refresh')
      assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'], String(terminalId))
    }
    await page.clock.runFor(1000)
    await become(page, 0, 'working')
    assert.deepEqual(await headings(page), ['Working2'])
  })

  // Orca gives a chat no terminal and, until somebody names it, no title.
  test('chats without a title go by the names of their companions, and their failures count', async (t) => {
    const page = await open(t, ['done', 'done', 'working'], { chats: true })
    const titles = await page.locator('.row .title').allTextContents()
    assert.equal(new Set(titles).size, 3, titles.join())
    assert.ok(titles.every((title) => title && title !== 'Claude Code'), titles.join())
    const first = page.locator('.row', { hasText: titles[1] })
    assert.equal((await first.innerText()).split(titles[1]).length, 2, 'the name shows once')
    await become(page, 2, 'waiting')
    assert.match(await page.textContent('#news'), /^[\w ]+, Waiting$/)
    await report(page, 0, { mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 1 } })
    assert.deepEqual(await headings(page), ['Needs attention2', 'Completed1'])
  })

  // The agent of a new chat has not started yet, so Orca knows no session to name it by.
  test('a new chat whose agent cannot start needs attention until it works again', async (t) => {
    const page = await open(t, ['done', 'done'], { chats: 'new' })
    const names = await page.locator('.row .title').allTextContents()
    const fail = (i) =>
      page.evaluate((i) => {
        const { stateStartedAt } = window.agents[i]
        window.report(i, { mainAgent: { state: 'done', outcome: 'failure', stateStartedAt } })
      }, i)
    await fail(1)
    await page.clock.runFor(300)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Completed1'])
    const failed = page.locator('.row', { hasText: 'Failed' })
    assert.equal(await failed.locator('.title').textContent(), names[1])
    await page.evaluate(() => (window.agents[1].sessionId = 'late'))
    await page.click('#refresh')
    assert.equal(await failed.locator('.title').textContent(), names[1], 'also once it has a session')
    await become(page, 1, 'working')
    assert.deepEqual(await headings(page), ['Working1', 'Completed1'])
  })

  test('a new chat keeps its name, looks, selection and place when it gets a session', async (t) => {
    const page = await open(t, ['working', 'working'], { chats: 'new', reduced: true })
    const rows = () =>
      page.locator('.row').evaluateAll((rows) =>
        rows.map((row) => row.dataset.key + row.getAttribute('aria-pressed') + row.innerHTML)
      )
    await page.locator('.row').first().click()
    await fitted(page)
    const before = [await rows(), await picture(page)]
    await page.evaluate(() => (window.agents[0].sessionId = 'late'))
    await report(page, 0)
    assert.deepEqual(await rows(), before[0])
    assert.ok((await picture(page)) === before[1], 'the sea is the same')
    // The other one reports later, which puts it first in Orca's list.
    const name = await chosen(page).locator('.title').textContent()
    await become(page, 1, 'waiting')
    assert.equal(await chosen(page).locator('.title').textContent(), name)
  })

  test('a chat keeps the companion it had before its session when the panel opens again', async (t) => {
    const looks = (page) =>
      page.locator('.row').evaluate((row) => row.querySelector('.title').textContent + row.querySelector('.traits').textContent)
    const page = await open(t, ['working'], { chats: 'new' })
    const before = await looks(page)
    await page.evaluate(() => (window.agents[0].sessionId = 'late'))
    await report(page, 0)
    await page.close()
    const reopened = await open(t, [], { context: page.context() })
    await reopened.evaluate(() => {
      const row = { terminalId: null, sessionId: 'late', title: null, agent: 'claude' }
      window.agents = [{ ...row, state: 'done', stateStartedAt: Date.now() }]
    })
    await reopened.click('#refresh')
    assert.equal(await looks(reopened), before)
  })

  test('the name under a sleeper belongs to it and is never covered', async (t) => {
    const page = await open(t, Array(5).fill('done'), { chats: true, reduced: true })
    // What the sea writes and draws after it, with the names where they are.
    const draw = () =>
      page.evaluate(() => {
        const c = document.querySelector('canvas').getContext('2d')
        const drawn = []
        const { fillText, clip } = c
        c.fillText = (text, x, y) => drawn.push({ text, x, y })
        c.clip = (...args) => (drawn.push({ text: 'bubble' }), clip.apply(c, args))
        window.useTheme('dark')
        Object.assign(c, { fillText, clip })
        return drawn
      })
    const names = await page.locator('.row .title').allTextContents()
    const isName = ({ text }) => names.includes(text)
    const first = await draw()
    assert.equal(first.filter(isName).length, 5)
    assert.ok(first.findIndex(isName) > first.findLastIndex(({ text }) => text === 'bubble'))

    const { text, x, y } = first.find(isName)
    const sea = await page.locator('canvas').boundingBox()
    await page.mouse.move(sea.x + x, sea.y + y - 4)
    assert.match(await page.textContent('#identity'), new RegExp('^' + text + ' · '))
    assert.equal(await page.isVisible('#detail strong'), false, 'a chat has no title to show')
    await page.mouse.down()
    await page.mouse.up()
    assert.equal(await chosen(page).locator('.title').textContent(), text)
    assert.equal((await draw()).at(-1).text, text, 'the chosen name is on top')
  })

  test('sleepers stay in the sea while the panel gets narrower', async (t) => {
    const page = await open(t, Array(4).fill('done'), { chats: true, width: 800 })
    await page.clock.runFor(3000)
    await page.setViewportSize({ width: 290, height: 700 })
    await fitted(page)
    const names = await page.locator('.row .title').allTextContents()
    const spots = await page.evaluate((names) => {
      const c = document.querySelector('canvas').getContext('2d')
      const spots = []
      const { fillText } = c
      c.fillText = (text, x) => names.includes(text) && spots.push(Math.round(x))
      window.useTheme('dark')
      c.fillText = fillText
      return spots
    }, names)
    assert.equal(spots.length, 4)
    assert.ok(Math.min(...spots) < 145 && Math.max(...spots) > 145, 'on both sides: ' + spots)
  })

  test('whoever needs a person shows without scrolling, however long the list is', async (t) => {
    const eight = [...Array(5).fill('working'), 'done', 'waiting', 'blocked']
    const page = await open(t, eight, { width: 350, height: 900 })
    const visible = (i) =>
      row(page, i).evaluate((row) => {
        const list = row.parentElement.getBoundingClientRect()
        const { top, bottom } = row.getBoundingClientRect()
        return top >= list.top && bottom <= Math.min(list.bottom, innerHeight)
      })
    assert.deepEqual([await visible(6), await visible(7)], [true, true])
    await page.setViewportSize({ width: 290, height: 500 })
    assert.equal(await visible(6), true, 'the first request in a small panel')
  })

  test('the sea keeps its place while the list below it scrolls', async (t) => {
    for (const height of [500, 900]) {
      const page = await open(t, Array(16).fill('working'), { height })
      const sea = () => page.locator('#sea').boundingBox()
      const start = await sea()
      assert.ok(start.height >= Math.max(180, height * 0.32) - 1)
      await row(page, 15).click()
      assert.ok((await page.locator('main').evaluate((list) => list.scrollTop)) > 0)
      assert.deepEqual(await sea(), start)
    }
  })

  test('six agents lower the sea to show more of the list, and it glides only when that changes', async (t) => {
    const sea = (page) => page.locator('#sea').evaluate((sea) => sea.getBoundingClientRect().height)
    const whole = (page) =>
      page.locator('.row').evaluateAll((rows) => {
        const { top, bottom } = rows[0].parentElement.getBoundingClientRect()
        return rows.filter((row) => row.getBoundingClientRect().top >= top && row.getBoundingClientRect().bottom <= bottom).length
      })
    const size = { width: 360, height: 652 }
    const few = await open(t, Array(5).fill('working'), size)
    const many = await open(t, Array(12).fill('working'), size)
    assert.ok((await sea(few)) >= 652 * 0.46 - 1, 'five keep the high sea')
    assert.ok(Math.abs((await sea(many)) - 652 * 0.32) < 1)
    assert.ok((await whole(many)) >= 5, 'five rows show')
    // The first list does not move the sea.
    assert.equal(await many.locator('#sea.glide').count(), 0)

    // One agent comes and goes. The sea glides down once and up once, not every time.
    const steps = []
    for (const count of [6, 5, 6, 4, 5]) {
      const [glides, low] = await few.evaluate((count) => {
        window.agents = Array.from({ length: count }, (_, i) => ({ ...window.agents[0], terminalId: 'terminal' + i, sessionId: 'session' + i }))
        window.report(0)
        const box = document.querySelector('#sea')
        window.glides = 0
        box.ontransitionrun = () => window.glides++
      }, count).then(() => few.clock.runFor(300)).then(() =>
        few.evaluate(async () => {
          const box = document.querySelector('#sea')
          box.getBoundingClientRect()
          if (box.getAnimations().length) await new Promise((done) => box.addEventListener('transitionend', done, { once: true }))
          return [window.glides, box.classList.contains('low')]
        })
      )
      steps.push([count, glides, low])
      assert.equal(await few.locator('#sea.glide').count(), 0, 'it stops gliding')
    }
    assert.deepEqual(steps, [[6, 1, true], [5, 0, true], [6, 0, true], [4, 1, false], [5, 0, false]])

    const still = await open(t, Array(5).fill('working'), { ...size, reduced: true })
    await still.evaluate(() => {
      window.agents.push({ ...window.agents[0], terminalId: 'terminal5', sessionId: 'session5' })
      window.report(0)
    })
    await still.clock.runFor(300)
    assert.equal(await still.locator('#sea.low:not(.glide)').count(), 1, 'reduced motion skips the glide')
  })

  test('the list keeps its scroll position, focus and selection when an agent reports', async (t) => {
    const page = await open(t, Array(16).fill('working'), { titles: [long] })
    await row(page, 0).click()
    const scroll = () => page.locator('main').evaluate((list) => list.scrollTop)
    const focused = () => page.evaluate(() => document.activeElement.dataset.key)
    await page.locator('main').evaluate((list) => (list.scrollTop = list.scrollHeight))
    const before = await scroll()
    assert.ok(before > 0)
    await report(page, 3)
    assert.equal(await scroll(), before)
    assert.equal(await focused(), 'terminal:terminal0')
    await become(page, 0, 'waiting')
    assert.equal(await focused(), 'terminal:terminal0', 'also when its row moves to another group')
    assert.equal(await chosen(page).locator('.title').textContent(), long, 'and it stays selected')
  })

  test('rows move to the group of their new state and leave with their agent', async (t) => {
    const page = await open(t, ['working', 'working', 'done'])
    const list = () =>
      page.locator('main > *').evaluateAll((all) =>
        all.map((one) => one.querySelector('.title')?.textContent ?? one.textContent)
      )
    await become(page, 1, 'waiting')
    const asking = ['Needs attention1', 'Task 1']
    assert.deepEqual(await list(), [...asking, 'Working1', 'Task 0', 'Completed1', 'Task 2'])
    await page.clock.runFor(1000)
    await become(page, 0, 'done')
    assert.deepEqual(await list(), [...asking, 'Completed2', 'Task 0', 'Task 2'])
    await page.evaluate(() => window.agents.splice(1, 1))
    await report(page, 0)
    assert.deepEqual(await list(), ['Completed2', 'Task 0', 'Task 2'])
  })

  test('a press counts even when an agent reports before the release', async (t) => {
    const page = await open(t, ['working', 'working', 'working'])
    await row(page, 1).hover()
    await page.mouse.down()
    await report(page, 2)
    await page.mouse.up()
    assert.equal(await chosen(page).locator('.title').textContent(), 'Task 1')
  })

  test('choosing a row shows its traits there, and Escape or a second press puts them away', async (t) => {
    const page = await open(t, ['waiting', 'working'])
    await row(page, 1).click()
    assert.match(await chosen(page).innerText(), /Task 1[^]+Orca · /)
    assert.equal(await chosen(page).locator('b').isVisible(), true, 'its name, next to the title')
    assert.equal(await page.locator('.traits:visible').count(), 1)
    assert.equal(await page.isVisible('#detail'), false)
    await page.keyboard.press('Escape')
    assert.equal(await chosen(page).count(), 0)
    await row(page, 0).click()
    await row(page, 0).click()
    assert.equal(await chosen(page).count(), 0)
  })

  test('the sea holds still while a row unfolds its long title', async (t) => {
    const page = await open(t, ['working', 'waiting', 'working'], { height: 900, titles: [long] })
    const sea = () => page.locator('#sea').boundingBox()
    const start = await sea()
    const folded = await row(page, 0).boundingBox()
    await row(page, 0).click()
    assert.ok((await row(page, 0).boundingBox()).height > folded.height + 40)
    assert.deepEqual(await sea(), start)
    await report(page, 2)
    assert.deepEqual(await sea(), start, 'also after a report')
    // A finished agent brings a heading, which the sea makes room for with or without a selection.
    await become(page, 2, 'done')
    const later = await sea()
    assert.ok(later.height < start.height)
    await page.keyboard.press('Escape')
    assert.deepEqual(await sea(), later)
  })

  test('a single agent shows its whole title and traits when chosen', async (t) => {
    const page = await open(t, ['working'], { width: 220, height: 900, titles: [long] })
    await row(page, 0).click()
    const list = await page.locator('main').boundingBox()
    const { y, height } = await row(page, 0).boundingBox()
    assert.ok(y >= list.y && y + height <= list.y + list.height)
  })

  test('choosing a companion in the sea brings its row into view', async (t) => {
    const page = await open(t, [...Array(9).fill('waiting'), 'working', 'done'])
    const sea = await companions(page)
    for (const title of ['Task 9', 'Task 10']) {
      await page.mouse.click(sea[title].x, sea[title].y)
      assert.equal(await chosen(page).locator('.title').textContent(), title)
      const list = await page.locator('main').boundingBox()
      const { y, height } = await chosen(page).boundingBox()
      assert.ok(y >= list.y && y + height <= list.y + list.height + 1, title)
    }
  })

  test('the card opens away from the companion under the pointer', async (t) => {
    for (const height of [500, 900]) {
      const page = await open(t, ['waiting', 'working', 'working', 'done'], { height })
      const sea = await companions(page)
      assert.equal(Object.keys(sea).length, 4)
      for (const [title, { x, y }] of Object.entries(sea)) {
        await page.mouse.move(x, y)
        assert.equal(await page.textContent('#detail strong'), title)
        const card = await page.locator('#detail').boundingBox()
        assert.ok(y < card.y || y > card.y + card.height, title + ' at ' + height)
      }
      await page.mouse.move(5, height - 5)
      assert.equal(await page.isVisible('#detail'), false)
    }
  })

  test('the card stays open while other agents report', async (t) => {
    const page = await open(t, ['waiting', 'working'])
    const { x, y } = (await companions(page))['Task 0']
    await page.mouse.move(x, y)
    await report(page, 1)
    assert.equal(await page.isVisible('#detail'), true)
    assert.equal(await page.textContent('#detail strong'), 'Task 0')
  })

  test('a companion keeps its name and lane when its agent asks and resumes', async (t) => {
    const page = await open(t, Array(5).fill('working'), { reduced: true })
    const names = () =>
      page.locator('.row').evaluateAll((rows) =>
        rows.map((row) => row.dataset.key + ' ' + row.querySelector('b').textContent).sort()
      )
    const before = [await picture(page), await names()]
    await become(page, 3, 'waiting')
    await become(page, 3, 'working')
    await fitted(page)
    assert.deepEqual(await names(), before[1])
    assert.ok((await picture(page)) === before[0], 'everyone is back in place')
  })

  test('a companion swims to its new place instead of jumping', async (t) => {
    const page = await open(t, ['working', 'working', 'working'])
    const place = async () => (await companions(page))['Task 1']
    const start = await place()
    await become(page, 1, 'waiting')
    await fitted(page)
    const soon = await place()
    await page.clock.runFor(3000)
    const end = await place()
    const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
    assert.ok(between(start, end) > 60, 'it surfaces')
    assert.ok(between(start, soon) < between(start, end) / 2)
  })

  test('companions shrink little by little when another one joins', async (t) => {
    const page = await open(t, Array(4).fill('working'), { width: 350, height: 900 })
    const size = async () => (await companions(page))['Task 0'].area
    const start = await size()
    await page.evaluate(() => window.agents.push({ ...window.agents[0], terminalId: 'new', title: 'New' }))
    await report(page, 1)
    await fitted(page)
    const soon = await size()
    await page.clock.runFor(3000)
    const end = await size()
    assert.ok(end < start * 0.8, 'the sea gets crowded')
    assert.ok(start - soon < (start - end) / 2)
  })

  test('whoever swims past a sleeper stays in front of its Zs', async (t) => {
    const page = await open(t, ['working', 'done', 'working', 'done'], { reduced: true })
    const swimmers = [await row(page, 0), await row(page, 2)].map((row) => row.locator('b').textContent())
    const texts = await page.evaluate(() => {
      const c = document.querySelector('canvas').getContext('2d')
      const texts = []
      c.fillText = (text) => texts.push(text)
      window.useTheme('dark')
      return texts
    })
    assert.deepEqual(texts, ['Z', 'z', 'Z', 'z', ...(await Promise.all(swimmers))])
  })

  test('Pause holds the scene still and is remembered', async (t) => {
    const page = await open(t, ['working'])
    const moves = async (page) => {
      const before = await picture(page)
      await page.clock.runFor(100)
      return (await picture(page)) !== before
    }
    assert.equal(await moves(page), true)
    await page.click('#motion')
    assert.equal(await moves(page), false)
    await page.close()
    const reopened = await open(t, ['working'], { context: page.context() })
    assert.equal(await moves(reopened), false)
    await reopened.click('[aria-label="Play animation"]')
    assert.equal(await moves(reopened), true)
  })

  test('reduced motion pauses the scene, and choosing Play still counts next time', async (t) => {
    const button = (page) => page.getAttribute('#motion', 'aria-label')
    const page = await open(t, ['working'])
    assert.equal(await button(page), 'Pause animation')
    await page.click('#motion')
    await page.click('#motion')
    await page.close()
    const later = await open(t, ['working'], { context: page.context(), reduced: true })
    assert.equal(await button(later), 'Play animation', 'back to the system setting is no choice')
    await later.emulateMedia({ reducedMotion: 'no-preference' })
    await later.waitForSelector('[aria-label="Pause animation"]')

    const reduced = await open(t, ['working'], { reduced: true })
    assert.equal(await button(reduced), 'Play animation')
    await reduced.click('#motion')
    await reduced.close()
    const reopened = await open(t, ['working'], { context: reduced.context(), reduced: true })
    assert.equal(await button(reopened), 'Pause animation')
  })

  test('a paused scene still marks who asks with ? and rings, and who failed with !', async (t) => {
    const page = await open(t, ['working'], { reduced: true })
    await page.evaluate(() => {
      const c = document.querySelector('canvas').getContext('2d')
      c.stroke = () => c.strokeStyle === '#ff935e' && window.seen.add('rings')
      c.fillText = (text) => /^[?!]$/.test(text) && window.seen.add(text)
    })
    const marks = async (state, details) => {
      await page.evaluate((state) => {
        window.seen = new Set()
        window.agents[0].state = state
      }, state)
      await report(page, 0, details)
      return page.evaluate(() => [...window.seen].sort().join(' '))
    }
    assert.equal(await marks('waiting'), '? rings')
    assert.equal(await marks('blocked'), '? rings')
    assert.equal(await marks('working'), '')
    const mainAgent = { state: 'done', outcome: 'failure', stateStartedAt: 1 }
    assert.equal(await marks('done', { mainAgent }), '!')
  })

  test('a paused scene fits a new panel size at once', async (t) => {
    const states = ['waiting', 'waiting', 'working', 'done']
    const page = await open(t, states, { width: 480, height: 900, reduced: true })
    await page.setViewportSize({ width: 240, height: 600 })
    await fitted(page)
    const fresh = await open(t, states, { width: 240, height: 600, reduced: true })
    assert.ok((await picture(page)) === (await picture(fresh)))
  })

  test('the sea stays sharp when the panel moves to a denser display', async (t) => {
    const page = await open(t, ['working'])
    const display = await page.context().newCDPSession(page)
    const density = { width: 290, height: 700, deviceScaleFactor: 2, mobile: false }
    await display.send('Emulation.setDeviceMetricsOverride', density)
    await page.clock.runFor(50)
    assert.equal(await page.locator('canvas').evaluate((canvas) => canvas.width), 580)
  })

  test('agents of other workspaces change nothing and cost no host calls', async (t) => {
    const page = await open(t, ['working'])
    await page.evaluate(() => (window.calls = 0))
    await report(page, 0, { workspaceId: 'repo::/other', workspaceListId: 'identity:other' })
    assert.equal(await page.evaluate(() => window.calls), 0)
    await become(page, 0, 'waiting')
    assert.deepEqual(await headings(page), ['Needs attention1'])
  })

  test('busy agents stay up to date within the calls that Orca allows', async (t) => {
    const page = await open(t, ['working', 'working'], { reduced: true })
    await page.evaluate(() => {
      window.calls = 0
      setInterval(() => window.report(0), 80)
    })
    await page.clock.runFor(9000)
    await become(page, 1, 'waiting')
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    await page.clock.runFor(700)
    const calls = await page.evaluate(() => window.calls)
    assert.ok(calls <= 120, calls + ' calls in ten seconds')
  })

  // Every host call takes `latency`, and news keeps arriving before two of them can finish.
  for (const [latency, every, news] of [
    [20, 500, 'report'],
    [300, 500, 'report'],
    [600, 1000, 'report'],
    [300, 200, 'report'],
    [300, 200, 'renameTerminal']
  ])
    test(`${news} every ${every} ms does not hold back answers of ${latency} ms`, async (t) => {
      const page = await open(t, ['working', 'working'], { reduced: true })
      await page.evaluate(
        ([latency, every, news]) => {
          const { call } = window.orca.host
          window.running = window.most = window.calls = 0
          window.orca.host.call = async (...args) => {
            window.most = Math.max(window.most, ++window.running)
            try {
              return await call(...args)
            } finally {
              window.running--
            }
          }
          window.latency = { 'workspace.readContext': latency, 'agents.list': latency }
          window.news = setInterval(() => window[news](1), every)
        },
        [latency, every, news]
      )
      // The request comes while a read is under way, which has already passed it by.
      await page.clock.runFor(1700)
      await page.evaluate(() => window.become(0, 'waiting'))
      let waited = 0
      while (waited < 6000 && !(await headings(page)).includes('Needs attention1')) {
        await page.clock.runFor(50)
        waited += 50
      }
      if (process.env.POD_TIMES) console.log(`${news} ${latency}/${every}: ${waited} ms`)
      assert.ok(waited <= 3000, 'shown after ' + waited + ' ms')
      await page.clock.runFor(10000 - 1700 - waited)
      assert.ok((await calls(page)) <= 90, (await calls(page)) + ' calls in ten seconds')
      // The last word counts, also when it comes during a read.
      await page.evaluate(() => {
        clearInterval(window.news)
        window.become(0, 'done')
      })
      await page.clock.runFor(3000)
      assert.deepEqual(await headings(page), ['Working1', 'Completed1'])
      assert.equal(await page.evaluate(() => window.most), 1, 'reads never overlap')
      const last = await calls(page)
      await page.clock.runFor(20000)
      assert.equal(await calls(page), last, 'and stop with the news')
    })

  // Orca gives up on a call without an answer after two minutes.
  const leaveUnanswered = (page, count) =>
    page.evaluate((count) => {
      const { call } = window.orca.host
      window.calls = 0
      window.orca.host.call = async (...args) => {
        if (count-- <= 0) return call(...args)
        window.calls++
        await new Promise((resolve) => setTimeout(resolve, 120000))
        throw Object.assign(Error('timeout'), { code: 'timeout', retryable: true })
      }
    }, count)

  for (const [count, limit, news] of [
    [1, 20000, true],
    [3, 60000, true],
    [1, 20000, false]
  ])
    test(`${count} unanswered in a row ${news ? 'and more' : 'without'} news do not hold up the panel`, async (t) => {
      const page = await open(t, ['working', 'working'], { reduced: true })
      await leaveUnanswered(page, count)
      await page.evaluate((news) => {
        window.report(1)
        if (news) window.news = setInterval(() => window.report(1), 2000)
      }, news)
      await page.clock.runFor(1000)
      // Without news, only a new read can tell.
      await page.evaluate((news) => {
        if (news) window.become(0, 'waiting')
        else window.agents[0].state = 'waiting'
      }, news)
      let waited = 0
      const said = new Set()
      while (waited < 400000 && !(await headings(page)).includes('Needs attention1')) {
        await page.clock.runFor(500)
        waited += 500
        said.add(await page.textContent('#message'))
      }
      // One lost answer is made up for at once. A message would only make the list jump.
      if (count === 1) assert.deepEqual([...said], [''])
      if (process.env.POD_TIMES) console.log(`${count} unanswered, news ${news}: ${waited} ms`)
      assert.ok(waited <= limit, 'shown after ' + waited + ' ms')
      await page.evaluate(() => clearInterval(window.news))
      await page.clock.runFor(1000)
      const last = await calls(page)
      await page.clock.runFor(25000)
      assert.equal(await calls(page), last, 'no timer is left')
      // The calls given up on fail in the end, which is no news anymore.
      await page.clock.runFor(120000)
      assert.equal(await page.textContent('#message'), '')
      assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    })

  test('a read without an answer does not outlast the time a panel is hidden', async (t) => {
    const page = await open(t, ['working', 'working'], { reduced: true })
    await leaveUnanswered(page, 1)
    await report(page, 1)
    await show(page, false)
    await page.evaluate(() => (window.agents[0].state = 'waiting'))
    await page.clock.runFor(20000)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    const last = await calls(page)
    await page.clock.runFor(60000)
    assert.equal(await calls(page), last, 'and then a hidden panel rests')
  })

  for (const opening of [true, false])
    test(`no answers at all ${opening ? 'on opening' : 'later on'} show as an error until one comes`, async (t) => {
      const never = { 'workspace.readContext': 1e7, 'agents.list': 1e7 }
      const page = await open(t, ['working', 'working'], { reduced: true, latency: opening ? never : {} })
      if (!opening) {
        await page.evaluate((never) => (window.latency = never), never)
        await report(page, 1)
      }
      await page.clock.runFor(14000)
      assert.equal(await page.textContent('#message'), opening ? 'Looking for the pod…' : '')
      await page.clock.runFor(26000)
      const told = async () => {
        assert.match(await page.textContent('#message.error'), /Couldn't load agents/)
        assert.equal(await rowCount(page), opening ? 0 : 2, 'the last known pod stays')
        const sea = await page.getAttribute('canvas', 'aria-label')
        assert.match(sea, opening ? /Couldn't load agents/ : /Working: 2/)
      }
      await told()
      await page.evaluate(() => (window.said = document.querySelector('#message').firstChild))
      await page.clock.runFor(180000)
      await told()
      const same = await page.evaluate(() => window.said === document.querySelector('#message').firstChild)
      assert.ok(same, 'it is read aloud only once')
      await page.evaluate(() => {
        window.latency = {}
        window.agents[0].state = 'waiting'
      })
      await page.clock.runFor(20500)
      assert.equal(await page.textContent('#message'), '')
      assert.equal(await page.locator('#message.error').count(), 0)
      assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
      // The next lost answer is a first one again.
      await page.evaluate(() => (window.latency = { 'agents.list': 1e7 }))
      await report(page, 1)
      await page.clock.runFor(25000)
      assert.equal(await page.textContent('#message'), '')
    })

  for (const news of [true, false])
    test(`answers of 8 seconds get through ${news ? 'with' : 'without'} news, and without an error`, async (t) => {
      const page = await open(t, ['working', 'working'], { reduced: true })
      await page.evaluate((news) => {
        window.latency = { 'workspace.readContext': 8000, 'agents.list': 8000 }
        window.report(1)
        if (news) setInterval(() => window.report(1), 2000)
      }, news)
      await page.clock.runFor(1000)
      // The second time shows that the panel keeps up.
      for (const [state, limit] of [['waiting', 40000], ['done', 80000]]) {
        await page.evaluate((state) => (window.agents[0].state = state), state)
        const heading = state === 'waiting' ? 'Needs attention1' : 'Completed1'
        let waited = 0
        while (waited < 120000 && !(await headings(page)).includes(heading)) {
          await page.clock.runFor(500)
          waited += 500
          assert.equal(await page.textContent('#message'), '')
        }
        if (process.env.POD_TIMES) console.log(`8 s answers, news ${news}, ${state}: ${waited} ms`)
        assert.ok(waited <= limit, state + ' shown after ' + waited + ' ms')
      }
    })

  test('a slow read is not cut short while its answers come', async (t) => {
    const page = await open(t, ['working', 'working'], { reduced: true })
    await page.evaluate(() => {
      window.latency = { 'workspace.readContext': 3000, 'agents.list': 3000 }
      window.calls = 0
      window.become(0, 'waiting')
    })
    await page.clock.runFor(6400)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    assert.equal(await calls(page), 2)
  })

  test('news during a read that Orca refuses waits as long as Orca asks', async (t) => {
    const page = await open(t, ['working', 'working'], { reduced: true })
    await page.evaluate(() => {
      const { call } = window.orca.host
      window.orca.host.call = async (...args) => {
        await new Promise((resolve) => setTimeout(resolve, 300))
        return call(...args)
      }
      window.outage = { code: 'rate_limited', retryable: true, retryAfterMs: 5000 }
      window.report(1)
    })
    await page.clock.runFor(400)
    await page.evaluate(() => window.become(0, 'waiting'))
    await page.clock.runFor(400)
    assert.match(page.errors.splice(0).join(), /rate_limited/)
    await page.evaluate(() => {
      window.outage = undefined
      window.calls = 0
    })
    await page.clock.runFor(4500)
    assert.equal(await calls(page), 0)
    await page.clock.runFor(1500)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
  })

  test('another workspace loads at once, however slow and busy the last one was', async (t) => {
    const page = await open(t, ['working', 'working'])
    await page.evaluate(() => {
      window.latency = { 'workspace.readContext': 800, 'agents.list': 800 }
      window.report(1)
    })
    await page.clock.runFor(1200)
    await page.evaluate((other) => void window.focusWorkspace(other, [window.agents[1]]), other)
    const names = new Set()
    for (let i = 0; i < 34; i++) {
      // Its terminals change titles meanwhile.
      if (i % 4 === 3) await page.evaluate(() => window.renameTerminal())
      await page.clock.runFor(50)
      names.add((await page.textContent('#name')) + ' ' + (await rowCount(page)))
    }
    assert.deepEqual([...names], ['Orkit 2', 'Other 1'])
  })

  test('a failed refresh says so, keeps the pod and recovers by itself', async (t) => {
    const page = await open(t, ['working', 'done'])
    await page.evaluate(() => (window.outage = { code: 'rate_limited', retryable: true, retryAfterMs: 900 }))
    await report(page, 0)
    assert.match(await page.textContent('#message.error'), /Couldn't load agents/)
    assert.equal(await page.locator('.row').count(), 2)
    assert.match(page.errors.splice(0).join(), /rate_limited/)
    await page.evaluate(() => {
      window.outage = undefined
      window.calls = 0
    })
    await become(page, 0, 'waiting')
    assert.equal(await page.evaluate(() => window.calls), 0, 'it waits as long as Orca asks')
    await page.clock.runFor(1000)
    assert.equal(await page.textContent('#message'), '')
    assert.deepEqual(await headings(page), ['Needs attention1', 'Completed1'])
    assert.equal(await page.evaluate(() => window.calls), 2, 'one refresh is enough')
  })

  const closeFirst = (page) => page.evaluate(() => (window.calls = 0, window.agents.shift(), undefined))

  // Orca sends no event when a chat is closed.
  test('a closed chat leaves by itself while the panel is visible', async (t) => {
    const page = await open(t, ['done', 'done'], { chats: true })
    await closeFirst(page)
    await page.clock.runFor(31000)
    assert.equal(await rowCount(page), 1)
    assert.equal(await calls(page), 2, 'one read')
    await closeFirst(page)
    await page.clock.runFor(31000)
    assert.equal(await page.textContent('main'), 'Start an agent, and its orca swims in.')
    const last = await calls(page)
    await page.clock.runFor(120000)
    assert.equal(await calls(page), last, 'nobody is left to look after')
  })

  test('a hidden panel stops reading and catches up once it shows again', async (t) => {
    const page = await open(t, ['done', 'done'], { chats: true })
    await show(page, false)
    await closeFirst(page)
    await page.clock.runFor(120000)
    assert.equal(await calls(page), 0)
    // A report still counts, and does not start the reading again.
    await report(page, 0)
    await page.clock.runFor(120000)
    assert.equal(await calls(page), 2)
    await page.evaluate(() => window.agents.push({ ...window.agents[0], sessionId: 'more' }))
    await show(page, true)
    await page.clock.runFor(10)
    assert.equal(await rowCount(page), 2)
    assert.equal(await calls(page), 4)
    await page.clock.runFor(31000)
    assert.equal(await calls(page), 6, 'a single timer is left')
  })

  test('reads never overlap, and a slow one does not bring back a closed chat', async (t) => {
    const page = await open(t, ['done', 'done'], { chats: true })
    await page.evaluate(() => {
      const { call } = window.orca.host
      window.running = window.most = 0
      window.orca.host.call = async (...args) => {
        window.most = Math.max(window.most, ++window.running)
        try {
          return await call(...args)
        } finally {
          window.running--
        }
      }
      // Slow, but not so slow that Pod gives up on it.
      window.latency = { 'agents.list': 12000 }
    })
    // The panel hides and shows again while this read is still under way.
    await page.clock.runFor(25000)
    await page.click('#refresh')
    await page.clock.runFor(6000)
    await show(page, false)
    await show(page, true)
    await page.clock.runFor(100000)
    assert.equal(await page.evaluate(() => window.most), 1)
    // Refresh does not wait for a slow read, whose old answer then no longer counts.
    await page.evaluate(() => ((window.latency = { 'agents.list': 5000 }), undefined))
    await page.click('#refresh')
    await page.evaluate(() => ((window.latency = {}), window.agents.shift(), undefined))
    await page.click('#refresh')
    await page.clock.runFor(6000)
    assert.equal(await rowCount(page), 1)
  })

  test('a failed read in between keeps the pod, and waits as long as Orca asks', async (t) => {
    const page = await open(t, ['done', 'done'], { chats: true })
    await page.evaluate(() => (window.outage = { code: 'busy', retryable: true, retryAfterMs: 50000 }))
    await page.clock.runFor(31000)
    assert.equal(await rowCount(page), 2)
    assert.match(page.errors.splice(0).join(), /busy/)
    await closeFirst(page)
    await page.evaluate(() => (window.outage = undefined))
    await page.clock.runFor(35000)
    await show(page, false)
    await show(page, true)
    await page.clock.runFor(10000)
    assert.equal(await calls(page), 0)
    await page.clock.runFor(6000)
    assert.equal(await rowCount(page), 1)
    assert.equal(await page.textContent('#message'), '')
  })

  test('pressing Refresh replaces the retry that was planned', async (t) => {
    const outage = { code: 'unavailable', retryable: true, retryAfterMs: 500 }
    const page = await open(t, ['working'], { outage })
    page.errors.splice(0)
    await page.evaluate(() => {
      window.outage = undefined
      window.calls = 0
    })
    await page.click('#refresh')
    await page.clock.runFor(1000)
    assert.deepEqual(await headings(page), ['Working1'])
    assert.equal(await page.evaluate(() => window.calls), 2)
  })

  test('a failed first load says so instead of showing an empty pod', async (t) => {
    const page = await open(t, ['working'], { outage: { code: 'unavailable', retryable: false } })
    assert.match(await page.textContent('#message.error'), /Couldn't load agents/)
    assert.equal(await page.textContent('main'), '')
    assert.match(page.errors.splice(0).join(), /unavailable/)
    await page.evaluate(() => (window.outage = undefined))
    await page.click('#refresh')
    assert.equal(await page.textContent('#message'), '')
    assert.deepEqual(await headings(page), ['Working1'])
  })

  test('loading is mentioned only once it takes a while', async (t) => {
    const quick = await open(t, ['working'])
    await quick.clock.runFor(1000)
    assert.equal(await quick.textContent('#message'), '')
    const page = await open(t, ['working'], { latency: { 'agents.list': 500 } })
    await page.clock.runFor(350)
    assert.equal(await page.textContent('#message'), '')
    await page.clock.runFor(100)
    assert.equal(await page.textContent('#message'), 'Looking for the pod…')
    await page.clock.runFor(200)
    assert.equal(await page.textContent('#message'), '')
    assert.deepEqual(await headings(page), ['Working1'])
  })

  test('another workspace never shows the agents of the last one', async (t) => {
    const page = await open(t, ['working', 'working'])
    await row(page, 0).click()
    await page.evaluate((other) => window.focusWorkspace(other), other)
    assert.equal(await page.textContent('#name'), 'Other')
    assert.equal(await page.textContent('main'), 'Start an agent, and its orca swims in.')
    await page.evaluate((other) => {
      window.outage = { code: 'unavailable', retryable: false, method: 'agents.list' }
      return window.focusWorkspace({ ...other, workspaceId: 'identity:third', displayName: 'Third' })
    }, other)
    assert.equal(await page.textContent('#name'), 'Third')
    assert.equal(await page.textContent('main'), '', 'not even when loading fails')
    const label = await page.getAttribute('canvas', 'aria-label')
    assert.equal(label, await page.textContent('#message.error'), 'a screen reader hears why')
    assert.match(page.errors.splice(0).join(), /unavailable/)
    await page.evaluate(() => (window.outage = undefined))
    await page.evaluate(() => window.focusWorkspace(null))
    assert.equal(await page.textContent('main'), 'Open a workspace to see its agents.')
  })

  test('a slow answer about the last workspace changes nothing', async (t) => {
    for (const method of ['workspace.readContext', 'agents.list']) {
      const page = await open(t, ['working', 'working'])
      await page.evaluate((method) => (window.latency = { [method]: 500 }), method)
      await page.click('#refresh')
      await page.evaluate((other) => {
        window.latency = {}
        return window.focusWorkspace(other, [window.agents[1]])
      }, other)
      await page.clock.runFor(1000)
      assert.equal(await page.textContent('#name'), 'Other', method)
      assert.deepEqual(await headings(page), ['Working1'], method)
      await page.evaluate(() => (window.agents[0].state = 'waiting'))
      await report(page, 0, { workspaceListId: 'identity:other' })
      assert.deepEqual(await headings(page), ['Needs attention1'], 'reports still count')
    }
  })

  test('a drawing problem reaches the log and leaves the list usable', async (t) => {
    const page = await open(t, ['working', 'working'], { reduced: true })
    await page.evaluate(() => {
      const sea = CanvasRenderingContext2D.prototype
      const { ellipse } = sea
      sea.ellipse = () => {
        throw Error('drawing problem')
      }
      window.repair = () => (sea.ellipse = ellipse)
    })
    await become(page, 0, 'waiting')
    await fitted(page)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    assert.match(page.errors.splice(0).join(), /drawing problem/)
    // A shorter list resizes the sea, which draws it again at a time of the browser's choosing.
    await page.evaluate(() => (window.repair(), window.agents.pop(), undefined))
    await page.clock.runFor(31000)
    assert.deepEqual(await headings(page), ['Needs attention1'], 'and up to date')
  })

  test('narrow rows shorten labels before the coat, the state and the time', async (t) => {
    for (const locale of ['en', 'ko', 'ja', 'zh-CN', 'es', 'pt-BR']) {
      const page = await open(t, ['waiting', 'blocked', 'done'], { locale })
      for (const width of [220, 290]) {
        await page.setViewportSize({ width, height: 700 })
        const where = locale + ' at ' + width
        const rows = await page.locator('.row').evaluateAll((rows) =>
          rows.map((row) => ({
            dot: row.querySelector('.dot').offsetWidth,
            label: row.querySelector('.who').clientWidth,
            spare:
              row.getBoundingClientRect().right -
              row.querySelector('time').getBoundingClientRect().right
          }))
        )
        assert.equal(rows.length, 3)
        for (const { dot, label, spare } of rows)
          assert.ok(dot === 9 && label >= 40 && spare >= 0, where)
        assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), where)
      }
    }
  })

  test('the panel speaks the language of Orca', async (t) => {
    const page = await open(t, ['waiting', 'done'], { locale: 'ko' })
    assert.equal(await page.getAttribute('html', 'lang'), 'ko')
    assert.equal(await page.getAttribute('#motion', 'aria-label'), '애니메이션 일시정지')
    assert.deepEqual(await headings(page), ['확인 필요1', '완료1'])
    assert.equal(await row(page, 0).locator('.who').textContent(), '응답 대기 · Claude Code')
    assert.deepEqual(await page.locator('time').allTextContents(), ['12분', '12분 전'])
  })

  test('the list follows the theme of Orca and the sea only whether it is dark', async (t) => {
    const style = '--orca-background:#123456;--orca-accent:#ffd866;--orca-accent-foreground:#101010'
    const [themed, plain] = await Promise.all(
      [style, ''].map((style) => open(t, ['working'], { style, reduced: true }))
    )
    const css = (selector, name) =>
      themed.locator(selector).evaluate((node, name) => getComputedStyle(node)[name], name)
    await themed.click('.row')
    assert.equal(await css('body', 'backgroundColor'), 'rgb(18, 52, 86)')
    assert.equal(await css('.row', 'backgroundColor'), 'rgb(255, 216, 102)')
    assert.equal(await css('.row', 'color'), 'rgb(16, 16, 16)')
    await plain.click('.row')
    await Promise.all([fitted(themed), fitted(plain)])
    const deep = await picture(themed)
    assert.ok(deep === (await picture(plain)))
    await themed.evaluate(() => window.useTheme('light'))
    assert.ok((await picture(themed)) !== deep, 'Salt is another sea')
  })

  test('every state has its color in both themes, and a chosen row keeps the color of the theme', async (t) => {
    const colors = {
      dark: { attention: '#ff8157', failed: '#ff8990', working: '#8fc4ff', done: '#74d7d4', sign: '#080d11' },
      light: { attention: '#b33910', failed: '#ac263b', working: '#155fa6', done: '#006c72', sign: '#fbf8ef' }
    }
    const rgb = (hex) => `rgb(${hex.slice(1).match(/../g).map((byte) => parseInt(byte, 16)).join(', ')})`
    const page = await open(t, ['waiting', 'done', 'working', 'done'], { reduced: true })
    await report(page, 1, { mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 1 } })
    await page.mouse.move(0, 0)
    const css = (selector, name) =>
      page.locator(selector).evaluate((node, name) => getComputedStyle(node)[name], name)
    const who = (i) => row(page, i).locator('.who').evaluate((node) => getComputedStyle(node).color)
    for (const [mode, { attention, failed, working, done, sign }] of Object.entries(colors)) {
      // Which colors the sea writes ? and ! in, each on the disc painted last.
      const badges = await page.evaluate((mode) => {
        const c = document.querySelector('canvas').getContext('2d')
        const badges = {}
        let disc
        const { fill, fillText } = c
        c.fill = (...args) => ((disc = c.fillStyle), fill.apply(c, args))
        c.fillText = (text) => /^[?!]$/.test(text) && (badges[text] = [disc, c.fillStyle])
        window.useTheme(mode)
        Object.assign(c, { fill, fillText })
        return badges
      }, mode)
      assert.deepEqual(badges, { '?': ['#ff6939', '#080d11'], '!': [failed, sign] }, mode)
      assert.equal(await css('h2[data-state=attention]', 'color'), rgb(attention))
      assert.equal(await css('h2[data-state=working]', 'color'), rgb(working))
      assert.equal(await css('h2[data-state=done]', 'color'), rgb(done))
      assert.equal(await who(1), rgb(failed))
      assert.notEqual(await who(0), rgb(failed))
      await row(page, 1).hover()
      const pointed = await who(1)
      assert.notEqual(pointed, rgb(failed), 'under the pointer')
      await page.mouse.move(0, 0)
      await row(page, 1).click()
      await page.mouse.move(0, 0)
      assert.equal(await who(1), pointed, 'chosen')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Tab')
      assert.deepEqual(
        [await css(':focus-visible', 'outlineColor'), await css(':focus-visible', 'outlineWidth')],
        [rgb(attention), '2px']
      )
      assert.equal(await css(':focus-visible', 'outlineOffset'), '-2px')
      await page.evaluate(() => (window.outage = { code: 'unavailable', retryable: false }))
      await page.click('#refresh')
      assert.equal(await css('#message.error', 'color'), rgb(failed))
      page.errors.splice(0)
      await page.evaluate(() => (window.outage = undefined))
      await page.click('#refresh')
      await page.mouse.move(0, 0)
    }
  })

  test('the time on each row moves on by itself', async (t) => {
    const page = await open(t, ['working', 'done'], { reduced: true })
    assert.deepEqual(await page.locator('time').allTextContents(), ['12m', '12m ago'])
    await page.clock.runFor(120000)
    assert.deepEqual(await page.locator('time').allTextContents(), ['14m', '14m ago'])
  })

  test('screen readers hear who starts to need a person, and nothing else', async (t) => {
    const page = await open(t, ['waiting', 'working', 'working'])
    const news = () => page.textContent('#news')
    assert.equal(await news(), '', 'whoever waits on opening is in the list')
    await become(page, 1, 'done')
    assert.equal(await news(), '')
    await become(page, 2, 'blocked')
    assert.match(await news(), /^\w+, Blocked: Task 2$/)
    assert.equal(await page.getAttribute('canvas', 'role'), 'img')
    assert.equal(await page.getAttribute('canvas', 'aria-label'), 'Needs attention: 2, Completed: 1')
    await become(page, 2, 'working')
    assert.equal(await news(), '', 'an answered request is not left behind while another one waits')
  })

  test('whoever waits already is no news after a failed start', async (t) => {
    const outage = { code: 'unavailable', retryable: true, retryAfterMs: 500, method: 'agents.list' }
    const page = await open(t, ['waiting', 'working'], { outage })
    page.errors.splice(0)
    await page.evaluate(() => (window.outage = undefined))
    await page.clock.runFor(1000)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    assert.equal(await page.textContent('#news'), '')
    await become(page, 1, 'waiting')
    assert.match(await page.textContent('#news'), /^\w+, Waiting: Task 1$/)
  })

  test('the logbook opens and closes, and the sea rests behind it', async (t) => {
    const page = await open(t, ['working', 'working'])
    await watchEntrance(page)
    const button = page.locator('#book')
    assert.deepEqual([await button.getAttribute('aria-label'), await button.getAttribute('aria-expanded')], ['Logbook', 'false'])
    await page.clock.runFor(500)
    assert.ok((await entrance(page)).paints > 10)
    for (const close of [() => button.click(), () => page.keyboard.press('Escape')]) {
      await openBook(page)
      assert.equal(await button.getAttribute('aria-expanded'), 'true')
      assert.equal(await button.getAttribute('aria-label'), 'Close')
      assert.equal(await page.locator('.cell').count(), 17)
      await entrance(page)
      await page.clock.runFor(1000)
      assert.equal((await entrance(page)).paints, 0, 'the sea rests')
      await close()
      assert.equal(await page.locator('.cell').count(), 0)
      assert.equal(await active(page), 'Logbook', 'the focus comes back')
      await fitted(page)
      await entrance(page)
      await page.clock.runFor(500)
      assert.ok((await entrance(page)).paints > 10, 'and it goes on')
    }
  })

  test('the logbook works with the keyboard alone', async (t) => {
    const page = await open(t, ['working'], { width: 300, stored: { logbook: JSON.stringify({ v: 1, met: { Coral: 19 }, shown: [] }) } })
    await page.keyboard.press('Tab')
    assert.equal(await active(page), 'Logbook')
    await page.keyboard.press('Enter')
    assert.match(await active(page), /^Coral, Common, /)
    assert.equal(await page.isVisible('#detail'), true, 'the card follows the keyboard')
    const steps = [['ArrowRight', 'Amber'], ['ArrowDown', 'Iris'], ['ArrowDown', 'Cup'], ['ArrowLeft', 'Sprout'], ['ArrowUp', 'Cobalt'], ['End', 'Legendary'], ['ArrowRight', 'Legendary'], ['ArrowDown', 'Legendary'], ['Home', 'Coral'], ['ArrowUp', 'Coral'], ['ArrowLeft', 'Coral']]
    for (const [key, name] of steps) {
      await page.keyboard.press(key)
      assert.equal(await page.evaluate(() => document.activeElement.dataset.cell), name, key)
      const { top, bottom } = await cell(page, name).evaluate((one) => {
        const [a, b] = [one, document.querySelector('#levels')].map((node) => node.getBoundingClientRect())
        return { top: a.top - b.top, bottom: b.bottom - a.bottom }
      })
      assert.ok(top >= 0 && bottom >= 0, name + ' is in view')
    }
    await page.keyboard.press('Enter')
    assert.equal(await cell(page, 'Coral').getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.className), 'row', 'the cells are one stop')
    await page.keyboard.press('Shift+Tab')
    assert.match(await active(page), /^Coral/)
    await page.keyboard.press('Escape')
    assert.equal(await active(page), 'Logbook')
    assert.equal(await page.isVisible('#detail'), false)
  })

  test('cells say whom they hold, and a Legendary one gives nothing away', async (t) => {
    const stored = { logbook: JSON.stringify({ v: 1, met: { Cap: 60 }, shown: [] }) }
    for (const [locale, coral, legendary] of [
      ['en', 'Coral, Common, Not met yet', 'Legendary, Not met yet'],
      ['ko', 'Coral, 일반, 아직 못 만남', '전설, 아직 못 만남']
    ]) {
      const page = await open(t, [], { locale, stored })
      await openBook(page)
      assert.equal(await cell(page, 'Coral').getAttribute('aria-label'), coral)
      assert.equal(await cell(page, 'Legendary').getAttribute('aria-label'), legendary)
      assert.match(await cell(page, 'Cap').getAttribute('aria-label'), /^Cap, \S+, [A-Z][a-z]+$/)
      await cell(page, 'Cap').hover()
      assert.match(await page.innerText('#detail'), / Orca[^]+ · Cap$/)
      await cell(page, 'Legendary').hover()
      const card = (await page.innerText('#detail')).trim().split(/\s*\n\s*/)
      assert.deepEqual(card.sort(), legendary.split(', ').sort(), 'only its tier and that nobody met it')
      assert.match(await page.textContent('#tally'), / 1 \/ 17$/)
    }
  })

  test('whoever starts to need a person shows above the open logbook at once', async (t) => {
    const page = await open(t, ['working', 'working'])
    await openBook(page)
    assert.equal(await page.locator('#calls button').count(), 0)
    await become(page, 1, 'waiting')
    const call = page.locator('#calls button')
    assert.match(await call.getAttribute('aria-label'), /^[\w ]+, Waiting: Task 1$/)
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    assert.match(await page.textContent('#news'), /, Waiting: Task 1$/)
    // The card of a cell never covers it.
    for (const name of ['Coral', 'Legendary']) {
      await cell(page, name).hover()
      const [card, sign] = [await page.locator('#detail').boundingBox(), await call.boundingBox()]
      assert.ok(card.y >= sign.y + sign.height, name)
    }
    await call.click()
    assert.equal(await page.locator('.cell').count(), 0, 'it leads out of the logbook')
    assert.equal(await chosen(page).locator('.title').textContent(), 'Task 1')
    assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'terminal:terminal1')

    await openBook(page)
    await call.focus()
    await become(page, 1, 'working')
    assert.equal(await call.count(), 0, 'it leaves once answered')
    assert.equal(await page.evaluate(() => document.activeElement.className), 'cell', 'and the focus stays')
  })

  test('a new orca enters the open logbook', async (t) => {
    const page = await open(t, [])
    await openBook(page)
    assert.match(await page.textContent('#tally'), / 0 \/ 17$/)
    await page.evaluate(() => {
      const row = { terminalId: 'terminal0', sessionId: 'sample-30', title: 'New', agent: 'gemini' }
      window.agents = [{ ...row, state: 'working', stateStartedAt: Date.now() }]
    })
    await watchEntrance(page)
    await page.evaluate(() => window.renameTerminal())
    await page.clock.runFor(300)
    assert.match(await page.textContent('#tally'), / 1 \/ 17$/)
    assert.match(await cell(page, 'Legendary').getAttribute('aria-label'), /^Legendary, Soda$/)
    assert.equal((await entrance(page)).pieces, 0)
    // Closing the panel now must not cost it its entrance.
    const shown = () => page.evaluate(() => JSON.parse(localStorage.getItem('logbook')).shown.length)
    assert.equal(await shown(), 0)
    await page.keyboard.press('Escape')
    assert.equal(await shown(), 1)
    await fitted(page)
    await page.clock.runFor(1000)
    assert.ok((await entrance(page)).pieces > 0, 'its entrance waits for the logbook to close')
  })

  test('an Epic orca makes one entrance, also after the panel or Orca was closed', async (t) => {
    const page = await open(t, ['working', 'working'], { sessions: [echo] })
    await watchEntrance(page)
    await page.clock.runFor(1500)
    assert.ok((await entrance(page)).pieces > 30)
    await page.clock.runFor(2000)
    await entrance(page)
    await report(page, 0)
    await page.clock.runFor(1000)
    const { pieces, paints } = await entrance(page)
    assert.ok(pieces === 0 && paints > 10, 'three seconds at most')
    await page.close()
    const reopened = await open(t, ['working', 'working'], { sessions: [echo], context: page.context() })
    await watchEntrance(reopened)
    await reopened.clock.runFor(2000)
    assert.equal((await entrance(reopened)).pieces, 0)
  })

  test('an entrance never comes before a question', async (t) => {
    const page = await open(t, ['waiting', 'waiting'], { sessions: [undefined, soda] })
    await watchEntrance(page)
    await page.clock.runFor(1000)
    assert.equal((await entrance(page)).pieces, 0, 'not while it asks')
    await become(page, 1, 'working')
    await page.clock.runFor(700)
    const { pieces, covered } = await entrance(page)
    assert.ok(pieces > 10, 'once it works')
    assert.equal(covered, 0, 'behind whoever asks')
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
    await become(page, 1, 'waiting')
    await entrance(page)
    await page.clock.runFor(500)
    assert.equal((await entrance(page)).pieces, 0, 'and not a moment longer than it works')
  })

  const call = (page, i) => page.locator(`#calls [data-key="terminal:terminal${i}"]`)
  const focused = (page) => page.evaluate(() => document.activeElement.dataset.key)
  test('the focus and a press stay with their orca above the logbook while others report', async (t) => {
    for (const i of [0, 1]) {
      const page = await open(t, ['waiting', 'waiting', 'working'], { width: 600 })
      await openBook(page)
      await call(page, i).focus()
      await become(page, 2, 'waiting')
      assert.equal(await focused(page), 'terminal:terminal' + i)
      assert.equal(await call(page, 2).count(), 1, 'and the new one shows')
      await page.keyboard.press('Enter')
      assert.equal(await chosen(page).locator('.title').textContent(), 'Task ' + i)
    }
    // Whoever is pressed holds still, whether one comes or the one next to it leaves.
    for (const i of [0, 1, 2])
      for (const change of [(page) => become(page, 3, 'waiting'), (page) => become(page, (i + 1) % 3, 'working'), (page) => become(page, (i + 2) % 3, 'working')]) {
        const page = await open(t, ['waiting', 'waiting', 'waiting', 'working'], { width: 600 })
        await openBook(page)
        await call(page, i).hover()
        await page.mouse.down()
        await change(page)
        await page.mouse.up()
        assert.equal(await chosen(page).locator('.title').textContent(), 'Task ' + i)
      }
    // A press that ends elsewhere chooses nobody, and then the change shows.
    const page = await open(t, ['waiting', 'waiting', 'working'], { width: 600 })
    await openBook(page)
    await call(page, 0).hover()
    await page.mouse.down()
    await become(page, 2, 'waiting')
    await page.mouse.move(300, 400)
    await page.mouse.up()
    await page.clock.runFor(1)
    assert.equal(await call(page, 2).count(), 1)
    assert.equal(await page.locator('.cell').count(), 17)
    // Once it needs nobody, the focus goes to the cells, not to another agent that Enter would choose.
    await call(page, 1).focus()
    await become(page, 1, 'working')
    assert.equal(await call(page, 0).count(), 1)
    assert.equal(await page.evaluate(() => document.activeElement.className), 'cell')
  })

  // How many fit depends on the font, so this only counts on some of them being left out.
  test('where not every waiting orca fits above the logbook, the one in use still stays', async (t) => {
    const states = [...Array(6).fill('waiting'), 'working']
    const start = async () => {
      const page = await open(t, states, { width: 260 })
      await openBook(page)
      return page
    }
    const complete = async (page, total) => {
      const [shown, more] = [await page.locator('#calls button').count(), await page.textContent('#more')]
      assert.ok(shown >= 1)
      assert.equal(more, '+' + (total - shown))
    }
    const first = await start()
    await complete(first, 6)
    const keys = await first.locator('#calls button').evaluateAll((all) => all.map((one) => one.dataset.key))
    for (const key of keys) {
      const page = await start()
      const one = page.locator(`#calls [data-key="${key}"]`)
      const title = 'Task ' + key.at(-1)
      await one.focus()
      const { x } = await one.boundingBox()
      await become(page, 6, 'waiting')
      assert.equal(await focused(page), key)
      assert.equal((await one.boundingBox()).x, x)
      await complete(page, 7)
      await page.keyboard.press('Enter')
      assert.equal(await chosen(page).locator('.title').textContent(), title)

      const pressed = await start()
      await pressed.locator(`#calls [data-key="${key}"]`).hover()
      await pressed.mouse.down()
      await become(pressed, 6, 'waiting')
      await pressed.mouse.up()
      assert.equal(await chosen(pressed).locator('.title').textContent(), title)
    }
  })

  test('the open logbook follows the theme and the display, and leaves nothing behind', async (t) => {
    const page = await open(t, ['waiting'], { width: 300 })
    await page.evaluate(() => {
      const Real = ResizeObserver
      window.watching = 0
      window.ResizeObserver = class extends Real {
        observe(...args) {
          window.watching++
          super.observe(...args)
        }
        disconnect() {
          window.watching--
          super.disconnect()
        }
      }
    })
    await openBook(page)
    const seen = () =>
      page.evaluate(() => ['#water', '.cell canvas', '#calls canvas'].map((one) => document.querySelector(one).toDataURL()))
    const deep = await seen()
    await page.evaluate(() => window.useTheme('light'))
    const salt = await seen()
    for (const i of [0, 1, 2]) assert.ok(salt[i] !== deep[i], 'part ' + i)

    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setDeviceMetricsOverride', { width: 300, height: 700, deviceScaleFactor: 2, mobile: false })
    await page.clock.runFor(1000)
    assert.equal(await page.evaluate(() => document.querySelector('#water').width), 600)
    assert.equal(await page.evaluate(() => devicePixelRatio), 2)

    // Only the water follows every step of a drag, because the cells take longer than a frame.
    const widths = () => page.evaluate(() => ['#water', '.cell canvas'].map((one) => document.querySelector(one).width))
    const [water, cells] = await widths()
    await session.send('Emulation.setDeviceMetricsOverride', { width: 260, height: 700, deviceScaleFactor: 2, mobile: false })
    await page.waitForFunction((water) => document.querySelector('#water').width < water, water)
    assert.equal((await widths())[1], cells)
    await page.clock.runFor(200)
    assert.ok((await widths())[1] < cells)
    await page.click('#book')
    for (let i = 0; i < 2; i++) {
      await openBook(page)
      await page.click('#book')
    }
    assert.equal(await page.evaluate(() => window.watching), 0)
  })

  test('when the storage closes, so does the logbook, and the focus finds a button that is left', async (t) => {
    const page = await open(t, ['working'])
    const lose = () =>
      page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw Error('This storage is closed')
        }
        const row = { terminalId: 'terminal9', sessionId: 'sample-79', title: 'New', agent: 'claude' }
        window.agents.push({ ...row, state: 'waiting', stateStartedAt: Date.now() })
        window.renameTerminal()
      })
    await openBook(page)
    await lose()
    await page.clock.runFor(300)
    assert.equal(await page.locator('.cell').count(), 0)
    assert.equal(await page.isVisible('#book'), false)
    assert.equal(await active(page), 'Pause animation')
    assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'])
  })

  test('in a low panel a glow tells that the logbook goes on below', async (t) => {
    const page = await open(t, ['working'], { width: 300, height: 600 })
    await openBook(page)
    const glow = () => page.evaluate(() => getComputedStyle(document.querySelector('#logbook'), '::after').opacity)
    assert.equal(await glow(), '1')
    await page.keyboard.press('End')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#logbook'), '::after').opacity === '0')
    await page.keyboard.press('Home')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#logbook'), '::after').opacity === '1')
  })

  const shown = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('logbook')).shown.length)
  const join = (page, ...sessions) =>
    page.evaluate((sessions) => {
      for (const [agent, sessionId] of sessions)
        window.agents.push({
          terminalId: 'terminal' + window.agents.length,
          sessionId,
          title: sessionId,
          agent,
          state: 'working',
          stateStartedAt: Date.now()
        })
      window.renameTerminal()
    }, sessions)

  test('an entrance waits until somebody can see it', async (t) => {
    const page = await open(t, ['working'])
    await watchEntrance(page)
    await show(page, false)
    await join(page, echo)
    await page.clock.runFor(1500)
    assert.equal(await rowCount(page), 2)
    assert.deepEqual([await shown(page), (await entrance(page)).pieces], [0, 0])
    await show(page, true)
    await page.clock.runFor(1000)
    assert.equal(await shown(page), 1)
    assert.ok((await entrance(page)).pieces > 10)
  })

  test('two rare orcas enter one after the other', async (t) => {
    const page = await open(t, ['working'])
    await join(page, echo)
    await page.clock.runFor(700)
    assert.equal(await shown(page), 1)
    await join(page, pudding)
    await page.clock.runFor(300)
    assert.equal(await rowCount(page), 3)
    assert.equal(await shown(page), 1, 'the second does not cut the first one short')
    await page.clock.runFor(2500)
    assert.equal(await shown(page), 2)
  })

  test('an entrance ends with the session it belongs to', async (t) => {
    const page = await open(t, ['working', 'working'], { sessions: [echo] })
    await watchEntrance(page)
    await page.clock.runFor(700)
    assert.ok((await entrance(page)).pieces > 10)
    await page.evaluate(() => (window.agents[0].sessionId = 'sample-79'))
    await report(page, 0)
    await entrance(page)
    await page.clock.runFor(500)
    assert.equal((await entrance(page)).pieces, 0, 'no outline of the one before')
  })

  test('an entrance grows with the sea, and an earlier pause does not cut it short', async (t) => {
    const page = await open(t, ['working', 'working'], { sessions: [echo, pudding], reduced: true })
    const size = () =>
      page.evaluate(() => {
        const c = document.querySelector('#sea>canvas').getContext('2d')
        const { drawImage } = CanvasRenderingContext2D.prototype
        c.drawImage = (piece, ...args) => ((window.piece = piece.width), drawImage.call(c, piece, ...args))
        window.piece = 0
      })
    await size()
    await page.setViewportSize({ width: 300, height: 400 })
    await page.waitForFunction(() => window.piece > 0)
    const before = await page.evaluate(() => window.piece)
    await page.setViewportSize({ width: 560, height: 900 })
    await fitted(page)
    assert.ok((await page.evaluate(() => window.piece)) > before + 10, 'cut out again, not stretched')

    // Whoever was there on opening shares one entrance, so the second one joins now.
    await join(page, ['claude', 'sample-28x'], soda)
    await page.clock.runFor(2700)
    await page.click('#motion')
    await page.clock.runFor(300)
    await watchEntrance(page)
    // Past the four seconds after which the first one would have ended.
    await page.clock.runFor(1200)
    await entrance(page)
    await page.clock.runFor(300)
    assert.ok((await entrance(page)).pieces > 5)
  })

  test('in a low panel the fins of an entrance never cover a name', async (t) => {
    for (const [i, locale] of ['en', 'ko', 'ja', 'zh-CN', 'es', 'pt-BR'].entries())
      for (const reduced of [false, true]) {
        const states = ['working', ...Array(i % 3 && 5).fill(['', 'done', 'waiting'][i % 3])]
        const page = await open(t, states, { locale, reduced, width: 300, height: 400, sessions: [i % 2 ? soda : echo] })
        await page.evaluate(() => {
          const c = document.querySelector('#sea>canvas').getContext('2d')
          let names, pills
          window.overlaps = []
          const { fillText, roundRect, fillRect } = c
          const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
          c.fillRect = (...args) => ((names = []), (pills = []), fillRect.apply(c, args))
          const check = () => {
            for (const pill of pills ?? []) for (const name of names) if (meet(pill, name)) window.overlaps.push([pill, name].join(' '))
          }
          c.fillText = (text, x, y) => {
            if (c.font.includes('12px')) {
              const half = c.measureText(text).width / 2
              names?.push([x - half, y - 9, x + half, y + 3])
              check()
            }
            fillText.call(c, text, x, y)
          }
          c.roundRect = (x, y, w, h, r) => {
            // A name in use has a taller one.
            if (h < 20) (pills?.push([x, y, x + w, y + h]), check())
            roundRect.call(c, x, y, w, h, r)
          }
        })
        // A paused sea paints when something changes.
        await page.setViewportSize({ width: 300, height: 402 })
        await fitted(page)
        await page.clock.runFor(3500)
        assert.deepEqual(await page.evaluate(() => window.overlaps.slice(0, 2)), [], locale + (reduced ? ' paused' : ''))
      }
  })

  test('without motion a rare orca only wears its outline for a while', async (t) => {
    const page = await open(t, ['working', 'waiting'], { sessions: [echo], reduced: true })
    const marked = await picture(page)
    await page.clock.runFor(3000)
    assert.ok((await picture(page)) === marked, 'nothing moves')
    await page.clock.runFor(1500)
    const plain = await picture(page)
    assert.ok(plain !== marked, 'the outline goes')
    await page.clock.runFor(5000)
    assert.ok((await picture(page)) === plain)
    // The same in a sea that a person has paused.
    const paused = await open(t, ['working', 'working'], { sessions: [undefined, pudding], stored: { paused: 'true' } })
    const before = await picture(paused)
    await paused.clock.runFor(2000)
    assert.ok((await picture(paused)) === before)
    await watchEntrance(paused)
    await paused.click('#motion')
    await paused.clock.runFor(1000)
    assert.equal((await entrance(paused)).pieces, 0, 'and it does not start over')
  })

  test('without a storage, or with a strange one, the panel is the one people know', async (t) => {
    const closed = await open(t, ['working', 'waiting'], { sessions: [echo], stored: null })
    await watchEntrance(closed)
    await closed.clock.runFor(1500)
    assert.equal(await closed.isVisible('#book'), false)
    assert.equal((await entrance(closed)).pieces, 0)
    assert.deepEqual(await headings(closed), ['Needs attention1', 'Working1'])
    for (const [logbook, visible] of [
      ['{"v":1,"met":', true],
      ['{"v":1,"met":{"Coral":"x","Unicorn":7},"shown":"no"}', true],
      ['[[]]', true],
      ['{"v":9,"met":{"Coral":19}}', false]
    ]) {
      const page = await open(t, ['working', 'waiting'], { sessions: [echo], stored: { logbook } })
      await page.clock.runFor(1500)
      assert.equal(await page.isVisible('#book'), visible, logbook)
      assert.deepEqual(await headings(page), ['Needs attention1', 'Working1'], logbook)
      if (!visible) assert.equal(await page.evaluate(() => localStorage.getItem('logbook')), logbook, 'left alone')
      else {
        await openBook(page)
        assert.match(await page.textContent('#tally'), / 2 \/ 17$/, logbook)
      }
    }
  })

  test('Pod keeps nothing but seeds of whom you met', async (t) => {
    const page = await open(t, ['working', 'waiting'], { sessions: [echo], titles: ['Secret plan'] })
    await page.clock.runFor(1000)
    const kept = await page.evaluate(() => ({ ...localStorage }))
    assert.deepEqual(Object.keys(kept), ['logbook'])
    const { v, met, shown, ...rest } = JSON.parse(kept.logbook)
    assert.deepEqual([v, rest], [1, {}])
    assert.equal(Object.keys(met).length, 2)
    for (const seed of [...Object.values(met), ...shown]) assert.ok(Number.isInteger(seed))
    assert.deepEqual(shown, [met.Pearl])
  })

  test('the card and the chosen row tell the tier in words and fins', async (t) => {
    // Of these, only the first has a tier with fins.
    const page = await open(t, ['working', 'working'], { sessions: [soda, ['codex', 'sample-3']], width: 300 })
    await page.clock.runFor(4000)
    for (const [i, tier, fins] of [[0, 'Legendary', 4], [1, 'Common', 0]]) {
      await row(page, i).click()
      assert.match((await chosen(page).locator('.traits').innerText()).trim(), new RegExp('^' + tier + ' · \\w+ Orca · '))
      assert.equal(await chosen(page).locator('.fins path').count(), fins)
    }
    const { x, y } = (await companions(page))['Task 0']
    await page.mouse.move(x, y)
    assert.equal(await page.locator('#identity .fins path').count(), 4)
    assert.match(await page.innerText('#identity'), /^Soda · Curious Orca\s+Legendary$/)
  })

  test('the logbook fits narrow and low panels in every language and stays legible', async (t) => {
    for (const [i, locale] of ['en', 'ko', 'ja', 'zh-CN', 'es', 'pt-BR'].entries()) {
      const page = await open(t, Array(5).fill('waiting'), { locale, width: 300, height: 700 })
      await page.evaluate((mode) => window.useTheme(mode), i % 2 ? 'light' : 'dark')
      await openBook(page)
      for (const [width, height] of [[300, 700], [300, 600], [300, 480], [600, 900], [220, 700]]) {
        await page.setViewportSize({ width, height })
        await page.waitForFunction(() => {
          const [box, water] = [document.querySelector('#logbook'), document.querySelector('#water')]
          return water.offsetWidth === box.clientWidth && water.offsetHeight === box.clientHeight
        })
        // The cells follow once the size holds still.
        await page.clock.runFor(200)
        const where = [locale, width, height].join(' ')
        const found = await page.evaluate(() => {
          const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
          const deck = document.querySelector('#levels')
          const names = [...document.querySelectorAll('.level h3')]
          const water = document.querySelector('#water')
          const sheet = water.getContext('2d')
          const level = ([r, g, b]) =>
            [r, g, b].map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
              .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0)
          // The part of the water behind each name that it does not read well on.
          let unread = 0
          for (const top of [0, deck.scrollHeight]) {
            deck.scrollTop = top
            for (const name of names) {
              const ink = level(getComputedStyle(name).color.match(/\d+/g).map(Number))
              const [a, b] = [name.getBoundingClientRect(), water.getBoundingClientRect()]
              const ratio = water.width / b.width
              if (a.bottom < rect('#levels').top || a.top > b.bottom) continue
              const { data } = sheet.getImageData((a.left - b.left) * ratio, (a.top - b.top) * ratio, a.width * ratio, a.height * ratio)
              let bad = 0
              for (let i = 0; i < data.length; i += 4) {
                if (!data[i + 3]) continue
                const paper = level(data.subarray(i, i + 3))
                if ((Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05) < 4.5) bad++
              }
              unread = Math.max(unread, bad / (data.length / 4))
            }
          }
          deck.scrollTop = 0
          const [tally, first] = [rect('#tally'), document.querySelector('#calls').firstElementChild.getBoundingClientRect()]
          return {
            unread,
            wide: names.filter((name) => name.scrollWidth > name.clientWidth).map((name) => `${name.textContent} ${name.scrollWidth}/${name.clientWidth}`),
            gap: first.left - tally.right,
            across: document.body.scrollWidth <= innerWidth && deck.scrollWidth <= deck.clientWidth,
            asks: document.querySelectorAll('#calls button').length,
            row: rect('.row').bottom <= innerHeight
          }
        })
        assert.equal(found.wide.join(), '', where)
        assert.ok(found.unread < 0.03, where + ' unread ' + found.unread)
        assert.ok(found.gap >= 0, where + ' title and orcas overlap by ' + -found.gap)
        assert.ok(found.asks >= 1 && found.row, where + ' still shows who asks')
        assert.ok(found.across, where)
      }
    }
  })
})
