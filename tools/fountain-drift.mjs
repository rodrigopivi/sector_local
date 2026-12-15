// Rainy fountain drift diagnostic (QA_13).
//
//   npm run build
//   node tools/fountain-drift.mjs              replay (see FOUNTAIN_* below)
//   node tools/fountain-drift.mjs archive      re-read archived QA_12 / ENV_21 reports
//
// Replay: fresh Chrome launches serve FOUNTAIN_DIST with vite preview. Each
// launch opens one fresh page per renderer, freezes scene time, Date,
// performance.now and Math.random, and captures every pose FOUNTAIN_REPEATS
// times in place. Comparisons are exact (SHA-256 of decoded RGBA). The page
// also records canvas.dataset.paving with the paint count at which it
// changed, and the GPU submissions or draw calls between captures. Every
// distinct frame is saved once; for every in-page change the first divergent
// frame and its neighbours are saved too. Exit 1 on any variation, unstable
// page or page error. Output: FOUNTAIN_DIR/report.json and PNGs.
//
// Settings (one factor at a time against the default):
//   FOUNTAIN_LAUNCHES=6  FOUNTAIN_REPEATS=8  FOUNTAIN_RENDERERS='WebGL 2,WebGPU'
//   FOUNTAIN_POSES=wet-Pileta,dry-Pileta,wet-Catedral   FOUNTAIN_ORDER=forward|reverse
//   FOUNTAIN_CLOCK=all|raf   all also freezes performance.now and Date (QA_12 default),
//                            raf freezes only animation time (FX_05 timing)
//   FOUNTAIN_SEED=419|none   FOUNTAIN_DPR=1   FOUNTAIN_LIGHT=Noche
//   FOUNTAIN_PAVING=any|high|low   any: capture whatever paving is current (QA_12),
//                            high: wait for dataset.paving=high before the first pose,
//                            low: load with ?quality=low (no streamed paving)
//   FOUNTAIN_SIM=1000        scene time in ms; changes the water animation phase
//   FOUNTAIN_PAINTS=2        paints after each sample render before a capture
//   FOUNTAIN_SETTLE=4        paints after selecting a view
//   FOUNTAIN_RESHOOT=0|1     1: take a second screenshot of each presented frame
//                            without rendering again (presentation vs render)
//   FOUNTAIN_DIST=dist  FOUNTAIN_DIR=qa-output/QA_13/replay
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { decodePng } from './capture.mjs'
import { diffImages, pixelHash, sha256 } from './webgl-drift.mjs'

export const POSES = {
  'wet-Pileta': { view: 'Pileta', rain: true },
  'dry-Pileta': { view: 'Pileta', rain: false },
  'wet-Catedral': { view: 'Catedral', rain: true },
}

export function settings(env = process.env) {
  const list = (v, d) => (v || d).split(',').map(s => s.trim()).filter(Boolean)
  const int = (name, d, min) => {
    const raw = env[name] ?? String(d), n = Number(raw)
    if (!Number.isInteger(n) || n < min) throw Error(`${name} must be an integer >= ${min}`)
    return n
  }
  const pick = (name, d, allowed) => {
    const v = env[name] || d
    if (!allowed.includes(v)) throw Error(`${name} must be one of ${allowed.join(', ')}`)
    return v
  }
  const s = {
    launches: int('FOUNTAIN_LAUNCHES', 6, 1),
    repeats: int('FOUNTAIN_REPEATS', 8, 2),
    renderers: list(env.FOUNTAIN_RENDERERS, 'WebGL 2,WebGPU'),
    poses: list(env.FOUNTAIN_POSES, Object.keys(POSES).join(',')),
    order: pick('FOUNTAIN_ORDER', 'forward', ['forward', 'reverse']),
    clock: pick('FOUNTAIN_CLOCK', 'all', ['all', 'raf']),
    seed: env.FOUNTAIN_SEED === 'none' ? null : int('FOUNTAIN_SEED', 419, 0),
    dpr: Number(env.FOUNTAIN_DPR || 1),
    light: env.FOUNTAIN_LIGHT || 'Noche',
    paving: pick('FOUNTAIN_PAVING', 'any', ['any', 'high', 'low']),
    sim: int('FOUNTAIN_SIM', 1000, 0),
    paints: int('FOUNTAIN_PAINTS', 2, 0),
    settle: int('FOUNTAIN_SETTLE', 4, 0),
    reshoot: int('FOUNTAIN_RESHOOT', 0, 0) > 0,
    dist: env.FOUNTAIN_DIST || 'dist',
    out: env.FOUNTAIN_DIR || 'qa-output/QA_13/replay',
  }
  for (const r of s.renderers) if (!['WebGL 2', 'WebGPU'].includes(r)) throw Error('Unknown renderer ' + r)
  for (const p of s.poses) if (!POSES[p]) throw Error('Unknown pose ' + p)
  if (!(s.dpr > 0)) throw Error('FOUNTAIN_DPR must be positive')
  if (s.light === 'Amanecer' && s.poses.some(p => POSES[p].rain)) throw Error('Amanecer stays dry')
  return s
}

// ------------------------------------------------------------- analysis

// Split one page's ordered captures of one pose into runs of equal hashes.
// A transient is a run that differs from both neighbours' hash and is
// followed by a return to an earlier hash; a change is any hash boundary.
export function sequence(hashes) {
  const runs = []
  hashes.forEach((h, i) => {
    if (runs.length && runs.at(-1).hash === h) runs.at(-1).count++
    else runs.push({ hash: h, start: i, count: 1 })
  })
  const changes = runs.slice(1).map(r => r.start)
  const transients = runs.filter((r, i) => i > 0 && i < runs.length - 1 && runs[i - 1].hash === runs[i + 1].hash)
    .map(r => ({ start: r.start, count: r.count, hash: r.hash }))
  const first = hashes[0], last = hashes.at(-1)
  return {
    captures: hashes.length, distinct: new Set(hashes).size, runs: runs.length, changes,
    firstDivergent: changes[0] ?? null, transients, settledOnFirst: first === last,
    // Captures around the first change: previous, divergent, next.
    window: changes.length ? [changes[0] - 1, changes[0], changes[0] + 1].filter(i => i >= 0 && i < hashes.length) : [],
  }
}

// Group frames by renderer and pose. The reference is the hash seen on most
// pages (ties: first seen). Every other hash is a variant with its pages.
export function summarize(frames) {
  const out = {}
  const groups = new Map()
  for (const f of frames) {
    const k = f.renderer + ' ' + f.pose
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(f)
  }
  for (const [k, list] of groups) {
    const pages = new Map()
    for (const f of list) {
      const p = `L${f.launch}`
      if (!pages.has(p)) pages.set(p, [])
      pages.get(p).push(f)
    }
    const pageCount = new Map()
    for (const fs of pages.values()) for (const h of new Set(fs.map(f => f.hash))) pageCount.set(h, (pageCount.get(h) || 0) + 1)
    const reference = [...pageCount.entries()].sort((a, b) => b[1] - a[1])[0][0]
    const perPage = Object.fromEntries([...pages].map(([p, fs]) => [p, sequence(fs.sort((a, b) => a.rep - b.rep).map(f => f.hash))]))
    out[k] = {
      pages: pages.size, captures: list.length, distinct: pageCount.size, reference,
      stablePages: Object.values(perPage).filter(s => s.distinct === 1).length,
      pagesOnReference: [...pages.values()].filter(fs => fs.every(f => f.hash === reference)).length,
      transientCaptures: Object.values(perPage).reduce((n, s) => n + s.transients.reduce((m, t) => m + t.count, 0), 0),
      variants: [...pageCount.entries()].map(([hash, pagesWith]) => ({ hash, pages: pagesWith, captures: list.filter(f => f.hash === hash).length })),
      perPage,
    }
  }
  return out
}

// Read archived drift reports (tools/webgl-drift.mjs schema) without
// recomputing anything: list every in-page change and whole-page variant.
export function scanReport(report, name) {
  const pages = new Map()
  for (const f of report.frames || []) {
    const k = `${f.renderer}|${f.pose}|L${f.launch}P${f.page}`
    if (!pages.has(k)) pages.set(k, [])
    pages.get(k).push(f)
  }
  // Reference: the hash with the most captures for that renderer and pose.
  const counts = new Map()
  for (const f of report.frames || []) {
    const k = `${f.renderer} ${f.pose}`
    if (!counts.has(k)) counts.set(k, new Map())
    counts.get(k).set(f.hash, (counts.get(k).get(f.hash) || 0) + 1)
  }
  const reference = k => [...(counts.get(k) || new Map()).entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  const poses = {}
  for (const [k, fs] of pages) {
    const [renderer, pose] = k.split('|')
    const ref = reference(`${renderer} ${pose}`)
    const e = poses[`${renderer} ${pose}`] ??= { reference: ref?.slice(0, 12), pages: 0, captures: 0, unstablePages: [], offReferencePages: [] }
    fs.sort((a, b) => a.rep - b.rep)
    const seq = sequence(fs.map(f => f.hash))
    e.pages++
    e.captures += fs.length
    if (seq.distinct > 1) e.unstablePages.push({ page: k.split('|')[2], hashes: fs.map(f => f.hash.slice(0, 12)), firstDivergent: seq.firstDivergent, transients: seq.transients.map(t => ({ ...t, hash: t.hash.slice(0, 12) })) })
    else if (ref && fs[0].hash !== ref) e.offReferencePages.push({ page: k.split('|')[2], hash: fs[0].hash.slice(0, 12) })
  }
  // Recorded pixel reports for variants (comparisons against the reference).
  const diffs = {}
  for (const [k, v] of Object.entries(report.poses || {})) {
    for (const variant of (v.variants || []).slice(1)) {
      (diffs[k] ??= []).push({ hash: variant.hash.slice(0, 12), count: variant.count, frames: variant.frames, pixels: variant.diff?.pixels, max: variant.diff?.max, maxByChannel: variant.diff?.maxByChannel, box: variant.diff?.box })
    }
  }
  return { name, commit: report.commit, build: report.build?.files && Object.keys(report.build.files).filter(f => f.endsWith('.js')).sort(), settings: report.settings && { clock: report.settings.clock, launches: report.settings.launches, repeats: report.settings.repeats, seed: report.settings.seed }, poses, diffs }
}

export const ARCHIVE = [
  'tasks/evidence/QA_12/runs', 'tasks/evidence/QA_12/integration', 'tasks/evidence/ENV_21/drift',
]
// Archived PNGs whose decoded pixel hash must equal a recorded frame hash.
export const ARCHIVED_IMAGES = [
  { file: 'tasks/evidence/QA_12/integration/wet-Pileta-ea0c6f3210ed.png', report: 'tasks/evidence/QA_12/integration/report.json' },
  { file: 'tasks/evidence/QA_12/integration/wet-Pileta-67556ebc4b0a.png', report: 'tasks/evidence/QA_12/integration/report.json' },
]

export async function archive(root = '.') {
  const reports = []
  for (const dir of ARCHIVE) {
    for (const f of (await readdir(join(root, dir))).filter(f => f.endsWith('.json')).sort()) {
      const json = JSON.parse(await readFile(join(root, dir, f), 'utf8'))
      if (!json.frames) continue
      reports.push(scanReport(json, `${dir}/${f}`))
    }
  }
  const images = []
  for (const img of ARCHIVED_IMAGES) {
    const bytes = await readFile(join(root, img.file))
    const hash = pixelHash(decodePng(bytes))
    const report = JSON.parse(await readFile(join(root, img.report), 'utf8'))
    const frames = report.frames.filter(f => f.hash === hash).map(f => f.id)
    images.push({ file: img.file, bytes: sha256(bytes), pixels: hash, recordedFrames: frames, matches: frames.length > 0 })
  }
  const pair = images.length === 2 ? diffImages(decodePng(await readFile(join(root, images[0].file))), decodePng(await readFile(join(root, images[1].file)))) : null
  // Every in-page change in the archive, by renderer and pose.
  const changes = []
  for (const r of reports) for (const [k, e] of Object.entries(r.poses)) for (const p of e.unstablePages) changes.push({ report: r.name, pose: k, ...p })
  const totals = {}
  for (const r of reports) for (const [k, e] of Object.entries(r.poses)) {
    const t = totals[k] ??= { reports: 0, pages: 0, captures: 0, unstablePages: 0, offReferencePages: 0 }
    t.reports++; t.pages += e.pages; t.captures += e.captures; t.unstablePages += e.unstablePages.length; t.offReferencePages += e.offReferencePages.length
  }
  return { reports, images, imagePair: pair && { pixels: pair.pixels, channels: pair.channels, max: pair.max, maxByChannel: pair.maxByChannel, box: pair.box }, changes, totals, ok: images.every(i => i.matches) }
}

// ------------------------------------------------------------- browser

function freeze({ webgl, seed, clock, sim }) {
  if (webgl) Object.defineProperty(navigator, 'gpu', { value: undefined })
  if (seed !== null) {
    let s = seed
    Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  }
  const raf = requestAnimationFrame.bind(window)
  window.sim = sim
  window.__paints = 0
  window.paint = () => new Promise(resolve => raf(() => { window.__paints++; resolve() }))
  window.requestAnimationFrame = fn => raf(() => fn(window.sim))
  if (clock === 'all') performance.now = () => window.sim
  // GPU work counters: queue submissions (WebGPU) and draw calls (WebGL 2).
  const gpu = window.__gpu = { submits: 0, draws: 0 }
  if (globalThis.GPUQueue) {
    const submit = GPUQueue.prototype.submit
    GPUQueue.prototype.submit = function (...a) { gpu.submits++; return submit.apply(this, a) }
  }
  for (const key of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const fn = WebGL2RenderingContext.prototype[key]
    if (fn) WebGL2RenderingContext.prototype[key] = function (...a) { gpu.draws++; return fn.apply(this, a) }
  }
  // Paving readiness timeline: value, paint count and GPU counters at each change.
  window.__paving = []
  const watch = () => {
    const c = document.querySelector('canvas[data-paving]')
    if (!c) return false
    const log = () => window.__paving.push({ value: c.dataset.paving, paints: window.__paints, submits: gpu.submits, draws: gpu.draws })
    log()
    new MutationObserver(log).observe(c, { attributes: true, attributeFilter: ['data-paving'] })
    return true
  }
  new MutationObserver((_, o) => { if (watch()) o.disconnect() }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-paving'] })
}

const state = tab => tab.evaluate(() => ({ paving: document.querySelector('canvas')?.dataset.paving ?? null, paints: window.__paints, ...window.__gpu }))

async function capturePage(browser, url, s, launch, renderer, t0) {
  const webgl = renderer === 'WebGL 2'
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: s.dpr, reducedMotion: 'reduce', timezoneId: 'America/Lima' })
  const tab = await context.newPage()
  const errors = []
  tab.on('pageerror', e => errors.push(e.message))
  tab.on('console', m => { if (m.type() === 'error' || /Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer|GL_INVALID|CONTEXT_LOST/i.test(m.text())) errors.push(m.text()) })
  tab.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  const requests = []
  tab.on('requestfinished', r => { if (/\.ktx2|rain-|textureLoader|basis/.test(r.url())) requests.push({ url: new URL(r.url()).pathname.split('/').pop(), ms: Date.now() - t0 }) })
  if (s.clock === 'all') await tab.clock.setFixedTime(new Date('2026-06-21T12:00:00Z'))
  await tab.addInitScript(freeze, { webgl, seed: s.seed, clock: s.clock, sim: s.sim })
  const frames = [], marks = []
  const mark = async label => marks.push({ label, ms: Date.now() - t0, ...(await state(tab)) })
  try {
    await tab.goto(url + '?rainAudit' + (s.paving === 'low' ? '&quality=low' : ''))
    await tab.waitForSelector('canvas[data-backend]', { timeout: 120000 })
    const backend = await tab.locator('canvas').getAttribute('data-backend')
    if (backend !== renderer) errors.push(`backend ${backend}`)
    await mark('ready')
    const identity = await tab.evaluate(async () => {
      const c = document.createElement('canvas').getContext('webgl2')
      const d = c?.getExtension('WEBGL_debug_renderer_info')
      const a = await navigator.gpu?.requestAdapter()
      return { gl: d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : null, adapter: a ? a.info.vendor + ' / ' + a.info.architecture : null }
    })
    await tab.locator('.lighting button').filter({ hasText: s.light }).evaluate(b => b.click())
    await tab.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
    if (s.paving === 'high') {
      await tab.waitForFunction(() => ['high', 'fallback'].includes(document.querySelector('canvas').dataset.paving), null, { timeout: 120000 })
      await mark('paving-wait')
    }
    const settle = n => tab.evaluate(async n => { for (let i = 0; i < n; i++) await window.paint() }, n)
    const present = () => tab.evaluate(async n => {
      await window.paint()
      document.querySelector('canvas').dispatchEvent(new Event('sample'))
      for (let i = 0; i < n; i++) await window.paint()
    }, s.paints)
    let raining = false
    const sequenceOrder = s.order === 'reverse' ? [...s.poses].reverse() : s.poses
    for (const name of sequenceOrder) {
      const pose = POSES[name]
      if (pose.rain !== raining) {
        await tab.locator('.weather').evaluate(b => b.click())
        await tab.waitForFunction(on => document.querySelector('.weather').getAttribute('aria-pressed') === String(on), pose.rain, { timeout: 30000 })
        raining = pose.rain
      }
      await tab.selectOption('select', { label: pose.view }, { force: true })
      await settle(s.settle)
      let before = await state(tab)
      for (let rep = 1; rep <= s.repeats; rep++) {
        await present()
        const png = await tab.screenshot()
        const image = decodePng(png)
        let reshoot = null
        if (s.reshoot) {
          const again = pixelHash(decodePng(await tab.screenshot()))
          reshoot = { hash: again, equal: again === pixelHash(image) }
        }
        const after = await state(tab)
        frames.push({ reshoot,
          id: `L${launch}-${renderer.replace(' ', '')}-${name}-r${rep}`, launch, renderer, pose: name, rep,
          hash: pixelHash(image), png: sha256(png), paving: after.paving, ms: Date.now() - t0,
          paints: after.paints, submits: after.submits - before.submits, draws: after.draws - before.draws,
          image, bytes: png,
        })
        before = after
      }
    }
    await mark('done')
    const paving = await tab.evaluate(() => window.__paving)
    return { frames, page: { launch, renderer, backend, ...identity, paving, marks, requests, errors: [...errors] }, errors }
  } finally { await context.close() }
}

function gitHead() { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() } catch { return null } }

async function buildFiles(root) {
  const files = (await readdir(join(root, 'assets'))).filter(f => f.endsWith('.js')).sort()
  const hashes = {}
  for (const f of files) hashes[f] = sha256(await readFile(join(root, 'assets', f)))
  hashes['index.html'] = sha256(await readFile(join(root, 'index.html')))
  return hashes
}

export async function replay(env = process.env) {
  const s = settings(env)
  const out = resolve(s.out)
  if (!existsSync(join(s.dist, 'index.html'))) throw Error(`No build in ${s.dist}; run npm run build`)
  await mkdir(out, { recursive: true })
  const server = await preview({ root: process.cwd(), logLevel: 'error', build: { outDir: s.dist }, preview: { host: '127.0.0.1', port: 0 } })
  const url = `http://127.0.0.1:${server.httpServer.address().port}/`
  const frames = [], pages = [], errors = []
  let chrome = null
  try {
    for (let launch = 1; launch <= s.launches; launch++) {
      for (const renderer of s.renderers) {
        // One fresh browser per page so no GPU or cache state is shared.
        const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
        chrome = browser.version()
        try {
          const t0 = Date.now()
          const r = await capturePage(browser, url, s, launch, renderer, t0)
          frames.push(...r.frames)
          pages.push(r.page)
          errors.push(...r.errors.map(e => `L${launch} ${renderer}: ${e}`))
          const high = r.page.paving.find(p => p.value === 'high')
          console.log(`launch ${launch} ${renderer.padEnd(7)} ${r.frames.length} frames, ${r.errors.length} errors, paving ${r.page.paving.map(p => p.value + '@' + p.paints).join(' → ')}${high ? '' : ' (never high)'}`)
        } finally { await browser.close() }
      }
    }
  } finally { await server.close() }

  const poses = summarize(frames)
  // Exact pixel reports against the reference of each renderer and pose.
  const byHash = new Map(frames.map(f => [f.hash, f]))
  await mkdir(join(out, 'frames'), { recursive: true })
  const saved = new Set()
  const save = async (f, tag) => {
    const name = `${f.renderer.replace(' ', '')}-${f.pose}-${f.hash.slice(0, 12)}.png`
    if (!saved.has(name)) { saved.add(name); await writeFile(join(out, 'frames', name), f.bytes) }
    return name
  }
  for (const [k, p] of Object.entries(poses)) {
    const ref = byHash.get(p.reference)
    p.referenceImage = await save(ref)
    for (const v of p.variants) {
      const f = byHash.get(v.hash)
      v.image = await save(f)
      if (v.hash !== p.reference) {
        const d = diffImages(ref.image, f.image)
        v.diff = { pixels: d.pixels, channels: d.channels, max: d.max, maxByChannel: d.maxByChannel, box: d.box, tiles: d.tiles }
      }
    }
    // Keep previous, first divergent and next capture of every changing page.
    for (const [page, seq] of Object.entries(p.perPage)) {
      if (!seq.window.length) continue
      const list = frames.filter(f => `${f.renderer} ${f.pose}` === k && `L${f.launch}` === page).sort((a, b) => a.rep - b.rep)
      seq.windowFrames = []
      for (const i of seq.window) seq.windowFrames.push({ rep: list[i].rep, hash: list[i].hash.slice(0, 12), image: await save(list[i]), paving: list[i].paving, submits: list[i].submits, draws: list[i].draws })
    }
  }
  const unstable = Object.entries(poses).flatMap(([k, p]) => Object.entries(p.perPage).filter(([, q]) => q.distinct > 1).map(([page]) => `${k} ${page}`))
  const varied = Object.entries(poses).filter(([, p]) => p.distinct > 1).map(([k]) => k)
  const report = {
    tool: 'tools/fountain-drift.mjs', schema: 1, generated: new Date().toISOString(), commit: gitHead(),
    build: { dist: s.dist, files: await buildFiles(s.dist) }, chrome, platform: process.platform + ' ' + process.arch,
    settings: { ...s, out: s.out }, viewport: [1280, 720],
    pages, errors, unstable, varied,
    frames: frames.map(({ image, bytes, ...f }) => f),
    poses,
    reshootMismatches: frames.filter(f => f.reshoot && !f.reshoot.equal).map(f => f.id),
    ok: !errors.length && !unstable.length && !varied.length && !frames.some(f => f.reshoot && !f.reshoot.equal),
  }
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  for (const [k, p] of Object.entries(poses)) {
    const vs = p.variants.filter(v => v.hash !== p.reference).map(v => `${v.captures} (${v.diff.pixels} px, max ${v.diff.max})`)
    console.log(`${k.padEnd(20)} ${p.distinct} image${p.distinct > 1 ? 's' : ' '} stable pages ${p.stablePages}/${p.pages}${vs.length ? ' variants ' + vs.join(' / ') : ''}`)
  }
  console.log('Report ' + join(s.out, 'report.json'))
  return report
}

async function main() {
  if (process.argv[2] === 'archive') {
    const r = await archive()
    const out = resolve(process.env.FOUNTAIN_DIR || 'qa-output/QA_13/archive')
    await mkdir(out, { recursive: true })
    await writeFile(join(out, 'archive.json'), JSON.stringify(r, null, 2) + '\n')
    for (const [k, t] of Object.entries(r.totals).filter(([k]) => /Pileta|Catedral/.test(k))) console.log(k.padEnd(22), JSON.stringify(t))
    for (const c of r.changes) console.log('change', c.report, c.pose, c.page, c.hashes.join(','))
    for (const i of r.images) console.log('image', i.file, i.matches ? 'matches ' + i.recordedFrames.join(',') : 'NO MATCH')
    process.exitCode = r.ok ? 0 : 1
    return
  }
  const r = await replay()
  process.exitCode = r.ok ? 0 : 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
