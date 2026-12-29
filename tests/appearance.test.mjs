import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { blend, colorBlind, contrast, distance, lay, luminance } from './color.mjs'

const read = path => readFileSync(new URL('../plugins/' + path, import.meta.url), 'utf8')
const data = path => JSON.parse(read(path))
const tide = data('tide/orca-plugin.json')
const marks = data('marks/orca-plugin.json')

function readable(ink, paper, name) {
  const ratio = contrast(ink, paper)
  assert.ok(ratio >= 4.5, name + ' ' + ink + ' on ' + paper + ' = ' + ratio.toFixed(2))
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
  const keeps = (items, ids) => {
    for (const id of ids) assert.ok(items.some(item => item.id === id), 'lost the ID ' + id)
  }
  assert.deepEqual([tide.id, marks.id, data('pod/orca-plugin.json').id], ['orkit-tide', 'orkit-marks', 'orkit-pod'])
  keeps(tide.contributes.themes, ['deep', 'salt'])
  keeps(tide.contributes.terminalThemes, ['deep', 'salt'])
  keeps(marks.contributes.iconThemes, ['marks'])
})

for (const [id, mode] of [['deep', 'dark'], ['salt', 'light']]) {
  const app = tide.contributes.themes.find(item => item.id === id)
  const terminal = tide.contributes.terminalThemes.find(item => item.id === id)
  assert.ok(app && terminal, 'Tide lost the theme ID ' + id)
  const theme = data('tide/' + app.path)
  const palette = data('tide/' + terminal.path)
  const t = theme.tokens
  const ansi = palette.terminal

  // Orca's editor paints the page, then the selection or the current line, then the changed line, then
  // the changed words. A line that changed as a whole gets both diff colors in the opposite order.
  // Chats paint changed lines on a code block.
  const diff = (state, under) => {
    const [background, emphasis] = ['background', 'emphasis'].map(part => t['--diff-' + state + '-' + part])
    const line = lay(background, under)
    return { line, words: lay(emphasis, line), whole: lay(background, lay(emphasis, under)) }
  }
  const [page, selection] = [t['--editor-surface'], t['--editor-selection']]

  test(id + ' pairs the right app, editor and terminal', () => {
    assert.equal(theme.base, mode)
    assert.equal(palette.mode, mode)
    assert.equal(app.title, terminal.title)
    // The frame around the page is water, and the terminal is the same water.
    for (const frame of ['sidebar', 'worktree-sidebar', 'tab-bar']) assert.equal(t['--' + frame], ansi.background, frame)
    assert.notEqual(t['--editor-surface'], ansi.background, 'code stays on ' + (mode === 'dark' ? 'ink' : 'paper'))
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
    for (const surface of ['tab-active', 'worktree-sidebar-active']) {
      readable(t['--muted-foreground'], t['--' + surface], 'quiet text on ' + surface)
    }
    for (const state of ['added', 'removed']) {
      for (const surface of ['editor-surface', 'chat-code-block']) {
        const papers = diff(state, t['--' + surface])
        const gutter = lay(t['--diff-' + state + '-gutter'], t['--' + surface])
        for (const [part, paper] of Object.entries({ ...papers, gutter })) {
          readable(t['--diff-' + state], paper, state + ' ' + part + ' on ' + surface)
        }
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

  test(id + ' outlines input fields on the page', () => {
    // On a card in Deep the line reaches only 2.7:1.
    for (const surface of mode === 'light' ? ['background', 'card'] : ['background']) {
      const ratio = contrast(t['--input'], t['--' + surface])
      assert.ok(ratio >= 3, t['--input'] + ' on ' + surface + ' = ' + ratio.toFixed(2))
    }
  })

  test(id + ' keeps code legible in a selection, on changed lines and words, and where they overlap', () => {
    const papers = { selection }
    for (const state of ['added', 'removed']) {
      const surfaces = { plain: page, selected: selection, current: t['--accent'], chat: t['--chat-code-block'] }
      for (const [where, under] of Object.entries(surfaces)) {
        for (const [part, paper] of Object.entries(diff(state, under))) papers[[where, state, part].join(' ')] = paper
      }
    }
    for (const [name, paper] of Object.entries(papers)) {
      for (const rule of theme.tokenColors) readable(rule.settings.foreground, paper, rule.name + ' on ' + name)
    }
  })

  // An opaque diff color hides the selection below it. 5 is the gap that also keeps added apart from removed.
  // Color-blind people need to see at least the 2 that people notice between swatches.
  test(id + ' shows what you select on added and removed lines', () => {
    for (const state of ['added', 'removed']) {
      const [plain, selected] = [page, selection].map(under => diff(state, under))
      for (const [part, on, off] of [
        ['line', selected.line, plain.line],
        ['words', selected.words, plain.words],
        ['whole line', selected.whole, plain.whole],
        // The selection may not look like changed words either.
        ['line next to changed words', selected.line, plain.words]
      ]) {
        for (const [vision, least] of [[undefined, 5], ...Object.keys(colorBlind).map(name => [name, 2])]) {
          const gap = distance(on, off, vision)
          assert.ok(gap >= least, ['selected', state, part, on, 'and', off, vision ?? '', '=', gap.toFixed(1)].join(' '))
        }
      }
    }
  })

  // Most of the time nothing is selected, so changed words need the same clear gap as a selection there.
  // Inside a selection it is enough that people can still notice them.
  test(id + ' shows changed lines on the page and changed words on the line, selected or not', () => {
    for (const state of ['added', 'removed']) {
      for (const [under, clear, faint] of [[page, 5, 4.5], [selection, 2, 2]]) {
        const { line, words, whole } = diff(state, under)
        for (const [name, one, two, least] of [
          ['line', line, under, faint],
          ['words', words, line, clear],
          ['whole line', whole, under, faint]
        ]) {
          const gap = distance(one, two)
          assert.ok(gap >= least, [state, name, one, 'on', two, '=', gap.toFixed(1)].join(' '))
        }
      }
    }
  })

  // The same step as the open tab and the selected row have.
  test(id + ' makes a selection stand out in the editor, in chats and in the terminal', () => {
    for (const [what, selection, page] of [
      ['editor', t['--editor-selection'], t['--editor-surface']],
      ['chat', t['--chat-selection'], t['--background']],
      ['terminal', ansi.selectionBackground, ansi.background]
    ]) {
      const ratio = contrast(selection, page)
      assert.ok(ratio >= 1.2, what + ' selection ' + selection + ' on ' + page + ' = ' + ratio.toFixed(2))
    }
  })

  // 3:1 is what WCAG 1.4.11 asks of the parts that show a state.
  test(id + ' outlines the current workspace apart from its fill and from the sidebar', () => {
    for (const around of ['worktree-sidebar-active', 'worktree-sidebar']) {
      const ratio = contrast(t['--worktree-sidebar-active-border'], t['--' + around])
      assert.ok(ratio >= 3, 'outline on ' + around + ' = ' + ratio.toFixed(2))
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

  // Orca paints the row you point at with --accent, and mixes the selected row from it in the file tree.
  // https://github.com/stablyai/orca/blob/v1.4.318/src/renderer/src/assets/main.css#L3176-L3193
  test(id + ' keeps names and icons legible on the row you select or point at', () => {
    const select = (accent, ink, water) => mode === 'dark' ? blend(accent, .7, water) : blend(ink, .08, accent)
    const pointed = t['--accent'], selected = select(pointed, t['--foreground'], t['--sidebar'])
    // Below these values, Salt would read worse than in 0.4.0.
    const least = mode === 'dark' ? {} : { added: 4.51, modified: 4.48, deleted: 4.76, renamed: 4.35, copied: 4.58 }
    for (const state of ['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored']) {
      const ratio = contrast(t['--git-decoration-' + state], selected)
      assert.ok(ratio >= (least[state] ?? 4.5), state + ' on the selected row = ' + ratio.toFixed(2))
      readable(t['--git-decoration-' + state], pointed, state + ' on the row you point at')
    }
    // Icons keep one color on every row, so the rows may not come closer to them than in 0.4.0.
    const [accent, ink, water] = mode === 'dark' ? ['#2B3B47', '#EDF2F3', '#0A1015'] : ['#E3E9EA', '#1A232B', '#F3F0E9']
    const far = mode === 'dark' ? '#FFFFFF' : '#000000'
    for (const [row, before] of [[pointed, accent], [selected, select(accent, ink, water)]]) {
      assert.ok(contrast(far, row) >= contrast(far, before), row + ' leaves icons less contrast than ' + before)
    }
    const step = contrast(selected, t['--sidebar'])
    assert.ok(step >= 1.2, 'selected row on the sidebar = ' + step.toFixed(2))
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
    for (const under of [page, selection]) {
      const [added, removed] = ['added', 'removed'].map(state => diff(state, under))
      for (const part of ['line', 'words', 'whole']) apart(added[part], removed[part], 2, 'diff ' + part + ' on ' + under)
    }
    apart(t['--diff-added-gutter'], t['--diff-removed-gutter'], 2, 'diff gutter')
  })

  test(id + ' supplies complete ANSI colors and legible text, cursor and selection', () => {
    readable(ansi.foreground, ansi.background, 'terminal text')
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
test('Reef draws no two files alike except for their color', () => {
  const shapes = {}
  // Folders share one shape on purpose.
  for (const file of readdirSync(new URL('../plugins/marks/icons', import.meta.url)).filter(name => name.endsWith('.svg'))) {
    const shape = read('marks/icons/' + file).replace(/#[0-9a-f]{3,8}/gi, '')
    ;(shapes[shape] ??= []).push(file)
  }
  const alike = Object.values(shapes).filter(files => files.length > 1 && !files.includes('folder.svg'))
  assert.deepEqual(alike, [])
})

test('Reef distinguishes manifests, source and tests', () => {
  for (const file of ['orca-plugin.json', 'orca-catalog.json']) {
    assert.equal(icons.fileNames[file], 'icons/orkit.svg')
  }
  assert.equal(icons.fileExtensions.ts, 'icons/ts.svg')
  assert.equal(icons.fileExtensions['test.ts'], 'icons/test.svg')
  for (const folder of ['src', 'tests', 'docs']) assert.notEqual(icons.folderNames[folder], icons.icons.folder, folder)
})

// Orca keeps the closed icon only when a theme has neither of these. With "folder-open" alone, src would lose its icon.
test('Reef leaves open folders to the arrow in the tree, so an open folder keeps its icon', () => {
  assert.equal(icons.icons['folder-open'], undefined)
  assert.equal(icons.folderNamesExpanded, undefined)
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
      'CMakeLists.txt'],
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
    terraform: ['main.tf'],
    protobuf: ['tide.proto'],
    haskell: ['Main.hs'],
    clojure: ['tide.cljs', 'tide.cljc', 'deps.edn'],
    fortran: ['tide.f90', 'tide.f95', 'tide.f'],
    h: ['tide.hxx'],
    v: ['tide.sv'],
    shader: ['tide.vert', 'tide.frag'],
    gdscript: ['Tide.tscn', 'tide.tres'],
    i18n: ['ko.po', 'tide.pot', 'ko.mo', 'ko.xlf', 'ko.xliff'],
    agent: ['AGENTS.md', 'CLAUDE.md'],
    text: ['notes.txt'],
    file: ['unknown.zzz']
  }
  for (const [icon, names] of Object.entries(expected)) {
    for (const name of names) assert.equal(fileIcon(name), 'icons/' + icon + '.svg', name)
  }
})

// Every name that Reef 0.4.0 gave an icon other than the plain file or folder, under what it means.
// The list was written from the names, not from theme.json. Change it only when a name should mean something else.
test('Reef still gives every name that 0.4.0 recognised the icon for its meaning', () => {
  const known = JSON.parse(readFileSync(new URL('./fixtures/reef-0.4.0-names.json', import.meta.url), 'utf8'))
  const count = groups => new Set(Object.values(groups).flat()).size
  assert.deepEqual(Object.values(known).map(count), [97, 213, 52])
  const check = (groups, find) => {
    for (const [meaning, names] of Object.entries(groups)) {
      for (const name of names) assert.equal(find(name), 'icons/' + meaning + '.svg', name)
    }
  }
  check(known.files, fileIcon)
  check(known.extensions, end => fileIcon('tide.' + end))
  check(known.folders, name => icons.folderNames[name])
})

test('Reef gives each widely used language an icon of its own', () => {
  const owner = {}
  for (const name of ['tide.ts', 'tide.js', 'Tide.tsx', 'tide.py', 'Tide.java', 'tide.c', 'tide.h', 'tide.cpp', 'Tide.cs', 'tide.go',
    'tide.rs', 'tide.php', 'tide.rb', 'Tide.swift', 'Tide.kt', 'tide.dart', 'Tide.scala', 'tide.m', 'tide.lua', 'tide.pl', 'tide.r',
    'tide.jl', 'tide.ex', 'tide.erl', 'Tide.hs', 'tide.clj', 'tide.ml', 'Tide.fs', 'Tide.vb', 'tide.zig', 'tide.nix', 'Tide.sol',
    'tide.sh', 'tide.ps1', 'tide.sql', 'tide.graphql', 'tide.proto', 'tide.tf', 'tide.html', 'tide.css', 'tide.scss',
    'Tide.vue', 'Tide.svelte', 'tide.astro', 'tide.md', 'tide.json', 'tide.xml', 'tide.txt', 'tide.zzz']) {
    const icon = fileIcon(name)
    assert.equal(owner[icon], undefined, name + ' and ' + owner[icon] + ' share ' + icon)
    owner[icon] = name
  }
})

// https://github.com/stablyai/orca/blob/v1.4.318/docs/reference/plugin-themes.md#icon-themes
test('Reef stays inside the limits of an Orca icon theme', () => {
  const size = path => statSync(new URL('../plugins/marks/' + path, import.meta.url)).size
  const maps = Object.values(icons).filter(value => typeof value === 'object')
  const mappings = maps.flatMap(Object.values)
  const drawings = [...new Set(mappings)].map(size)
  assert.ok(mappings.length <= 512, mappings.length + ' mappings')
  assert.ok(size(marks.contributes.iconThemes[0].path) <= 64 * 1024, 'theme file')
  assert.ok(Math.max(...drawings) <= 64 * 1024, 'largest drawing')
  assert.ok(drawings.reduce((sum, bytes) => sum + bytes) <= 4 * 1024 * 1024, 'all drawings')
})

test('Reef writes every name in lowercase, because Orca lowercases names before the lookup', () => {
  for (const key of ['fileNames', 'fileExtensions', 'folderNames', 'folderNamesExpanded']) {
    for (const name of Object.keys(icons[key] ?? {})) assert.equal(name, name.toLowerCase())
  }
})

// The eight colors here come from 0.4.0 and stay as people know them.
test('Reef keeps the main color of each icon at 3:1 or more on both water colors', () => {
  const older = { container: '#468DE7', docs: '#DC971B', folder: '#F36533', js: '#F3CA42', license: '#DC971B',
    orkit: '#F36533', source: '#468DE7', 'test-folder': '#29A877' }
  for (const path of new Set(['icons', 'fileNames', 'fileExtensions', 'folderNames'].flatMap(key => Object.values(icons[key])))) {
    const color = read('marks/' + path).match(/(?:fill|stroke)="(#[0-9a-f]{6})"/i)[1]
    if (older[path.slice(6, -4)] === color) continue
    for (const mode of ['dark', 'light']) {
      const ratio = contrast(color, data('tide/themes/' + mode + '.json').tokens['--sidebar'])
      assert.ok(ratio >= 3, path + ' ' + color + ' on the ' + mode + ' sidebar = ' + ratio.toFixed(2))
    }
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
  assert.notEqual(icons.folderNames.bin, icons.folderNames.dist, 'many repositories keep their own scripts in bin')
  for (const [name, like] of [['server', 'src'], ['hooks', 'src'], ['fixtures', 'tests'], ['fonts', 'assets'], ['examples', 'docs']]) {
    assert.equal(icons.folderNames[name], icons.folderNames[like], name)
  }
})

test('The preview page speaks English, the default language', () => {
  const page = readFileSync(new URL('../preview.html', import.meta.url), 'utf8')
  assert.match(page, /<html lang="en">/)
  assert.doesNotMatch(page, /\p{Script=Hangul}/u)
})

test('Every Reef mapping references a shipped 16-unit vector, with no unused drawings', () => {
  const paths = new Set(['icons', 'fileNames', 'fileExtensions', 'folderNames', 'folderNamesExpanded']
    .flatMap(key => Object.values(icons[key] ?? {})))
  const files = readdirSync(new URL('../plugins/marks/icons/', import.meta.url))
    .filter(file => file.endsWith('.svg')).map(file => 'icons/' + file)
  assert.deepEqual(paths, new Set(files))
  for (const path of paths) {
    assert.match(read('marks/' + path), /viewBox="0 0 16 16"/, path)
  }
})
