import type { Activity } from './activity'
import { recall, remember } from './memory'
import { traits, type Pet, type Tier } from './traits'

// What there is to meet, one sign for each kind of orca. The odds of a cell are those of its tier,
// shared by the cells beside it.
export const levels: readonly (readonly [Tier, readonly string[]])[] = [
  ['Common', ['Coral', 'Amber', 'Kelp', 'Lagoon', 'Cobalt', 'Iris', 'Berry', 'Ink']],
  ['Uncommon', ['Sprout', 'Cup', 'Cap']],
  ['Rare', ['Duck', 'Headphones', 'Crown']],
  ['Epic', ['Pearl', 'Frost']],
  ['Legendary', ['Legendary']]
]
// Whose shape stands in a cell before anybody is met.
export const models: { [cell: string]: number } = {
  Coral: 19, Amber: 0, Kelp: 6, Lagoon: 13, Cobalt: 34, Iris: 9, Berry: 17, Ink: 45,
  Sprout: 61, Cup: 24, Cap: 60,
  Duck: 65, Headphones: 5, Crown: 436,
  Pearl: 3148, Frost: 201,
  // The one in the picture of the odds.
  Legendary: 1233492
}
const cells = levels.flatMap(([, names]) => names)

export const petOf = (seed: number) => traits({ seed } as Activity)
export function cellOf({ tier, coat, accessory }: Pet): string {
  if (tier === 'Legendary') return tier
  return tier === 'Common' || tier === 'Epic' ? coat.name : accessory
}

// The first orca met for each cell, and the rare ones that have made their entrance. Seeds are all
// it takes to draw them again. Nothing else is kept.
const version = 1
const most = 256
const isSeed = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 2 ** 32
const object = (value: unknown): { [name: string]: unknown } =>
  value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {}

// Drop whatever does not make sense, and keep the rest.
function read() {
  const { v, met, shown } = object(recall<unknown>('logbook', null))
  const known = v === version
  const kept = known ? object(met) : {}
  return {
    // Nothing legible is there yet.
    first: !known,
    newer: typeof v === 'number' && v > version,
    met: Object.fromEntries<number>(
      cells.flatMap((cell) => {
        const seed = kept[cell]
        return isSeed(seed) && cellOf(petOf(seed)) === cell ? [[cell, seed] as const] : []
      })
    ),
    shown: known && Array.isArray(shown) ? shown.filter(isSeed).slice(-most) : []
  }
}

// Who may make an entrance, and who has missed theirs. Whoever needs a person comes first, so a rare
// orca at the surface puts its entrance off. One that already sleeps goes without.
export function cast(agents: Activity[], shown: number[], first: boolean) {
  const rare = agents
    .filter(({ seed }) => seed !== undefined && !shown.includes(seed))
    .map((agent) => ({ agent, tier: petOf(agent.seed!).tier }))
    .filter(({ tier }) => tier === 'Epic' || tier === 'Legendary')
    .sort((a, b) => Number(b.tier === 'Legendary') - Number(a.tier === 'Legendary'))
    .map(({ agent }) => agent)
  const awake = rare.filter(({ state }) => state !== 'done')
  // Whoever was here before the logbook shares a single entrance.
  const line = first ? awake.slice(0, 1) : awake
  const star = line.find(({ state }) => state === 'working')
  const later = line.filter((agent) => agent === star || agent.state !== 'working').map(({ seed }) => seed)
  return { star, missed: rare.map(({ seed }) => seed!).filter((seed) => !later.includes(seed)) }
}

export function logbook() {
  let works = remember('probe', 1) && !read().newer
  try {
    localStorage.removeItem('probe')
  } catch {}
  return {
    // Whether Pod can remember whom you met. Otherwise there is no logbook, and no entrance either,
    // because it would repeat every time the panel opens.
    works: () => works,
    met: () => read().met,
    // Note everybody present. Returns who makes an entrance now, if the stage is free for one.
    arrive(agents: Activity[], free: boolean): Activity | undefined {
      if (!works) return
      // Two open panels share one logbook, so start from what it says now.
      const { met, shown, first, newer } = read()
      // Leave alone what a later version of Pod has written.
      if (newer) return void (works = false)
      let news = first
      // Orca lists the newest status first. Only a known session counts, because an orca without one
      // changes with its terminal.
      for (const { seed } of [...agents].reverse()) {
        if (seed === undefined) continue
        const cell = cellOf(petOf(seed))
        if (cell in met) continue
        met[cell] = seed
        news = true
      }
      const { star, missed } = cast(agents, shown, first)
      if (star && free) missed.push(star.seed!)
      if (news || missed.length)
        works = remember('logbook', { v: version, met, shown: [...shown, ...new Set(missed)].slice(-most) })
      return works && free ? star : undefined
    }
  }
}
