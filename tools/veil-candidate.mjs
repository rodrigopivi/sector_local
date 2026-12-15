// FX_06: a stable fountain veil candidate (two-level sampling) against the
// claim revision, measured on clean production builds.
//
//   npm run build
//   node tools/veil-candidate.mjs build          builds of both revisions + no-veil masks (builds.json)
//   node tools/veil-candidate.mjs inspect        state probes, WebGL 2 and WebGPU (inspect.json)
//   node tools/veil-candidate.mjs frames         clean steady frames, both backends (frames.json)
//   node tools/veil-candidate.mjs timing         render-call cost, both backends (timing.json)
//   node tools/veil-candidate.mjs motion         synchronized sequences (motion.json, APNG strips)
//   node tools/veil-candidate.mjs plan           predeclared campaign plan (plan.json)
//   VEIL_POSE=wet-Catedral VEIL_BATCHES=18 node tools/veil-candidate.mjs campaign
//   VEIL_SUMMARY=summary-catedral.json node tools/veil-candidate.mjs summary
//
// Arms. control: the claim revision (BASE), built as is. candidate: HEAD
// (src/fountainSpray.ts with src/veilSampling.ts). Each arm is built from
// `git archive <rev>` in its own directory with the normal Vite build; the
// candidate build must equal dist/. No-veil builds of each revision (the
// veil removed from root.add) exist only for water masks.
//
// Measurement builds carry no hooks. State probes use separate copies of
// the same builds with one passive observer script (observerSource) that
// records texture creation, uploads, generation and draw-time state without
// changing any GL or WebGPU call. Probes and measurements never share a page.
//
// Settings: VEIL_DIR=qa-output/FX_06  VEIL_CANDIDATE=HEAD|WORKTREE (WORKTREE
// only for development, never for evidence)  VEIL_WAIT_MAX=3600 seconds.
import { build, preview } from 'vite'
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { cp, mkdir, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { decodePng } from './capture.mjs'
import { pixelHash } from './webgl-drift.mjs'
import { sameFiles, pool, compare, events, deltas } from './fountain-layers.mjs'
import { rotation, campaignExit, perBatch, classify, waterEffect, waterMask } from './fountain-veil.mjs'
import { foreignChrome, contested, contrast, steady } from './fountain-mipmaps.mjs'
import { bilinear, minimumDetectable, encodePng, crop } from './fountain-lod.mjs'

export const BASE = 'd007e1ee0351590b819429e3fb2a2c9b5b1322df'
export const ARMS = ['control', 'candidate']
export const MODULE = 'src/fountainSpray.ts'
export const NO_VEIL = ['root.add(mist,ripples,veil)', 'root.add(mist,ripples)']
// Production paths that build the page; everything else is tooling or docs.
export const BUILD_PATHS = ['index.html', 'src', 'assets', 'public', 'vite.config.js', 'tsconfig.json', 'package.json', 'tasks/evidence/REF_01/plan.json']
export const ALLOWED = ['src/fountainSpray.ts', 'src/veilSampling.ts']
export const VEIL = { width: 64, height: 256, level0Hash: '3ca90ac1' }
export const GLC = {
  TEXTURE_2D: 0x0de1, LINEAR: 0x2601, LINEAR_MIPMAP_LINEAR: 0x2703, REPEAT: 0x2901, CLAMP_TO_EDGE: 0x812f, RGBA8: 0x8058,
}
// What each arm must show on WebGL 2 and WebGPU.
export const EXPECT = {
  control: { levels: 9, generated: true, uploads: [0] },
  candidate: { levels: 2, generated: false, uploads: [0, 1] },
}
export const PROBE_LODS = [0, 0.5, 1, 1.5, 2, 4, 8]

const sha = data => createHash('sha256').update(data).digest('hex')
export const fnv = b => { let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; return h.toString(16).padStart(8, '0') }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 })
function gitHead() { try { return git('rev-parse', 'HEAD').trim() } catch { return null } }
const pause = ms => new Promise(r => setTimeout(r, ms))

// ------------------------------------------------------------- builds

async function fileHashes(root) {
  const out = {}, bytes = {}
  async function walk(dir) {
    for (const e of await readdir(join(root, dir), { withFileTypes: true })) {
      const rel = dir ? dir + '/' + e.name : e.name
      if (e.isDirectory()) await walk(rel)
      else { const b = await readFile(join(root, rel)); out[rel] = sha(b); bytes[rel] = b.length }
    }
  }
  await walk('')
  return { files: Object.fromEntries(Object.entries(out).sort()), bytes }
}

// Production paths that differ between two revisions (or the work tree).
export function changedBetween(base, rev) {
  const args = rev === 'WORKTREE' ? ['diff', '--name-only', base, '--', ...BUILD_PATHS] : ['diff', '--name-only', base, rev, '--', ...BUILD_PATHS]
  const tracked = git(...args).split('\n').filter(Boolean)
  const untracked = rev === 'WORKTREE' ? git('ls-files', '--others', '--exclude-standard', '--', ...BUILD_PATHS).split('\n').filter(Boolean) : []
  return [...new Set([...tracked, ...untracked])].sort()
}

// The revision's production paths, substituted, in their own directory.
async function extract(rev, to, subs = []) {
  await rm(to, { recursive: true, force: true })
  await mkdir(to, { recursive: true })
  if (rev === 'WORKTREE') {
    for (const f of git('ls-files', '-co', '--exclude-standard', '--', ...BUILD_PATHS).split('\n').filter(Boolean)) {
      if (!existsSync(f)) continue
      await mkdir(join(to, f, '..'), { recursive: true })
      await cp(f, join(to, f))
    }
  } else {
    execFileSync('sh', ['-c', `git archive ${rev} -- ${BUILD_PATHS.join(' ')} | tar -x -C "${to}"`])
  }
  const applied = []
  if (subs.length) {
    let text = await readFile(join(to, MODULE), 'utf8')
    for (const [from, into] of subs) {
      const n = text.split(from).length - 1
      if (n !== 1) throw Error(`${MODULE}@${rev}: "${from}" found ${n} times`)
      text = text.replace(from, into)
      applied.push({ from, to: into })
    }
    await writeFile(join(to, MODULE), text)
  }
  await symlink(resolve('node_modules'), join(to, 'node_modules'))
  return { applied, moduleSha256: sha(await readFile(join(to, MODULE))) }
}

async function buildRevision(name, rev, dir, subs = []) {
  const src = resolve(dir, 'src', name), dist = resolve(dir, 'builds', name)
  const x = await extract(rev, src, subs)
  await build({ root: src, logLevel: 'error', configFile: join(src, 'vite.config.js'), build: { outDir: dist, emptyOutDir: true } })
  const { files, bytes } = await fileHashes(dist)
  const total = Object.values(bytes).reduce((a, b) => a + b, 0)
  const js = Object.entries(bytes).filter(([f]) => f.endsWith('.js')).reduce((a, [, b]) => a + b, 0)
  return { name, rev, resolved: rev === 'WORKTREE' ? 'WORKTREE' : git('rev-parse', rev).trim(), dist, substitutions: x.applied, moduleSha256: x.moduleSha256, files, bytes: { total, js } }
}

// QA_17's archived GPU level 1 (ANGLE Metal generation of the same level 0),
// substituted for the CPU level 1 to isolate the mip-content difference.
export const QA17_INSPECT = 'tasks/evidence/QA_17/inspect.json'
export const LIMIT_CALL = 'limitLevels(map)'
async function gpuLevel1Sub() {
  const l = JSON.parse(await readFile(QA17_INSPECT, 'utf8')).gpuLevels[1]
  if (l.width !== 32 || l.height !== 128) throw Error('QA_17 level 1 size')
  return [LIMIT_CALL, `${LIMIT_CALL};map.mipmaps[1].data=Uint8Array.from(atob('${l.base64}'),c=>c.charCodeAt(0))`]
}

// QA_17 steady references (WebGL 2, instrumented control = production).
export const QA17_FRAMES = {
  'WebGL 2 wet-Catedral': { production: '5bee3947cfda', 'lod-0-1': '589d8509ad7c' },
  'WebGL 2 wet-Pileta': { production: '403a55e2c11b', 'lod-0-1': '8c476616132f' },
}

// The candidate equals dist/; the two revisions differ only in JS and
// index.html; each no-veil build differs from its revision only there too.
export function checkBuilds(b, dist, changed) {
  const problems = []
  const extra = changed.filter(f => !ALLOWED.includes(f))
  if (extra.length) problems.push('production paths changed outside the reservation: ' + extra.join(', '))
  const d = sameFiles(b.candidate.files, dist)
  if (!d.equal) problems.push('candidate build differs from dist/: ' + d.differ.join(', '))
  const pairs = [['control', 'candidate'], ['control', 'control-no-veil'], ['candidate', 'candidate-no-veil'], ['candidate', 'candidate-gpu1']]
  const differ = {}
  for (const [x, y] of pairs) {
    if (!b[x] || !b[y]) continue
    const f = sameFiles(b[x].files, b[y].files).differ
    differ[`${x} vs ${y}`] = f
    if (!f.length) problems.push(`${x} and ${y} builds are identical`)
    if (f.some(p => !/\.js$/.test(p) && p !== 'index.html')) problems.push(`${x} vs ${y}: non-JS difference ${f.join(', ')}`)
  }
  return { problems, differ, candidateMatchesDist: d.equal }
}

export async function buildAll(dir, { masks = true } = {}) {
  if (!existsSync('dist/index.html')) throw Error('Run npm run build first: the candidate is checked against dist/')
  const head = process.env.VEIL_CANDIDATE || 'HEAD'
  if (head === 'HEAD' && git('status', '--porcelain', '--', ...BUILD_PATHS).trim()) throw Error('Uncommitted production changes: commit the candidate or set VEIL_CANDIDATE=WORKTREE (development only)')
  const b = {}
  b.control = await buildRevision('control', BASE, dir)
  b.candidate = await buildRevision('candidate', head, dir)
  if (masks) {
    b['control-no-veil'] = await buildRevision('control-no-veil', BASE, dir, [NO_VEIL])
    b['candidate-no-veil'] = await buildRevision('candidate-no-veil', head, dir, [NO_VEIL])
    // Diagnostic only: the candidate with QA_17's GPU-generated level 1.
    b['candidate-gpu1'] = await buildRevision('candidate-gpu1', head, dir, [await gpuLevel1Sub()])
  }
  const changed = changedBetween(BASE, head)
  const checks = checkBuilds(b, (await fileHashes('dist')).files, changed)
  if (checks.problems.length) throw Error(checks.problems.join('; '))
  return { generated: new Date().toISOString(), commit: gitHead(), base: BASE, candidate: head, changedProductionPaths: changed, builds: b, ...checks }
}

const rel = p => relative(process.cwd(), p)
function summaryOfBuilds(x) {
  return { ...x, builds: Object.fromEntries(Object.entries(x.builds).map(([n, b]) => [n, { ...b, dist: rel(b.dist) }])) }
}

// ------------------------------------------------------------- observer

// Passive page observer for state probes only. It wraps WebGL 2 and WebGPU
// entry points to record, never to change: arguments pass through
// untouched. The veil texture is the 64×256 RGBA8 texture whose level 0
// upload hashes to VEIL.level0Hash. Summary on window.__fx06.
export function observer(OPT) {
  const W = OPT.width, H = OPT.height
  const host = OPT.host || window
  const fnv = b => { let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; return h.toString(16).padStart(8, '0') }
  const bytesOf = (d, offset = 0, length) => {
    const u = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength)
    return u.subarray(offset, length === undefined ? undefined : offset + length)
  }
  const out = host.__fx06 = { gl: { candidates: 0, storage: [], uploads: [], generated: 0, params: [], samplerBinds: 0, draws: 0, veilDraws: 0, unsampled: 0, checks: 0, last: null, failures: [] },
    gpu: { candidates: 0, textures: [], uploads: [], generationPasses: 0, levelViews: 0, sampler: null } }
  let probing = false
  host.__fx06Probe = on => { probing = on }
  // ---------------- WebGL 2
  const P = OPT.glProto || host.WebGL2RenderingContext?.prototype
  if (P) {
    const units = new WeakMap(), active = new WeakMap(), info = new WeakMap(), programs = new WeakMap()
    let target = null, ctx = null
    const bound = gl => { if (!units.has(gl)) units.set(gl, []); return units.get(gl)[(active.get(gl) ?? 0x84c0) - 0x84c0] }
    const wrap = (name, fn) => { const orig = P[name]; if (!orig) return; P[name] = function (...a) { return fn.call(this, orig, a) } }
    wrap('activeTexture', function (orig, a) { active.set(this, a[0]); return orig.apply(this, a) })
    wrap('bindTexture', function (orig, a) {
      if (a[0] === 0x0de1) { if (!units.has(this)) units.set(this, []); units.get(this)[(active.get(this) ?? 0x84c0) - 0x84c0] = a[1] }
      return orig.apply(this, a)
    })
    wrap('texStorage2D', function (orig, a) {
      const r = orig.apply(this, a)
      if (!probing && a[0] === 0x0de1 && a[3] === W && a[4] === H) {
        const t = bound(this)
        info.set(t, { levels: a[1], internalFormat: a[2], uploads: [], generated: 0, params: [] })
      }
      return r
    })
    wrap('texSubImage2D', function (orig, a) {
      const r = orig.apply(this, a)
      const t = bound(this), i = t && info.get(t)
      if (i && !probing && a.length >= 9 && ArrayBuffer.isView(a[8])) {
        const hash = fnv(bytesOf(a[8]))
        i.uploads.push({ level: a[1], width: a[4], height: a[5], hash })
        if (a[1] === 0 && hash === OPT.level0Hash && target !== t) {
          out.gl.candidates++
          target = t; ctx = this
          out.gl.storage.push({ levels: i.levels, internalFormat: i.internalFormat })
        }
        if (target === t) out.gl.uploads.push({ level: a[1], width: a[4], height: a[5], hash })
      }
      return r
    })
    wrap('generateMipmap', function (orig, a) {
      const t = bound(this)
      if (!probing && t && t === target) out.gl.generated++
      else if (!probing && t && info.has(t)) info.get(t).generated++
      return orig.apply(this, a)
    })
    for (const name of ['texParameteri', 'texParameterf']) wrap(name, function (orig, a) {
      const t = bound(this)
      if (!probing && t && info.has(t)) info.get(t).params.push([a[1], a[2]])
      if (!probing && t && t === target) out.gl.params.push([a[1], a[2]])
      return orig.apply(this, a)
    })
    wrap('bindSampler', function (orig, a) { if (a[1]) out.gl.samplerBinds++; return orig.apply(this, a) })
    wrap('useProgram', function (orig, a) { programs.set(this, a[0]); return orig.apply(this, a) })
    // Real GL state on veil draws 1–4 and every 32nd: sampler uniforms of
    // the current program that point at a unit holding the veil.
    const check = gl => {
      const prog = programs.get(gl), list = units.get(gl) || []
      const unitsWithVeil = list.map((t, u) => t === target ? u : -1).filter(u => u >= 0)
      if (!unitsWithVeil.length || !prog) return null
      const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS)
      for (let k = 0; k < n; k++) {
        const u = gl.getActiveUniform(prog, k)
        if (u.type !== gl.SAMPLER_2D) continue
        const unit = gl.getUniform(prog, gl.getUniformLocation(prog, u.name))
        if (!unitsWithVeil.includes(unit)) continue
        const was = gl.getParameter(gl.ACTIVE_TEXTURE)
        gl.activeTexture(gl.TEXTURE0 + unit)
        const q = p => gl.getTexParameter(gl.TEXTURE_2D, p)
        const s = { unit, bound: gl.getParameter(gl.TEXTURE_BINDING_2D) === target, sampler: gl.getParameter(gl.SAMPLER_BINDING), min: q(gl.TEXTURE_MIN_FILTER), mag: q(gl.TEXTURE_MAG_FILTER), wrapS: q(gl.TEXTURE_WRAP_S), wrapT: q(gl.TEXTURE_WRAP_T), minLod: q(gl.TEXTURE_MIN_LOD), maxLod: q(gl.TEXTURE_MAX_LOD), base: q(gl.TEXTURE_BASE_LEVEL), maxLevel: q(gl.TEXTURE_MAX_LEVEL), immutableLevels: q(gl.TEXTURE_IMMUTABLE_LEVELS), blend: gl.isEnabled(gl.BLEND), blendSrc: gl.getParameter(gl.BLEND_SRC_RGB), blendDst: gl.getParameter(gl.BLEND_DST_RGB), depthMask: gl.getParameter(gl.DEPTH_WRITEMASK) }
        gl.activeTexture(was)
        return s
      }
      return false
    }
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(name, function (orig, a) {
      if (!probing) {
        out.gl.draws++
        const list = units.get(this) || []
        if (target && list.includes(target)) {
          const k = ++out.gl.veilDraws
          if (k <= 4 || k % 32 === 0) {
            const s = check(this)
            if (s) { out.gl.checks++; out.gl.last = s; if (s.sampler) out.gl.failures.push('sampler object at veil draw ' + k) }
            else if (s === false) out.gl.unsampled++ // bound, but this program does not sample it
          }
        }
      }
      return orig.apply(this, a)
    })
    host.__fx06Target = () => ({ gl: ctx, tex: target })
  }
  // ---------------- WebGPU
  const D = OPT.gpuDevice || host.GPUDevice?.prototype, Q = OPT.gpuQueue || host.GPUQueue?.prototype, T = OPT.gpuTexture || host.GPUTexture?.prototype, E = OPT.gpuEncoder || host.GPUCommandEncoder?.prototype, A = host.GPUAdapter?.prototype
  if (D && Q) {
    const tex = new WeakMap(), views = new WeakSet()
    let lastSampler = null, veil = null, device = null
    if (A) { const rd = A.requestDevice; A.requestDevice = async function (...a) { const d = await rd.apply(this, a); device = d; return d } }
    const cs = D.createSampler
    D.createSampler = function (desc) { if (!probing) lastSampler = { ...desc }; return cs.apply(this, arguments) }
    const ct = D.createTexture
    D.createTexture = function (desc) {
      const t = ct.apply(this, arguments)
      const size = Array.isArray(desc.size) ? desc.size : [desc.size.width, desc.size.height]
      if (!probing && size[0] === W && size[1] === H && desc.format === 'rgba8unorm') tex.set(t, { mipLevelCount: desc.mipLevelCount ?? 1, usage: desc.usage, format: desc.format, sampler: lastSampler, uploads: [], device: this })
      return t
    }
    const wt = Q.writeTexture
    Q.writeTexture = function (dst, data, layout, size) {
      const i = !probing && tex.get(dst.texture)
      if (i) {
        const w = Array.isArray(size) ? size[0] : size.width, h = Array.isArray(size) ? size[1] : size.height
        const bytes = bytesOf(data, layout.offset ?? 0, (layout.bytesPerRow ?? w * 4) * h)
        const u = { level: dst.mipLevel ?? 0, width: w, height: h, bytesPerRow: layout.bytesPerRow, hash: fnv(bytes) }
        i.uploads.push(u)
        if (u.level === 0 && u.hash === OPT.level0Hash && veil !== dst.texture) { veil = dst.texture; out.gpu.candidates++; out.gpu.textures.push({ mipLevelCount: i.mipLevelCount, usage: i.usage, format: i.format }); out.gpu.sampler = i.sampler }
        if (veil === dst.texture) out.gpu.uploads.push(u)
      }
      return wt.apply(this, arguments)
    }
    if (T) {
      const cv = T.createView
      T.createView = function (desc) {
        const v = cv.apply(this, arguments)
        if (!probing && tex.has(this)) { views.add(v); if ((desc?.baseMipLevel ?? 0) > 0) tex.get(this).levelViews = (tex.get(this).levelViews ?? 0) + 1; v.__fx06Of = this }
        return v
      }
    }
    if (E) {
      const bp = E.beginRenderPass
      E.beginRenderPass = function (desc) {
        if (!probing) for (const c of desc.colorAttachments || []) if (c && views.has(c.view)) { const i = tex.get(c.view.__fx06Of); i.passes = (i.passes ?? 0) + 1 }
        return bp.apply(this, arguments)
      }
    }
    host.__fx06Gpu = () => {
      const i = veil && tex.get(veil)
      if (i) { out.gpu.generationPasses = i.passes ?? 0; out.gpu.levelViews = i.levelViews ?? 0 }
      return { device: i?.device ?? device, texture: veil, info: i }
    }
  }
  return out
}

export const observerSource = () => `(${observer.toString()})(${JSON.stringify({ width: VEIL.width, height: VEIL.height, level0Hash: VEIL.level0Hash })})`
export const observerTag = () => `<script data-fx06="observer">${observerSource()}</script>`
export function inject(html) {
  if (html.split('<head>').length !== 2) throw Error('index.html needs exactly one <head>')
  return html.replace('<head>', '<head>' + observerTag())
}
export const strip = html => html.replace(observerTag(), '')

async function observed(b, dir) {
  const to = resolve(dir, 'probes', b.name)
  await rm(to, { recursive: true, force: true })
  await cp(b.dist, to, { recursive: true })
  const html = await readFile(join(b.dist, 'index.html'), 'utf8')
  const out = inject(html)
  await writeFile(join(to, 'index.html'), out)
  const differ = sameFiles(b.files, (await fileHashes(to)).files).differ
  if (differ.length !== 1 || differ[0] !== 'index.html' || strip(out) !== html) throw Error(`${b.name}: probe copy differs beyond the observer tag`)
  return { dist: to, observerSha256: sha(observerSource()) }
}

// ------------------------------------------------------------- level math

// Texel-centre bilinear sample interpolated between two levels, as
// LINEAR_MIPMAP_LINEAR does for a fractional lod clamped to the chain.
export function trilinear(levels, u, v, lod, wrapS, wrapT) {
  const top = levels.length - 1, l = Math.min(Math.max(lod, 0), top)
  const a = Math.floor(l), f = l - a, b = Math.min(a + 1, top)
  const s = bilinear(levels[a], u, v, wrapS, wrapT)
  if (!f || a === b) return s
  const t = bilinear(levels[b], u, v, wrapS, wrapT)
  return s.map((x, i) => x + (t[i] - x) * f)
}

// Expected effective lod for an arm's chain.
export const effectiveLod = (arm, lod) => Math.min(lod, EXPECT[arm].levels - 1)

// Compare a W×H probe (sampled at level-0 texel centres) with the expected
// trilinear result for an arm.
export function probeError(probe, levels, arm, lod, wrapS = GLC.CLAMP_TO_EDGE, wrapT = GLC.REPEAT) {
  const { width: w, height: h, data } = probe
  let max = 0, sum = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = trilinear(levels, (x + 0.5) / w, (y + 0.5) / h, effectiveLod(arm, lod), wrapS, wrapT)
    for (let c = 0; c < 4; c++) { const d = Math.abs(data[(y * w + x) * 4 + c] - e[c]); max = Math.max(max, d); sum += d }
  }
  return { max: Math.round(max * 100) / 100, mean: Math.round(sum / (w * h * 4) * 1000) / 1000 }
}

// Value differences between two RGBA8 levels.
export function levelDiff(a, b) {
  if (a.width !== b.width || a.height !== b.height) return { comparable: false }
  let values = 0, max = 0, lower = 0, higher = 0
  const byChannel = [0, 0, 0, 0]
  for (let i = 0; i < a.data.length; i++) {
    const d = b.data[i] - a.data[i]
    if (d) { values++; byChannel[i % 4]++; max = Math.max(max, Math.abs(d)); if (d < 0) lower++; else higher++ }
  }
  return { comparable: true, values, max, byChannel, bLower: lower, bHigher: higher, of: a.data.length }
}

// ------------------------------------------------------------- inspect

// WebGL 2: read back every level through a framebuffer and render
// textureLod probes offscreen to a renderbuffer. State is restored.
function pageInspectGl(lods) {
  window.__fx06Probe(true)
  try {
    const { gl, tex } = window.__fx06Target()
    if (!gl || !tex) return { found: false }
    const b64 = px => { let s = ''; for (let i = 0; i < px.length; i++) s += String.fromCharCode(px[i]); return btoa(s) }
    const save = { read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), pack: gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), active: gl.getParameter(gl.ACTIVE_TEXTURE), rb: gl.getParameter(gl.RENDERBUFFER_BINDING), program: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING), viewport: gl.getParameter(gl.VIEWPORT), mask: gl.getParameter(gl.COLOR_WRITEMASK),
      enabled: Object.fromEntries(['BLEND', 'DEPTH_TEST', 'CULL_FACE', 'SCISSOR_TEST', 'STENCIL_TEST', 'RASTERIZER_DISCARD', 'SAMPLE_ALPHA_TO_COVERAGE'].map(k => [k, gl.isEnabled(gl[k])])) }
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
      levels.push({ level, width: w, height: h, complete, base64: b64(px) })
    }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}'))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform highp sampler2D t;uniform float lod;out vec4 o;void main(){o=textureLod(t,gl_FragCoord.xy/vec2(64.0,256.0),lod);}'))
    gl.linkProgram(prog)
    const linked = gl.getProgramParameter(prog, gl.LINK_STATUS)
    const rb = gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, H)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb)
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
      probes.push({ lod, width: W, height: H, base64: b64(px) })
    }
    gl.useProgram(save.program); gl.bindVertexArray(save.vao); gl.deleteVertexArray(vao); gl.deleteProgram(prog); gl.bindRenderbuffer(gl.RENDERBUFFER, save.rb); gl.deleteRenderbuffer(rb)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, save.read); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, save.draw); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, save.pack)
    gl.viewport(...save.viewport); gl.colorMask(...save.mask)
    for (const [k, on] of Object.entries(save.enabled)) on ? gl.enable(gl[k]) : gl.disable(gl[k])
    gl.bindTexture(gl.TEXTURE_2D, unit0); if (sampler0) gl.bindSampler(0, sampler0); gl.activeTexture(save.active)
    return { found: true, state, linked, levels, probes, glError: gl.getError() }
  } finally { window.__fx06Probe(false) }
}

// WebGPU: copy every level to a buffer and render textureSampleLevel probes
// with a sampler built from the descriptor three used for the veil.
async function pageInspectGpu(lods) {
  window.__fx06Probe(true)
  try {
    const { device, texture, info } = window.__fx06Gpu()
    if (!device || !texture) return { found: false }
    const b64 = px => { let s = ''; for (let i = 0; i < px.length; i++) s += String.fromCharCode(px[i]); return btoa(s) }
    const read = async (src, level, w, h) => {
      const row = Math.ceil(w * 4 / 256) * 256
      const buf = device.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      const enc = device.createCommandEncoder()
      enc.copyTextureToBuffer({ texture: src, mipLevel: level }, { buffer: buf, bytesPerRow: row }, [w, h])
      device.queue.submit([enc.finish()])
      await buf.mapAsync(GPUMapMode.READ)
      const all = new Uint8Array(buf.getMappedRange()), px = new Uint8Array(w * h * 4)
      for (let y = 0; y < h; y++) px.set(all.subarray(y * row, y * row + w * 4), y * w * 4)
      buf.unmap(); buf.destroy()
      return px
    }
    device.pushErrorScope('validation')
    const levels = []
    for (let level = 0; level < texture.mipLevelCount; level++) {
      const w = Math.max(1, 64 >> level), h = Math.max(1, 256 >> level)
      levels.push({ level, width: w, height: h, complete: true, base64: b64(await read(texture, level, w, h)) })
    }
    const module = device.createShaderModule({ code: `
      @group(0) @binding(0) var t: texture_2d<f32>;
      @group(0) @binding(1) var s: sampler;
      @group(0) @binding(2) var<uniform> lod: vec4f;
      @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
        let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return vec4f(p * 2.0 - 1.0, 0.0, 1.0); }
      @fragment fn fs(@builtin(position) c: vec4f) -> @location(0) vec4f {
        return textureSampleLevel(t, s, c.xy / vec2f(64.0, 256.0), lod.x); }` })
    const pipeline = device.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] }, primitive: { topology: 'triangle-list' } })
    const sampler = device.createSampler(info.sampler)
    const target = device.createTexture({ size: [64, 256], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC })
    const ubo = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: texture.createView() }, { binding: 1, resource: sampler }, { binding: 2, resource: { buffer: ubo } }] })
    const probes = []
    for (const lod of lods) {
      device.queue.writeBuffer(ubo, 0, new Float32Array([lod, 0, 0, 0]))
      const enc = device.createCommandEncoder()
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] })
      pass.setPipeline(pipeline); pass.setBindGroup(0, group); pass.draw(3); pass.end()
      device.queue.submit([enc.finish()])
      probes.push({ lod, width: 64, height: 256, base64: b64(await read(target, 0, 64, 256)) })
    }
    target.destroy(); ubo.destroy()
    const error = await device.popErrorScope()
    return { found: true, state: { mipLevelCount: texture.mipLevelCount, format: texture.format, usage: texture.usage, sampler: info.sampler }, levels, probes, gpuError: error ? error.message : null }
  } finally { window.__fx06Probe(false) }
}

async function openPage(browser, url, renderer, { reducedMotion = 'reduce', freezeArgs, observe = false, fixedClock = true } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, reducedMotion, timezoneId: 'America/Lima' })
  const tab = await context.newPage()
  const errors = []
  tab.on('pageerror', e => errors.push(e.message))
  tab.on('console', m => { if (m.type() === 'error' || /Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer|GL_INVALID|CONTEXT_LOST/i.test(m.text())) errors.push(m.text()) })
  tab.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  // Playwright's fixed clock also fakes performance.now; timing pages skip it.
  if (fixedClock) await tab.clock.setFixedTime(new Date('2026-06-21T12:00:00Z'))
  await tab.addInitScript(freeze, { webgl: renderer === 'WebGL 2', seed: 419, sim: 1000, ...freezeArgs })
  // fountainAudit only adds the Caída and Bronce study views to the menu.
  await tab.goto(url + '?rainAudit&fountainAudit')
  await tab.waitForSelector('canvas[data-backend]', { timeout: 120000 })
  const backend = await tab.locator('canvas').getAttribute('data-backend')
  if (backend !== renderer) errors.push('backend ' + backend)
  return { context, tab, errors, backend, observe }
}

// Same freezing as tools/fountain-drift.mjs (clock 'all', seed 419): scene
// time comes from window.sim and is advanced only by the tool.
function freeze({ webgl, seed, sim }) {
  if (webgl) Object.defineProperty(navigator, 'gpu', { value: undefined })
  let s = seed
  Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  const raf = requestAnimationFrame.bind(window)
  window.__realNow = performance.now.bind(performance)
  window.sim = sim
  window.paint = () => new Promise(r => raf(() => r()))
  window.requestAnimationFrame = fn => raf(() => fn(window.sim))
  performance.now = () => window.sim
}

async function setScene(tab, { view, rain = true, light = 'Noche' }) {
  await tab.locator('.lighting button').filter({ hasText: light }).evaluate(b => b.click())
  const on = await tab.locator('.weather').getAttribute('aria-pressed') === 'true'
  if (on !== rain) {
    await tab.locator('.weather').evaluate(b => b.click())
    await tab.waitForFunction(r => document.querySelector('.weather').getAttribute('aria-pressed') === String(r), rain, { timeout: 30000 })
  }
  await tab.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
  await tab.selectOption('select', { label: view }, { force: true })
  // Ten seconds of scene time in 100 ms steps, so lighting (dawn to night
  // takes 6 s) and rain transitions finish whatever the reduced-motion setting.
  await tab.evaluate(async () => { for (let i = 0; i < 100; i++) { window.sim += 100; await window.paint() } for (let i = 0; i < 4; i++) await window.paint() })
}

const decode = b64 => Uint8Array.from(Buffer.from(b64, 'base64'))

export function verifyProbe(arm, backend, r) {
  const problems = []
  const want = EXPECT[arm]
  if (!r.found) return { problems: ['veil texture not found'] }
  const o = backend === 'WebGL 2' ? r.observed.gl : r.observed.gpu
  if (o.candidates !== 1) problems.push(`veil candidates ${o.candidates}`)
  const levelsAllocated = backend === 'WebGL 2' ? o.storage[0]?.levels : o.textures[0]?.mipLevelCount
  if (levelsAllocated !== want.levels) problems.push(`allocated levels ${levelsAllocated}, expected ${want.levels}`)
  const uploaded = [...new Set(o.uploads.map(u => u.level))].sort()
  if (JSON.stringify(uploaded) !== JSON.stringify(want.uploads)) problems.push(`uploaded levels ${uploaded}, expected ${want.uploads}`)
  const generated = backend === 'WebGL 2' ? o.generated > 0 : o.generationPasses > 0
  if (generated !== want.generated) problems.push(`generation ${backend === 'WebGL 2' ? o.generated : o.generationPasses}, expected ${want.generated ? 'some' : 'none'}`)
  if (backend === 'WebGL 2') {
    const s = r.state, last = o.last
    if (s.immutableLevels !== want.levels) problems.push('immutable levels ' + s.immutableLevels)
    if (s.min !== GLC.LINEAR_MIPMAP_LINEAR || s.mag !== GLC.LINEAR) problems.push(`filters ${s.min}/${s.mag}`)
    if (s.wrapS !== GLC.CLAMP_TO_EDGE || s.wrapT !== GLC.REPEAT) problems.push(`wraps ${s.wrapS}/${s.wrapT}`)
    if (!o.checks || !last) problems.push('no draw-time checks')
    else {
      for (const k of ['min', 'mag', 'wrapS', 'wrapT', 'minLod', 'maxLod', 'base', 'maxLevel', 'immutableLevels']) if (last[k] !== s[k]) problems.push(`draw-time ${k} ${last[k]} vs ${s[k]}`)
      if (last.sampler || !last.bound) problems.push('draw-time sampler or binding')
    }
    if (o.samplerBinds) problems.push('sampler binds ' + o.samplerBinds)
    if (o.failures.length) problems.push(...o.failures)
    if (!r.linked) problems.push('probe program did not link')
    if (r.glError) problems.push('glError ' + r.glError)
  } else {
    const sm = r.state.sampler
    if (r.state.mipLevelCount !== want.levels) problems.push('mipLevelCount ' + r.state.mipLevelCount)
    if (sm?.minFilter !== 'linear' || sm?.magFilter !== 'linear' || sm?.mipmapFilter !== 'linear') problems.push('sampler filters ' + JSON.stringify(sm))
    if (sm?.addressModeU !== 'clamp-to-edge' || sm?.addressModeV !== 'repeat') problems.push('sampler wraps ' + JSON.stringify(sm))
    if (r.gpuError) problems.push('gpu error ' + r.gpuError)
  }
  if (r.errors.length) problems.push(...r.errors.map(e => 'page: ' + e))
  const levels = r.levels.map(l => ({ level: l.level, width: l.width, height: l.height, data: decode(l.base64), hash: fnv(decode(l.base64)) }))
  if (levels[0]?.hash !== VEIL.level0Hash) problems.push('level 0 read back ' + levels[0]?.hash)
  // GL constants for wraps: WebGPU uses the same clamp/repeat pair.
  const probes = r.probes.map(p => {
    const e = probeError({ width: p.width, height: p.height, data: decode(p.base64) }, levels, arm, p.lod)
    const ok = e.max <= 2
    if (!ok) problems.push(`probe lod ${p.lod}: max error ${e.max} against effective lod ${effectiveLod(arm, p.lod)}`)
    // Which single level would fit best (for reading the cap directly).
    const fits = levels.map((_, k) => probeError({ width: p.width, height: p.height, data: decode(p.base64) }, levels.slice(0, k + 1), 'control', k).max)
    return { lod: p.lod, effectiveLod: effectiveLod(arm, p.lod), hash: fnv(decode(p.base64)), maxError: e.max, meanError: e.mean, ok, maxErrorPerLevel: fits }
  })
  // The candidate's level 1 must be the half-up box average of level 0.
  let level1 = null
  if (levels[1]) {
    const box = halve(levels[0])
    level1 = { hash: levels[1].hash, boxOfLevel0: fnv(box.data), equalsBox: fnv(box.data) === levels[1].hash, vsBox: levelDiff(box, levels[1]) }
    if (arm === 'candidate' && !level1.equalsBox) problems.push('level 1 is not the CPU box average of level 0')
  }
  return { problems, probes, levels, level1 }
}

// Same rule as src/veilSampling.ts halveLevel (tested equal in the test file).
export function halve({ data, width, height }) {
  const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out = new Uint8Array(w * h * 4)
  const sx = width > 1 ? 2 : 1, sy = height > 1 ? 2 : 1, n = sx * sy
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
    let sum = 0
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) sum += data[((y * sy + j) * width + x * sx + i) * 4 + c]
    out[(y * w + x) * 4 + c] = Math.floor((sum + (n >> 1)) / n)
  }
  return { data: out, width: w, height: h }
}

async function serve(dist) {
  const server = await preview({ root: process.cwd(), logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 } })
  return { server, url: `http://127.0.0.1:${server.httpServer.address().port}/` }
}

async function inspect(dir) {
  const built = await buildAll(dir, { masks: false })
  const out = { generated: new Date().toISOString(), commit: gitHead(), base: BASE, probes: {}, problems: [] }
  const levelSets = {}
  for (const n of ARMS) {
    const probe = await observed(built.builds[n], dir)
    out.probes[n] = { observerSha256: probe.observerSha256 }
    const { server, url } = await serve(probe.dist)
    try {
      for (const renderer of ['WebGL 2', 'WebGPU']) for (const view of ['Catedral', 'Caída']) {
        await waitForGpu()
        const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
        try {
          const p = await openPage(browser, url, renderer)
          await setScene(p.tab, { view })
          const r = renderer === 'WebGL 2' ? await p.tab.evaluate(pageInspectGl, PROBE_LODS) : await p.tab.evaluate(pageInspectGpu, PROBE_LODS)
          await p.tab.evaluate(async () => { for (let i = 0; i < 40; i++) await window.paint() })
          const observedState = await p.tab.evaluate(() => { window.__fx06Gpu?.(); return JSON.parse(JSON.stringify(window.__fx06)) })
          const v = verifyProbe(n, renderer, { ...r, observed: observedState, errors: p.errors })
          const key = `${n} ${renderer} ${view}`
          levelSets[key] = v.levels
          out.probes[n][`${renderer} ${view}`] = { backend: p.backend, state: r.state, observed: renderer === 'WebGL 2' ? observedState.gl : observedState.gpu, levels: v.levels.map(l => ({ level: l.level, width: l.width, height: l.height, hash: l.hash })), level1: v.level1, probes: v.probes, problems: v.problems }
          out.problems.push(...v.problems.map(x => `${key}: ${x}`))
          console.log(`${key.padEnd(30)} levels ${v.levels.length} probes ${v.probes.map(x => `${x.lod}:${x.maxError}`).join(' ')} ${v.problems.length ? 'PROBLEMS ' + v.problems.join('; ') : 'ok'}`)
          await p.context.close()
        } finally { await browser.close() }
      }
    } finally { await server.close() }
  }
  // Mip contents: candidate vs control per backend (level 0 and 1), and
  // against the archived QA_17 GPU level 1 (ANGLE Metal generation).
  out.levels = {}
  for (const renderer of ['WebGL 2', 'WebGPU']) {
    const c = levelSets[`control ${renderer} Catedral`], k = levelSets[`candidate ${renderer} Catedral`]
    if (!c || !k) continue
    out.levels[renderer] = { level0Equal: c[0].hash === k[0].hash, level1: levelDiff(c[1], k[1]), sameAcrossViews: ARMS.every(n => JSON.stringify(levelSets[`${n} ${renderer} Catedral`].map(l => l.hash)) === JSON.stringify(levelSets[`${n} ${renderer} Caída`].map(l => l.hash))) }
  }
  const qa17 = 'tasks/evidence/QA_17/inspect.json'
  if (existsSync(qa17) && levelSets['candidate WebGL 2 Catedral']) {
    const j = JSON.parse(await readFile(qa17, 'utf8'))
    const gpu1 = findLevel(j, 1)
    if (gpu1) out.levels.qa17 = { source: qa17, level1Hash: gpu1.hash, candidateVsQa17GpuLevel1: levelDiff({ ...gpu1, data: decode(gpu1.base64) }, levelSets['candidate WebGL 2 Catedral'][1]), controlEqualsQa17: levelSets['control WebGL 2 Catedral'][1].hash === fnv(decode(gpu1.base64)) }
  }
  out.ok = !out.problems.length
  await writeFile(join(dir, 'inspect.json'), JSON.stringify(out, null, 2) + '\n')
  console.log(JSON.stringify(out.levels, null, 1))
  return out.ok ? 0 : 1
}

// A GPU-generated level archived by QA_17's inspection (ANGLE Metal).
function findLevel(j, level) {
  const l = j.gpuLevels?.[level]
  return l?.base64 ? { ...l, hash: fnv(decode(l.base64)) } : null
}

// ------------------------------------------------------------- GPU sharing

function otherBrowsers() {
  try { return foreignChrome(execFileSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 }), process.pid) } catch { return -1 }
}
async function waitForGpu() {
  const t0 = Date.now(), max = Number(process.env.VEIL_WAIT_MAX || 3600) * 1000
  while (otherBrowsers() > 0 && Date.now() - t0 < max) await pause(15000)
  return Math.round((Date.now() - t0) / 1000)
}
// Run fn while sampling for foreign headless Chrome every 5 s.
async function watched(fn) {
  const waitedSeconds = await waitForGpu()
  const entry = { waitedSeconds, otherAtStart: otherBrowsers(), start: new Date().toISOString() }
  const samples = []
  const timer = setInterval(() => samples.push(otherBrowsers()), 5000)
  try { entry.result = await fn() } catch (e) { entry.failure = String(e?.stack || e) } finally { clearInterval(timer) }
  return Object.assign(entry, { overlapSamples: samples.filter(x => x > 0).length, samples: samples.length, end: new Date().toISOString() })
}

async function replayRun(dist, out, extra) {
  const { replay } = await import('./fountain-drift.mjs')
  return replay({ ...process.env, FOUNTAIN_RENDERERS: 'WebGL 2', ...extra, FOUNTAIN_DIST: dist, FOUNTAIN_DIR: out })
}

// ------------------------------------------------------------- steady frames

export const FRAME_POSES = 'wet-Catedral,wet-Pileta,dry-Pileta'
// 'WebGL 2 wet-Catedral' → 'WebGL2-wet-Catedral', as the replay names frames.
export const keyTag = key => key.replace(/^WebGL 2 /, 'WebGL2-').replace(/^WebGPU /, 'WebGPU-')
const imageName = (key, hash) => `${keyTag(key)}-${hash.slice(0, 12)}.png`

async function readReports(root) {
  const reports = {}
  if (!existsSync(root)) return reports
  for (const d of (await readdir(root, { withFileTypes: true })).filter(d => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const f = join(root, d.name, 'report.json')
    if (existsSync(f)) reports[d.name] = JSON.parse(await readFile(f, 'utf8'))
  }
  return reports
}

async function frames(dir) {
  const built = JSON.parse(await readFile(join(dir, 'builds.json'), 'utf8'))
  const fdir = join(dir, 'frames-runs')
  const schedule = []
  // Interleaved: control, candidate, then the mask builds.
  for (const n of ['control', 'candidate', 'control-no-veil', 'candidate-no-veil', 'candidate-gpu1']) {
    const e = await watched(async () => {
      const r = await replayRun(resolve(built.builds[n].dist), join(fdir, n), { FOUNTAIN_RENDERERS: 'WebGL 2,WebGPU', FOUNTAIN_POSES: process.env.VEIL_POSES || FRAME_POSES, FOUNTAIN_LAUNCHES: process.env.VEIL_LAUNCHES || '2', FOUNTAIN_REPEATS: process.env.VEIL_REPEATS || '6' })
      return { exit: r.ok ? 0 : 1, varied: r.varied, unstable: r.unstable, errors: r.errors }
    })
    schedule.push({ run: n, ...e })
    console.log(`${n}: exit ${e.result?.exit ?? 'failed'} ${e.failure ?? ''}`)
  }
  await writeFile(join(dir, 'frames-schedule.json'), JSON.stringify(schedule, null, 2) + '\n')
  return frameReport(dir, built)
}

// Steady image per arm, backend and pose; candidate vs control on and off
// the water (control vs control-no-veil mask), bytes and draws.
async function frameReport(dir, built) {
  const fdir = join(dir, 'frames-runs')
  const reports = await readReports(fdir)
  const out = { generated: new Date().toISOString(), commit: gitHead(), builds: Object.fromEntries(Object.entries(built.builds).map(([n, b]) => [n, { rev: b.resolved, bytes: b.bytes, index: b.files['index.html'] }])), poses: {} }
  const evid = resolve(process.env.VEIL_EVIDENCE || 'tasks/evidence/FX_06')
  await mkdir(join(evid, 'frames'), { recursive: true })
  for (const key of Object.keys(reports.control.poses)) {
    const load = async run => {
      const pose = reports[run]?.poses[key]
      const h = steady(pose)
      if (!h) return null
      const file = join(fdir, run, 'frames', imageName(key, h))
      const bytes = await readFile(file)
      const fr = reports[run].frames.filter(f => `${f.renderer} ${f.pose}` === key)
      return { hash: h, file, image: decodePng(bytes), png: bytes.length, stable: pose.distinct === 1, distinct: pose.variants.map(v => `${v.hash.slice(0, 12)}×${v.captures}`),
        draws: [...new Set(fr.map(f => f.draws))], submits: [...new Set(fr.map(f => f.submits))] }
    }
    const c = await load('control'), k = await load('candidate'), cw = await load('control-no-veil'), kw = await load('candidate-no-veil'), g = await load('candidate-gpu1')
    const row = out.poses[key] = {}
    for (const [n, x] of [['control', c], ['candidate', k], ['control-no-veil', cw], ['candidate-no-veil', kw], ['candidate-gpu1', g]]) if (x) row[n] = { hash: x.hash, stable: x.stable, distinct: x.distinct, pngBytes: x.png, draws: x.draws, submits: x.submits }
    if (c && k && cw) {
      row.effect = waterEffect(c.image, k.image, cw.image)
      row.identical = c.hash === k.hash
      row.noVeilIdentical = cw && kw ? cw.hash === kw.hash : null
      const mask = waterMask(c.image, cw.image)
      let sum = 0
      for (const p of mask) for (let i = 0; i < 3; i++) sum += Math.abs(k.image.data[p * k.image.channels + i] - c.image.data[p * c.image.channels + i])
      row.effect.meanAbsOnWater = mask.size ? sum / (mask.size * 3) : null
      // Mip contents: candidate with GPU level 1 vs candidate.
      if (g) row.gpuLevel1 = { identicalToCandidate: g.hash === k.hash, vsCandidate: waterEffect(k.image, g.image, cw.image) }
      const q = QA17_FRAMES[key]
      if (q) {
        // Pixel comparisons with QA_17's archived steady frames, split by the
        // water mask (the base revision changed other scenery since QA_17).
        const qa = async n => decodePng(await readFile(join('tasks/evidence/QA_17/frames', `${keyTag(key)}-${n}-${q[n]}.png`)))
        const prod = await qa('production'), lod = await qa('lod-0-1')
        const split = (a, b) => { const d = [...deltas(a, b).keys()]; return { onWater: d.filter(p => mask.has(p)).length, offWater: d.filter(p => !mask.has(p)).length } }
        row.qa17 = { controlEqualsQa17Production: c.hash.startsWith(q.production), candidateEqualsQa17Lod01: k.hash.startsWith(q['lod-0-1']), gpuLevel1EqualsQa17Lod01: g ? g.hash.startsWith(q['lod-0-1']) : null,
          controlVsProduction: split(prod, c.image), candidateVsLod01: split(lod, k.image), gpuLevel1VsLod01: g ? split(lod, g.image) : null }
      }
      const tag = keyTag(key)
      for (const [n, x] of [['control', c], ['candidate', k]]) await cp(x.file, join(evid, 'frames', `${tag}-${n}-${x.hash.slice(0, 12)}.png`))
      if (mask.size) {
        const box = boxOf(mask, c.image.width, c.image.height, 16)
        const save = async (n, im) => writeFile(join(evid, 'frames', `${tag}-crop-${n}.png`), encodePng(im.width, im.height, im.data))
        await save('control', crop(c.image, box, 2)); await save('candidate', crop(k.image, box, 2))
        await save('diff-x8', crop(k.image, box, 2, (v, px) => v.map((x, i) => Math.min(255, Math.abs(x - c.image.data[px * c.image.channels + i]) * 8))))
        row.crop = box
      }
    }
    const e = row.effect
    console.log(`${key.padEnd(22)} control ${c?.hash.slice(0, 12)}${c?.stable ? '' : '*'} candidate ${k?.hash.slice(0, 12)}${k?.stable ? '' : '*'} ${row.identical ? 'IDENTICAL' : e ? `water ${e.changedOnWater}/${e.waterPixels} off ${e.changedOffWater} max ${e.maxByChannel} veil ${(e.veilContribution * 100).toFixed(1)}% mean ${e.meanAbsOnWater?.toFixed(2)}` : ''} draws ${row.control?.draws}/${row.candidate?.draws}`)
  }
  await writeFile(join(evid, 'frames.json'), JSON.stringify(out, null, 2) + '\n')
  return 0
}

// Box of the 2nd–98th percentile of x and y: ignores sparse veil pixels in
// reflections and post-processing far from the sheet.
export function coreBox(mask, width) {
  const xs = [], ys = []
  for (const p of mask) { xs.push(p % width); ys.push((p / width) | 0) }
  if (!xs.length) return null
  xs.sort((a, b) => a - b); ys.sort((a, b) => a - b)
  const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]
  return [q(xs, 0.02), q(ys, 0.02), q(xs, 0.98), q(ys, 0.98)]
}
// A review window of at most w×h centred on the centroid of the pixel set.
export function windowAt(pixels, width, height, w, h) {
  let sx = 0, sy = 0, n = 0
  for (const p of pixels) { sx += p % width; sy += (p / width) | 0; n++ }
  if (!n) return null
  const cx = Math.round(sx / n), cy = Math.round(sy / n)
  const x0 = Math.max(0, Math.min(width - w, cx - (w >> 1))), y0 = Math.max(0, Math.min(height - h, cy - (h >> 1)))
  return [x0, y0, Math.min(width, x0 + w) - 1, Math.min(height, y0 + h) - 1]
}

export function boxOf(mask, width, height, pad) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
  for (const p of mask) { const x = p % width, y = (p / width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  return [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(width - 1, x1 + pad), Math.min(height - 1, y1 + pad)]
}

// ------------------------------------------------------------- timing

// CPU-side cost of one lighting.render() (the rainAudit 'sample' event) in
// headless Chrome on this machine, after warm-up. Not GPU time.
async function timing(dir) {
  const built = JSON.parse(await readFile(join(dir, 'builds.json'), 'utf8'))
  const rounds = Number(process.env.VEIL_TIMING_ROUNDS || 3), calls = 60
  const out = { generated: new Date().toISOString(), commit: gitHead(), note: 'Headless Chrome on this Mac, not GPU time. render*: CPU ms per lighting.render() (sample event), 60 calls after 30 warm-up calls; most calls are below the 0.1 ms timer resolution, so mean and p90 are reported. frame*: real interval of 120 animated frames (scene time +1/60 s per paint, vsync-paced). Values are medians over rounds; arms alternate within each round.', rows: [] }
  for (let r = 0; r < rounds; r++) for (const renderer of ['WebGL 2', 'WebGPU']) for (const n of r % 2 ? [...ARMS].reverse() : ARMS) for (const pose of ['wet-Catedral', 'wet-Pileta']) {
    const { server, url } = await serve(resolve(built.builds[n].dist))
    await waitForGpu()
    const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
    try {
      const p = await openPage(browser, url, renderer, { fixedClock: false })
      await setScene(p.tab, { view: pose.includes('Catedral') ? 'Catedral' : 'Pileta' })
      const ms = await p.tab.evaluate(async calls => {
        const c = document.querySelector('canvas'), now = () => window.__realNow()
        for (let i = 0; i < 30; i++) c.dispatchEvent(new Event('sample'))
        await window.paint()
        const t = []
        for (let i = 0; i < calls; i++) { const a = now(); c.dispatchEvent(new Event('sample')); t.push(now() - a); if (i % 10 === 9) await window.paint() }
        t.sort((a, b) => a - b)
        // Animated frames: scene time advances 1/60 s per paint, so every
        // frame runs animate() and a full render; real interval per frame.
        const f = []
        let last = now()
        for (let i = 0; i < 120; i++) { window.sim += 1000 / 60; await window.paint(); const x = now(); f.push(x - last); last = x }
        f.sort((a, b) => a - b)
        const mean = a => a.reduce((x, y) => x + y, 0) / a.length
        return { median: t[t.length >> 1], mean: mean(t), p90: t[Math.floor(t.length * 0.9)], frameMedian: f[f.length >> 1], frameMean: mean(f), frameP90: f[Math.floor(f.length * 0.9)], framesOver20ms: f.filter(x => x > 20).length }
      }, calls).catch(e => ({ error: String(e) }))
      out.rows.push({ round: r + 1, renderer, arm: n, pose, ...ms, errors: p.errors })
      console.log(`round ${r + 1} ${renderer} ${n} ${pose}: ${JSON.stringify(ms)}`)
      await p.context.close()
    } finally { await browser.close(); await server.close() }
  }
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] }
  out.medians = {}
  for (const renderer of ['WebGL 2', 'WebGPU']) for (const pose of ['wet-Catedral', 'wet-Pileta']) for (const n of ARMS) {
    const rows = out.rows.filter(x => x.renderer === renderer && x.pose === pose && x.arm === n && x.median !== undefined)
    const r = v => Math.round(v * 100) / 100
    out.medians[`${renderer} ${pose} ${n}`] = { renderMean: r(med(rows.map(x => x.mean))), renderP90: r(med(rows.map(x => x.p90))), frameMedian: r(med(rows.map(x => x.frameMedian))), frameP90: r(med(rows.map(x => x.frameP90))), framesOver20ms: rows.map(x => x.framesOver20ms) }
  }
  await writeFile(resolve(process.env.VEIL_EVIDENCE || 'tasks/evidence/FX_06', 'timing.json'), JSON.stringify(out, null, 2) + '\n')
  console.log(out.medians)
  return 0
}

// ------------------------------------------------------------- motion

// Synchronized sequences. Every arm renders the same scene times and
// camera steps. Fixed steps of 1/30 s; camera moves along the Catedral
// approach (slider) with time advancing, and with time frozen.
export const SEQUENCES = {
  'lower-streams': { view: 'Caída', rain: true, steps: 24, dt: 1000 / 30 },
  'lower-streams-dry': { view: 'Caída', rain: false, steps: 24, dt: 1000 / 30 },
  'pileta': { view: 'Pileta', rain: true, steps: 24, dt: 1000 / 30 },
  'cascadas': { view: 'Cascadas', rain: true, steps: 24, dt: 1000 / 30 },
  'catedral-distant': { view: 'Catedral', rain: true, steps: 24, dt: 1000 / 30 },
  'catedral-approach': { view: 'Catedral', rain: true, steps: 24, dt: 1000 / 30, slider: [0, 46] },
  'catedral-approach-frozen': { view: 'Catedral', rain: true, steps: 24, dt: 0, slider: [0, 46] },
}
export const MOTION_ARMS = ['control', 'candidate', 'control-no-veil']

export function stepsOf(seq) {
  return Array.from({ length: seq.steps }, (_, i) => ({ i, offset: Math.round(i * seq.dt), slider: seq.slider ? Math.round(seq.slider[0] + (seq.slider[1] - seq.slider[0]) * i / (seq.steps - 1)) : null }))
}

async function captureSequence(url, renderer, name, reducedMotion) {
  const seq = SEQUENCES[name]
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const p = await openPage(browser, url, renderer, { reducedMotion })
    await setScene(p.tab, { view: seq.view, rain: seq.rain })
    const shots = []
    const start = await p.tab.evaluate(() => window.sim)
    for (const s of stepsOf(seq)) {
      await p.tab.evaluate(async ({ sim, slider }) => {
        if (slider !== null) { const r = document.querySelector('input[type=range]'); r.value = String(slider); r.dispatchEvent(new Event('input')) }
        window.sim = sim
        await window.paint()
        document.querySelector('canvas').dispatchEvent(new Event('sample'))
        await window.paint(); await window.paint()
      }, { ...s, sim: start + s.offset })
      const png = await p.tab.screenshot()
      shots.push({ ...s, sim: start + s.offset, png })
    }
    await p.context.close()
    return { shots, errors: p.errors, backend: p.backend }
  } finally { await browser.close() }
}

const luma = (im, p) => 0.299 * im.data[p * im.channels] + 0.587 * im.data[p * im.channels + 1] + 0.114 * im.data[p * im.channels + 2]

// Temporal and spatial indicators on a pixel set, over an ordered sequence.
// change: mean |Δ luma| between consecutive frames. flicker: mean
// |f(t+1) − 2f(t) + f(t−1)|, high when pixels oscillate rather than move.
// sparkle: pixels brighter by > 24 than the mean of their 8 neighbours,
// per frame; toggles: such pixels that switch state between frames.
// detail: mean |Laplacian| of luma (spatial granularity).
export function temporalMetrics(images, pixels) {
  const list = [...pixels]
  const n = images.length
  if (!list.length || n < 2) return null
  const L = images.map(im => Float32Array.from(list, p => luma(im, p)))
  let change = 0, flicker = 0, toggles = 0, sparkle = 0, detail = 0
  const w = images[0].width
  const sparkSets = images.map(im => {
    const s = new Uint8Array(list.length)
    list.forEach((p, k) => {
      const x = p % w, y = (p / w) | 0
      if (x < 1 || y < 1 || x >= w - 1 || y >= im.height - 1) return
      let m = 0
      for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) m += luma(im, p + dy * w + dx)
      const c = luma(im, p)
      detail += Math.abs(8 * c - m) / 8
      if (c - m / 8 > 24) s[k] = 1
    })
    return s
  })
  for (let t = 1; t < n; t++) for (let k = 0; k < list.length; k++) { change += Math.abs(L[t][k] - L[t - 1][k]); if (sparkSets[t][k] !== sparkSets[t - 1][k]) toggles++ }
  for (let t = 1; t < n - 1; t++) for (let k = 0; k < list.length; k++) flicker += Math.abs(L[t + 1][k] - 2 * L[t][k] + L[t - 1][k])
  for (const s of sparkSets) for (const v of s) sparkle += v
  const r = x => Math.round(x * 1000) / 1000
  return { pixels: list.length, frames: n, change: r(change / ((n - 1) * list.length)), flicker: n > 2 ? r(flicker / ((n - 2) * list.length)) : null,
    sparklePerFrame: r(sparkle / n), togglesPerFrame: r(toggles / (n - 1)), detail: r(detail / (n * list.length)) }
}

// Animated PNG of equal-sized RGB frames (APNG, no blending).
export function encodeApng(width, height, frames, delayMs = 100) {
  const base = frames.map(f => encodePng(width, height, f))
  const chunks = b => { const out = []; for (let o = 8; o < b.length;) { const len = b.readUInt32BE(o); out.push({ type: b.toString('latin1', o + 4, o + 8), data: b.subarray(o + 8, o + 8 + len) }); o += 12 + len } return out }
  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (name, data) => { const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(name, 'latin1'), data]), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]) }
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])]
  const first = chunks(base[0])
  parts.push(chunk('IHDR', first.find(c => c.type === 'IHDR').data))
  const actl = Buffer.alloc(8); actl.writeUInt32BE(frames.length, 0); actl.writeUInt32BE(0, 4)
  parts.push(chunk('acTL', actl))
  let seq = 0
  base.forEach((b, i) => {
    const fc = Buffer.alloc(26)
    fc.writeUInt32BE(seq++, 0); fc.writeUInt32BE(width, 4); fc.writeUInt32BE(height, 8); fc.writeUInt32BE(0, 12); fc.writeUInt32BE(0, 16)
    fc.writeUInt16BE(delayMs, 20); fc.writeUInt16BE(1000, 22); fc[24] = 0; fc[25] = 0
    parts.push(chunk('fcTL', fc))
    for (const c of chunks(b).filter(c => c.type === 'IDAT')) {
      if (i === 0) parts.push(chunk('IDAT', c.data))
      else { const s = Buffer.alloc(4); s.writeUInt32BE(seq++); parts.push(chunk('fdAT', Buffer.concat([s, c.data]))) }
    }
  })
  parts.push(chunk('IEND', Buffer.alloc(0)))
  return Buffer.concat(parts)
}

// Side by side: control | candidate | |candidate − control| × 4, same box.
export function triptych(c, k, box, scale = 1) {
  const a = crop(c, box, scale), b = crop(k, box, scale)
  const d = crop(k, box, scale, (v, px) => v.map((x, i) => Math.min(255, Math.abs(x - c.data[px * c.channels + i]) * 4)))
  const gap = 4, w = a.width * 3 + gap * 2, h = a.height, out = new Uint8Array(w * h * 3).fill(255)
  for (const [j, im] of [a, b, d].entries()) for (let y = 0; y < h; y++) out.set(im.data.subarray(y * im.width * 3, (y + 1) * im.width * 3), (y * w + j * (a.width + gap)) * 3)
  return { width: w, height: h, data: out }
}

async function motion(dir) {
  const built = JSON.parse(await readFile(join(dir, 'builds.json'), 'utf8'))
  const mdir = join(dir, 'motion'), evid = resolve(process.env.VEIL_EVIDENCE || 'tasks/evidence/FX_06')
  await mkdir(join(evid, 'motion'), { recursive: true })
  const names = (process.env.VEIL_SEQUENCES || Object.keys(SEQUENCES).join(',')).split(',')
  const renderers = (process.env.VEIL_RENDERERS || 'WebGL 2,WebGPU').split(',')
  const out = { generated: new Date().toISOString(), commit: gitHead(), sequences: SEQUENCES, runs: [], metrics: {}, reducedMotion: {} }
  const servers = {}
  try {
    for (const n of [...MOTION_ARMS, 'candidate-no-veil']) servers[n] = await serve(resolve(built.builds[n].dist))
    for (const renderer of renderers) for (const name of names) {
      const shots = {}
      const order = out.runs.length % 2 ? [...MOTION_ARMS].reverse() : MOTION_ARMS
      for (const n of order) {
        const e = await watched(() => captureSequence(servers[n].url, renderer, name, 'no-preference'))
        if (e.failure) { out.runs.push({ renderer, name, arm: n, ...e }); console.log(`${renderer} ${name} ${n} FAILED ${e.failure}`); continue }
        shots[n] = e.result.shots
        const sdir = join(mdir, `${renderer.replace(' ', '')}-${name}`, n)
        await mkdir(sdir, { recursive: true })
        for (const s of e.result.shots) await writeFile(join(sdir, `${String(s.i).padStart(2, '0')}.png`), s.png)
        const { result, ...meta } = e
        out.runs.push({ renderer, name, arm: n, ...meta, errors: e.result.errors, backend: e.result.backend, hashes: e.result.shots.map(s => pixelHash(decodePng(s.png)).slice(0, 12)) })
      }
      if (!shots.control || !shots.candidate || !shots['control-no-veil']) continue
      const im = Object.fromEntries(Object.entries(shots).map(([n, list]) => [n, list.map(s => decodePng(s.png))]))
      // Veil pixels: union over steps of control vs control-no-veil.
      const veil = new Set()
      im.control.forEach((c, t) => { for (const p of waterMask(c, im['control-no-veil'][t])) veil.add(p) })
      const width = im.control[0].width, height = im.control[0].height
      const core = coreBox(veil, width)
      const lowerY = core[1] + (core[3] - core[1]) * 2 / 3
      const lower = new Set([...veil].filter(p => { const x = p % width, y = (p / width) | 0; return y >= lowerY && y <= core[3] && x >= core[0] && x <= core[2] }))
      const small = (core[2] - core[0]) < 160 && (core[3] - core[1]) < 100
      const box = small ? [Math.max(0, core[0] - 12), Math.max(0, core[1] - 12), Math.min(width - 1, core[2] + 12), Math.min(height - 1, core[3] + 12)] : windowAt(lower, width, height, 360, 200)
      const key = `${renderer} ${name}`
      const perStep = im.control.map((c, t) => { const d = deltas(c, im.candidate[t]); return { changed: d.size, onVeil: [...d.keys()].filter(p => veil.has(p)).length } })
      out.metrics[key] = { veilPixels: veil.size, lowerPixels: lower.size, core, box, lowerFromY: Math.round(lowerY), perStep,
        control: { veil: temporalMetrics(im.control, veil), lower: temporalMetrics(im.control, lower) },
        candidate: { veil: temporalMetrics(im.candidate, veil), lower: temporalMetrics(im.candidate, lower) } }
      const m = out.metrics[key]
      m.ratio = {}
      for (const region of ['veil', 'lower']) for (const k of ['change', 'flicker', 'sparklePerFrame', 'togglesPerFrame', 'detail']) {
        const a = m.control[region]?.[k], b = m.candidate[region]?.[k]
        m.ratio[`${region}.${k}`] = a ? Math.round(b / a * 1000) / 1000 : null
      }
      const scale = small ? 3 : 1
      const strips = im.control.map((c, t) => triptych(c, im.candidate[t], box, scale))
      const file = `${renderer.replace(' ', '')}-${name}.png`
      await writeFile(join(evid, 'motion', file), encodeApng(strips[0].width, strips[0].height, strips.map(s => s.data), 100))
      m.apng = `motion/${file}`
      console.log(`${key.padEnd(36)} veil ${veil.size} lower ${lower.size} ratio ${JSON.stringify(m.ratio)}`)
      await writeFile(join(evid, 'motion.json'), JSON.stringify(out, null, 2) + '\n')
    }
    // Reduced motion: the same lower-streams sequence with prefers-reduced-motion.
    for (const renderer of renderers) for (const n of ['control', 'candidate']) {
      const e = await watched(() => captureSequence(servers[n].url, renderer, 'lower-streams', 'reduce'))
      if (e.failure) { out.reducedMotion[`${renderer} ${n}`] = { failure: e.failure }; continue }
      const reduce = e.result.shots.map(s => pixelHash(decodePng(s.png)).slice(0, 12))
      const normal = out.runs.find(r => r.renderer === renderer && r.name === 'lower-streams' && r.arm === n)?.hashes
      out.reducedMotion[`${renderer} ${n}`] = { reduce, sameAsNoPreference: normal ? reduce.map((h, i) => h === normal[i]) : null, distinct: new Set(reduce).size, errors: e.result.errors, overlapSamples: e.overlapSamples }
      console.log(`reduced motion ${renderer} ${n}: ${new Set(reduce).size} distinct of ${reduce.length}; equal to no-preference at ${normal ? reduce.filter((h, i) => h === normal[i]).length : '?'} steps`)
    }
  } finally { for (const s of Object.values(servers)) await s.server.close() }
  await writeFile(join(evid, 'motion.json'), JSON.stringify(out, null, 2) + '\n')
  return 0
}

// Rebuild one sequence's APNG from the saved frames with a fixed box, e.g.
// VEIL_STRIP='WebGPU catedral-distant' VEIL_BOX=540,300,739,569 VEIL_SCALE=1.
async function rebuildStrip(dir) {
  const [renderer, name] = [process.env.VEIL_STRIP.replace(/ \S+$/, ''), process.env.VEIL_STRIP.split(' ').at(-1)]
  const box = process.env.VEIL_BOX.split(',').map(Number), scale = Number(process.env.VEIL_SCALE || 1)
  const sdir = join(dir, 'motion', `${renderer.replace(' ', '')}-${name}`)
  const load = async arm => Promise.all((await readdir(join(sdir, arm))).sort().map(async f => decodePng(await readFile(join(sdir, arm, f)))))
  const c = await load('control'), k = await load('candidate')
  const strips = c.map((im, t) => triptych(im, k[t], box, scale))
  const evid = resolve(process.env.VEIL_EVIDENCE || 'tasks/evidence/FX_06'), file = `motion/${renderer.replace(' ', '')}-${name}.png`
  await writeFile(join(evid, file), encodeApng(strips[0].width, strips[0].height, strips.map(x => x.data), 100))
  const mj = join(evid, 'motion.json'), m = JSON.parse(await readFile(mj, 'utf8'))
  Object.assign(m.metrics[`${renderer} ${name}`], { box, apngBox: box, apngScale: scale, apng: file })
  await writeFile(mj, JSON.stringify(m, null, 2) + '\n')
  console.log(file, box, scale)
  return 0
}

// ------------------------------------------------------------- plan, campaign

const LAUNCHES = 18 * 3
export const PLAN = {
  arms: { control: `claim revision ${BASE}, unchanged`, candidate: 'HEAD: src/veilSampling.ts limits the veil to an explicit two-level chain (levels 0–1, trilinear)' },
  builds: 'Each arm is the normal Vite production build of its revision (git archive). No hooks, no injected scripts. The candidate build equals dist/. The replay harness (tools/fountain-drift.mjs) freezes time and counts draws identically for both arms, as in QA_13–QA_17.',
  design: 'Rainy Catedral, WebGL 2 (three WebGPURenderer fallback). 18 batches; each batch runs both arms once, order by rotation() (control first on even batches, then reversed per cycle). Each run: 3 fresh Chrome launches × 48 captures. 54 launches and 2,592 captures per arm. Pileta separately: rainy Pileta, WebGL 2, 6 batches of the same size (18 launches, 864 captures per arm). Fixed in advance: no early stopping, no retries, no batch dropped, no pooling across poses.',
  primary: { contrast: 'candidate vs control, rainy Catedral WebGL 2', level: 'launch (launches with any capture off the arm reference)', test: 'Fisher exact, two-sided', alpha: 0.05 },
  secondary: [{ contrast: 'candidate vs control, rainy Pileta WebGL 2', level: 'launch', test: 'Fisher exact, two-sided', alpha: 0.05, role: 'separate confirmation, never pooled' }, { contrast: 'capture-level Fisher for both poses', role: 'descriptive; captures within a launch are not independent' }],
  decision: {
    reduction: 'Primary p < 0.05 with fewer launches with events under the candidate, and the candidate build verified (inspect) as two-level.',
    increase: 'Primary p < 0.05 with more launches with events under the candidate.',
    otherwise: 'Inconclusive. No claim of equivalence.',
  },
  sparse: { minimumControlLaunchesForSignificance: minimumDetectable(LAUNCHES), launchesPerArm: LAUNCHES, pileta: { launchesPerArm: 18, minimumControlLaunchesForSignificance: minimumDetectable(18) },
    rule: `With 54 launches per arm, even zero candidate events reaches p < 0.05 only if the control has at least ${minimumDetectable(LAUNCHES)} launches with events (Pileta: ${minimumDetectable(18)} of 18). Below that a comparison is underpowered and reported as inconclusive; zero control events makes it uninformative.` },
  overlap: 'Each run waits for no foreign headless Chrome and samples every 5 s. Sensitivity: the contrast is recomputed without runs that overlapped; if its category changes, the result is reported as contested and not decision-grade.',
  failures: 'Every run is kept whatever its exit, with schedules, hashes and alternative frames. No masks for acceptance: the event count is every capture off the arm reference. Water / non-water classes (no-veil mask of the same revision) are descriptive only.',
  baselines: 'No baseline or existing tool is changed. WebGPU is measured in frames, timing and motion only; WebGPU bronze variation is reported separately and is not an event in this campaign.',
}

async function campaign(dir) {
  const built = JSON.parse(await readFile(join(dir, 'builds.json'), 'utf8'))
  if (built.candidate !== 'HEAD' || built.builds.candidate.resolved !== gitHead()) throw Error('builds.json is not from the committed HEAD: run build again')
  const cdir = resolve(dir, process.env.VEIL_CAMPAIGN || 'campaign')
  await mkdir(cdir, { recursive: true })
  const batches = Number(process.env.VEIL_BATCHES || 18), prefix = process.env.VEIL_PREFIX || 'c'
  const schedulePath = join(cdir, 'schedule.json')
  if (existsSync(schedulePath)) throw Error(`${schedulePath} exists: a campaign is never resumed or extended`)
  const schedule = []
  for (let b = 0; b < batches; b++) {
    for (const [position, n] of rotation(ARMS, b).entries()) {
      const tag = `${prefix}${b + 1}__${n}`
      console.log(`== ${tag} (${position + 1}/2)`)
      const e = await watched(async () => {
        const r = await replayRun(resolve(built.builds[n].dist), join(cdir, 'runs', tag), { FOUNTAIN_POSES: process.env.VEIL_POSE || 'wet-Catedral', FOUNTAIN_LAUNCHES: process.env.VEIL_LAUNCHES || '3', FOUNTAIN_REPEATS: process.env.VEIL_REPEATS || '48' })
        return { exit: r.ok ? 0 : 1, errors: r.errors?.length ?? 0, varied: r.varied ?? [] }
      })
      const { result, ...meta } = e
      schedule.push({ batch: `${prefix}${b + 1}`, position: position + 1, variant: n, run: tag, index: built.builds[n].files['index.html'], ...meta, ...(result ?? { exit: 2 }) })
      await writeFile(schedulePath, JSON.stringify(schedule, null, 2) + '\n')
    }
  }
  return campaignExit(schedule)
}

export function category(row, base, alpha = 0.05) {
  const p = contrast(row, base).launches
  if (p < alpha) return row.launchesWithEvents < base.launchesWithEvents ? 'reduction' : 'increase'
  return 'inconclusive'
}

// Water masks per pose from the steady frames of each revision.
async function masks(dir) {
  const fdir = join(dir, 'frames-runs'), reports = await readReports(fdir)
  const out = {}
  for (const arm of ARMS) {
    const a = reports[arm], w = reports[`${arm}-no-veil`]
    if (!a || !w) continue
    for (const key of Object.keys(a.poses)) {
      const c = steady(a.poses[key]), v = steady(w.poses[key])
      if (!c || !v) continue
      const load = async (run, h) => decodePng(await readFile(join(fdir, run, 'frames', imageName(key, h))))
      out[`${arm} ${key}`] = waterMask(await load(arm, c), await load(`${arm}-no-veil`, v))
    }
  }
  return out
}

async function findImage(root, runs, key, hash) {
  for (const r of runs) { const f = join(root, r, 'frames', imageName(key, hash)); if (existsSync(f)) return f }
  return null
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
      const m = mask[`${n} ${key}`]
      const classes = {}
      for (const h of new Set(ev.map(e => e.hash))) {
        const f = await findImage(root, v.batches, key, h)
        if (!f || !refImage) { classes[h] = { class: 'unclassified', missing: true }; continue }
        const c = classify(refImage, decodePng(await readFile(f)), m ?? new Set())
        classes[h] = m ? c : { ...c, class: 'unclassified' }
      }
      out.events[key][n] = { reference: ref, referenceImage: refFile && relative(process.cwd(), refFile), alternatives: classes, events: ev.map(e => ({ ...e, class: classes[e.hash]?.class })) }
      const row = out.comparisons[key][n]
      for (const c of ['water', 'non-water', 'unclassified']) row[c] = ev.filter(e => classes[e.hash]?.class === c).length
    }
    const rows = out.comparisons[key]
    if (rows.candidate && rows.control) out.contrasts[key] = { 'candidate vs control': { ...contrast(rows.candidate, rows.control), category: category(rows.candidate, rows.control) } }
  }
  return out
}

async function summary(dir) {
  const cdir = resolve(dir, process.env.VEIL_CAMPAIGN || 'campaign')
  const root = join(cdir, 'runs')
  const reports = await readReports(root)
  const mask = await masks(dir)
  const schedulePath = join(cdir, 'schedule.json')
  const schedule = existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : null
  const all = await analyse(reports, root, mask)
  const skip = contested(schedule)
  let overlapSensitivity = null
  if (skip.size) {
    const r = await analyse(Object.fromEntries(Object.entries(reports).filter(([k]) => !skip.has(k))), root, mask)
    overlapSensitivity = { excluded: [...skip], contrasts: r.contrasts }
  }
  const out = { generated: new Date().toISOString(), commit: gitHead(), plan: PLAN, runs: Object.keys(reports), schedule, ...all, overlapSensitivity }
  await writeFile(join(cdir, process.env.VEIL_SUMMARY || 'summary.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.comparisons)) {
    for (const [n, x] of Object.entries(rows)) {
      const pb = Object.values(out.batches[key][n]).map(b => b.launchesWithEvents).join(' ')
      console.log(`${key.padEnd(20)} ${n.padEnd(10)} ${x.events}/${x.captures} (water ${x.water}, non-water ${x['non-water']}, unclassified ${x.unclassified}) launches ${x.launchesWithEvents}/${x.launches} per batch [${pb}] alt ${x.alternatives.join(',') || '-'} errors ${x.errors} exits ${x.exits.join('')}`)
    }
    for (const [c, p] of Object.entries(out.contrasts[key] ?? {})) console.log(`  ${c} p(launches) ${p.launches.toExponential(2)} p(captures) ${p.captures.toExponential(2)} ${p.category}`)
  }
  if (overlapSensitivity) console.log('without contested runs', overlapSensitivity.excluded.join(' '), JSON.stringify(overlapSensitivity.contrasts))
  return out
}

// ------------------------------------------------------------- CLI

async function main() {
  const [mode = 'summary'] = process.argv.slice(2)
  const dir = resolve(process.env.VEIL_DIR || 'qa-output/FX_06')
  await mkdir(dir, { recursive: true })
  if (mode === 'build') {
    const b = await buildAll(dir)
    await writeFile(join(dir, 'builds.json'), JSON.stringify(summaryOfBuilds(b), null, 2) + '\n')
    for (const [n, x] of Object.entries(b.builds)) console.log(n.padEnd(18), x.resolved.slice(0, 12), 'index.html', x.files['index.html'].slice(0, 12), 'bytes', x.bytes.total, 'js', x.bytes.js)
    console.log('candidate = dist/:', b.candidateMatchesDist, '| changed production paths:', b.changedProductionPaths.join(', '))
  } else if (mode === 'inspect') process.exitCode = await inspect(dir)
  else if (mode === 'frames') process.exitCode = await frames(dir)
  else if (mode === 'frame-report') process.exitCode = await frameReport(dir, JSON.parse(await readFile(join(dir, 'builds.json'), 'utf8')))
  else if (mode === 'timing') process.exitCode = await timing(dir)
  else if (mode === 'motion') process.exitCode = await motion(dir)
  else if (mode === 'strip') process.exitCode = await rebuildStrip(dir)
  else if (mode === 'plan') await writeFile(resolve(process.env.VEIL_EVIDENCE || 'tasks/evidence/FX_06', 'plan.json'), JSON.stringify({ written: new Date().toISOString(), commit: gitHead(), ...PLAN }, null, 2) + '\n')
  else if (mode === 'campaign') process.exitCode = await campaign(dir)
  else if (mode === 'summary') await summary(dir)
  else throw Error('Unknown mode ' + mode)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
