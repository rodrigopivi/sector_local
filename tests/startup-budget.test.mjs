import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { chromium } from 'playwright-core'
import { aggregate, category, measure, repeats, transferredBy, LIMIT } from '../tools/startup-budget.mjs'

const run = promisify(execFile)

test('aggregation separates completed, in-flight, late and repeated requests', () => {
  const requests = [
    { url: 'http://x/', category: 'document', sent: 0, responded: .01, finished: .02, transfer: 1000, headers: 200, decoded: 800 },
    { url: 'http://x/a.bin', category: 'data', sent: .1, responded: .11, finished: .2, transfer: 5000, headers: 200, decoded: 4800 },
    // The same URL again, transferred in full.
    { url: 'http://x/a.bin', category: 'data', sent: .3, responded: .31, finished: .4, transfer: 5000, headers: 200, decoded: 4800 },
    // In flight at the marker: headers and one chunk arrived before it.
    { url: 'http://x/slow.bin', category: 'data', sent: .5, responded: .6, finished: 2, transfer: 9000, headers: 200, decoded: 8800, chunks: [[.7, 4000], [1.9, 4800]] },
    // Late: sent after the marker, then rain on demand.
    { url: 'http://x/late.bin', category: 'data', sent: 1.5, responded: 1.6, finished: 1.7, transfer: 700, headers: 200, decoded: 500 },
    { url: 'http://x/rain-1.js', category: 'script', sent: 3, responded: 3.1, finished: 3.2, transfer: 300, headers: 200, decoded: 400 },
  ]
  assert.equal(transferredBy(requests[3], 1), 4200)
  assert.equal(transferredBy(requests[3], .55), 0)
  assert.equal(transferredBy(requests[3], 2), 9000)
  const phases = aggregate(requests, [{ name: 'cold', start: -Infinity, marker: 1 }, { name: 'rain', start: 2.5 }])
  const cold = phases.cold
  assert.equal(cold.requests, 5)
  assert.equal(cold.completed.requests, 3)
  assert.equal(cold.completed.transfer, 11000)
  assert.deepEqual(cold.inFlight.urls, ['http://x/slow.bin'])
  assert.equal(cold.inFlight.transferByMarker, 4200)
  assert.equal(cold.throughControl, 15200)
  assert.equal(cold.throughControlConservative, 20000)
  assert.equal(cold.afterControl.requests, 1)
  assert.equal(cold.afterControl.transfer, 700)
  assert.equal(cold.byCategory.data.requests, 4)
  assert.equal(phases.rain.requests, 1)
  assert.equal(phases.rain.byCategory.script.transfer, 300)
  const repeated = repeats(requests)
  assert.equal(repeated.length, 1)
  assert.equal(repeated[0].count, 2)
  assert.equal(repeated[0].extraTransfer, 5000)
  assert.equal(category('http://x/assets/sky.hdr'), 'environment')
  assert.equal(category('http://x/', 'text/html'), 'document')
})

// A tiny page with the app's control selectors. It fetches one URL twice,
// keeps one response in flight at first control, loads one file after control
// and one module when Lluvia is pressed.
function fixture() {
  const page = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>fixture</title><canvas></canvas><footer>Cargando…</footer><script type="module">
    const get = (u, o) => fetch(u, o).then(r => r.arrayBuffer())
    const slow = get('/slow.bin')
    await get('/a.bin', { cache: 'no-store' })
    await get('/a.bin', { cache: 'no-store' })
    await new Promise(r => setTimeout(r, 400))
    const nav = document.createElement('nav')
    nav.innerHTML = '<select><option>Plaza</option></select>'
    const group = document.createElement('div')
    group.setAttribute('aria-label', 'Iluminación')
    for (const label of ['Amanecer', 'Tarde']) {
      const b = document.createElement('button')
      b.textContent = label
      b.setAttribute('aria-pressed', String(label === 'Amanecer'))
      b.onclick = () => { group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); weather.hidden = false }
      group.append(b)
    }
    const weather = document.createElement('button')
    weather.className = 'weather'
    weather.textContent = 'Lluvia'
    weather.hidden = true
    weather.setAttribute('aria-pressed', 'false')
    weather.onclick = async () => { await import('/assets/rain-test.js'); weather.setAttribute('aria-pressed', 'true') }
    document.body.append(nav, group, weather)
    document.querySelector('canvas').dataset.backend = 'Fixture'
    document.querySelector('footer').textContent = 'Listo'
    setTimeout(() => get('/late.bin'), 200)
    await slow
  </script>`
  return createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname
    const send = (type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' }); res.end(body) }
    if (path === '/') return send('text/html', page)
    if (path === '/a.bin') return send('application/octet-stream', Buffer.alloc(6000, 1))
    if (path === '/late.bin') return send('application/octet-stream', Buffer.alloc(3000, 2))
    if (path === '/assets/rain-test.js') return send('text/javascript', 'export const rain = 1\n')
    if (path === '/slow.bin') {
      res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': 16000 })
      res.write(Buffer.alloc(8000, 3))
      await new Promise(r => setTimeout(r, 1500))
      return res.end(Buffer.alloc(8000, 4))
    }
    res.writeHead(404).end()
  })
}

test('browser measurement counts repeated, in-flight, late and on-demand requests', { timeout: 120000 }, async () => {
  const server = fixture()
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/'
    const result = await measure(browser, url, { name: 'fixture', viewport: { width: 800, height: 450 } })
    assert.deepEqual(result.errors, [])
    assert.equal(result.backend, 'Fixture')
    assert.equal(result.control.verified.clicked, 'Tarde')
    assert.equal(result.control.status.at(-1).text, 'Listo')
    const cold = result.phases.cold
    const of = (phase, path) => result.requests.filter(r => r.phase === phase && new URL(r.url).pathname === path)
    // Repeat request: both no-store fetches cross the network in full.
    const twice = of('cold', '/a.bin')
    assert.equal(twice.length, 2)
    for (const r of twice) assert.ok(r.transfer > 6000 && r.decoded === 6000 && r.cache === null)
    assert.ok(result.repeats.some(r => r.url.endsWith('/a.bin') && r.phases.filter(p => p === 'cold').length === 2))
    // In flight at control: only the first half had arrived.
    const [slow] = of('cold', '/slow.bin')
    assert.equal(slow.inFlightAtControl, true)
    assert.equal(slow.decoded, 16000)
    assert.ok(slow.finishedMs > cold.controlMs)
    assert.deepEqual(cold.inFlight.urls, [slow.url])
    assert.ok(cold.inFlight.transferByMarker > 8000 && cold.inFlight.transferByMarker < slow.transfer)
    assert.equal(cold.throughControlConservative - cold.throughControl, slow.transfer - cold.inFlight.transferByMarker)
    assert.equal(result.budget.conservative, cold.throughControlConservative)
    // Late and on-demand requests stay out of the startup total.
    const [late] = of('cold:afterControl', '/late.bin')
    assert.ok(late.sentMs > cold.controlMs && late.transfer > 3000)
    assert.equal(cold.afterControl.requests, 1)
    assert.equal(result.rain.modules.length, 1)
    assert.equal(result.rain.modules[0].phase, 'rain')
    assert.equal(result.phases.rain.requests, 1)
    assert.equal(result.study, null)
    // The warm reload revalidates the page and fetches the no-store file again.
    assert.equal(of('warm', '/a.bin').length, 2)
    assert.ok(result.phases.warm.throughControlConservative > 0)
  } finally {
    await browser.close()
    server.close()
  }
})

test('production build stays dry and under budget through first control', { timeout: 240000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'startup-'))
  const env = { ...process.env, STARTUP_DIR: dir, STARTUP_DIST: 'dist', STARTUP_SCENARIOS: 'WebGPU desktop' }
  delete env.STARTUP_LIMIT
  await run('node', ['tools/startup-budget.mjs'], { env, timeout: 220000 })
  const report = JSON.parse(await readFile(join(dir, 'startup-budget.json'), 'utf8'))
  assert.equal(report.budget.limit, LIMIT)
  assert.equal(report.budget.pass, true)
  const [result] = report.runs
  assert.equal(result.backend, 'WebGPU')
  assert.deepEqual(result.errors, [])
  assert.ok(result.control.views > 0 && result.control.buttons.includes('Tarde'))
  assert.ok(result.budget.throughControl > 1e6 && result.budget.conservative < LIMIT)
  assert.ok(result.requests.filter(r => r.phase === 'cold').every(r => r.cache === null && r.wireStatus === 200))
  assert.ok(result.phases.warm.transfer < result.phases.cold.transfer / 100)
  assert.ok(result.rain.modules.length === 1 && result.rain.modules[0].phase === 'rain')
  assert.equal(report.distribution.files.length > 0, true)
  assert.equal(report.candidates[0].rank, 1)
})
