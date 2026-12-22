// Check Reef's icons in Chromium. Orca also reads them with the browser's XML parser, and shows its default icon
// for a file that does not parse. Pass a folder to check other icons.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { readFileSync, readdirSync } = require('node:fs')
const { join } = require('node:path')
const { after, before, test } = require('node:test')

const folder = process.argv[2] || join(__dirname, '../plugins/marks/icons')
let browser, page
const complaints = []
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  page = await browser.newPage()
  // Chromium reports broken path data and numbers here.
  page.on('console', message => complaints.push(message.text()))
})
after(() => browser?.close())

for (const file of readdirSync(folder).filter(name => name.endsWith('.svg'))) {
  test(file + ' parses and draws something', async () => {
    complaints.length = 0
    const problem = await page.evaluate(source => {
      const parsed = new DOMParser().parseFromString(source, 'image/svg+xml')
      const error = parsed.querySelector('parsererror')
      if (error) return error.textContent
      const icon = parsed.documentElement
      if (!(icon instanceof SVGSVGElement)) return 'The root is not an SVG'
      document.body.replaceChildren(icon)
      icon.innerHTML = icon.innerHTML // Chromium reports broken values only for shapes made in the page.
      const { width, height } = icon.getBBox()
      return width || height ? '' : 'The drawing is empty'
    }, readFileSync(join(folder, file), 'utf8'))
    assert.equal(problem, '')
    assert.deepEqual(complaints, [])
  })
}
