// Take the screenshots of Tide and Reef in the real Orca: node scripts/shoot-orca.cjs [folder]
// Without a folder they replace the ones in the repository. macOS only.
//
// This starts a second Orca that never shows a window, with a home, a profile and a project of its
// own. The Orca you work in keeps its settings. Updates, the menu bar icon, notifications and the
// keychain are off in the second one, and only its own process is stopped at the end.
const { execFileSync, spawn } = require('node:child_process')
const { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } = require('node:fs')
const { dirname, join } = require('node:path')
const { setTimeout: sleep } = require('node:timers/promises')
const { chromium } = require('playwright')
const listing = require('./shoot-listing.cjs')

const folder = process.argv[2]
const root = join(__dirname, '..')
const app = process.env.ORCA_APP || '/Applications/Orca.app'

// A made-up cafe by the sea. Its tests pass, so the terminal shows a real run.
const before = `import { nextLowTide, type Tide } from './tides.ts'

export type Drink = {
  name: string
  price: number
  iced?: boolean
}

const drinks: Drink[] = [
  { name: 'Kelp latte', price: 4.5 },
  { name: 'Sea salt mocha', price: 5 },
  { name: 'Lagoon lemonade', price: 3.5, iced: true }
]

// Iced drinks sell out first on a warm day.
export function menuFor(temperature: number) {
  return drinks.filter((drink) => temperature > 20 || !drink.iced)
}

export function greeting(tides: Tide[]) {
  const low = nextLowTide(tides)
  return low ? 'Rock pools open soon' : 'See you tomorrow'
}
`
const after = before
  .replace('price: 5 }', 'price: 5.25 }')
  .replace("iced: true }\n]\n", "iced: true },\n  { name: 'Coral cold brew', price: 4.75, iced: true }\n]\n\nconst WARM = 20\n")
  .replace('temperature > 20', 'temperature > WARM')
const files = {
  '.github/workflows/check.yml': 'on: push\n',
  '.gitignore': 'node_modules\n',
  'assets/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>\n',
  'docs/opening-hours.md': '# Opening hours\n\nFrom sunrise until high tide.\n',
  'scripts/seed.sh': '#!/bin/sh\nsqlite3 cafe.db < src/orders.sql\n',
  'src/components/MenuBoard.tsx': 'export const MenuBoard = () => <ul className="menu" />\n',
  'src/forecast.py': 'def warm(celsius):\n    return celsius > 20\n',
  'src/menu.ts': before,
  'src/orders.sql': 'create table orders (id integer primary key, drink text);\n',
  'src/receipt.go': 'package cafe\n',
  'src/styles.css': '.menu { color: teal }\n',
  'src/tides.ts': `export type Tide = { at: Date; height: number }

/** The next low tide, when the rock pools are open. */
export function nextLowTide(tides: Tide[], now = new Date()) {
  return tides.find((tide) => tide.at > now && tide.height < 0.5)
}
`,
  'tests/menu.test.ts': `import assert from 'node:assert/strict'
import test from 'node:test'
import { greeting, menuFor } from '../src/menu.ts'

test('a cold day has no iced drinks', () => {
  assert.ok(menuFor(12).every((drink) => !drink.iced))
})
test('a warm day has the whole menu', () => {
  assert.equal(menuFor(26).length, 4)
})
test('the rock pools open at low tide', () => {
  const at = new Date(Date.now() + 60_000)
  assert.equal(greeting([{ at, height: 0.2 }]), 'Rock pools open soon')
})
`,
  Dockerfile: 'FROM node:22-slim\n',
  LICENSE: 'MIT\n',
  'README.md': '# Tidepool Cafe\n\nCoffee between two tides.\n',
  'package.json': '{ "name": "tidepool-cafe", "private": true, "type": "module" }\n',
  'tsconfig.json': '{ "compilerOptions": { "strict": true } }\n'
}

// The picture of Reef shows one language after the other. The project turns into this after the
// pictures of Tide.
const leaves = ['src/components/MenuBoard.tsx', 'src/forecast.py', 'src/orders.sql', 'src/receipt.go', 'src/styles.css']
const joins = {
  'src/tests/closing-time.test.ts': 'export {}\n',
  'src/beach-forecast.py': files['src/forecast.py'],
  'src/kitchen-orders.rs': 'fn main() {}\n',
  'src/LoyaltyCardView.swift': 'struct LoyaltyCardView { var stamps = 0 }\n',
  'src/opening-hours.sql': files['src/orders.sql'],
  'src/print-receipt.go': files['src/receipt.go'],
  'src/seaside-theme.css': files['src/styles.css']
}

// Orca puts sockets into its profile, and macOS limits how long their paths can be.
const temp = realpathSync(mkdtempSync('/tmp/orkit-'))
const [home, data, work, project] = ['home', 'data', 'work', 'tidepool-cafe'].map((name) => join(temp, name))
// Nothing from this terminal reaches the second Orca, least of all a variable that points at yours.
const env = {
  HOME: home,
  USER: 'demo',
  LOGNAME: 'demo',
  SHELL: '/bin/bash',
  LANG: 'en_US.UTF-8',
  TERM: 'xterm-256color',
  TMPDIR: work,
  PATH: '/usr/bin:/bin:/usr/sbin:/sbin',
  ORCA_USER_DATA_PATH: data,
  ORCA_CLI_INSTALL_PATH: join(work, 'orca'),
  ORCA_TELEMETRY_DISABLED: '1',
  ORCA_BACKGROUND_LAUNCH: '1'
}

const write = (path, text) => {
  mkdirSync(dirname(join(project, path)), { recursive: true })
  writeFileSync(join(project, path), text)
}
const git = (...args) =>
  execFileSync('git', ['-c', 'user.name=Marina', '-c', 'user.email=marina@example.com', ...args], { cwd: project, env })

function prepare() {
  for (const path of [home, data, work]) mkdirSync(path, { mode: 0o700 })
  for (const [path, text] of Object.entries(files)) write(path, text)
  git('init', '-q', '-b', 'main')
  git('add', '.')
  git('commit', '-q', '-m', 'Open the cafe')
  write('src/menu.ts', after)
  for (const name of ['tide', 'marks']) cpSync(join(root, 'plugins', name), join(temp, name), { recursive: true })
  const settings = {
    // The proxy leads nowhere, so nothing can be downloaded even if a setting changes its name.
    automaticUpdateMode: 'off',
    automaticUpdates: false,
    httpProxyUrl: 'http://127.0.0.1:9',
    showMenuBarIcon: false,
    notifications: { enabled: false },
    agentStatusHooksEnabled: false,
    uiLanguage: 'en',
    theme: 'system'
  }
  const ui = {
    notificationPermissionRequested: true,
    onboardingSettled: true,
    setupGuideSidebarDismissed: true,
    contextualToursAutoEligible: false,
    featureTipsSeenIds: ['cmd-j-palette', 'voice-dictation', 'bots-teammate'],
    statusBarVisible: false
  }
  const onboarding = { flowVersion: 4, closedAt: 1, outcome: 'completed', lastCompletedStep: 5 }
  writeFileSync(join(data, 'orca-data.json'), JSON.stringify({ schemaVersion: 1, settings, ui, onboarding }))
}

const orca = (...args) =>
  JSON.parse(execFileSync(join(app, 'Contents/Resources/bin/orca'), [...args, '--json'], { env, encoding: 'utf8' })).result

function family(pid) {
  let children = ''
  try {
    children = execFileSync('pgrep', ['-P', String(pid)], { encoding: 'utf8' })
  } catch {}
  return [pid, ...children.split('\n').filter(Boolean).flatMap((child) => family(Number(child)))]
}

// The number of windows on screen that belong to these processes.
function visible(pids) {
  const script = `ObjC.import('CoreGraphics')
    const list = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1, 0)))
    list.filter((w) => [${pids}].includes(w.kCGWindowOwnerPID)).length`
  return Number(execFileSync('osascript', ['-l', 'JavaScript', '-e', script], { encoding: 'utf8' }))
}

async function stop(child) {
  // The process that keeps terminals alive leaves the family, but its command names the profile.
  const named = () => {
    try {
      return execFileSync('pgrep', ['-f', temp], { encoding: 'utf8' }).split('\n').filter(Boolean).map(Number)
    } catch {
      return []
    }
  }
  const pids = [...new Set([...family(child.pid), ...named()])]
  const alive = (pid) => {
    try {
      return process.kill(pid, 0)
    } catch {
      return false
    }
  }
  child.kill()
  for (let i = 0; i < 40 && pids.some(alive); i++) await sleep(200)
  for (const pid of [...pids, ...named()]) {
    // It may end by itself just before this.
    try {
      process.kill(pid, 'SIGKILL')
    } catch {}
  }
}

async function shoot(port, child) {
  let browser
  for (let i = 0; !browser; i++) {
    if (visible(family(child.pid))) throw Error('The second Orca shows a window')
    await sleep(500)
    browser = await chromium.connectOverCDP('http://127.0.0.1:' + port).catch((error) => {
      if (i > 40) throw error
    })
  }
  const context = browser.contexts()[0]
  const page = context.pages()[0] ?? (await context.waitForEvent('page'))
  page.setDefaultTimeout(10000)
  // Answer from the profile made above, not from the Orca you work in.
  const known = orca('repo', 'list').repos
  if (known.length) throw Error('Expected an empty profile')
  orca('repo', 'add', '--path', project)
  for (const name of ['tide', 'marks']) orca('plugin', 'dev', 'load', join(temp, name))

  const cdp = await page.context().newCDPSession(page)
  // Orca draws at the size of the card, so nothing in a picture is enlarged: `part` of the window fills
  // `pixels` of the card.
  const size = async (width, part, pixels) => {
    const height = (width * 5) / 8
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: pixels / part, mobile: false })
  }
  // Orca follows the system between Deep and Salt, and this page thinks the system has changed.
  const theme = async (mode) => {
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: mode }] })
    await sleep(1500)
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    if (dark !== (mode === 'dark')) throw Error('Orca did not switch to ' + mode)
  }
  // News about Orca can appear at any time and cover the picture.
  const closeNews = async () => {
    const closed = await page.evaluate(() => {
      const news = [...document.querySelectorAll('button')].filter((one) => ['Not now', 'Got it'].includes(one.textContent.trim()))
      news.forEach((one) => one.click())
      return news.length
    })
    if (closed) await sleep(1000)
    await page.evaluate(() => document.querySelectorAll('[data-sonner-toast] button[data-close-button]').forEach((one) => one.click()))
    await sleep(500)
  }
  const capture = async (clip) => {
    await closeNews()
    if (visible(family(child.pid))) throw Error('The second Orca shows a window')
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } })
    return Buffer.from(data, 'base64')
  }
  // Hold the video at its first frame, the moment of Tide's own picture, so every run gives the same one.
  const holdWater = () =>
    page.evaluate(async () => {
      const video = document.querySelector('.theme-background-video video')
      if (!video) throw Error('Orca does not play the water')
      for (let i = 0; i < 50 && video.readyState < 2; i++) await new Promise((done) => setTimeout(done, 100))
      video.pause()
      await new Promise((done) => {
        video.onseeked = done
        video.currentTime = 0
      })
    })
  const button = (name) => page.getByRole('button', { name })
  const explorer = page.getByRole('button', { name: /^Explorer/ })

  await page.evaluate(() => {
    const tide = 'plugin:local.orkit-tide/'
    return window.api.settings.set({
      pluginAppThemeDark: tide + 'deep',
      pluginAppThemeLight: tide + 'salt',
      terminalThemeDark: tide + 'deep',
      terminalThemeLight: tide + 'salt',
      // What Tide's page recommends, so that the water shows.
      terminalBackgroundOpacity: 0.3,
      pluginIconTheme: 'plugin:local.orkit-marks/marks'
    })
  })
  // The terminal alone, below the changes and beside the file list.
  const below = { x: 3, y: 398, width: 752, height: 402 }
  await size(1280, below.width, 1440)
  await theme('dark')
  for (const name of ['Opt out', 'Keep Minimal', 'Stay in terminal']) {
    await button(name).click({ timeout: 4000 }).catch(() => {})
    // A message in the corner can cover the next one.
    for (const close of await page.locator('[data-sonner-toast] button').all()) {
      await close.click({ timeout: 500 }).catch(() => {})
    }
  }
  await page.getByText('main', { exact: true }).first().click()
  await button(/^Source Control/).click()
  await page.getByText('View all').click()
  await explorer.click()
  await page.getByText('src', { exact: true }).last().click()
  await closeNews()
  await button('Show floating workspace').click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Hide Floating Workspace' }).click()
  // Close the list of projects, and put the terminal below the changes.
  await page.getByRole('button', { name: 'Toggle sidebar', exact: true }).click()
  await page.getByText('tidepool-cafe', { exact: true }).first().click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Move Tab to Split' }).click()
  await page.getByRole('menuitem', { name: 'Down' }).click()
  await sleep(1500)
  // The prompt of a new shell contains the names of the person and the computer.
  await page.keyboard.type(`PS1='\\[\\e[36m\\]\\W\\[\\e[0m\\] \\[\\e[32m\\]$\\[\\e[0m\\] '; PATH='${dirname(process.execPath)}':$PATH; clear`)
  await page.keyboard.press('Enter')
  await sleep(500)
  await page.keyboard.type('git status --short && node --test')
  await page.keyboard.press('Enter')
  await sleep(2500)

  await holdWater()
  const moonlight = await capture(below)
  await theme('light')
  await holdWater()
  const day = await capture(below)

  // The listing shows the picture of Reef about 390 pixels wide, so it contains only a few rows of
  // the file list, as large as they get.
  git('rm', '-q', ...leaves)
  for (const [path, text] of Object.entries(joins)) write(path, text)
  git('add', ...Object.keys(joins))
  git('commit', '-q', '-m', 'Sort the kitchen')
  write('src/kitchen-orders.rs', 'fn main() { println!("One kelp latte") }\n')
  const part = 376
  await size(960, 190, 712)
  const edge = await explorer.boundingBox()
  await page.mouse.move(edge.x - 9, 300)
  await page.mouse.down()
  await page.mouse.move(956 - part, 300, { steps: 5 })
  await page.mouse.up()
  await page.mouse.move(200, 590)
  await page.getByText('seaside-theme.css', { exact: true }).waitFor()
  await page.getByText('receipt.go', { exact: true }).waitFor({ state: 'detached' })
  await sleep(2500)
  const top = await page.getByText('src', { exact: true }).last().boundingBox()
  // The left half of the list: the eight rows below `src`, none of them cut.
  const clip = { x: 960 - part, y: Math.round(top.y + top.height / 2 + 14), width: 190, height: 205 }
  const light = await capture(clip)
  await theme('dark')
  const dark = await capture(clip)
  await browser.close()

  const own = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  try {
    const wide = 'width="1440"'
    const half = 'width="712"'
    const { image, picture, save } = listing
    save('plugins/tide/images/moonlight.png', await picture(own, 'tide', 'Code by moonlight.', image(moonlight, wide)), folder)
    save('plugins/tide/images/day.png', await picture(own, 'tide', 'Or by day.', image(day, wide)), folder)
    save('plugins/marks/images/shapes.png', await picture(own, 'marks', 'Find files by shape.', image(dark, half), image(light, half)), folder)
  } finally {
    await own.close()
  }
}

async function run() {
  if (process.platform !== 'darwin') throw Error('These screenshots need macOS')
  prepare()
  const port = 46799
  const child = spawn(
    join(app, 'Contents/MacOS/Orca'),
    [
      '--user-data-dir=' + data,
      '--use-mock-keychain',
      '--password-store=basic',
      // Without this, the pictures carry the color profile of your display.
      '--force-color-profile=srgb',
      '--remote-debugging-port=' + port
    ],
    { env, stdio: 'ignore' }
  )
  try {
    await shoot(port, child)
  } finally {
    await stop(child)
    rmSync(temp, { recursive: true, force: true })
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
