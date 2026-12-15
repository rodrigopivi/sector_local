import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { FrontSide, DoubleSide } from 'three'
import { MODULE, VARIANTS, ARMS, checkBuilds, rotation, campaignExit, foreignHeadless, perBatch, classify, waterEffect, waterMask } from '../tools/fountain-veil.mjs'
import { substitute, occurrences, pool, compare } from '../tools/fountain-layers.mjs'

const source = await readFile(MODULE, 'utf8')
const changedLines = (a, b) => { const x = a.split('\n'), y = b.split('\n'); return x.map((l, i) => [l, y[i]]).filter(([l, m]) => l !== m) }

test('every veil substitution matches the pinned source exactly once', () => {
  for (const [name, subs] of Object.entries(VARIANTS)) for (const [from] of subs) assert.equal(occurrences(source, from), 1, `${name}: ${from}`)
})

test('each arm changes one veil property and nothing else', () => {
  assert.deepEqual(ARMS, ['control', 'front-side', 'no-mipmaps', 'two-pass', 'depth-write'])
  assert.equal(substitute(source, VARIANTS.control).code, source)
  const lines = Object.fromEntries(ARMS.slice(1).map(n => [n, changedLines(source, substitute(source, VARIANTS[n]).code)]))
  assert.equal(lines['front-side'].length, 1)
  assert.match(lines['front-side'][0][1], /side:0,depthWrite:false/)
  assert.equal(lines['depth-write'].length, 1)
  assert.match(lines['depth-write'][0][1], /side:DoubleSide,depthWrite:true/)
  assert.equal(lines['two-pass'].length, 1)
  assert.match(lines['two-pass'][0][1], /material\.forceSinglePass=false/)
  // Linear minification needs both lines: no mipmap chain and a non-mipmap filter.
  assert.deepEqual(lines['no-mipmaps'].map(([, b]) => b.trim()), ['map.generateMipmaps=false', 'map.minFilter=LinearFilter'])
  // The veil's material line is the one in fallingWater(), not the spray's.
  assert.match(source.slice(source.indexOf('function fallingWater'), source.indexOf('export function fountainSpray')), /side:DoubleSide,depthWrite:false\}\)\n  material\.forceSinglePass=true/)
})

test('front-side writes three FrontSide by value', () => {
  assert.equal(FrontSide, 0)
  assert.notEqual(DoubleSide, 0)
})

test('unexpected source fails instead of building', () => {
  const twice = source.replace('material.forceSinglePass=true', 'material.forceSinglePass=true\n  material.forceSinglePass=true')
  assert.throws(() => substitute(twice, VARIANTS['two-pass']), /found 2/)
  assert.throws(() => substitute(source.replace('map.generateMipmaps=true', 'map.generateMipmaps=!0'), VARIANTS['no-mipmaps']), /found 0/)
  // Already-changed source is not a silent no-op.
  assert.throws(() => substitute(substitute(source, VARIANTS['depth-write']).code, VARIANTS['depth-write']), /found 0/)
})

test('matched builds: control equals dist, variants differ only in JS', () => {
  const files = { 'index.html': 'h', 'assets/index-A.js': 'a', 'assets/rain-B.js': 'b', 'textures/x.ktx2': 't' }
  const make = (over, mod = 'm', out = 'm') => ({ files: { ...files, ...over }, moduleSha256: mod, transformedSha256: out })
  const ok = { control: make({}), 'two-pass': make({ 'assets/index-A.js': 'c', 'index.html': 'i' }, 'm', 'n') }
  assert.equal(checkBuilds(ok, files).controlMatchesDist.equal, true)
  assert.equal(ok['two-pass'].entry, 'assets/index-A.js')
  assert.deepEqual(ok['two-pass'].differsFromControl, ['assets/index-A.js', 'index.html'])
  assert.throws(() => checkBuilds({ control: make({}) }, { ...files, 'index.html': 'z' }), /differs from dist/)
  assert.throws(() => checkBuilds({ control: make({}, 'm', 'n') }, files), /control changed/)
  assert.throws(() => checkBuilds({ control: make({}), x: make({ 'assets/index-A.js': 'c' }, 'm', 'm') }, files), /left the module unchanged/)
  assert.throws(() => checkBuilds({ control: make({}), x: make({ 'textures/x.ktx2': 'u' }, 'm', 'n') }, files), /unexpected difference/)
  assert.throws(() => checkBuilds({ control: make({}), x: make({}, 'm', 'n') }, files), /unexpected difference from control: none/)
})

test('rotation is a Latin square, then reversed', () => {
  const orders = [0, 1, 2, 3, 4, 5].map(i => rotation(ARMS, i))
  for (const o of orders) assert.deepEqual([...o].sort(), [...ARMS].sort())
  for (let pos = 0; pos < ARMS.length; pos++) assert.equal(new Set(orders.slice(0, 5).map(o => o[pos])).size, ARMS.length)
  assert.deepEqual(orders[5], [...ARMS].reverse())
})

test('failed runs are retained and fail the campaign', () => {
  assert.equal(campaignExit([{ exit: 0 }, { exit: 0 }]), 0)
  assert.equal(campaignExit([{ exit: 0 }, { exit: 1 }, { exit: 0 }]), 1)
  assert.equal(campaignExit([{ exit: 2 }]), 1)
  const frame = (launch, rep, hash) => ({ launch, rep, hash, renderer: 'WebGL 2', pose: 'wet-Catedral', id: `L${launch}-r${rep}` })
  const p = pool({
    'c1__control': { ok: false, errors: [], frames: [frame(1, 1, 'a'), frame(1, 2, 'b'), frame(1, 3, 'a')] },
    'c2__control': { ok: true, errors: ['x'], frames: [frame(1, 1, 'a'), frame(1, 2, 'a'), frame(1, 3, 'a')] },
  })
  assert.deepEqual(p.control.exits, [1, 0])
  assert.equal(p.control.errors.length, 1)
  const row = compare(p, 'WebGL 2 wet-Catedral').control
  assert.deepEqual([row.events, row.captures, row.launchesWithEvents, row.launches], [1, 6, 1, 2])
})

test('event accounting per batch and launch', () => {
  const f = (unit, rep, hash) => ({ unit, rep, hash })
  const frames = [f('c1/L1', 1, 'a'), f('c1/L1', 2, 'b'), f('c1/L2', 1, 'a'), f('c1/L2', 2, 'b'), f('c2/L1', 1, 'a'), f('c2/L1', 2, 'a'), f('c3/L1', 1, 'c'), f('c3/L1', 2, 'a')]
  assert.deepEqual(perBatch(frames), {
    c1: { captures: 4, events: 2, launches: 2, launchesWithEvents: 2 },
    c2: { captures: 2, events: 0, launches: 1, launchesWithEvents: 0 },
    c3: { captures: 2, events: 1, launches: 1, launchesWithEvents: 1 },
  })
})

const image = (w, h, fill) => ({ width: w, height: h, channels: 4, data: Uint8Array.from({ length: w * h * 4 }, (_, i) => fill(Math.floor(i / 4), i % 4)) })

test('water and non-water events are told apart by the veil mask', () => {
  // 4×2 image; the veil covers pixels 0–3 (top row).
  const control = image(4, 2, (p, c) => c === 3 ? 255 : p < 4 ? 120 : 40)
  const withoutVeil = image(4, 2, (p, c) => c === 3 ? 255 : 40)
  const mask = waterMask(control, withoutVeil)
  assert.deepEqual([...mask].sort(), [0, 1, 2, 3])
  const onWater = image(4, 2, (p, c) => c === 3 ? 255 : p === 1 && c === 2 ? 123 : p < 4 ? 120 : 40)
  assert.deepEqual(classify(control, onWater, mask), { pixels: 1, inWater: 1, maxByChannel: [0, 0, 3], box: [1, 0, 1, 0], class: 'water' })
  const onBronze = image(4, 2, (p, c) => c === 3 ? 255 : p === 6 ? 51 : p < 4 ? 120 : 40)
  assert.equal(classify(control, onBronze, mask).class, 'non-water')
  assert.deepEqual(classify(control, onBronze, mask).box, [2, 1, 2, 1])
})

test('water effect counts changed, hidden and off-water pixels', () => {
  const control = image(4, 2, (p, c) => c === 3 ? 255 : p < 4 ? 120 : 40)
  const withoutVeil = image(4, 2, (p, c) => c === 3 ? 255 : 40)
  // Half the veil gone, one veil pixel dimmer, one background pixel changed.
  const variant = image(4, 2, (p, c) => c === 3 ? 255 : p < 2 ? 40 : p === 2 ? 80 : p === 3 ? 120 : p === 7 ? 41 : 40)
  const e = waterEffect(control, variant, withoutVeil)
  assert.deepEqual({ ...e, veilContribution: +e.veilContribution.toFixed(4) }, {
    waterPixels: 4, changed: 4, changedOnWater: 3, changedOffWater: 1, waterGone: 2, veilContribution: 0.375,
    maxByChannel: [80, 80, 80], box: [0, 0, 3, 1], noOp: false,
  })
  assert.equal(waterEffect(control, control, withoutVeil).noOp, true)
})

test('foreign headless browsers exclude this process tree', () => {
  const ps = `
    1     0 launchd
    500   1 node tools/fountain-veil.mjs campaign
    510 500 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new
    511 510 /Applications/Google Chrome.app/Helpers/Google Chrome Helper (GPU) --type=gpu-process --headless
    600   1 node tools/check-scenery.mjs
    610 600 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless --no-sandbox
    700   1 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
  assert.equal(foreignHeadless(ps, 500), 1)
  assert.equal(foreignHeadless(ps, 600), 2)
})
