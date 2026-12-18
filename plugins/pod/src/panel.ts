import type { Agent, Board, Session } from './protocol'
import { attention, elapsed, labels } from './motion'
import { traits, nicknames } from './traits'
import { ocean } from './ocean'

document.body.innerHTML = `
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:#0c1625;--ink:#ecf5ff;--dim:#a2b6ca;--line:#24354a;--accent:#95dced;--soft:#14273a;--warn:#ffcf87;--good:#6edac5}
:root.light{color-scheme:light;--bg:#fffcf6;--ink:#142b3e;--dim:#50687b;--line:#dbe2e5;--accent:#98d9ec;--soft:#e2f1f6;--warn:#99410f;--good:#087069}
body{margin:0;background:var(--bg);color:var(--ink);font:13px/1.45 system-ui,sans-serif}
button,input,select,textarea{font:inherit;color:inherit}
button,select,textarea{border:1px solid var(--line);border-radius:4px;background:transparent;padding:7px 12px}
select,textarea{width:100%;background:var(--bg);margin:5px 0 10px}
textarea{resize:vertical;min-height:68px}
button{font-weight:550;cursor:pointer;white-space:nowrap}
button:hover{background:var(--soft)}
button:focus-visible{outline:2px solid #31adc0}
button:disabled{opacity:.55;cursor:default}
button.primary{background:var(--accent);color:#06263b;border-color:transparent}
.primary:hover{filter:brightness(1.1)}
header,.bar,.pair,.meta{display:flex;align-items:center;gap:8px}
header{padding:10px 14px;gap:7px}
#name,.title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#name{font-weight:650;flex:1}
svg{width:17px;height:17px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
header button{padding:5px;border:0;color:var(--dim)}
#sea{position:relative;isolation:isolate;height:max(320px,calc(100vh - 304px),57vh);overflow:hidden}
canvas{display:block;image-rendering:pixelated;height:100%;width:100%}
#detail{position:absolute;bottom:12px;left:12px;right:12px;border-radius:4px;padding:12px 14px;color:white;background:#051830e8;border:1px solid #c9ffff38;pointer-events:none;overflow-wrap:anywhere}
#identity{color:#ffdc93;font: bold 13px/1.6 monospace}
#traits{font:12px/1.6 monospace;color:#c7f8ed;margin-top:4px}
#detail small{color:#a9e9ff;display:block;margin-bottom:4px}
main{padding:0 14px 18px}
.bar{padding:14px 0 12px;flex-wrap:wrap}
.bar button{flex:1}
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
.dot{width:9px;height:9px;border-radius:1px;box-shadow:0 0 0 1px #7895b375}
time{margin-left:auto;font-variant-numeric:tabular-nums}
#recent .pair{justify-content:space-between;border-bottom:1px solid var(--line);padding:9px 0}
#recent .pair div{min-width:0;overflow-wrap:anywhere}
#recent{max-height:38vh;overflow:auto}
#controls{padding:10px 0;border-bottom:1px solid var(--line)}
#controls>div:first-child{justify-content:space-between;margin-bottom:8px}
#close{padding:3px 8px}
[hidden]{display:none!important}
</style>
<header>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 15Q8 14 10 8Q11 5 15 4Q13 11 19 12L22 15M2 18Q5 16 9 18T16 18T22 18"/></svg>
  <div id="name">Pod</div>
  <button id="motion"></button>
  <button id="refresh" title="Refresh" aria-label="Refresh"><svg viewBox="0 0 24 24"><path d="M20 10A8 8 0 1 0 20 15M20 4V10H14"/></svg></button>
</header>
<div id="sea">
 <canvas aria-label="Agent activity. Select a task in the list for details."></canvas>
 <div id="detail" hidden><div id="identity"></div><small></small><strong></strong><div id="traits"></div></div>
</div>
<main>
 <div id="actions" class="bar" hidden><button class="primary" id="new">＋ New agent</button><button id="history">Recent</button></div>
 <section id="controls" hidden>
  <div class="pair"><strong id="heading"></strong><button id="close">Close</button></div>
  <form hidden>
   <label>Agent<select><option value="codex">Codex</option><option value="claude">Claude Code</option><option value="gemini">Gemini</option></select></label>
   <label>Task (optional)<textarea maxlength="4000" rows="3"></textarea></label>
   <button class="primary" type="submit">Start</button>
  </form>
  <div id="recent"></div>
 </section>
 <div id="message" role="status"></div>
 <section id="list"></section>
</main>`

const byId = (id: string) => document.getElementById(id)!
const form = document.querySelector('form')!
const prompt = document.querySelector('textarea')!
const actions = byId('actions'),
  controls = byId('controls'),
  message = byId('message')
const list = byId('list'),
  recent = byId('recent'),
  detail = byId('detail')
const bridge = orca.plugin
let names = new Map<string, string>()
let board: Board | null = null
let loading = 0,
  historyToken = 0,
  busy = false,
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
  const cols = Math.max(1, Math.floor(byId('sea').clientWidth / 104))
  byId('sea').style.minHeight =
    Math.min(
      2400,
      Math.max(
        Math.ceil(waits / cols) * 220,
        (agents.length - waits) * 135 + Math.ceil(waits / cols) * 104
      )
    ) + 'px'
}
window.addEventListener('resize', fitDepth)
function render() {
  byId('name').textContent = board?.name || 'Pod'
  actions.hidden = !board?.id || !controls.hidden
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
      child(meta, 'span', '', 'dot').style.background = pet.colors[1]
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

function close() {
  historyToken++
  controls.hidden = true
  actions.hidden = !board?.id
  recent.replaceChildren()
  form.hidden = true
  prompt.value = ''
  message.textContent = ''
}
async function refresh() {
  const token = ++loading
  try {
    const next = await bridge.request('pod.board')
    if (token !== loading) return
    if (next?.id !== board?.id) {
      close()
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
    close()
    board = null
    sea.update(null)
    render()
    message.textContent = 'Unable to load agents. Check Pod permissions and refresh.'
  }
}

function openControls(isNew: boolean) {
  close()
  actions.hidden = true
  controls.hidden = false
  byId('heading').textContent = isNew ? 'New agent' : 'Recent sessions'
  form.hidden = !isNew
  if (isNew) form.querySelector('select')!.focus()
  controls.scrollIntoView({ block: 'nearest' })
}

async function start(session?: Session) {
  const id = board?.id
  if (!id || busy) return
  busy = true
  message.textContent = ''
  const inputs = document.querySelectorAll<HTMLButtonElement | HTMLSelectElement | HTMLTextAreaElement>(
    'main button:not(:disabled), select,textarea'
  )
  inputs.forEach((el) => (el.disabled = true))
  try {
    const result = session
      ? await bridge.request('pod.resume', { id, agent: session.agent, sessionId: session.sessionId })
      : await bridge.request('pod.start', {
          id,
          agent: form.querySelector('select')!.value as Agent,
          prompt: prompt.value
        })
    if (board?.id === id) {
      close()
      message.textContent = result.started
        ? 'Started in a background terminal.'
        : 'Session already running.'
    }
  } catch {
    if (board?.id === id)
      message.textContent = 'Could not confirm start. Check your terminals before retrying.'
  } finally {
    busy = false
    inputs.forEach((el) => (el.disabled = false))
    await refresh()
  }
}
byId('close').onclick = close
byId('new').onclick = () => openControls(true)
byId('refresh').onclick = refresh
form.onsubmit = (e) => {
  e.preventDefault()
  void start()
}
byId('history').onclick = async () => {
  const id = board?.id
  if (!id) return
  openControls(false)
  const request = ++historyToken
  recent.textContent = 'Loading sessions…'
  try {
    const sessions = await bridge.request('pod.history', { id })
    if (request !== historyToken) return
    recent.textContent = sessions.length ? '' : 'No recent Codex, Claude or Gemini sessions.'
    for (const session of sessions) {
      const line = child(recent, 'div', '', 'pair')
      const info = child(line, 'div', session.title)
      child(
        info,
        'div',
        session.agent + ' · ' + elapsed(Date.now() - session.updatedAt) + ' ago',
        'meta'
      )
      const button = document.createElement('button')
      button.disabled = session.running
      button.textContent = session.running ? 'Running' : 'Resume'
      button.onclick = () => start(session)
      line.append(button)
    }
    controls.scrollIntoView({ block: 'nearest' })
  } catch {
    if (request !== historyToken) return
    close()
    message.textContent = 'Could not read recent sessions. Check history access.'
  }
}
bridge.on('pod.changed', refresh)
void refresh()
