import type { HostCallError, HostResult } from 'orca/host'
import { activityFeed, attention, placeOf, type Activity, type Board } from './activity'
import { roles } from './colors'
import { recall, remember } from './memory'
import { ocean } from './ocean'
import { strings } from './strings'
import { traits, nicknames } from './traits'

const text = strings(orca.locale)
const paints = (colors: Record<string, string>) =>
  Object.entries(colors)
    .map(([role, color]) => `--${role}:${color}`)
    .join(';')
document.documentElement.lang = text.lang
document.body.innerHTML = `
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:var(--orca-background,#10161c);--ink:var(--orca-foreground,#edf2f3);--dim:var(--orca-muted-foreground,#a1b0bb);--line:var(--orca-border,#2a4452);--soft:var(--orca-accent,#09364c);${paints(roles.deep)}}
:root.light{color-scheme:light;--bg:var(--orca-background,#fcfaf5);--ink:var(--orca-foreground,#1a232b);--dim:var(--orca-muted-foreground,#4b5966);--line:var(--orca-border,#c2dad3);--soft:var(--orca-accent,#c4f2e8);${paints(roles.salt)}}
body{margin:0;height:100vh;display:flex;flex-direction:column;overflow:hidden;background:var(--bg);color:var(--ink);font:13px/19px var(--orca-font-sans,system-ui,sans-serif)}
button{font:inherit;color:inherit;border:0;border-radius:4px;background:transparent;cursor:pointer}
button:hover,.row[aria-pressed=true]{background:var(--soft);color:var(--orca-accent-foreground,var(--ink))}
button:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
header,.meta{display:flex;align-items:center}
header{padding:10px 14px;gap:7px}
header button{padding:5px;color:var(--dim)}
#name{font-weight:650;flex:1}
#name,.title,.who{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
svg{width:17px;height:17px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
/* The sea takes every pixel the list leaves free. A long list scrolls below it. */
#sea{position:relative;isolation:isolate;flex:1 0 clamp(180px,46vh,520px);min-height:0;overflow:hidden}
canvas{display:block;height:100%;width:100%}
#detail{position:absolute;left:12px;right:12px;max-width:340px;border-radius:12px;padding:12px 14px;color:white;background:#10161cf5;border:1px solid #c9ffff38;pointer-events:none;overflow-wrap:anywhere;line-height:1.45}
#identity{color:#fbf8ef;font-weight:600;font-size:14px}
#detail small{color:#a1b0bb;display:block;margin-bottom:4px}
#detail strong{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
#traits{font-size:12px;color:#75ded0;margin-top:4px}
/* In a short sea, keep the card off the companion it describes. */
@media (max-height:600px){#detail{padding:8px 12px}#detail strong{-webkit-line-clamp:1}#traits{display:none}}
#message{padding:14px 14px 0;color:var(--dim)}
#message:empty{display:none}
#message.error{color:var(--failed)}
main{flex:0 1 auto;min-height:0;overflow-y:auto;scrollbar-width:thin;padding:0 6px 34px}
/* The traits of a selected row take the spare line at the end. */
main:has([aria-pressed=true]){padding-bottom:14px}
h2{font-size:11px;line-height:16px;letter-spacing:.08em;margin:14px 8px 4px;text-transform:uppercase;color:var(--dim)}
h2:is(:lang(ko),:lang(ja),:lang(zh)){letter-spacing:0}
h2 span{font-variant-numeric:tabular-nums;float:right}
h2[data-state=attention]{color:var(--attention)}
h2[data-state=working]{color:var(--working)}
h2[data-state=done]{color:var(--done)}
.row{border-bottom:1px solid var(--line);border-radius:0;font-weight:500;display:block;width:100%;text-align:left;padding:10px 8px}
.row:not(:has(+.row)){border-color:transparent}
.row:is(:hover,:focus-visible,[aria-pressed=true]){border-radius:6px}
.row[aria-pressed=true] .title{white-space:normal;overflow-wrap:anywhere}
.meta{gap:6px}
.meta,.traits{color:var(--dim);font-size:11px;line-height:16px;margin-top:4px}
/* Only --orca-accent-foreground is sure to read on --orca-accent. */
.row:is(:hover,[aria-pressed=true]) :is(.meta,.traits){color:color-mix(in srgb,currentColor 85%,transparent)}
.meta>*{flex:none}
.meta>.who{flex:0 1 auto}
.row[data-state=failed]:not(:hover,[aria-pressed=true]) .who{color:var(--failed)}
.dot{background:var(--deep);width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1px #7895b375}
:root.light .dot{background:var(--salt)}
time{margin-left:auto;font-variant-numeric:tabular-nums}
.row:not([aria-pressed=true]) .traits{display:none}
#empty{margin:14px 8px 4px;color:var(--dim)}
#message,#empty{text-wrap:balance}
:is(#message,#empty):lang(ko){word-break:keep-all}
:is(#message,#empty):lang(ja){word-break:auto-phrase}
#news{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
[hidden]{display:none!important}
</style>
<header>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M1 15C4 15 6 13 9 12C12 11 11 5 16 3C15 8 16 10 19 11C21 12 22 13 23 14C17 13 16 17 8 16L1 15Z M1 18C10 22 15 14 23 17V19C16 17 10 24 1 20Z"/></svg>
  <div id="name">Pod</div>
  <button id="motion"></button>
  <button id="refresh" title="${text.refresh}" aria-label="${text.refresh}"><svg viewBox="0 0 24 24"><path d="M20 10A8 8 0 1 0 20 15M20 4V10H14"/></svg></button>
</header>
<div id="sea">
 <canvas role="img" aria-label="Pod"></canvas>
 <div id="detail" hidden><div id="identity"></div><small></small><strong></strong><div id="traits"></div></div>
</div>
<div id="message" role="status"></div>
<main id="list"></main>
<div id="news" role="status"></div>`

const byId = (id: string) => document.getElementById(id)!
const message = byId('message')
const list = byId('list'),
  detail = byId('detail'),
  canvas = document.querySelector('canvas')!
const feed = activityFeed(
  recall('failures', {}),
  (failures) => remember('failures', failures),
  { recall: () => recall('kin', {}), remember: (kin) => remember('kin', kin) }
)
let names = new Map<string, string>()
let board: Board | null = null
let workspaceId: string | undefined
let place: ReturnType<typeof placeOf> | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let round: ReturnType<typeof setTimeout> | undefined
let loading = 0,
  reading = false,
  // Whether news came in during a read, which may have missed it.
  missed = false,
  // Whether the last read took too long.
  gaveUp = false,
  // Whether the open workspace has loaded, and whom the latest news was about.
  loaded = false,
  told: string[] = [],
  picked = '',
  hovered = ''
const sea = ocean(
  canvas,
  select,
  (key) => {
    hovered = key
    // Open the card in the half of the sea its companion is not in.
    const low = sea.low(key)
    detail.style.top = low ? '12px' : 'auto'
    detail.style.bottom = low ? 'auto' : '12px'
    updateDetail()
  }
)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = recall('paused', reduced.matches)
function motion(value: boolean) {
  paused = value
  const button = byId('motion')
  button.title = value ? text.play : text.pause
  button.setAttribute('aria-label', button.title)
  button.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' + (value ? 'M6 4L19 12L6 20Z' : 'M8 5V19M16 5V19') + '"/></svg>'
  sea.pause(value)
}
// Remember only a choice that differs from the system setting, so later changes there still count.
function choose(value: boolean) {
  motion(value)
  remember('paused', value === reduced.matches ? null : value)
}
motion(paused)
reduced.onchange = () => choose(reduced.matches)
byId('motion').onclick = () => choose(!paused)

const age = (since: number, state: string) =>
  state === 'done' ? text.ago(Date.now() - since) : text.elapsed(Date.now() - since)
function looks(a: Activity) {
  const { coat, pattern, accessory } = traits(a)
  return [coat.name, pattern, accessory === 'None' ? '' : accessory].filter(Boolean).join(' · ')
}
// The card belongs to the pointer. A selected companion shows its traits in its row instead.
function updateDetail() {
  const a = board?.agents.find((a) => a.key === hovered)
  detail.hidden = !a
  if (!a) return
  byId('identity').textContent = names.get(a.key) + ' · ' + traits(a).mood + ' Orca'
  byId('traits').textContent = looks(a)
  detail.querySelector('small')!.textContent = [
    // "12m ago" already says it, and "Completed" is a plural in some languages.
    a.state === 'done' ? '' : text[a.state],
    a.agent,
    a.since > 0 ? age(a.since, a.state) : ''
  ]
    .filter(Boolean)
    .join(' · ')
  detail.querySelector('strong')!.textContent = a.title
}
function select(key: string) {
  picked = picked === key ? '' : key
  sea.pick(picked)
  mark()
  rows.get(picked)?.scrollIntoView({ block: 'nearest' })
}
// A selected row unfolds its title. The list keeps its height and scrolls, so the sea holds still
// unless that row alone needs more.
function mark() {
  const press = (key: string) =>
    rows.forEach((row) => row.setAttribute('aria-pressed', String(row.dataset.key === key)))
  const { scrollTop } = list
  press('')
  list.style.height = ''
  const height = list.scrollHeight
  press(picked)
  const row = rows.get(picked)
  if (row) list.style.height = Math.max(height, row.offsetHeight) + 'px'
  list.scrollTop = scrollTop
}
document.onkeydown = (event) => {
  if (event.key === 'Escape' && picked) select('')
}
function tick() {
  document.querySelectorAll('time').forEach((el) => {
    el.textContent = age(Number(el.dataset.since), el.dataset.state!)
  })
  updateDetail()
}
setInterval(tick, 1000)

// Rows and headings outlive a refresh, so a press, the focus and the scroll position do too.
const headings = (['attention', 'working', 'done'] as const).map((state) => {
  const heading = document.createElement('h2')
  heading.dataset.state = state
  heading.append(text[state], document.createElement('span'))
  return heading
})
const empty = document.createElement('p')
empty.id = 'empty'
const rows = new Map<string, HTMLButtonElement>()
function rowFor(a: Activity) {
  let row = rows.get(a.key)
  if (!row) {
    row = document.createElement('button')
    row.className = 'row'
    row.dataset.key = a.key
    row.innerHTML = `<div class="title"></div>
<div class="meta"><span class="dot"></span><b></b><span class="who"></span><time></time></div>
<div class="traits"></div>`
    row.onclick = () => select(a.key)
    rows.set(a.key, row)
  }
  const part = (selector: string) => row.querySelector<HTMLElement>(selector)!
  row.dataset.state = a.state
  const { coat, mood } = traits(a)
  // Without a title, the companion's own name tells the rows apart.
  const name = names.get(a.key)!
  part('.title').textContent = a.title || name
  part('.dot').style.setProperty('--salt', coat.salt)
  part('.dot').style.setProperty('--deep', coat.deep)
  part('b').textContent = name
  part('b').hidden = !a.title
  part('.who').textContent = (attention(a) ? text[a.state] + ' · ' : '') + a.agent
  part('.traits').textContent = mood + ' Orca · ' + looks(a)
  const time = part('time')
  time.hidden = a.since <= 0
  time.dataset.since = String(a.since)
  time.dataset.state = a.state
  return row
}
function render() {
  byId('name').textContent = board?.name || 'Pod'
  const agents = board?.agents || []
  const next: Element[] = []
  const summary: string[] = []
  for (const heading of headings) {
    const items = agents.filter((a) => (attention(a) ? 'attention' : a.state) === heading.dataset.state)
    if (!items.length) continue
    heading.querySelector('span')!.textContent = String(items.length)
    next.push(heading, ...items.map(rowFor))
    summary.push(heading.firstChild!.textContent + ': ' + items.length)
  }
  if (!agents.length && !message.textContent) {
    empty.textContent = board ? text.empty : text.closed
    next.push(empty)
  }
  canvas.setAttribute('aria-label', summary.join(', ') || message.textContent || empty.textContent!)
  const focused = document.activeElement
  for (const node of [...list.children]) if (!next.includes(node)) node.remove()
  next.forEach((node, i) => {
    if (list.children[i] !== node) list.insertBefore(node, list.children[i] ?? null)
  })
  for (const [key, row] of rows) if (!row.isConnected) rows.delete(key)
  mark()
  // Moving a row drops its focus. Restore it only once the list is complete, or the page jumps.
  if (focused instanceof HTMLElement && focused.isConnected) focused.focus({ preventScroll: true })
  tick()
}

// Whatever is planned already stays, so a report never cuts short the wait after a refusal.
function refreshIn(ms: number) {
  timer ??= setTimeout(refresh, ms)
}
// One refresh answers a burst of news, because Orca limits how often a panel may ask. News during a
// read waits for its end. Starting over each time would never finish while news keeps coming.
function refreshSoon() {
  if (reading) missed = true
  else refreshIn(250)
}
// Orca sends no event when a chat closes, so look again now and then while somebody can see the pod.
// A planned refresh does that anyway, and a refusal says how long to wait.
function lookAgainLater() {
  clearTimeout(round)
  if (!document.hidden && !timer && board?.agents.length) round = setTimeout(refresh, 30000)
}
document.addEventListener('visibilitychange', () => {
  // A read under way finishes, or is given up on, either way.
  if (reading) return
  if (document.hidden) clearTimeout(round)
  else if (!timer) void refresh()
})
function complain(failed: boolean) {
  const said = failed ? text.error : ''
  // A screen reader reads every change aloud.
  if (message.textContent !== said) message.textContent = said
  message.className = failed ? 'error' : ''
}
// Orca takes two minutes to give up on a call without an answer, so Pod asks again before that. The
// next read makes up for a single lost answer at once. Only a second one in a row is worth a message.
function giveUp() {
  if (gaveUp) {
    complain(true)
    if (!board) render()
  }
  gaveUp = true
  void refresh()
}
// A person who presses Refresh or opens another workspace does not wait for the read under way.
async function refresh() {
  const token = ++loading
  reading = true
  missed = false
  clearTimeout(timer)
  clearTimeout(round)
  timer = undefined
  // Where answers are just slow, the second read has the time to finish.
  round = setTimeout(giveUp, gaveUp ? 20000 : 15000)
  try {
    await load(token)
  } finally {
    // Unless a newer refresh has taken over.
    if (token === loading) {
      reading = gaveUp = false
      if (missed) refreshIn(250)
      lookAgainLater()
    }
  }
}
async function load(token: number) {
  let ws: HostResult<'workspace.readContext'> = null
  let agents: HostResult<'agents.list'>['agents'] | undefined
  let failure: HostCallError | undefined
  // Catch only failed host calls. A bug in Pod itself should reach Orca's plugin log.
  try {
    ws = await orca.host.call('workspace.readContext')
    if (token !== loading) return
    workspaceId = ws?.workspaceId
    if (ws) agents = (await orca.host.call('agents.list', workspaceId ? { workspaceId } : {})).agents
  } catch (error) {
    failure = error as HostCallError
  }
  if (token !== loading) return
  const next = feed.snapshot(ws, agents)
  clearTimeout(patience)
  complain(!!failure)
  if (failure) {
    console.error(failure)
    if (failure.retryable) refreshIn(failure.retryAfterMs || 3000)
    // Keep the last known pod, unless the workspace is already a different one.
    if (!next || next.id === board?.id) return
  }
  const earlier = new Set(board?.agents.filter(attention).map((a) => a.key))
  const reset = next?.id !== board?.id
  if (reset) {
    picked = hovered = ''
    sea.pick('')
  }
  board = next
  names = nicknames(board?.agents || [])
  const present = (key: string) => board?.agents.some((a) => a.key === key)
  if (picked && !present(picked)) select('')
  if (!present(hovered)) hovered = ''
  render()
  sea.update(board, names)
  // Tell a screen reader who has just started to need a person, but not who already did on opening.
  const calls = board?.agents.filter(attention) || []
  const fresh = reset || !loaded ? [] : calls.filter((a) => !earlier.has(a.key))
  loaded = !failure
  // Keep the news while it holds for anyone, because every change to it is read aloud.
  if (!fresh.length && calls.some((a) => told.includes(a.key))) return
  told = fresh.map((a) => a.key)
  byId('news').textContent = fresh
    .map((a) => names.get(a.key) + ', ' + text[a.state] + (a.title && ': ' + a.title))
    .join('. ')
}
// Mention the wait only when the first answer is slow, so a normal start does not flash.
const patience = setTimeout(() => (message.textContent = text.loading), 400)
byId('refresh').onclick = refresh
orca.on('workspace.changed', ({ context }) => {
  const next = placeOf(context)
  // Terminals come, go and change their titles in the same workspace.
  if (next === place) return refreshSoon()
  place = next
  return refresh()
})
orca.on('agent.status.changed', (event) => {
  feed.onStatus(event)
  // Orca reports the agents of every workspace.
  if (workspaceId && event.workspaceListId && event.workspaceListId !== workspaceId) return
  refreshSoon()
})
void refresh()
