import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// Decode an 8-bit RGB or RGBA PNG, such as a Chrome screenshot.
export function decodePng(bytes) {
  let pos = 8, width = 0, height = 0, depth = 0, type = 0, interlace = 0
  const chunks = []
  while (pos < bytes.length) {
    const length = bytes.readUInt32BE(pos), name = bytes.toString('latin1', pos + 4, pos + 8)
    const data = bytes.subarray(pos + 8, pos + 8 + length)
    if (name === 'IHDR') [width, height, depth, type, interlace] = [data.readUInt32BE(0), data.readUInt32BE(4), data[8], data[9], data[12]]
    if (name === 'IDAT') chunks.push(data)
    pos += 12 + length
  }
  const channels = { 2: 3, 6: 4 }[type]
  if (depth !== 8 || !channels || interlace) throw Error('Unsupported PNG')
  const raw = inflateSync(Buffer.concat(chunks)), stride = width * channels
  const data = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], line = y * (stride + 1) + 1, row = y * stride
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? data[row + x - channels] : 0
      const b = y ? data[row - stride + x] : 0
      const c = y && x >= channels ? data[row - stride + x - channels] : 0
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
      const predictor = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter]
      data[row + x] = (raw[line + x] + predictor) & 255
    }
  }
  return { width, height, channels, data }
}

// Count differing pixels and RGB channel values. box is [x0, y0, x1, y1] inclusive.
export function compareImages(first, second) {
  const a = decodePng(first), b = decodePng(second)
  if (a.width !== b.width || a.height !== b.height) return { size: [[a.width, a.height], [b.width, b.height]] }
  let pixels = 0, channels = 0, max = 0, x0 = a.width, y0 = a.height, x1 = -1, y1 = -1
  for (let i = 0; i < a.width * a.height; i++) {
    let changed = 0
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a.data[i * a.channels + c] - b.data[i * b.channels + c])
      if (d) { changed++; max = Math.max(max, d) }
    }
    if (!changed) continue
    pixels++; channels += changed
    const x = i % a.width, y = Math.floor(i / a.width)
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
  }
  return { pixels, channels, max, box: pixels ? [x0, y0, x1, y1] : null }
}

// Decide whether repeated stationary renders of one pose have settled. Two
// consecutive identical captures settle a pose. Once any capture has differed,
// three are required. Earlier differing hashes are reported as transients.
export function settle(hashes) {
  const last = hashes.at(-1)
  const need = hashes.some(hash => hash !== last) ? 3 : 2
  const done = hashes.length >= need && hashes.slice(-need).every(hash => hash === last)
  return { done, hash: done ? last : null, transients: [...new Set(hashes.filter(hash => hash !== last))] }
}

const directory = process.env.QA_DIR || 'qa-output'
const seed = 419
const epoch = Date.UTC(2026, 11, 14, 11, 0)
const presets = { desktop: [1280, 720], compact: [800, 450] }
const runs = Number(process.env.QA_RUNS ?? 2)
// QA_SAMPLES forces extra stationary renders per pose to measure transients.
const samples = Number(process.env.QA_SAMPLES ?? 0)
const maxRenders = Math.max(8, samples)
const inject = process.env.QA_INJECT
const only = process.env.QA_POSES?.split(',').map(pose => pose.trim()).filter(Boolean)
const lightingOnly = process.env.LIGHT_REVIEW
const moods = ['Amanecer', 'Tarde', 'Ocaso', 'Erupción']
if (lightingOnly !== 'before') moods.push('Noche')
const allRoutes = lightingOnly ? [
  ['', ['Misti']],
  ['lighting', moods.flatMap(mood => {
    const poses = ['Pileta', 'Catedral', 'Bóvedas', 'Nave', 'Torre', 'Pórtico']
    if (mood === 'Noche') poses.push('Torre y pileta')
    return poses.map(pose => mood + '-' + pose)
  })],
] : [
  ['', ['Apertura', 'Catedral', 'San Agustín', 'Flores', 'Municipalidad', 'Pileta', 'Galería', 'Esquina', 'Fachada', 'Campanario', 'Pórtico', 'Vista alta', 'Calle Flores', 'Galería municipal', 'Bandera', 'Bóvedas', 'Tuturutu', 'Trompeta', 'Cascadas', 'Jardines', 'Paseo', 'Alameda', 'Misti', 'Chachani', 'Pichu Pichu', 'Ingreso', 'Nave', 'Altar', 'Órgano', 'Arco oeste', 'Torre', 'Puerta oeste', 'Puerta este', 'Soportales', 'Torre y pileta']],
  ['lighting', ['Tarde', 'Ocaso', 'Erupción', 'Noche'].flatMap(mood => ['Apertura', 'Pórtico', 'Nave', 'Órgano', 'Pileta', 'Catedral', 'Torre y pileta', 'Bóvedas'].map(pose => mood + '-' + pose))],
  ['?sunrise', ['Portal', 'Piedra', 'Galería', 'Conjunto', 'Fachada']],
]
const routes = allRoutes.map(([query, poses]) => [query, only ? poses.filter(pose => only.includes(pose)) : poses])
  .filter(([query, poses]) => !query || poses.length)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

// Runs in the page before the app. Freezes scene time and counts presentations.
function freeze(value) {
  Math.random = () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296)
  const raf = window.requestAnimationFrame.bind(window)
  const qa = window.qa = { sceneCallbacks: 0, presents: 0 }
  window.nextPaint = () => new Promise(resolve => raf(resolve))
  // Freeze scene time while retaining the native presentation clock for sampling.
  window.requestAnimationFrame = fn => raf(() => {
    qa.sceneCallbacks++
    fn(1000)
  })
  performance.now = () => 1000
  if (window.GPUCanvasContext) {
    const current = GPUCanvasContext.prototype.getCurrentTexture
    GPUCanvasContext.prototype.getCurrentTexture = function () { qa.presents++; return current.call(this) }
  }
}

// Select a pose and draw it twice so postprocessing settles with time frozen.
async function showPose({ pose, query }) {
  await document.fonts.ready
  const presents = window.qa.presents
  const t0 = await window.nextPaint()
  if (query === 'lighting') {
    const [mood, view] = pose.split('-')
    const b = [...document.querySelectorAll('.lighting button')].find(el => el.textContent === mood)
    if (b.getAttribute('aria-pressed') !== 'true') {
      b.click()
      await window.nextPaint()
      await window.nextPaint()
    }
    if (b.getAttribute('aria-pressed') !== 'true') throw Error(mood)
    pose = view
  }
  if (query === '?sunrise') {
    const button = [...document.querySelectorAll('nav button')].find(b => b.textContent === pose)
    button.click()
    if (button.getAttribute('aria-pressed') !== 'true') throw Error(pose)
  } else {
    const s = document.querySelector('select')
    s.selectedIndex = [...s.options].findIndex(o => o.text === pose)
    if (s.selectedIndex < 0) throw Error(pose)
    s.dispatchEvent(new Event('change'))
    // The frozen animation loop only draws once. Present a second
    // stationary frame after postprocessing has settled.
    await window.nextPaint()
    await window.nextPaint()
    s.dispatchEvent(new Event('change'))
  }
  const t1 = await window.nextPaint()
  const t2 = await window.nextPaint()
  await window.nextPaint()
  await window.nextPaint()
  return {
    backend: document.querySelector('canvas').dataset.backend, renderIntervalMs: t1 - t0, settleMs: t2 - t1,
    presents: window.GPUCanvasContext ? window.qa.presents - presents : null,
  }
}

// Draw the selected pose again without moving the camera or advancing time.
async function redraw(query) {
  if (query === '?sunrise') document.querySelector('nav button[aria-pressed="true"]').click()
  else document.querySelector('select').dispatchEvent(new Event('change'))
  for (let i = 0; i < 4; i++) await window.nextPaint()
}

async function main() {
  // Reject invalid replays before launching Chrome. An empty matrix must never pass.
  assert.ok(Number.isSafeInteger(runs) && runs >= 2, 'QA_RUNS must be an integer of at least 2')
  assert.ok(Number.isSafeInteger(samples) && samples >= 0, 'QA_SAMPLES must be a nonnegative integer')
  if (only) {
    const known = new Set(allRoutes.flatMap(([, poses]) => poses))
    assert.ok(only.length, 'QA_POSES must include a pose')
    for (const pose of only) assert.ok(known.has(pose), 'Unknown QA_POSES entry: ' + pose)
  }
  if (inject) assert.ok(['1', 'drift', 'flicker'].includes(inject), 'Unknown QA_INJECT setting')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  let browser
  const hashes = new Map()
  const failures = []
  const summary = {}
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
    for (const [preset, [width, height]] of Object.entries(presets)) {
      const folder = directory + '/' + preset
      await mkdir(folder, { recursive: true })
      for (let run = 1; run <= runs; run++) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, timezoneId: 'America/Lima', reducedMotion: 'reduce' })
        if (lightingOnly && preset === 'compact') await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
        const log = [], frames = [], mismatches = []
        let adapter = null, userAgent = '', previous = null
        page.on('console', msg => {
          log.push([msg.type(), msg.text()])
          if (msg.type() === 'error' || /Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer/.test(msg.text())) failures.push(msg.text())
        })
        page.on('pageerror', e => failures.push(e.message))
        page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
        await page.clock.setFixedTime(new Date(epoch))
        await page.addInitScript(freeze, seed)
        for (const [query, poses] of routes) {
          if (query !== 'lighting') await page.goto(url + query)
          await page.waitForSelector('canvas[data-backend]')
          // The first playable frame can precede the streamed crowd. Keep
          // the scene clock frozen until all resident meshes and atlases exist.
          if(!query){
            await page.waitForSelector('canvas[data-residents="ready"],canvas[data-residents="failed"]')
            assert.equal(await page.locator('canvas').getAttribute('data-residents'),'ready','Resident stream failed')
          }
          // Let the first water update and resize observer finish before the tour.
          await page.evaluate(async () => { await window.nextPaint(); await window.nextPaint() })
          await page.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
          if (!adapter) [adapter, userAgent] = await page.evaluate(async () => {
            const info = (await navigator.gpu?.requestAdapter())?.info
            return [info ? { vendor: info.vendor, architecture: info.architecture, device: info.device, description: info.description } : null, navigator.userAgent]
          })
          if (inject === '1' && !query) {
            await page.evaluate(() => console.error('QA sentinel'))
            break
          }
          for (const pose of poses) {
            const key = (query === 'lighting' ? 'light' : query ? 'study' : 'plaza') + '-' + pose
            // Test-only perturbations of the captured canvas: a single transient
            // frame in run 1, or a persistent drift in the last run.
            const flicker = inject === 'flicker' && run === 1 && !frames.length
            const drift = inject === 'drift' && run === runs && !frames.length
            const timing = await page.evaluate(showPose, { pose, query })
            const shots = []
            let verdict
            for (let i = 0; i < maxRenders; i++) {
              if (i) await page.evaluate(redraw, query)
              if ((flicker && !i) || drift) await page.evaluate(() => { document.querySelector('canvas').style.filter = 'brightness(1.04)' })
              const bytes = await page.screenshot()
              if (flicker || drift) await page.evaluate(() => { document.querySelector('canvas').style.filter = '' })
              shots.push({ hash: sha(bytes), bytes })
              verdict = settle(shots.map(s => s.hash))
              if (verdict.done && shots.length >= samples) break
            }
            if (!verdict.done) {
              failures.push('Unstable ' + preset + ' ' + key)
              verdict = { hash: shots.at(-1).hash, transients: verdict.transients }
            }
            const final = shots.find(s => s.hash === verdict.hash).bytes
            const transients = []
            for (const hash of verdict.transients) {
              const index = shots.findIndex(s => s.hash === hash)
              transients.push({ hash, index, count: shots.filter(s => s.hash === hash).length, ...compareImages(final, shots[index].bytes) })
              await writeFile(folder + '/' + key + '-run' + run + '-transient-' + hash.slice(0, 12) + '.png', shots[index].bytes)
            }
            frames.push({ key, previous, hash: verdict.hash, ...timing, renders: shots.length, sequence: shots.map(s => s.hash.slice(0, 12)), transients })
            previous = key
            const tally = (summary[preset + ' ' + key] ??= { captures: 0, hashes: {} })
            for (const { hash } of shots) {
              tally.captures++
              tally.hashes[hash.slice(0, 12)] = (tally.hashes[hash.slice(0, 12)] || 0) + 1
            }
            if (run === 1) {
              hashes.set(key, verdict.hash)
              await writeFile(folder + '/' + key + '.png', final)
            } else if (verdict.hash !== hashes.get(key)) {
              failures.push('Mismatch ' + preset + ' ' + key)
              const name = folder + '/' + key + '-mismatch' + (runs > 2 ? '-run' + run : '') + '.png'
              await writeFile(name, final)
              mismatches.push({ key, expected: hashes.get(key), actual: verdict.hash, ...compareImages(await readFile(folder + '/' + key + '.png'), final) })
            }
          }
        }
        const clock = await page.evaluate(() => ({ now: performance.now(), date: Date.now(), sceneCallbacks: window.qa.sceneCallbacks }))
        await page.close()
        await writeFile(folder + '/run' + run + '.json', JSON.stringify({
          preset, width, height, seed, epoch, chrome: browser.version(), userAgent, adapter, clock, log, frames, mismatches, failures,
        }, null, 2))
        const transientCount = frames.reduce((sum, f) => sum + f.transients.length, 0)
        console.log(preset, run, frames.length, 'frames', frames.reduce((sum, f) => sum + f.renders, 0), 'renders', transientCount, 'transient')
        if (failures.some(f => !/^(Mismatch|Unstable) /.test(f))) assert.deepEqual(failures, [])
        assert.equal(clock.now, 1000, 'performance clock moved')
        assert.equal(clock.date, epoch, 'date moved')
        assert.equal(new Set(frames.map(f => f.hash)).size, routes.flatMap(([, poses]) => poses).length)
      }
    }
    await writeFile(directory + '/summary.json', JSON.stringify({ chrome: browser.version(), runs, samples, summary }, null, 2))
    assert.deepEqual(failures, [])
    console.log(hashes.size * Object.keys(presets).length * (runs - 1), 'matching frame pairs')
  } finally {
    await browser?.close()
    await server.close()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
