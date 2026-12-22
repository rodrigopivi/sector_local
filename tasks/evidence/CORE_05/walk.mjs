import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
try{
 for(const gl of [true,false])for(const pilot of [false,true]){
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url())})
  await page.addInitScript(instrument,gl)
  for(const cold of [true,false]){
    await page.goto(url+'?quality=low&walkAudit&play'+(pilot?'&pilot=mercaderes':''))
    await page.waitForSelector('.walking .walk-toggle[data-feet]')
    const start=await page.evaluate(()=>window.qaFeet())
    const key=pilot?'d':'w'
    await page.evaluate(()=>window.qaFrames=[])
    await page.keyboard.down(key)
    await page.waitForFunction(([x,,z])=>{const [a,,b]=window.qaFeet();return Math.hypot(a-x,b-z)>.02},start)
    const metrics=await page.evaluate(()=>({ms:Math.round(performance.now()),bytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,e)=>n+e.transferSize,0),backend:document.querySelector('canvas').dataset.backend}))
    await page.waitForTimeout(3200)
    await page.keyboard.up(key)
    const end=await page.evaluate(()=>window.qaFeet())
    const frames=frameStats(await page.evaluate(()=>window.qaFrames))
    console.log(JSON.stringify({cold,pilot,...metrics,start,end,...frames,errors}))
    assert.ok(metrics.bytes<30000000)
    assert.equal(metrics.backend,gl?'WebGL 2':'WebGPU')
    assert.ok(frames.frames>5)
    if(gl&&cold&&!process.env.BASE){
      assert.ok(Math.hypot(end[0]-start[0],end[2]-start[2])>8)
      assert.ok(frames.frameMaxMs<500,'cold WebGL 2 walking stall')
    }
    assert.deepEqual(errors,[])
  }
  await page.close()
 }
}finally{await browser.close();await server.close()}
