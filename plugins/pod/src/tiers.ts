import type { Tier } from './traits'

// One dorsal fin more for every step up from Common, so the tier shows without its color.
export const fins: Record<Tier, number> = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 }
// On the dark card, and around an orca that makes its entrance.
export const tints: Record<Tier, string> = {
  Common: '#a1b0bb',
  Uncommon: '#75ded0',
  Rare: '#8fc4ff',
  Epic: '#c3b2ff',
  Legendary: '#efb953'
}
// On the water of the logbook, whose upper layers are much lighter than the card.
export const inks: Record<'deep' | 'salt', Record<Tier, string>> = {
  deep: { Common: '#e6eff2', Uncommon: '#a8f2e6', Rare: '#c4e0ff', Epic: '#e0d7ff', Legendary: '#ffdc93' },
  salt: { Common: '#10161c', Uncommon: '#10161c', Rare: '#10161c', Epic: '#10161c', Legendary: '#10161c' }
}

export const fin = 'M0 10C4 9 4 2 9.5 0C8.4 4 9 8 11 10Z'
const step = 12.5
export const finsWidth = (tier: Tier) => fins[tier] * step - 1.5
export function finsIcon(tier: Tier) {
  if (!fins[tier]) return ''
  const row = Array.from({ length: fins[tier] }, (_, i) => `<path transform="translate(${i * step})" d="${fin}"/>`)
  return `<svg class="fins" aria-hidden="true" viewBox="0 0 ${finsWidth(tier)} 10" style="width:${finsWidth(tier) * 0.85}px">${row.join('')}</svg>`
}
// Paint the fins around x, standing on y. `grown` tells how far each has come up.
export function paintFins(c: CanvasRenderingContext2D, tier: Tier, x: number, y: number, grown: (i: number) => number) {
  c.fillStyle = tints[tier]
  for (let i = 0; i < fins[tier]; i++) {
    c.save()
    c.translate(x - finsWidth(tier) / 2 + i * step, y)
    c.scale(1, grown(i))
    c.translate(0, -10)
    c.fill(new Path2D(fin))
    c.restore()
  }
}
