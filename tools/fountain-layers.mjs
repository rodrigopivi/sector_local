// Water layer isolation (QA_14). Diagnostic builds only: production source,
// configuration and the normal dist are never written.
//
//   node tools/fountain-layers.mjs build [variant ...]   diagnostic builds in LAYERS_DIR/builds
//   node tools/fountain-layers.mjs run [variant ...]     build, then replay each with tools/fountain-drift.mjs
//   node tools/fountain-layers.mjs summary               compare saved reports, no browser
//   node tools/fountain-layers.mjs attribute             which layers cover the changed pixels (QA_14 frames)
//
// LAYERS_TAG=b1 names a batch (runs/b1__<variant>); batches of a variant are
// pooled so variants can be interleaved in time.
//
// Each variant applies literal substitutions to src/fountainSpray.ts inside a
// Vite transform. Every substitution must match exactly once, the transform
// must see the module exactly once, and the control (no substitution) must
// build byte-identical to `npm run build` output in dist/. Replays reuse
// tools/fountain-drift.mjs unchanged, with FOUNTAIN_* settings passed through.
// Defaults for run: rainy Catedral, WebGL 2, LAYERS_LAUNCHES=6, LAYERS_REPEATS=16.
// run exits 1 if any replay found variation or errors (strict, as QA_13).
import { build } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { decodePng } from './capture.mjs'

export const MODULE = 'src/fountainSpray.ts'
// Pinned production lines (54866ec): veil 1, ripples 1, mist 2; rain drops 4.
export const VARIANTS = {
  control: [],
  ripple3: [['ripples.renderOrder=1', 'ripples.renderOrder=3']],
  'no-veil': [['root.add(mist,ripples,veil)', 'root.add(mist,ripples)']],
  'no-mist': [['root.add(mist,ripples,veil)', 'root.add(ripples,veil)']],
  'no-ripples': [['root.add(mist,ripples,veil)', 'root.add(mist,veil)']],
}

const sha = data => createHash('sha256').update(data).digest('hex')

export function occurrences(text, needle) {
  let n = 0
  for (let i = text.indexOf(needle); i >= 0; i = text.indexOf(needle, i + needle.length)) n++
  return n
}

// Apply literal substitutions; each must occur exactly once in the original.
export function substitute(source, subs) {
  let out = source
  const applied = []
  for (const [from, to] of subs) {
    const n = occurrences(out, from)
    if (n !== 1) throw Error(`Expected exactly one "${from}" in ${MODULE}, found ${n}`)
    out = out.replace(from, () => to)
    applied.push({ from, to })
  }
  return { code: out, applied, sourceSha256: sha(source), resultSha256: sha(out) }
}

function layerPlugin(subs, record) {
  return {
    name: 'qa14-fountain-layers',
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

export function sameFiles(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  const differ = [...keys].filter(k => a[k] !== b[k]).sort()
  return { equal: differ.length === 0, differ }
}

export async function buildVariant(name, dir) {
  const subs = VARIANTS[name]
  if (!subs) throw Error('Unknown variant ' + name)
  const outDir = resolve(dir, 'builds', name)
  const record = []
  await build({ root: process.cwd(), logLevel: 'error', plugins: [layerPlugin(subs, record)], build: { outDir, emptyOutDir: true } })
  if (record.length !== 1) throw Error(`${name}: transform saw ${MODULE} ${record.length} times`)
  const files = await fileHashes(outDir)
  const source = await readFile(MODULE, 'utf8')
  const r = record[0]
  if (r.sourceSha256 !== sha(source)) throw Error(`${name}: transformed module differs from ${MODULE} on disk`)
  if (!subs.length && r.resultSha256 !== r.sourceSha256) throw Error('control changed the module')
  return { name, dist: outDir, substitutions: r.applied, moduleSha256: r.sourceSha256, transformedSha256: r.resultSha256, files }
}

export async function buildAll(names, dir) {
  const builds = {}
  for (const n of names) builds[n] = await buildVariant(n, dir)
  // The unchanged control must equal the normal production build.
  let control = null
  if (builds.control) {
    if (!existsSync('dist/index.html')) throw Error('Run npm run build first: the control is checked against dist/')
    control = sameFiles(builds.control.files, await fileHashes('dist'))
    if (!control.equal) throw Error('control build differs from dist/: ' + control.differ.join(', '))
  }
  // Each diagnostic build must differ from the control in its JS only.
  for (const [n, b] of Object.entries(builds)) {
    if (n === 'control' || !builds.control) continue
    const d = sameFiles(builds.control.files, b.files).differ
    b.differsFromControl = d
    if (!d.length || d.some(f => !/\.js$/.test(f) && f !== 'index.html')) throw Error(`${n}: unexpected difference from control: ${d.join(', ') || 'none'}`)
  }
  return { builds, controlMatchesDist: control }
}

// ------------------------------------------------------------- analysis

// Run directories are named [<batch>__]<variant>. Frames of all batches of a
// variant are pooled; a launch is identified by batch and launch number.
export function variantOf(dir) { return dir.split('__').pop() }

export function pool(reports) {
  const out = {}
  for (const [dir, r] of Object.entries(reports)) {
    const v = out[variantOf(dir)] ??= { frames: [], errors: [], exits: [], batches: [], builds: new Set() }
    const batch = dir.includes('__') ? dir.split('__')[0] : ''
    v.batches.push(dir)
    v.exits.push(r.ok ? 0 : 1)
    v.errors.push(...(r.errors || []))
    v.builds.add(Object.entries(r.build?.files || {}).filter(([f]) => /^index-/.test(f)).map(([f]) => f).join())
    for (const f of r.frames) v.frames.push({ ...f, unit: (batch ? batch + '/' : '') + 'L' + f.launch })
  }
  for (const v of Object.values(out)) v.builds = [...v.builds]
  return out
}

// Reference for a renderer and pose: the hash seen on most launches.
export function reference(frames) {
  const units = new Map()
  for (const f of frames) { if (!units.has(f.hash)) units.set(f.hash, new Set()); units.get(f.hash).add(f.unit) }
  return [...units.entries()].sort((a, b) => b[1].size - a[1].size || frames.findIndex(f => f.hash === a[0]) - frames.findIndex(f => f.hash === b[0]))[0]?.[0]
}

// Captures that differ from the variant's own reference, in capture order.
export function events(frames) {
  const ref = reference(frames)
  const byUnit = new Map()
  for (const f of frames) { if (!byUnit.has(f.unit)) byUnit.set(f.unit, []); byUnit.get(f.unit).push(f) }
  const out = []
  for (const [unit, list] of byUnit) {
    list.sort((a, b) => a.rep - b.rep)
    list.forEach((f, i) => {
      if (f.hash === ref) return
      out.push({ unit, rep: f.rep, hash: f.hash.slice(0, 12), first: i === 0, last: i === list.length - 1,
        returned: list.slice(i + 1).some(g => g.hash === ref), id: f.id })
    })
  }
  return { reference: ref, events: out }
}

export function launchCounts(frames) {
  const ref = reference(frames)
  const units = [...new Set(frames.map(f => f.unit))]
  return units.map(u => ({ unit: u, captures: frames.filter(f => f.unit === u).length, events: frames.filter(f => f.unit === u && f.hash !== ref).length }))
}

// Two-sided Fisher exact test for [[a, b], [c, d]].
export function fisher(a, b, c, d) {
  const lf = n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s }
  const r1 = a + b, r2 = c + d, c1 = a + c, n = r1 + r2
  const p = x => Math.exp(lf(r1) + lf(r2) + lf(c1) + lf(n - c1) - lf(n) - lf(x) - lf(r1 - x) - lf(c1 - x) - lf(r2 - c1 + x))
  const observed = p(a)
  let total = 0
  for (let x = Math.max(0, c1 - r2); x <= Math.min(r1, c1); x++) { const q = p(x); if (q <= observed * (1 + 1e-9)) total += q }
  return Math.min(1, total)
}

export function compare(pooled, key, base = 'control') {
  const rows = {}
  for (const [name, v] of Object.entries(pooled)) {
    const frames = v.frames.filter(f => `${f.renderer} ${f.pose}` === key)
    if (!frames.length) continue
    const per = launchCounts(frames)
    const { reference: ref, events: ev } = events(frames)
    rows[name] = {
      captures: frames.length, events: ev.length, launches: per.length,
      launchesWithEvents: per.filter(l => l.events).length, perLaunch: per.map(l => l.events),
      firstCapture: ev.filter(e => e.first).length, notReturned: ev.filter(e => !e.returned).length,
      alternatives: [...new Set(ev.map(e => e.hash))], reference: ref.slice(0, 12),
      errors: v.errors.length, exits: v.exits, builds: v.builds, batches: v.batches,
      firstEvent: ev[0] ?? null, lastEvent: ev.at(-1) ?? null,
    }
  }
  const b = rows[base]
  if (b) for (const [name, x] of Object.entries(rows)) {
    if (name === base) continue
    x.vsControl = {
      captures: fisher(x.events, x.captures - x.events, b.events, b.captures - b.events),
      launches: fisher(x.launchesWithEvents, x.launches - x.launchesWithEvents, b.launchesWithEvents, b.launches - b.launchesWithEvents),
    }
  }
  return rows
}

// ------------------------------------------------------------- attribution

const rgb = (im, p) => [0, 1, 2].map(c => im.data[p * im.channels + c])

// Per-pixel RGB deltas from reference to alternative, keyed by pixel index.
export function deltas(ref, alt) {
  if (ref.width !== alt.width || ref.height !== alt.height) throw Error('size mismatch')
  const m = new Map()
  for (let p = 0; p < ref.width * ref.height; p++) {
    const a = rgb(ref, p), b = rgb(alt, p)
    if (a.some((v, i) => v !== b[i])) m.set(p, b.map((v, i) => v - a[i]).join())
  }
  return m
}

// Do two reference/alternative pairs change the same pixels by the same amounts?
export function samePattern([r1, a1], [r2, a2]) {
  const d1 = deltas(r1, a1), d2 = deltas(r2, a2)
  let positions = 0, values = 0
  for (const [p, v] of d1) if (d2.has(p)) { positions++; if (d2.get(p) === v) values++ }
  return { changedA: d1.size, changedB: d2.size, samePositions: positions, sameDeltas: values, referencesDifferAt: deltas(r1, r2).size }
}

// For the pixels an alternative changes, how many change when a layer is
// absent (the layer's reference differs from the control reference there)?
export function coverage(ref, alt, without) {
  const changed = [...deltas(ref, alt).keys()]
  let covered = 0, maxShift = 0
  for (const p of changed) {
    const a = rgb(ref, p), b = rgb(without, p)
    const d = Math.max(...a.map((v, i) => Math.abs(v - b[i])))
    if (d) covered++
    maxShift = Math.max(maxShift, d)
  }
  return { changed: changed.length, covered, maxShift, framePixelsAffected: deltas(ref, without).size }
}

export const FRAMES = {
  control: ['control-WebGL2-wet-Catedral-reference-5de4b52ed024.png', 'control-WebGL2-wet-Catedral-alternative-32b5ed3886a5.png'],
  'no-ripples': ['no-ripples-WebGL2-wet-Catedral-reference-ea82f14cb607.png', 'no-ripples-WebGL2-wet-Catedral-alternative-2154bb45e602.png'],
  'no-mist': ['no-mist-WebGL2-wet-Catedral-reference-5882d6b0b170.png', 'no-mist-WebGL2-wet-Catedral-alternative-e76598bbe11b.png'],
  'no-veil': ['no-veil-WebGL2-wet-Catedral-reference-1850c882ac87.png'],
}

export async function attribute(root = 'tasks/evidence/QA_14/frames') {
  const load = async f => decodePng(await readFile(join(root, f)))
  const [ref, alt] = await Promise.all(FRAMES.control.map(load))
  const out = { coverage: {}, patterns: {} }
  for (const layer of ['no-veil', 'no-mist', 'no-ripples']) out.coverage[layer] = coverage(ref, alt, await load(FRAMES[layer][0]))
  for (const layer of ['no-mist', 'no-ripples']) out.patterns[layer] = samePattern([ref, alt], await Promise.all(FRAMES[layer].map(load)))
  return out
}

// ------------------------------------------------------------- CLI

async function run(names, dir) {
  const { replay } = await import('./fountain-drift.mjs')
  const built = await buildAll(names, dir)
  await writeFile(join(dir, 'builds.json'), JSON.stringify(built, null, 2) + '\n')
  let ok = true
  for (const n of names) {
    const env = {
      FOUNTAIN_POSES: 'wet-Catedral', FOUNTAIN_RENDERERS: 'WebGL 2', ...process.env,
      FOUNTAIN_LAUNCHES: process.env.LAYERS_LAUNCHES || '6', FOUNTAIN_REPEATS: process.env.LAYERS_REPEATS || '16',
      FOUNTAIN_DIST: built.builds[n].dist, FOUNTAIN_DIR: join(dir, 'runs', (process.env.LAYERS_TAG ? process.env.LAYERS_TAG + '__' : '') + n),
    }
    console.log(`== ${n}: ${built.builds[n].substitutions.map(s => s.from + ' → ' + s.to).join('; ') || 'unchanged'}`)
    const r = await replay(env)
    ok &&= r.ok
  }
  return ok
}

async function summary(dir) {
  const root = join(dir, 'runs')
  const reports = {}
  for (const d of (await readdir(root, { withFileTypes: true })).filter(d => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const f = join(root, d.name, 'report.json')
    if (existsSync(f)) reports[d.name] = JSON.parse(await readFile(f, 'utf8'))
  }
  const pooled = pool(reports)
  const keys = [...new Set(Object.values(pooled).flatMap(v => v.frames.map(f => `${f.renderer} ${f.pose}`)))]
  const out = { generated: new Date().toISOString(), runs: Object.keys(reports), comparisons: {}, events: {} }
  for (const key of keys) {
    out.comparisons[key] = compare(pooled, key)
    out.events[key] = Object.fromEntries(Object.entries(pooled).map(([n, v]) => [n, events(v.frames.filter(f => `${f.renderer} ${f.pose}` === key)).events]).filter(([, e]) => e.length))
  }
  await writeFile(join(dir, 'summary.json'), JSON.stringify(out, null, 2) + '\n')
  for (const [key, rows] of Object.entries(out.comparisons)) for (const [n, x] of Object.entries(rows)) {
    console.log(`${key.padEnd(20)} ${n.padEnd(11)} ${x.events}/${x.captures} launches ${x.launchesWithEvents}/${x.launches} [${x.perLaunch.join(' ')}] alt ${x.alternatives.join(',') || '-'}${x.vsControl ? ` p(captures) ${x.vsControl.captures.toFixed(3)} p(launches) ${x.vsControl.launches.toFixed(3)}` : ''} errors ${x.errors}`)
  }
  return out
}

async function main() {
  const [mode = 'run', ...names] = process.argv.slice(2)
  const dir = resolve(process.env.LAYERS_DIR || 'qa-output/QA_14')
  await mkdir(dir, { recursive: true })
  const list = names.length ? names : Object.keys(VARIANTS)
  if (mode !== 'attribute' && mode !== 'summary') for (const n of list) if (!VARIANTS[n]) throw Error('Unknown variant ' + n)
  if (mode === 'build') {
    const r = await buildAll(list, dir)
    await writeFile(join(dir, 'builds.json'), JSON.stringify(r, null, 2) + '\n')
    for (const b of Object.values(r.builds)) console.log(b.name.padEnd(11), b.transformedSha256.slice(0, 12), b.differsFromControl?.join(' ') ?? (r.controlMatchesDist?.equal ? 'control = dist/' : ''))
  } else if (mode === 'run') {
    process.exitCode = (await run(list, dir)) ? 0 : 1
  } else if (mode === 'summary') {
    await summary(dir)
  } else if (mode === 'attribute') {
    const r = await attribute()
    await writeFile(join(dir, 'attribution.json'), JSON.stringify(r, null, 2) + '\n')
    console.log(JSON.stringify(r, null, 1))
  } else throw Error('Unknown mode ' + mode)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
