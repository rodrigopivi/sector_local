import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { LinearFilter, LinearMipmapNearestFilter, LinearMipmapLinearFilter } from 'three'
import { MODULE, VARIANTS, ARMS, GL, PLAN, EXPECT, qa16Chain, compareLevels, effective, verify, steady, contested, contrast, foreignChrome, chainReport, boxStep, ROUNDING } from '../tools/fountain-mipmaps.mjs'
import { substitute, occurrences } from '../tools/fountain-layers.mjs'
import { checkBuilds, campaignExit } from '../tools/fountain-veil.mjs'

const source = await readFile(MODULE, 'utf8')
const changed = (a, b) => { const x = a.split('\n'), y = new Set(b.split('\n')); return x.filter(l => !y.has(l)) }
const added = (a, b) => changed(b, a)

test('every substitution matches the pinned source exactly once', () => {
  for (const [name, subs] of Object.entries(VARIANTS)) for (const [from] of subs) assert.equal(occurrences(source, from), 1, `${name}: ${from}`)
  assert.equal(substitute(source, VARIANTS.control).code, source)
})

test('three filter constants are written by value', () => {
  assert.deepEqual(GL, { LinearFilter, LinearMipmapNearestFilter, LinearMipmapLinearFilter })
})

test('each arm changes only the veil texture lines', () => {
  const diff = n => { const out = substitute(source, VARIANTS[n]).code; return { removed: changed(source, out).map(l => l.trim()), added: added(source, out).map(l => l.trim()) } }
  assert.deepEqual(diff('gpu-nearest-mip'), { removed: ['map.minFilter=LinearMipmapLinearFilter'], added: ['map.minFilter=1007'] })
  assert.deepEqual(diff('gpu-linear'), { removed: ['map.minFilter=LinearMipmapLinearFilter'], added: ['map.minFilter=LinearFilter'] })
  assert.deepEqual(diff('no-generation'), { removed: ['map.generateMipmaps=true', 'map.minFilter=LinearMipmapLinearFilter'], added: ['map.generateMipmaps=false', 'map.minFilter=LinearFilter'] })
  const cpu = diff('cpu-chain')
  assert.deepEqual(cpu.removed, ['map.generateMipmaps=true'])
  assert.ok(cpu.added.includes('map.generateMipmaps=false;map.mipmaps=qa16Chain(map.image.data,w,h)'))
  assert.ok(cpu.added[0].startsWith('function qa16Chain(data, width, height) {'))
  // The trilinear filter line is untouched in the CPU arm.
  assert.match(substitute(source, VARIANTS['cpu-chain']).code, /map\.minFilter=LinearMipmapLinearFilter/)
  // QA_15 no-mipmaps reproduced exactly.
  assert.deepEqual(VARIANTS['no-generation'], [['map.generateMipmaps=true', 'map.generateMipmaps=false'], ['map.minFilter=LinearMipmapLinearFilter', 'map.minFilter=LinearFilter']])
})

test('unexpected source fails instead of building', () => {
  assert.throws(() => substitute(source.replace('map.generateMipmaps=true', 'map.generateMipmaps=!0'), VARIANTS['cpu-chain']), /found 0/)
  assert.throws(() => substitute(source + '\nmap.minFilter=LinearMipmapLinearFilter', VARIANTS['gpu-linear']), /found 2/)
  assert.throws(() => substitute(substitute(source, VARIANTS['gpu-nearest-mip']).code, VARIANTS['gpu-nearest-mip']), /found 0/)
})

test('build guards are shared with QA_15', () => {
  const files = { 'index.html': 'h', 'assets/index-A.js': 'a' }
  assert.equal(checkBuilds({ control: { files, moduleSha256: 'm', transformedSha256: 'm' } }, files).controlMatchesDist.equal, true)
  assert.throws(() => checkBuilds({ control: { files, moduleSha256: 'm', transformedSha256: 'm' }, x: { files, moduleSha256: 'm', transformedSha256: 'n' } }, files), /unexpected difference from control: none/)
})

test('CPU chain runs 64 × 256 down to 1 × 1 with level 0 untouched', () => {
  const data = Uint8Array.from({ length: 64 * 256 * 4 }, (_, i) => (i * 37) % 256)
  const chain = qa16Chain(data, 64, 256)
  assert.deepEqual(chain.map(l => `${l.width}x${l.height}`), ['64x256', '32x128', '16x64', '8x32', '4x16', '2x8', '1x4', '1x2', '1x1'])
  assert.equal(chain[0].data, data)
  for (const l of chain) assert.equal(l.data.length, l.width * l.height * 4)
})

test('CPU chain box filter and rounding, including one-texel widths', () => {
  // 2×2 → 1×1: four texels, round half up.
  const px = (...v) => Uint8Array.from(v.flatMap(x => [x, x, x, x]))
  assert.deepEqual([...qa16Chain(px(1, 1, 1, 2), 2, 2)[1].data], [1, 1, 1, 1]) // 5/4 = 1.25
  assert.deepEqual([...qa16Chain(px(1, 1, 2, 2), 2, 2)[1].data], [2, 2, 2, 2]) // 6/4 = 1.5 → 2
  assert.deepEqual([...qa16Chain(px(0, 0, 0, 1), 2, 2)[1].data], [0, 0, 0, 0]) // 0.25
  assert.deepEqual([...qa16Chain(px(255, 255, 255, 254), 2, 2)[1].data], [255, 255, 255, 255]) // 254.75
  // 1×4 → 1×2 → 1×1: pairs only, (a + b + 1) >> 1.
  const tall = qa16Chain(px(1, 2, 10, 13), 1, 4)
  assert.deepEqual(tall.map(l => [...l.data].filter((_, i) => i % 4 === 0)), [[1, 2, 10, 13], [2, 12], [7]])
  // 4×1 rows likewise, and channels are independent (no premultiply).
  const wide = qa16Chain(Uint8Array.from([10, 20, 30, 0, 11, 21, 31, 255, 0, 0, 0, 0, 0, 0, 0, 0]), 4, 1)
  assert.deepEqual([...wide[1].data], [11, 21, 31, 128, 0, 0, 0, 0])
})

test('the injected chain source behaves like the tested function', () => {
  const injected = substitute(source, VARIANTS['cpu-chain']).code
  const text = injected.slice(injected.indexOf('function qa16Chain'), injected.indexOf('function fallingWater'))
  const fn = new Function(`${text}; return qa16Chain`)()
  const data = Uint8Array.from({ length: 8 * 32 * 4 }, (_, i) => (i * 101) % 256)
  const a = fn(data, 8, 32), b = qa16Chain(data, 8, 32)
  assert.deepEqual(a.map(l => [...l.data]), b.map(l => [...l.data]))
})

test('level comparison counts texels, maximum and mean', () => {
  const lv = (w, h, v) => ({ width: w, height: h, data: Uint8Array.from(v) })
  assert.deepEqual(compareLevels([lv(1, 2, [1, 2, 3, 4, 5, 6, 7, 8])], [lv(1, 2, [1, 2, 3, 4, 5, 6, 7, 10])]), [{ level: 0, width: 1, height: 2, texelsDiffering: 1, of: 2, max: 2, meanAbs: 0.25 }])
  assert.deepEqual(compareLevels([lv(1, 1, [0, 0, 0, 0])], [lv(2, 1, [0, 0, 0, 0, 0, 0, 0, 0])]), [{ level: 0, comparable: false }])
})

const record = over => ({ levels: 9, internalFormat: 32856, uploads: [{ level: 0, hash: 'aa', flipY: false, premultiply: false, alignment: 1 }], generateMipmap: 1, params: {}, state: { min: 9987, mag: 9729 }, ...over })

test('effective texture state is checked against each arm', () => {
  assert.deepEqual(verify('control', effective(record())), [])
  assert.equal(effective(record()).sampling, 'trilinear')
  assert.deepEqual(verify('gpu-linear', effective(record({ state: { min: 9729, mag: 9729 } }))), [])
  // A collapsed arm (no generation where generation was intended) is flagged.
  assert.deepEqual(verify('gpu-linear', effective(record({ generateMipmap: 0, levels: 1, state: { min: 9729, mag: 9729 } }))), ['storageLevels: expected 9, got 1', 'generateMipmap: expected 1, got 0'])
  assert.deepEqual(verify('cpu-chain', effective(record({ generateMipmap: 0, uploads: Array.from({ length: 9 }, (_, level) => ({ level, hash: 'x' + level, flipY: false, premultiply: false, alignment: 1 })) }))), [])
  assert.deepEqual(verify('gpu-nearest-mip', effective(record())), ['minFilter: expected "LINEAR_MIPMAP_NEAREST", got "LINEAR_MIPMAP_LINEAR"'])
  assert.deepEqual(Object.keys(EXPECT), ARMS)
})

test('steady image is the most captured hash', () => {
  assert.equal(steady({ reference: 'a', variants: [{ hash: 'a', captures: 1 }, { hash: 'b', captures: 3 }] }), 'b')
  assert.equal(steady({ reference: 'a', variants: [{ hash: 'a', captures: 4 }] }), 'a')
  assert.equal(steady(undefined), null)
})

test('contention, contrasts and retained failures', () => {
  const schedule = [{ run: 'c1__control', overlapSamples: 0, otherAtStart: 0, exit: 1 }, { run: 'c1__gpu-linear', overlapSamples: 2, otherAtStart: 0, exit: 0 }, { run: 'c2__control', overlapSamples: 0, otherAtStart: 1, exit: 0 }]
  assert.deepEqual([...contested(schedule)], ['c1__gpu-linear', 'c2__control'])
  assert.equal(campaignExit(schedule), 1)
  const p = contrast({ events: 0, captures: 864, launchesWithEvents: 0, launches: 18 }, { events: 5, captures: 864, launchesWithEvents: 5, launches: 18 })
  assert.ok(Math.abs(p.launches - 0.0455) < 1e-3)
  assert.ok(Math.abs(p.captures - 0.0621) < 1e-3)
  assert.equal(PLAN.contrasts.length, 5)
  for (const c of PLAN.contrasts) assert.ok(VARIANTS[c.a] && VARIANTS[c.b])
})

test('archived inspection: arms effective, level 0 shared, GPU levels within 2 of the CPU chain', async () => {
  const j = JSON.parse(await readFile('tasks/evidence/QA_16/inspect.json', 'utf8'))
  for (const arm of ARMS) assert.ok(j.arms[arm].ok, arm)
  assert.equal(new Set(ARMS.map(a => j.arms[a].effective[0].level0Hash)).size, 1)
  const gpu = j.gpuLevels.map(l => ({ width: l.width, height: l.height, data: Uint8Array.from(Buffer.from(l.base64, 'base64')) }))
  const cmp = compareLevels(qa16Chain(gpu[0].data, 64, 256), gpu)
  assert.equal(cmp[0].texelsDiffering, 0)
  assert.ok(cmp.every(l => l.max <= 2))
  assert.deepEqual(cmp.map(l => l.texelsDiffering), j.chains.cpuArmVsGpuGenerated.map(l => l.texelsDiffering))
})

test('other agents\' Chrome is detected by executable, not by command text', () => {
  const ps = `
    1     0 launchd
    400   1 /bin/zsh -c pgrep -fl "Chrome.*--headless" | wc -l; node tools/fountain-mipmaps.mjs campaign
    500 400 node tools/fountain-mipmaps.mjs campaign
    510 500 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new --remote-debugging-pipe
    511 510 /Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Framework.framework/Helpers/Google Chrome Helper (GPU).app/Contents/MacOS/Google Chrome Helper (GPU) --type=gpu-process --headless
    600   1 node tools/check-scenery.mjs --bays
    610 600 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome --disable-gpu-sandbox --headless --no-sandbox
    700   1 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome
    800   1 /Users/x/Library/Caches/ms-playwright/chromium-1180/chrome-mac/Chromium.app/Contents/MacOS/Chromium --headless`
  assert.equal(foreignChrome(ps, 500), 2)
  assert.equal(foreignChrome(ps, 600), 3)
})

test('rounding rules and the archived chain report are reproducible', async () => {
  const px = Uint8Array.from([1, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 2]) // 2×2, sum 6 per channel
  assert.deepEqual([...boxStep(px, 2, 2, ROUNDING.halfUp).data], [2, 2, 2, 2])
  assert.deepEqual([...boxStep(px, 2, 2, ROUNDING.truncate).data], [1, 1, 1, 1])
  assert.deepEqual([...boxStep(px, 2, 2, ROUNDING.halfEven).data], [2, 2, 2, 2])
  assert.equal(ROUNDING.halfEven(10, 4), 2) // 2.5 → 2
  const inspection = JSON.parse(await readFile('tasks/evidence/QA_16/inspect.json', 'utf8'))
  const archived = JSON.parse(await readFile('tasks/evidence/QA_16/chain.json', 'utf8'))
  assert.deepEqual(JSON.parse(JSON.stringify(chainReport(inspection))), archived)
})
