import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { decodePng } from '../tools/capture.mjs'
import { archive, diffImages, pixelHash, reproducibility, settings, variants } from '../tools/webgl-drift.mjs'

const image = (width, height, fill = [10, 20, 30, 255]) => {
  const data = Buffer.alloc(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set(fill, i * 4)
  return { width, height, channels: 4, data }
}
const copy = img => ({ ...img, data: Buffer.from(img.data) })

test('identical images hash and compare as equal', () => {
  const a = image(320, 180), b = copy(a)
  assert.equal(pixelHash(a), pixelHash(b))
  const d = diffImages(a, b)
  assert.equal(d.pixels, 0)
  assert.equal(d.channels, 0)
  assert.equal(d.max, 0)
  assert.equal(d.box, null)
  assert.deepEqual(d.tiles, [])
})

test('a one-step change in one channel of one pixel is caught exactly', () => {
  const a = image(320, 180), b = copy(a)
  b.data[(100 * 320 + 200) * 4 + 1] += 1
  assert.notEqual(pixelHash(a), pixelHash(b))
  const d = diffImages(a, b)
  assert.deepEqual([d.pixels, d.channels, d.max], [1, 1, 1])
  assert.deepEqual(d.maxByChannel, [0, 1, 0, 0])
  assert.deepEqual(d.box, [200, 100, 200, 100])
  assert.deepEqual(d.tiles, [{ x: 160, y: 90, pixels: 1 }])
})

test('several changes report channels, maxima, bounds and regions', () => {
  const a = image(320, 180), b = copy(a)
  const set = (x, y, c, v) => { b.data[(y * 320 + x) * 4 + c] = v }
  set(0, 0, 0, 110)                        // red +100
  set(319, 179, 2, 0); set(319, 179, 1, 0) // blue -30, green -20
  set(5, 5, 3, 0)                          // alpha only: not an RGB pixel change
  const d = diffImages(a, b)
  assert.equal(d.pixels, 2)
  assert.equal(d.channels, 3)
  assert.equal(d.max, 100)
  assert.deepEqual(d.maxByChannel, [100, 20, 30, 255])
  assert.deepEqual(d.box, [0, 0, 319, 179])
  assert.equal(d.tiles.length, 2)
  assert.notEqual(pixelHash(a), pixelHash(b), 'the hash covers alpha')
})

test('different sizes never compare as equal', () => {
  const d = diffImages(image(4, 4), image(4, 5))
  assert.deepEqual(d.size, [[4, 4], [4, 5]])
})

test('variants and reproducibility group frames by exact hash', () => {
  const a = image(16, 9), b = copy(a)
  b.data[0] = 99
  const frame = (id, launch, page, img) => ({ id, launch, page, image: img, hash: pixelHash(img) })
  const frames = [
    frame('L1-r1', 1, 1, a), frame('L1-r2', 1, 1, a),
    frame('L2-r1', 2, 1, b), frame('L2-r2', 2, 1, a),
    frame('L3-r1', 3, 1, a), frame('L3-r2', 3, 1, a),
  ]
  const list = variants(frames)
  assert.equal(list.length, 2)
  assert.deepEqual(list.map(v => v.count), [5, 1])
  assert.deepEqual(list[1].frames, ['L2-r1'])
  assert.equal(list[0].diff, null)
  assert.equal(list[1].diff.pixels, 1)
  const r = reproducibility(frames)
  assert.equal(r.distinct, 2)
  assert.deepEqual(r.withinPage, { groups: 3, stable: 2 })
  assert.equal(r.firstFrames, 2)
  assert.equal(r.lastFrames, 1)
})

test('a deliberate change in an archived frame is found and located', async () => {
  const png = await readFile('tasks/evidence/FX_05/after/WebGL2/dry-Catedral.png')
  const a = decodePng(png), b = decodePng(png)
  assert.equal(pixelHash(a), pixelHash(b))
  const at = (640 + 300 * a.width) * a.channels
  b.data[at] = b.data[at] ^ 0x40
  const d = diffImages(a, b)
  assert.deepEqual([d.pixels, d.channels, d.max], [1, 1, 64])
  assert.deepEqual(d.box, [640, 300, 640, 300])
})

test('settings reject runs that cannot compare anything', () => {
  assert.throws(() => settings({ DRIFT_REPEATS: '1' }), /at least 2/)
  assert.throws(() => settings({ DRIFT_POSES: 'nowhere' }), /DRIFT_POSES/)
  assert.throws(() => settings({ DRIFT_RENDERERS: 'Canvas' }), /DRIFT_RENDERERS/)
  assert.throws(() => settings({ DRIFT_LAUNCHES: '0' }), /DRIFT_LAUNCHES/)
  const s = settings({})
  assert.equal(s.launches, 3)
  assert.equal(s.seed, 419)
  assert.equal(s.dpr, 1)
  assert.equal(settings({ DRIFT_SEED: 'none' }).seed, null)
})

test('the FX_05 archive matches its JSON and shows two WebGL 2 patterns', async () => {
  const result = await archive()
  for (const r of Object.values(result)) {
    assert.equal(r.shaMatchesJson, 33)
    assert.equal(r.diffMatchesJson, 33)
    assert.equal(r.bytesDifferPixelsEqual, 0)
  }
  assert.equal(result.WebGPU.pixelsEqual, 33)
  assert.equal(result.WebGL2.pixelsEqual, 6)
  assert.equal(result.WebGL2.seededBeforeIsUnseededAfter, 33)
  assert.equal(result.WebGL2.seededAfterIsUnseededBefore, 32)
})
