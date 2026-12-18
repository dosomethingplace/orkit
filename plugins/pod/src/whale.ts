import type { Pet } from './traits'

type Context = CanvasRenderingContext2D
const ink = '#080d11',
  salt = '#fbf8ef'
const { sin, cos } = Math

function fill(c: Context, color: string, d: string) {
  c.fillStyle = color
  c.fill(new Path2D(d))
}
export function ellipse(
  c: Context,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
  angle = 0
) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}

// A single small object or marking carries the companion's accent.
function ornament(c: Context, pet: Pet, accent: string, t: number) {
  c.save()
  c.translate(21, -19)
  c.rotate(0.12 + sin(t) * 0.035)
  switch (pet.accessory) {
    case 'Duck':
      fill(c, accent, 'M-9 -7 Q-5 -4 0 -6 Q9 -7 8 -3 Q7 2 -1 2 Q-8 2 -9 -7')
      ellipse(c, accent, 5, -9, 4.6)
      fill(c, ink, 'M9 -10L13 -8L9 -7Z')
      ellipse(c, ink, 6, -10, 0.88)
      break
    case 'Sprout':
      fill(c, accent, 'M0 2Q-1 -4 -9 -4Q-8 -11 0 -6Q1 -15 11 -14Q11 -6 2 -5L2 2Z')
      break
    case 'Crown':
      fill(c, accent, 'M-8 1L-10 -10L-4 -6L0 -14L4 -6L10 -10L8 1Z')
      break
    case 'Headphones':
      c.lineWidth = 2.6
      c.strokeStyle = accent
      c.beginPath()
      c.arc(0, 8, 13, Math.PI, 2 * Math.PI)
      c.stroke()
      ellipse(c, accent, -13, 10, 3.6, 6)
      break
    case 'Cup':
      c.strokeStyle = accent
      c.lineWidth = 2
      c.beginPath()
      c.arc(5, -5, 3, 0, Math.PI * 2)
      c.stroke()
      fill(c, accent, 'M-6 -9H5V-3Q5 1 0 1H-1Q-6 1 -6 -3Z')
      break
    case 'Cap':
      fill(c, accent, 'M-9 1C-9 -11 8 -12 8 -1L16 0Q13 3 -9 1')
      break
  }
  c.restore()
}

const fins = {
  Tall: 'M-23 -6C-13 -13 -18 -31 -4 -38Q-2 -39 -2 -36Q-5 -19 10 -15Z',
  Curved: 'M-22 -6Q-14 -13 -18 -29Q-18 -31 -15 -30Q-5 -29 5 -15Z',
  Tiny: 'M-23 -7Q-16 -14 -10 -23Q-8 -25 -7 -22Q-6 -17 2 -14Z',
  Round: 'M-19 -7C-20 -36 -4 -33 -1 -17L5 -12Z'
}
const patches = {
  Sweep: 'M-1 -4C4 -12 14 -16 24 -12Q21 -4 1 -3Q-2 -3 -1 -4',
  Cove: 'M2 -5Q5 -15 22 -13Q26 -12 22 -9C15 -4 13 -7 7 -4Q1 -1 2 -5',
  Drop: 'M6 -5C6 -11 17 -16 23 -12C30 -6 8 -1 6 -5',
  Crest: 'M-3 -3Q7 -17 25 -13Q18 -8 -3 -3',
  Split: 'M5 -6Q9 -14 25 -12Q21 -6 5 -6M-2 -3Q-1 -7 4 -7Q4 -3 -2 -3',
  Arc: 'M3 -2C6 -10 12 -13 22 -14Q18 -7 3 -2'
}

// Body coordinates run from the moving tail stock at -48 to the nose at +51.
// Keep the eye on the ivory sweep, as in the Orkit mark.
export function whale(
  c: Context,
  p: Pet,
  t: number,
  beat: number,
  blink: boolean,
  light: boolean,
  portrait?: 'sleep' | 'awake' | 'yawn'
) {
  const body = p.palette === 'Pearl' ? salt : p.palette === 'Inverse' ? '#e2f7f5' : ink
  const belly = body === ink ? salt : ink
  const accent = light
    ? (
        { Mist: '#4d6879', Seafoam: '#11887e', Sky: '#2b63ad', Inverse: '#11887e' } as Partial<
          Record<Pet['palette'], string>
        >
      )[p.palette] ?? p.accent
    : p.accent
  const [sx, sy] = {
    Baby: [0.8, 0.85],
    Round: [0.91, 1.14],
    Chubby: [1.01, 1.12],
    Sleek: [1.08, 0.83],
    Jumbo: [1.11, 1.09]
  }[p.body]
  const bend = sin(beat) * 6
  c.save()
  c.scale(sx, sy)
  c.save()
  c.translate(-47, bend)
  c.rotate(-0.42 * sin(beat - 0.58))
  fill(c, body, 'M5 0C-4 -3 -5 -14 -19 -13Q-18 -5 -10 0Q-17 5 -20 13Q-6 14 5 0')
  c.restore()
  fill(c, body, fins[p.fin])
  const nose =
    p.species === 'Dolphin'
      ? 'C39 -14 38 -5 43 -4Q62 -3 51 3L37 9'
      : p.species === 'Porpoise'
        ? 'C42 -16 47 -3 43 4Q41 8 37 9'
        : p.species === 'Whale'
          ? 'C52 -18 52 -14 52 1Q52 11 37 12'
          : 'C39 -16 52 -7 50 1Q49 6 37 12'
  const outline = new Path2D(
    'M-50 ' +
      (bend - 2) +
      'C-31 ' +
      (bend - 1) +
      ' -20 -21 13 -20Q20 -20 28 -18' +
      nose +
      'C15 32 -7 16 -23 9Q-39 ' +
      (bend + 1) +
      ' -50 ' +
      (bend + 2) +
      'Z'
  )
  c.fillStyle = body
  c.fill(outline)
  c.save()
  c.clip(outline)
  fill(c, belly, patches[p.pattern])
  fill(c, belly, 'M-25 11C-10 10 4 15 17 6C23 2 24 -3 37 -2Q46 -2 55 2L51 20Q27 29 4 23Z')
  if (p.tier === 'Legendary') fill(c, accent, patches[p.pattern])
  if (blink || (p.eyes === 'Sleepy' && portrait !== 'awake')) {
    c.strokeStyle = body
    c.lineWidth = 1.4
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(31, 3)
    c.quadraticCurveTo(33, 6, 35, 3)
    c.stroke()
  } else {
    ellipse(c, body, 33, 3.4, p.eyes === 'Wink' ? 1.7 : 2.15, p.eyes === 'Cool' ? 1.4 : 2.15)
    if (p.eyes === 'Bright') ellipse(c, belly, 33.6, 2.7, 0.58)
  }
  if (portrait === 'yawn') ellipse(c, body, 39, 7, 2, 3)
  c.restore()
  c.save()
  c.translate(7, 8)
  c.rotate(0.16 * cos(beat - 0.45))
  fill(c, body, 'M-7 -4C-10 4 -13 10 -20 15Q-22 17 -17 17Q0 17 5 -1Z')
  fill(c, accent, 'M-20 15Q-13 14 -7 11Q-12 17 -18 17Q-22 17 -20 15')
  c.restore()
  ornament(c, p, accent, t)
  c.restore()
}
