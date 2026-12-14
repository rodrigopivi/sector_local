// QA_09 fresh-page stress test. Opens N fresh pages, draws one pose three
// times per page with the capture harness's frozen clock and counts the hash of
// each capture. Each capture is read back three times: twice immediately and
// once six frames later.
//
//   node tasks/evidence/QA_09/experiments/stress.mjs <out-dir> <pages> [pose]
//
// Environment: DIST=<build dir> (default dist), NOGPU=1 forces WebGL 2,
// SINGLE=1 draws once per pose instead of twice, GC=1 forces a major garbage
// collection before the second draw, LONG=1 reuses one page for all samples.
// A variant that records window.qaDraws (see README) also logs each draw.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'

const [out, pages = '60', pose = 'Apertura'] = process.argv.slice(2)
if (!out) throw Error('usage: stress.mjs <out-dir> <pages> [pose]')
await mkdir(out, { recursive: true })
const server = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] })
const sha = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 12)
const options = { single: !!process.env.SINGLE, gc: !!process.env.GC }
const counts = {}, rows = [], draws = []
let page

async function open() {
  page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 14, 11, 0)))
  if (process.env.NOGPU) await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  await page.addInitScript(value => {
    Math.random = () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296)
    const raf = window.requestAnimationFrame.bind(window)
    window.nextPaint = () => new Promise(resolve => raf(resolve))
    window.requestAnimationFrame = fn => raf(() => fn(1000))
    performance.now = () => 1000
  }, 419)
  await page.goto(url)
  await page.waitForSelector('canvas[data-backend]')
  await page.evaluate(async () => { await window.nextPaint(); await window.nextPaint() })
  await page.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
}

for (let i = 0; i < Number(pages); i++) {
  if (!page || !process.env.LONG) await open()
  const shots = []
  for (let k = 0; k < 3; k++) {
    await page.evaluate(async ({ pose, single, gc }) => {
      await document.fonts.ready
      window.qaDraws = []
      await window.nextPaint()
      const s = document.querySelector('select')
      s.selectedIndex = [...s.options].findIndex(o => o.text === pose)
      s.dispatchEvent(new Event('change'))
      if (!single) {
        await window.nextPaint(); await window.nextPaint()
        if (gc) window.gc()
        s.dispatchEvent(new Event('change'))
      }
      for (let i = 0; i < 4; i++) await window.nextPaint()
    }, { pose, ...options })
    const png = await page.screenshot(), again = await page.screenshot()
    await page.evaluate(async () => { for (let i = 0; i < 6; i++) await window.nextPaint() })
    const later = await page.screenshot()
    const key = k + ':' + [png, again, later].map(sha).join('/')
    if (!counts[key]) await writeFile(out + '/' + k + '-' + sha(png) + '.png', png)
    counts[key] = (counts[key] || 0) + 1
    shots.push(sha(png))
    draws.push({ page: i, shot: k, hash: sha(png), draws: await page.evaluate(() => window.qaDraws) })
  }
  rows.push(shots)
  if (!process.env.LONG) await page.close()
}
console.log(JSON.stringify(counts))
await writeFile(out + '/stress.json', JSON.stringify({ chrome: browser.version(), dist: process.env.DIST || 'dist', pose, options, nogpu: !!process.env.NOGPU, long: !!process.env.LONG, rows, counts, draws }, null, 1))
await browser.close()
await server.close()
