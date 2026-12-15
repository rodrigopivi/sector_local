// Veil LOD limit for the falling-water veil (QA_17). Diagnostics only:
// production source, configuration, earlier tools and dist/ are never written.
//
//   node tools/fountain-lod.mjs build                 production build (= dist/) and one instrumented copy per arm
//   node tools/fountain-lod.mjs inspect [arm ...]     draw-time sampler state, level bytes and a textureLod probe per arm
//   node tools/fountain-lod.mjs plan                  write the predeclared analysis (LOD_DIR/plan.json)
//   node tools/fountain-lod.mjs campaign [arm ...]    interleaved batches, replayed with tools/fountain-drift.mjs
//   node tools/fountain-lod.mjs detail [arm ...]      short replays per pose: production, arms and no-veil
//   node tools/fountain-lod.mjs summary               analysis of saved reports, no browser
//   node tools/fountain-lod.mjs water                 water detail kept and lost per arm, plus matched crops
//
// Every arm serves the same production bundle. The only difference is one
// classic <script> placed first in <head> of index.html: lodHook(mode). It
// wraps the WebGL 2 context, finds the veil texture (64×256 RGBA8, nine
// storage levels, level-0 upload with the pinned FNV-1a hash) and, right
// after three's generateMipmap on that texture, issues the same two calls in
// every arm with arm-specific values:
//   control    MIN_FILTER = three's value (LINEAR_MIPMAP_LINEAR), MAX_LOD = 1000 (GL default)
//   lod-0-1    MIN_FILTER = three's value,                       MAX_LOD = 1
//   base-only  MIN_FILTER = LINEAR,                              MAX_LOD = 1000
// The GPU-generated chain is therefore the same in all three arms. Before
// every draw that samples the veil (by shadowed bindings and sampler
// uniforms) the hook checks the expected state; on a sample of those draws it
// queries the real GL state (bound texture identity, sampler object, filters,
// LOD range, levels, sampler uniform). Any mismatch is a console error,
// which tools/fountain-drift.mjs records as a page error. A plain-data
// summary rides on window.__gpu.lod, which the replay copies into each
// page's marks.
//
// three r180's WebGL fallback never calls TEXTURE_MIN_LOD / TEXTURE_MAX_LOD
// and uses no sampler objects (WebGLBackend.createSampler is empty), so the
// override is not reset by the renderer; the hook still counts any later
// parameter writes on the target.
import { build, preview } from 'vite'
import { chromium } from 'playwright-core'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { decodePng } from './capture.mjs'
import { pool, compare, events, fisher, sameFiles, deltas } from './fountain-layers.mjs'
import { rotation, campaignExit, perBatch, classify, waterEffect, waterMask } from './fountain-veil.mjs'
import { buildVariant as qa16Variant, foreignChrome, contested, contrast, steady, compareLevels } from './fountain-mipmaps.mjs'

export const ARMS = ['control', 'lod-0-1', 'base-only']
// Level-0 upload of the veil texture as recorded by QA_16 inspect (FNV-1a).
export const VEIL = { width: 64, height: 256, levels: 9, internalFormat: 0x8058, level0Hash: '3ca90ac1' }
export const GLC = {
  TEXTURE_2D: 0x0de1, TEXTURE0: 0x84c0, ACTIVE_TEXTURE: 0x84e0, TEXTURE_BINDING_2D: 0x8069, SAMPLER_BINDING: 0x8919, CURRENT_PROGRAM: 0x8b8d,
  ACTIVE_UNIFORMS: 0x8b86, SAMPLER_2D: 0x8b5e, MIN_FILTER: 0x2801, MAG_FILTER: 0x2800, MIN_LOD: 0x813a, MAX_LOD: 0x813b, BASE_LEVEL: 0x813c,
  MAX_LEVEL: 0x813d, IMMUTABLE_LEVELS: 0x82df, LINEAR: 0x2601, LINEAR_MIPMAP_LINEAR: 0x2703,
}
// The two parameters each arm writes after generation (null: three's own value).
export const MODES = {
  control: { min: null, maxLod: 1000 },
  'lod-0-1': { min: null, maxLod: 1 },
  'base-only': { min: GLC.LINEAR, maxLod: 1000 },
}
// Effective state expected at every veil draw.
export const EXPECT = {
  control: { min: GLC.LINEAR_MIPMAP_LINEAR, mag: GLC.LINEAR, minLod: -1000, maxLod: 1000, base: 0, maxLevel: 1000, immutableLevels: 9, sampler: null, bound: true },
  'lod-0-1': { min: GLC.LINEAR_MIPMAP_LINEAR, mag: GLC.LINEAR, minLod: -1000, maxLod: 1, base: 0, maxLevel: 1000, immutableLevels: 9, sampler: null, bound: true },
  'base-only': { min: GLC.LINEAR, mag: GLC.LINEAR, minLod: -1000, maxLod: 1000, base: 0, maxLevel: 1000, immutableLevels: 9, sampler: null, bound: true },
}
// Real-state queries on veil draws 1..FIRST and every EVERY-th after that.
export const SAMPLE = { first: 4, every: 32 }

// In-page hook. Self-contained: serialized into index.html, and run offline
// by the tests against a fake context. Only plain data is stored on host.lod.
export function lodHook(MODE, OPT) {
  const { VEIL, GLC, MODES, EXPECT, SAMPLE } = OPT
  const set = MODES[MODE], want = EXPECT[MODE]
  const P = (OPT.proto || globalThis.WebGL2RenderingContext.prototype)
  const host = OPT.host || (globalThis.window ? (window.__gpu ??= {}) : {})
  const lod = host.lod = { mode: MODE, candidates: 0, targets: 0, level0Hash: null, generated: 0, applied: [], threeMin: null, laterParams: [], samplerBinds: 0,
    draws: 0, veilDraws: 0, boundNotSampled: 0, checks: 0, last: null, failures: [] }
  const orig = {}
  for (const k of ['activeTexture', 'bindTexture', 'bindSampler', 'texStorage2D', 'texSubImage2D', 'generateMipmap', 'texParameteri', 'texParameterf', 'useProgram', 'getUniformLocation', 'uniform1i']) orig[k] = P[k]
  let unit = GLC.TEXTURE0, program = null, target = null, glRef = null
  const bound = new Map(), samplers = new Map(), candidates = new Set()
  const locs = new WeakMap(), samplerValues = new WeakMap(), samplerNames = new WeakMap()
  const seen = new Set()
  const fail = msg => {
    if (lod.failures.length < 20) lod.failures.push(msg)
    if (!seen.has(msg)) { seen.add(msg); (OPT.error || console.error)('QA_17 LOD: ' + msg) }
  }
  const fnv = view => {
    const b = new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
    let h = 0x811c9dc5
    for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0
    return h.toString(16).padStart(8, '0')
  }
  const current = () => bound.get(unit) ?? null
  P.activeTexture = function (u) { unit = u; return orig.activeTexture.call(this, u) }
  P.bindTexture = function (t, tex) { if (t === GLC.TEXTURE_2D) bound.set(unit, tex); return orig.bindTexture.call(this, t, tex) }
  P.bindSampler = function (u, s) { lod.samplerBinds++; samplers.set(GLC.TEXTURE0 + u, s); return orig.bindSampler.call(this, u, s) }
  P.useProgram = function (p) { program = p; return orig.useProgram.call(this, p) }
  P.getUniformLocation = function (p, name) { const l = orig.getUniformLocation.call(this, p, name); if (l) locs.set(l, { program: p, name }); return l }
  P.uniform1i = function (l, v) {
    const info = l && locs.get(l)
    if (info) { const m = samplerValues.get(info.program) ?? new Map(); m.set(info.name, v); samplerValues.set(info.program, m) }
    return orig.uniform1i.call(this, l, v)
  }
  P.texStorage2D = function (t, levels, format, w, h) {
    const r = orig.texStorage2D.call(this, t, levels, format, w, h)
    if (t === GLC.TEXTURE_2D && w === VEIL.width && h === VEIL.height) { const tex = current(); if (tex) { candidates.add(tex); lod.candidates = candidates.size; if (levels !== VEIL.levels || format !== VEIL.internalFormat) fail(`candidate storage ${levels} levels format ${format}`) } }
    return r
  }
  P.texSubImage2D = function (...a) {
    const r = orig.texSubImage2D.apply(this, a)
    const tex = current()
    if (a[0] === GLC.TEXTURE_2D && a[1] === 0 && tex && candidates.has(tex) && ArrayBuffer.isView(a[8])) {
      const h = fnv(a[8])
      if (h === VEIL.level0Hash) {
        if (target && target !== tex) fail('second texture matched the veil')
        if (target !== tex) lod.targets++
        target = tex; glRef = this; lod.level0Hash = h
      }
    }
    return r
  }
  // three sets MIN_FILTER before texStorage2D, so filters are shadowed per texture.
  const minOf = new WeakMap()
  P.texParameteri = function (t, p, v) {
    const tex = current()
    if (t === GLC.TEXTURE_2D && tex && p === GLC.MIN_FILTER) minOf.set(tex, v)
    if (t === GLC.TEXTURE_2D && target && tex === target && lod.applied.length) lod.laterParams.push({ p, v })
    return orig.texParameteri.call(this, t, p, v)
  }
  P.texParameterf = function (t, p, v) {
    if (t === GLC.TEXTURE_2D && target && current() === target && lod.applied.length) lod.laterParams.push({ p, v })
    return orig.texParameterf.call(this, t, p, v)
  }
  // After three's generateMipmap on the veil: the same two writes in every arm.
  P.generateMipmap = function (t) {
    const r = orig.generateMipmap.call(this, t)
    if (t === GLC.TEXTURE_2D && target && current() === target) {
      lod.generated++
      if (lod.threeMin === null) lod.threeMin = minOf.get(target) ?? null
      const min = set.min ?? lod.threeMin
      orig.texParameteri.call(this, GLC.TEXTURE_2D, GLC.MIN_FILTER, min)
      orig.texParameterf.call(this, GLC.TEXTURE_2D, GLC.MAX_LOD, set.maxLod)
      lod.applied.push({ min, maxLod: set.maxLod, afterGeneration: lod.generated })
      if (lod.threeMin !== GLC.LINEAR_MIPMAP_LINEAR) fail(`three set MIN_FILTER ${lod.threeMin}, expected LINEAR_MIPMAP_LINEAR`)
    }
    return r
  }
  // Which units does the current program sample (sampler uniforms)?
  const sampled = gl => {
    if (!program) return []
    let names = samplerNames.get(program)
    if (!names) {
      names = []
      const n = gl.getProgramParameter(program, GLC.ACTIVE_UNIFORMS)
      for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(program, i); if (u && u.type === GLC.SAMPLER_2D) names.push(u.name) }
      samplerNames.set(program, names)
    }
    const vals = samplerValues.get(program)
    return names.map(name => ({ name, unit: GLC.TEXTURE0 + (vals?.get(name) ?? 0) }))
  }
  const real = (gl, units) => {
    const active = gl.getParameter(GLC.ACTIVE_TEXTURE)
    const out = []
    for (const { name, unit: u } of units) {
      orig.activeTexture.call(gl, u)
      const s = {
        unit: u - GLC.TEXTURE0, uniform: name, bound: gl.getParameter(GLC.TEXTURE_BINDING_2D) === target, sampler: gl.getParameter(GLC.SAMPLER_BINDING),
        min: gl.getTexParameter(GLC.TEXTURE_2D, GLC.MIN_FILTER), mag: gl.getTexParameter(GLC.TEXTURE_2D, GLC.MAG_FILTER),
        minLod: gl.getTexParameter(GLC.TEXTURE_2D, GLC.MIN_LOD), maxLod: gl.getTexParameter(GLC.TEXTURE_2D, GLC.MAX_LOD),
        base: gl.getTexParameter(GLC.TEXTURE_2D, GLC.BASE_LEVEL), maxLevel: gl.getTexParameter(GLC.TEXTURE_2D, GLC.MAX_LEVEL),
        immutableLevels: gl.getTexParameter(GLC.TEXTURE_2D, GLC.IMMUTABLE_LEVELS),
      }
      const realUnit = gl.getUniform(program, gl.getUniformLocation(program, name))
      if (realUnit !== u - GLC.TEXTURE0) fail(`sampler uniform ${name} is ${realUnit}, shadow ${u - GLC.TEXTURE0}`)
      out.push(s)
    }
    orig.activeTexture.call(gl, active)
    return out
  }
  const check = gl => {
    lod.draws++
    if (!target) return
    const on = [...bound].filter(([, t]) => t === target).map(([u]) => u)
    if (!on.length) return
    const units = sampled(gl).filter(s => on.includes(s.unit))
    if (!units.length) { lod.boundNotSampled++; return }
    lod.veilDraws++
    if (!lod.applied.length) fail('veil sampled before the override')
    for (const s of units) if (samplers.get(s.unit)) fail(`sampler object bound on unit ${s.unit - GLC.TEXTURE0}`)
    if (lod.veilDraws <= SAMPLE.first || lod.veilDraws % SAMPLE.every === 0) {
      lod.checks++
      for (const s of real(gl, units)) {
        lod.last = { ...s, veilDraw: lod.veilDraws }
        for (const [k, v] of Object.entries(want)) if (s[k] !== v) fail(`draw ${lod.veilDraws}: ${k} ${s[k]}, expected ${v}`)
      }
    }
  }
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const f = P[k]
    if (f) P[k] = function (...a) { check(this); return f.apply(this, a) }
  }
  // For inspect only: the target and its context (not plain data, so not on host).
  const expose = { get: () => ({ gl: glRef, tex: target }) }
  if (globalThis.window) Object.defineProperty(window, '__lodTarget', { value: expose.get })
  return expose
}

export const OPTIONS = { VEIL, GLC, MODES, EXPECT, SAMPLE }
export const hookSource = mode => {
  if (!MODES[mode]) throw Error('Unknown arm ' + mode)
  return `(${lodHook.toString()})(${JSON.stringify(mode)},${JSON.stringify(OPTIONS)})`
}
export const hookTag = mode => `<script data-qa17="${mode}">${hookSource(mode)}</script>`

// Place the hook first in <head>, before the module entry and any other script.
export function inject(html, mode) {
  if ((html.match(/<head>/g) ?? []).length !== 1) throw Error('expected exactly one <head>')
  if (html.includes('data-qa17=')) throw Error('already instrumented')
  return html.replace('<head>', '<head>' + hookTag(mode))
}
// Inverse, for build checks: the injected file minus the tag is the original.
export function strip(html) {
  return html.replace(/<script data-qa17="[^"]*">[\s\S]*?<\/script>/, '')
}

// ------------------------------------------------------------- builds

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

// Arm builds differ from production in index.html only, and only by the tag.
export function checkArms(production, dist, arms) {
  const p = sameFiles(production.files, dist)
  if (!p.equal) throw Error('production build differs from dist/: ' + p.differ.join(', '))
  for (const [n, a] of Object.entries(arms)) {
    const d = sameFiles(production.files, a.files).differ
    if (d.length !== 1 || d[0] !== 'index.html') throw Error(`${n}: differs from production in ${d.join(', ') || 'nothing'}`)
    if (!a.stripMatches) throw Error(`${n}: index.html minus the hook is not the production index.html`)
  }
  return { productionMatchesDist: p }
}

async function instrumented(from, to, mode) {
  await rm(to, { recursive: true, force: true })
  await cp(from, to, { recursive: true })
  const html = await readFile(join(from, 'index.html'), 'utf8')
  const out = inject(html, mode)
  await writeFile(join(to, 'index.html'), out)
  return { mode, dist: to, hookSha256: sha(hookSource(mode)), stripMatches: strip(out) === html, files: await fileHashes(to) }
}

export async function buildAll(dir) {
  if (!existsSync('dist/index.html')) throw Error('Run npm run build first: the production build is checked against dist/')
  const prodDir = resolve(dir, 'builds', 'production')
  await build({ root: process.cwd(), logLevel: 'error', build: { outDir: prodDir, emptyOutDir: true } })
  const production = { dist: prodDir, files: await fileHashes(prodDir) }
  const arms = {}
  for (const n of ARMS) arms[n] = await instrumented(prodDir, resolve(dir, 'builds', n), n)
  const checks = checkArms(production, await fileHashes('dist'), arms)
  // Attribution only: QA_16's no-veil source variant, with the control hook.
  const nv = await qa16Variant('no-veil', dir)
  const html = await readFile(join(nv.dist, 'index.html'), 'utf8')
  await writeFile(join(nv.dist, 'index.html'), inject(html, 'control'))
  const noVeil = { dist: nv.dist, substitutions: nv.substitutions, hookSha256: sha(hookSource('control')), files: await fileHashes(nv.dist) }
  return { production, arms, noVeil, ...checks, commit: gitHead() }
}

function gitHead() { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() } catch { return null } }

// ------------------------------------------------------------- inspect

// Bilinear sample of one RGBA8 level at (u, v) with the given wraps; GL
// texel-centre convention. Used to name the level a textureLod probe hit.
export function bilinear(level, u, v, wrapS, wrapT) {
  const { width: w, height: h, data } = level
  const wrap = (i, n, mode) => mode === 0x2901 ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i))
  const x = u * w - 0.5, y = v * h - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
  const px = (i, j) => (wrap(j, h, wrapT) * w + wrap(i, w, wrapS)) * 4
  const out = [0, 0, 0, 0]
  const a = px(x0, y0), b = px(x0 + 1, y0), c = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1)
  for (let k = 0; k < 4; k++) out[k] = (data[a + k] * (1 - fx) + data[b + k] * fx) * (1 - fy) + (data[c + k] * (1 - fx) + data[d + k] * fx) * fy
  return out
}

// Probe output (width×height, fragment centres = level-0 texel centres)
// against a bilinear sample of every level: the best-matching level.
export function probeLevel(probe, levels, wrapS, wrapT) {
  const errs = levels.map(l => {
    let max = 0, sum = 0
    for (let y = 0; y < probe.height; y++) for (let x = 0; x < probe.width; x++) {
      const s = bilinear(l, (x + 0.5) / probe.width, (y + 0.5) / probe.height, wrapS, wrapT)
      for (let c = 0; c < 4; c++) { const e = Math.abs(probe.data[(y * probe.width + x) * 4 + c] - s[c]); max = Math.max(max, e); sum += e }
    }
    return { level: l.level, max: Math.round(max * 100) / 100, mean: sum / (probe.width * probe.height * 4) }
  })
  // Levels can be indistinguishable (the 1×2 and 1×1 tails); all best fits are kept.
  const best = [...errs].sort((a, b) => a.mean - b.mean)[0]
  const tied = errs.filter(e => e.mean - best.mean < 1e-9).map(e => e.level)
  return { level: best.level, tied, max: best.max, mean: best.mean, errors: errs }
}

// Expected level for textureLod(veil, uv, lod) per arm.
export function expectedLevel(arm, lod, levels = 9) {
  if (arm === 'base-only') return 0
  return Math.min(lod, arm === 'lod-0-1' ? 1 : levels - 1)
}
export const PROBE_LODS = [0, 1, 2, 4, 8]

// Runs in the page: state of the target, every level read back through a
// framebuffer, and textureLod probes at PROBE_LODS rendered offscreen with
// the target's own state. GL state touched here is saved and restored.
function pageInspect(lods) {
  const { gl, tex } = window.__lodTarget()
  if (!gl || !tex) return { found: false }
  const fnv = b => { let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; return h.toString(16).padStart(8, '0') }
  const b64 = px => { let s = ''; for (let i = 0; i < px.length; i++) s += String.fromCharCode(px[i]); return btoa(s) }
  const save = {
    read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), pack: gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING),
    active: gl.getParameter(gl.ACTIVE_TEXTURE), rb: gl.getParameter(gl.RENDERBUFFER_BINDING), program: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING), viewport: gl.getParameter(gl.VIEWPORT),
    mask: gl.getParameter(gl.COLOR_WRITEMASK), enabled: Object.fromEntries(['BLEND', 'DEPTH_TEST', 'CULL_FACE', 'SCISSOR_TEST', 'STENCIL_TEST', 'RASTERIZER_DISCARD', 'SAMPLE_ALPHA_TO_COVERAGE'].map(k => [k, gl.isEnabled(gl[k])])),
  }
  gl.activeTexture(gl.TEXTURE0)
  const unit0 = gl.getParameter(gl.TEXTURE_BINDING_2D), sampler0 = gl.getParameter(gl.SAMPLER_BINDING)
  if (sampler0) gl.bindSampler(0, null)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  const q = p => gl.getTexParameter(gl.TEXTURE_2D, p)
  const state = { min: q(gl.TEXTURE_MIN_FILTER), mag: q(gl.TEXTURE_MAG_FILTER), wrapS: q(gl.TEXTURE_WRAP_S), wrapT: q(gl.TEXTURE_WRAP_T), minLod: q(gl.TEXTURE_MIN_LOD), maxLod: q(gl.TEXTURE_MAX_LOD), base: q(gl.TEXTURE_BASE_LEVEL), maxLevel: q(gl.TEXTURE_MAX_LEVEL), immutableLevels: q(gl.TEXTURE_IMMUTABLE_LEVELS) }
  const W = 64, H = 256
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  const levels = []
  for (let level = 0; level < state.immutableLevels; level++) {
    const w = Math.max(1, W >> level), h = Math.max(1, H >> level)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, level)
    const px = new Uint8Array(w * h * 4)
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
    if (complete) gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
    levels.push({ level, width: w, height: h, complete, hash: fnv(px), base64: b64(px) })
  }
  // Probe: fragment (x, y) samples textureLod(t, level-0 texel centre, lod).
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram()
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}'))
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform highp sampler2D t;uniform float lod;out vec4 o;void main(){o=textureLod(t,gl_FragCoord.xy/vec2(64.0,256.0),lod);}'))
  gl.linkProgram(prog)
  const linked = gl.getProgramParameter(prog, gl.LINK_STATUS)
  // A renderbuffer, so the hook never sees a second 64×256 texture.
  const target = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, target)
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, H)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, target)
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.useProgram(prog)
  gl.uniform1i(gl.getUniformLocation(prog, 't'), 0)
  gl.viewport(0, 0, W, H)
  gl.colorMask(true, true, true, true)
  for (const k of Object.keys(save.enabled)) gl.disable(gl[k])
  const probes = []
  for (const lod of lods) {
    gl.uniform1f(gl.getUniformLocation(prog, 'lod'), lod)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const px = new Uint8Array(W * H * 4)
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px)
    probes.push({ lod, width: W, height: H, hash: fnv(px), base64: b64(px) })
  }
  const after = { min: q(gl.TEXTURE_MIN_FILTER), maxLod: q(gl.TEXTURE_MAX_LOD) }
  // Restore.
  gl.useProgram(save.program); gl.bindVertexArray(save.vao); gl.deleteVertexArray(vao); gl.deleteProgram(prog); gl.bindRenderbuffer(gl.RENDERBUFFER, save.rb); gl.deleteRenderbuffer(target)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, save.read); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, save.draw); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, save.pack)
  gl.viewport(...save.viewport); gl.colorMask(...save.mask)
  for (const [k, on] of Object.entries(save.enabled)) on ? gl.enable(gl[k]) : gl.disable(gl[k])
  gl.bindTexture(gl.TEXTURE_2D, unit0); if (sampler0) gl.bindSampler(0, sampler0); gl.activeTexture(save.active)
  return { found: true, state, after, linked, levels, probes, glError: gl.getError(), lod: JSON.parse(JSON.stringify(window.__gpu.lod)) }
}

function pageFreeze() {
  Object.defineProperty(navigator, 'gpu', { value: undefined })
  let s = 419
  Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  const raf = requestAnimationFrame.bind(window)
  window.paint = () => new Promise(r => raf(() => r()))
  window.__gpu = { submits: 0, draws: 0 }
}

const decode = b64 => Uint8Array.from(Buffer.from(b64, 'base64'))

async function inspectArm(url, view) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const tab = await context.newPage()
    const errors = []
    tab.on('pageerror', e => errors.push(e.message))
    tab.on('console', m => { if (m.type() === 'error' || /GL_INVALID|CONTEXT_LOST/i.test(m.text())) errors.push(m.text()) })
    await tab.addInitScript(pageFreeze)
    await tab.goto(url + '?rainAudit')
    await tab.waitForSelector('canvas[data-backend]', { timeout: 120000 })
    const backend = await tab.locator('canvas').getAttribute('data-backend')
    await tab.locator('.lighting button').filter({ hasText: 'Noche' }).evaluate(b => b.click())
    await tab.locator('.weather').evaluate(b => b.click())
    await tab.waitForFunction(() => document.querySelector('.weather').getAttribute('aria-pressed') === 'true', null, { timeout: 30000 })
    await tab.selectOption('select', { label: view }, { force: true })
    await tab.evaluate(async () => { for (let i = 0; i < 40; i++) await window.paint() })
    const r = await tab.evaluate(pageInspect, PROBE_LODS)
    // Paint again after the probe: the restored state must still pass the draw checks.
    await tab.evaluate(async () => { for (let i = 0; i < 40; i++) await window.paint() })
    const lodAfter = await tab.evaluate(() => JSON.parse(JSON.stringify(window.__gpu.lod)))
    return { backend, errors, lodAfter, ...r }
  } finally { await browser.close() }
}

// What a page inspection says the arm effectively did, and what is wrong.
export function verifyArm(arm, r) {
  const problems = []
  const want = EXPECT[arm]
  if (!r.found) return { problems: ['veil target not found'] }
  const lod = r.lodAfter ?? r.lod
  if (r.backend !== 'WebGL 2') problems.push('backend ' + r.backend)
  if (lod.targets !== 1) problems.push(`targets ${lod.targets}`)
  if (lod.level0Hash !== VEIL.level0Hash) problems.push('level-0 hash ' + lod.level0Hash)
  if (lod.generated !== 1 || lod.applied.length !== 1) problems.push(`generated ${lod.generated}, overrides ${lod.applied.length}`)
  if (lod.laterParams.length) problems.push('later parameter writes ' + JSON.stringify(lod.laterParams))
  if (lod.samplerBinds) problems.push('sampler binds ' + lod.samplerBinds)
  if (!lod.veilDraws || !lod.checks) problems.push(`veil draws ${lod.veilDraws}, real checks ${lod.checks}`)
  if (lod.failures.length) problems.push(...lod.failures.map(f => 'hook: ' + f))
  for (const k of ['min', 'mag', 'minLod', 'maxLod', 'base', 'maxLevel', 'immutableLevels']) if (r.state[k] !== want[k]) problems.push(`state ${k} ${r.state[k]}, expected ${want[k]}`)
  for (const k of ['min', 'mag', 'minLod', 'maxLod', 'base', 'maxLevel', 'immutableLevels', 'sampler', 'bound']) if (lod.last?.[k] !== want[k]) problems.push(`draw-time ${k} ${lod.last?.[k]}, expected ${want[k]}`)
  if (r.after.min !== r.state.min || r.after.maxLod !== r.state.maxLod) problems.push('probe changed the target state')
  if (r.levels.some(l => !l.complete)) problems.push('incomplete level read')
  if (!r.linked) problems.push('probe program did not link')
  if (r.glError) problems.push('glError ' + r.glError)
  if (r.errors.length) problems.push(...r.errors.map(e => 'page: ' + e))
  const levels = r.levels.map(l => ({ level: l.level, width: l.width, height: l.height, data: decode(l.base64) }))
  const probes = r.probes.map(p => {
    const fit = probeLevel({ width: p.width, height: p.height, data: decode(p.base64) }, levels, r.state.wrapS, r.state.wrapT)
    const expected = expectedLevel(arm, p.lod)
    const ok = fit.tied.includes(expected) && fit.max <= 2
    if (!ok) problems.push(`textureLod ${p.lod}: level ${fit.tied.join('/')} (max error ${fit.max}), expected ${expected}`)
    return { lod: p.lod, hash: p.hash, level: fit.tied.length > 1 ? fit.tied : fit.level, expected, maxError: fit.max, meanError: Math.round(fit.mean * 1000) / 1000, ok, errorsByLevel: fit.errors.map(e => e.max) }
  })
  return { problems, probes, levels }
}

async function inspect(names, dir) {
  const built = await buildAll(dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(summaryOfBuilds(built), null, 2) + '\n')
  const out = { generated: new Date().toISOString(), commit: gitHead(), arms: {}, levels: {} }
  const chains = {}
  for (const view of ['Catedral', 'Pileta']) for (const n of names) {
    const server = await preview({ root: process.cwd(), logLevel: 'error', build: { outDir: built.arms[n].dist }, preview: { host: '127.0.0.1', port: 0 } })
    try {
      const r = await inspectArm(`http://127.0.0.1:${server.httpServer.address().port}/`, view)
      const v = verifyArm(n, r)
      const key = `${n} ${view}`
      if (v.levels) chains[key] = v.levels
      out.arms[key] = { backend: r.backend, state: r.state, lodAtInspect: r.lod, lodAfterProbe: r.lodAfter, levelHashes: r.levels?.map(l => `${l.width}x${l.height}:${l.hash}`), probes: v.probes, problems: v.problems, ok: !v.problems.length }
      console.log(`${key.padEnd(20)} ${r.backend} min ${r.state?.min} maxLod ${r.state?.maxLod} veilDraws ${r.lodAfter?.veilDraws} checks ${r.lodAfter?.checks} probes ${v.probes?.map(p => `${p.lod}→${[p.level].flat().join('/')}`).join(' ')} ${v.problems.length ? 'PROBLEMS ' + v.problems.join('; ') : 'ok'}`)
    } finally { await server.close() }
  }
  // Identical GPU chains across arms (and views).
  const keys = Object.keys(chains), first = chains[keys[0]]
  for (const k of keys) out.levels[`${k} vs ${keys[0]}`] = compareLevels(chains[k], first).map(l => l.texelsDiffering)
  const identical = keys.every(k => chains[k].every((l, i) => Buffer.compare(Buffer.from(l.data), Buffer.from(first[i].data)) === 0))
  out.identicalChains = identical
  if (first) out.gpuLevels = first.map(l => ({ width: l.width, height: l.height, base64: Buffer.from(l.data).toString('base64') }))
  await writeFile(join(dir, 'inspect.json'), JSON.stringify(out, null, 2) + '\n')
  console.log('identical chains across arms and views:', identical)
  return identical && Object.values(out.arms).every(a => a.ok) ? 0 : 1
}

function summaryOfBuilds(b) {
  return { commit: b.commit, productionMatchesDist: b.productionMatchesDist, production: { dist: relative(process.cwd(), b.production.dist), files: b.production.files },
    arms: Object.fromEntries(Object.entries(b.arms).map(([n, a]) => [n, { mode: a.mode, hookSha256: a.hookSha256, stripMatches: a.stripMatches, indexHtml: a.files['index.html'], differsFromProduction: ['index.html'] }])),
    noVeil: { substitutions: b.noVeil.substitutions, hookSha256: b.noVeil.hookSha256, files: b.noVeil.files } }
}

// ------------------------------------------------------------- plan

// Smallest number of control launches with events, against none in the
// limited arm, that reaches p < alpha at n launches per arm.
export function minimumDetectable(n, alpha = 0.05) {
  for (let k = 1; k <= n; k++) if (fisher(0, n, k, n - k) < alpha) return k
  return null
}

const LAUNCHES = 18 * 3
export const PLAN = {
  arms: ARMS,
  design: 'Rainy Catedral, WebGL 2 (three WebGPURenderer fallback). 18 batches; each batch runs every arm once, order by rotation() (Latin square over three arms, reversed on alternate cycles). Each run: 3 fresh Chrome launches × 48 captures. 54 launches and 2,592 captures per arm, 7,776 in total. Fixed in advance: no early stopping, no retries, no batch dropped.',
  instrumentation: 'Same production bundle in every arm. One injected hook (lodHook) in every arm, including the control; after generateMipmap on the veil it writes MIN_FILTER and MAX_LOD with the arm values (control: three\'s value and 1000; lod-0-1: three\'s value and 1; base-only: LINEAR and 1000). Real draw-time state on veil draws 1–4 and every 32nd.',
  primary: { contrast: 'lod-0-1 vs control', level: 'launch (launches with any capture off the arm reference)', test: 'Fisher exact, two-sided', alpha: 0.05 },
  secondary: [{ contrast: 'base-only vs control', level: 'launch', test: 'Fisher exact, two-sided', alpha: 0.05, role: 'benchmark' }, { contrast: 'lod-0-1 vs base-only', level: 'launch', role: 'descriptive' }],
  captureLevel: 'Capture-level Fisher for the same contrasts is reported as secondary; captures within a launch are not independent.',
  decision: {
    reduction: 'Primary p < 0.05 with fewer launches with events under lod-0-1, every lod-0-1 launch instrumented and effective, and the instrumented control matching production pixels.',
    increase: 'Primary p < 0.05 with more launches with events under lod-0-1.',
    otherwise: 'Inconclusive. No claim of equivalence.',
    promising: 'Goes to Pileta confirmation when lod-0-1 has fewer launches with events than control and primary p ≤ 0.25 (screening only, not a decision).',
    confirmation: 'Rainy Pileta, control vs lod-0-1 only, 6 fresh interleaved batches of the same size (18 launches, 864 captures per arm). Reported with its own Fisher p; never pooled with Catedral. A reduction there is decision-grade only at p < 0.05.',
  },
  sparse: { minimumControlLaunchesForSignificance: minimumDetectable(LAUNCHES), launchesPerArm: LAUNCHES,
    rule: `With 54 launches per arm, even zero events under lod-0-1 reaches p < 0.05 only if the control has at least ${minimumDetectable(LAUNCHES)} launches with events. Below that the primary comparison is underpowered and reported as inconclusive; zero control events makes every comparison uninformative.` },
  overlap: 'Each run waits for no foreign headless Chrome (executable-based check) and samples every 5 s. Sensitivity: the primary and secondary contrasts are recomputed without runs that overlapped at start or during; if the category (reduction / increase / inconclusive) changes, the result is reported as contested and not decision-grade.',
  failures: 'Every run is kept whatever its exit. Instrumentation failures (hook console errors, missing target, missing override, no real checks) are recorded per launch; the arm is flagged and a sensitivity without those runs is reported, the primary analysis keeps them.',
  classes: 'An event is water when at least half its changed pixels lie on the no-veil mask of the same pose (instrumented control vs instrumented no-veil source variant), otherwise non-water. WebGPU bronze is out of scope.',
  detail: 'Water detail per pose (Catedral, Pileta) from steady short replays: pixels changed on and off the water, water pixels returned to the no-veil value, remaining veil signal, mean absolute change on water and channel maxima, each arm vs instrumented control. lod-0-1 preserves more detail than base-only on a pose when its water L1 change vs control is smaller. Descriptive only; no photographic approval.',
}

// ------------------------------------------------------------- campaign

function otherBrowsers() {
  try { return foreignChrome(execFileSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 }), process.pid) } catch { return -1 }
}
const pause = ms => new Promise(r => setTimeout(r, ms))
async function waitForGpu() {
  const t0 = Date.now(), max = Number(process.env.LOD_WAIT_MAX || 3600) * 1000
  while (otherBrowsers() > 0 && Date.now() - t0 < max) await pause(15000)
  return Math.round((Date.now() - t0) / 1000)
}

async function replayRun(dist, out, extra) {
  const { replay } = await import('./fountain-drift.mjs')
  return replay({ ...process.env, FOUNTAIN_POSES: process.env.LOD_POSE || 'wet-Catedral', FOUNTAIN_RENDERERS: 'WebGL 2', ...extra, FOUNTAIN_DIST: dist, FOUNTAIN_DIR: out })
}

// Per-launch hook state from a replay report's 'done' marks.
export function instrumentationOf(report, arm) {
  return report.pages.map(p => {
    const lod = p.marks?.find(m => m.label === 'done')?.lod ?? null
    const problems = []
    if (!lod) problems.push('no hook summary')
    else {
      if (lod.mode !== arm) problems.push('mode ' + lod.mode)
      if (lod.targets !== 1) problems.push('targets ' + lod.targets)
      if (lod.applied.length !== 1) problems.push('overrides ' + lod.applied.length)
      if (!lod.checks) problems.push('no real checks')
      if (lod.failures.length) problems.push(...lod.failures)
      if (lod.laterParams.length) problems.push('later parameter writes')
      const want = EXPECT[arm]
      if (lod.last) for (const [k, v] of Object.entries(want)) if (lod.last[k] !== v) problems.push(`last ${k} ${lod.last[k]}`)
    }
    return { launch: p.launch, veilDraws: lod?.veilDraws ?? 0, checks: lod?.checks ?? 0, draws: lod?.draws ?? 0, problems, effective: !problems.length }
  })
}

async function campaign(names, dir) {
  const built = await buildAll(dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(summaryOfBuilds(built), null, 2) + '\n')
  const batches = Number(process.env.LOD_BATCHES || 18), prefix = process.env.LOD_PREFIX || 'c'
  const schedulePath = join(dir, 'schedule.json')
  const schedule = existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : []
  if (schedule.length) throw Error(`${schedulePath} exists: a campaign is never resumed or extended`)
  for (let b = 0; b < batches; b++) {
    const order = rotation(names, b)
    for (const [position, n] of order.entries()) {
      const tag = `${prefix}${b + 1}__${n}`
      const waitedSeconds = await waitForGpu()
      const entry = { batch: `${prefix}${b + 1}`, position: position + 1, variant: n, run: tag, indexHtml: built.arms[n].files['index.html'], hookSha256: built.arms[n].hookSha256, waitedSeconds, otherAtStart: otherBrowsers(), start: new Date().toISOString() }
      console.log(`== ${tag} (${position + 1}/${order.length})${waitedSeconds ? ` after waiting ${waitedSeconds}s` : ''}`)
      const samples = []
      const timer = setInterval(() => samples.push(otherBrowsers()), 5000)
      try {
        const r = await replayRun(built.arms[n].dist, join(dir, 'runs', tag), { FOUNTAIN_LAUNCHES: process.env.LOD_LAUNCHES || '3', FOUNTAIN_REPEATS: process.env.LOD_REPEATS || '48' })
        const report = JSON.parse(await readFile(join(dir, 'runs', tag, 'report.json'), 'utf8'))
        const inst = instrumentationOf(report, n)
        Object.assign(entry, { exit: r.ok ? 0 : 1, errors: r.errors?.length ?? 0, varied: r.varied ?? [], instrumentation: inst, effective: inst.every(i => i.effective) })
      } catch (e) {
        Object.assign(entry, { exit: 2, errors: 1, failure: String(e?.stack || e), effective: false })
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
  const built = await buildAll(dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(summaryOfBuilds(built), null, 2) + '\n')
  const dists = { production: built.production.dist, ...Object.fromEntries(ARMS.map(n => [n, built.arms[n].dist])), 'no-veil': built.noVeil.dist }
  let ok = true
  const schedule = []
  for (const n of names.length ? names : Object.keys(dists)) {
    const waitedSeconds = await waitForGpu()
    const entry = { run: n, waitedSeconds, otherAtStart: otherBrowsers(), start: new Date().toISOString() }
    const samples = []
    const timer = setInterval(() => samples.push(otherBrowsers()), 5000)
    try {
      const r = await replayRun(dists[n], join(dir, 'runs', n), { FOUNTAIN_POSES: process.env.LOD_POSES || 'wet-Catedral,wet-Pileta', FOUNTAIN_LAUNCHES: process.env.LOD_LAUNCHES || '2', FOUNTAIN_REPEATS: process.env.LOD_REPEATS || '6' })
      Object.assign(entry, { exit: r.ok ? 0 : 1, varied: r.varied ?? [] })
      ok &&= r.ok
    } finally { clearInterval(timer) }
    Object.assign(entry, { overlapSamples: samples.filter(x => x > 0).length, samples: samples.length, end: new Date().toISOString() })
    schedule.push(entry)
    await writeFile(join(dir, 'schedule.json'), JSON.stringify(schedule, null, 2) + '\n')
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

// Category of a launch-level contrast under the predeclared rule.
export function category(row, base, alpha = 0.05) {
  const p = contrast(row, base).launches
  if (p < alpha) return row.launchesWithEvents < base.launchesWithEvents ? 'reduction' : 'increase'
  return 'inconclusive'
}
export function promising(row, base) {
  return row.launchesWithEvents < base.launchesWithEvents && contrast(row, base).launches <= 0.25
}

async function analyse(reports, root, mask) {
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
      const refImage = refFile && decodePng(await readFile(refFile))
      const classes = {}
      for (const h of new Set(ev.map(e => e.hash))) {
        const f = await findImage(root, v.batches, key, h)
        if (!f || !refImage) { classes[h] = { class: 'unclassified', missing: true }; continue }
        const c = classify(refImage, decodePng(await readFile(f)), mask[key] ?? new Set())
        classes[h] = mask[key] ? c : { ...c, class: 'unclassified' }
      }
      out.events[key][n] = { reference: ref, alternatives: classes, events: ev.map(e => ({ ...e, class: classes[e.hash]?.class })) }
      const row = out.comparisons[key][n]
      for (const c of ['water', 'non-water', 'unclassified']) row[c] = ev.filter(e => classes[e.hash]?.class === c).length
    }
    const rows = out.comparisons[key], c = {}
    const pair = (a, b) => rows[a] && rows[b] ? { ...contrast(rows[a], rows[b]), category: category(rows[a], rows[b]), promising: promising(rows[a], rows[b]) } : null
    c['lod-0-1 vs control'] = pair('lod-0-1', 'control')
    c['base-only vs control'] = pair('base-only', 'control')
    c['lod-0-1 vs base-only'] = pair('lod-0-1', 'base-only')
    out.contrasts[key] = Object.fromEntries(Object.entries(c).filter(([, v]) => v))
  }
  return out
}

const slim = rows => Object.fromEntries(Object.entries(rows).map(([n, x]) => [n, { events: x.events, captures: x.captures, launchesWithEvents: x.launchesWithEvents, launches: x.launches }]))

async function summary(dir, detailDir, name) {
  const root = join(dir, 'runs')
  const reports = await readReports(root)
  const mask = await masks(detailDir)
  const schedulePath = join(dir, 'schedule.json')
  const schedule = existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : null
  const all = await analyse(reports, root, mask)
  const sensitivity = async skip => {
    if (!skip.size) return null
    const r = await analyse(Object.fromEntries(Object.entries(reports).filter(([k]) => !skip.has(k))), root, mask)
    return { excluded: [...skip], comparisons: Object.fromEntries(Object.entries(r.comparisons).map(([k, rows]) => [k, slim(rows)])), contrasts: r.contrasts }
  }
  const ineffective = new Set((schedule ?? []).filter(s => s.effective === false).map(s => s.run))
  const out = { generated: new Date().toISOString(), plan: PLAN, runs: Object.keys(reports), schedule, ...all,
    instrumentation: Object.fromEntries((schedule ?? []).map(s => [s.run, s.instrumentation])),
    overlapSensitivity: await sensitivity(contested(schedule)), ineffectiveSensitivity: await sensitivity(ineffective) }
  await writeFile(join(dir, name || 'summary.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.comparisons)) {
    for (const [n, x] of Object.entries(rows)) {
      const pb = Object.values(out.batches[key][n]).map(b => b.events).join(' ')
      console.log(`${key.padEnd(20)} ${n.padEnd(10)} ${x.events}/${x.captures} (water ${x.water}, non-water ${x['non-water']}, unclassified ${x.unclassified}) launches ${x.launchesWithEvents}/${x.launches} batches [${pb}] alt ${x.alternatives.join(',') || '-'} errors ${x.errors} exits ${x.exits.join('')}`)
    }
    for (const [c, p] of Object.entries(out.contrasts[key])) console.log(`  ${c.padEnd(24)} p(launches) ${p.launches.toFixed(4)} p(captures) ${p.captures.toFixed(4)} ${p.category}${p.promising ? ' promising' : ''}`)
  }
  for (const k of ['overlapSensitivity', 'ineffectiveSensitivity']) if (out[k]) console.log(k, out[k].excluded.join(' '), JSON.stringify(out[k].contrasts))
  console.log('runs not effective:', [...ineffective].join(' ') || 'none', '| contested:', [...contested(schedule)].join(' ') || 'none')
  return out
}

// ------------------------------------------------------------- water and crops

const rgbAt = (im, p) => [0, 1, 2].map(c => im.data[p * im.channels + c])

// Mean absolute RGB change on the water mask and its L1 relative to the veil signal.
export function waterChange(control, variant, withoutVeil) {
  const mask = waterMask(control, withoutVeil)
  let change = 0, signal = 0
  for (const p of mask) {
    const c = rgbAt(control, p), v = rgbAt(variant, p), w = rgbAt(withoutVeil, p)
    for (let i = 0; i < 3; i++) { change += Math.abs(v[i] - c[i]); signal += Math.abs(c[i] - w[i]) }
  }
  return { meanAbsOnWater: mask.size ? change / (mask.size * 3) : null, changeRelativeToVeil: signal ? change / signal : null }
}

// Minimal RGB PNG encoder for crops.
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
export function encodePng(width, height, rgb) {
  const chunk = (name, data) => { const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(name, 'latin1'), data]), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]) }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2
  const raw = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) { raw[y * (width * 3 + 1)] = 0; Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(raw, y * (width * 3 + 1) + 1) }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
export function crop(im, [x0, y0, x1, y1], scale = 1, map = v => v) {
  const w = (x1 - x0 + 1) * scale, h = (y1 - y0 + 1) * scale, out = new Uint8Array(w * h * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y0 + Math.floor(y / scale)) * im.width + x0 + Math.floor(x / scale)
    const v = map(rgbAt(im, p), p)
    out.set(v, (y * w + x) * 3)
  }
  return { width: w, height: h, data: out }
}
const boxOf = (mask, width, height, pad) => {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
  for (const p of mask) { const x = p % width, y = (p / width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  return [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(width - 1, x1 + pad), Math.min(height - 1, y1 + pad)]
}

async function water(detailDir, framesDir) {
  const reports = await readReports(join(detailDir, 'runs'))
  for (const n of ['production', 'control', 'no-veil']) if (!reports[n]) throw Error(`detail run for ${n} required`)
  const out = { generated: new Date().toISOString(), detail: relative(process.cwd(), detailDir), poses: {}, pairs: {}, crops: [] }
  await mkdir(framesDir, { recursive: true })
  for (const key of Object.keys(reports.control.poses)) {
    const load = async run => {
      const pose = reports[run]?.poses[key]
      const h = steady(pose)
      return h ? { hash: h, image: decodePng(await readFile(join(detailDir, 'runs', run, 'frames', imageName(key, h)))), draws: reports[run].frames.find(f => `${f.renderer} ${f.pose}` === key)?.draws,
        stable: pose.distinct === 1, distinct: pose.variants.map(v => `${v.hash.slice(0, 12)}×${v.captures}`), instrumentation: reports[run].pages.map(p => p.marks?.find(m => m.label === 'done')?.lod ?? null).map(l => l && { mode: l.mode, veilDraws: l.veilDraws, checks: l.checks, failures: l.failures.length, last: l.last }) } : null
    }
    const p = await load('production'), c = await load('control'), w = await load('no-veil')
    out.poses[key] = { production: { reference: p.hash, draws: p.draws, stable: p.stable, distinct: p.distinct }, control: { reference: c.hash, draws: c.draws, stable: c.stable, distinct: c.distinct, instrumentation: c.instrumentation, matchesProduction: c.hash === p.hash },
      withoutVeil: { reference: w.hash, draws: w.draws, stable: w.stable } }
    const loaded = { control: c }
    for (const n of ['lod-0-1', 'base-only']) {
      const v = await load(n)
      if (!v) continue
      loaded[n] = v
      out.poses[key][n] = { reference: v.hash, draws: v.draws, stable: v.stable, distinct: v.distinct, instrumentation: v.instrumentation, ...waterEffect(c.image, v.image, w.image), ...waterChange(c.image, v.image, w.image) }
    }
    if (loaded['lod-0-1'] && loaded['base-only']) {
      const a = out.poses[key]['lod-0-1'], b = out.poses[key]['base-only']
      out.pairs[`${key}: lod-0-1 vs base-only`] = { identical: loaded['lod-0-1'].hash === loaded['base-only'].hash, lodChangesLessThanBaseOnly: a.changeRelativeToVeil < b.changeRelativeToVeil,
        pixelsBetween: deltas(loaded['base-only'].image, loaded['lod-0-1'].image).size }
    }
    // Matched crops: same box (water mask + 16 px) for every arm, ×2, plus |arm − control| × 8.
    const mask = waterMask(c.image, w.image)
    const box = boxOf(mask, c.image.width, c.image.height, 16)
    const tag = key.replace(' ', '').replace(/ /g, '-')
    const save = async (name, im) => { const f = `${tag}-crop-${name}.png`; await writeFile(join(framesDir, f), encodePng(im.width, im.height, im.data)); out.crops.push({ pose: key, file: f, box, scale: 2 }) }
    for (const [n, im] of [['production', p.image], ['control', c.image], ['lod-0-1', loaded['lod-0-1']?.image], ['base-only', loaded['base-only']?.image], ['no-veil', w.image]]) if (im) await save(n, crop(im, box, 2))
    for (const n of ['lod-0-1', 'base-only']) if (loaded[n]) await save(`${n}-diff-x8`, crop(loaded[n].image, box, 2, (v, px) => { const r = rgbAt(c.image, px); return v.map((x, i) => Math.min(255, Math.abs(x - r[i]) * 8)) }))
    // Full steady frames for reference.
    for (const [n, im] of [['production', p], ['control', c], ['lod-0-1', loaded['lod-0-1']], ['base-only', loaded['base-only']], ['no-veil', w]]) if (im) await cp(join(detailDir, 'runs', n, 'frames', imageName(key, im.hash)), join(framesDir, `${tag}-${n}-${im.hash.slice(0, 12)}.png`))
  }
  await writeFile(join(detailDir, 'water.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.poses)) {
    console.log(`${key}: production ${rows.production.reference.slice(0, 12)} control ${rows.control.reference.slice(0, 12)} ${rows.control.matchesProduction ? '= production' : 'DIFFERS FROM PRODUCTION'}`)
    for (const n of ['lod-0-1', 'base-only']) { const x = rows[n]; if (x) console.log(`  ${n.padEnd(10)} ${x.reference.slice(0, 12)} changed ${x.changed} (water ${x.changedOnWater}, off ${x.changedOffWater}) of ${x.waterPixels}; gone ${x.waterGone}; veil ${(x.veilContribution * 100).toFixed(1)}%; mean |Δ| ${x.meanAbsOnWater.toFixed(2)}; change/veil ${(x.changeRelativeToVeil * 100).toFixed(1)}%; max ${x.maxByChannel}${x.stable ? '' : ' UNSTABLE ' + x.distinct.join(' ')}`) }
  }
  for (const [k, x] of Object.entries(out.pairs)) console.log(k, x.identical ? 'identical' : `differs at ${x.pixelsBetween} px; lod-0-1 changes less: ${x.lodChangesLessThanBaseOnly}`)
  return out
}

// ------------------------------------------------------------- CLI

async function main() {
  const [mode = 'summary', ...names] = process.argv.slice(2)
  const dir = resolve(process.env.LOD_DIR || 'qa-output/QA_17')
  const detailDir = resolve(process.env.LOD_DETAIL || 'qa-output/QA_17/detail')
  await mkdir(dir, { recursive: true })
  if (mode === 'build') {
    const b = await buildAll(dir)
    await writeFile(join(dir, 'builds.json'), JSON.stringify(summaryOfBuilds(b), null, 2) + '\n')
    console.log('production = dist/:', b.productionMatchesDist.equal)
    for (const [n, a] of Object.entries(b.arms)) console.log(n.padEnd(10), 'hook', a.hookSha256.slice(0, 12), 'index.html', a.files['index.html'].slice(0, 12), 'strip = production:', a.stripMatches)
  } else if (mode === 'inspect') {
    for (const n of names) if (!ARMS.includes(n)) throw Error('Unknown arm ' + n)
    process.exitCode = await inspect(names.length ? names : ARMS, dir)
  } else if (mode === 'plan') {
    await writeFile(join(dir, process.env.LOD_PLAN || 'plan.json'), JSON.stringify({ written: new Date().toISOString(), commit: gitHead(), ...PLAN }, null, 2) + '\n')
  } else if (mode === 'campaign') {
    for (const n of names) if (!ARMS.includes(n)) throw Error('Unknown arm ' + n)
    process.exitCode = await campaign(names.length ? names : ARMS, dir)
  } else if (mode === 'detail') {
    await mkdir(detailDir, { recursive: true })
    process.exitCode = await detail(names, detailDir)
  } else if (mode === 'summary') {
    await summary(dir, detailDir, process.env.LOD_SUMMARY)
  } else if (mode === 'water') {
    await water(detailDir, resolve(process.env.LOD_FRAMES || join(dir, 'frames')))
  } else throw Error('Unknown mode ' + mode)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
