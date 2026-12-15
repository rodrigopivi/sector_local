import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createServer } from 'vite'
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, DoubleSide } from 'three/webgpu'
import { halveLevel, mipChain, limitLevels, VEIL_LEVELS } from '../src/veilSampling.ts'
import {
  ARMS, BASE, EXPECT, VEIL, GLC, PLAN, SEQUENCES, NO_VEIL, LIMIT_CALL, ALLOWED,
  observer, observerSource, inject, strip, checkBuilds, halve, trilinear, effectiveLod, probeError, levelDiff,
  temporalMetrics, encodeApng, triptych, stepsOf, keyTag, coreBox, windowAt, category, fnv,
} from '../tools/veil-candidate.mjs'
import { qa16Chain } from '../tools/fountain-mipmaps.mjs'
import { rotation } from '../tools/fountain-veil.mjs'
import { decodePng } from '../tools/capture.mjs'

// The real veil, built by the production module through Vite's SSR loader
// (the sources use extensionless imports).
let server, spray
before(async () => {
  server = await createServer({ root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, entries: [] } })
  const { fountainSpray } = await server.ssrLoadModule('/src/fountainSpray.ts')
  const { streams, levels } = await server.ssrLoadModule('/src/fountainModel.ts')
  const jets = []
  for (let i = 1; i < levels.length; i++) jets.push(...streams(i))
  spray = fountainSpray(jets)
})
after(async () => { await server?.close() })

const random = (n, seed = 7) => { const a = new Uint8Array(n); let s = seed; for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a[i] = s >>> 24 } return a }

test('halveLevel is a half-up 2×2 box filter, equal to QA_16’s CPU chain', () => {
  const tiny = { data: Uint8Array.from([0, 1, 2, 3, 1, 1, 2, 3, 0, 0, 3, 3, 1, 2, 2, 255]), width: 2, height: 2 }
  // Sums 2, 4, 9, 264 over 4 texels → 0.5 rounds up to 1, 1, 2.25 → 2, 66 → 66.
  assert.deepEqual([...halveLevel(tiny).data], [1, 1, 2, 66])
  const data = random(64 * 256 * 4)
  const chain = mipChain({ data, width: 64, height: 256 }, 9)
  const cpu = qa16Chain(data, 64, 256)
  assert.equal(chain.length, 9)
  chain.forEach((l, i) => { assert.equal(l.width, cpu[i].width); assert.equal(l.height, cpu[i].height); assert.deepEqual([...l.data], [...cpu[i].data]) })
  assert.deepEqual([...halve(chain[0]).data], [...chain[1].data], 'the tool’s halve() is the same rule')
  // Unit sides average 2 texels, never 4.
  assert.deepEqual([...halveLevel({ data: Uint8Array.from([10, 20, 30, 40, 11, 21, 31, 41]), width: 1, height: 2 }).data], [11, 21, 31, 41])
})

test('limitLevels gives an explicit two-level chain and changes nothing else', () => {
  assert.equal(VEIL_LEVELS, 2)
  const data = random(8 * 16 * 4)
  const t = new DataTexture(data, 8, 16)
  t.wrapT = RepeatWrapping; t.generateMipmaps = true; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter
  const v = t.version
  assert.equal(limitLevels(t), t)
  assert.equal(t.mipmaps.length, 2)
  assert.equal(t.mipmaps[0].data, data, 'level 0 is the image itself')
  assert.deepEqual([t.mipmaps[1].width, t.mipmaps[1].height], [4, 8])
  assert.equal(t.generateMipmaps, false)
  assert.equal(t.minFilter, LinearMipmapLinearFilter)
  assert.equal(t.magFilter, LinearFilter)
  assert.equal(t.wrapS, ClampToEdgeWrapping)
  assert.equal(t.wrapT, RepeatWrapping)
  assert.ok(t.version > v, 'upload requested')
  // levels <= 0 reverts to three's generated chain.
  const u = new DataTexture(random(64), 4, 4)
  u.generateMipmaps = true
  limitLevels(u, 0)
  assert.equal(u.mipmaps.length, 0)
  assert.equal(u.generateMipmaps, true)
})

test('the production veil samples levels 0–1 with its filters, wraps, blending and interface intact', () => {
  assert.deepEqual(Object.keys(spray).sort(), ['animate', 'root', 'tint'])
  const [mist, ripples, veil] = spray.root.children
  assert.ok(mist.isMesh && ripples.isInstancedMesh && veil.isMesh)
  const m = veil.material, map = m.map
  assert.deepEqual([map.image.width, map.image.height], [VEIL.width, VEIL.height])
  assert.equal(fnv(map.image.data), VEIL.level0Hash, 'level 0 unchanged (the observer finds the veil by this hash)')
  assert.equal(map.mipmaps.length, 2)
  assert.equal(map.generateMipmaps, false)
  assert.equal(fnv(map.mipmaps[1].data), '42d67b1c', 'CPU level 1 as read back on both backends')
  assert.deepEqual([...map.mipmaps[1].data], [...halve({ data: map.image.data, width: 64, height: 256 }).data])
  assert.equal(map.minFilter, LinearMipmapLinearFilter)
  assert.equal(map.magFilter, LinearFilter)
  assert.equal(map.wrapS, ClampToEdgeWrapping)
  assert.equal(map.wrapT, RepeatWrapping)
  assert.equal(m.transparent, true); assert.equal(m.side, DoubleSide); assert.equal(m.depthWrite, false); assert.equal(m.forceSinglePass, true)
  assert.equal(veil.renderOrder, 1); assert.equal(mist.renderOrder, 2); assert.equal(ripples.renderOrder, 1)
  // Animation still scrolls the sheet by time of flight.
  spray.animate(2.25)
  assert.equal(map.offset.y, -0.25)
  spray.tint(1)
  assert.equal(m.color.getHex(), 0xffffff)
})

test('fountainSpray.ts calls limitLevels once, after the veil filters, and keeps the substitution lines', async () => {
  const src = await readFile('src/fountainSpray.ts', 'utf8')
  assert.equal(src.split(LIMIT_CALL).length, 2)
  const veil = src.slice(src.indexOf('function fallingWater'), src.indexOf('const xyz'))
  assert.match(veil, /map\.minFilter=LinearMipmapLinearFilter\n {2}map\.needsUpdate=true\n {2}limitLevels\(map\)\n {2}$/)
  assert.equal(src.split(NO_VEIL[0]).length, 2, 'no-veil mask substitution still applies')
  for (const line of ['map.generateMipmaps=true', 'map.minFilter=LinearMipmapLinearFilter']) assert.equal(src.split(line).length, 2, line)
  assert.deepEqual(ALLOWED, ['src/fountainSpray.ts', 'src/veilSampling.ts'])
})

// ------------------------------------------------------------- observer

function fakeGl() {
  const calls = []
  class GL {
    constructor() { this.TEXTURE_2D = GLC.TEXTURE_2D; this.ACTIVE_UNIFORMS = 1; this.SAMPLER_2D = 0x8b5e; this.ACTIVE_TEXTURE = 0x84e0; this.TEXTURE_BINDING_2D = 0x8069; this.SAMPLER_BINDING = 0x8919; this.TEXTURE0 = 0x84c0; this.unit = 0x84c0; this.bound = []; this.params = new Map() }
    activeTexture(u) { calls.push(['activeTexture', u]); this.unit = u }
    bindTexture(t, x) { calls.push(['bindTexture', t, x]); this.bound[this.unit - 0x84c0] = x }
    texStorage2D(...a) { calls.push(['texStorage2D', ...a]) }
    texSubImage2D(...a) { calls.push(['texSubImage2D', ...a.slice(0, 8)]) }
    generateMipmap(t) { calls.push(['generateMipmap', t]) }
    texParameteri(...a) { calls.push(['texParameteri', ...a]); this.params.set(a[1], a[2]) }
    bindSampler(...a) { calls.push(['bindSampler', ...a]) }
    useProgram(p) { calls.push(['useProgram', p]) }
    drawElements(...a) { calls.push(['drawElements', ...a]) }
    getProgramParameter() { return 1 }
    getActiveUniform() { return { type: 0x8b5e, name: 'map' } }
    getUniformLocation() { return {} }
    getUniform() { return 0 }
    getParameter(p) { return p === this.ACTIVE_TEXTURE ? this.unit : p === this.TEXTURE_BINDING_2D ? this.bound[this.unit - 0x84c0] : p === this.SAMPLER_BINDING ? null : 0 }
    getTexParameter(t, p) { return this.params.get(p) ?? 7 }
    isEnabled() { return true }
  }
  return { GL, calls }
}

test('observer records the veil on WebGL 2 without changing any call', () => {
  const { GL, calls } = fakeGl()
  const host = {}
  const out = observer({ width: 64, height: 256, level0Hash: fnv(Uint8Array.from([1, 2, 3])), host, glProto: GL.prototype })
  const gl = new GL(), tex = { id: 'veil' }, other = { id: 'other' }
  gl.activeTexture(0x84c0)
  gl.bindTexture(GLC.TEXTURE_2D, other)
  gl.texStorage2D(GLC.TEXTURE_2D, 9, GLC.RGBA8, 64, 256)
  gl.texSubImage2D(GLC.TEXTURE_2D, 0, 0, 0, 64, 256, 0x1908, 0x1401, Uint8Array.from([9]))
  gl.bindTexture(GLC.TEXTURE_2D, tex)
  gl.texParameteri(GLC.TEXTURE_2D, 0x2801, GLC.LINEAR_MIPMAP_LINEAR)
  gl.texStorage2D(GLC.TEXTURE_2D, 2, GLC.RGBA8, 64, 256)
  gl.texSubImage2D(GLC.TEXTURE_2D, 0, 0, 0, 64, 256, 0x1908, 0x1401, Uint8Array.from([1, 2, 3]))
  gl.texSubImage2D(GLC.TEXTURE_2D, 1, 0, 0, 32, 128, 0x1908, 0x1401, Uint8Array.from([4]))
  gl.texParameteri(GLC.TEXTURE_2D, 0x813b, 1000)
  gl.useProgram({})
  for (let i = 0; i < 40; i++) gl.drawElements(4, 6, 0x1403, 0)
  // Arguments reach the real methods unchanged and in order.
  assert.deepEqual(calls.filter(c => c[0] === 'texStorage2D').map(c => c[2]), [9, 2])
  assert.deepEqual(calls.filter(c => c[0] === 'texParameteri').map(c => c.slice(1)), [[GLC.TEXTURE_2D, 0x2801, GLC.LINEAR_MIPMAP_LINEAR], [GLC.TEXTURE_2D, 0x813b, 1000]])
  assert.equal(calls.filter(c => c[0] === 'drawElements').length, 40)
  assert.equal(host.__fx06, out)
  assert.equal(out.gl.candidates, 1)
  assert.deepEqual(out.gl.storage, [{ levels: 2, internalFormat: GLC.RGBA8 }])
  assert.deepEqual(out.gl.uploads.map(u => u.level), [0, 1])
  assert.equal(out.gl.generated, 0)
  assert.deepEqual(out.gl.params, [[0x813b, 1000]], 'only writes after the veil was identified')
  assert.equal(out.gl.veilDraws, 40)
  assert.equal(out.gl.checks, 5, 'draws 1–4 and 32')
  assert.equal(out.gl.last.bound, true)
  assert.equal(out.gl.last.sampler, null)
  assert.deepEqual(host.__fx06Target(), { gl, tex })
  // Probe work is invisible to the observer.
  host.__fx06Probe(true); gl.drawElements(4, 6, 0x1403, 0); host.__fx06Probe(false)
  assert.equal(out.gl.draws, 40)
})

test('observer records allocation, uploads and generation passes on WebGPU', () => {
  const host = {}
  class Device { createSampler(d) { return { d } } createTexture(d) { return new Tex(d) } }
  class Queue { writeTexture() { this.n = (this.n ?? 0) + 1 } }
  class Tex { constructor(d) { this.d = d } createView(d) { return { d } } }
  class Encoder { beginRenderPass() { return {} } }
  const out = observer({ width: 64, height: 256, level0Hash: fnv(new Uint8Array(64 * 256 * 4)), host, gpuDevice: Device.prototype, gpuQueue: Queue.prototype, gpuTexture: Tex.prototype, gpuEncoder: Encoder.prototype })
  const dev = new Device(), q = new Queue(), enc = new Encoder()
  dev.createSampler({ addressModeU: 'clamp-to-edge', addressModeV: 'repeat', mipmapFilter: 'linear' })
  const t = dev.createTexture({ size: { width: 64, height: 256 }, format: 'rgba8unorm', mipLevelCount: 9, usage: 23 })
  q.writeTexture({ texture: t, mipLevel: 0 }, new Uint8Array(64 * 256 * 4), { offset: 0, bytesPerRow: 256 }, { width: 64, height: 256 })
  for (let level = 1; level < 9; level++) enc.beginRenderPass({ colorAttachments: [{ view: t.createView({ baseMipLevel: level, mipLevelCount: 1 }) }] })
  host.__fx06Gpu()
  assert.equal(q.n, 1)
  assert.equal(out.gpu.candidates, 1)
  assert.deepEqual(out.gpu.textures, [{ mipLevelCount: 9, usage: 23, format: 'rgba8unorm' }])
  assert.equal(out.gpu.sampler.addressModeV, 'repeat')
  assert.equal(out.gpu.generationPasses, 8)
  assert.equal(out.gpu.levelViews, 8)
})

test('observer tag injects once and strips back to the production page', () => {
  const html = '<!doctype html><html><head><title>x</title></head><body></body></html>'
  const out = inject(html)
  assert.ok(out.startsWith('<!doctype html><html><head><script data-fx06="observer">'))
  assert.equal(strip(out), html)
  assert.throws(() => inject('<head></head><head></head>'), /exactly one/)
  assert.ok(observerSource().includes(VEIL.level0Hash))
})

// ------------------------------------------------------------- level math

test('trilinear interpolates between levels and the arms clamp at their last level', () => {
  const lv = (w, h, v) => ({ width: w, height: h, data: new Uint8Array(w * h * 4).fill(v) })
  const levels = [lv(4, 4, 0), lv(2, 2, 100), lv(1, 1, 200)]
  assert.deepEqual(trilinear(levels, 0.5, 0.5, 0.5, GLC.CLAMP_TO_EDGE, GLC.REPEAT), [50, 50, 50, 50])
  assert.deepEqual(trilinear(levels, 0.5, 0.5, 1.25, GLC.CLAMP_TO_EDGE, GLC.REPEAT), [125, 125, 125, 125])
  assert.deepEqual(trilinear(levels, 0.5, 0.5, 9, GLC.CLAMP_TO_EDGE, GLC.REPEAT), [200, 200, 200, 200])
  assert.equal(effectiveLod('candidate', 4), 1)
  assert.equal(effectiveLod('candidate', 0.5), 0.5)
  assert.equal(effectiveLod('control', 4), 4)
  assert.deepEqual(EXPECT.candidate, { levels: 2, generated: false, uploads: [0, 1] })
  // A probe of the candidate at lod 4 equals level 1; against control's lod 4 it would not.
  const two = [lv(4, 4, 0), lv(2, 2, 100)]
  const probe = { width: 4, height: 4, data: new Uint8Array(64).fill(100) }
  assert.equal(probeError(probe, two, 'candidate', 4).max, 0)
  assert.equal(probeError(probe, levels, 'control', 4).max, 100)
})

test('levelDiff counts value differences and their sign', () => {
  const a = { width: 1, height: 1, data: Uint8Array.from([1, 2, 3, 4]) }, b = { width: 1, height: 1, data: Uint8Array.from([2, 2, 3, 3]) }
  assert.deepEqual(levelDiff(a, b), { comparable: true, values: 2, max: 1, byChannel: [1, 0, 0, 1], bLower: 1, bHigher: 1, of: 4 })
  assert.deepEqual(levelDiff(a, { width: 2, height: 1, data: new Uint8Array(8) }), { comparable: false })
})

// ------------------------------------------------------------- builds and plan

test('checkBuilds requires candidate = dist/, JS-only differences and reserved paths only', () => {
  const f = o => ({ files: { 'index.html': 'h', 'assets/a.js': 'a', 'assets/b.ktx2': 'k', ...o } })
  const b = { control: f({ 'assets/a.js': 'c' }), candidate: f(), 'control-no-veil': f({ 'assets/a.js': 'n' }), 'candidate-no-veil': f({ 'assets/a.js': 'm' }), 'candidate-gpu1': f({ 'assets/a.js': 'g' }) }
  const ok = checkBuilds(b, f().files, ALLOWED)
  assert.deepEqual(ok.problems, [])
  assert.equal(ok.candidateMatchesDist, true)
  assert.match(checkBuilds(b, f({ 'assets/a.js': 'z' }).files, ALLOWED).problems.join(), /differs from dist/)
  assert.match(checkBuilds(b, f().files, [...ALLOWED, 'src/rain.ts']).problems.join(), /outside the reservation: src\/rain\.ts/)
  assert.match(checkBuilds({ ...b, control: f({ 'assets/b.ktx2': 'x' }) }, f().files, ALLOWED).problems.join(), /non-JS difference/)
  assert.match(checkBuilds({ ...b, control: f() }, f().files, ALLOWED).problems.join(), /identical/)
})

test('plan is fixed: two arms, launch-level Fisher, sparse-control rule, separate Pileta', () => {
  assert.deepEqual(ARMS, ['control', 'candidate'])
  assert.equal(BASE, 'd007e1ee0351590b819429e3fb2a2c9b5b1322df')
  assert.equal(PLAN.primary.level.split(' ')[0], 'launch')
  assert.equal(PLAN.primary.alpha, 0.05)
  assert.equal(PLAN.sparse.minimumControlLaunchesForSignificance, 6)
  assert.equal(PLAN.sparse.pileta.minimumControlLaunchesForSignificance, 5)
  assert.match(PLAN.design, /18 batches/)
  assert.match(PLAN.design, /6 batches/)
  assert.match(PLAN.design, /no pooling/)
  assert.match(PLAN.failures, /No masks for acceptance/)
  // Both arms take both positions equally often over 18 and 6 batches.
  for (const n of [18, 6]) {
    const first = Array.from({ length: n }, (_, i) => rotation(ARMS, i)[0])
    assert.equal(first.filter(a => a === 'control').length, n / 2)
  }
  const row = (e, n = 54) => ({ launchesWithEvents: e, launches: n, events: e, captures: n * 48 })
  assert.equal(category(row(0), row(16)), 'reduction')
  assert.equal(category(row(0), row(3)), 'inconclusive')
  assert.equal(category(row(16), row(0)), 'increase')
})

// ------------------------------------------------------------- motion

test('sequences are synchronized fixed steps; the frozen approach moves only the camera', () => {
  assert.deepEqual(stepsOf(SEQUENCES['lower-streams']).slice(0, 3).map(s => s.offset), [0, 33, 67])
  const frozen = stepsOf(SEQUENCES['catedral-approach-frozen'])
  assert.ok(frozen.every(s => s.offset === 0))
  assert.deepEqual([frozen[0].slider, frozen.at(-1).slider], [0, 46])
  assert.equal(SEQUENCES['lower-streams-dry'].rain, false)
  assert.equal(keyTag('WebGL 2 wet-Catedral'), 'WebGL2-wet-Catedral')
  assert.equal(keyTag('WebGPU dry-Pileta'), 'WebGPU-dry-Pileta')
})

test('temporal metrics: still frames are zero, oscillation is flicker, steady motion is not', () => {
  const im = vals => ({ width: 3, height: 3, channels: 3, data: Uint8Array.from(vals.flatMap(v => [v, v, v])) })
  const flat = v => im(Array(9).fill(v))
  const spike = v => im([0, 0, 0, 0, v, 0, 0, 0, 0])
  const centre = new Set([4])
  const still = temporalMetrics([spike(200), spike(200), spike(200)], centre)
  assert.equal(still.change, 0); assert.equal(still.flicker, 0); assert.equal(still.sparklePerFrame, 1); assert.equal(still.togglesPerFrame, 0)
  const blink = temporalMetrics([spike(200), flat(0), spike(200)], centre)
  assert.equal(blink.change, 200); assert.equal(blink.flicker, 400); assert.equal(blink.togglesPerFrame, 1)
  const ramp = temporalMetrics([flat(0), flat(10), flat(20)], centre)
  assert.equal(ramp.change, 10); assert.equal(ramp.flicker, 0)
  assert.equal(temporalMetrics([flat(0)], centre), null)
})

test('APNG strips decode as their first frame and declare every frame', () => {
  const frame = v => new Uint8Array(2 * 2 * 3).fill(v)
  const png = encodeApng(2, 2, [frame(10), frame(20), frame(30)], 100)
  assert.equal(png.indexOf(Buffer.from('acTL')) > 0, true)
  assert.equal(png.readUInt32BE(png.indexOf(Buffer.from('acTL')) + 4), 3)
  assert.equal((png.toString('latin1').match(/fcTL/g) || []).length, 3)
  assert.equal((png.toString('latin1').match(/fdAT/g) || []).length, 2)
  const first = decodePng(png)
  assert.deepEqual([first.width, first.height, first.data[0]], [2, 2, 10])
  const c = { width: 2, height: 1, channels: 3, data: Uint8Array.from([0, 0, 0, 10, 10, 10]) }, k = { ...c, data: Uint8Array.from([0, 0, 0, 20, 20, 20]) }
  const t = triptych(c, k, [0, 0, 1, 0])
  assert.equal(t.width, 2 * 3 + 8)
  assert.deepEqual([...t.data.subarray((12 + 1) * 3, (12 + 1) * 3 + 3)], [40, 40, 40], 'diff panel is |Δ| × 4')
})

test('review boxes ignore sparse outliers and stay inside the frame', () => {
  const width = 100, mask = new Set()
  for (let y = 40; y < 60; y++) for (let x = 40; x < 60; x++) mask.add(y * width + x)
  mask.add(0); mask.add(99 * width + 99)
  assert.deepEqual(coreBox(mask, width), [40, 40, 59, 59])
  assert.deepEqual(windowAt(mask, width, 100, 30, 20), [35, 40, 64, 59])
  assert.deepEqual(windowAt(new Set([0]), width, 100, 30, 20), [0, 0, 29, 19])
})

test('archived inspection proves the cap on both backends', { skip: !existsSync('tasks/evidence/FX_06/inspect.json') }, async () => {
  const j = JSON.parse(await readFile('tasks/evidence/FX_06/inspect.json', 'utf8'))
  assert.deepEqual(j.problems, [])
  for (const backend of ['WebGL 2', 'WebGPU']) for (const view of ['Catedral', 'Caída']) {
    const c = j.probes.control[`${backend} ${view}`], k = j.probes.candidate[`${backend} ${view}`]
    assert.equal(c.levels.length, 9); assert.equal(k.levels.length, 2)
    assert.equal(k.levels[1].hash, '42d67b1c')
    for (const p of k.probes) { assert.equal(p.effectiveLod, Math.min(p.lod, 1)); assert.ok(p.ok) }
    for (const p of c.probes) assert.equal(p.effectiveLod, p.lod)
  }
  assert.equal(j.levels['WebGL 2'].level0Equal, true)
  assert.equal(j.levels.qa17.controlEqualsQa17, true)
})
