import type { Board } from './protocol'
import { attention, columns, elapsed, labels } from './motion'
import { traits, nicknames } from './traits'
import { activityFeed } from './activity'
import { ocean } from './ocean'

document.body.innerHTML = `
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:#10161c;--ink:#ecf5ff;--dim:#a2b6ca;--line:#24354a;--accent:#95dced;--soft:#14273a;--warn:#ff8157;--good:#75ded0}
:root.light{color-scheme:light;--bg:#fcfaf5;--ink:#142b3e;--dim:#50687b;--line:#dbe2e5;--accent:#98d9ec;--soft:#e2f1f6;--warn:#99410f;--good:#087069}
body{margin:0;background:var(--bg);color:var(--ink);font:13px/1.45 system-ui,sans-serif}
button{font:inherit;color:inherit}
button{border:1px solid var(--line);border-radius:4px;background:transparent;padding:7px 12px}
button{font-weight:550;cursor:pointer;white-space:nowrap}
button:hover{background:var(--soft)}
button:focus-visible{outline:2px solid #31adc0}
header,.meta{display:flex;align-items:center;gap:8px}
header{padding:10px 14px;gap:7px}
#name,.title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#name{font-weight:650;flex:1}
svg{width:17px;height:17px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
header button{padding:5px;border:0;color:var(--dim)}
#sea{position:relative;isolation:isolate;height:max(320px,calc(100vh - 260px),57vh);overflow:hidden}
canvas{display:block;height:100%;width:100%}
#detail{position:absolute;bottom:12px;left:12px;right:12px;border-radius:12px;padding:12px 14px;color:white;background:#10161cf5;border:1px solid #c9ffff38;pointer-events:none;overflow-wrap:anywhere}
#identity{color:#fbf8ef;font: 600 14px/1.5 system-ui}
#traits{font:12px/1.5 system-ui;color:#75ded0;margin-top:4px}
#detail small{color:#a1b0bb;display:block;margin-bottom:4px}
main{padding:0 14px 18px}
#message{color:var(--dim);font-size:12px}
#message:not(:empty){padding:6px 0}
h2{font-size:11px;letter-spacing:.08em;margin:14px 0 4px;text-transform:uppercase;color:var(--dim)}
h2 span{font-variant-numeric:tabular-nums;float:right}
h2[data-state=waiting]{color:var(--warn)}
h2[data-state=done]{color:var(--good)}
.row{border:0;border-bottom:1px solid var(--line);border-radius:0;font-weight:500;display:block;width:100%;text-align:left;padding:10px 5px}
.row[aria-pressed=true]{background:var(--soft);border-radius:4px}
.row[aria-pressed=true] .title{white-space:normal;overflow-wrap:anywhere}
.meta{color:var(--dim);font-size:11px;margin-top:4px;gap:6px}
.dot{width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1px #7895b375}
time{margin-left:auto;font-variant-numeric:tabular-nums}
[hidden]{display:none!important}
</style>
<header>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M1 15C4 15 6 13 9 12C12 11 11 5 16 3C15 8 16 10 19 11C21 12 22 13 23 14C17 13 16 17 8 16L1 15Z M1 18C10 22 15 14 23 17V19C16 17 10 24 1 20Z"/></svg>
  <div id="name">Pod</div>
  <button id="motion"></button>
  <button id="refresh" title="Refresh" aria-label="Refresh"><svg viewBox="0 0 24 24"><path d="M20 10A8 8 0 1 0 20 15M20 4V10H14"/></svg></button>
</header>
<div id="sea">
 <canvas aria-label="Agent activity. Select a task in the list for details."></canvas>
 <div id="detail" hidden><div id="identity"></div><small></small><strong></strong><div id="traits"></div></div>
</div>
<main>
 <div id="message" role="status"></div>
 <section id="list"></section>
</main>`

const byId = (id: string) => document.getElementById(id)!
const message = byId('message')
const list = byId('list'),
  detail = byId('detail')
const feed = activityFeed()
let names = new Map<string, string>()
let board: Board | null = null
let loading = 0,
  picked = '',
  hovered = ''
const sea = ocean(document.querySelector('canvas')!, select, (key) => {
  hovered = key
  updateDetail()
})
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = reduced.matches
function motion(value: boolean) {
  paused = value
  const button = byId('motion')
  button.title = value ? 'Play animation' : 'Pause animation'
  button.setAttribute('aria-label', button.title)
  button.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' + (value ? 'M6 4L19 12L6 20Z' : 'M8 5V19M16 5V19') + '"/></svg>'
  sea.pause(value)
}
motion(paused)
reduced.onchange = () => motion(reduced.matches)
byId('motion').onclick = () => motion(!paused)

function updateDetail() {
  const a = board?.agents.find((a) => a.key === (hovered || picked))
  detail.hidden = !a
  if (!a) return
  const pet = traits(a)
  byId('identity').textContent = (names.get(a.key) || pet.name) + ' · ' + pet.mood + ' ' + pet.species
  byId('traits').textContent = [pet.palette, pet.pattern, pet.accessory === 'None' ? '' : pet.accessory]
    .filter(Boolean)
    .join(' · ')
  detail.querySelector('small')!.textContent = [
    a.agent,
    labels[a.state],
    a.since > 0 ? elapsed(Date.now() - a.since) + (a.state === 'done' ? ' ago' : '') : ''
  ]
    .filter(Boolean)
    .join(' · ')
  detail.querySelector('strong')!.textContent = a.title
}
function select(key: string) {
  picked = picked === key ? '' : key
  hovered = ''
  sea.pick(picked)
  list
    .querySelectorAll('button')
    .forEach((row) => row.setAttribute('aria-pressed', String(row.dataset.key === picked)))
  updateDetail()
}
function tick() {
  document.querySelectorAll('time').forEach((el) => {
    el.textContent = elapsed(Date.now() - Number(el.dataset.since)) + (el.dataset.ago ? ' ago' : '')
  })
  updateDetail()
}
setInterval(tick, 1000)
function child(parent: HTMLElement, tag: string, text: string, style = '') {
  const node = document.createElement(tag)
  node.className = style
  node.textContent = text
  parent.append(node)
  return node
}
function fitDepth() {
  const agents = board?.agents || []
  const waits = agents.filter(attention).length
  const working = agents.filter((a) => a.state === 'working').length
  const resting = agents.length - waits - working
  const cols = columns(byId('sea').clientWidth, resting > 0)
  byId('sea').style.minHeight =
    Math.min(
      2400,
      Math.max(
        resting * 68 + 105,
        Math.ceil(waits / cols) * 220,
        working * 155 + Math.ceil(waits / cols) * 126
      )
    ) + 'px'
}
window.addEventListener('resize', fitDepth)
function render() {
  byId('name').textContent = board?.name || 'Pod'
  const focus = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.key : null
  list.replaceChildren()
  const agents = board?.agents || []
  names = nicknames(agents)
  fitDepth()
  if (!agents.length)
    child(list, 'p', board ? 'No agents here yet.' : 'Open a workspace to see its agents.', 'meta')
  for (const [state, title] of [
    ['waiting', 'Needs attention'],
    ['working', 'Working'],
    ['done', 'Completed']
  ]) {
    const items = agents.filter((a) => (state === 'waiting' ? attention(a) : a.state === state))
    if (!items.length) continue
    const heading = child(list, 'h2', title)
    heading.dataset.state = state
    child(heading, 'span', String(items.length))
    for (const a of items) {
      const row = document.createElement('button')
      row.className = 'row'
      row.dataset.key = a.key
      row.setAttribute('aria-pressed', String(picked === a.key))
      child(row, 'div', a.title, 'title')
      const meta = child(row, 'div', '', 'meta')
      const pet = traits(a)
      child(meta, 'span', '', 'dot').style.background = pet.accent
      child(meta, 'b', names.get(a.key) || pet.name)
      child(meta, 'span', a.agent + (attention(a) ? ' · ' + labels[a.state] : ''))
      if (a.since > 0) {
        const time = child(meta, 'time', '')
        time.dataset.since = String(a.since)
        if (a.state === 'done') time.dataset.ago = 'true'
      }
      row.onclick = () => select(a.key)
      list.append(row)
      if (focus === a.key) row.focus({ preventScroll: true })
    }
  }
  tick()
}

async function refresh() {
  const token = ++loading
  try {
    const ws = await orca.host.call('workspace.readContext')
    if (token !== loading) return
    const agents = ws
      ? (await orca.host.call('agents.list', ws.workspaceId ? { workspaceId: ws.workspaceId } : {}))
          .agents
      : []
    if (token !== loading) return
    const next = feed.snapshot(ws, agents)
    message.textContent = ''
    if (next?.id !== board?.id) {
      picked = hovered = ''
      sea.pick('')
    }
    board = next
    if (!board?.agents.some((a) => a.key === picked)) select('')
    if (!board?.agents.some((a) => a.key === hovered)) hovered = ''
    sea.update(board)
    render()
  } catch {
    if (token !== loading) return
    picked = hovered = ''
    board = null
    sea.update(null)
    render()
    list.replaceChildren()
    message.textContent = 'Unable to load agents. Check Pod permissions and refresh.'
  }
}
byId('refresh').onclick = refresh
orca.on('workspace.changed', refresh)
orca.on('agent.status.changed', (event) => {
  feed.onStatus(event)
  return refresh()
})
void refresh()
