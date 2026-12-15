// Cold-start transfer report for the production build.
//
//   node tools/startup-budget.mjs
//
// Builds the app into STARTUP_DIR/dist (or measures STARTUP_DIST as given),
// serves it with vite preview and loads it in fresh Chrome contexts. Chrome's
// DevTools protocol reports the bytes of every request on the wire
// (encodedDataLength: response headers plus body as received) and the decoded
// body bytes. An in-page observer timestamps the first usable control. The
// report is written to STARTUP_DIR/startup-budget.json; the process exits 1
// when a cold run exceeds STARTUP_LIMIT bytes through first control.
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

// The brief says "under 30 MB". The gate uses SI megabytes, the stricter reading.
export const LIMIT = 30_000_000

export const DEFINITION = 'First usable control: the first moment at which the canvas carries data-backend ' +
  '(set right after the first frame is drawn), the Vista select has options and is enabled, and every ' +
  'Iluminación button is present, enabled and visible. The tool then clicks Tarde and requires ' +
  'aria-pressed="true" to confirm the controls respond.'

const extensions = {
  script: ['.js', '.mjs'], style: ['.css'], document: ['.html'],
  image: ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.ktx2', '.gif'],
  environment: ['.hdr', '.exr'], data: ['.json', '.bin', '.txt', '.glb', '.gltf'],
}

export function category(url, mime = '') {
  const path = url.split(/[?#]/)[0].toLowerCase()
  for (const [name, list] of Object.entries(extensions)) if (list.some(e => path.endsWith(e))) return name
  if (/javascript/.test(mime)) return 'script'
  if (/html/.test(mime)) return 'document'
  if (/^image\//.test(mime)) return 'image'
  return 'other'
}

const sum = (list, key) => list.reduce((total, item) => total + (item[key] || 0), 0)

function totals(list) {
  const byCategory = {}
  for (const r of list) {
    const c = byCategory[r.category] ??= { requests: 0, transfer: 0, decoded: 0 }
    c.requests++
    c.transfer += r.transfer
    c.decoded += r.decoded
  }
  return { requests: list.length, transfer: sum(list, 'transfer'), decoded: sum(list, 'decoded'), byCategory }
}

// Bytes on the wire by time t: response headers once received, then each body
// chunk as it arrives. Never more than the final total.
export function transferredBy(request, t) {
  if (request.finished !== undefined && request.finished <= t) return request.transfer
  let bytes = request.responded !== undefined && request.responded <= t ? request.headers : 0
  for (const [time, encoded] of request.chunks ?? []) if (time <= t) bytes += encoded
  return Math.min(bytes, request.transfer)
}

// Split recorded requests into phases. A phase owns the requests sent at or
// after its start and before the next phase starts. A phase with a marker
// (a navigation that ends at first control) separates the requests that
// completed by the marker, those still in flight at the marker, and those sent
// after it. Repeated URLs are listed with every transfer.
export function aggregate(requests, phases) {
  const ordered = [...phases].sort((a, b) => a.start - b.start)
  const result = {}
  for (const [i, phase] of ordered.entries()) {
    const end = ordered[i + 1]?.start ?? Infinity
    const own = requests.filter(r => r.sent >= phase.start && r.sent < end)
    const entry = { start: phase.start, ...totals(own) }
    if (phase.marker !== undefined) {
      const m = phase.marker
      const before = own.filter(r => r.sent <= m)
      const completed = before.filter(r => r.finished !== undefined && r.finished <= m)
      const inFlight = before.filter(r => !(r.finished !== undefined && r.finished <= m))
      const after = own.filter(r => r.sent > m)
      const partial = inFlight.reduce((total, r) => total + transferredBy(r, m), 0)
      entry.marker = m
      entry.completed = totals(completed)
      entry.inFlight = { ...totals(inFlight), transferByMarker: partial, urls: inFlight.map(r => r.url) }
      entry.afterControl = totals(after)
      // Bytes actually received by the marker, and the bound that charges
      // every request already started at the marker in full.
      entry.throughControl = completed.reduce((t, r) => t + r.transfer, 0) + partial
      entry.throughControlConservative = sum(before, 'transfer')
    }
    result[phase.name] = entry
  }
  return result
}

export function repeats(requests) {
  const groups = new Map()
  for (const r of requests) {
    if (!/^https?:/.test(r.url)) continue
    if (!groups.has(r.url)) groups.set(r.url, [])
    groups.get(r.url).push(r)
  }
  return [...groups].filter(([, list]) => list.length > 1).map(([url, list]) => ({
    url, count: list.length,
    transfers: list.map(r => r.transfer),
    statuses: list.map(r => r.status ?? null),
    phases: list.map(r => r.phase ?? null),
    cached: list.map(r => r.cache ?? null),
    extraTransfer: list.slice(1).reduce((t, r) => t + r.transfer, 0),
  }))
}

// Collect requests from the DevTools protocol for one page.
export async function record(page) {
  const cdp = await page.context().newCDPSession(page)
  const byId = new Map(), requests = []
  let wallOffset
  const open = id => {
    const r = byId.get(id)
    return r && r.finished === undefined && !r.failed ? r : undefined
  }
  cdp.on('Network.requestWillBeSent', e => {
    const previous = byId.get(e.requestId)
    if (previous && e.redirectResponse) {
      // A redirect reuses the id. Close the earlier hop with what it received.
      previous.finished = e.timestamp
      previous.status = e.redirectResponse.status
      previous.transfer = e.redirectResponse.encodedDataLength ?? previous.transfer
    }
    if (wallOffset === undefined && e.type === 'Document') wallOffset = e.wallTime - e.timestamp
    const r = {
      id: e.requestId, url: e.request.url, method: e.request.method, type: e.type,
      sent: e.timestamp, initiator: e.initiator?.url ?? e.initiator?.stack?.callFrames?.[0]?.url ?? e.initiator?.type,
      transfer: 0, headers: 0, decoded: 0, chunks: [], category: category(e.request.url),
    }
    byId.set(e.requestId, r)
    requests.push(r)
  })
  // The status on the wire. A revalidated cache entry reports 200 in
  // responseReceived and 304 here.
  cdp.on('Network.responseReceivedExtraInfo', e => { const r = byId.get(e.requestId); if (r) r.wireStatus = e.statusCode })
  cdp.on('Network.requestServedFromCache', e => { const r = byId.get(e.requestId); if (r) r.cache = 'memory' })
  cdp.on('Network.responseReceived', e => {
    const r = open(e.requestId)
    if (!r) return
    const res = e.response
    const header = name => Object.entries(res.headers).find(([k]) => k.toLowerCase() === name)?.[1]
    r.responded = e.timestamp
    r.status = res.status
    r.mime = res.mimeType
    r.protocol = res.protocol
    r.encoding = header('content-encoding') ?? null
    r.cacheControl = header('cache-control') ?? null
    r.contentLength = header('content-length') === undefined ? null : Number(header('content-length'))
    r.headers = res.encodedDataLength ?? 0
    if (res.fromDiskCache) r.cache = 'disk'
    if (res.fromServiceWorker) r.cache = 'service-worker'
    if (res.fromPrefetchCache) r.cache = 'prefetch'
    r.category = category(r.url, r.mime)
  })
  cdp.on('Network.dataReceived', e => {
    const r = open(e.requestId)
    if (!r) return
    r.decoded += e.dataLength
    r.chunks.push([e.timestamp, e.encodedDataLength])
  })
  cdp.on('Network.loadingFinished', e => {
    const r = open(e.requestId)
    if (!r) return
    r.finished = e.timestamp
    r.transfer = e.encodedDataLength
  })
  cdp.on('Network.loadingFailed', e => {
    const r = open(e.requestId)
    if (!r) return
    r.failed = e.errorText + (e.canceled ? ' (canceled)' : '')
    r.finished = e.timestamp
    r.transfer = r.chunks.reduce((t, [, b]) => t + b, r.headers)
  })
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: false })
  return {
    cdp, requests,
    pending: () => requests.filter(r => r.finished === undefined && /^https?:/.test(r.url)),
    // Convert a page epoch in milliseconds to the protocol's monotonic seconds.
    monotonic(epochMs) {
      assert.ok(wallOffset !== undefined, 'No document request recorded')
      return epochMs / 1000 - wallOffset
    },
  }
}

// Runs before any app script. Records the first moment every control is ready
// and the footer status text over time.
function observe() {
  const now = () => performance.timeOrigin + performance.now()
  const qa = window.__startup = { control: null, status: [] }
  const shown = el => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
  const check = () => {
    const footer = document.querySelector('footer')
    const text = footer?.textContent ?? ''
    if (footer && qa.status.at(-1)?.text !== text) qa.status.push({ epoch: now(), text })
    if (qa.control) return
    const canvas = document.querySelector('canvas[data-backend]')
    const select = document.querySelector('nav select')
    const buttons = [...document.querySelectorAll('[aria-label="Iluminación"] button')]
    if (canvas && select && select.options.length > 0 && !select.disabled && shown(select) &&
      buttons.length > 0 && buttons.every(b => !b.disabled && shown(b))) {
      qa.control = { epoch: now(), backend: canvas.dataset.backend, views: select.options.length, buttons: buttons.map(b => b.textContent) }
    }
  }
  new MutationObserver(check).observe(document, { subtree: true, childList: true, attributes: true, characterData: true })
}

async function quiet(page, recorder, ms = 2500, timeout = 60000) {
  const end = Date.now() + timeout
  let since = Date.now()
  while (Date.now() < end) {
    if (recorder.pending().length) since = Date.now()
    else if (Date.now() - since >= ms) return true
    await page.waitForTimeout(100)
  }
  return false
}

const pageNow = page => page.evaluate(() => performance.timeOrigin + performance.now())

async function control(page, recorder) {
  await page.waitForFunction(() => window.__startup?.control, null, { timeout: 180000, polling: 50 })
  const { control, status } = await page.evaluate(() => window.__startup)
  return { ...control, mono: recorder.monotonic(control.epoch), status }
}

async function rendererInfo(page) {
  return page.evaluate(async () => {
    const adapter = await navigator.gpu?.requestAdapter()
    if (adapter) return { api: 'WebGPU', ...Object.fromEntries(['vendor', 'architecture', 'device', 'description'].map(k => [k, adapter.info?.[k] ?? ''])) }
    const gl = document.createElement('canvas').getContext('webgl2')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    return { api: 'WebGL 2', vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : '', renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : '' }
  })
}

// One scenario in a fresh browser context: cold load to first control, then
// idle, rain on demand, the study route and a warm reload in the same context.
export async function measure(browser, url, { name, viewport, webgl = false, study = true }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  if (webgl) await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  await page.addInitScript(observe)
  const recorder = await record(page)
  await recorder.cdp.send('Network.clearBrowserCache')
  const phases = [], notes = []
  const mark = async (phase, at) => phases.push({ name: phase, start: at ?? recorder.monotonic(await pageNow(page)) })
  try {
    // A navigation phase starts just before goto; the document request comes after.
    phases.push({ name: 'cold', start: -Infinity })
    await page.goto(url, { waitUntil: 'commit' })
    const cold = await control(page, recorder)
    phases[0].marker = cold.mono
    const backend = cold.backend
    const tarde = page.getByRole('button', { name: 'Tarde' })
    const clicked = Date.now()
    await tarde.click()
    await page.waitForFunction(() => document.querySelector('[aria-label="Iluminación"] button[aria-pressed="true"]')?.textContent === 'Tarde', null, { timeout: 10000 })
    const responseMs = Date.now() - clicked
    const settled = await quiet(page, recorder)
    if (!settled) notes.push('Network did not go quiet within 60 s after first control')
    const renderer = await rendererInfo(page)

    await mark('rain')
    const rainButton = page.locator('.weather')
    let rain = null
    if (await rainButton.count()) {
      const t = Date.now()
      await rainButton.click()
      await page.waitForFunction(() => document.querySelector('.weather')?.getAttribute('aria-pressed') === 'true', null, { timeout: 30000 })
      rain = { enabledMs: Date.now() - t }
      await quiet(page, recorder)
    } else notes.push('No rain control found')

    let studyRoute = null
    const link = page.locator('a.switch')
    if (study && await link.count()) {
      await mark('study')
      await link.click()
      await page.waitForSelector('canvas[data-backend]', { timeout: 180000 })
      await quiet(page, recorder)
      studyRoute = { url: page.url() }
    }

    phases.push({ name: 'warm', start: recorder.monotonic(await pageNow(page)) })
    await page.goto(url, { waitUntil: 'commit' })
    const warm = await control(page, recorder)
    phases.at(-1).marker = warm.mono
    await quiet(page, recorder)

    const requests = recorder.requests
    for (const r of requests) r.phase = phaseOf(r, phases)
    const report = aggregate(requests, phases)
    const at = mono => Math.round((mono - requests[0].sent) * 1000)
    // Report phase times in milliseconds from the first request.
    for (const entry of Object.values(report)) {
      entry.startMs = Number.isFinite(entry.start) ? at(entry.start) : 0
      if (entry.marker !== undefined) entry.controlMs = at(entry.marker)
      delete entry.start
      delete entry.marker
    }
    const coldPhase = report.cold
    if (studyRoute) studyRoute.transfer = report.study.transfer
    // The default view must stay dry: rain code loads only after Lluvia.
    const rainUrls = requests.filter(r => /\/rain-[^/]*\.js$/.test(r.url))
    return {
      name, viewport, requestedRenderer: webgl ? 'WebGL 2 (navigator.gpu removed)' : 'WebGPU', backend, renderer,
      cache: {
        cold: 'New browser context, Network.clearBrowserCache, service workers blocked, cache enabled',
        warm: 'Same context reloaded after the rain and study phases; memory and disk cache allowed',
      },
      control: {
        definition: DEFINITION, ms: at(cold.mono), views: cold.views, buttons: cold.buttons,
        verified: { clicked: 'Tarde', responseMs },
        status: cold.status.map(s => ({ ms: at(recorder.monotonic(s.epoch)), text: s.text })),
      },
      warmControlMs: Math.round((warm.mono - phases.at(-1).start) * 1000),
      rain: rain && {
        ...rain,
        modules: rainUrls.map(r => ({ url: r.url, transfer: r.transfer, decoded: r.decoded, phase: r.phase })),
      },
      study: studyRoute,
      phases: report,
      repeats: repeats(requests),
      requests: requests.map(r => ({
        phase: r.phase, url: r.url, type: r.type, category: r.category, status: r.status ?? null, wireStatus: r.wireStatus ?? null,
        mime: r.mime ?? null, encoding: r.encoding ?? null, cacheControl: r.cacheControl ?? null, protocol: r.protocol ?? null, cache: r.cache ?? null,
        transfer: r.transfer, headers: r.headers, decoded: r.decoded, contentLength: r.contentLength ?? null,
        sentMs: at(r.sent), finishedMs: r.finished === undefined ? null : at(r.finished),
        inFlightAtControl: r.phase === 'cold' && r.sent <= cold.mono && !(r.finished <= cold.mono),
        failed: r.failed ?? null, initiator: r.initiator ?? null,
      })),
      errors, notes,
      budget: {
        limit: LIMIT, throughControl: coldPhase.throughControl, conservative: coldPhase.throughControlConservative,
        // The same requests if the server sent every body without Content-Encoding.
        uncompressed: requests.filter(r => r.phase === 'cold').reduce((t, r) => t + r.headers + r.decoded, 0),
        pass: coldPhase.throughControlConservative < LIMIT,
      },
    }
  } finally {
    await context.close()
  }
}

function phaseOf(request, phases) {
  let name = phases[0].name
  for (const p of [...phases].sort((a, b) => a.start - b.start)) if (request.sent >= p.start) name = p.name
  const phase = phases.find(p => p.name === name)
  if (phase.marker !== undefined && request.sent > phase.marker) return name + ':afterControl'
  return name
}

async function files(root) {
  const out = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name)
    if (entry.isDirectory()) out.push(...await files(path))
    else out.push(path)
  }
  return out
}

export async function distribution(root) {
  const list = []
  let manifest = {}
  try { manifest = JSON.parse(await readFile(join(root, '.vite', 'manifest.json'), 'utf8')) } catch {}
  const sources = {}
  for (const [key, entry] of Object.entries(manifest)) sources[entry.file] = entry.src ?? key
  for (const path of (await files(root)).sort()) {
    const name = relative(root, path).split(sep).join('/')
    if (name.startsWith('.vite/')) continue
    const bytes = await readFile(path)
    list.push({
      path: name, source: sources[name] ?? null, bytes: bytes.length,
      gzip: gzipSync(bytes, { level: 9 }).length,
      brotli: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } }).length,
    })
  }
  return { root: relative(process.cwd(), root) || '.', files: list, bytes: sum(list, 'bytes'), gzip: sum(list, 'gzip'), brotli: sum(list, 'brotli') }
}

// Rank what loads before first control by bytes on the wire. Savings are
// measured only for HTTP compression; format notes are leads for ART_03.
export function candidates(runs, dist) {
  const byPath = new Map(dist.files.map(f => [f.path, f]))
  const merged = new Map()
  for (const run of runs) for (const r of run.requests) {
    if (r.phase !== 'cold' || !/^https?:/.test(r.url)) continue
    const path = new URL(r.url).pathname.replace(/^\//, '') || 'index.html'
    const item = merged.get(path) ?? { path, transfer: 0, body: 0, decoded: 0, encoding: r.encoding, runs: 0, requests: 0, category: r.category }
    item.transfer = Math.max(item.transfer, r.transfer)
    item.body = Math.max(item.body, r.transfer - r.headers)
    item.decoded = Math.max(item.decoded, r.decoded)
    item.requests = Math.max(item.requests, run.requests.filter(x => x.phase === 'cold' && x.url === r.url).length)
    item.runs++
    merged.set(path, item)
  }
  const total = Math.max(...runs.map(r => r.budget.conservative))
  return [...merged.values()].sort((a, b) => b.transfer - a.transfer).map((item, i) => {
    const file = byPath.get(item.path)
    const leads = []
    const compressed = file && Math.min(file.gzip, file.brotli)
    // Body bytes on the wire against the same file at Brotli quality 11.
    const saving = file ? Math.max(0, item.body - file.brotli) : 0
    if (saving > 0.05 * item.body) leads.push('Served ' + (item.encoding ? 'with ' + item.encoding : 'without Content-Encoding') + '; Brotli 11 would save ' + saving + ' bytes (measured on the file)')
    if (item.requests > 1) leads.push('Requested ' + item.requests + ' times before first control')
    if (/\.png$/.test(item.path)) leads.push('Lossless PNG texture; a GPU-compressed or lossy format could be smaller (not measured)')
    if (/\.jpe?g$/.test(item.path) && /_2k/.test(item.path)) leads.push('2k JPEG texture; resolution or GPU-compressed format could be reviewed (not measured)')
    if (/\.hdr$/.test(item.path)) leads.push('Radiance HDR environment; resolution, prefiltering or a compressed HDR format could be reviewed (not measured)')
    if (item.category === 'script' && item.transfer > 500_000) leads.push('Large script chunk; code splitting could defer part of it (not measured)')
    return {
      rank: i + 1, path: item.path, source: file?.source ?? null, category: item.category, transfer: item.transfer,
      decoded: item.decoded, share: +(item.transfer / total).toFixed(4), encoding: item.encoding ?? null,
      fileBytes: file?.bytes ?? null, gzip: file?.gzip ?? null, brotli: file?.brotli ?? null,
      bestCompressed: compressed ?? null, compressionSaving: saving, leads,
    }
  })
}

const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8' }).trim() } catch { return null } }

export const scenarios = [
  { name: 'WebGPU desktop', viewport: { width: 1280, height: 720 } },
  { name: 'WebGPU compact', viewport: { width: 800, height: 450 } },
  { name: 'WebGL 2 desktop', viewport: { width: 1280, height: 720 }, webgl: true },
  { name: 'WebGL 2 compact', viewport: { width: 800, height: 450 }, webgl: true },
]

async function main() {
  const out = resolve(process.env.STARTUP_DIR || 'qa-output/QA_10/report')
  const limit = Number(process.env.STARTUP_LIMIT || LIMIT)
  assert.ok(Number.isFinite(limit) && limit > 0, 'STARTUP_LIMIT must be a positive number of bytes')
  const only = process.env.STARTUP_SCENARIOS?.split(',').map(s => s.trim()).filter(Boolean)
  const chosen = only ? scenarios.filter(s => only.includes(s.name)) : scenarios
  assert.ok(chosen.length, 'STARTUP_SCENARIOS matched no scenario')
  await mkdir(out, { recursive: true })
  let root = process.env.STARTUP_DIST && resolve(process.env.STARTUP_DIST)
  if (!root) {
    root = join(out, 'dist')
    await build({ logLevel: 'warn', build: { outDir: root, emptyOutDir: true, manifest: true } })
  }
  await stat(join(root, 'index.html'))
  const dist = await distribution(root)
  const server = await preview({ logLevel: 'warn', build: { outDir: root }, preview: { host: '127.0.0.1', port: 0 } })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const runs = []
  try {
    for (const scenario of chosen) {
      const run = await measure(browser, url, scenario)
      run.budget.limit = limit
      run.budget.pass = run.budget.conservative < limit
      runs.push(run)
      const mb = n => (n / 1e6).toFixed(2) + ' MB'
      console.log(run.name, '·', run.backend, '· control', run.control.ms, 'ms ·', mb(run.budget.throughControl),
        'through control ·', mb(run.budget.conservative), 'conservative ·', run.phases.cold.requests, 'requests')
    }
  } finally {
    await browser.close()
    await new Promise(r => server.httpServer.close(r))
  }
  const report = {
    tool: 'tools/startup-budget.mjs', schema: 1, generated: new Date().toISOString(),
    command: 'node tools/startup-budget.mjs',
    commit: git('rev-parse', 'HEAD'), dirty: Boolean(git('status', '--porcelain', '--untracked-files=no')),
    build: { dist: relative(process.cwd(), root), builtByTool: !process.env.STARTUP_DIST, manifest: !process.env.STARTUP_DIST },
    server: { name: 'vite preview', url },
    browser: { chrome: browser.version(), headless: true, platform: process.platform + ' ' + process.arch },
    units: {
      bytes: 'Integer bytes. MB in summaries means 1,000,000 bytes.',
      transfer: 'Network.loadingFinished encodedDataLength: response headers plus body as received on the wire. Request headers are not counted.',
      decoded: 'Sum of Network.dataReceived dataLength: the body after content decoding.',
      throughControl: 'Completed transfers plus the bytes already received from requests in flight at first control.',
      conservative: 'Completed transfers plus the full transfer of every request started before first control. The gate uses this.',
    },
    budget: {
      limit, pass: runs.every(r => r.budget.pass), worst: Math.max(...runs.map(r => r.budget.conservative)),
      worstUncompressed: Math.max(...runs.map(r => r.budget.uncompressed)),
    },
    distribution: dist,
    runs,
    candidates: candidates(runs, dist),
  }
  await writeFile(join(out, 'startup-budget.json'), JSON.stringify(report, null, 1) + '\n')
  console.log('Report', relative(process.cwd(), join(out, 'startup-budget.json')))
  const failures = runs.flatMap(r => [
    ...r.errors.map(e => r.name + ': ' + e),
    ...r.requests.filter(q => q.failed || q.status >= 400).map(q => r.name + ': ' + q.url + ' ' + (q.failed ?? q.status)),
    ...r.requests.filter(q => q.phase === 'cold' && q.cache).map(q => r.name + ': cold request served from ' + q.cache + ' cache ' + q.url),
    ...r.requests.filter(q => /\/rain-[^/]*\.js$/.test(q.url) && q.phase.startsWith('cold')).map(q => r.name + ': rain module loaded before Lluvia'),
  ])
  for (const f of failures) console.error(f)
  if (!report.budget.pass) console.error('Over budget:', report.budget.worst, '>=', limit)
  if (failures.length || !report.budget.pass) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main()
