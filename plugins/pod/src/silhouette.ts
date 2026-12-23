import type { Pet } from './traits'
import { whale } from './whale'

// The box around a companion, in its own units, with room for an outline.
const left = 94,
  top = 66,
  width = 180,
  height = 110
export type Cutout = HTMLCanvasElement
// The shape of a companion in one color, wider all around by `rim`. Cutting it out is slow and
// pasting it is not, so keep one for as long as the pose lasts.
export function cutout(pet: Pet, t: number, beat: number, light: boolean, scale: number, color: string, rim = 0) {
  const sheet = () => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    return canvas
  }
  const shape = sheet()
  const c = shape.getContext('2d')!
  c.scale(scale, scale)
  c.translate(left, top)
  whale(c, pet, t, beat, false, light)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = color
  c.fillRect(-left, -top, width, height)
  if (!rim) return shape
  const outline = sheet()
  const o = outline.getContext('2d')!
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    o.drawImage(shape, Math.cos(a) * rim * scale, Math.sin(a) * rim * scale)
  }
  return outline
}
export function paste(c: CanvasRenderingContext2D, piece: Cutout) {
  c.drawImage(piece, -left, -top, width, height)
}
