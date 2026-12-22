// Copy the plugins of the current workspace to the one folder Orca loads them from for development.
// The copies get names of their own. Orca adds the publisher to names that two plugins share.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const plugins = ['tide', 'marks', 'pod']
const ignored = ['.orca', 'node_modules', '.DS_Store']
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const contributions = manifest => Object.values(manifest.contributes ?? {}).flat()

// Every name Orca shows for a plugin, compared the way Orca compares them.
export const shownNames = ({ name, contributes }) =>
  [name, ...contributions({ contributes }).map(item => item.title ?? item.name)]
const sameName = name => name.trim().toLocaleLowerCase()

function releasedNames(workspace) {
  const releases = json(join(workspace, 'orca-catalog.json')).plugins.flatMap(plugin => plugin.releases)
  const manifests = plugins.map(plugin => json(join(workspace, 'plugins', plugin, 'orca-plugin.json')))
  return new Set([
    ...releases.flatMap(release => [release.name, ...release.contributes.map(item => item.name)]),
    ...manifests.flatMap(shownNames)
  ].map(sameName))
}

function rename(folder) {
  const file = join(folder, 'orca-plugin.json')
  const { name } = json(file)
  for (const path of readdirSync(folder, { recursive: true })) {
    if (!path.endsWith('.md') && path !== 'orca-plugin.json') continue
    const text = readFileSync(join(folder, path), 'utf8')
    writeFileSync(join(folder, path), text.replaceAll(name, name + ' Dev'))
  }
  const manifest = json(file)
  for (const item of contributions(manifest)) {
    if (item.title && !item.title.includes(name)) item.title += ' Dev'
  }
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')
  return manifest
}

export function copyPlugins(workspace, target) {
  if (!relative(resolve(workspace), resolve(target)).startsWith('..')) {
    throw Error('Choose a folder outside the repository: ' + target)
  }
  const released = releasedNames(workspace)
  for (const plugin of plugins) {
    const old = join(target, plugin)
    if (!existsSync(old)) continue
    const manifest = join(old, 'orca-plugin.json')
    if (!existsSync(manifest) || !json(manifest).name.endsWith(' Dev')) throw Error('Not a development copy: ' + old)
  }
  mkdirSync(target, { recursive: true })
  for (const name of readdirSync(target)) {
    if (name.startsWith('.staging-')) rmSync(join(target, name), { recursive: true })
  }
  // Orca approves Pod for its real path, so the folders are replaced and never linked. Each one
  // moves into place complete, after all three are ready.
  const staging = mkdtempSync(join(target, '.staging-'))
  try {
    for (const plugin of plugins) {
      const copy = join(staging, plugin)
      cpSync(join(workspace, 'plugins', plugin), copy, { recursive: true, filter: path => !ignored.includes(basename(path)) })
      const taken = shownNames(rename(copy)).filter(name => released.has(sameName(name)))
      if (taken.length) throw Error('A release already uses the name ' + taken.join(', '))
    }
    for (const plugin of plugins) {
      const folder = join(target, plugin)
      const old = join(staging, plugin + '-old')
      if (existsSync(folder)) renameSync(folder, old)
      try {
        renameSync(join(staging, plugin), folder)
      } catch (error) {
        if (existsSync(old)) renameSync(old, folder)
        throw error
      }
    }
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
  return plugins.map(plugin => join(target, plugin))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = resolve(process.argv[2] ?? join(homedir(), 'Library/Application Support/orkit-dev'))
  const folders = copyPlugins(process.cwd(), target)
  // Never name a folder here. That would load it, and a Pod that waits for approval stops the loaded one.
  const cli = process.env.ORCA_CLI_COMMAND || 'orca'
  const { result } = JSON.parse(execFileSync(cli, ['plugin', 'dev', 'reload', '--json'], { encoding: 'utf8' }))
  for (const folder of folders) {
    const { name, version } = json(join(folder, 'orca-plugin.json'))
    const loaded = result.plugins.find(plugin => plugin.isDev && plugin.name === name)
    console.log(name, version, loaded ? loaded.status : 'is copied. Load it once: orca plugin dev load "' + folder + '"')
  }
}
