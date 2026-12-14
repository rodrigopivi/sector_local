import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

test('nested production renderer and fallback', async t => {
  const base = '/games/aqp/'
  const server = await preview({ base, preview: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + base
  const errors = []
  const samples = []
  for (const [mode, ratio] of [['auto',1],['auto',2],['missing',1],['missing',2],['failed',1],['none',1]]) {
    const page = await browser.newPage({ deviceScaleFactor: ratio, viewport:{width:960,height:540} })
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('request', req => { if (!req.url().startsWith(url)) errors.push(req.url()) })
    await page.addInitScript(mode => {
      if (mode !== 'auto') Object.defineProperty(navigator,'gpu',{value: mode === 'failed' ? {
        requestAdapter: async () => { window.attempted = true; throw Error('adapter test') }
      } : undefined})
      if (mode === 'none') HTMLCanvasElement.prototype.getContext = () => null
    }, mode)
    await page.goto(url+'?calibration')
    await page.waitForFunction(() => !document.querySelector('footer').textContent.includes('Preparando'))
    if (mode === 'none') {
      assert.match(await page.locator('footer').innerText(), /se necesita webgl/i)
    } else {
      const backend = await page.locator('canvas').getAttribute('data-backend')
      console.log(mode, ratio, backend)
      assert.ok(['WebGPU','WebGL 2'].includes(backend))
      if (mode !== 'auto') assert.equal(backend,'WebGL 2')
      if (mode === 'failed') assert.ok(await page.evaluate(() => window.attempted))
      const path = process.env.CAPTURE_DIR && process.env.CAPTURE_DIR+'/'+mode+ratio+'.png'
      const image = await page.screenshot({path,scale:'css'})
      const rgb = await page.evaluate(async bytes => {
        const img = new Image()
        img.src = 'data:image/png;base64,'+bytes
        await img.decode()
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.canvas.width = 960
        ctx.canvas.height = 540
        ctx.drawImage(img,0,0)
        return [320,480,640].flatMap(x => Array.from(ctx.getImageData(x,335,1,1).data.slice(0,3)))
      },image.toString('base64'))
      console.log(rgb.join(','))
      assert.ok(rgb[3] > rgb[0]+20 && rgb[6] > rgb[8])
      samples.push(rgb)
      for (const [width,height] of [[390,844],[844,390]]) {
        await page.setViewportSize({width,height})
        await page.waitForFunction(([w,h,r]) => {
          const c = document.querySelector('canvas')
          return c.width === w*r && c.height === h*r && c.clientWidth === w && c.clientHeight === h
        }, [width,height,ratio], {timeout:5000})
      }
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  for (const sample of samples) assert.ok(sample.every((v,i) => Math.abs(v-samples[0][i])<=12))
})
