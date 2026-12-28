// Draw the night behind Tide: node scripts/render-tide.cjs [folder]
// Writes a still picture and a looping video for Deep and Salt, in about a minute, once all four
// pass the checks. Without a folder they replace the ones in the repository, and a record of them goes
// to tests/fixtures/tide-water.json. Needs ffmpeg. `npm run check` never runs this.
//
// The colors come from the themes, so change those first. The drawing is in night() and paint().
const { execFileSync, spawn } = require('node:child_process')
const { createHash } = require('node:crypto')
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { basename, join } = require('node:path')
const { chromium } = require('playwright')

const root = join(__dirname, '..')
const folder = process.argv[2] ?? join(root, 'plugins/tide/images')
// Every frame repaints the window, so more of them only cost power. The moon needs more than still water does.
const video = { width: 1440, height: 900, fps: 15 }
const seconds = 60
// The still picture is this moment of the night, and the video starts with it, so nothing jumps when
// the video takes over. The moon has just risen, low enough to show above its light in a terminal that
// fills only the lower half of the window.
const start = 11
const still = { width: 1920, height: 1200 }

// `share` of one color over another, both from the theme.
const blend = (top, share, under) => {
  const [a, b] = [top, under].map((hex) => hex.match(/[0-9a-f]{2}/gi).map((byte) => parseInt(byte, 16)))
  return '#' + a.map((value, i) => Math.round(value * share + b[i] * (1 - share)).toString(16).padStart(2, '0')).join('')
}
// The colors of the theme that the night is made of.
function inks(mode) {
  const { tokens } = JSON.parse(readFileSync(join(root, 'plugins/tide/themes', mode + '.json')))
  return Object.fromEntries(['--background', '--sidebar', '--border', '--tab-active', '--muted-foreground', '--chart-3'].map((name) => [name, tokens[name]]))
}
// Terminal text lies on this at a Background opacity near 0. The checks at the end hold every color
// to 4.5:1, so Deep cannot get much lighter and Salt cannot get much darker.
function colors(mode) {
  const { '--background': page, '--sidebar': water, '--border': line, '--tab-active': here, '--muted-foreground': quiet, '--chart-3': gold } = inks(mode)
  return mode === 'dark'
    ? { sky: water, moon: here, high: blend(gold, 0.1, blend(here, 0.48, water)), light: here, star: blend(quiet, 0.2, water),
        waves: [0.28, 0.42, 0.28, 0.12].map((share) => blend(line, share, water)).concat([0.15, 0.45].map((share) => blend(page, share, water))) }
    : { sky: page, moon: blend(here, 0.72, page), high: blend(gold, 0.03, blend(here, 0.4, page)), light: blend(here, 0.08, page),
        waves: [0, 0.11, 0.21, 0.3, 0.38, 0.46].map((share) => blend(line, share, water)) }
}

// Where everything is at a second of the night, on a picture of 1920 by 1200. The night repeats after
// `seconds`. The window shows the bottom of the picture and cuts off the rest, so the moon keeps to the
// middle, between the sidebars, and does not climb far above a terminal in the lower half.
function night(time, seconds) {
  const { sin, cos, min, max, PI } = Math
  const part = (value) => min(1, max(0, value))
  const u = (((time / seconds) % 1) + 1) % 1
  // From below the sea to below the sea. In between, only the stars are out.
  const way = part((u - 0.05) / 0.9)
  const arc = sin(PI * way) ** 1.1
  const sea = 888 - 21 * (1 - cos(2 * PI * (u - 0.07)))
  const moon = { x: 576 + 690 * way, y: 1008 - 530 * arc, r: 86 * (1.12 - 0.12 * arc) }
  return {
    moon,
    sea,
    // How much of the moon is above the sea, and how far it has climbed.
    out: part((sea + moon.r - moon.y) / (2 * moon.r)),
    high: part((sea - moon.y) / 370)
  }
}

// Runs in the browser, together with night(). Everything repeats after a whole number of turns in `seconds`.
function paint(c, color, time, seconds) {
  const { sin, cos, exp, abs, max, PI } = Math
  const [W, H] = [1920, 1200]
  const turn = (2 * PI * time) / seconds
  const { moon, sea, out, high } = night(time, seconds)
  const depth = H - sea
  const between = (a, b, share) => a + (b - a) * share
  // Always the same number between 0 and 1 for the same two.
  const pick = (i, k) => (((sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1
  const wave = (turns, phase) => sin(turn * turns + phase)

  const fill = (ink, alpha = 1) => {
    c.globalAlpha = alpha
    c.fillStyle = ink
    c.fill()
    c.globalAlpha = 1
  }

  c.fillStyle = color.sky
  c.fillRect(0, 0, W, H)
  // Stars, only in Deep. They fade while the moon is up.
  for (let i = 0; color.star && i < 44; i++) {
    c.beginPath()
    c.arc(pick(i, 7) * W, 40 + pick(i, 8) * 700, 1.4 + pick(i, 6) * 1.5, 0, 2 * PI)
    fill(color.star, (1 - 0.6 * out) * (0.75 + 0.25 * wave(2 + (i % 4), i)) * (0.5 + 0.5 * pick(i, 9)))
  }

  // A flat glow on the horizon as the moon rises and as it sets. It is gone when the moon is deepest,
  // because there the moon goes back from the right to the left.
  const glow = max(0, 1 - abs(moon.y - sea) / (moon.y > sea ? 110 : moon.r * 2.6))
  for (const [size, alpha] of [[4.4, 0.16], [2.7, 0.22]]) {
    c.beginPath()
    c.ellipse(moon.x, sea + 8, moon.r * size, moon.r * size * 0.36, 0, 0, 2 * PI)
    fill(color.moon, alpha * glow)
  }
  c.beginPath()
  c.arc(moon.x, moon.y, moon.r, 0, 2 * PI)
  fill(color.moon)
  // Paler the higher it stands.
  fill(color.high, high)

  // Six waves, far to near. A smaller one runs against each, so crests rise and sink.
  color.waves.forEach((ink, i) => {
    const top = sea + depth * [0, 0.09, 0.22, 0.38, 0.59, 0.8][i]
    const swell = 3 + 3.6 * i
    const length = 900 + 650 * pick(i, 3)
    const way = i % 2 ? 1 : -1
    c.beginPath()
    c.moveTo(0, H)
    for (let x = 0; x <= W; x += 12) {
      const at = (2 * PI * x) / length + i * 1.7
      c.lineTo(x, top + swell * sin(at + way * turn * (1 + (i >> 1))) + 0.35 * swell * sin(at * 1.9 + 1 - way * turn * 2))
    }
    c.lineTo(W, H)
    c.closePath()
    fill(ink)
  })

  // The road of light. Its far end follows the moon and its near end hardly moves, so it leans one way
  // and then the other. Under a low moon it is narrow and starts at the horizon, under a high one it is
  // wide and close to the viewer.
  const rows = 17
  const wide = between(0.42, 1.3, high)
  for (let i = 0; i < rows; i++) {
    const near = (i + 0.6) / rows
    const down = near ** 1.25
    const y = sea + 9 + (depth - 22) * down
    const middle = between(moon.x, W * 0.48, down / 1.22)
    const lit = exp(-(((near - between(0.12, 0.66, high)) / between(0.62, 0.42, high)) ** 2))
    for (const side of [-1, 0, 1]) {
      const id = i * 3 + side
      const x = middle + side * (42 + 140 * near) * wide * (0.95 + 0.5 * pick(id, 2)) + wave(3 + (i % 3), id) * (4 + 11 * near)
      const half = (side ? 17 + 32 * near : 47 + 80 * near) * (0.75 + 0.5 * pick(id, 4)) * between(1, wide, 0.7)
      const thick = 2.5 + 5 * near
      const tilt = 2.2 * wave(3, id)
      // A sliver, pointed at both ends.
      c.beginPath()
      c.moveTo(x - half, y - tilt)
      c.quadraticCurveTo(x, y - 2 * thick, x + half, y + tilt)
      c.quadraticCurveTo(x, y + 1.2 * thick, x - half, y - tilt)
      // Each one comes and goes over 12 to 20 seconds, never faster.
      fill(color.light, out * lit * (0.625 + 0.375 * wave(3 + Math.floor(3 * pick(id, 5)), id * 2.4)))
    }
  }
}

const ffmpeg = (args, stdin = 'ignore') => spawn('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: [stdin, 'pipe', 'inherit'] })
const finish = (child) => new Promise((done, fail) => child.on('error', fail).on('close', (code) => (code ? fail(Error('ffmpeg failed')) : done())))

async function draw(browser, mode, name) {
  const pages = await Promise.all([0, 1, 2].map(() => browser.newPage()))
  for (const page of pages) await page.addScriptTag({ content: night.toString() + paint.toString() })
  const frame = async (page, time, width, height) => {
    const url = await page.evaluate(([color, time, seconds, width, height]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height })
      const c = canvas.getContext('2d', { alpha: false })
      c.scale(width / 1920, height / 1200)
      paint(c, color, time, seconds)
      return canvas.toDataURL('image/png')
    }, [colors(mode), time, seconds, width, height])
    return Buffer.from(url.split(',')[1], 'base64')
  }
  writeFileSync(name + '.png', await frame(pages[0], start, still.width, still.height))

  const encoder = ffmpeg(['-f', 'image2pipe', '-framerate', String(video.fps), '-c:v', 'png', '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '14', '-threads', '3',
    // One key frame. A second one would show as a faint pulse in still water.
    '-g', '9999', '-sc_threshold', '0',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-an', '-movflags', '+faststart', name + '.mp4'], 'pipe')
  const ended = finish(encoder)
  for (let i = 0; i < seconds * video.fps; i += pages.length) {
    const next = pages.map((page, j) => frame(page, start + (i + j) / video.fps, video.width, video.height))
    for (const data of await Promise.all(next)) if (!encoder.stdin.write(data)) await new Promise((done) => encoder.stdin.once('drain', done))
  }
  encoder.stdin.end()
  await ended
}

// Read the finished video back, and stop when a color is hard to read on it or the loop shows.
async function check(mode, name) {
  const { behind, colorsIn, hardest } = await import('../tests/water.mjs')
  const { terminal } = JSON.parse(readFileSync(join(root, 'plugins/tide/terminal', mode + '.json')))
  const decode = async (kind, filter, size, look) => {
    const child = ffmpeg(['-i', name + kind, '-vf', filter + ',format=rgb24', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'])
    const ended = finish(child)
    const frame = Buffer.alloc(size)
    let filled = 0
    for await (const chunk of child.stdout) {
      for (let at = 0; at < chunk.length;) {
        const copied = chunk.copy(frame, filled, at)
        at += copied
        filled += copied
        if (filled === size) {
          look(frame)
          filled = 0
        }
      }
    }
    await ended
  }
  const scale = 'scale=in_color_matrix=bt709:in_range=tv:out_range=pc'
  // In a step of its own, because ffmpeg darkens a video that it converts and shrinks at once.
  const less = 'scale=w=240:h=150:flags=area'
  const seen = new Set()
  const small = []
  const first = []
  await Promise.all([
    // Every frame in full for its colors, and small for its movement.
    decode('.mp4', scale, video.width * video.height * 3, (frame) => colorsIn(frame, seen)),
    decode('.mp4', scale + ',format=rgb24,' + less, 240 * 150 * 3, (frame) => small.push(Buffer.from(frame))),
    decode('.png', less, 240 * 150 * 3, (frame) => first.push(Buffer.from(frame)))
  ])
  // How far two frames are apart: the spot that changes most, and all of them on average.
  const apart = (a, b) => {
    let most = 0, sum = 0
    for (let i = 0; i < a.length; i++) {
      const change = Math.abs(a[i] - b[i])
      if (change > most) most = change
      sum += change
    }
    return { most, average: Number((sum / a.length).toFixed(4)) }
  }
  const steps = small.slice(1).map((frame, i) => apart(small[i], frame))
  const largest = (kind) => Math.max(...steps.map((step) => step[kind]))
  const measured = {
    frames: small.length,
    // The terminal color that is hardest to read on any color of any frame, on the bare water and
    // through a terminal at the Background opacity that Tide recommends.
    hardest: hardest(seen, terminal),
    hardestInTerminal: hardest(behind(seen, terminal.background, 0.3), terminal),
    // Of 255. The step from the last frame to the first has to be like any other.
    usualStep: { most: largest('most'), average: largest('average') },
    middleStep: steps.map((step) => step.average).sort((a, b) => a - b)[steps.length >> 1],
    besideLoop: Math.max(...steps.slice(0, 5).concat(steps.slice(-5)).map((step) => step.average)),
    loopStep: apart(small.at(-1), small[0]),
    pictureToVideo: apart(first[0], small[0])
  }
  console.log(basename(name) + '.mp4', (statSync(name + '.mp4').size / 1e6).toFixed(2) + ' MB', JSON.stringify(measured, null, 1))
  for (const { ratio, ink, on } of [measured.hardest, measured.hardestInTerminal]) {
    if (ratio < 4.5) throw Error(ink + ' is hard to read on ' + on + ' in the ' + mode + ' night')
  }
  if (small.length !== seconds * video.fps) throw Error('Expected ' + seconds * video.fps + ' frames, found ' + small.length)
  for (const kind of ['most', 'average']) {
    if (measured.loopStep[kind] > measured.usualStep[kind]) throw Error('The loop of the ' + mode + ' night shows')
  }
  // The video rounds every color, by less than one step of 255.
  if (measured.pictureToVideo.most > measured.usualStep.most || measured.pictureToVideo.average >= 1) {
    throw Error('The ' + mode + ' night jumps when the video covers the picture')
  }
  return measured
}

async function run() {
  execFileSync('ffmpeg', ['-version'])
  const temp = mkdtempSync(join(tmpdir(), 'orkit-water-'))
  const waters = [['dark', 'deep-water'], ['light', 'salt-water']]
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  const measured = {}
  try {
    await Promise.all(waters.map(async ([mode, name]) => {
      await draw(browser, mode, join(temp, name))
      measured[mode] = await check(mode, join(temp, name))
    }))
    // All four are good, so they may replace the old ones.
    mkdirSync(folder, { recursive: true })
    const record = {}
    for (const [mode, name] of waters) {
      const hash = (kind) => createHash('sha256').update(readFileSync(join(temp, name + kind))).digest('hex')
      for (const kind of ['.png', '.mp4']) copyFileSync(join(temp, name + kind), join(folder, name + kind))
      record[mode] = { colors: inks(mode), picture: hash('.png'), video: hash('.mp4'), measured: measured[mode] }
    }
    // Lets the tests notice a palette that changed without its water, files that changed places, and
    // a video that nobody measured.
    if (!process.argv[2]) writeFileSync(join(root, 'tests/fixtures/tide-water.json'), JSON.stringify(record, null, 2) + '\n')
  } finally {
    await browser.close()
    rmSync(temp, { recursive: true, force: true })
  }
}
// The tests look at the drawing without making the videos.
module.exports = { colors, night, paint, seconds, start, video }
if (require.main === module) {
  run().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
