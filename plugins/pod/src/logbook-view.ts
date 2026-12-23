import { attention, type Activity } from './activity'
import { levels, models, petOf } from './logbook'
import { badge, ringColor } from './ocean'
import { cutout, paste } from './silhouette'
import { finsIcon, inks, tints } from './tiers'
import type { Pet, Tier } from './traits'
import { water } from './water'
import { whale } from './whale'

// How high the sky and the surface stay above the cells.
const surface = 52
const heights: Record<Tier, number> = { Common: 46, Uncommon: 60, Rare: 64, Epic: 74, Legendary: 104 }

export const styles = `
#logbook{position:absolute;inset:0;overflow:hidden;color:var(--water-ink)}
:root{--water-ink:#fbf8ef}
:root.light{--water-ink:#10161c}
#sea.open{flex-basis:clamp(260px,64vh,560px)}
#sea.open>canvas{visibility:hidden}
#water{position:absolute;inset:0}
#tally{position:absolute;left:14px;top:9px;font-weight:650;line-height:16px;max-width:calc(100% - 120px);font-variant-numeric:tabular-nums}
#calls{position:absolute;right:4px;top:0;height:${surface}px;display:flex;align-items:center}
#calls button{height:100%;padding:0;border-radius:6px}
#logbook button:hover{background:#ffffff24;color:inherit}
#logbook button:focus-visible{outline-color:var(--water-ink)}
#calls canvas,.cell canvas{display:block}
#more{padding:0 7px;border-radius:9px;font-size:11px;line-height:18px;font-weight:650;background:var(--water-ink);color:var(--bg)}
#levels{position:absolute;inset:${surface}px 0 0;overflow-y:auto;scrollbar-width:none;padding:4px 10px 14px 14px}
.level{display:grid;grid-template-columns:68px 1fr;align-items:center}
.level h3{margin:0;font-size:11px;line-height:14px;font-weight:650;color:var(--deep)}
:root.light .level h3{color:var(--salt)}
.level .fins{display:block;margin-top:3px;height:8px}
.cells{display:grid}
.cell{display:grid;place-items:center;padding:0;min-width:0;border-radius:10px}
.cell[aria-pressed=true]{background:#ffffff26;box-shadow:inset 0 0 0 1.5px var(--water-ink)}
`

type Words = Record<Tier | 'logbook' | 'unmet' | Activity['state'], string>
export type Call = { agent: Activity; name: string; pet: Pet }

// An open logbook. It exists only while it is open, so the panel carries nothing for a closed one.
export function openLogbookView(
  box: HTMLElement,
  text: Words,
  met: { [cell: string]: number },
  waiting: Call[],
  // Tell which cell to describe, and whether it lies in the lower half. Nothing means no cell.
  describe: (cell?: { tier: Tier; pet?: Pet; low: boolean }) => void,
  answer: (key: string) => void
) {
  box.innerHTML = `<canvas id="water" aria-hidden="true"></canvas><div id="tally"></div><div id="calls"></div>
<div id="levels">${levels
    .map(
      ([tier, names]) => `<div class="level" role="group" aria-label="${text[tier]}">
<h3 aria-hidden="true" style="--deep:${inks.deep[tier]};--salt:${inks.salt[tier]}">${text[tier]}${finsIcon(tier)}</h3>
<div class="cells">${names.map((name) => `<button class="cell" data-cell="${name}" aria-pressed="false" tabindex="-1"><canvas aria-hidden="true"></canvas></button>`).join('')}</div></div>`
    )
    .join('')}</div>`
  const find = <T extends HTMLElement>(selector: string) => box.querySelector<T>(selector)!
  const back = find<HTMLCanvasElement>('#water'),
    tally = find('#tally'),
    calls = find('#calls'),
    deck = find('#levels')
  const buttons = [...box.querySelectorAll<HTMLButtonElement>('.cell')]
  const tierOf = new Map(levels.flatMap(([tier, names]) => names.map((name) => [name, tier] as const)))
  let picked = '',
    pointed = '',
    focused = ''
  buttons[0].tabIndex = 0

  // The one under the pointer first, then the one the keyboard is on, then the pressed one.
  function tell() {
    const cell = pointed || focused || picked
    const button = buttons.find((one) => one.dataset.cell === cell)
    if (!button) return describe()
    const { top, height } = button.getBoundingClientRect()
    const all = box.getBoundingClientRect()
    describe({
      tier: tierOf.get(cell)!,
      pet: cell in met ? petOf(met[cell]) : undefined,
      low: top + height / 2 > all.top + surface + (all.height - surface) / 2
    })
  }
  for (const button of buttons) {
    const cell = button.dataset.cell!
    button.onpointerenter = () => ((pointed = cell), tell())
    button.onpointerleave = () => ((pointed = ''), tell())
    button.onfocus = () => {
      for (const one of buttons) one.tabIndex = one === button ? 0 : -1
      focused = button.matches(':focus-visible') ? cell : ''
      tell()
    }
    button.onblur = () => ((focused = ''), tell())
    button.onclick = () => {
      picked = picked === cell ? '' : cell
      for (const one of buttons) one.setAttribute('aria-pressed', String(one.dataset.cell === picked))
      tell()
    }
  }
  deck.onscroll = tell
  // One stop for Tab. The arrows go from cell to cell, up and down to the closest one.
  deck.onkeydown = (event) => {
    const at = buttons.indexOf(event.target as HTMLButtonElement)
    if (at < 0 || event.altKey || event.ctrlKey || event.metaKey) return
    const place = (one: HTMLElement) => {
      const { left, width, top, height } = one.getBoundingClientRect()
      return { x: left + width / 2, y: top + height / 2 }
    }
    const beside = (way: 1 | -1) => {
      const from = place(buttons[at])
      const beyond = buttons
        .map((one) => ({ one, ...place(one) }))
        .filter(({ y }) => (y - from.y) * way > 8)
        .sort((a, b) => (a.y - b.y) * way || Math.abs(a.x - from.x) - Math.abs(b.x - from.x))
      const row = beyond.filter(({ y }) => Math.abs(y - beyond[0].y) < 8)
      return row.sort((a, b) => Math.abs(a.x - from.x) - Math.abs(b.x - from.x))[0]?.one
    }
    const next = {
      ArrowRight: () => buttons[at + 1],
      ArrowLeft: () => buttons[at - 1],
      ArrowDown: () => beside(1),
      ArrowUp: () => beside(-1),
      Home: () => buttons[0],
      End: () => buttons.at(-1)
    }[event.key]
    if (!next) return
    event.preventDefault()
    next()?.focus()
  }

  const isLight = () => document.documentElement.classList.contains('light')
  function prepare(canvas: HTMLCanvasElement, width: number, height: number) {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    canvas.style.cssText = `width:${width}px;height:${height}px`
    const c = canvas.getContext('2d')!
    c.scale(ratio, ratio)
    return { c, ratio }
  }
  function paintWater() {
    const w = box.clientWidth,
      h = box.clientHeight,
      light = isLight()
    const { c } = prepare(back, w, h)
    // A sea a little wider than the panel, at a moment when its island is out of sight and the waves
    // are low behind the title. Its bed lies below the edge, too dark to read on.
    const wide = w * 1.35
    const unit = Math.max(0.7, Math.min(wide / 360, h / 580, 1.65))
    const moment = (1.107 * wide) / (21 * unit)
    const bed = 26 * Math.min(wide / 360, h / 580, 1.65)
    c.save()
    c.translate(w - wide, 0)
    // The corals keep to the right, away from the names of the tiers.
    const corals = [0.86, 0.46, 0.95, 0.6].map((x) => wide - w + w * x)
    water(c, wide, h + bed, 46, moment, light, corals)
    c.restore()
    // No star behind the title.
    c.fillStyle = light ? '#fbf8ef' : '#111d2b'
    c.fillRect(0, 0, w * 0.55, 31)
    // It gets darker further down.
    if (light) return
    const shade = c.createLinearGradient(0, h * 0.35, 0, h)
    shade.addColorStop(0, '#080d1100')
    shade.addColorStop(1, '#080d11b0')
    c.fillStyle = shade
    c.fillRect(0, h * 0.35, w, h)
  }
  function paintCells() {
    const light = isLight()
    const room = deck.clientWidth - 24 - 68
    for (const [tier, names] of levels) {
      const across = tier === 'Common' && room < 420 ? 4 : names.length
      const width = Math.floor(Math.min(room / across, tier === 'Legendary' ? 200 : 150))
      const height = heights[tier]
      const scale = Math.min(width / 142, height / 88)
      for (const name of names) {
        const button = buttons.find((one) => one.dataset.cell === name)!
        button.parentElement!.style.gridTemplateColumns = `repeat(${across},1fr)`
        const { c, ratio } = prepare(button.firstElementChild as HTMLCanvasElement, width, height)
        const known = name in met
        const pet = petOf(known ? met[name] : models[name])
        // A Legendary one gives away nothing but that it is there.
        button.setAttribute(
          'aria-label',
          [...new Set([name === tier ? text[tier] : name, text[tier], known ? pet.name : text.unmet])].join(', ')
        )
        if (tier === 'Legendary') {
          const glow = c.createRadialGradient(width / 2, height / 2, 5, width / 2, height / 2, height / 2)
          glow.addColorStop(0, tints[tier] + '88')
          glow.addColorStop(1, tints[tier] + '00')
          c.fillStyle = glow
          c.fillRect(0, 0, width, height)
        }
        c.translate(width / 2 + 7 * scale, height / 2 + 8 * scale)
        c.scale(scale, scale)
        if (known) {
          whale(c, pet, 0, 0.5, false, light)
          continue
        }
        const cut = (color: string, rim?: number) => paste(c, cutout(pet, 0, 0.5, light, scale * ratio, color, rim))
        cut(tier === 'Legendary' ? tints[tier] : light ? '#3b8488' : '#5c8096', tier === 'Legendary' ? 2.6 : 1.6)
        cut(tier === 'Legendary' ? '#080d11' : light ? '#5fa9a7' : '#122a3d')
      }
    }
    tally.textContent = `${text.logbook} ${Object.keys(met).length} / ${buttons.length}`
  }
  // Whoever needs a person stays above the water, with the same signs as in the sea.
  function paintCalls() {
    const light = isLight()
    const width = 50
    const room = Math.max(1, Math.floor((box.clientWidth - tally.offsetLeft - tally.offsetWidth - 40) / width))
    const held = calls.contains(document.activeElement)
    const rest = waiting.length - room
    calls.replaceChildren(
      ...(rest > 0 ? [Object.assign(document.createElement('span'), { id: 'more', textContent: '+' + rest })] : []),
      ...waiting.slice(0, room).map(({ agent, name, pet }) => {
        const button = document.createElement('button')
        button.dataset.key = agent.key
        button.setAttribute('aria-label', [name, text[agent.state]].join(', ') + (agent.title && ': ' + agent.title))
        button.title = agent.title || name
        button.onclick = () => answer(agent.key)
        const canvas = document.createElement('canvas')
        button.append(canvas)
        const { c } = prepare(canvas, width, surface)
        c.translate(width / 2 + 3, 31)
        if (agent.state !== 'failed') {
          c.strokeStyle = ringColor(light)
          c.lineWidth = 1.6
          for (const [radius, alpha] of [[13, 0.85], [19, 0.4]]) {
            c.globalAlpha = alpha
            c.beginPath()
            c.arc(0, 0, radius, 0, Math.PI * 2)
            c.stroke()
          }
          c.globalAlpha = 1
        }
        c.save()
        c.scale(0.38, 0.38)
        c.rotate(agent.state === 'failed' ? -0.16 : -0.42)
        whale(c, pet, 0, 0.4, false, light)
        c.restore()
        c.scale(0.6, 0.6)
        c.translate(12, 4)
        badge(c, agent, light)
        return button
      })
    )
    // Whoever the focus was on has left, or is drawn anew.
    if (held) ((calls.querySelector('button') ?? buttons.find((one) => one.tabIndex === 0)) as HTMLElement).focus()
  }
  function paint() {
    if (!box.clientWidth || !box.clientHeight) return
    paintWater()
    paintCells()
    paintCalls()
  }
  const watch = new ResizeObserver(paint)
  watch.observe(box)
  box.hidden = false
  paint()
  buttons[0].focus()
  return {
    paint,
    // Whom you have met, and who needs a person right now.
    update(record: { [cell: string]: number }, now: Call[]) {
      const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
      const news = !same(met, record)
      const others = !same(waiting, now)
      met = record
      waiting = now
      if (news) paintCells()
      if (news || others) paintCalls()
      if (news) tell()
    },
    close() {
      watch.disconnect()
      box.hidden = true
      box.replaceChildren()
    }
  }
}
