// WebGL 2 capture drift diagnostic (QA_12).
//
//   node tools/webgl-drift.mjs            replay poses in fresh browsers
//   node tools/webgl-drift.mjs archive    recheck the FX_05 archive
//
// The replay serves the production build with vite preview, launches
// DRIFT_LAUNCHES fresh Chrome processes and opens one fresh page per renderer
// in each. Every page replays the same poses under a frozen clock and a
// seeded Math.random, and captures each pose DRIFT_REPEATS times in place.
// Frames are compared exactly: a SHA-256 of the decoded RGBA pixels, never a
// tolerance. The run exits 1 when any pose yields more than one image for a
// renderer, or when a page reports an error.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { decodePng } from './capture.mjs'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

// Hash of the decoded pixels, so PNG encoder differences cannot hide or
// create a mismatch.
export function pixelHash(image) {
  return sha256(Buffer.concat([Buffer.from(`${image.width}x${image.height}x${image.channels}:`), image.data]))
}

// Exact difference between two decoded images. pixels and channels count
// RGB like tools/capture.mjs; maxByChannel also covers alpha. box is
// [x0, y0, x1, y1] inclusive. tiles counts changed pixels on a 160 x 90 grid
// (8 x 8 tiles at 1280 x 720) to locate the affected regions.
export function diffImages(a, b, tile = [160, 90]) {
  if (a.width !== b.width || a.height !== b.height) return { size: [[a.width, a.height], [b.width, b.height]] }
  let pixels = 0, channels = 0, max = 0, x0 = a.width, y0 = a.height, x1 = -1, y1 = -1
  const maxByChannel = [0, 0, 0, 0], tiles = new Map()
  for (let i = 0; i < a.width * a.height; i++) {
    let changed = 0
    for (let c = 0; c < 4; c++) {
      const va = c < a.channels ? a.data[i * a.channels + c] : 255
      const vb = c < b.channels ? b.data[i * b.channels + c] : 255
      const d = Math.abs(va - vb)
      if (!d) continue
      maxByChannel[c] = Math.max(maxByChannel[c], d)
      if (c < 3) { changed++; max = Math.max(max, d) }
    }
    if (!changed) continue
    pixels++; channels += changed
    const x = i % a.width, y = Math.floor(i / a.width)
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
    const key = Math.floor(x / tile[0]) + ',' + Math.floor(y / tile[1])
    tiles.set(key, (tiles.get(key) ?? 0) + 1)
  }
  return {
    pixels, channels, max, maxByChannel, box: pixels ? [x0, y0, x1, y1] : null,
    tiles: [...tiles].sort((p, q) => q[1] - p[1]).map(([k, n]) => { const [x, y] = k.split(',').map(Number); return { x: x * tile[0], y: y * tile[1], pixels: n } }),
  }
}

// Group frames by pixel hash. The reference is the first frame recorded.
// Every other image is compared with the reference pixel by pixel.
export function variants(frames) {
  const groups = new Map()
  for (const frame of frames) {
    if (!groups.has(frame.hash)) groups.set(frame.hash, { hash: frame.hash, count: 0, frames: [], image: frame.image })
    const group = groups.get(frame.hash)
    group.count++
    group.frames.push(frame.id)
  }
  const list = [...groups.values()]
  const reference = list[0]
  return list.map((group, i) => ({
    hash: group.hash, count: group.count, frames: group.frames,
    diff: i === 0 ? null : diffImages(reference.image, group.image),
  }))
}

// Summarise reproducibility at three levels: repeats within a page, pages
// within one launch, and launches.
export function reproducibility(frames) {
  const by = key => {
    const groups = new Map()
    for (const f of frames) {
      const k = key(f)
      if (!groups.has(k)) groups.set(k, new Set())
      groups.get(k).add(f.hash)
    }
    const sets = [...groups.values()]
    return { groups: sets.length, stable: sets.filter(s => s.size === 1).length }
  }
  const pages = new Map()
  for (const f of frames) {
    const k = f.launch + '/' + f.page
    if (!pages.has(k)) pages.set(k, f.hash)
  }
  const settled = new Map()
  for (const f of frames) settled.set(f.launch + '/' + f.page, f.hash)
  return {
    frames: frames.length,
    distinct: new Set(frames.map(f => f.hash)).size,
    withinPage: by(f => f.launch + '/' + f.page),
    firstFrames: new Set(pages.values()).size,
    lastFrames: new Set(settled.values()).size,
  }
}

const poses = {
  'dry-Catedral': { view: 'Catedral', rain: false },
  'wet-Catedral': { view: 'Catedral', rain: true },
  'wet-Pileta': { view: 'Pileta', rain: true },
  'door-out': { view: 'Catedral', rain: true, cross: { name: 'Cathedral', offset: 0, distance: -3 } },
  'wet-Nave': { view: 'Nave', rain: true },
}
export const poseNames = Object.keys(poses)

// Runs before the app. Freezes scene time, performance.now and Math.random,
// and optionally removes WebGPU.
function freeze({ webgl, seed, clock, probe }) {
  if (webgl) Object.defineProperty(navigator, 'gpu', { value: undefined })
  if (seed !== null) {
    let s = seed
    Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  }
  const raf = requestAnimationFrame.bind(window)
  window.sim = 1000
  window.paint = () => new Promise(resolve => raf(resolve))
  window.requestAnimationFrame = fn => raf(() => fn(window.sim))
  if (clock === 'all' || clock === 'perf') performance.now = () => window.sim
  // Keep every 2D canvas the app draws so its pixels can be hashed later.
  const canvases = window.__canvases = []
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest)
    if (type === '2d' && context && !canvases.includes(this)) {
      canvases.push(this)
      // Probe: rasterize the recorded drawing as soon as the current script
      // finishes, by reading one pixel, before WebGL can copy the canvas.
      if (probe === 'flush') {
        const fill = context.fill
        let queued = false
        context.fill = function (...args) {
          if (!queued) { queued = true; queueMicrotask(() => context.getImageData(0, 0, 1, 1)) }
          return fill.apply(this, args)
        }
      }
    }
    return context
  }
}

// SHA-256 of each 2D canvas's pixels, read back with getImageData.
async function canvasHashes(tab) {
  return tab.evaluate(async () => Promise.all(window.__canvases.map(async c => {
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    const digest = await crypto.subtle.digest('SHA-256', data)
    return { width: c.width, height: c.height, sha256: [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join(''), png: c.toDataURL('image/png') }
  })))
}

async function capturePage(browser, url, options, launch, page, out, log) {
  const { webgl, repeats, seed, clock, light, order, delay, dpr } = options
  const renderer = webgl ? 'WebGL 2' : 'WebGPU'
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr, reducedMotion: 'reduce', timezoneId: 'America/Lima' })
  const tab = await context.newPage()
  const errors = []
  tab.on('pageerror', e => errors.push(e.message))
  tab.on('console', m => {
    if (m.type() === 'error' || /Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer|GL_INVALID|CONTEXT_LOST/i.test(m.text())) errors.push(m.text())
  })
  tab.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  if (delay) {
    const [pattern, ms] = delay.split(':')
    await tab.route(u => u.pathname.includes(pattern), async route => { await new Promise(r => setTimeout(r, Number(ms))); await route.continue() })
  }
  if (clock === 'all' || clock === 'date') await tab.clock.setFixedTime(new Date('2026-06-21T12:00:00Z'))
  await tab.addInitScript(freeze, { webgl, seed, clock, probe: options.probe })
  const frames = []
  try {
    await tab.goto(url + '?rainAudit')
    await tab.waitForSelector('canvas[data-backend]', { timeout: 120000 })
    const backend = await tab.locator('canvas').getAttribute('data-backend')
    assert.equal(backend, renderer)
    const gl = await tab.evaluate(() => {
      const c = document.createElement('canvas').getContext('webgl2')
      const d = c?.getExtension('WEBGL_debug_renderer_info')
      return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : null
    })
    const adapter = await tab.evaluate(async () => {
      const a = await navigator.gpu?.requestAdapter()
      return a ? a.info.vendor + ' / ' + a.info.architecture : null
    })
    const canvases = await canvasHashes(tab)
    // Save each distinct canvas once; keep only the hash in the report.
    await mkdir(join(out, 'canvases'), { recursive: true })
    for (const c of canvases) {
      await writeFile(join(out, 'canvases', `${c.width}x${c.height}-${c.sha256.slice(0, 12)}.png`), Buffer.from(c.png.split(',')[1], 'base64'))
      delete c.png
    }
    await tab.getByRole('button', { name: light }).click()
    await tab.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
    const settle = () => tab.evaluate(async () => { for (let i = 0; i < 4; i++) await window.paint() })
    // Same presentation as tools/check-rain.mjs: one render, two frames.
    const present = () => tab.evaluate(async () => {
      await window.paint()
      document.querySelector('canvas').dispatchEvent(new Event('sample'))
      await window.paint()
      await window.paint()
    })
    let raining = false
    const sequence = order === 'reverse' ? [...options.poses].reverse() : options.poses
    for (const name of sequence) {
      const pose = poses[name]
      if (pose.rain !== raining) {
        await tab.locator('.weather').evaluate(b => b.click())
        await tab.waitForFunction(on => document.querySelector('.weather').getAttribute('aria-pressed') === String(on), pose.rain, { timeout: 30000 })
        raining = pose.rain
      }
      await tab.selectOption('select', { label: pose.view }, { force: true })
      await settle()
      if (pose.cross) await tab.evaluate(detail => document.querySelector('canvas').dispatchEvent(new CustomEvent('cross', { detail })), pose.cross)
      for (let rep = 1; rep <= repeats; rep++) {
        await present()
        const png = await tab.screenshot()
        const image = decodePng(png)
        const hash = pixelHash(image)
        const id = `L${launch}-${renderer.replace(' ', '')}-${name}-r${rep}`
        frames.push({ id, launch, page, renderer, pose: name, rep, hash, png: sha256(png), image, bytes: png })
      }
    }
    log.push({ launch, page, renderer, backend, gl, adapter, canvases, errors: [...errors] })
  } finally {
    await context.close()
  }
  return { frames, errors }
}

function gitHead() { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() } catch { return null } }

async function buildHash(root) {
  const files = (await readdir(join(root, 'assets'))).filter(f => f.endsWith('.js')).sort()
  const hashes = {}
  for (const f of files) hashes[f] = sha256(await readFile(join(root, 'assets', f)))
  hashes['index.html'] = sha256(await readFile(join(root, 'index.html')))
  return hashes
}

export function settings(env = process.env) {
  const list = (value, fallback) => (value ? value.split(',').map(s => s.trim()).filter(Boolean) : fallback)
  const s = {
    out: resolve(env.DRIFT_DIR || 'qa-output/QA_12/replay'),
    launches: Number(env.DRIFT_LAUNCHES ?? 3),
    repeats: Number(env.DRIFT_REPEATS ?? 3),
    renderers: list(env.DRIFT_RENDERERS, ['WebGL 2', 'WebGPU']),
    poses: list(env.DRIFT_POSES, poseNames),
    seed: env.DRIFT_SEED === 'none' ? null : Number(env.DRIFT_SEED ?? 419),
    clock: env.DRIFT_CLOCK || 'all',
    light: env.DRIFT_LIGHT || 'Noche',
    order: env.DRIFT_ORDER || 'forward',
    isolate: env.DRIFT_ISOLATE === '1',
    delay: env.DRIFT_DELAY || '',
    dpr: Number(env.DRIFT_DPR ?? 1),
    args: list(env.DRIFT_ARGS, []),
    dist: env.DRIFT_DIST || 'dist',
    probe: env.DRIFT_PROBE || '',
  }
  assert.ok(Number.isSafeInteger(s.launches) && s.launches >= 1, 'DRIFT_LAUNCHES must be a positive integer')
  assert.ok(Number.isSafeInteger(s.repeats) && s.repeats >= 2, 'DRIFT_REPEATS must be at least 2')
  assert.ok(s.renderers.length && s.renderers.every(r => ['WebGL 2', 'WebGPU'].includes(r)), 'DRIFT_RENDERERS accepts WebGL 2 and WebGPU')
  assert.ok(s.poses.length && s.poses.every(p => poseNames.includes(p)), 'DRIFT_POSES accepts ' + poseNames.join(', '))
  assert.ok(['all', 'raf', 'perf', 'date'].includes(s.clock), 'DRIFT_CLOCK accepts all, raf, perf or date')
  assert.ok(['forward', 'reverse'].includes(s.order), 'DRIFT_ORDER accepts forward or reverse')
  assert.ok(s.seed === null || Number.isSafeInteger(s.seed), 'DRIFT_SEED must be an integer or none')
  assert.ok(s.dpr > 0, 'DRIFT_DPR must be positive')
  assert.ok(['', 'flush'].includes(s.probe), 'DRIFT_PROBE accepts flush')
  return s
}

async function replay() {
  const s = settings()
  await mkdir(s.out, { recursive: true })
  const root = resolve(s.dist)
  const server = await preview({ logLevel: 'warn', build: { outDir: root }, preview: { host: '127.0.0.1', port: 0 } })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  const frames = [], log = [], errors = []
  let chrome = null
  try {
    for (let launch = 1; launch <= s.launches; launch++) {
      let browser = null
      for (const [page, renderer] of s.renderers.entries()) {
        if (!browser || s.isolate) {
          await browser?.close()
          browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', ...s.args] })
          chrome = browser.version()
        }
        const result = await capturePage(browser, url, { ...s, webgl: renderer === 'WebGL 2' }, launch, page + 1, s.out, log)
        frames.push(...result.frames)
        errors.push(...result.errors.map(e => `launch ${launch} ${renderer}: ${e}`))
        const leaf = log.at(-1)?.canvases?.find(c => c.width === 256 && c.height === 256)
        console.log('launch', launch, renderer, result.frames.length, 'frames', result.errors.length, 'errors', 'leaf canvas', leaf?.sha256.slice(0, 12))
      }
      await browser?.close()
    }
  } finally {
    await new Promise(r => server.httpServer.close(r))
  }
  const report = {
    tool: 'tools/webgl-drift.mjs', schema: 1, generated: new Date().toISOString(),
    commit: gitHead(), build: { dist: relative(process.cwd(), root) || '.', files: await buildHash(root) },
    chrome, platform: process.platform + ' ' + process.arch,
    settings: { ...s, out: relative(process.cwd(), s.out) },
    viewport: { width: 1280, height: 720, deviceScaleFactor: s.dpr },
    time: { sceneMs: 1000, performanceNow: ['all', 'perf'].includes(s.clock) ? 1000 : 'real', date: ['all', 'date'].includes(s.clock) ? '2026-06-21T12:00:00Z (Playwright clock)' : 'real' },
    pages: log, errors,
    frames: frames.map(({ id, launch, page, renderer, pose, rep, hash, png }) => ({ id, launch, page, renderer, pose, rep, hash, png })),
    poses: {},
  }
  let unstable = 0
  for (const renderer of s.renderers) {
    for (const pose of s.poses) {
      const own = frames.filter(f => f.renderer === renderer && f.pose === pose)
      if (!own.length) continue
      const list = variants(own)
      const entry = { ...reproducibility(own), variants: list }
      report.poses[renderer + ' ' + pose] = entry
      if (list.length > 1) unstable++
      // Save one PNG per distinct image.
      const folder = join(s.out, renderer.replace(' ', ''))
      await mkdir(folder, { recursive: true })
      for (const v of list) {
        const frame = own.find(f => f.hash === v.hash)
        await writeFile(join(folder, `${pose}-${v.hash.slice(0, 12)}.png`), frame.bytes)
      }
      const counts = list.map(v => v.count + (v.diff ? ` (${v.diff.pixels} px, max ${v.diff.max})` : '')).join(' / ')
      console.log(renderer.padEnd(8), pose.padEnd(13), list.length, 'image' + (list.length > 1 ? 's' : ' '), counts)
    }
  }
  report.unstable = unstable
  // Which 2D canvas images each renderer's pages produced.
  report.canvases = {}
  for (const p of log) for (const c of p.canvases) {
    const key = p.renderer + ' ' + c.width + 'x' + c.height
    report.canvases[key] ??= {}
    report.canvases[key][c.sha256] = (report.canvases[key][c.sha256] ?? 0) + 1
  }
  for (const [key, counts] of Object.entries(report.canvases)) console.log('canvas', key, Object.entries(counts).map(([h, n]) => h.slice(0, 12) + ' ×' + n).join(', '))
  await writeFile(join(s.out, 'report.json'), JSON.stringify(report, null, 1) + '\n')
  console.log('Report', relative(process.cwd(), join(s.out, 'report.json')))
  for (const e of errors) console.error(e)
  if (unstable || errors.length) process.exitCode = 1
}

// Recheck the FX_05 archive: file hashes against the JSON, decoded pixels
// against the recorded differences, and the cross-run pattern.
export async function archive(root = 'tasks/evidence/FX_05') {
  const seeded = JSON.parse(await readFile(join(root, 'comparison.json'), 'utf8'))
  const unseeded = JSON.parse(await readFile(join(root, 'unseeded.json'), 'utf8'))
  const result = {}
  for (const renderer of Object.keys(seeded)) {
    const rows = []
    for (const [i, entry] of seeded[renderer].entries()) {
      const before = await readFile(join(root, 'before', renderer, entry.file))
      const after = await readFile(join(root, 'after', renderer, entry.file))
      const a = decodePng(before), b = decodePng(after)
      const diff = diffImages(a, b)
      const recorded = entry.diff
      const other = unseeded[renderer][i]
      assert.equal(other.file, entry.file)
      rows.push({
        file: entry.file,
        beforeSha: sha256(before) === entry.before, afterSha: sha256(after) === entry.after,
        bytesEqual: before.equals(after), pixelsEqual: diff.pixels === 0,
        diff: diff.pixels ? diff : null,
        matchesRecorded: recorded ? diff.pixels === recorded.pixels && diff.channels === recorded.channels && diff.max === recorded.max && JSON.stringify(diff.box) === JSON.stringify(recorded.box) : diff.pixels === 0,
        beforeHash: pixelHash(a), afterHash: pixelHash(b),
        unseeded: { bytesEqual: other.before === other.after, seededBeforeIsUnseededAfter: entry.before === other.after, seededAfterIsUnseededBefore: entry.after === other.before },
      })
    }
    const count = key => rows.filter(key).length
    result[renderer] = {
      pairs: rows.length,
      shaMatchesJson: count(r => r.beforeSha && r.afterSha),
      bytesEqual: count(r => r.bytesEqual), pixelsEqual: count(r => r.pixelsEqual),
      bytesDifferPixelsEqual: count(r => !r.bytesEqual && r.pixelsEqual),
      diffMatchesJson: count(r => r.matchesRecorded),
      unseededBytesEqual: count(r => r.unseeded.bytesEqual),
      seededBeforeIsUnseededAfter: count(r => r.unseeded.seededBeforeIsUnseededAfter),
      seededAfterIsUnseededBefore: count(r => r.unseeded.seededAfterIsUnseededBefore),
      rows,
    }
  }
  return result
}

async function main() {
  if (process.argv[2] === 'archive') {
    const out = resolve(process.env.DRIFT_DIR || 'qa-output/QA_12/archive')
    await mkdir(out, { recursive: true })
    const result = await archive()
    await writeFile(join(out, 'archive.json'), JSON.stringify(result, null, 1) + '\n')
    for (const [renderer, r] of Object.entries(result)) {
      const { rows, ...summary } = r
      console.log(renderer, JSON.stringify(summary))
    }
    console.log('Report', relative(process.cwd(), join(out, 'archive.json')))
    const bad = Object.values(result).some(r => r.shaMatchesJson !== r.pairs || r.diffMatchesJson !== r.pairs)
    if (bad) process.exitCode = 1
    return
  }
  await replay()
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
