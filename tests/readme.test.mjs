import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const github = 'https://github.com/qpwoei0123/orkit/blob/main/'
const languages = ['README.md', 'README.ko.md', 'README.zh-CN.md', 'README.ja.md', 'README.es.md', 'README.pt-BR.md']
const plugins = ['tide', 'marks', 'pod']

function checkLinks(folder, file) {
  const url = new URL(folder + file, root)
  const text = readFileSync(url, 'utf8')
  const switches = [...text.matchAll(/href="(README[^"]*)"/g)].map(match => match[1])
  assert.deepEqual(switches.sort(), languages.filter(name => name !== file).sort(), url.pathname)
  for (const [, target] of text.matchAll(/\]\(([^)#]+)/g)) {
    const link = target.startsWith(github) ? new URL(target.slice(github.length), root) : new URL(target, url)
    if (link.protocol === 'file:') assert.ok(existsSync(link), link.pathname)
  }
  return text
}

for (const file of languages) {
  test(file + ' keeps the selected language across the catalog and all three plugins', () => {
    const home = checkLinks('', file)
    for (const plugin of plugins) {
      const folder = 'plugins/' + plugin + '/'
      const page = checkLinks(folder, file)
      assert.equal(home.split('](' + folder + file + ')').length - 1, 2, folder)
      assert.ok(page.includes('[Orkit](' + github + file + ')'), folder)
    }
  })
}
