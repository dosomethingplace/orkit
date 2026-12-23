import type { Activity } from './activity'

// Independent rolls keep existing traits stable when a new trait is introduced.
export function hash(value: string) {
  let n = 2166136261
  for (let i = 0; i < value.length; i++) n = Math.imul(n ^ value.charCodeAt(i), 16777619)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}

const names =
  'Mochi Pickle Boba Tofu Pip Chai Waffle Soba Miso Kiki Pebble Fin Fig Momo Doodle Kelp Taro Coco Nori Bean Dango Gumi Kiwi Pogo Otto Maple Zuzu Taffy Noodle Bubble Nacho Bingo Yuzu Sushi Tiki Poppy Milo Juno Luna Echo Churro Sunny Pudding Berry Toast Muffin Button Lilo Sumi Tilly Cloud Pepper Pippa Biscuit Fizz Tango Maki Soda Chip Mint Mango Brie Bubbles Dot'.split(
    ' '
  )

// Keep the hue across themes, with a brighter tint against deep water.
const coats = [
  { name: 'Ink', salt: '#080d11', deep: '#080d11' },
  { name: 'Iris', salt: '#59429f', deep: '#aa92ff' },
  { name: 'Lagoon', salt: '#006c6a', deep: '#3cd3b1' },
  { name: 'Cobalt', salt: '#2547aa', deep: '#669bff' },
  { name: 'Coral', salt: '#bf4633', deep: '#ff7755' },
  { name: 'Berry', salt: '#9b305a', deep: '#f17eab' },
  { name: 'Kelp', salt: '#426222', deep: '#a1cd65' },
  { name: 'Amber', salt: '#a55214', deep: '#ffb656' }
] as const
const pearl = { name: 'Pearl', salt: '#fbf8ef', deep: '#fbf8ef' }
const frost = { name: 'Frost', salt: '#e2f7f5', deep: '#e2f7f5' }

const accents = {
  Signal: '#ff6939',
  Seafoam: '#75ded0',
  Sky: '#82b8ff',
  Mist: '#d1e0e4',
  Pearl: '#ff6939',
  Inverse: '#75ded0',
  Gold: '#efb953',
  Eclipse: '#dbae5f'
}
export type Tier = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary'
export function rarity(roll: number): Tier {
  return roll < 650
    ? 'Common'
    : roll < 880
      ? 'Uncommon'
      : roll < 970
        ? 'Rare'
        : roll < 998
          ? 'Epic'
          : 'Legendary'
}
export function traits(activity: Activity) {
  const seed = activity.seed ?? hash(activity.key)
  const roll = (field: string) => hash(seed + '/' + field) / 4294967296
  const pick = <const T>(field: string, items: readonly T[]) =>
    items[Math.floor(roll(field) * items.length)]
  const tier = rarity(roll('rarity') * 1000)
  const palette =
    tier === 'Legendary'
      ? pick('special', ['Gold', 'Eclipse'])
      : tier === 'Epic'
        ? pick('special', ['Pearl', 'Inverse'])
        : pick('color', ['Mist', 'Signal', 'Seafoam', 'Sky'])
  const accessory =
    tier === 'Common'
      ? ('None' as const)
      : tier === 'Uncommon'
        ? pick('hat', ['Cup', 'Cap', 'Sprout'])
        : pick('hat', ['Crown', 'Duck', 'Headphones'])
  return {
    seed,
    coat: palette === 'Pearl' ? pearl : palette === 'Inverse' ? frost : pick('coat', coats),
    tier,
    palette,
    accent: accents[palette],
    name: pick('name', names),
    body: pick('body', ['Chubby', 'Sleek', 'Baby', 'Jumbo', 'Round']),
    pattern: pick('pattern', ['Sweep', 'Cove', 'Drop', 'Crest', 'Split', 'Arc']),
    eyes: pick('eyes', ['Sleepy', 'Bright', 'Cool', 'Wink']),
    fin: pick('fin', ['Tall', 'Curved', 'Tiny', 'Round']),
    mood: pick('mood', ['Lazy', 'Curious', 'Hyper', 'Shy', 'Social', 'Sleepy']),
    accessory,
    trail: pick('trail', ['Pair', 'Stream', 'Ripple']),
    phase: roll('phase') * Math.PI * 2,
    tag: hash(seed + '/tag')
      .toString(36)
      .slice(-3)
      .toUpperCase()
  }
}
export type Pet = ReturnType<typeof traits>

// Keep the short name on its own unless two visible pets share it.
export function nicknames(agents: Activity[]) {
  const pets = agents.map(traits)
  const names = new Map<string, string>()
  const counts = new Map<string, number>()
  for (const p of pets) counts.set(p.name, (counts.get(p.name) || 0) + 1)
  const used = new Set<string>()
  pets.forEach((p, i) => {
    const label = counts.get(p.name) === 1 ? p.name : p.name + ' ' + p.tag
    let unique = label
    for (let n = 2; used.has(unique); n++) unique = label + ' ' + n
    names.set(agents[i].key, unique)
    used.add(unique)
  })
  return names
}
