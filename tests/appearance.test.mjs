import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const read = path => readFileSync(new URL('../plugins/' + path, import.meta.url), 'utf8')
const data = path => JSON.parse(read(path))
const tide = data('tide/orca-plugin.json')
const marks = data('marks/orca-plugin.json')

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i)
  const channels = hex.slice(1).match(/../g).map(byte => {
    const value = parseInt(byte, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722
}

function readable(ink, paper, name) {
  const a = luminance(ink), b = luminance(paper)
  const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
  assert.ok(ratio >= 4.5, name + ' ' + ink + ' on ' + paper + ' = ' + ratio.toFixed(2))
}

test('Both packages contain only declarative artwork with no grants', () => {
  for (const plugin of [tide, marks]) {
    assert.equal(plugin.execution, 'data')
    assert.equal(plugin.main, undefined)
    assert.deepEqual(plugin.capabilities ?? [], [])
  }
})

for (const [id, mode] of [['deep', 'dark'], ['salt', 'light']]) {
  const app = tide.contributes.themes.find(item => item.id === id)
  const terminal = tide.contributes.terminalThemes.find(item => item.id === id)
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
      'tab-active', 'tab-inactive', 'chat-inline-code', 'chat-selection', 'host-badge']) {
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
      for (const surface of ['sidebar', 'worktree-sidebar-active']) {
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
}

const icons = data('marks/' + marks.contributes.iconThemes[0].path)
test('Marks distinguishes manifests, source, tests and open folders', () => {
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

test('Every Marks mapping references a shipped 16-unit vector, with no unused drawings', () => {
  const paths = new Set(['icons', 'fileNames', 'fileExtensions', 'folderNames', 'folderNamesExpanded']
    .flatMap(key => Object.values(icons[key])))
  const files = readdirSync(new URL('../plugins/marks/icons/', import.meta.url))
    .filter(file => file.endsWith('.svg')).map(file => 'icons/' + file)
  assert.deepEqual(paths, new Set(files))
  for (const path of paths) {
    assert.match(read('marks/' + path), /viewBox="0 0 16 16"/, path)
  }
})
