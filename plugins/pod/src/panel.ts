import type { HostCallError, HostResult } from 'orca/host'
import { activityFeed, attention, placeOf, type Activity, type Board } from './activity'
import { roles } from './colors'
import { logbook } from './logbook'
import { openLogbookView, styles } from './logbook-view'
import { recall, remember } from './memory'
import { ocean } from './ocean'
import { strings } from './strings'
import { finsIcon, tints } from './tiers'
import { traits, nicknames, type Pet, type Tier } from './traits'

const text = strings(orca.locale)
const paints = (colors: Record<string, string>) =>
  Object.entries(colors)
    .map(([role, color]) => `--${role}:${color}`)
    .join(';')
document.documentElement.lang = text.lang
document.body.innerHTML = `
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:var(--orca-background,#0c1116);--ink:var(--orca-foreground,#edf2f3);--dim:var(--orca-muted-foreground,#a1b0bb);--line:var(--orca-border,#1f475c);--soft:var(--orca-accent,#09364c);${paints(roles.deep)}}
:root.light{color-scheme:light;--bg:var(--orca-background,#fffdf8);--ink:var(--orca-foreground,#1a232b);--dim:var(--orca-muted-foreground,#4b5966);--line:var(--orca-border,#a9d9cf);--soft:var(--orca-accent,#c4f2e8);${paints(roles.salt)}}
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
/* The sea takes every pixel the list leaves free. A long list scrolls below it, and a crowd gets a lower sea. */
#sea{position:relative;isolation:isolate;flex:1 0 clamp(180px,46vh,520px);min-height:0;overflow:hidden}
#sea.low{flex-basis:clamp(180px,32vh,520px)}
#sea.glide{transition:flex-basis .4s ease}
canvas{display:block;height:100%;width:100%}
#detail{position:absolute;z-index:1;left:12px;right:12px;max-width:340px;border-radius:12px;padding:12px 14px;color:white;background:#10161cf5;border:1px solid #c9ffff38;pointer-events:none;overflow-wrap:anywhere;line-height:1.45}
#identity{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:0 10px;color:#fbf8ef;font-weight:600;font-size:14px}
#identity .tier{font-size:12px}
.tier{white-space:nowrap}
.fins{width:auto;height:8.5px;fill:currentColor;stroke:none;vertical-align:-.5px}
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
${styles}#news{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
[hidden]{display:none!important}
</style>
<header>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M1 15C4 15 6 13 9 12C12 11 11 5 16 3C15 8 16 10 19 11C21 12 22 13 23 14C17 13 16 17 8 16L1 15Z M1 18C10 22 15 14 23 17V19C16 17 10 24 1 20Z"/></svg>
  <div id="name">Pod</div>
  <button id="book" aria-controls="logbook" aria-expanded="false" hidden></button>
  <button id="motion"></button>
  <button id="refresh" title="${text.refresh}" aria-label="${text.refresh}"><svg viewBox="0 0 24 24"><path d="M20 10A8 8 0 1 0 20 15M20 4V10H14"/></svg></button>
</header>
<div id="sea">
 <canvas role="img" aria-label="Pod"></canvas>
 <div id="detail" hidden><div id="identity"><span></span><span class="tier"></span></div><small></small><strong></strong><div id="traits"></div></div>
 <div id="logbook" role="region" aria-label="${text.logbook}" hidden></div>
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
    placeCard(sea.low(key))
    updateDetail()
  },
  stage
)
// Open the card in the half of the sea its companion is not in.
function placeCard(low: boolean, top = 12) {
  detail.style.top = low ? top + 'px' : 'auto'
  detail.style.bottom = low ? 'auto' : '12px'
}
const met = logbook()
let view: ReturnType<typeof openLogbookView> | undefined
orca.on('theme', () => view?.paint())
const book = byId('book')
function openLogbook(value: boolean) {
  if (value === !!view) return
  byId('sea').classList.toggle('open', value)
  sea.cover(value)
  hovered = ''
  detail.hidden = true
  if (value)
    view = openLogbookView(
      byId('logbook'),
      text,
      met.met(),
      calls(),
      (cell) => {
        detail.hidden = !cell
        if (!cell) return
        // Whoever needs a person floats above, so stay below the surface.
        placeCard(cell.low, 58)
        const { tier, pet } = cell
        fillCard(tier, pet ? pet.name + ' · ' + pet.mood + ' Orca' : text.unmet, pet ? looks(pet) : '')
      },
      (key) => {
        openLogbook(false)
        if (rows.has(key) && picked !== key) select(key)
        rows.get(key)?.focus()
      }
    )
  else {
    const held = byId('logbook').contains(document.activeElement)
    view?.close()
    view = undefined
    detail.hidden = true
    // Without a storage the button of the logbook goes too.
    if (met.works()) book.focus()
    else if (held || document.activeElement === book) byId('motion').focus()
  }
  labelBook()
  // An entrance that had to wait can begin.
  if (!value) stage()
}
function labelBook() {
  const open = !!view
  book.hidden = !met.works()
  book.title = open ? text.close : text.logbook
  book.setAttribute('aria-label', book.title)
  book.setAttribute('aria-expanded', String(open))
  book.innerHTML =
    '<svg viewBox="0 0 24 24">' +
    (open
      ? '<path d="M6 6L18 18M18 6L6 18"/>'
      : '<path d="M6 3.5H19V20.5H6A2 2 0 0 1 4 18.5V5.5A2 2 0 0 1 6 3.5M4 18.5A2 2 0 0 1 6 16.5H19"/><path fill="currentColor" stroke="none" d="M8 13.5C11 13 11 8 15.8 6.5C14.8 9.5 15.4 12 16.8 13.5Z"/>') +
    '</svg>'
}
book.onclick = () => openLogbook(!view)
labelBook()
// Enter whoever is here into the logbook, and tell who makes an entrance now.
function arrive() {
  const star = met.arrive(board?.agents ?? [], !document.hidden && !view && !sea.busy())
  if (!met.works()) {
    openLogbook(false)
    labelBook()
  }
  return star?.key
}
function stage() {
  const key = arrive()
  if (key !== undefined) sea.enter(key)
}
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
function looks({ coat, pattern, accessory }: Pet) {
  return [coat.name, pattern, accessory === 'None' ? '' : accessory].filter(Boolean).join(' · ')
}
// The card belongs to the pointer. A selected companion shows its traits in its row instead.
function fillCard(tier: Tier, name: string, traits: string, status = '', title = '') {
  const [identity, sign] = byId('identity').children as HTMLCollectionOf<HTMLElement>
  identity.textContent = name
  sign.innerHTML = finsIcon(tier) + ' ' + text[tier]
  sign.style.color = tints[tier]
  byId('traits').textContent = traits
  detail.querySelector('small')!.textContent = status
  detail.querySelector('strong')!.textContent = title
}
function updateDetail() {
  // The logbook has the card.
  if (view) return
  const a = board?.agents.find((a) => a.key === hovered)
  detail.hidden = !a
  if (!a) return
  const pet = traits(a)
  const status = [
    // "12m ago" already says it, and "Completed" is a plural in some languages.
    a.state === 'done' ? '' : text[a.state],
    a.agent,
    a.since > 0 ? age(a.since, a.state) : ''
  ]
    .filter(Boolean)
    .join(' · ')
  fillCard(pet.tier, names.get(a.key) + ' · ' + pet.mood + ' Orca', looks(pet), status, a.title)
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
  if (event.key !== 'Escape') return
  if (view) openLogbook(false)
  else if (picked) select('')
}
function tick() {
  document.querySelectorAll('time').forEach((el) => {
    el.textContent = age(Number(el.dataset.since), el.dataset.state!)
  })
  updateDetail()
  view?.sharpen()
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
  const pet = traits(a)
  const { coat, mood, tier } = pet
  // Without a title, the companion's own name tells the rows apart.
  const name = names.get(a.key)!
  part('.title').textContent = a.title || name
  part('.dot').style.setProperty('--salt', coat.salt)
  part('.dot').style.setProperty('--deep', coat.deep)
  part('b').textContent = name
  part('b').hidden = !a.title
  part('.who').textContent = (attention(a) ? text[a.state] + ' · ' : '') + a.agent
  // Only the color of the text is sure to read on a chosen row, so the fins share it.
  part('.traits').innerHTML = `<span class="tier">${finsIcon(tier)} ${text[tier]}</span> · ${mood} Orca · ${looks(pet)}`
  const time = part('time')
  time.hidden = a.since <= 0
  time.dataset.since = String(a.since)
  time.dataset.state = a.state
  return row
}
// Six agents lower the sea and four raise it again, so it does not go up and down as one comes and goes.
function makeRoom(agents: number) {
  const box = byId('sea')
  const low = agents > (box.classList.contains('low') ? 4 : 5)
  if (low === box.classList.contains('low')) return
  // The first list finds its sea in place, and the logbook has a height of its own.
  box.classList.toggle('glide', rows.size > 0 && !view && !reduced.matches)
  box.classList.toggle('low', low)
}
byId('sea').addEventListener('transitionend', ({ target }) => {
  const box = byId('sea')
  if (target === box) box.classList.remove('glide')
})
function render() {
  byId('name').textContent = board?.name || 'Pod'
  const agents = board?.agents || []
  makeRoom(agents.length)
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

// Whoever needs a person, also above the logbook.
function calls() {
  const waiting = board?.agents.filter(attention) || []
  return waiting.map((agent) => ({ agent, name: names.get(agent.key)!, pet: traits(agent) }))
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
  sea.update(board, names, agents && arrive())
  view?.update(met.met(), calls())
  // Tell a screen reader who has just started to need a person, but not who already did on opening.
  const now = board?.agents.filter(attention) || []
  const fresh = reset || !loaded ? [] : now.filter((a) => !earlier.has(a.key))
  loaded = !failure
  // Keep the news while it holds for anyone, because every change to it is read aloud.
  if (!fresh.length && now.some((a) => told.includes(a.key))) return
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
