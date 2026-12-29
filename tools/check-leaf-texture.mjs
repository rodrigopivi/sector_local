// Verify the fixed leaf texture that replaced the Canvas 2D leaf cluster.
//
//   node tools/check-leaf-texture.mjs            asset: bytes, pixels, coverage, A/B/software texel diffs
//   node tools/check-leaf-texture.mjs uploads    browser: texels as uploaded by WebGL 2 and WebGPU
//   node tools/check-leaf-texture.mjs frames     browser: matched dawn and rainy-night frames
//
// The asset mode needs no browser and runs in npm test. Run npm run build
// before the browser modes, which stay out of npm test. Reports go to
// LEAF_DIR (default qa-output/ENV_21/<mode>). Each mode exits 1 on a failed
// check. Comparisons are exact: no tolerance anywhere.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { decodePng } from './capture.mjs'

// The runtime file is a byte copy of the QA_12 leaf A raster.
export const LEAF = {
  file: 'assets/runtime/foliage/leaf-cluster.png',
  width: 256, height: 256,
  bytes: '2a4f2779e2b9ed1deaca37d2eacd6fb3cbf41f9829aad06aa9699beb8f4153ab',
  pixels: '6a8aae00fb412c86bb969ba3d8694bde6ee90a6e4440732ff67dd2cdfaccb8d1',
}
// SHA-256 of decoded RGBA texels (getImageData order, top row first).
export const REFERENCES = {
  A: { file: 'tasks/evidence/QA_12/images/leaf-A-6a8aae00fb41.png', pixels: LEAF.pixels },
  B: { file: 'tasks/evidence/QA_12/images/leaf-B-d23de7cd1f36.png', pixels: 'd23de7cd1f3684a31c2cc8de2124060616350357bee11d841074b9fa91cd8fb6' },
  software: { file: 'tasks/evidence/QA_12/images/leaf-software-d62eedd351ce.png', pixels: 'd62eedd351ce0445e689c2306a3f51cf98f11a6e8318529535bcd76aa81f1ed9' },
}
// vegetation() sets alphaTest .34: three discards fragments with alpha < .34.
export const ALPHA_TEST = 0.34

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
// Image hash over size, channels and decoded pixels.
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

export const rawHash = image => sha256(image.data)

// Alpha coverage of an RGBA image. kept counts texels that survive the alpha test.
export function coverage(image) {
  const { width, height, data } = image
  if (image.channels !== 4) throw Error('RGBA required')
  let transparent = 0, opaque = 0, partial = 0, kept = 0, alpha = 0, shade = 0
  let box = null
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, a = data[i + 3]
    alpha += a
    if (a === 0) { transparent++; continue }
    if (a === 255) opaque++; else partial++
    if (a / 255 >= ALPHA_TEST) kept++
    shade += data[i] * a
    box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y]
  }
  return { texels: width * height, transparent, opaque, partial, kept, meanAlpha: alpha / (width * height) / 255, meanShade: alpha ? shade / alpha : null, box }
}

// Texel-level RGBA comparison of two images of the same size.
export function texelDiff(a, b) {
  if (a.width !== b.width || a.height !== b.height || a.channels !== b.channels) return { size: [[a.width, a.height, a.channels], [b.width, b.height, b.channels]] }
  let texels = 0, rgb = 0, alphaOnly = 0, coverageFlips = 0
  const max = [0, 0, 0, 0]
  let box = null
  for (let i = 0, p = 0; i < a.data.length; i += 4, p++) {
    let any = false, colour = false
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(a.data[i + c] - b.data[i + c])
      if (d) { any = true; if (c < 3) colour = true; max[c] = Math.max(max[c], d) }
    }
    if (!any) continue
    texels++
    if (colour) rgb++; else alphaOnly++
    if ((a.data[i + 3] / 255 >= ALPHA_TEST) !== (b.data[i + 3] / 255 >= ALPHA_TEST)) coverageFlips++
    const x = p % a.width, y = Math.floor(p / a.width)
    box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y]
  }
  return { texels, rgb, alphaOnly, coverageFlips, max, box }
}

export function flipRows(image) {
  const stride = image.width * image.channels, data = Buffer.alloc(image.data.length)
  for (let y = 0; y < image.height; y++) image.data.copy(data, (image.height - 1 - y) * stride, y * stride, (y + 1) * stride)
  return { ...image, data }
}

// Node-only check of the shipped file against the archived rasters.
export async function verifyAsset(root = '.') {
  const bytes = await readFile(join(root, LEAF.file))
  const image = decodePng(bytes)
  const refs = {}
  for (const [name, ref] of Object.entries(REFERENCES)) {
    const refImage = decodePng(await readFile(join(root, ref.file)))
    refs[name] = { file: ref.file, pixels: rawHash(refImage), pixelsMatch: rawHash(refImage) === ref.pixels, coverage: coverage(refImage), diff: texelDiff(image, refImage) }
  }
  const pixels = rawHash(image)
  const checks = {
    bytes: sha256(bytes) === LEAF.bytes,
    pixels: pixels === LEAF.pixels,
    size: image.width === LEAF.width && image.height === LEAF.height && image.channels === 4,
    referencesIntact: Object.values(refs).every(r => r.pixelsMatch),
    equalsA: refs.A.diff.texels === 0,
    // A flipped copy must differ, so equality with A also fixes orientation.
    orientation: rawHash(flipRows(image)) !== pixels,
  }
  return {
    file: LEAF.file, bytes: bytes.length, sha256: sha256(bytes), pixels, width: image.width, height: image.height,
    channels: image.channels, colourChunks: chunks(bytes).filter(c => ['sRGB', 'gAMA', 'iCCP', 'cHRM'].includes(c)),
    coverage: coverage(image), references: refs, checks, ok: Object.values(checks).every(Boolean),
  }
}

function chunks(bytes) {
  const names = []
  for (let p = 8; p < bytes.length;) { const n = bytes.readUInt32BE(p); names.push(bytes.toString('latin1', p + 4, p + 8)); p += 12 + n }
  return names
}

// ---------------------------------------------------------------- browser

// localhost is a secure context (WebGPU, crypto.subtle); every request is fulfilled by the route.
const HOST = 'http://localhost:41999/'
const launchArgs = ['--enable-unsafe-swiftshader']
function gitHead() { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() } catch { return null } }

// The Canvas 2D drawing removed from src/gardens.ts at 0ce3e26, unchanged.
function drawLeafCanvas() {
  const tau = Math.PI * 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  let state = 48
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 2250; i++) {
    const a = random() * tau, r = Math.sqrt(random()) * (88 + 17 * Math.sin(a * 7) + random() * 19)
    const y = Math.sin(a) * r
    const shade = Math.round(115 + random() * 110 - y * .28)
    ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
    ctx.beginPath()
    ctx.ellipse(128 + Math.cos(a) * r, 128 + y, 3 + random() * 5, 1.6 + random() * 2.6, random() * tau, 0, tau)
    ctx.fill()
  }
  return canvas
}

// In the page: upload a source the way three r180 does (flipY true, no
// premultiply) and read the base level back, top row first.
async function uploadTexels({ source: kind, api }) {
  const hex = async data => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('')
  let source
  if (kind === 'png') {
    source = new Image()
    source.src = '/leaf.png'
    await source.decode()
  } else source = window.drawLeafCanvas()
  const w = 256, h = 256, out = new Uint8Array(w * h * 4)
  if (api === 'webgl2') {
    const gl = document.createElement('canvas').getContext('webgl2')
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
    const fb = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, out)
  } else {
    const device = await (await navigator.gpu.requestAdapter()).requestDevice()
    const texture = device.createTexture({ size: [w, h], format: 'rgba8unorm-srgb', usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
    device.queue.copyExternalImageToTexture({ source, flipY: true }, { texture, premultipliedAlpha: false }, [w, h])
    const buffer = device.createBuffer({ size: w * h * 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const encoder = device.createCommandEncoder()
    encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: w * 4 }, [w, h])
    device.queue.submit([encoder.finish()])
    await buffer.mapAsync(GPUMapMode.READ)
    out.set(new Uint8Array(buffer.getMappedRange()))
  }
  // Both APIs store row 0 at the bottom of the flipped image; restore top-first order.
  const rows = new Uint8Array(out.length)
  for (let y = 0; y < h; y++) rows.set(out.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4)
  let canvasPixels = null
  if (kind === 'canvas') canvasPixels = await hex(source.getContext('2d').getImageData(0, 0, w, h).data)
  return { texels: await hex(rows), canvasPixels, data: Array.from(rows) }
}

async function uploadPage(browser, png, source, api) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route(HOST + '**', route => route.fulfill(route.request().url().endsWith('leaf.png')
    ? { body: png, contentType: 'image/png' } : { body: '<!doctype html><title>leaf</title>', contentType: 'text/html' }))
  await page.addInitScript(`window.drawLeafCanvas=${drawLeafCanvas.toString()}`)
  await page.goto(HOST)
  try { return { ...(await page.evaluate(uploadTexels, { source, api })), errors } } finally { await context.close() }
}

// Fresh launches, each uploading the shipped PNG and the original canvas.
export async function uploads(env = process.env) {
  const launches = Number(env.LEAF_LAUNCHES || 4)
  const out = resolve(env.LEAF_DIR || 'qa-output/ENV_21/uploads')
  const png = await readFile(LEAF.file)
  const a = decodePng(png)
  const runs = [], seen = new Map()
  for (let l = 1; l <= launches; l++) {
    const browser = await chromium.launch({ channel: 'chrome', args: launchArgs })
    try {
      for (const api of ['webgl2', 'webgpu']) for (const source of ['png', 'canvas']) {
        const r = await uploadPage(browser, png, source, api)
        const image = { width: 256, height: 256, channels: 4, data: Buffer.from(r.data) }
        if (!seen.has(r.texels)) seen.set(r.texels, image)
        runs.push({ launch: l, chrome: browser.version(), api, source, texels: r.texels, canvasPixels: r.canvasPixels, diffFromA: texelDiff(a, image), errors: r.errors })
        console.log(`L${l} ${api.padEnd(6)} ${source.padEnd(6)} texels ${r.texels.slice(0, 12)}${r.canvasPixels ? ' canvas ' + r.canvasPixels.slice(0, 12) : ''}`)
      }
    } finally { await browser.close() }
  }
  await mkdir(out, { recursive: true })
  const groups = {}
  for (const r of runs) (groups[r.api + ' ' + r.source] ??= new Set()).add(r.texels)
  const summary = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, [...v].map(h => h.slice(0, 12))]))
  const checks = {
    pngStable: ['webgl2 png', 'webgpu png'].every(k => groups[k].size === 1),
    pngEqualsA: runs.filter(r => r.source === 'png').every(r => r.diffFromA.texels === 0),
    noErrors: runs.every(r => !r.errors.length),
  }
  const report = { tool: 'tools/check-leaf-texture.mjs uploads', commit: gitHead(), generated: new Date().toISOString(), asset: LEAF, launches, summary, checks, runs }
  await writeFile(join(out, 'uploads.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(summary), JSON.stringify(checks))
  return report
}

// ---------------------------------------------------------------- frames

export const MOODS = [{ name: 'dawn', light: 'Amanecer', rain: false }, { name: 'night-rain', light: 'Noche', rain: true }]
export const VIEWS = ['Catedral', 'Pileta', 'Flores', 'Apertura']

// The frozen state of the QA_12 study: fixed date, clock and random seed.
function freeze({ webgl }) {
  if (webgl) Object.defineProperty(navigator, 'gpu', { value: undefined })
  let s = 419
  Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  const raf = requestAnimationFrame.bind(window)
  window.sim = 1000
  window.paint = () => new Promise(resolve => raf(resolve))
  window.requestAnimationFrame = fn => raf(() => fn(window.sim))
  performance.now = () => window.sim
  const canvases = window.__canvases = []
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest)
    if (type === '2d' && context && !canvases.includes(this)) canvases.push(this)
    return context
  }
}

async function framePage(browser, url, { webgl, swap }) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, reducedMotion: 'reduce', timezoneId: 'America/Lima' })
  const tab = await context.newPage()
  const errors = [], requests = []
  tab.on('pageerror', e => errors.push(e.message))
  tab.on('console', m => { if (m.type() === 'error' || /Invalid RenderPipeline|Invalid ShaderModule|GL_INVALID|CONTEXT_LOST/i.test(m.text())) errors.push(m.text()) })
  tab.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  tab.on('request', r => { if (/leaf-cluster/.test(r.url())) requests.push(new URL(r.url()).pathname) })
  // Serve another raster in place of the shipped PNG (same URL, same size).
  if (swap) await tab.route(u => /leaf-cluster-[^/]+\.png$/.test(u.pathname), route => route.fulfill({ body: swap, contentType: 'image/png' }))
  await tab.clock.setFixedTime(new Date('2026-06-21T12:00:00Z'))
  await tab.addInitScript(freeze, { webgl })
  const frames = []
  try {
    await tab.goto(url + '?tour&rainAudit')
    await tab.waitForSelector('canvas[data-backend]', { timeout: 120000 })
    const backend = await tab.locator('canvas').getAttribute('data-backend')
    const leafCanvas = await tab.evaluate(async () => Promise.all(window.__canvases.filter(c => c.width === 256 && c.height === 256).map(async c => {
      const d = await crypto.subtle.digest('SHA-256', c.getContext('2d').getImageData(0, 0, 256, 256).data)
      return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('')
    })))
    await tab.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
    const settle = () => tab.evaluate(async () => { for (let i = 0; i < 4; i++) await window.paint() })
    const present = () => tab.evaluate(async () => {
      await window.paint()
      document.querySelector('canvas').dispatchEvent(new Event('sample'))
      await window.paint()
      await window.paint()
    })
    let raining = false
    for (const mood of MOODS) {
      await tab.locator('.lighting button').filter({ hasText: mood.light }).evaluate(b => b.click())
      if (mood.rain !== raining) {
        await tab.locator('.weather').evaluate(b => b.click())
        await tab.waitForFunction(on => document.querySelector('.weather').getAttribute('aria-pressed') === String(on), mood.rain, { timeout: 30000 })
        raining = mood.rain
      }
      for (const view of VIEWS) {
        await tab.selectOption('select', { label: view }, { force: true })
        await settle()
        const shots = []
        for (let rep = 0; rep < 2; rep++) {
          await present()
          const png = await tab.screenshot()
          shots.push({ png, image: decodePng(png) })
        }
        const [first, second] = shots.map(s => pixelHash(s.image))
        frames.push({ pose: mood.name + '-' + view, hash: second, stable: first === second, image: shots[1].image, png: shots[1].png })
      }
    }
    return { backend, leafCanvas: leafCanvas.map(h => h.slice(0, 12)), requests, errors, frames }
  } finally { await context.close() }
}

async function serve(dist) {
  const server = await preview({ root: process.cwd(), logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0, strictPort: false } })
  return { server, url: `http://127.0.0.1:${server.httpServer.address().port}/` }
}

async function distFiles(root) {
  const files = (await readdir(join(root, 'assets'))).filter(f => /\.(js|png)$/.test(f) && /index|leaf/.test(f)).sort()
  const hashes = {}
  for (const f of files) hashes[f] = sha256(await readFile(join(root, 'assets', f)))
  return hashes
}

// Matched dawn and rainy-night frames for the shipped PNG, the archived B
// raster served at the same URL, and (optionally) the canvas build in
// LEAF_BASE. Every page is a fresh launch.
export async function frames(env = process.env) {
  const launches = Number(env.LEAF_LAUNCHES || 2)
  const out = resolve(env.LEAF_DIR || 'qa-output/ENV_21/frames')
  const renderers = (env.LEAF_RENDERERS || 'WebGL 2,WebGPU').split(',').map(s => s.trim())
  const variants = [
    { name: 'png-A', dist: env.LEAF_DIST || 'dist' },
    { name: 'png-B', dist: env.LEAF_DIST || 'dist', swap: await readFile(REFERENCES.B.file) },
  ]
  if (env.LEAF_BASE) variants.push({ name: 'canvas', dist: env.LEAF_BASE })
  const pages = [], errors = []
  const hashes = new Map()
  const record = (key, f) => {
    if (!hashes.has(key)) hashes.set(key, new Map())
    const m = hashes.get(key)
    if (!m.has(f.hash)) m.set(f.hash, { image: f.image, png: f.png, pages: [] })
    return m.get(f.hash)
  }
  for (const variant of variants) {
    const { server, url } = await serve(variant.dist)
    try {
      for (let l = 1; l <= launches; l++) for (const renderer of renderers) {
        const browser = await chromium.launch({ channel: 'chrome', args: launchArgs })
        try {
          const r = await framePage(browser, url, { webgl: renderer === 'WebGL 2', swap: variant.swap })
          const label = variant.name === 'canvas' ? `canvas-${r.leafCanvas[0] ?? 'none'}` : variant.name
          const id = `${variant.name}-L${l}-${renderer.replace(' ', '')}`
          if (r.backend !== renderer) r.errors.push(`backend ${r.backend}`)
          errors.push(...r.errors.map(e => id + ': ' + e))
          pages.push({ id, variant: variant.name, label, launch: l, renderer, backend: r.backend, chrome: browser.version(), leafCanvas: r.leafCanvas, leafRequests: r.requests, errors: r.errors, frames: r.frames.map(f => ({ pose: f.pose, hash: f.hash, stable: f.stable })) })
          for (const f of r.frames) record(`${renderer}|${f.pose}|${label}`, f).pages.push(id)
          console.log(id.padEnd(26), label.padEnd(20), r.frames.map(f => f.hash.slice(0, 8)).join(' '))
        } finally { await browser.close() }
      }
    } finally { await server.close() }
  }
  // Per renderer and pose: variants by label, then exact diffs against png-A.
  await mkdir(join(out, 'images'), { recursive: true })
  const poses = {}
  for (const renderer of renderers) for (const mood of MOODS) for (const view of VIEWS) {
    const pose = mood.name + '-' + view
    const labels = [...hashes.keys()].filter(k => k.startsWith(`${renderer}|${pose}|`)).map(k => k.split('|')[2])
    const entry = poses[`${renderer} ${pose}`] = {}
    const ref = hashes.get(`${renderer}|${pose}|png-A`)
    const refImage = ref?.size === 1 ? [...ref.values()][0].image : null
    for (const label of labels) {
      const m = hashes.get(`${renderer}|${pose}|${label}`)
      entry[label] = [...m.entries()].map(([hash, v]) => {
        const name = `${renderer.replace(' ', '')}-${pose}-${label}-${hash.slice(0, 12)}.png`
        return { hash, pages: v.pages.length, image: name, diffFromPngA: refImage ? summarize(diffImages(refImage, v.image)) : null, _png: v.png }
      })
      for (const v of entry[label]) { await writeFile(join(out, 'images', v.image), v._png); delete v._png }
    }
  }
  const unstable = pages.flatMap(p => p.frames.filter(f => !f.stable).map(f => p.id + ' ' + f.pose))
  const split = Object.entries(poses).filter(([, e]) => ['png-A', 'png-B'].some(l => e[l]?.length > 1)).map(([k]) => k)
  const checks = { noErrors: !errors.length, stableWithinPage: !unstable.length, pngVariantsRepeat: !split.length }
  const report = {
    tool: 'tools/check-leaf-texture.mjs frames', commit: gitHead(), generated: new Date().toISOString(),
    builds: Object.fromEntries(await Promise.all([...new Set(variants.map(v => v.dist))].map(async d => [d, await distFiles(d)]))),
    settings: { launches, renderers, moods: MOODS, views: VIEWS, viewport: [1280, 720], dpr: 1, seed: 419, clock: 'raf+perf+Date fixed', variants: variants.map(v => ({ name: v.name, dist: v.dist, swap: v.swap ? REFERENCES.B.file : null })) },
    checks, unstable, split, errors, poses, pages,
  }
  await writeFile(join(out, 'frames.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(checks))
  return report
}

function summarize(d) {
  if (d.size) return d
  return { pixels: d.pixels, channels: d.channels, max: d.max, maxByChannel: d.maxByChannel, box: d.box, tiles: d.tiles?.length ?? 0 }
}

async function main() {
  const mode = process.argv[2] || 'asset'
  if (mode === 'asset') {
    const report = await verifyAsset()
    const out = resolve(process.env.LEAF_DIR || 'qa-output/ENV_21/asset')
    await mkdir(out, { recursive: true })
    await writeFile(join(out, 'asset.json'), JSON.stringify(report, null, 2) + '\n')
    console.log(JSON.stringify({ file: report.file, bytes: report.bytes, sha256: report.sha256, pixels: report.pixels, checks: report.checks }, null, 1))
    process.exitCode = report.ok ? 0 : 1
  } else if (mode === 'uploads') {
    const r = await uploads()
    process.exitCode = Object.values(r.checks).every(Boolean) ? 0 : 1
  } else if (mode === 'frames') {
    const r = await frames()
    process.exitCode = Object.values(r.checks).every(Boolean) ? 0 : 1
  } else throw Error('Unknown mode ' + mode)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
