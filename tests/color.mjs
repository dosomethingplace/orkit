// How colors look next to each other, for the tests.
import assert from 'node:assert/strict'

const mix = (rows, color) => rows.map(row => row.reduce((sum, weight, i) => sum + weight * color[i], 0))

function linear(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i)
  return hex.slice(1).match(/../g).map(byte => {
    const value = parseInt(byte, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
}

export function luminance(hex) {
  return mix([[.2126, .7152, .0722]], linear(hex))[0]
}

export function contrast(ink, paper) {
  const a = luminance(ink), b = luminance(paper)
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
}

// What CSS color-mix(in srgb, top share, under) paints.
export function blend(top, share, under) {
  const [a, b] = [top, under].map(hex => hex.slice(1).match(/../g).map(byte => parseInt(byte, 16)))
  return '#' + a.map((value, i) => Math.round(value * share + b[i] * (1 - share)).toString(16).padStart(2, '0')).join('')
}

// What the browser paints for a #rrggbbaa color that lies on an opaque one. Without the last byte it hides what is below.
export function lay(top, under) {
  assert.match(top, /^#[0-9a-f]{6}([0-9a-f]{2})?$/i)
  return blend(top.slice(0, 7), parseInt(top.slice(7) || 'ff', 16) / 255, under)
}

// Machado, Oliveira and Fernandes (2009), full severity, for linear RGB.
export const colorBlind = {
  protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]]
}

// OKLab distance times 100. About 2 is the smallest difference people notice between two swatches.
export function distance(one, two, vision) {
  const [a, b] = [one, two].map(hex => {
    const seen = (vision ? mix(colorBlind[vision], linear(hex)) : linear(hex)).map(value => Math.min(1, Math.max(0, value)))
    const cones = mix([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566],
      [.0883024619, .2817188376, .6299787005]], seen).map(Math.cbrt)
    return mix([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099],
      [.0259040371, .7827717662, -.8086757660]], cones)
  })
  return 100 * Math.hypot(...a.map((value, i) => value - b[i]))
}
