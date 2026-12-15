// Veil property isolation (QA_15). Diagnostic builds only: production source,
// configuration, earlier tools and the normal dist are never written.
//
//   node tools/fountain-veil.mjs build [variant ...]      diagnostic builds in VEIL_DIR/builds
//   node tools/fountain-veil.mjs campaign [variant ...]   interleaved batches, replayed with tools/fountain-drift.mjs
//   node tools/fountain-veil.mjs detail [variant ...]     short reference replays of every build, per pose
//   node tools/fountain-veil.mjs summary                  pooled comparison of saved reports, no browser
//   node tools/fountain-veil.mjs water                    changed and lost water per variant, no browser
//
// Each variant changes one property of the falling-water veil in
// src/fountainSpray.ts through an in-memory Vite transform. The QA_14 helpers
// (tools/fountain-layers.mjs) and the QA_13 replay (tools/fountain-drift.mjs)
// are imported read-only. Every substitution must match exactly once, the
// transform must see the module exactly once, the control must build
// byte-identical to `npm run build` output in dist/, and each variant may
// differ from the control in JS and index.html only.
//
// campaign runs VEIL_BATCHES (6) batches; each batch replays every arm once
// with VEIL_LAUNCHES (3) fresh launches × VEIL_REPEATS (48) captures, in an
// order rotated per batch. The actual order, times and exits are written to
// VEIL_DIR/schedule.json. Defaults: rainy Catedral (VEIL_POSE) on WebGL 2
// (VEIL_RENDERER). A run that finds variation or errors is kept and counted;
// campaign exits 1 if any did (strict, as QA_13 and QA_14).
import { build } from 'vite'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { decodePng } from './capture.mjs'
import { MODULE, substitute, sameFiles, pool, compare, events, reference, deltas } from './fountain-layers.mjs'

export { MODULE }

// Pinned veil material (e91a526), src/fountainSpray.ts fallingWater():
//   map.generateMipmaps=true; map.minFilter=LinearMipmapLinearFilter
//   new MeshBasicMaterial({map,transparent:true,side:DoubleSide,depthWrite:false})
//   material.forceSinglePass=true
// FrontSide is written as its value 0 (three's FrontSide) so the import list
// stays untouched; a test checks the constant.
const VEIL_MATERIAL = '{map,transparent:true,side:DoubleSide,depthWrite:false}'
export const VARIANTS = {
  control: [],
  'front-side': [[VEIL_MATERIAL, '{map,transparent:true,side:0,depthWrite:false}']],
  'no-mipmaps': [['map.generateMipmaps=true', 'map.generateMipmaps=false'], ['map.minFilter=LinearMipmapLinearFilter', 'map.minFilter=LinearFilter']],
  'two-pass': [['material.forceSinglePass=true', 'material.forceSinglePass=false']],
  'depth-write': [[VEIL_MATERIAL, '{map,transparent:true,side:DoubleSide,depthWrite:true}']],
  // Reference only: locates the veil's pixels for water accounting.
  'no-veil': [['root.add(mist,ripples,veil)', 'root.add(mist,ripples)']],
}
export const ARMS = ['control', 'front-side', 'no-mipmaps', 'two-pass', 'depth-write']

const sha = data => createHash('sha256').update(data).digest('hex')

export function veilPlugin(subs, record) {
  return {
    name: 'qa15-fountain-veil',
    enforce: 'pre',
    transform(code, id) {
      const path = id.split('?')[0]
      if (!path.endsWith(sep + MODULE.split('/').join(sep)) && !path.endsWith('/' + MODULE)) return null
      const r = substitute(code, subs)
      record.push({ id: path, ...r })
      return { code: r.code, map: null }
    },
  }
}

async function fileHashes(root) {
  const out = {}
  async function walk(dir) {
    for (const e of await readdir(join(root, dir), { withFileTypes: true })) {
      const rel = dir ? dir + '/' + e.name : e.name
      if (e.isDirectory()) await walk(rel)
      else out[rel] = sha(await readFile(join(root, rel)))
    }
  }
  await walk('')
  return Object.fromEntries(Object.entries(out).sort())
}

export async function buildVariant(name, dir) {
  const subs = VARIANTS[name]
  if (!subs) throw Error('Unknown variant ' + name)
  const outDir = resolve(dir, 'builds', name)
  const record = []
  await build({ root: process.cwd(), logLevel: 'error', plugins: [veilPlugin(subs, record)], build: { outDir, emptyOutDir: true } })
  if (record.length !== 1) throw Error(`${name}: transform saw ${MODULE} ${record.length} times`)
  const r = record[0]
  if (r.sourceSha256 !== sha(await readFile(MODULE, 'utf8'))) throw Error(`${name}: transformed module differs from ${MODULE} on disk`)
  return { name, dist: outDir, substitutions: r.applied, moduleSha256: r.sourceSha256, transformedSha256: r.resultSha256, files: await fileHashes(outDir) }
}

const entry = files => Object.keys(files).filter(f => /(^|\/)index-[^/]*\.js$/.test(f)).join()

// Build-level checks: control unchanged and equal to dist; every variant
// changed its module and differs from the control only in JS and index.html.
export function checkBuilds(builds, dist) {
  const c = builds.control
  if (!c) throw Error('control build required')
  if (c.transformedSha256 !== c.moduleSha256) throw Error('control changed the module')
  const control = sameFiles(c.files, dist)
  if (!control.equal) throw Error('control build differs from dist/: ' + control.differ.join(', '))
  for (const [n, b] of Object.entries(builds)) {
    b.entry = entry(b.files)
    if (n === 'control') continue
    if (b.transformedSha256 === b.moduleSha256) throw Error(`${n}: substitution left the module unchanged`)
    const d = sameFiles(c.files, b.files).differ
    b.differsFromControl = d
    if (!d.length || d.some(f => !/\.js$/.test(f) && f !== 'index.html')) throw Error(`${n}: unexpected difference from control: ${d.join(', ') || 'none'}`)
  }
  return { controlMatchesDist: control }
}

export async function buildAll(names, dir) {
  if (!existsSync('dist/index.html')) throw Error('Run npm run build first: the control is checked against dist/')
  const builds = {}
  for (const n of new Set(['control', ...names])) builds[n] = await buildVariant(n, dir)
  return { builds, ...checkBuilds(builds, await fileHashes('dist')) }
}

// ------------------------------------------------------------- schedule

// Batch i (0-based) rotates the arms by i, a Latin square over the first
// arms.length batches; later batches repeat it reversed, so each arm takes
// every position and neighbours change between batches.
export function rotation(arms, i) {
  const k = i % arms.length
  const r = [...arms.slice(k), ...arms.slice(0, k)]
  return Math.floor(i / arms.length) % 2 ? r.reverse() : r
}

// A run is kept whatever its result; the campaign fails if any run did.
export function campaignExit(schedule) {
  return schedule.some(s => s.exit !== 0) ? 1 : 0
}

// Headless Chrome processes not started by this process (another agent's
// timed GPU work on the same machine). Pure part is tested offline.
export function foreignHeadless(psOutput, self) {
  const rows = psOutput.trim().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map(m => ({ pid: +m[1], ppid: +m[2], cmd: m[3] }))
  const parent = new Map(rows.map(r => [r.pid, r.ppid]))
  const mine = pid => { for (let p = pid, i = 0; p > 1 && i < 64; p = parent.get(p), i++) if (p === self) return true; return false }
  return rows.filter(r => /Chrome/.test(r.cmd) && /--headless/.test(r.cmd) && !mine(r.pid)).length
}

function otherBrowsers() {
  try { return foreignHeadless(execFileSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 }), process.pid) } catch { return -1 }
}

const pause = ms => new Promise(r => setTimeout(r, ms))

// Wait for other agents' headless browsers to finish (VEIL_WAIT_MAX seconds).
async function waitForGpu() {
  const t0 = Date.now(), max = Number(process.env.VEIL_WAIT_MAX || 3600) * 1000
  while (otherBrowsers() > 0 && Date.now() - t0 < max) await pause(15000)
  return Math.round((Date.now() - t0) / 1000)
}

async function replayRun(variant, dist, out, extra) {
  const { replay } = await import('./fountain-drift.mjs')
  const env = { ...process.env, FOUNTAIN_POSES: process.env.VEIL_POSE || 'wet-Catedral', FOUNTAIN_RENDERERS: process.env.VEIL_RENDERER || 'WebGL 2', ...extra, FOUNTAIN_DIST: dist, FOUNTAIN_DIR: out }
  return replay(env)
}

async function campaign(names, dir) {
  const built = await buildAll(names, dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(built, null, 2) + '\n')
  const batches = Number(process.env.VEIL_BATCHES || 6), prefix = process.env.VEIL_PREFIX || 'c'
  const schedulePath = join(dir, 'schedule.json')
  const schedule = existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : []
  for (let b = 0; b < batches; b++) {
    const order = rotation(names, b)
    for (const [position, n] of order.entries()) {
      const tag = `${prefix}${b + 1}__${n}`
      const waitedSeconds = await waitForGpu()
      const entry = { batch: `${prefix}${b + 1}`, position: position + 1, variant: n, run: tag, entry: built.builds[n].entry, waitedSeconds, otherAtStart: otherBrowsers(), start: new Date().toISOString() }
      console.log(`== ${tag} (${position + 1}/${order.length})${waitedSeconds ? ` after waiting ${waitedSeconds}s` : ''}`)
      const samples = []
      const timer = setInterval(() => samples.push(otherBrowsers()), 5000)
      let r
      try {
        r = await replayRun(n, built.builds[n].dist, join(dir, 'runs', tag), { FOUNTAIN_LAUNCHES: process.env.VEIL_LAUNCHES || '3', FOUNTAIN_REPEATS: process.env.VEIL_REPEATS || '48' })
        Object.assign(entry, { exit: r.ok ? 0 : 1, errors: r.errors?.length ?? 0, varied: r.varied ?? [] })
      } catch (e) {
        Object.assign(entry, { exit: 2, errors: 1, failure: String(e?.stack || e) })
      }
      clearInterval(timer)
      Object.assign(entry, { overlapSamples: samples.filter(x => x > 0).length, samples: samples.length, end: new Date().toISOString() })
      schedule.push(entry)
      await writeFile(schedulePath, JSON.stringify(schedule, null, 2) + '\n')
    }
  }
  return campaignExit(schedule)
}

async function detail(names, dir) {
  const built = await buildAll(names, dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(built, null, 2) + '\n')
  let ok = true
  for (const n of names) {
    const r = await replayRun(n, built.builds[n].dist, join(dir, 'runs', n), {
      FOUNTAIN_POSES: process.env.VEIL_POSES || 'wet-Catedral,wet-Pileta', FOUNTAIN_LAUNCHES: process.env.VEIL_LAUNCHES || '1', FOUNTAIN_REPEATS: process.env.VEIL_REPEATS || '4' })
    ok &&= r.ok
  }
  return ok ? 0 : 1
}

// ------------------------------------------------------------- analysis

const rgb = (im, p) => [0, 1, 2].map(c => im.data[p * im.channels + c])
const l1 = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0)

// Pixels where the veil contributes: the control reference differs from the
// no-veil reference of the same pose and renderer.
export function waterMask(control, withoutVeil) {
  return new Set(deltas(control, withoutVeil).keys())
}

function region(ref, alt, pixels) {
  const max = [0, 0, 0]
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
  for (const p of pixels) {
    const a = rgb(ref, p), b = rgb(alt, p)
    a.forEach((v, i) => { max[i] = Math.max(max[i], Math.abs(v - b[i])) })
    const x = p % ref.width, y = (p / ref.width) | 0
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
  }
  return { maxByChannel: max, box: pixels.length ? [x0, y0, x1, y1] : null }
}

// One alternative capture against its variant's reference: where, how much,
// and how much of it lies on veil water. Water if at least half does.
export function classify(ref, alt, mask) {
  const changed = [...deltas(ref, alt).keys()]
  const inWater = changed.filter(p => mask.has(p)).length
  return { pixels: changed.length, inWater, ...region(ref, alt, changed), class: changed.length && inWater * 2 >= changed.length ? 'water' : 'non-water' }
}

// Effect of a variant on the steady image: changed pixels on and off the
// water, water pixels whose veil contribution vanished (equal to the no-veil
// image), and the veil's remaining L1 contribution relative to the control.
export function waterEffect(control, variant, withoutVeil) {
  const mask = waterMask(control, withoutVeil)
  const changed = [...deltas(control, variant).keys()]
  let gone = 0, kept = 0, total = 0
  for (const p of mask) {
    const w = rgb(withoutVeil, p), v = rgb(variant, p)
    total += l1(rgb(control, p), w)
    kept += l1(v, w)
    if (!l1(v, w)) gone++
  }
  return {
    waterPixels: mask.size, changed: changed.length, changedOnWater: changed.filter(p => mask.has(p)).length,
    changedOffWater: changed.filter(p => !mask.has(p)).length, waterGone: gone,
    veilContribution: total ? kept / total : null, ...region(control, variant, changed),
    noOp: changed.length === 0,
  }
}

// Captures and launches with events per batch, from pooled frames.
export function perBatch(frames) {
  const ref = reference(frames)
  const out = {}
  for (const f of frames) {
    const b = f.unit.includes('/') ? f.unit.split('/')[0] : ''
    const x = out[b] ??= { captures: 0, events: 0, launches: new Set(), launchesWithEvents: new Set() }
    x.captures++
    x.launches.add(f.unit)
    if (f.hash !== ref) { x.events++; x.launchesWithEvents.add(f.unit) }
  }
  return Object.fromEntries(Object.entries(out).sort().map(([b, x]) => [b, { captures: x.captures, events: x.events, launches: x.launches.size, launchesWithEvents: x.launchesWithEvents.size }]))
}

const imageName = (key, hash) => `${key.replace(' ', '').replace(/ /g, '-')}-${hash.slice(0, 12)}.png`

async function readReports(root) {
  const reports = {}
  if (!existsSync(root)) return reports
  for (const d of (await readdir(root, { withFileTypes: true })).filter(d => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const f = join(root, d.name, 'report.json')
    if (existsSync(f)) reports[d.name] = JSON.parse(await readFile(f, 'utf8'))
  }
  return reports
}

async function findImage(root, runs, key, hash) {
  for (const r of runs) { const f = join(root, r, 'frames', imageName(key, hash)); if (existsSync(f)) return f }
  return null
}

// Mask source: the detail directory's control and no-veil references.
async function masks(detailDir) {
  const out = {}
  const reports = await readReports(join(detailDir, 'runs'))
  if (!reports.control || !reports['no-veil']) return out
  for (const key of Object.keys(reports.control.poses)) {
    const c = reports.control.poses[key]?.reference, w = reports['no-veil'].poses[key]?.reference
    if (!c || !w) continue
    const load = async (run, h) => decodePng(await readFile(join(detailDir, 'runs', run, 'frames', imageName(key, h))))
    out[key] = waterMask(await load('control', c), await load('no-veil', w))
  }
  return out
}

async function summary(dir, detailDir) {
  const root = join(dir, 'runs')
  const reports = await readReports(root)
  const pooled = pool(reports)
  const mask = await masks(detailDir)
  const keys = [...new Set(Object.values(pooled).flatMap(v => v.frames.map(f => `${f.renderer} ${f.pose}`)))]
  const schedulePath = join(dir, 'schedule.json')
  const out = { generated: new Date().toISOString(), runs: Object.keys(reports), schedule: existsSync(schedulePath) ? JSON.parse(await readFile(schedulePath, 'utf8')) : null, comparisons: {}, batches: {}, events: {} }
  for (const key of keys) {
    out.comparisons[key] = compare(pooled, key)
    out.batches[key] = {}
    out.events[key] = {}
    for (const [n, v] of Object.entries(pooled)) {
      const frames = v.frames.filter(f => `${f.renderer} ${f.pose}` === key)
      if (!frames.length) continue
      out.batches[key][n] = perBatch(frames)
      const { reference: ref, events: ev } = events(frames)
      const runs = v.batches
      const refFile = await findImage(root, runs, key, ref)
      const refImage = refFile && await decodePng(await readFile(refFile))
      const classes = {}
      for (const h of new Set(ev.map(e => e.hash))) {
        const f = await findImage(root, runs, key, h)
        classes[h] = !f || !refImage ? { missing: true } : mask[key] ? classify(refImage, await decodePng(await readFile(f)), mask[key]) : { ...classify(refImage, await decodePng(await readFile(f)), new Set()), class: 'unclassified' }
      }
      out.events[key][n] = { reference: ref.slice(0, 12), alternatives: classes, events: ev.map(e => ({ ...e, class: classes[e.hash]?.class })) }
      const row = out.comparisons[key][n]
      row.waterEvents = ev.filter(e => classes[e.hash]?.class === 'water').length
      row.nonWaterEvents = ev.filter(e => classes[e.hash]?.class === 'non-water').length
    }
  }
  await writeFile(join(dir, 'summary.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.comparisons)) for (const [n, x] of Object.entries(rows)) {
    const pb = Object.values(out.batches[key][n]).map(b => b.events).join(' ')
    console.log(`${key.padEnd(20)} ${n.padEnd(12)} ${x.events}/${x.captures} (water ${x.waterEvents}, other ${x.nonWaterEvents}) launches ${x.launchesWithEvents}/${x.launches} batches [${pb}] alt ${x.alternatives.join(',') || '-'}${x.vsControl ? ` p(captures) ${x.vsControl.captures.toFixed(4)} p(launches) ${x.vsControl.launches.toFixed(4)}` : ''} errors ${x.errors} exits ${x.exits.join('')}`)
  }
  return out
}

async function water(detailDir) {
  const reports = await readReports(join(detailDir, 'runs'))
  if (!reports.control || !reports['no-veil']) throw Error('detail runs for control and no-veil required')
  const out = { generated: new Date().toISOString(), detail: detailDir, poses: {} }
  for (const key of Object.keys(reports.control.poses)) {
    const load = async run => {
      const h = reports[run]?.poses[key]?.reference
      return h ? { hash: h.slice(0, 12), image: await decodePng(await readFile(join(detailDir, 'runs', run, 'frames', imageName(key, h)))), draws: reports[run].frames.find(f => `${f.renderer} ${f.pose}` === key)?.draws } : null
    }
    const c = await load('control'), w = await load('no-veil')
    if (!c || !w) continue
    out.poses[key] = { control: { reference: c.hash, draws: c.draws }, withoutVeil: { reference: w.hash, draws: w.draws } }
    for (const n of Object.keys(reports)) {
      if (n === 'control' || n === 'no-veil') continue
      const v = await load(n)
      if (v) out.poses[key][n] = { reference: v.hash, draws: v.draws, ...waterEffect(c.image, v.image, w.image) }
    }
  }
  await writeFile(join(detailDir, 'water.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.poses)) for (const [n, x] of Object.entries(rows)) if (x.waterPixels !== undefined)
    console.log(`${key.padEnd(20)} ${n.padEnd(12)} draws ${x.draws} changed ${x.changed} (water ${x.changedOnWater}, off ${x.changedOffWater}) of ${x.waterPixels} water px; gone ${x.waterGone}; veil ${(x.veilContribution * 100).toFixed(1)}% max ${x.maxByChannel}${x.noOp ? ' NO-OP' : ''}`)
  return out
}

// ------------------------------------------------------------- CLI

async function main() {
  const [mode = 'summary', ...names] = process.argv.slice(2)
  const dir = resolve(process.env.VEIL_DIR || 'qa-output/QA_15')
  const detailDir = resolve(process.env.VEIL_DETAIL || 'qa-output/QA_15/detail')
  await mkdir(dir, { recursive: true })
  for (const n of names) if (!VARIANTS[n]) throw Error('Unknown variant ' + n)
  if (mode === 'build') {
    const r = await buildAll(names.length ? names : Object.keys(VARIANTS), dir)
    await writeFile(join(dir, 'builds.json'), JSON.stringify(r, null, 2) + '\n')
    for (const b of Object.values(r.builds)) console.log(b.name.padEnd(12), b.entry, b.transformedSha256.slice(0, 12), b.differsFromControl?.join(' ') ?? (r.controlMatchesDist.equal ? 'control = dist/' : ''))
  } else if (mode === 'campaign') {
    process.exitCode = await campaign(names.length ? names : ARMS, dir)
  } else if (mode === 'detail') {
    await mkdir(detailDir, { recursive: true })
    process.exitCode = await detail(names.length ? names : Object.keys(VARIANTS), detailDir)
  } else if (mode === 'summary') {
    await summary(dir, detailDir)
  } else if (mode === 'water') {
    await water(detailDir)
  } else throw Error('Unknown mode ' + mode)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
