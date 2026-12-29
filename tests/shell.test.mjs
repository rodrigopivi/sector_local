import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from '../tools/chrome.mjs'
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
    // blob: addresses are the page's own memory: textures read from the model packs.
    page.on('request', req => { if (!req.url().startsWith(url) && !req.url().startsWith('blob:'+new URL(url).origin+'/')) errors.push(req.url()) })
    await page.addInitScript(mode => {
      if (mode !== 'auto') Object.defineProperty(navigator,'gpu',{value: mode === 'failed' ? {
        requestAdapter: async () => { window.attempted = true; throw Error('adapter test') }
      } : undefined})
      if (mode === 'none') HTMLCanvasElement.prototype.getContext = () => null
    }, mode)
    // The game itself. It checked a separate material test scene until MOD_20.
    await page.goto(url+'?tour&quality=high')
    await page.waitForFunction(() => /Maqueta|Se necesita/.test(document.querySelector('footer').textContent),null,{timeout:120000})
    if (mode === 'none') {
      assert.match(await page.locator('footer').innerText(), /se necesita webgl/i)
    } else {
      const backend = await page.locator('canvas').getAttribute('data-backend')
      console.log(mode, ratio, backend)
      assert.ok(['WebGPU','WebGL 2'].includes(backend))
      if (mode !== 'auto') assert.equal(backend,'WebGL 2')
      if (mode === 'failed') assert.ok(await page.evaluate(() => window.attempted))
      await page.waitForFunction(() => !document.querySelector('.city-load'),null,{timeout:60000})
      await page.waitForTimeout(3000)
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
        // Sky, cobbles and the walk to the fountain: the mean of 24 by 24 pixels each.
        return [[600,60],[90,440],[480,352]].flatMap(([x,y]) => {
          const d = ctx.getImageData(x-12,y-12,24,24).data
          return [0,1,2].map(c => d.reduce((s,v,i) => i%4===c ? s+v : s,0)/576)
        })
      },image.toString('base64'))
      console.log(rgb.map(v => v.toFixed(1)).join(','))
      assert.ok(rgb[2] > rgb[0]+20 && rgb[6] > rgb[3]+20 && rgb[6] > rgb[8])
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
