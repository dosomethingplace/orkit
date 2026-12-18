import type { Activity } from './protocol'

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

// Base, highlight, shadow and belly.
export const palettes = {
  Midnight: ['#26345b', '#506592', '#141b38', '#f7fff7'],
  Denim: ['#365597', '#789ae8', '#233260', '#fcf3ce'],
  Lagoon: ['#15b298', '#75efd0', '#176075', '#edffe5'],
  Lilac: ['#9363ca', '#dcafff', '#513580', '#ffe8ff'],
  Melon: ['#f46e64', '#ffbb85', '#ae395a', '#fff2c4'],
  Biscuit: ['#e4a960', '#ffe398', '#935235', '#fff8df'],
  Glacier: ['#55adfa', '#aef7ff', '#3560bd', '#f0ffff'],
  Berry: ['#d95299', '#ff9aba', '#872c74', '#fff0c9'],
  Plum: ['#843462', '#de6b9e', '#4e244e', '#ffeadf'],
  Marine: ['#177297', '#70dedc', '#154372', '#f8fff1'],
  Matcha: ['#71ac59', '#ccee75', '#266463', '#fffee1'],
  Peach: ['#ff906e', '#ffe3a7', '#ba5264', '#fff4cf'],
  Iris: ['#6766cf', '#b7b9ff', '#453489', '#fff0f5'],
  Cherry: ['#d63956', '#ff958e', '#80284d', '#ffe6d7'],
  Honeydew: ['#5ad8b4', '#b2ffce', '#28859b', '#fffce9'],
  Orchid: ['#b752bf', '#ffa8ec', '#6e388b', '#ffedfa'],
  Aurora: ['#3585be', '#80ffe7', '#453087', '#abffde'],
  Ghost: ['#b0f9ff', '#ffffff', '#51a8c7', '#f2edff'],
  Stardust: ['#49308b', '#b88fff', '#271854', '#ffd3fa'],
  Gold: ['#ffb224', '#ffff89', '#b2502e', '#fffae2']
}
export function rarity(roll: number) {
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
  const pick = <T extends string>(field: string, items: readonly T[]) =>
    items[Math.floor(roll(field) * items.length)]
  const tier = rarity(roll('rarity') * 1000)
  const species = /codex/i.test(activity.agent)
    ? 'Orca'
    : /claude/i.test(activity.agent)
      ? 'Dolphin'
      : /gemini/i.test(activity.agent)
        ? 'Porpoise'
        : 'Whale'
  const colors = [
    'Midnight',
    'Denim',
    'Lagoon',
    'Lilac',
    'Melon',
    'Biscuit',
    'Glacier',
    'Berry'
  ] as const
  const palette =
    tier === 'Legendary'
      ? pick('special', ['Gold', 'Stardust'])
      : tier === 'Epic'
        ? pick('special', ['Aurora', 'Ghost'])
        : roll('tint') < 0.5
          ? pick('color', colors)
          : pick('color', ['Plum', 'Marine', 'Matcha', 'Peach', 'Iris', 'Cherry', 'Honeydew', 'Orchid'])
  const accessory =
    tier === 'Common'
      ? pick('hat', ['Sprout', 'Bow', 'Bandage', 'Glasses', 'Straw hat', 'None', 'None'])
      : tier === 'Uncommon'
        ? pick('hat', ['Coffee', 'Nightcap', 'Box', 'Bug'])
        : pick('hat', ['Crown', 'Duck', 'Flame', 'Headphones'])
  return {
    seed,
    species,
    tier,
    palette,
    colors: palettes[palette],
    name: pick('name', names),
    body: pick('body', ['Chubby', 'Sleek', 'Baby', 'Jumbo', 'Round']),
    pattern: pick('pattern', ['Spots', 'Stars', 'Heart', 'Stripes', 'Marble', 'Freckles']),
    eyes: pick('eyes', ['Sleepy', 'Bright', 'Cool', 'Wink']),
    fin: pick('fin', ['Tall', 'Curved', 'Tiny', 'Round']),
    mood: pick('mood', ['Lazy', 'Curious', 'Hyper', 'Shy', 'Social', 'Sleepy']),
    accessory,
    trail:
      tier === 'Legendary'
        ? ('Rainbow' as const)
        : tier === 'Epic'
          ? ('Stars' as const)
          : pick('trail', ['Hearts', 'Bubbles', 'Bubbles', 'Stars']),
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
