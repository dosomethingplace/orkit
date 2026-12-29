// Draw the covers and the listing pictures that need neither Orca nor the panel of Pod:
// node scripts/shoot-listing.cjs [folder]
// Without a folder they replace the ones in the repository. The other pictures come from
// shoot-orca.cjs and shoot-pod.cjs, which put what they capture on the cards below.
//
// A cover is one scene made of the plugin's name. A picture says one thing in its title.
// The titles use Figtree, which this loads from Google Fonts.
const { mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs')
const { basename, dirname, join } = require('node:path')
const { chromium } = require('playwright')
const { colors, night, paint, seconds } = require('./render-tide.cjs')

const root = join(__dirname, '..')
const brand = { tide: '#ff6b38', marks: '#75ded0', pod: '#82b8ff' }

function save(path, data, folder) {
  const target = folder ? join(folder, basename(dirname(dirname(path))) + '-' + basename(path)) : join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, data)
  console.log(target, Math.round(data.length / 1024) + ' KB')
}

const style = `<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@700;800&display=block" rel="stylesheet"><style>
  * { box-sizing: border-box }
  body { margin: 0; width: 1600px; height: 1000px; overflow: hidden; position: relative; font-family: Figtree; color: #080d11 }
  h1 { margin: 0; font-weight: 800; font-size: 116px; line-height: 1; letter-spacing: -.035em; position: absolute; left: 78px; top: 66px; white-space: nowrap }
  .card { position: absolute; left: 80px; top: 232px; width: 1440px; height: 768px; border-radius: 32px 32px 0 0; overflow: hidden; background: #080d11 }
  .parts { display: flex; gap: 16px; background: none; border-radius: 0 }
  .parts > * { flex: 1; position: relative; overflow: hidden; border-radius: 32px 32px 0 0 }
  .card img { display: block }
</style>`

async function shoot(browser, html) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.setContent(style + html)
  await page.evaluate(async () => {
    const found = await Promise.all(['700', '800'].map((weight) => document.fonts.load(weight + ' 20px Figtree')))
    if (found.some((faces) => !faces.length)) throw Error('Figtree did not load')
    await document.fonts.ready
    await Promise.all([...document.images].map((image) => image.decode()))
  })
  const data = await page.screenshot()
  await page.close()
  return data
}
// Every picture is a title above a card of 1440 by 768 that runs off the bottom. Several parts share the
// card, 16 apart.
const picture = (browser, plugin, title, ...parts) =>
  shoot(browser, `<body style="background:${brand[plugin]}"><h1>${title}</h1>` + (parts.length > 1
    ? `<div class="card parts">${parts.map((part) => `<div>${part}</div>`).join('')}</div>`
    : `<div class="card">${parts[0]}</div>`))
const image = (data, attributes = '', type = 'png') =>
  `<img src="data:image/${type};base64,${data.toString('base64')}" ${attributes}>`

async function cover(browser, plugin) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.setContent('<style>body { margin: 0 } svg { display: block }</style>' + readFileSync(join(root, 'assets/brand/artwork', plugin + '-cover.svg'), 'utf8'))
  return page.screenshot()
}

// Five moments of the night that Tide plays, from moonrise to moonset, each with the moon in the middle.
async function moons(browser) {
  const page = await browser.newPage()
  await page.addScriptTag({ content: night.toString() + paint.toString() })
  const strips = []
  for (const time of [5, 17, 29, 41, 53]) {
    const data = await page.evaluate(([color, time, seconds]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1728, height: 1080 })
      const c = canvas.getContext('2d', { alpha: false })
      c.scale(0.9, 0.9)
      paint(c, color, time, seconds)
      return canvas.toDataURL('image/png').split(',')[1]
    }, [colors('dark'), time, seconds])
    const left = Math.round(138 - 0.9 * night(time, seconds).moon.x)
    strips.push(image(Buffer.from(data, 'base64'), `style="position:absolute;left:${left}px;top:-262px"`))
  }
  return picture(browser, 'tide', 'A whole night, every minute.', ...strips)
}

const theme = JSON.parse(readFileSync(join(root, 'plugins/marks/icons/theme.json')))
const icons = readdirSync(join(root, 'plugins/marks/icons')).filter((name) => name.endsWith('.svg')).sort()
const icon = (path, attributes) => image(readFileSync(join(root, 'plugins/marks', path)), attributes, 'svg+xml')

// One file of each language, so the icon is the one that Reef really gives it.
const languages = { py: 'Python', rs: 'Rust', swift: 'Swift', lua: 'Lua', php: 'PHP', gleam: 'Gleam', dart: 'Dart', svelte: 'Svelte', pl: 'Perl', scala: 'Scala' }
const creatures = (browser) =>
  picture(browser, 'marks', 'Python is a sea serpent.', `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:50px 0;padding:70px 30px;text-align:center;color:#fbf8ef;font-weight:700;font-size:40px">
    ${Object.entries(languages).map(([extension, name]) => `<div>${icon(theme.fileExtensions[extension], 'width="222" height="222" style="margin:0 auto 18px"')}${name}</div>`).join('')}</div>`)
const all = (browser) =>
  picture(browser, 'marks', `${icons.length} icons, ${Object.keys(theme.fileExtensions).length} extensions.`, `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:28px 26px;padding:52px 40px">
    ${icons.map((name) => icon('icons/' + name, 'width="72" height="72"')).join('')}</div>`)

// Pod does read the titles of chats, so this says messages.
const promises = ['reads files', 'reads messages', 'sends data out', 'controls agents']
const watches = (browser) =>
  picture(browser, 'pod', 'Pod only watches.', `<div style="color:#fbf8ef;font-weight:800;font-size:84px;letter-spacing:-.03em;line-height:1.06;padding:104px 72px;display:grid;grid-template-columns:620px 1fr;gap:120px 24px">
    ${promises.map((one) => `<div><span style="color:${brand.pod}">Never</span><br>${one}</div>`).join('')}</div>`)

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  try {
    await Promise.all(
      Object.entries({
        'tide/images/cover.png': cover(browser, 'tide'),
        'marks/images/cover.png': cover(browser, 'marks'),
        'pod/images/cover.png': cover(browser, 'pod'),
        'tide/images/night.png': moons(browser),
        'marks/images/creatures.png': creatures(browser),
        'marks/images/icons.png': all(browser),
        'pod/images/watches.png': watches(browser)
      }).map(async ([path, data]) => save('plugins/' + path, await data, process.argv[2]))
    )
  } finally {
    await browser.close()
  }
}
module.exports = { image, picture, save }
if (require.main === module) {
  run().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
