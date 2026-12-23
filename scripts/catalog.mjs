// Only the local plugins explicitly listed in orca-catalog.json are released.
// Never push, fetch, retag or silently replace an existing release.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const filename = 'orca-catalog.json'
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const catalog = json(filename)
const cli = process.env.ORCA_CLI_COMMAND || 'orca'
const run = (cmd, ...args) => execFileSync(cmd, args, {encoding:'utf8'}).trim()
function plugin(action, path) {
  return JSON.parse(run(cli, 'plugin', action, path, '--json')).result
}

function preview(folder, theme) {
  const {base, tokens} = json(folder + '/' + theme.path)
  return {
    label: theme.title, base,
    background: tokens['--background'], foreground: tokens['--foreground'],
    accent: tokens['--primary'], surface: tokens['--sidebar']
  }
}

// Orca generates ignored development types inside .orca, but inspect hashes them.
// Exclude only this ignored directory and still check all other working files.
function workingHash(folder) {
  const local = folder + '/.orca'
  if (!existsSync(local)) return plugin('inspect', folder).contentHash
  if (run('git', 'ls-files', '--', local) || !run('git', 'check-ignore', local)) {
    throw Error('Expected ignored Orca development files in ' + local)
  }
  const temp = mkdtempSync('.orkit-inspect-')
  try {
    const copy = temp + '/plugin'
    cpSync(folder, copy, { recursive: true, filter: path => path !== local })
    return plugin('inspect', copy).contentHash
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

const write = process.argv[2] === '--write'
if (!write && process.argv[2] !== '--check') throw Error('Use --check or --write')
const previous = json(filename)
for (const item of catalog.plugins) {
  const folder = item.source.path
  if (!/^plugins\/[a-z0-9-]+$/.test(folder)) throw Error('Unexpected plugin path: ' + folder)
  const {entry, sourcePath, note} = plugin('release-entry', folder)
  if (note || !entry || sourcePath !== folder) throw Error(note || 'Check ' + folder)
  if (workingHash(folder) !== entry.contentHash) {
    throw Error('Commit all plugin files before updating ' + folder)
  }
  const manifest = json(folder + '/orca-plugin.json')
  if (item.id !== catalog.owner + '.' + manifest.id) throw Error('Check publisher and id for ' + folder)
  // The listing shows this text, and Orca itself does not compare the two.
  if (item.description !== manifest.description) {
    if (!write) throw Error('The description of ' + folder + ' differs from its manifest. Run node scripts/catalog.mjs --write')
    item.description = manifest.description
  }
  const themes = manifest.contributes?.themes ?? []
  if (themes.length) entry.themePreview = themes.slice(0, 4).map(theme => preview(folder, theme))
  const latest = item.releases[0]
  if (latest?.version === entry.version) {
    // The catalog itself lives in a later commit. Retain the original release pin.
    if (!/^[a-f0-9]{40}$/.test(latest.commit) ||
        run('git', 'rev-parse', latest.commit + ':' + folder) !== run('git', 'rev-parse', 'HEAD:' + folder)) {
      throw Error('Plugin changed without a new version or invalid commit: ' + folder)
    }
    entry.commit = latest.commit
    if (!isDeepStrictEqual(latest, entry)) throw Error('Release metadata mismatch: ' + folder)
  } else {
    if (item.releases.some(old => old.version === entry.version)) throw Error('Version already released: ' + folder)
    // Listing images resolve against the current catalog, not an older plugin commit.
    if (latest) delete latest.images
    item.releases.unshift(entry)
  }
  console.log(item.id, entry.version, entry.commit.slice(0, 8), entry.contentHash.slice(0, 12))
}

if (write && !isDeepStrictEqual(previous, catalog)) {
  const temp = mkdtempSync('.orkit-catalog-')
  try {
    const candidate = temp + '/' + filename
    writeFileSync(candidate, JSON.stringify(catalog, null, 2) + '\n')
    for (const {source} of catalog.plugins) {
      const images = source.path + '/images'
      if (existsSync(images)) cpSync(images, temp + '/' + images, {recursive: true})
    }
    plugin('validate', candidate)
    renameSync(candidate, filename)
  } finally {
    rmSync(temp, {recursive: true, force: true})
  }
} else if (!isDeepStrictEqual(previous, catalog)) {
  throw Error('Run node scripts/catalog.mjs --write to include the new versions')
}
plugin('validate', filename)
