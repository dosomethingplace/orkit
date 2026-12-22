import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const read = path => readFileSync(new URL('../plugins/' + path, import.meta.url), 'utf8')
const data = path => JSON.parse(read(path))
const tide = data('tide/orca-plugin.json')
const marks = data('marks/orca-plugin.json')

const mix = (rows, color) => rows.map(row => row.reduce((sum, weight, i) => sum + weight * color[i], 0))

function linear(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i)
  return hex.slice(1).match(/../g).map(byte => {
    const value = parseInt(byte, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
}

function luminance(hex) {
  return mix([[.2126, .7152, .0722]], linear(hex))[0]
}

function contrast(ink, paper) {
  const a = luminance(ink), b = luminance(paper)
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
}

function readable(ink, paper, name) {
  const ratio = contrast(ink, paper)
  assert.ok(ratio >= 4.5, name + ' ' + ink + ' on ' + paper + ' = ' + ratio.toFixed(2))
}

// Machado, Oliveira and Fernandes (2009), full severity, for linear RGB.
const colorBlind = {
  protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]]
}

// OKLab distance times 100. About 2 is the smallest difference people notice between two swatches.
function distance(one, two, vision) {
  const [a, b] = [one, two].map(hex => {
    const seen = (vision ? mix(colorBlind[vision], linear(hex)) : linear(hex)).map(value => Math.min(1, Math.max(0, value)))
    const cones = mix([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566],
      [.0883024619, .2817188376, .6299787005]], seen).map(Math.cbrt)
    return mix([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099],
      [.0259040371, .7827717662, -.8086757660]], cones)
  })
  return 100 * Math.hypot(...a.map((value, i) => value - b[i]))
}

// The most specific matching scope wins, as in TextMate themes.
function paint(theme, token) {
  const matches = theme.tokenColors.flatMap(rule => [rule.scope].flat()
    .filter(scope => token === scope || token.startsWith(scope + '.'))
    .map(scope => [scope.length, rule.settings.foreground]))
  return matches.sort((a, b) => b[0] - a[0])[0]?.[1]
}

test('Both packages contain only declarative artwork with no grants', () => {
  for (const plugin of [tide, marks]) {
    assert.equal(plugin.execution, 'data')
    assert.equal(plugin.main, undefined)
    assert.deepEqual(plugin.capabilities ?? [], [])
  }
})

// Orca stores the chosen theme by these IDs, so a new one drops the choice of everyone who has the plugin.
test('Plugins and themes keep the IDs that people have already chosen', () => {
  const ids = items => items.map(item => item.id)
  assert.deepEqual([tide.id, marks.id, data('pod/orca-plugin.json').id], ['orkit-tide', 'orkit-marks', 'orkit-pod'])
  assert.deepEqual(ids(tide.contributes.themes), ['deep', 'salt'])
  assert.deepEqual(ids(tide.contributes.terminalThemes), ['deep', 'salt'])
  assert.deepEqual(ids(marks.contributes.iconThemes), ['marks'])
})

for (const [id, mode] of [['deep', 'dark'], ['salt', 'light']]) {
  const app = tide.contributes.themes.find(item => item.id === id)
  const terminal = tide.contributes.terminalThemes.find(item => item.id === id)
  assert.ok(app && terminal, 'Tide lost the theme ID ' + id)
  const theme = data('tide/' + app.path)
  const palette = data('tide/' + terminal.path)
  const t = theme.tokens
  const ansi = palette.terminal

  test(id + ' pairs the right app, editor and terminal', () => {
    assert.equal(theme.base, mode)
    assert.equal(palette.mode, mode)
    assert.equal(app.title, terminal.title)
    assert.equal(ansi.background, t['--editor-surface'])
    assert.equal(ansi.foreground, t['--foreground'])
    assert.equal(ansi.cursor, t['--primary'])
    assert.equal(luminance(ansi.background) < luminance(ansi.foreground), mode === 'dark')
  })

  test(id + ' keeps text legible on work surfaces, selections and diffs', () => {
    for (const surface of ['card', 'popover', 'primary', 'secondary', 'accent', 'muted',
      'sidebar', 'sidebar-primary', 'sidebar-accent', 'worktree-sidebar', 'worktree-sidebar-accent',
      'tab-active', 'chat-inline-code', 'chat-selection', 'host-badge']) {
      readable(t['--' + surface + '-foreground'], t['--' + surface], surface)
    }
    for (const surface of ['background', 'chat-user-message', 'chat-code-block', 'editor-selection']) {
      readable(t['--foreground'], t['--' + surface], surface)
    }
    for (const state of ['added', 'removed']) {
      for (const part of ['background', 'emphasis', 'gutter']) {
        readable(t['--diff-' + state], t['--diff-' + state + '-' + part], state + ' ' + part)
      }
    }
    for (const state of ['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored']) {
      for (const surface of ['sidebar', 'worktree-sidebar-active', 'tab-active']) {
        readable(t['--git-decoration-' + state], t['--' + surface], state + ' ' + surface)
      }
    }
    for (const scope of ['comment', 'string', 'keyword', 'entity.name.function', 'constant.numeric']) {
      assert.ok(theme.tokenColors.some(rule => [rule.scope].flat().includes(scope)), scope)
    }
    for (const rule of theme.tokenColors) {
      readable(rule.settings.foreground, t['--editor-surface'], rule.name)
    }
  })

  test(id + ' makes the open tab stand out, with the left sidebar open or closed', () => {
    // Orca paints the tab strip like the sidebar while the sidebar is closed.
    for (const strip of ['tab-bar', 'sidebar', 'worktree-sidebar']) {
      const ratio = contrast(t['--tab-active'], t['--' + strip])
      assert.ok(ratio >= 1.2, 'open tab on ' + strip + ' = ' + ratio.toFixed(3))
      readable(t['--tab-inactive-foreground'], t['--' + strip], 'other tabs on ' + strip)
    }
    assert.equal(t['--tab-inactive'], undefined, 'a fixed color gives every other tab a box once the strip changes')
  })

  test(id + ' keeps links legible, and removed apart from added', () => {
    for (const surface of ['background', 'editor-surface', 'card', 'popover', 'chat-user-message', 'chat-code-block']) {
      readable(t['--text-link'], t['--' + surface], 'link on ' + surface)
    }
    const apart = (one, two, least, name) => {
      const gap = distance(one, two)
      assert.ok(gap >= least, name + ' ' + one + ' and ' + two + ' = ' + gap.toFixed(1))
    }
    apart(t['--diff-added'], t['--diff-removed'], 5, 'diff text')
    apart(t['--git-decoration-added'], t['--git-decoration-deleted'], 5, 'file names')
    apart(paint(theme, 'markup.inserted'), paint(theme, 'markup.deleted'), 5, 'markup')
    apart(ansi.green, ansi.red, 5, 'terminal')
    apart(ansi.brightGreen, ansi.brightRed, 5, 'bright terminal')
    for (const part of ['background', 'emphasis', 'gutter']) {
      apart(t['--diff-added-' + part], t['--diff-removed-' + part], 2, 'diff ' + part)
    }
  })

  test(id + ' supplies complete ANSI colors and legible cursor and selection', () => {
    readable(ansi.cursorAccent, ansi.cursor, 'cursor')
    readable(ansi.selectionForeground, ansi.selectionBackground, 'selection')
    const colors = ['black','red','green','yellow','blue','magenta','cyan','white']
    for (const color of colors) {
      const bright = 'bright' + color[0].toUpperCase() + color.slice(1)
      readable(ansi[color], ansi.background, color)
      readable(ansi[bright], ansi.background, bright)
      assert.notEqual(ansi[color], ansi[bright])
    }
  })

  test(id + ' keeps functions and constants apart for red-green color blindness', () => {
    for (const vision of Object.keys(colorBlind)) {
      for (const [blue, purple] of [
        [paint(theme, 'entity.name.function'), paint(theme, 'constant.language')],
        [paint(theme, 'entity.name.function'), paint(theme, 'constant.numeric')],
        [ansi.blue, ansi.magenta],
        [t['--chart-4'], t['--chart-5']]
      ]) {
        const gap = distance(blue, purple, vision) // Thin code strokes need more than two swatches do.
        assert.ok(gap >= 5, blue + ' and ' + purple + ' with ' + vision + ' = ' + gap.toFixed(1))
      }
    }
  })

  test(id + ' paints a unit like its number and keeps punctuation calmer than the code', () => {
    assert.equal(paint(theme, 'keyword.other.unit.px.css'), paint(theme, 'constant.numeric.css'))
    const mark = paint(theme, 'punctuation.separator.comma')
    assert.ok(mark, 'punctuation needs a Tide color')
    readable(mark, t['--editor-surface'], 'punctuation')
    assert.ok(contrast(mark, t['--editor-surface']) < contrast(t['--foreground'], t['--editor-surface']))
    assert.equal(paint(theme, 'punctuation.definition.string.begin'), paint(theme, 'string'))
    assert.equal(paint(theme, 'punctuation.definition.comment'), paint(theme, 'comment'))
  })
}

// The roles in the brand guide, by their English and Korean names, and where Tide uses them.
const roles = [
  ['You are here', '지금 여기', ['--tab-active', '--worktree-sidebar-active']],
  ['Needs attention', '확인 필요', ['--chart-1']],
  ['Failed', '실패', ['--git-decoration-deleted', '--diff-removed']],
  ['Working', '작업 중', ['--chart-4']],
  ['Completed', '완료', ['--chart-2', '--text-link']],
  ['Focus', '포커스', ['--ring', '--sidebar-ring', '--worktree-sidebar-ring']],
  ['Selection', '선택', ['--accent', '--sidebar-accent', '--worktree-sidebar-accent']]
]

for (const [language, file] of ['README.md', 'README.ko.md'].entries()) {
  test('The shared colors in assets/brand/' + file + ' match Tide', () => {
    const guide = readFileSync(new URL('../assets/brand/' + file, import.meta.url), 'utf8')
    const rows = [...guide.matchAll(/^\| (.+?) \| `(#\w+)` \| `(#\w+)` \| .+ \|$/gm)].map(match => match.slice(1))
    const [deep, salt] = ['dark', 'light'].map(mode => data('tide/themes/' + mode + '.json').tokens)
    for (const role of roles) {
      const found = rows.filter(row => row[0] === role[language])
      assert.equal(found.length, 1, role[language] + ' needs one row')
      for (const token of role[2]) {
        assert.deepEqual(found[0].slice(1), [deep[token], salt[token]], role[language] + ' and ' + token)
      }
    }
  })
}

const icons = data('marks/' + marks.contributes.iconThemes[0].path)
test('Reef distinguishes manifests, source, tests and open folders', () => {
  for (const file of ['orca-plugin.json', 'orca-catalog.json']) {
    assert.equal(icons.fileNames[file], 'icons/orkit.svg')
  }
  assert.equal(icons.fileExtensions.ts, 'icons/ts.svg')
  assert.equal(icons.fileExtensions['test.ts'], 'icons/test.svg')
  assert.notEqual(icons.icons.folder, icons.icons['folder-open'])
  for (const name of Object.keys(icons.folderNames)) {
    assert.ok(icons.folderNamesExpanded[name], name)
    assert.notEqual(icons.folderNames[name], icons.folderNamesExpanded[name])
  }
})

// Orca lowercases the name, tries it whole, then tries each dotted suffix from the longest.
function fileIcon(name) {
  const key = name.toLowerCase()
  const parts = key.split('.')
  const suffix = parts.map((_, i) => parts.slice(i + 1).join('.')).find(end => icons.fileExtensions[end])
  return icons.fileNames[key] ?? icons.fileExtensions[suffix] ?? icons.icons.file
}

test('Reef recognises the purpose of a file before its language', () => {
  const expected = {
    config: ['vite.config.ts', 'tailwind.config.js', 'eslint.config.mjs', 'tsconfig.json', '.babelrc', '.eslintrc.cjs',
      'CMakeLists.txt', 'main.tf'],
    test: ['tide.test.mjs', 'tide.spec.cts', 'login.e2e.ts', 'vite.config.test.ts'],
    key: ['.env', '.env.local', '.env.example', '.env.staging', '.env.dev', '.env.prod', '.env.template',
      '.env.development.local', '.env.production.local', 'id_ed25519.pub'],
    readme: ['README.md', 'README.ko.md', 'README.ja.md', 'README.zh-CN.md', 'README.es.md', 'README.pt-BR.md'],
    container: ['Dockerfile', 'Dockerfile.dev', 'Dockerfile.api', 'Dockerfile.web', 'Dockerfile.production', 'Containerfile'],
    package: ['package.json', 'Gemfile', 'requirements.txt'],
    lock: ['go.sum', 'package-lock.json'],
    java: ['build.gradle.kts', 'settings.gradle.kts'],
    ts: ['tide.ts', 'config.ts'],
    json: ['data.json', 'site.webmanifest'],
    code: ['tide.proto', 'Main.hs'],
    file: ['notes.txt', 'unknown.zzz']
  }
  for (const [icon, names] of Object.entries(expected)) {
    for (const name of names) assert.equal(fileIcon(name), 'icons/' + icon + '.svg', name)
  }
})

test('Reef writes every name in lowercase, because Orca lowercases names before the lookup', () => {
  for (const key of ['fileNames', 'fileExtensions', 'folderNames', 'folderNamesExpanded']) {
    for (const name of Object.keys(icons[key])) assert.equal(name, name.toLowerCase())
  }
})

test('Generated folders recede and stay legible, while everyday folders keep their color', () => {
  const color = path => read('marks/' + path).match(/fill="(#[0-9a-f]{6})"/i)[1]
  const chroma = path => {
    const channels = color(path).slice(1).match(/../g).map(byte => parseInt(byte, 16))
    return Math.max(...channels) - Math.min(...channels)
  }
  for (const name of ['node_modules', 'dist', 'build', 'out', 'target', 'coverage', 'vendor', '.venv', '__pycache__', '.next']) {
    const quiet = icons.folderNames[name]
    assert.ok(quiet, name)
    for (const vivid of [icons.icons.folder, icons.folderNames.src, icons.folderNames.tests, icons.folderNames.docs]) {
      assert.ok(chroma(quiet) < chroma(vivid) / 2, name + ' is as loud as ' + vivid)
    }
    for (const mode of ['dark', 'light']) {
      const sidebar = data('tide/themes/' + mode + '.json').tokens['--sidebar']
      assert.ok(contrast(color(quiet), sidebar) >= 3, name + ' fades into the ' + mode + ' sidebar')
    }
  }
  for (const [name, like] of [['server', 'src'], ['hooks', 'src'], ['fixtures', 'tests'], ['fonts', 'assets'], ['examples', 'docs']]) {
    assert.equal(icons.folderNames[name], icons.folderNames[like], name)
    assert.equal(icons.folderNamesExpanded[name], icons.folderNamesExpanded[like], name)
  }
})

test('The preview page speaks English, the default language', () => {
  const page = readFileSync(new URL('../preview.html', import.meta.url), 'utf8')
  assert.match(page, /<html lang="en">/)
  assert.doesNotMatch(page, /\p{Script=Hangul}/u)
})

// Reads the plain SVG that Reef uses: nested tags with quoted attributes, no text or comments.
function checkSvg(text, name) {
  const tag = /\s*<(\/?)([a-z]\w*)((?:\s+[\w:-]+="[^"<&]*")*)\s*(\/?)>/gy
  const open = []
  let shapes = 0, end = 0
  for (const [all, closing, element, list, single] of text.matchAll(tag)) {
    assert.ok(open.length > 0 || end === 0, name + ' has more than one root')
    end += all.length
    if (closing) {
      assert.equal(element, open.pop(), name + ' closes the wrong tag')
      continue
    }
    const pairs = [...list.matchAll(/([\w:-]+)="([^"]*)"/g)].map(match => match.slice(1))
    const attributes = Object.fromEntries(pairs)
    assert.equal(Object.keys(attributes).length, pairs.length, name + ' repeats an attribute')
    if (end === all.length) {
      assert.equal(element, 'svg', name)
      assert.equal(attributes.xmlns, 'http://www.w3.org/2000/svg', name)
      assert.equal(attributes.viewBox, '0 0 16 16', name)
    } else {
      assert.ok(['path', 'circle'].includes(element), name + ' has an unknown shape: ' + element)
      if (element === 'path') checkPath(attributes.d, name)
      else assert.ok(['cx', 'cy', 'r'].every(key => Number(attributes[key]) > 0), name + ' has a broken circle')
      shapes++
    }
    if (!single) open.push(element)
  }
  assert.equal(text.slice(end).trim(), '', name + ' is malformed')
  assert.deepEqual(open, [], name + ' leaves a tag open')
  assert.ok(shapes > 0, name + ' is empty')
}

function checkPath(d = '', name) {
  const takes = { M: 2, L: 2, H: 1, V: 1, Q: 4, T: 2, C: 6, S: 4, A: 7, Z: 0 }
  assert.match(d, /^M[\d\s.,MLHVQTCSAZ-]+$/i, name + ' has broken path data')
  for (const [, command, values] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const count = values.match(/-?(?:\d+\.?\d*|\.\d+)/g)?.length ?? 0
    const step = takes[command.toUpperCase()]
    assert.ok(step ? count > 0 && count % step === 0 : count === 0, name + ' has broken path data: ' + command + values)
  }
}

test('Every Reef mapping references a shipped, well-formed 16-unit vector, with no unused drawings', () => {
  const paths = new Set(['icons', 'fileNames', 'fileExtensions', 'folderNames', 'folderNamesExpanded']
    .flatMap(key => Object.values(icons[key])))
  const files = readdirSync(new URL('../plugins/marks/icons/', import.meta.url))
    .filter(file => file.endsWith('.svg')).map(file => 'icons/' + file)
  assert.deepEqual(paths, new Set(files))
  for (const path of paths) {
    checkSvg(read('marks/' + path), path)
  }
})
