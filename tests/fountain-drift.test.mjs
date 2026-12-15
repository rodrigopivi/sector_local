import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodePng } from '../tools/capture.mjs'
import { diffImages, pixelHash } from '../tools/webgl-drift.mjs'
import { POSES, archive, scanReport, sequence, settings, summarize } from '../tools/fountain-drift.mjs'

test('a stable page has one run and no divergent capture', () => {
  const s = sequence(['r', 'r', 'r', 'r'])
  assert.deepEqual([s.distinct, s.runs, s.firstDivergent, s.transients.length, s.window], [1, 1, null, 0, []])
})

test('a single changed capture that returns is a transient', () => {
  const s = sequence(['r', 't', 'r', 'r'])
  assert.deepEqual(s.transients, [{ start: 1, count: 1, hash: 't' }])
  assert.deepEqual(s.changes, [1, 2])
  assert.deepEqual(s.window, [0, 1, 2])
  assert.equal(s.settledOnFirst, true)
})

test('a different first capture and a persistent change are not transients', () => {
  const first = sequence(['x', 'r', 'r'])
  assert.deepEqual([first.transients.length, first.firstDivergent, first.window], [0, 1, [0, 1, 2]])
  const late = sequence(['r', 'r', 's', 's'])
  assert.deepEqual([late.transients.length, late.changes, late.settledOnFirst], [0, [2], false])
  const last = sequence(['r', 'r', 'r', 't'])
  assert.deepEqual([last.transients.length, last.window], [0, [2, 3]])
})

test('summaries pick the reference seen on most pages and count transients', () => {
  const frame = (launch, rep, hash, renderer = 'WebGPU') => ({ launch, rep, hash, renderer, pose: 'wet-Pileta' })
  const frames = [
    ...['a', 'b', 'a'].map((h, i) => frame(1, i + 1, h)),
    ...['a', 'a', 'a'].map((h, i) => frame(2, i + 1, h)),
    ...['c', 'c', 'c'].map((h, i) => frame(3, i + 1, h)),
    ...['z', 'z', 'z'].map((h, i) => frame(1, i + 1, h, 'WebGL 2')),
  ]
  const s = summarize(frames)
  const p = s['WebGPU wet-Pileta']
  assert.equal(p.reference, 'a')
  assert.deepEqual([p.pages, p.captures, p.distinct, p.stablePages, p.pagesOnReference, p.transientCaptures], [3, 9, 3, 2, 1, 1])
  assert.deepEqual(p.variants.map(v => [v.hash, v.pages, v.captures]), [['a', 2, 5], ['b', 1, 1], ['c', 1, 3]])
  assert.equal(s['WebGL 2 wet-Pileta'].distinct, 1)
})

test('archived drift reports are scanned without recomputation', () => {
  const report = {
    commit: 'x', poses: { 'WebGPU wet-Pileta': { variants: [{ hash: 'aaaa' }, { hash: 'bbbb', count: 1, frames: ['L1-r2'], diff: { pixels: 6, max: 1, maxByChannel: [0, 1, 1], box: [1, 2, 3, 4] } }] } },
    frames: [
      { renderer: 'WebGPU', pose: 'wet-Pileta', launch: 1, page: 2, rep: 1, hash: 'aaaa' },
      { renderer: 'WebGPU', pose: 'wet-Pileta', launch: 1, page: 2, rep: 2, hash: 'bbbb' },
      { renderer: 'WebGPU', pose: 'wet-Pileta', launch: 1, page: 2, rep: 3, hash: 'aaaa' },
      { renderer: 'WebGPU', pose: 'wet-Pileta', launch: 2, page: 2, rep: 1, hash: 'aaaa' },
    ],
  }
  const r = scanReport(report, 'synthetic')
  const p = r.poses['WebGPU wet-Pileta']
  assert.equal(p.reference, 'aaaa')
  assert.deepEqual(p.unstablePages.map(u => [u.page, u.firstDivergent, u.transients.length]), [['L1P2', 1, 1]])
  assert.deepEqual(r.diffs['WebGPU wet-Pileta'][0].box, [1, 2, 3, 4])
})

test('the archive holds five in-page rainy Pileta changes and matching images', async () => {
  const r = await archive()
  assert.equal(r.ok, true)
  assert.deepEqual(r.changes.map(c => `${c.report.split('/').pop()} ${c.pose} ${c.page} ${c.firstDivergent}`).sort(), [
    'base-default.json WebGL 2 wet-Pileta L5P1 1',
    'new-default.json WebGL 2 wet-Pileta L3P1 1',
    'new-default.json WebGL 2 wet-Pileta L4P1 1',
    'new-default.json WebGPU wet-Pileta L4P2 1',
    'report.json WebGPU wet-Pileta L1P2 1',
  ])
  assert.ok(r.changes.every(c => /wet-Pileta/.test(c.pose)))
  for (const pose of ['WebGL 2 wet-Catedral', 'WebGPU wet-Catedral', 'WebGPU dry-Catedral']) assert.equal(r.totals[pose].unstablePages, 0, pose)
  assert.deepEqual(r.imagePair, { pixels: 1, channels: 3, max: 1, maxByChannel: [1, 1, 1, 0], box: [627, 241, 627, 241] })
})

test('a deliberate one-value change in an archived frame is detected', () => {
  const image = decodePng(readFileSync('tasks/evidence/QA_12/integration/wet-Pileta-67556ebc4b0a.png'))
  const changed = { ...image, data: Buffer.from(image.data) }
  changed.data[(241 * image.width + 627) * image.channels + 2] ^= 1
  assert.notEqual(pixelHash(changed), pixelHash(image))
  const d = diffImages(image, changed)
  assert.deepEqual([d.pixels, d.channels, d.max, d.box], [1, 1, 1, [627, 241, 627, 241]])
})

test('settings default to the documented matrix and reject invalid factors', () => {
  const s = settings({})
  assert.deepEqual([s.launches, s.repeats, s.renderers, s.poses, s.clock, s.seed, s.paving, s.sim, s.paints, s.reshoot],
    [6, 8, ['WebGL 2', 'WebGPU'], Object.keys(POSES), 'all', 419, 'any', 1000, 2, false])
  assert.equal(settings({ FOUNTAIN_SEED: 'none' }).seed, null)
  for (const env of [{ FOUNTAIN_REPEATS: '1' }, { FOUNTAIN_RENDERERS: 'Canvas' }, { FOUNTAIN_POSES: 'wet-Nave' },
    { FOUNTAIN_CLOCK: 'perf' }, { FOUNTAIN_PAVING: 'ultra' }, { FOUNTAIN_LIGHT: 'Amanecer' }, { FOUNTAIN_DPR: '0' }]) {
    assert.throws(() => settings(env), JSON.stringify(env))
  }
  assert.doesNotThrow(() => settings({ FOUNTAIN_LIGHT: 'Amanecer', FOUNTAIN_POSES: 'dry-Pileta' }))
})
