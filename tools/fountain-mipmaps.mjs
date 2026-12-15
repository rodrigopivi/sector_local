// Mipmap generation vs sampling for the falling-water veil (QA_16).
// Diagnostic builds only: production source, configuration, earlier tools
// and the normal dist are never written.
//
//   node tools/fountain-mipmaps.mjs build [arm ...]      diagnostic builds in MIP_DIR/builds
//   node tools/fountain-mipmaps.mjs inspect [arm ...]    instrumented page: uploads, generation, filters, GPU levels
//   node tools/fountain-mipmaps.mjs chain                CPU chain vs GPU levels from inspect.json (MIP_DIR/chain.json)
//   node tools/fountain-mipmaps.mjs plan                 write the predeclared comparisons (MIP_DIR/plan.json)
//   node tools/fountain-mipmaps.mjs campaign [arm ...]   interleaved batches, replayed with tools/fountain-drift.mjs
//   node tools/fountain-mipmaps.mjs detail [arm ...]     short reference replays of every build, per pose
//   node tools/fountain-mipmaps.mjs summary              pooled comparison of saved reports, no browser
//   node tools/fountain-mipmaps.mjs water                changed, lost and off-water pixels per arm, no browser
//
// Arms change only the veil texture in src/fountainSpray.ts, through the QA_15
// in-memory transform (tools/fountain-veil.mjs veilPlugin) with exact single
// matches. The QA_13 replay and the QA_14/QA_15 helpers are used read-only.
// Level zero is the same array in every arm; the CPU arm adds levels 1..n.
//
// The WebGL 2 path is three's WebGPURenderer fallback backend (r180):
//   levels = generateMipmaps || mipmaps.length ? (mipmaps.length || log2(max)+1) : 1
//   generateMipmap() runs when levels > 1 and mipmaps is empty
//   MIN_FILTER = minFilter, except LinearFilter with a mipmaps array becomes trilinear
// so GPU generation with LinearFilter still allocates and generates nine
// levels and samples only level zero. inspect checks all of this on the page.
import { build, preview } from 'vite'
import { chromium } from 'playwright-core'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { decodePng } from './capture.mjs'
import { MODULE, pool, compare, events, fisher } from './fountain-layers.mjs'
import { veilPlugin, checkBuilds, rotation, campaignExit, perBatch, classify, waterEffect, waterMask } from './fountain-veil.mjs'

export { MODULE }

// CPU mip chain: 2×2 box filter on the stored RGBA8 bytes, all four channels,
// no colour-space conversion or premultiplication (the veil texture has
// NoColorSpace and is not premultiplied). Rounds half up:
// floor((sum + n/2) / n) over the n distinct source texels (4, or 2 once a
// side is one texel wide). Level 0 is the input array itself. Written as
// self-contained source so the same text is injected into the build.
export function qa16Chain(data, width, height) {
  const levels = [{ data, width, height }]
  let w = width, h = height, src = data
  while (w > 1 || h > 1) {
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), out = new Uint8Array(nw * nh * 4)
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const xs = w > 1 ? [2 * x, 2 * x + 1] : [0], ys = h > 1 ? [2 * y, 2 * y + 1] : [0], n = xs.length * ys.length
      for (let c = 0; c < 4; c++) {
        let sum = 0
        for (const sy of ys) for (const sx of xs) sum += src[(sy * w + sx) * 4 + c]
        out[(y * nw + x) * 4 + c] = Math.floor((sum + (n >> 1)) / n)
      }
    }
    levels.push({ data: out, width: nw, height: nh })
    src = out; w = nw; h = nh
  }
  return levels
}

// One reduction step with a chosen rounding of sum/n, to test which rule the
// GPU's generated levels follow (each GPU level from the GPU level above).
export const ROUNDING = {
  halfUp: (sum, n) => Math.floor((sum + (n >> 1)) / n),
  truncate: (sum, n) => Math.floor(sum / n),
  halfEven: (sum, n) => { const q = sum / n, f = Math.floor(q); return q - f === 0.5 ? (f % 2 ? f + 1 : f) : Math.round(q) },
}
export function boxStep(src, w, h, round) {
  const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), out = new Uint8Array(nw * nh * 4)
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
    const xs = w > 1 ? [2 * x, 2 * x + 1] : [0], ys = h > 1 ? [2 * y, 2 * y + 1] : [0], n = xs.length * ys.length
    for (let c = 0; c < 4; c++) { let sum = 0; for (const sy of ys) for (const sx of xs) sum += src[(sy * w + sx) * 4 + c]; out[(y * nw + x) * 4 + c] = round(sum, n) }
  }
  return { data: out, width: nw, height: nh }
}

// CPU chain vs GPU-generated levels read back by inspect, plus per-step
// rounding rules and the signed per-channel bias at level 1.
export function chainReport(inspection) {
  const gpu = inspection.gpuLevels.map(l => ({ width: l.width, height: l.height, data: Uint8Array.from(Buffer.from(l.base64, 'base64')) }))
  const cpu = qa16Chain(gpu[0].data, gpu[0].width, gpu[0].height)
  const steps = Object.fromEntries(Object.entries(ROUNDING).map(([name, round]) => [name, gpu.slice(1).map((g, i) => compareLevels([boxStep(gpu[i].data, gpu[i].width, gpu[i].height, round)], [g])[0])]))
  const bias = [0, 0, 0, 0], channels = [0, 0, 0, 0]
  for (let i = 0; i < cpu[1].data.length; i++) { const d = gpu[1].data[i] - cpu[1].data[i]; bias[i % 4] += d; if (d) channels[i % 4]++ }
  return { cpuVsGpu: compareLevels(cpu, gpu), stepRules: steps, level1: { gpuMinusCpuSum: bias, channelsDiffering: channels, values: cpu[1].data.length / 4 } }
}

// three constants written by value so the import list stays untouched;
// tests check them against three.
export const GL = { LinearFilter: 1006, LinearMipmapNearestFilter: 1007, LinearMipmapLinearFilter: 1008 }

const GENERATE = 'map.generateMipmaps=true'
const MIN = 'map.minFilter=LinearMipmapLinearFilter'
const ENTRY = 'function fallingWater(jets:Stream[]){'
export const ARMS = ['control', 'cpu-chain', 'gpu-nearest-mip', 'gpu-linear', 'no-generation']
export const VARIANTS = {
  control: [],
  // CPU-built chain, original trilinear filter.
  'cpu-chain': [[ENTRY, `${qa16Chain.toString()}\n${ENTRY}`], [GENERATE, 'map.generateMipmaps=false;map.mipmaps=qa16Chain(map.image.data,w,h)']],
  // GPU generation, nearest level with bilinear inside it.
  'gpu-nearest-mip': [[MIN, `map.minFilter=${GL.LinearMipmapNearestFilter}`]],
  // GPU generation, base level only.
  'gpu-linear': [[MIN, 'map.minFilter=LinearFilter']],
  // QA_15 no-mipmaps: no generation, base level only.
  'no-generation': [[GENERATE, 'map.generateMipmaps=false'], [MIN, 'map.minFilter=LinearFilter']],
  // Attribution only: where the veil is.
  'no-veil': [['root.add(mist,ripples,veil)', 'root.add(mist,ripples)']],
}

// Predeclared before any campaign data (written by `plan`).
export const PLAN = {
  primary: 'Rainy Catedral, WebGL 2; each arm vs the interleaved control; Fisher exact two-sided at launch level (launches with any event), capture level secondary. Bonferroni threshold 0.05/4 = 0.0125 for the four arm-vs-control tests.',
  contrasts: [
    { a: 'cpu-chain', b: 'control', question: 'Generation source: does replacing GPU generation with a CPU chain, same trilinear sampling, change the rate?' },
    { a: 'gpu-nearest-mip', b: 'control', question: 'Interpolation between levels: does sampling one level (LINEAR_MIPMAP_NEAREST) change the rate?' },
    { a: 'gpu-linear', b: 'control', question: 'Level selection: does sampling only level zero with generation kept change the rate?' },
    { a: 'no-generation', b: 'control', question: 'QA_15 replication: no generation, level zero only.' },
    { a: 'gpu-linear', b: 'no-generation', question: 'Generation itself with base-only sampling: should match pixel for pixel; any rate difference implicates generation, not sampling.' },
  ],
  inconclusive: 'If the control shows no water events in the campaign, every comparison is inconclusive.',
  confirmation: 'Arms with zero or clearly fewer events than control go to rainy Pileta with a fresh interleaved control (same design).',
  classes: 'Events are water when at least half their changed pixels lie on the no-veil mask, non-water otherwise, unclassified without a mask. WebGPU bronze is out of scope and kept separate.',
}

const sha = data => createHash('sha256').update(data).digest('hex')

async function fileHashes(root) {
  const out = {}
  async function walk(dir) {
    for (const e of await readdir(join(root, dir), { withFileTypes: true })) {
      const rel = dir ? dir + '/' + e.name : e.name
      if (e.isDirectory()) await walk(rel)
      else out[rel] = sha(await readFile(join(root, rel)))
    }
  }
  await walk('')
  return Object.fromEntries(Object.entries(out).sort())
}

export async function buildVariant(name, dir) {
  const subs = VARIANTS[name]
  if (!subs) throw Error('Unknown arm ' + name)
  const outDir = resolve(dir, 'builds', name)
  const record = []
  await build({ root: process.cwd(), logLevel: 'error', plugins: [veilPlugin(subs, record)], build: { outDir, emptyOutDir: true } })
  if (record.length !== 1) throw Error(`${name}: transform saw ${MODULE} ${record.length} times`)
  const r = record[0]
  if (r.sourceSha256 !== sha(await readFile(MODULE, 'utf8'))) throw Error(`${name}: transformed module differs from ${MODULE} on disk`)
  return { name, dist: outDir, substitutions: r.applied.map(s => ({ from: s.from, to: s.to.length > 200 ? `${s.to.slice(0, 60)}… (${s.to.length} chars, sha256 ${sha(s.to).slice(0, 12)})` : s.to })), moduleSha256: r.sourceSha256, transformedSha256: r.resultSha256, files: await fileHashes(outDir) }
}

export async function buildAll(names, dir) {
  if (!existsSync('dist/index.html')) throw Error('Run npm run build first: the control is checked against dist/')
  const builds = {}
  for (const n of new Set(['control', ...names])) builds[n] = await buildVariant(n, dir)
  return { builds, ...checkBuilds(builds, await fileHashes('dist')) }
}

// ------------------------------------------------------------- inspect

// In-page instrumentation of the WebGL 2 context: every 2D texture's
// storage, uploads (with content hashes and unpack state), generateMipmap
// calls and parameters, plus a read-back of every level through a
// framebuffer. Bindings are restored after reading.
function instrument() {
  Object.defineProperty(navigator, 'gpu', { value: undefined })
  let s = 419
  Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  const raf = requestAnimationFrame.bind(window)
  window.paint = () => new Promise(r => raf(() => r()))
  const fnv = view => {
    const b = new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
    let h = 0x811c9dc5
    for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0
    return h.toString(16).padStart(8, '0')
  }
  const log = window.__mip = { textures: [] }
  const tex = new Map(), ids = new WeakMap()
  const P = WebGL2RenderingContext.prototype
  const wrap = (name, f) => { const o = P[name]; P[name] = function (...a) { const r = o.apply(this, a); f.call(this, a, r); return r } }
  const current = gl => gl.__bound?.[gl.__unit ?? gl.TEXTURE0]
  const record = gl => { const t = current(gl); return t && ids.has(t) ? log.textures[ids.get(t) - 1] : null }
  wrap('activeTexture', function ([u]) { this.__unit = u })
  wrap('bindTexture', function ([target, t]) { if (target === this.TEXTURE_2D) (this.__bound ??= {})[this.__unit ?? this.TEXTURE0] = t })
  wrap('texStorage2D', function ([target, levels, internalFormat, width, height]) {
    const t = current(this)
    if (target !== this.TEXTURE_2D || !t) return
    const r = { id: log.textures.length + 1, levels, internalFormat, width, height, uploads: [], generateMipmap: 0, params: {} }
    log.textures.push(r); ids.set(t, r.id); tex.set(r.id, t); window.__mipGl = this
  })
  const upload = function (a) {
    const r = record(this)
    if (!r || a[0] !== this.TEXTURE_2D) return
    const [, level, x, y, width, height, format, type, data] = a
    r.uploads.push({ level, x, y, width, height, format, type, bytes: data?.byteLength ?? null, hash: ArrayBuffer.isView(data) ? fnv(data) : null,
      flipY: this.getParameter(this.UNPACK_FLIP_Y_WEBGL), premultiply: this.getParameter(this.UNPACK_PREMULTIPLY_ALPHA_WEBGL), alignment: this.getParameter(this.UNPACK_ALIGNMENT) })
  }
  wrap('texSubImage2D', upload)
  wrap('generateMipmap', function ([target]) { const r = record(this); if (r && target === this.TEXTURE_2D) r.generateMipmap++ })
  wrap('texParameteri', function ([target, p, v]) { const r = record(this); if (r && target === this.TEXTURE_2D) r.params[p] = v })
  window.__mipRead = (width, height) => {
    const gl = window.__mipGl
    const out = []
    const prev = { read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), pack: gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), tex: gl.getParameter(gl.TEXTURE_BINDING_2D) }
    const fb = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    for (const r of log.textures.filter(r => r.width === width && r.height === height)) {
      const t = tex.get(r.id)
      gl.bindTexture(gl.TEXTURE_2D, t)
      const state = {}
      for (const [k, p] of Object.entries({ min: gl.TEXTURE_MIN_FILTER, mag: gl.TEXTURE_MAG_FILTER, base: gl.TEXTURE_BASE_LEVEL, max: gl.TEXTURE_MAX_LEVEL, immutableLevels: gl.TEXTURE_IMMUTABLE_LEVELS, wrapS: gl.TEXTURE_WRAP_S, wrapT: gl.TEXTURE_WRAP_T, minLod: gl.TEXTURE_MIN_LOD, maxLod: gl.TEXTURE_MAX_LOD })) state[k] = gl.getTexParameter(gl.TEXTURE_2D, p)
      const levels = []
      for (let level = 0; level < r.levels; level++) {
        const w = Math.max(1, width >> level), h = Math.max(1, height >> level)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, level)
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
        const px = new Uint8Array(w * h * 4)
        if (status === gl.FRAMEBUFFER_COMPLETE) gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
        let bin = ''
        for (let i = 0; i < px.length; i++) bin += String.fromCharCode(px[i])
        levels.push({ level, width: w, height: h, complete: status === gl.FRAMEBUFFER_COMPLETE, hash: fnv(px), base64: btoa(bin) })
      }
      out.push({ ...r, state, readback: levels })
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(fb)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, prev.read)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, prev.draw)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, prev.pack)
    gl.bindTexture(gl.TEXTURE_2D, prev.tex)
    return { textures: out, glError: gl.getError() }
  }
}

const GL_NAMES = { 9728: 'NEAREST', 9729: 'LINEAR', 9984: 'NEAREST_MIPMAP_NEAREST', 9985: 'LINEAR_MIPMAP_NEAREST', 9986: 'NEAREST_MIPMAP_LINEAR', 9987: 'LINEAR_MIPMAP_LINEAR', 10497: 'REPEAT', 33071: 'CLAMP_TO_EDGE', 32856: 'RGBA8', 35907: 'SRGB8_ALPHA8', 10240: 'MAG_FILTER', 10241: 'MIN_FILTER', 10242: 'WRAP_S', 10243: 'WRAP_T' }
const glName = v => GL_NAMES[v] ?? v

// Level-by-level comparison of two chains (Uint8Array RGBA per level).
export function compareLevels(a, b) {
  return a.map((x, i) => {
    const y = b[i]
    if (!y || x.width !== y.width || x.height !== y.height) return { level: i, comparable: false }
    let texels = 0, max = 0, sum = 0
    for (let p = 0; p < x.width * x.height; p++) {
      let d = 0
      for (let c = 0; c < 4; c++) { const e = Math.abs(x.data[p * 4 + c] - y.data[p * 4 + c]); d = Math.max(d, e); sum += e }
      if (d) texels++
      max = Math.max(max, d)
    }
    return { level: i, width: x.width, height: x.height, texelsDiffering: texels, of: x.width * x.height, max, meanAbs: sum / (x.width * x.height * 4) }
  })
}

// What a texture record says each arm actually did.
export function effective(t) {
  return {
    storageLevels: t.levels, internalFormat: glName(t.internalFormat),
    uploadedLevels: [...new Set(t.uploads.map(u => u.level))].sort((a, b) => a - b),
    level0Hash: t.uploads.find(u => u.level === 0)?.hash ?? null,
    generateMipmap: t.generateMipmap, minFilter: glName(t.state?.min ?? t.params[10241]), magFilter: glName(t.state?.mag ?? t.params[10240]),
    unpack: [...new Set(t.uploads.map(u => `flipY ${u.flipY} premultiply ${u.premultiply} alignment ${u.alignment}`))],
    sampling: (t.state?.min ?? t.params[10241]) === 9729 ? 'level 0 only' : (t.state?.min ?? t.params[10241]) === 9985 ? 'nearest level, bilinear' : (t.state?.min ?? t.params[10241]) === 9987 ? 'trilinear' : 'other',
  }
}

// Expected behaviour per arm; inspect flags any mismatch.
export const EXPECT = {
  control: { storageLevels: 9, uploadedLevels: [0], generateMipmap: 1, minFilter: 'LINEAR_MIPMAP_LINEAR' },
  'cpu-chain': { storageLevels: 9, uploadedLevels: [0, 1, 2, 3, 4, 5, 6, 7, 8], generateMipmap: 0, minFilter: 'LINEAR_MIPMAP_LINEAR' },
  'gpu-nearest-mip': { storageLevels: 9, uploadedLevels: [0], generateMipmap: 1, minFilter: 'LINEAR_MIPMAP_NEAREST' },
  'gpu-linear': { storageLevels: 9, uploadedLevels: [0], generateMipmap: 1, minFilter: 'LINEAR' },
  'no-generation': { storageLevels: 1, uploadedLevels: [0], generateMipmap: 0, minFilter: 'LINEAR' },
}

export function verify(arm, eff) {
  const want = EXPECT[arm]
  if (!want) return []
  return Object.entries(want).filter(([k, v]) => JSON.stringify(eff[k]) !== JSON.stringify(v)).map(([k, v]) => `${k}: expected ${JSON.stringify(v)}, got ${JSON.stringify(eff[k])}`)
}

const decode = b64 => Uint8Array.from(Buffer.from(b64, 'base64'))

async function inspectArm(dist, url) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const tab = await context.newPage()
    const errors = []
    tab.on('pageerror', e => errors.push(e.message))
    tab.on('console', m => { if (m.type() === 'error' || /GL_INVALID|CONTEXT_LOST/i.test(m.text())) errors.push(m.text()) })
    await tab.addInitScript(instrument)
    await tab.goto(url + '?rainAudit')
    await tab.waitForSelector('canvas[data-backend]', { timeout: 120000 })
    const backend = await tab.locator('canvas').getAttribute('data-backend')
    await tab.locator('.lighting button').filter({ hasText: 'Noche' }).evaluate(b => b.click())
    await tab.locator('.weather').evaluate(b => b.click())
    await tab.waitForFunction(() => document.querySelector('.weather').getAttribute('aria-pressed') === 'true', null, { timeout: 30000 })
    await tab.selectOption('select', { label: 'Catedral' }, { force: true })
    await tab.evaluate(async () => { for (let i = 0; i < 12; i++) await window.paint() })
    const read = await tab.evaluate(() => window.__mipRead(64, 256))
    return { backend, errors, ...read }
  } finally { await browser.close() }
}

async function inspect(names, dir) {
  const built = await buildAll(names, dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(built, null, 2) + '\n')
  const out = { generated: new Date().toISOString(), commit: gitHead(), arms: {}, chains: {} }
  const levels = {}
  for (const n of names) {
    const server = await preview({ root: process.cwd(), logLevel: 'error', build: { outDir: built.builds[n].dist }, preview: { host: '127.0.0.1', port: 0 } })
    try {
      const r = await inspectArm(built.builds[n].dist, `http://127.0.0.1:${server.httpServer.address().port}/`)
      const veil = r.textures
      const eff = veil.map(t => effective(t))
      const problems = veil.length === 1 ? verify(n, eff[0]) : [`expected one 64×256 texture, found ${veil.length}`]
      if (r.errors.length) problems.push(...r.errors.map(e => 'page error: ' + e))
      if (r.glError) problems.push('glError ' + r.glError)
      if (veil[0]) levels[n] = veil[0].readback.map(l => ({ width: l.width, height: l.height, data: decode(l.base64) }))
      out.arms[n] = { backend: r.backend, textures: veil.length, effective: eff, state: veil.map(t => Object.fromEntries(Object.entries(t.state).map(([k, v]) => [k, typeof v === 'number' && k !== 'base' && k !== 'max' && k !== 'immutableLevels' && !/Lod/.test(k) ? glName(v) : v]))),
        uploads: veil.map(t => t.uploads), levelHashes: veil.map(t => t.readback.map(l => `${l.width}x${l.height}:${l.hash}${l.complete ? '' : ' incomplete'}`)), problems, ok: !problems.length }
      console.log(`${n.padEnd(16)} ${r.backend} ${JSON.stringify(eff[0])} ${problems.length ? 'PROBLEMS ' + problems.join('; ') : 'ok'}`)
    } finally { await server.close() }
  }
  // Level contents: GPU generation (control) vs CPU chain from the same level 0.
  if (levels.control) {
    const base = levels.control[0]
    const cpu = qa16Chain(base.data, base.width, base.height)
    out.chains.cpuFromControlLevel0VsGpuGenerated = compareLevels(cpu, levels.control)
    if (levels['cpu-chain']) out.chains.cpuArmVsGpuGenerated = compareLevels(levels['cpu-chain'], levels.control)
    for (const n of ['gpu-nearest-mip', 'gpu-linear']) if (levels[n]) out.chains[`${n}VsControl`] = compareLevels(levels[n], levels.control)
    for (const n of Object.keys(levels)) out.chains[`${n}Level0VsControl`] = compareLevels([levels[n][0]], [base])[0]
  }
  // GPU-generated levels as read back (control), for offline comparison.
  if (levels.control) out.gpuLevels = levels.control.map(l => ({ width: l.width, height: l.height, base64: Buffer.from(l.data).toString('base64') }))
  await writeFile(join(dir, 'inspect.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [k, v] of Object.entries(out.chains)) console.log(k, JSON.stringify(Array.isArray(v) ? v.map(l => l.texelsDiffering ?? '-') : v))
  return Object.values(out.arms).every(a => a.ok) ? 0 : 1
}

function gitHead() { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() } catch { return null } }

// ------------------------------------------------------------- campaign

// Stricter than QA_15's foreignHeadless: the executable itself must be a
// Chrome/Chromium binary (shells or scripts whose text mentions Chrome and
// --headless do not count). Processes started by this one are excluded.
const SHELLS = new Set(['zsh', 'bash', 'sh', 'node', 'pgrep', 'grep', 'python3', 'ps'])
export function foreignChrome(psOutput, self) {
  const rows = psOutput.trim().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map(m => ({ pid: +m[1], ppid: +m[2], cmd: m[3] }))
  const parent = new Map(rows.map(r => [r.pid, r.ppid]))
  const mine = pid => { for (let p = pid, i = 0; p > 1 && i < 64; p = parent.get(p), i++) if (p === self) return true; return false }
  const chrome = cmd => {
    if (SHELLS.has(cmd.split(/\s/)[0].split('/').pop())) return false
    const exe = cmd.split(' --')[0]
    return /chrom(e|ium)/i.test(exe) && /\s--headless\b/.test(cmd)
  }
  return rows.filter(r => chrome(r.cmd) && !mine(r.pid)).length
}

function otherBrowsers() {
  try { return foreignChrome(execFileSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 }), process.pid) } catch { return -1 }
}
const pause = ms => new Promise(r => setTimeout(r, ms))
async function waitForGpu() {
  const t0 = Date.now(), max = Number(process.env.MIP_WAIT_MAX || 3600) * 1000
  while (otherBrowsers() > 0 && Date.now() - t0 < max) await pause(15000)
  return Math.round((Date.now() - t0) / 1000)
}

async function replayRun(dist, out, extra) {
  const { replay } = await import('./fountain-drift.mjs')
  return replay({ ...process.env, FOUNTAIN_POSES: process.env.MIP_POSE || 'wet-Catedral', FOUNTAIN_RENDERERS: 'WebGL 2', ...extra, FOUNTAIN_DIST: dist, FOUNTAIN_DIR: out })
}

async function campaign(names, dir) {
  const built = await buildAll(names, dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(built, null, 2) + '\n')
  const batches = Number(process.env.MIP_BATCHES || 6), prefix = process.env.MIP_PREFIX || 'c'
  const schedulePath = join(dir, 'schedule.json')
  const schedule = existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : []
  for (let b = 0; b < batches; b++) {
    const order = rotation(names, b)
    for (const [position, n] of order.entries()) {
      const tag = `${prefix}${b + 1}__${n}`
      const waitedSeconds = await waitForGpu()
      const entry = { batch: `${prefix}${b + 1}`, position: position + 1, variant: n, run: tag, entry: built.builds[n].entry, waitedSeconds, otherAtStart: otherBrowsers(), start: new Date().toISOString() }
      console.log(`== ${tag} (${position + 1}/${order.length})${waitedSeconds ? ` after waiting ${waitedSeconds}s` : ''}`)
      const samples = []
      const timer = setInterval(() => samples.push(otherBrowsers()), 5000)
      try {
        const r = await replayRun(built.builds[n].dist, join(dir, 'runs', tag), { FOUNTAIN_LAUNCHES: process.env.MIP_LAUNCHES || '3', FOUNTAIN_REPEATS: process.env.MIP_REPEATS || '48' })
        Object.assign(entry, { exit: r.ok ? 0 : 1, errors: r.errors?.length ?? 0, varied: r.varied ?? [] })
      } catch (e) {
        Object.assign(entry, { exit: 2, errors: 1, failure: String(e?.stack || e) })
      }
      clearInterval(timer)
      Object.assign(entry, { overlapSamples: samples.filter(x => x > 0).length, samples: samples.length, end: new Date().toISOString() })
      schedule.push(entry)
      await writeFile(schedulePath, JSON.stringify(schedule, null, 2) + '\n')
    }
  }
  return campaignExit(schedule)
}

async function detail(names, dir) {
  const built = await buildAll(names, dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(built, null, 2) + '\n')
  let ok = true
  for (const n of names) {
    const r = await replayRun(built.builds[n].dist, join(dir, 'runs', n), { FOUNTAIN_POSES: process.env.MIP_POSES || 'wet-Catedral,wet-Pileta', FOUNTAIN_LAUNCHES: '1', FOUNTAIN_REPEATS: process.env.MIP_REPEATS || '4' })
    ok &&= r.ok
  }
  return ok ? 0 : 1
}

// ------------------------------------------------------------- analysis

const imageName = (key, hash) => `${key.replace(' ', '').replace(/ /g, '-')}-${hash.slice(0, 12)}.png`

async function readReports(root) {
  const reports = {}
  if (!existsSync(root)) return reports
  for (const d of (await readdir(root, { withFileTypes: true })).filter(d => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const f = join(root, d.name, 'report.json')
    if (existsSync(f)) reports[d.name] = JSON.parse(await readFile(f, 'utf8'))
  }
  return reports
}

async function findImage(root, runs, key, hash) {
  for (const r of runs) { const f = join(root, r, 'frames', imageName(key, hash)); if (existsSync(f)) return f }
  return null
}

async function masks(detailDir) {
  const out = {}
  const reports = await readReports(join(detailDir, 'runs'))
  if (!reports.control || !reports['no-veil']) return out
  for (const key of Object.keys(reports.control.poses)) {
    const c = steady(reports.control.poses[key]), w = steady(reports['no-veil'].poses[key])
    if (!c || !w) continue
    const load = async (run, h) => decodePng(await readFile(join(detailDir, 'runs', run, 'frames', imageName(key, h))))
    out[key] = waterMask(await load('control', c), await load('no-veil', w))
  }
  return out
}

// Runs that overlapped another agent's headless browser, from the schedule.
export function contested(schedule) {
  return new Set((schedule ?? []).filter(s => s.overlapSamples > 0 || s.otherAtStart > 0).map(s => s.run))
}

// Launch- and capture-level Fisher for a vs b from comparison rows.
export function contrast(a, b) {
  return {
    captures: fisher(a.events, a.captures - a.events, b.events, b.captures - b.events),
    launches: fisher(a.launchesWithEvents, a.launches - a.launchesWithEvents, b.launchesWithEvents, b.launches - b.launchesWithEvents),
  }
}

async function analyse(reports, root, mask, plan) {
  const pooled = pool(reports)
  const keys = [...new Set(Object.values(pooled).flatMap(v => v.frames.map(f => `${f.renderer} ${f.pose}`)))]
  const out = { comparisons: {}, contrasts: {}, batches: {}, events: {} }
  for (const key of keys) {
    out.comparisons[key] = compare(pooled, key)
    out.batches[key] = {}
    out.events[key] = {}
    for (const [n, v] of Object.entries(pooled)) {
      const frames = v.frames.filter(f => `${f.renderer} ${f.pose}` === key)
      if (!frames.length) continue
      out.batches[key][n] = perBatch(frames)
      const { reference: ref, events: ev } = events(frames)
      const refFile = await findImage(root, v.batches, key, ref)
      const refImage = refFile && await decodePng(await readFile(refFile))
      const classes = {}
      for (const h of new Set(ev.map(e => e.hash))) {
        const f = await findImage(root, v.batches, key, h)
        if (!f || !refImage) { classes[h] = { class: 'unclassified', missing: true }; continue }
        const c = classify(refImage, await decodePng(await readFile(f)), mask[key] ?? new Set())
        classes[h] = mask[key] ? c : { ...c, class: 'unclassified' }
      }
      out.events[key][n] = { reference: ref, alternatives: classes, events: ev.map(e => ({ ...e, class: classes[e.hash]?.class })) }
      const row = out.comparisons[key][n]
      for (const c of ['water', 'non-water', 'unclassified']) row[c] = ev.filter(e => classes[e.hash]?.class === c).length
    }
    out.contrasts[key] = {}
    for (const { a, b } of plan.contrasts) {
      const x = out.comparisons[key][a], y = out.comparisons[key][b]
      if (x && y) out.contrasts[key][`${a} vs ${b}`] = contrast(x, y)
    }
  }
  return out
}

async function summary(dir, detailDir) {
  const root = join(dir, 'runs')
  const reports = await readReports(root)
  const mask = await masks(detailDir)
  const schedulePath = join(dir, 'schedule.json')
  const schedule = existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : null
  const all = await analyse(reports, root, mask, PLAN)
  const skip = contested(schedule)
  const clean = skip.size ? await analyse(Object.fromEntries(Object.entries(reports).filter(([r]) => !skip.has(r))), root, mask, PLAN) : null
  const out = { generated: new Date().toISOString(), plan: PLAN, runs: Object.keys(reports), schedule, ...all,
    overlapSensitivity: clean && { excluded: [...skip], comparisons: Object.fromEntries(Object.entries(clean.comparisons).map(([k, rows]) => [k, Object.fromEntries(Object.entries(rows).map(([n, x]) => [n, { events: x.events, captures: x.captures, launchesWithEvents: x.launchesWithEvents, launches: x.launches, vsControl: x.vsControl }]))])), contrasts: clean.contrasts } }
  await writeFile(join(dir, 'summary.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.comparisons)) {
    for (const [n, x] of Object.entries(rows)) {
      const pb = Object.values(out.batches[key][n]).map(b => b.events).join(' ')
      console.log(`${key.padEnd(20)} ${n.padEnd(16)} ${x.events}/${x.captures} (water ${x.water}, non-water ${x['non-water']}, unclassified ${x.unclassified}) launches ${x.launchesWithEvents}/${x.launches} batches [${pb}] alt ${x.alternatives.join(',') || '-'} errors ${x.errors} exits ${x.exits.join('')}`)
    }
    for (const [c, p] of Object.entries(out.contrasts[key])) console.log(`  ${c.padEnd(32)} p(launches) ${p.launches.toFixed(4)} p(captures) ${p.captures.toFixed(4)}`)
  }
  if (out.overlapSensitivity) console.log('without contested runs', out.overlapSensitivity.excluded.join(' '), JSON.stringify(out.overlapSensitivity.contrasts))
  return out
}

// Steady image of a short detail run: the hash with most captures (the
// replay's own reference breaks launch ties by first capture).
export function steady(pose) {
  if (!pose) return null
  return [...pose.variants].sort((a, b) => b.captures - a.captures)[0]?.hash ?? pose.reference
}

async function water(detailDir) {
  const reports = await readReports(join(detailDir, 'runs'))
  if (!reports.control || !reports['no-veil']) throw Error('detail runs for control and no-veil required')
  const out = { generated: new Date().toISOString(), detail: detailDir, poses: {}, pairs: {} }
  const loaded = {}
  for (const key of Object.keys(reports.control.poses)) {
    const load = async run => {
      const h = steady(reports[run]?.poses[key])
      return h ? { hash: h, image: await decodePng(await readFile(join(detailDir, 'runs', run, 'frames', imageName(key, h)))), draws: reports[run].frames.find(f => `${f.renderer} ${f.pose}` === key)?.draws, stable: reports[run].poses[key].distinct === 1, distinct: reports[run].poses[key].variants.map(v => `${v.hash.slice(0, 12)}×${v.captures}`) } : null
    }
    const c = await load('control'), w = await load('no-veil')
    if (!c || !w) continue
    loaded[key] = { control: c }
    out.poses[key] = { control: { reference: c.hash, draws: c.draws, stable: c.stable }, withoutVeil: { reference: w.hash, draws: w.draws, stable: w.stable } }
    for (const n of Object.keys(reports)) {
      if (n === 'control' || n === 'no-veil') continue
      const v = await load(n)
      if (!v) continue
      loaded[key][n] = v
      out.poses[key][n] = { reference: v.hash, draws: v.draws, stable: v.stable, distinct: v.distinct, ...waterEffect(c.image, v.image, w.image) }
    }
    // Base-only sampling with and without generation: same pixels expected.
    const a = loaded[key]['gpu-linear'], b = loaded[key]['no-generation']
    if (a && b) out.pairs[`${key}: gpu-linear vs no-generation`] = { identical: a.hash === b.hash, ...waterEffect(b.image, a.image, w.image) }
  }
  await writeFile(join(detailDir, 'water.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.poses)) for (const [n, x] of Object.entries(rows)) if (x.waterPixels !== undefined)
    console.log(`${key.padEnd(20)} ${n.padEnd(16)} ${x.reference.slice(0, 12)} draws ${x.draws} changed ${x.changed} (water ${x.changedOnWater}, off ${x.changedOffWater}) of ${x.waterPixels} water px; gone ${x.waterGone}; veil ${(x.veilContribution * 100).toFixed(1)}% max ${x.maxByChannel}${x.noOp ? ' NO-OP' : ''}`)
  for (const [k, x] of Object.entries(out.pairs)) console.log(k, x.identical ? 'identical' : `differs at ${x.changed} px`)
  return out
}

// ------------------------------------------------------------- CLI

async function main() {
  const [mode = 'summary', ...names] = process.argv.slice(2)
  const dir = resolve(process.env.MIP_DIR || 'qa-output/QA_16')
  const detailDir = resolve(process.env.MIP_DETAIL || 'qa-output/QA_16/detail')
  await mkdir(dir, { recursive: true })
  for (const n of names) if (!VARIANTS[n]) throw Error('Unknown arm ' + n)
  if (mode === 'build') {
    const r = await buildAll(names.length ? names : Object.keys(VARIANTS), dir)
    await writeFile(join(dir, 'builds.json'), JSON.stringify(r, null, 2) + '\n')
    for (const b of Object.values(r.builds)) console.log(b.name.padEnd(16), b.entry, b.transformedSha256.slice(0, 12), b.differsFromControl?.join(' ') ?? (r.controlMatchesDist.equal ? 'control = dist/' : ''))
  } else if (mode === 'inspect') {
    process.exitCode = await inspect(names.length ? names : ARMS, dir)
  } else if (mode === 'chain') {
    const r = chainReport(JSON.parse(await readFile(join(dir, 'inspect.json'), 'utf8')))
    await writeFile(join(dir, 'chain.json'), JSON.stringify(r, null, 2) + '\n')
    console.log('cpu vs gpu', r.cpuVsGpu.map(l => `${l.width}x${l.height} ${l.texelsDiffering}/${l.of} max ${l.max}`).join(' | '))
    for (const [k, v] of Object.entries(r.stepRules)) console.log(k.padEnd(9), v.map(l => `${l.texelsDiffering}/${l.of}`).join(' '))
    console.log('level 1 gpu - cpu', JSON.stringify(r.level1))
  } else if (mode === 'plan') {
    await writeFile(join(dir, 'plan.json'), JSON.stringify({ written: new Date().toISOString(), commit: gitHead(), arms: ARMS, ...PLAN }, null, 2) + '\n')
  } else if (mode === 'campaign') {
    process.exitCode = await campaign(names.length ? names : ARMS, dir)
  } else if (mode === 'detail') {
    await mkdir(detailDir, { recursive: true })
    process.exitCode = await detail(names.length ? names : Object.keys(VARIANTS), detailDir)
  } else if (mode === 'summary') {
    await summary(dir, detailDir)
  } else if (mode === 'water') {
    await water(detailDir)
  } else throw Error('Unknown mode ' + mode)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
