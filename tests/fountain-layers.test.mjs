import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MODULE, VARIANTS, attribute, compare, coverage, deltas, samePattern, events, fisher, launchCounts, occurrences, pool, reference, sameFiles, substitute, variantOf } from '../tools/fountain-layers.mjs'

const source = readFileSync(MODULE, 'utf8')

test('every variant substitution matches the pinned source exactly once', () => {
  for (const [name, subs] of Object.entries(VARIANTS)) {
    const r = substitute(source, subs)
    assert.equal(r.applied.length, subs.length, name)
    if (!subs.length) assert.equal(r.code, source)
    else assert.notEqual(r.code, source)
    for (const [from, to] of subs) assert.equal(occurrences(r.code, to) >= 1, true, name)
  }
  assert.match(source, /mesh\.renderOrder=1\n/)
  assert.match(source, /mist\.renderOrder=2\n {2}ripples\.renderOrder=1\n/)
})

test('the ripple order variant changes one value and nothing else', () => {
  const { code } = substitute(source, VARIANTS.ripple3)
  const a = source.split('\n'), b = code.split('\n')
  assert.equal(a.length, b.length)
  const changed = a.map((l, i) => l === b[i] ? null : [l.trim(), b[i].trim()]).filter(Boolean)
  assert.deepEqual(changed, [['ripples.renderOrder=1', 'ripples.renderOrder=3']])
})

test('layer variants remove exactly one water layer from the group', () => {
  for (const [name, layer] of [['no-veil', 'veil'], ['no-mist', 'mist'], ['no-ripples', 'ripples']]) {
    const line = substitute(source, VARIANTS[name]).code.match(/root\.add\(([^)]*)\)/)[1].split(',')
    assert.deepEqual(line.sort(), ['mist', 'ripples', 'veil'].filter(l => l !== layer).sort(), name)
  }
})

test('unexpected source fails instead of building silently', () => {
  assert.throws(() => substitute(source.replace('ripples.renderOrder=1', 'ripples.renderOrder=5'), VARIANTS.ripple3), /found 0/)
  assert.throws(() => substitute(source + '\nripples.renderOrder=1', VARIANTS.ripple3), /found 2/)
  assert.throws(() => substitute(source.replace('root.add(mist,ripples,veil)', 'root.add(veil,mist,ripples)'), VARIANTS['no-veil']), /found 0/)
})

test('file maps compare exactly', () => {
  assert.deepEqual(sameFiles({ a: '1', b: '2' }, { a: '1', b: '2' }), { equal: true, differ: [] })
  assert.deepEqual(sameFiles({ a: '1', b: '2' }, { a: '1', c: '2' }), { equal: false, differ: ['b', 'c'] })
})

const frame = (unit, rep, hash) => ({ unit, rep, hash, renderer: 'WebGL 2', pose: 'wet-Catedral', id: unit + '-' + rep })

test('events count captures off the variant reference, with launch clustering', () => {
  const frames = [
    ...['r', 'r', 'x', 'r'].map((h, i) => frame('b1/L1', i + 1, h)),
    ...['y', 'r', 'r', 'r'].map((h, i) => frame('b1/L2', i + 1, h)),
    ...['r', 'r', 'r', 'z'].map((h, i) => frame('b2/L1', i + 1, h)),
    ...['r', 'r', 'r', 'r'].map((h, i) => frame('b2/L2', i + 1, h)),
  ]
  assert.equal(reference(frames), 'r')
  const { events: ev } = events(frames)
  assert.deepEqual(ev.map(e => [e.unit, e.rep, e.first, e.last, e.returned]), [
    ['b1/L1', 3, false, false, true], ['b1/L2', 1, true, false, true], ['b2/L1', 4, false, true, false],
  ])
  assert.deepEqual(launchCounts(frames).map(l => l.events), [1, 1, 1, 0])
})

test('a whole launch on another image is counted, not hidden', () => {
  const frames = [
    ...['r', 'r'].map((h, i) => frame('L1', i + 1, h)), ...['r', 'r'].map((h, i) => frame('L2', i + 1, h)),
    ...['s', 's'].map((h, i) => frame('L3', i + 1, h)),
  ]
  assert.equal(events(frames).events.length, 2)
})

test('batches pool by variant and keep exits and errors', () => {
  const report = (hashes, ok = true, errors = []) => ({ ok, errors, build: { files: { 'index-A.js': 'h' } }, frames: hashes.map((h, i) => ({ launch: 1, rep: i + 1, hash: h, renderer: 'WebGL 2', pose: 'wet-Catedral', id: String(i) })) })
  assert.equal(variantOf('b2__no-veil'), 'no-veil')
  const p = pool({ 'b1__control': report(['r', 'r']), 'b2__control': report(['r', 't'], false), 'b1__ripple3': report(['q', 'q'], true, ['boom']) })
  assert.deepEqual(Object.keys(p).sort(), ['control', 'ripple3'])
  assert.deepEqual(p.control.exits, [0, 1])
  assert.deepEqual(new Set(p.control.frames.map(f => f.unit)), new Set(['b1/L1', 'b2/L1']))
  const rows = compare(p, 'WebGL 2 wet-Catedral')
  assert.deepEqual([rows.control.events, rows.control.launchesWithEvents, rows.ripple3.events, rows.ripple3.errors], [1, 1, 0, 1])
  assert.ok(rows.ripple3.vsControl.captures > .99)
})

test('Fisher exact test matches known values', () => {
  assert.ok(Math.abs(fisher(3, 1, 1, 3) - 0.4857) < 1e-3)
  assert.ok(Math.abs(fisher(10, 0, 0, 10) - 1.0825e-5) < 1e-7)
  assert.ok(Math.abs(fisher(0, 96, 0, 96) - 1) < 1e-9)
  assert.ok(Math.abs(fisher(0, 192, 4, 188) - 0.1230) < 1e-4)
})

const image = (values) => ({ width: values.length, height: 1, channels: 4, data: Buffer.from(values.flatMap(v => [v, v, v, 255])) })

test('attribution finds which layer covers the changed pixels', () => {
  const ref = image([10, 20, 30, 40]), alt = image([10, 21, 30, 42])
  assert.deepEqual([...deltas(ref, alt).keys()], [1, 3])
  assert.deepEqual(coverage(ref, alt, image([10, 99, 30, 99])), { changed: 2, covered: 2, maxShift: 79, framePixelsAffected: 2 })
  assert.deepEqual(coverage(ref, alt, image([0, 20, 30, 40])), { changed: 2, covered: 0, maxShift: 0, framePixelsAffected: 1 })
  assert.deepEqual(samePattern([ref, alt], [image([5, 20, 30, 40]), image([5, 21, 30, 42])]), { changedA: 2, changedB: 2, samePositions: 2, sameDeltas: 2, referencesDifferAt: 1 })
  assert.equal(samePattern([ref, alt], [ref, image([10, 22, 30, 42])]).sameDeltas, 1)
  assert.throws(() => deltas(ref, image([1, 2])), /size/)
})

test('archived QA_14 frames: the water alternative lies on the veil only', async () => {
  const r = await attribute()
  assert.deepEqual(r.coverage['no-veil'], { changed: 64, covered: 64, maxShift: 106, framePixelsAffected: 2021 })
  assert.equal(r.coverage['no-mist'].covered, 2)
  assert.equal(r.coverage['no-ripples'].covered, 0)
  assert.deepEqual(r.patterns['no-ripples'], { changedA: 64, changedB: 64, samePositions: 64, sameDeltas: 64, referencesDifferAt: 8 })
  assert.deepEqual([r.patterns['no-mist'].samePositions, r.patterns['no-mist'].sameDeltas, r.patterns['no-mist'].changedB], [64, 64, 70])
})
