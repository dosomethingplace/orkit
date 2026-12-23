// Draw the water behind Tide: node scripts/render-tide.cjs [folder]
// Writes a still picture and a looping video for Deep and Salt, in about half a minute, once all four
// pass the checks. Without a folder they replace the ones in the repository, and a record of them goes
// to tests/fixtures/tide-water.json. Needs ffmpeg. `npm run check` never runs this.
//
// The colors come from the themes, so change those first. Everything about the drawing is in paint().
const { execFileSync, spawn } = require('node:child_process')
const { createHash } = require('node:crypto')
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { basename, join } = require('node:path')
const { chromium } = require('playwright')

const root = join(__dirname, '..')
const folder = process.argv[2] ?? join(root, 'plugins/tide/images')
// The water moves less than a pixel in a tenth of a second, so more frames or pixels only cost power.
const video = { width: 1440, height: 900, fps: 10 }
const seconds = 60
const still = { width: 1920, height: 1200, at: 21 }

// `share` of one color over another, both from the theme.
const blend = (top, share, under) => {
  const [a, b] = [top, under].map((hex) => hex.match(/[0-9a-f]{2}/gi).map((byte) => parseInt(byte, 16)))
  return '#' + a.map((value, i) => Math.round(value * share + b[i] * (1 - share)).toString(16).padStart(2, '0')).join('')
}
// The colors of the theme that the water is made of.
function inks(mode) {
  const { tokens } = JSON.parse(readFileSync(join(root, 'plugins/tide/themes', mode + '.json')))
  return Object.fromEntries(['--background', '--sidebar', '--border', '--tab-active'].map((name) => [name, tokens[name]]))
}
// Terminal text lies on this at a Background opacity near 0. The checks at the end hold every color
// to 4.5:1, so Deep cannot get much lighter and Salt cannot get much darker.
function colors(mode) {
  const { '--background': page, '--sidebar': water, '--border': line, '--tab-active': here } = inks(mode)
  return mode === 'dark'
    ? { sky: water, moon: here, light: here,
        waves: [0.28, 0.42, 0.28, 0.12].map((share) => blend(line, share, water)).concat([0.15, 0.45].map((share) => blend(page, share, water))) }
    : { sky: page, moon: blend(here, 0.85, page), light: blend(here, 0.15, page),
        waves: [0, 0.11, 0.21, 0.3, 0.38, 0.46].map((share) => blend(line, share, water)) }
}

// Runs in the browser. Everything repeats after a whole number of turns in `seconds`.
function paint(c, color, time, seconds) {
  const { sin, cos, abs, PI } = Math
  const [W, H] = [1920, 1200]
  const turn = (2 * PI * time) / seconds
  const horizon = 0.69
  // Resting on the water, low enough to stay in view when the terminal fills only the lower half of
  // the window, and with enough sea below it when the terminal fills all of it.
  const moon = { x: W * 0.55, y: H * 0.65, r: 86 }
  // Six waves, far to near: height on the picture, swell, length, and how much of the tide it carries.
  const waves = [
    [horizon, 2, 560, 0],
    [0.724, 4, 680, 0.2],
    [0.77, 8, 830, 0.45],
    [0.829, 12, 980, 0.7],
    [0.897, 16, 1130, 0.9],
    [0.962, 17, 1280, 1]
  ]
  const tide = -21 * sin(turn)

  const fill = (ink, alpha = 1) => {
    c.globalAlpha = alpha
    c.fillStyle = ink
    c.fill()
    c.globalAlpha = 1
  }
  // A sliver of light on the water, pointed at both ends.
  const sliver = (line, x, half, thick, alpha) => {
    const n = 24
    c.beginPath()
    for (let i = 0; i <= 2 * n; i++) {
      const k = i <= n ? i : 2 * n - i
      const at = x - half + (2 * half * k) / n
      c.lineTo(at, line(at) + (i <= n ? -0.5 : 0.5) * thick * sin((PI * k) / n) ** 1.3)
    }
    c.closePath()
    fill(color.light, alpha)
  }
  // Light comes and goes over 12 to 20 seconds, never faster.
  const breath = (id) => 0.22 + 0.78 * (0.5 - 0.5 * cos(turn * (3 + (abs(id) % 3)) + 2 * PI * id * 0.381)) ** 1.4

  c.fillStyle = color.sky
  c.fillRect(0, 0, W, H)
  c.beginPath()
  c.arc(moon.x, moon.y, moon.r, 0, 2 * PI)
  fill(color.moon)

  waves.forEach(([y, swell, length, share], i) => {
    // Each wave rolls one length in a loop. A smaller one runs against it, so crests rise and sink.
    const line = (x) =>
      H * y + tide * share + swell * sin((2 * PI * x) / length - turn + i * 2.1) +
      swell * 0.38 * sin((2 * PI * x) / (length * 0.61) + turn + i * 1.3)
    c.beginPath()
    c.moveTo(0, H)
    for (let x = 0; x <= W; x += 12) c.lineTo(x, line(x))
    c.lineTo(W, H)
    c.closePath()
    fill(color.waves[i])

    // The light of the moon or the sun: short slivers close together far away, long ones near by.
    const next = waves[i + 1]?.[0] ?? 1.03
    const rows = 3
    for (let row = 0; row < rows; row++) {
      const depth = y + ((next - y) * (row + 0.35)) / rows
      const near = (depth - horizon) / (1 - horizon)
      const id = i * 7 + row * 3
      const middle = moon.x + 60 * near * sin(id * 1.7) + 20 * near * sin(turn + id)
      const long = (66 + 116 * near) * (0.8 + 0.2 * sin(id * 3.1)) * (1 + 0.12 * sin(turn * 2 + id))
      // Reflections lie flatter than the wave that carries them.
      const flat = (x) => line(middle) + 0.35 * (line(x) - line(middle)) + H * (depth - y)
      sliver(flat, middle, long, 4 + 9 * near, breath(id))
      for (const side of [-1, 1]) {
        const half = (18 + 56 * near) * (0.75 + 0.25 * sin(id * 2.3 + side))
        sliver(flat, middle + side * (long + half + 10 + 30 * near), half, 3 + 7 * near, 0.7 * breath(id + (side < 0 ? 1 : 2)))
      }
    }
  })
}

const ffmpeg = (args, stdin = 'ignore') => spawn('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: [stdin, 'pipe', 'inherit'] })
const finish = (child) => new Promise((done, fail) => child.on('error', fail).on('close', (code) => (code ? fail(Error('ffmpeg failed')) : done())))

async function draw(browser, mode, name) {
  const pages = await Promise.all([0, 1, 2].map(() => browser.newPage()))
  for (const page of pages) await page.addScriptTag({ content: paint.toString() })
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
  writeFileSync(name + '.png', await frame(pages[0], still.at, still.width, still.height))

  const encoder = ffmpeg(['-f', 'image2pipe', '-framerate', String(video.fps), '-c:v', 'png', '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '14', '-threads', '3',
    // One key frame. A second one would show as a faint pulse in still water.
    '-g', '9999', '-sc_threshold', '0',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-an', '-movflags', '+faststart', name + '.mp4'], 'pipe')
  const ended = finish(encoder)
  for (let i = 0; i < seconds * video.fps; i += pages.length) {
    const next = pages.map((page, j) => frame(page, (i + j) / video.fps, video.width, video.height))
    for (const data of await Promise.all(next)) if (!encoder.stdin.write(data)) await new Promise((done) => encoder.stdin.once('drain', done))
  }
  encoder.stdin.end()
  await ended
}

// Read the finished video back, and stop when a color is hard to read on it or the loop shows.
async function check(mode, name) {
  const { colorsIn, hardest } = await import('../tests/water.mjs')
  const { terminal } = JSON.parse(readFileSync(join(root, 'plugins/tide/terminal', mode + '.json')))
  const decode = async (filter, size, look) => {
    const child = ffmpeg(['-i', name + '.mp4', '-vf', filter + ',format=rgb24', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'])
    const ended = finish(child)
    let rest = Buffer.alloc(0)
    for await (const chunk of child.stdout) {
      rest = Buffer.concat([rest, chunk])
      for (; rest.length >= size; rest = rest.subarray(size)) look(rest.subarray(0, size))
    }
    await ended
  }
  const scale = 'scale=in_color_matrix=bt709:in_range=tv:out_range=pc'
  const seen = new Set()
  const small = []
  await Promise.all([
    // Every frame in full for its colors, and small for its movement.
    decode(scale, video.width * video.height * 3, (frame) => colorsIn(frame, seen)),
    decode(scale + ':w=240:h=150:flags=area', 240 * 150 * 3, (frame) => small.push(Buffer.from(frame)))
  ])
  const jump = (a, b) => a.reduce((most, value, i) => Math.max(most, Math.abs(value - b[i])), 0)
  const usual = Math.max(...small.slice(1).map((frame, i) => jump(small[i], frame)))
  const loop = jump(small.at(-1), small[0])
  const { ratio, ink, on } = hardest(seen, terminal)
  console.log(basename(name) + '.mp4', (statSync(name + '.mp4').size / 1e6).toFixed(2) + ' MB,', 'hardest to read:', ink, 'on', on, ratio.toFixed(2) + ':1,',
    'largest change of a spot between frames:', usual + ', at the loop:', loop, 'of 255')
  if (ratio < 4.5) throw Error(ink + ' is hard to read on the ' + mode + ' water')
  if (small.length !== seconds * video.fps) throw Error('Expected ' + seconds * video.fps + ' frames, found ' + small.length)
  if (loop > usual) throw Error('The loop of the ' + mode + ' water shows')
}

async function run() {
  execFileSync('ffmpeg', ['-version'])
  const temp = mkdtempSync(join(tmpdir(), 'orkit-water-'))
  const waters = [['dark', 'deep-water'], ['light', 'salt-water']]
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
  try {
    await Promise.all(waters.map(async ([mode, name]) => {
      await draw(browser, mode, join(temp, name))
      await check(mode, join(temp, name))
    }))
    // All four are good, so they may replace the old ones.
    mkdirSync(folder, { recursive: true })
    const record = {}
    for (const [mode, name] of waters) {
      const hash = (kind) => createHash('sha256').update(readFileSync(join(temp, name + kind))).digest('hex')
      for (const kind of ['.png', '.mp4']) copyFileSync(join(temp, name + kind), join(folder, name + kind))
      record[mode] = { colors: inks(mode), picture: hash('.png'), video: hash('.mp4') }
    }
    // Lets the tests notice a palette that changed without its water, and files that changed places.
    if (!process.argv[2]) writeFileSync(join(root, 'tests/fixtures/tide-water.json'), JSON.stringify(record, null, 2) + '\n')
  } finally {
    await browser.close()
    rmSync(temp, { recursive: true, force: true })
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
