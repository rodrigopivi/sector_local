import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

test('sunrise material study',async t=>{
  const server=await preview({preview:{host:'127.0.0.1',port:0}})
  t.after(()=>server.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type())) console.log(m.text().slice(0,300));if(m.type()==='error') errors.push(m.text())})
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?sunrise&measure')
  await page.waitForSelector('nav[data-metrics]')
  console.log(browser.version(),await page.locator('nav').getAttribute('data-metrics'))
  const buttons=page.locator('nav button')
  assert.equal(await buttons.count(),5)
  for(const button of await buttons.all()){
    await button.click()
    const path=process.env.SUN_DIR && process.env.SUN_DIR+'/'+await button.textContent()+'.png'
    await page.screenshot({path})
    assert.equal(await button.getAttribute('aria-pressed'),'true')
  }
  await page.addInitScript(()=>Object.defineProperty(navigator,"gpu",{value:undefined}))
  await page.goto("http://127.0.0.1:"+server.httpServer.address().port+"/?sunrise")
  await page.waitForSelector('canvas[data-backend="WebGL 2"]')
  assert.deepEqual(errors,[])
})
