// Run from the worker root. Serve a separate page so the game cannot preload its city.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const server=await createServer({logLevel:'error',cacheDir:'qa-output/SZ_01/swap-cache',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  console.log(browser.version())
  for(const gl of [false,true]){
    const page=await browser.newPage()
    const requests=[],errors=[]
    page.on('request',r=>requests.push(new URL(r.url()).pathname))
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/swap.html',route=>route.fulfill({contentType:'text/html',
      body:'<!doctype html><title>City probe</title>'}))
    await page.route('**/pilot/night/pack.json',route=>route.fulfill({status:404}))
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/swap.html')
    const backend=await page.evaluate(async gl=>{
      const {boot}=await import('/tasks/evidence/SZ_01/swapPage.mjs')
      window.probe=await boot(gl)
      return window.probe.backend
    },gl)
    assert.equal(backend,gl?'WebGL2':'WebGPU')
    assert.deepEqual(requests.filter(p=>/arequipa|mercaderes|pilot|traversal|resident|sanFrancisco|santaCatalina/i.test(p)),[])
    const result=await page.evaluate(()=>window.probe.run())
    assert.deepEqual(errors,[])
    assert.equal(requests.filter(p=>p.includes('/pilot/')&&p.endsWith('/pack.json')).length,11)
    console.log(backend,result)
    await page.close()
  }
}finally{
  await browser?.close()
  await server.close()
}
