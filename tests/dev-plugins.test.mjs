import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copyPlugins, shownNames } from '../scripts/dev-plugins.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const plugins = ['tide', 'marks', 'pod']
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 2 ** 28 })

function temporary(t) {
  const folder = mkdtempSync(join(tmpdir(), 'orkit-dev-'))
  t.after(() => rmSync(folder, { recursive: true }))
  return folder
}

function files(folder) {
  return Object.fromEntries(readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(file => file.isFile())
    .map(file => join(file.parentPath, file.name))
    .map(path => [path.slice(folder.length + 1), readFileSync(path)])
    .sort(([one], [two]) => one < two ? -1 : 1))
}

test('Development copies share no name with a release', t => {
  const target = temporary(t)
  copyPlugins(root, target)
  const names = plugins.map(plugin => shownNames(json(join(target, plugin, 'orca-plugin.json'))))
  assert.deepEqual(names, [
    ['Orkit Tide Dev', 'Orkit Tide Dev · Deep', 'Orkit Tide Dev · Salt', 'Orkit Tide Dev · Deep', 'Orkit Tide Dev · Salt'],
    ['Orkit Reef Dev', 'Orkit Reef Dev'],
    ['Orkit Pod Dev', 'Orkit Pod Dev']
  ])
  const released = json(join(root, 'orca-catalog.json')).plugins.flatMap(({ releases }) => releases)
    .flatMap(({ name, contributes }) => [name, ...contributes.map(item => item.name)])
  for (const name of names.flat()) assert.ok(!released.includes(name), name)
})

test('Development copies differ from the workspace in names only', t => {
  const target = temporary(t)
  copyPlugins(root, target)
  const tracked = git('ls-files', '-z', 'plugins').toString().split('\0').filter(Boolean)
  for (const path of tracked) {
    const original = readFileSync(join(root, path))
    const copy = readFileSync(join(target, path.slice('plugins/'.length)))
    if (path.endsWith('/orca-plugin.json')) {
      assert.deepEqual(JSON.parse(copy.toString().replaceAll(' Dev', '')), JSON.parse(original), path)
    } else if (path.endsWith('.md')) {
      assert.equal(copy.toString().replaceAll(/(Orkit (Tide|Reef|Pod)) Dev/g, '$1'), original.toString(), path)
    } else {
      assert.ok(copy.equals(original), path)
    }
  }
})

test('A candidate that fails leaves the previous copies as they were', t => {
  const folder = temporary(t)
  const [workspace, target] = [join(folder, 'workspace'), join(folder, 'copies')]
  for (const path of ['plugins', 'orca-catalog.json']) cpSync(join(root, path), join(workspace, path), { recursive: true })
  copyPlugins(workspace, target)
  const before = files(target)

  const catalog = json(join(workspace, 'orca-catalog.json'))
  catalog.plugins.at(-1).releases[0].name = 'orkit pod dev '
  writeFileSync(join(workspace, 'orca-catalog.json'), JSON.stringify(catalog))
  writeFileSync(join(workspace, 'plugins/tide/new.txt'), 'new')
  assert.throws(() => copyPlugins(workspace, target), /already uses the name Orkit Pod Dev/)
  assert.deepEqual(files(target), before)
  assert.deepEqual(readdirSync(target).sort(), [...plugins].sort())
})

test('Copies never replace a plugin folder that people edit', t => {
  const target = temporary(t)
  cpSync(join(root, 'plugins/tide'), join(target, 'tide'), { recursive: true })
  const before = files(target)
  assert.throws(() => copyPlugins(root, target), /Not a development copy/)
  assert.deepEqual(files(target), before)
  assert.throws(() => copyPlugins(root, join(root, 'plugins')), /outside the repository/)
})

test('A later candidate replaces the whole copy, after an interrupted one too', t => {
  const target = temporary(t)
  copyPlugins(root, target)
  const complete = files(target)
  writeFileSync(join(target, 'tide/removed-later.txt'), 'old')
  rmSync(join(target, 'pod'), { recursive: true })
  mkdirSync(join(target, '.staging-stopped/pod'), { recursive: true })
  copyPlugins(root, target)
  assert.deepEqual(files(target), complete)
  assert.deepEqual(readdirSync(target).sort(), [...plugins].sort())
})

test('Nothing that ships carries a development name', () => {
  const dev = /Orkit (Tide|Reef|Pod) Dev/i
  const paths = git('ls-files', '-z', 'plugins', 'assets', 'orca-catalog.json', 'README*.md', 'INSTALL.md', 'preview.html')
    .toString().split('\0').filter(Boolean)
  for (const path of ['orca-catalog.json', 'README.ko.md', 'plugins/pod/README.md', 'assets/brand/artwork/pod-cover.svg']) {
    assert.ok(paths.includes(path), path)
  }
  for (const path of paths) assert.doesNotMatch(readFileSync(join(root, path), 'latin1'), dev, path)
  for (const plugin of plugins) {
    for (const name of shownNames(json(join(root, 'plugins', plugin, 'orca-plugin.json')))) assert.doesNotMatch(name, /\bDev\b/i)
    // The release ZIPs hold the same files, but compressed.
    assert.doesNotMatch(git('archive', '--format=tar', 'HEAD:plugins/' + plugin).toString('latin1'), dev, plugin + ' ZIP')
  }
})
