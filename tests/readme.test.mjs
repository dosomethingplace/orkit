import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const github = 'https://github.com/dosomethingplace/orkit/blob/main/'
const languages = ['README.md', 'README.ko.md', 'README.zh-CN.md', 'README.ja.md', 'README.es.md', 'README.pt-BR.md']
const plugins = ['tide', 'marks', 'pod']
const read = path => readFileSync(new URL(path, root), 'utf8')

function mentions(path, value, what) {
  assert.match(read(path), new RegExp('\\b' + value + '\\b'), path + ' should say ' + value + ' ' + what)
}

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

test('READMEs give the current number of icons and mappings in Reef', () => {
  const icons = readdirSync(new URL('plugins/marks/icons/', root)).filter(name => name.endsWith('.svg'))
  const { fileNames, fileExtensions, folderNames } = JSON.parse(read('plugins/marks/icons/theme.json'))
  const count = names => Object.keys(names).length
  for (const file of languages) {
    mentions(file, icons.length, 'icons')
    mentions('plugins/marks/' + file, icons.length, 'icons')
    mentions('plugins/marks/' + file, count(fileNames), 'filenames')
    mentions('plugins/marks/' + file, count(fileExtensions), 'extensions')
    mentions('plugins/marks/' + file, count(folderNames), 'folder names')
  }
})

test('the installation guide and Pod READMEs name the Orca version that Pod requires', () => {
  const version = JSON.parse(read('plugins/pod/orca-plugin.json')).engines.orca.replace('>=', '')
  for (const path of ['INSTALL.md', ...languages.map(file => 'plugins/pod/' + file)]) {
    mentions(path, version, 'as the required Orca version')
  }
})

// Orca installs only the folder of a plugin, so each one carries its own copy.
test('every plugin ships the license and brand terms of Orkit', () => {
  for (const plugin of plugins) {
    for (const file of ['LICENSE', 'BRAND.md']) {
      assert.equal(read('plugins/' + plugin + '/' + file), read(file), plugin + '/' + file)
    }
  }
})
