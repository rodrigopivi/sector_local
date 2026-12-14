// Render Apertura with the scene clock frozen at different millisecond values
// and compare each frame with a reference capture. Distinguishes a change in
// simulation time from a rendering difference at the same time.
//
//   node tasks/evidence/QA_09/experiments/timeprobe.mjs <reference.png> 0 1000 1016 1033
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { readFile } from 'node:fs/promises'
import { compareImages } from '../../../../tools/capture.mjs'

const [reference, ...times] = process.argv.slice(2)
const expected = await readFile(reference)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
for (const ms of times.map(Number)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 14, 11, 0)))
  await page.addInitScript(([value, ms]) => {
    Math.random = () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296)
    const raf = window.requestAnimationFrame.bind(window)
    window.nextPaint = () => new Promise(resolve => raf(resolve))
    window.requestAnimationFrame = fn => raf(() => fn(ms))
    performance.now = () => 1000
  }, [419, ms])
  await page.goto(url)
  await page.waitForSelector('canvas[data-backend]')
  await page.evaluate(async () => { await window.nextPaint(); await window.nextPaint() })
  await page.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' })
  await page.evaluate(async () => {
    const s = document.querySelector('select')
    s.selectedIndex = 0
    s.dispatchEvent(new Event('change'))
    await window.nextPaint(); await window.nextPaint()
    s.dispatchEvent(new Event('change'))
    for (let i = 0; i < 4; i++) await window.nextPaint()
  })
  console.log(JSON.stringify({ ms, ...compareImages(expected, await page.screenshot()) }))
  await page.close()
}
await browser.close()
await server.close()
