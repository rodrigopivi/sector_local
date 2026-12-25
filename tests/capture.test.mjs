import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compareImages, decodePng, settle } from '../tools/capture.mjs'

const evidence = 'tasks/evidence/ART_02/desktop/'

function capture(env) {
  return new Promise(resolve => execFile('node', ['tools/capture.mjs'], {
    env: { ...process.env, LIGHT_REVIEW: '', QA_INJECT: '', QA_RUNS: '2', QA_SAMPLES: '0', ...env }, maxBuffer: 1 << 24, timeout: 300000,
  }, (error, stdout, stderr) => resolve({ code: error ? error.code ?? 1 : 0, out: stdout + stderr })))
}
const scratch = name => mkdtemp(join(tmpdir(), 'aqp-qa09-' + name + '-'))
const runJson = async (dir, preset, run) => JSON.parse(await readFile(join(dir, preset, 'run' + run + '.json'), 'utf8'))

test('pixel comparison reproduces the recorded ART_02 Municipalidad drift', async () => {
  const [first, second] = await Promise.all([
    readFile(evidence + 'plaza-Municipalidad.png'), readFile(evidence + 'plaza-Municipalidad-mismatch.png')])
  const image = decodePng(first)
  assert.deepEqual([image.width, image.height], [1280, 720])
  assert.deepEqual(compareImages(first, first), { pixels: 0, channels: 0, max: 0, box: null })
  const diff = compareImages(first, second)
  assert.equal(diff.channels, 90)
  assert.equal(diff.max, 7)
  assert.equal(diff.pixels, 59)
})

test('stationary renders settle only on consecutive identical captures', () => {
  assert.deepEqual(settle(['a']), { done: false, hash: null, transients: [] })
  assert.deepEqual(settle(['a', 'a']), { done: true, hash: 'a', transients: [] })
  assert.equal(settle(['b', 'a', 'a']).done, false)
  assert.deepEqual(settle(['b', 'a', 'a', 'a']), { done: true, hash: 'a', transients: ['b'] })
  assert.deepEqual(settle(['a', 'b', 'a', 'a', 'a']), { done: true, hash: 'a', transients: ['b'] })
  assert.equal(settle(['a', 'b', 'a', 'b', 'a', 'b']).done, false)
})

test('replayed drift poses match across fresh pages with a frozen clock', async () => {
  const dir = await scratch('replay')
  // The ART_02 drift poses and the camera changes that preceded them.
  const { code, out } = await capture({ QA_DIR: dir, QA_POSES: 'Flores,Municipalidad,Pileta,Pórtico,Vista alta' })
  assert.equal(code, 0, out)
  assert.match(out, /10 matching frame pairs/)
  for (const preset of ['desktop', 'compact']) for (const run of [1, 2]) {
    const report = await runJson(dir, preset, run)
    assert.equal(report.clock.now, 1000)
    assert.equal(report.clock.date, report.epoch)
    assert.ok(report.clock.sceneCallbacks > 0)
    assert.ok(report.chrome && report.userAgent)
    assert.deepEqual(report.frames.map(f => f.previous), [null, 'plaza-Flores', 'plaza-Municipalidad', 'plaza-Pileta', 'plaza-Pórtico'])
    for (const frame of report.frames) {
      assert.ok(['WebGPU', 'WebGL 2'].includes(frame.backend))
      assert.ok(frame.renders >= 2)
      assert.equal(frame.sequence.at(-1), frame.hash.slice(0, 12))
    }
  }
})

test('the error sentinel still fails the capture', async () => {
  const { code, out } = await capture({ QA_DIR: await scratch('error'), QA_INJECT: '1', QA_POSES: 'Apertura' })
  assert.notEqual(code, 0)
  assert.match(out, /QA sentinel/)
})

test('a persistent difference between pages fails with a pixel report', async () => {
  const dir = await scratch('drift')
  const { code, out } = await capture({ QA_DIR: dir, QA_INJECT: 'drift', QA_POSES: 'Apertura' })
  assert.notEqual(code, 0)
  assert.match(out, /Mismatch desktop plaza-Apertura/)
  const [mismatch] = (await runJson(dir, 'desktop', 2)).mismatches
  assert.equal(mismatch.key, 'plaza-Apertura')
  assert.ok(mismatch.channels > 0 && mismatch.max > 0)
  assert.ok((await readdir(join(dir, 'desktop'))).includes('plaza-Apertura-mismatch.png'))
})

test('a transient frame is redrawn, recorded and kept out of the comparison', async () => {
  const dir = await scratch('flicker')
  const { code, out } = await capture({ QA_DIR: dir, QA_INJECT: 'flicker', QA_POSES: 'Apertura' })
  assert.equal(code, 0, out)
  const [frame] = (await runJson(dir, 'desktop', 1)).frames
  // Renderer transients may add redraws. The injected one is always the first capture.
  assert.ok(frame.renders >= 4)
  const injected = frame.transients.find(t => t.index === 0)
  assert.ok(injected && injected.count === 1 && injected.channels > 0)
  assert.equal(frame.hash, (await runJson(dir, 'desktop', 2)).frames[0].hash)
})

test('invalid replay settings fail instead of skipping comparisons', async () => {
  for (const [key, value] of [['QA_RUNS', 'oops'], ['QA_RUNS', '2.5'], ['QA_SAMPLES', '-1'],
    ['QA_POSES', ','], ['QA_POSES', 'Apertura,Missing'], ['QA_INJECT', 'typo']]) {
    const { code, out } = await capture({ [key]: value })
    assert.notEqual(code, 0)
    assert.match(out, new RegExp(key))
  }
})
