import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import {
  ARMS, MODES, EXPECT, GLC, VEIL, OPTIONS, PLAN, PROBE_LODS, lodHook, hookSource, inject, strip, checkArms, bilinear, probeLevel, expectedLevel,
  verifyArm, instrumentationOf, minimumDetectable, category, promising, waterChange, encodePng, crop,
} from '../tools/fountain-lod.mjs'
import { qa16Chain } from '../tools/fountain-mipmaps.mjs'
import { rotation } from '../tools/fountain-veil.mjs'
import { decodePng } from '../tools/capture.mjs'

// ---------------------------------------------------------------- fake WebGL 2

const fnv = b => { let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; return h.toString(16).padStart(8, '0') }
const veilData = new Uint8Array(64 * 256 * 4).map((_, i) => (i * 7) & 255)
const otherData = new Uint8Array(64 * 256 * 4).map((_, i) => (i * 3) & 255)
const DEFAULTS = { [GLC.MIN_FILTER]: 9986, [GLC.MAG_FILTER]: GLC.LINEAR, [GLC.MIN_LOD]: -1000, [GLC.MAX_LOD]: 1000, [GLC.BASE_LEVEL]: 0, [GLC.MAX_LEVEL]: 1000 }

// A minimal state machine with the calls three's fallback and the hook use.
function fakeGl() {
  class Ctx {
    constructor() { this.unit = GLC.TEXTURE0; this.units = new Map(); this.samplers = new Map(); this.program = null; this.uniforms = new Map(); this.calls = [] }
    activeTexture(u) { this.unit = u }
    bindTexture(t, tex) { this.units.set(this.unit, tex) }
    bindSampler(u, s) { this.samplers.set(u, s) }
    texStorage2D(t, levels, format, w, h) { Object.assign(this.units.get(this.unit), { levels, format, w, h }) }
    texSubImage2D() { this.calls.push('upload') }
    generateMipmap() { this.calls.push('generate') }
    texParameteri(t, p, v) { this.units.get(this.unit).params[p] = v; this.calls.push(['i', p, v]) }
    texParameterf(t, p, v) { this.units.get(this.unit).params[p] = v; this.calls.push(['f', p, v]) }
    useProgram(p) { this.program = p }
    getUniformLocation(p, name) { return { p, name } }
    uniform1i(l, v) { this.uniforms.set(l.p.id + l.name, v) }
    getUniform(p, l) { return this.uniforms.get(p.id + l.name) ?? 0 }
    getProgramParameter(p) { return p.uniforms.length }
    getActiveUniform(p, i) { return p.uniforms[i] }
    getParameter(p) {
      if (p === GLC.ACTIVE_TEXTURE) return this.unit
      if (p === GLC.TEXTURE_BINDING_2D) return this.units.get(this.unit) ?? null
      if (p === GLC.SAMPLER_BINDING) return this.samplers.get(this.unit - GLC.TEXTURE0) ?? null
    }
    getTexParameter(t, p) { const tex = this.units.get(this.unit); return p === GLC.IMMUTABLE_LEVELS ? tex.levels : tex.params[p] ?? DEFAULTS[p] }
    drawElements() { this.calls.push('draw') }
  }
  return Ctx
}
const texture = name => ({ name, params: {} })
const program = (id, uniforms) => ({ id, uniforms: uniforms.map(([name, type]) => ({ name, type })) })

// three's order: bind, parameters, storage, upload, generate; sampler uniform once per program.
function threeUpload(gl, tex, data, unit = 0) {
  gl.activeTexture(GLC.TEXTURE0 + unit)
  gl.bindTexture(GLC.TEXTURE_2D, tex)
  gl.texParameteri(GLC.TEXTURE_2D, GLC.MIN_FILTER, GLC.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(GLC.TEXTURE_2D, GLC.MAG_FILTER, GLC.LINEAR)
  gl.texStorage2D(GLC.TEXTURE_2D, 9, VEIL.internalFormat, 64, 256)
  gl.texSubImage2D(GLC.TEXTURE_2D, 0, 0, 0, 64, 256, 0x1908, 0x1401, data)
  gl.generateMipmap(GLC.TEXTURE_2D)
}
function page(mode, opts = {}) {
  const Ctx = fakeGl(), errors = [], host = {}
  lodHook(mode, { ...OPTIONS, VEIL: { ...VEIL, level0Hash: fnv(veilData) }, SAMPLE: opts.sample ?? OPTIONS.SAMPLE, proto: Ctx.prototype, host, error: e => errors.push(e) })
  return { gl: new Ctx(), lod: host.lod, errors }
}
function drawVeil(gl, prog, unit, tex) {
  gl.useProgram(prog)
  gl.uniform1i(gl.getUniformLocation(prog, 'map'), unit)
  gl.activeTexture(GLC.TEXTURE0 + unit)
  gl.bindTexture(GLC.TEXTURE_2D, tex)
  gl.drawElements()
}

test('GL constants are the WebGL 2 values', () => {
  assert.deepEqual([GLC.TEXTURE_2D, GLC.TEXTURE0, GLC.MIN_FILTER, GLC.MAG_FILTER, GLC.MIN_LOD, GLC.MAX_LOD, GLC.BASE_LEVEL, GLC.MAX_LEVEL, GLC.IMMUTABLE_LEVELS, GLC.SAMPLER_BINDING, GLC.TEXTURE_BINDING_2D, GLC.SAMPLER_2D, GLC.LINEAR, GLC.LINEAR_MIPMAP_LINEAR, VEIL.internalFormat],
    [3553, 33984, 10241, 10240, 33082, 33083, 33084, 33085, 33503, 35097, 32873, 35678, 9729, 9987, 32856])
})

test('target selection: only the 64×256 texture whose level-0 upload has the veil hash', () => {
  const { gl, lod } = page('lod-0-1')
  const other = texture('other'), veil = texture('veil'), small = texture('small')
  threeUpload(gl, other, otherData, 1)
  gl.bindTexture(GLC.TEXTURE_2D, small); gl.texStorage2D(GLC.TEXTURE_2D, 1, VEIL.internalFormat, 32, 32); gl.texSubImage2D(GLC.TEXTURE_2D, 0, 0, 0, 32, 32, 0, 0, veilData)
  threeUpload(gl, veil, veilData, 2)
  assert.equal(lod.candidates, 2)
  assert.equal(lod.targets, 1)
  assert.equal(lod.generated, 1)
  // Only the veil got the override; the other candidate keeps three's state.
  assert.deepEqual(other.params, { [GLC.MIN_FILTER]: GLC.LINEAR_MIPMAP_LINEAR, [GLC.MAG_FILTER]: GLC.LINEAR })
  assert.deepEqual(veil.params, { [GLC.MIN_FILTER]: GLC.LINEAR_MIPMAP_LINEAR, [GLC.MAG_FILTER]: GLC.LINEAR, [GLC.MAX_LOD]: 1 })
  assert.deepEqual(small.params, {})
})

test('every arm writes the same two parameters after generation, with its own values', () => {
  const writes = {}
  for (const arm of ARMS) {
    const { gl, lod } = page(arm)
    const veil = texture('veil')
    threeUpload(gl, veil, veilData)
    const i = gl.calls.indexOf('generate')
    writes[arm] = gl.calls.slice(i + 1)
    assert.equal(lod.threeMin, GLC.LINEAR_MIPMAP_LINEAR)
    assert.deepEqual(lod.applied, [{ min: MODES[arm].min ?? GLC.LINEAR_MIPMAP_LINEAR, maxLod: MODES[arm].maxLod, afterGeneration: 1 }])
  }
  assert.deepEqual(writes, {
    control: [['i', GLC.MIN_FILTER, GLC.LINEAR_MIPMAP_LINEAR], ['f', GLC.MAX_LOD, 1000]],
    'lod-0-1': [['i', GLC.MIN_FILTER, GLC.LINEAR_MIPMAP_LINEAR], ['f', GLC.MAX_LOD, 1]],
    'base-only': [['i', GLC.MIN_FILTER, GLC.LINEAR], ['f', GLC.MAX_LOD, 1000]],
  })
})

test('draw-time checks: sampled veil draws pass, bound-but-unsampled draws are counted apart', () => {
  for (const arm of ARMS) {
    const { gl, lod, errors } = page(arm, { sample: { first: 2, every: 3 } })
    const veil = texture('veil')
    threeUpload(gl, veil, veilData, 3)
    const prog = program(1, [['map', GLC.SAMPLER_2D], ['count', 0x1404]])
    for (let i = 0; i < 7; i++) drawVeil(gl, prog, 3, veil)
    const other = program(2, [['map', GLC.SAMPLER_2D]])
    drawVeil(gl, other, 0, texture('x'))
    assert.deepEqual(errors, [], arm)
    assert.equal(lod.draws, 8)
    assert.equal(lod.veilDraws, 7)
    assert.equal(lod.boundNotSampled, 1) // the veil is still bound on unit 3
    assert.equal(lod.checks, 4) // draws 1, 2, 3, 6
    assert.equal(gl.unit, GLC.TEXTURE0) // real checks restore the active unit
    assert.deepEqual(Object.fromEntries(Object.keys(EXPECT[arm]).map(k => [k, lod.last[k]])), EXPECT[arm])
    assert.deepEqual([lod.last.unit, lod.last.uniform], [3, 'map'])
  }
})

test('draw-time checks catch a reset limit, a sampler object and a draw before the override', () => {
  const a = page('lod-0-1', { sample: { first: 10, every: 1 } })
  const veil = texture('veil')
  threeUpload(a.gl, veil, veilData)
  a.gl.texParameterf(GLC.TEXTURE_2D, GLC.MAX_LOD, 1000)
  drawVeil(a.gl, program(1, [['map', GLC.SAMPLER_2D]]), 0, veil)
  assert.deepEqual(a.lod.laterParams, [{ p: GLC.MAX_LOD, v: 1000 }])
  assert.deepEqual(a.errors, ['QA_17 LOD: draw 1: maxLod 1000, expected 1'])

  const b = page('control')
  const v2 = texture('veil')
  threeUpload(b.gl, v2, veilData)
  b.gl.bindSampler(0, { sampler: true })
  drawVeil(b.gl, program(1, [['map', GLC.SAMPLER_2D]]), 0, v2)
  assert.equal(b.lod.samplerBinds, 1)
  assert.ok(b.errors.includes('QA_17 LOD: sampler object bound on unit 0'))

  const c = page('control')
  const v3 = texture('veil')
  c.gl.bindTexture(GLC.TEXTURE_2D, v3)
  c.gl.texStorage2D(GLC.TEXTURE_2D, 9, VEIL.internalFormat, 64, 256)
  c.gl.texSubImage2D(GLC.TEXTURE_2D, 0, 0, 0, 64, 256, 0, 0, veilData)
  drawVeil(c.gl, program(1, [['map', GLC.SAMPLER_2D]]), 0, v3)
  assert.ok(c.errors.includes('QA_17 LOD: veil sampled before the override'))
})

test('injected tag goes first in <head> and strips back to production', () => {
  const html = '<!doctype html><html><head><script type="module" src="/assets/index-x.js"></script></head><body></body></html>'
  for (const arm of ARMS) {
    const out = inject(html, arm)
    assert.ok(out.startsWith(`<!doctype html><html><head><script data-qa17="${arm}">`))
    assert.equal(strip(out), html)
    assert.throws(() => inject(out, arm), /already/)
    new Function(hookSource(arm)) // parses
  }
  assert.notEqual(hookSource('control'), hookSource('lod-0-1'))
  assert.equal(hookSource('control').replace('"control"', '"lod-0-1"'), hookSource('lod-0-1'))
  assert.throws(() => hookSource('nope'), /Unknown arm/)
})

test('build checks: production equals dist and arms differ in index.html only', () => {
  const files = { 'index.html': 'a', 'assets/index-1.js': 'b' }
  const arm = { files: { ...files, 'index.html': 'c' }, stripMatches: true }
  assert.deepEqual(checkArms({ files }, files, { control: arm }).productionMatchesDist.equal, true)
  assert.throws(() => checkArms({ files }, { ...files, 'assets/index-1.js': 'z' }, {}), /differs from dist/)
  assert.throws(() => checkArms({ files }, files, { control: { files: { ...files, 'assets/index-1.js': 'z', 'index.html': 'c' }, stripMatches: true } }), /differs from production/)
  assert.throws(() => checkArms({ files }, files, { control: { ...arm, stripMatches: false } }), /minus the hook/)
  assert.throws(() => checkArms({ files }, files, { control: { files, stripMatches: true } }), /in nothing/)
})

// ---------------------------------------------------------------- probe

const chain = (() => {
  const base = new Uint8Array(64 * 256 * 4)
  for (let i = 0; i < base.length; i++) base[i] = (Math.sin(i * 0.37) * 120 + 128) & 255
  return qa16Chain(base, 64, 256).map((l, level) => ({ ...l, level }))
})()
const render = (k, wrapS = 33071, wrapT = 10497) => {
  const data = new Uint8Array(64 * 256 * 4)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) bilinear(chain[k], (x + 0.5) / 64, (y + 0.5) / 256, wrapS, wrapT).forEach((v, c) => { data[(y * 64 + x) * 4 + c] = Math.round(v) })
  return { width: 64, height: 256, data }
}

test('bilinear at texel centres of level 0 returns the texels', () => {
  const s = bilinear(chain[0], 10.5 / 64, 20.5 / 256, 33071, 10497)
  assert.deepEqual(s, [...chain[0].data.slice((20 * 64 + 10) * 4, (20 * 64 + 10) * 4 + 4)])
})

test('probeLevel names the level a textureLod probe sampled', () => {
  for (const k of [0, 1, 2, 4]) {
    const fit = probeLevel(render(k), chain, 33071, 10497)
    assert.equal(fit.level, k)
    assert.ok(fit.max <= 0.5)
  }
})

test('expected levels per arm', () => {
  assert.deepEqual(PROBE_LODS.map(l => expectedLevel('control', l)), [0, 1, 2, 4, 8])
  assert.deepEqual(PROBE_LODS.map(l => expectedLevel('lod-0-1', l)), [0, 1, 1, 1, 1])
  assert.deepEqual(PROBE_LODS.map(l => expectedLevel('base-only', l)), [0, 0, 0, 0, 0])
})

// A page inspection as inspect would return it, built from the synthetic chain.
function inspection(arm, over = {}) {
  const b64 = d => Buffer.from(d).toString('base64')
  const want = EXPECT[arm]
  const lod = { mode: arm, targets: 1, level0Hash: VEIL.level0Hash, generated: 1, applied: [{}], laterParams: [], samplerBinds: 0, veilDraws: 90, checks: 6, failures: [], last: { ...want }, ...over.lod }
  return { found: true, backend: 'WebGL 2', errors: [], glError: 0, linked: true, lodAfter: lod,
    state: { min: want.min, mag: want.mag, minLod: want.minLod, maxLod: want.maxLod, base: 0, maxLevel: 1000, immutableLevels: 9, wrapS: 33071, wrapT: 10497, ...over.state },
    after: { min: want.min, maxLod: want.maxLod, ...over.after },
    levels: chain.map(l => ({ level: l.level, width: l.width, height: l.height, complete: true, base64: b64(l.data) })),
    probes: (over.probeLevels ?? PROBE_LODS.map(l => expectedLevel(arm, l))).map((k, i) => ({ lod: PROBE_LODS[i], width: 64, height: 256, hash: 'h', base64: b64(render(k).data) })) }
}

test('verifyArm accepts effective arms and flags an ineffective limit', () => {
  for (const arm of ARMS) assert.deepEqual(verifyArm(arm, inspection(arm)).problems, [], arm)
  // Limit not applied: state, draw-time state and probes all say so.
  const bad = verifyArm('lod-0-1', inspection('lod-0-1', { state: { maxLod: 1000 }, lod: { last: { ...EXPECT['lod-0-1'], maxLod: 1000 } }, after: { maxLod: 1000 }, probeLevels: [0, 1, 2, 4, 8] }))
  assert.ok(bad.problems.includes('state maxLod 1000, expected 1'))
  assert.ok(bad.problems.includes('draw-time maxLod 1000, expected 1'))
  assert.ok(bad.problems.some(p => p.startsWith('textureLod 2: level 2')))
  assert.ok(verifyArm('control', inspection('control', { lod: { targets: 2 } })).problems.includes('targets 2'))
  assert.ok(verifyArm('control', inspection('control', { lod: { laterParams: [{ p: 1, v: 2 }] } })).problems.some(p => p.startsWith('later parameter writes')))
  assert.deepEqual(verifyArm('control', { found: false }).problems, ['veil target not found'])
})

// ---------------------------------------------------------------- campaign accounting

test('instrumentation per launch from replay marks', () => {
  const ok = { mode: 'lod-0-1', targets: 1, applied: [{}], checks: 5, failures: [], laterParams: [], last: { ...EXPECT['lod-0-1'] }, veilDraws: 300, draws: 9000 }
  const report = { pages: [
    { launch: 1, marks: [{ label: 'ready' }, { label: 'done', lod: ok }] },
    { launch: 2, marks: [{ label: 'done', lod: { ...ok, last: { ...ok.last, maxLod: 1000 } } }] },
    { launch: 3, marks: [{ label: 'done', lod: { ...ok, mode: 'control' } }] },
    { launch: 4, marks: [{ label: 'ready' }] },
  ] }
  const r = instrumentationOf(report, 'lod-0-1')
  assert.deepEqual(r.map(x => x.effective), [true, false, false, false])
  assert.deepEqual(r[1].problems, ['last maxLod 1000'])
  assert.ok(r[2].problems.includes('mode control'))
  assert.deepEqual(r[3].problems, ['no hook summary'])
})

test('design: rotation balances positions over 18 batches', () => {
  const counts = Object.fromEntries(ARMS.map(a => [a, [0, 0, 0]]))
  for (let b = 0; b < 18; b++) rotation(ARMS, b).forEach((a, i) => counts[a][i]++)
  for (const a of ARMS) assert.deepEqual(counts[a], [6, 6, 6])
})

test('plan: sparse-control threshold, decision categories and screening', () => {
  assert.equal(minimumDetectable(54), 6)
  assert.equal(PLAN.sparse.minimumControlLaunchesForSignificance, 6)
  const row = (k, n = 54) => ({ events: k, captures: n * 48, launchesWithEvents: k, launches: n })
  assert.equal(category(row(0), row(6)), 'reduction')
  assert.equal(category(row(0), row(5)), 'inconclusive')
  assert.equal(category(row(6), row(0)), 'increase')
  assert.equal(promising(row(0), row(3)), true) // p 0.243
  assert.equal(promising(row(0), row(2)), false) // p 0.496
  assert.equal(promising(row(3), row(3)), false)
  assert.equal(PLAN.primary.contrast, 'lod-0-1 vs control')
})

// ---------------------------------------------------------------- water and crops

test('water change relative to the veil signal', () => {
  const im = px => ({ width: 2, height: 1, channels: 3, data: Buffer.from(px) })
  const control = im([100, 100, 100, 50, 50, 50]), noVeil = im([0, 0, 0, 50, 50, 50])
  assert.deepEqual(waterChange(control, control, noVeil), { meanAbsOnWater: 0, changeRelativeToVeil: 0 })
  assert.deepEqual(waterChange(control, im([50, 50, 50, 50, 50, 50]), noVeil), { meanAbsOnWater: 50, changeRelativeToVeil: 0.5 })
})

test('PNG crops round-trip through decodePng', () => {
  const im = { width: 4, height: 3, channels: 3, data: Buffer.from(Array.from({ length: 36 }, (_, i) => i * 7)) }
  const c = crop(im, [1, 1, 2, 2], 2)
  assert.deepEqual([c.width, c.height], [4, 4])
  const back = decodePng(encodePng(c.width, c.height, c.data))
  assert.deepEqual([back.width, back.height, back.channels], [4, 4, 3])
  assert.deepEqual([...back.data], [...c.data])
  assert.deepEqual([...back.data.subarray(0, 3)], [...im.data.subarray(15, 18)])
})

// ---------------------------------------------------------------- archived evidence

const archived = 'tasks/evidence/QA_17/inspect.json'
test('archived inspection: every arm effective, identical chains', { skip: !existsSync(archived) }, async () => {
  const r = JSON.parse(await readFile(archived, 'utf8'))
  assert.equal(r.identicalChains, true)
  for (const [k, a] of Object.entries(r.arms)) {
    assert.equal(a.ok, true, k)
    const arm = k.split(' ')[0]
    for (const p of a.probes) assert.ok([p.level].flat().includes(expectedLevel(arm, p.lod)), `${k} lod ${p.lod}`)
  }
  const hashes = new Set(Object.values(r.arms).map(a => a.levelHashes.join()))
  assert.equal(hashes.size, 1)
})
