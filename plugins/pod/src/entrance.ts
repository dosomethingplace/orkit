import { cutout, paste, type Cutout } from './silhouette'
import { finsWidth, paintFins, tints } from './tiers'
import type { Swim } from './motion'
import { ellipse, whale } from './whale'

const { sin, min, max, PI } = Math
const ease = (x: number) => (1 - Math.cos(PI * min(1, max(0, x)))) / 2
const between = (t: number, from: number, to: number) => ease((t - from) / (to - from))
const dark = '#080d11'

// An Epic or Legendary orca comes in as a silhouette and gets its colors back from nose to tail.
export type Entrance = {
  key: string
  // Whose entrance it is. The same terminal can start another session.
  seed?: number
  // When it began, on a clock where the swim from the edge takes the first 2.4 seconds.
  start: number
  // Whether it was in view already, so the silhouette has to fade in.
  seen: boolean
  // A paused sea shows only the outline and the fins, for a moment.
  still: boolean
  // It glides in the pose of its last moment, so the pieces fit and it swims on without a jerk.
  beat: number
  pieces?: { shape: Cutout; rim: Cutout }
}
export const entranceSeconds = 3.1
// Skips the part before a companion from outside comes into view.
export const headStart = 1.1

export function paintEntrance(
  c: CanvasRenderingContext2D,
  e: Entrance,
  s: Swim,
  t: number,
  light: boolean,
  blink: boolean,
  scale: number
) {
  const u = t - e.start
  const end = e.start + entranceSeconds
  const legendary = s.pet.tier === 'Legendary'
  const color = tints[s.pet.tier]
  const cut = (color: string, rim?: number) => cutout(s.pet, end, e.beat, light, scale, color, rim)
  const { shape, rim } = (e.pieces ??= { shape: cut(dark), rim: cut(color, legendary ? 4 : 3) })
  if (e.still) {
    paste(c, rim)
    return whale(c, s.pet, end, e.beat, blink, light)
  }
  const cover = e.seen ? between(u, headStart, headStart + 0.25) : 1
  const open = between(u, 1.65, 2.3)
  if (cover < 1) whale(c, s.pet, end, e.beat, blink, light)
  c.save()
  c.globalAlpha *= cover * (1 - between(u, 2.65, entranceSeconds))
  paste(c, rim)
  c.restore()
  c.save()
  c.globalAlpha *= cover
  if (open < 1) paste(c, shape)
  if (open > 0) {
    const edge = 74 - open * 164
    c.beginPath()
    c.moveTo(100, -66)
    for (let y = -66; y <= 44; y += 5) c.lineTo(edge + 5 * sin(y / 9 + t * 5), y)
    c.lineTo(100, 44)
    c.clip()
    whale(c, s.pet, end, e.beat, blink, light)
  }
  c.restore()
  if (!legendary) return
  for (let i = 0; i < 7; i++) {
    const rise = (u - 1.7 - i * 0.1) / 0.8
    if (rise <= 0 || rise >= 1) continue
    c.save()
    c.globalAlpha *= sin(PI * rise)
    ellipse(c, color, 50 - i * 17 + sin(i * 4 + rise * 4) * 5, -24 - rise * 30 - (i % 3) * 5, 2 + (i % 3))
    c.restore()
  }
}

// The fins of its tier come up one by one below the name, or next to it where the sea ends there.
export function paintTier(
  c: CanvasRenderingContext2D,
  e: Entrance,
  s: Swim,
  t: number,
  w: number,
  h: number,
  name?: { left: number; right: number; top: number }
) {
  const { tier } = s.pet
  const u = t - e.start
  const up = e.still ? 1 : (u - 2) / 0.5
  const alpha = min(1, up * 4) * (e.still ? 1 : 1 - between(u, 2.8, entranceSeconds))
  if (alpha <= 0) return
  const wide = finsWidth(tier) + 14
  let x = max(wide / 2 + 4, min(w - wide / 2 - 4, s.x))
  let y = s.y + 37 * s.scale + 22
  if (y > h - 20) {
    y = h - 20
    if (name) {
      y = name.top + 2
      x = name.right + wide < w ? name.right + wide / 2 : name.left - wide / 2
    }
  }
  c.save()
  c.globalAlpha = alpha
  c.fillStyle = dark
  c.beginPath()
  c.roundRect(x - wide / 2, y, wide, 17, 9)
  c.fill()
  paintFins(c, tier, x, y + 13.5, (i) => min(1, max(0, up * 5 - i)))
  c.restore()
}

// Light falls from the sun or the moon on a Legendary orca. It stays behind every companion.
export function paintBeam(c: CanvasRenderingContext2D, e: Entrance, s: Swim, t: number, w: number, surface: number, light: boolean) {
  const u = t - e.start
  const alpha = between(u, 0.9, 1.6) * (1 - between(u, 2.4, entranceSeconds)) * (light ? 0.55 : 0.3)
  if (s.pet.tier !== 'Legendary' || e.still || alpha <= 0 || !Number.isFinite(s.x)) return
  const bottom = s.y + 60 * s.scale
  const color = light ? '#fff6d8' : tints.Legendary
  const fade = c.createLinearGradient(0, surface, 0, bottom)
  fade.addColorStop(0, color)
  fade.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha = alpha
  c.fillStyle = fade
  c.beginPath()
  c.moveTo(w * 0.73 - 16, surface + 3)
  c.lineTo(w * 0.73 + 16, surface + 3)
  c.lineTo(s.x + 74 * s.scale, bottom)
  c.lineTo(s.x - 74 * s.scale, bottom)
  c.fill()
  c.restore()
}
