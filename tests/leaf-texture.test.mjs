import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { decodePng } from '../tools/capture.mjs'
import { LEAF, REFERENCES, coverage, flipRows, rawHash, texelDiff, verifyAsset } from '../tools/check-leaf-texture.mjs'
import { sha256 } from '../tools/webgl-drift.mjs'

const leaf = () => decodePng(readFileSync(LEAF.file))
const copy = image => ({ ...image, data: Buffer.from(image.data) })

test('the shipped leaf PNG is the QA_12 leaf A raster, byte for byte', async () => {
  const report = await verifyAsset()
  assert.deepEqual(report.checks, { bytes: true, pixels: true, size: true, referencesIntact: true, equalsA: true, orientation: true })
  assert.equal(report.bytes, 46791)
  assert.deepEqual(report.colourChunks, [])
  assert.equal(sha256(readFileSync(LEAF.file)), sha256(readFileSync(REFERENCES.A.file)))
})

test('A and B rasters keep their archived differences and coverage', async () => {
  const { references } = await verifyAsset()
  assert.deepEqual(references.B.diff, { texels: 295, rgb: 263, alphaOnly: 32, coverageFlips: 2, max: [33, 33, 33, 64], box: [13, 14, 234, 238] })
  assert.equal(references.software.diff.texels, 14220)
  const a = coverage(leaf())
  assert.deepEqual({ ...a, meanAlpha: undefined, meanShade: undefined },
    { texels: 65536, transparent: 32310, opaque: 31041, partial: 2185, kept: 32674, meanAlpha: undefined, meanShade: undefined, box: [5, 6, 248, 243] })
  assert.equal(references.B.coverage.kept - a.kept, 2)
})

test('one changed value in any channel is reported', () => {
  const a = leaf()
  for (const [channel, field] of [[0, 'rgb'], [3, 'alphaOnly']]) {
    const b = copy(a)
    const i = (128 * 256 + 128) * 4 + channel
    b.data[i] ^= 1
    const d = texelDiff(a, b)
    assert.equal(d.texels, 1)
    assert.equal(d[field], 1)
    assert.deepEqual(d.box, [128, 128, 128, 128])
    assert.notEqual(rawHash(b), LEAF.pixels)
  }
})

test('alpha crossing the cutout threshold counts as a coverage change', () => {
  const a = leaf(), b = copy(a)
  const i = (128 * 256 + 128) * 4 + 3
  b.data[i] = a.data[i] >= 87 ? 86 : 87
  assert.equal(texelDiff(a, b).coverageFlips, 1)
  const c = coverage(b)
  assert.equal(Math.abs(c.kept - coverage(a).kept), 1)
})

test('orientation and size changes are detected', () => {
  const a = leaf()
  const flipped = flipRows(a)
  assert.ok(texelDiff(a, flipped).texels > 1000)
  assert.deepEqual(flipRows(flipped).data, a.data)
  assert.ok(texelDiff(a, { ...a, width: 128, data: a.data.subarray(0, a.data.length / 2) }).size)
})

test('verifyAsset fails on a deliberately altered runtime copy', async () => {
  const root = mkdtempSync(join(tmpdir(), 'leaf-'))
  try {
    for (const ref of Object.values(REFERENCES)) cpSync(ref.file, join(root, ref.file))
    const a = leaf(), raw = Buffer.alloc(a.height * (a.width * 4 + 1))
    for (let y = 0; y < a.height; y++) a.data.copy(raw, y * (a.width * 4 + 1) + 1, y * a.width * 4, (y + 1) * a.width * 4)
    raw[(100 * (a.width * 4 + 1)) + 1 + 100 * 4 + 1] ^= 0x40
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(a.width, 0); ihdr.writeUInt32BE(a.height, 4); ihdr[8] = 8; ihdr[9] = 6
    const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); return b }
    const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
    cpSync(LEAF.file, join(root, LEAF.file))
    writeFileSync(join(root, LEAF.file), png)
    const report = await verifyAsset(root)
    assert.equal(report.ok, false)
    assert.equal(report.checks.bytes, false)
    assert.equal(report.checks.equalsA, false)
    assert.equal(report.checks.referencesIntact, true)
    assert.deepEqual(report.references.A.diff, { texels: 1, rgb: 1, alphaOnly: 0, coverageFlips: 0, max: [0, 64, 0, 0], box: [100, 100, 100, 100] })
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('runtime loads the PNG, not a canvas or archived evidence', () => {
  const leafSource = readFileSync('src/leafTexture.ts', 'utf8')
  const gardens = readFileSync('src/gardens.ts', 'utf8')
  assert.match(leafSource, /from '\.\.\/assets\/runtime\/foliage\/leaf-cluster\.png'/)
  assert.match(leafSource, /colorSpace=SRGBColorSpace/)
  assert.match(leafSource, /anisotropy=4/)
  for (const source of [leafSource, gardens]) {
    assert.doesNotMatch(source, /CanvasTexture|getContext\(|createElement\(.canvas/)
  }
  assert.doesNotMatch(leafSource, /tasks\/evidence/)
  assert.match(gardens, /export async function gardens\(pavement:ReturnType<typeof slabPaving>\)\{/)
  assert.match(gardens, /const leaves=vegetation\(leaf,\.21\)/)
})

test('the build ships the leaf PNG unchanged', { skip: !existsSync('dist/assets') && 'run npm run build first' }, () => {
  const files = readdirSync('dist/assets').filter(f => /^leaf-cluster-.*\.png$/.test(f))
  assert.equal(files.length, 1)
  assert.equal(sha256(readFileSync('dist/assets/' + files[0])), LEAF.bytes)
})
