import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
try{
 for(const gl of [true,false]){
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url())})
  await page.addInitScript(instrument,gl)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:8000000,uploadThroughput:1000000})
  const gate=Promise.withResolvers()
  let held=0
  await page.route(/\/(arm-[^/]+\.ktx2|residents-[^/]+\.bin)$/,async r=>{
    held++
    await gate.promise
    await r.continue()
  })
  const bytes=()=>page.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,e)=>n+e.transferSize,0))
  await page.goto(url+'?play&quality=high&walkAudit',{waitUntil:'domcontentloaded'})
  if(!process.env.BASE)await page.waitForSelector('.city-load progress[value="2"]')
  await page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
  await page.evaluate(()=>window.qaFrames=[])
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.qaFeet()[2]<34)
  const first=await bytes()
  const backend=await page.locator('canvas').getAttribute('data-backend')
  assert.equal(backend,gl?'WebGL 2':'WebGPU')
  assert.equal(held,2)
  // Optional short route keeps the fountain out of the experiment.
  if(process.env.SHORT){
    await page.keyboard.up('w')
    await page.keyboard.down('s')
  }
  gate.resolve()
  if(process.env.SHORT){
    await page.waitForFunction(()=>window.qaFeet()[2]>35)
    await page.keyboard.up('s')
    await page.keyboard.down('w')
    await page.waitForFunction(()=>window.qaFeet()[2]<32)
    await page.keyboard.up('w')
  }
  await page.waitForSelector('canvas[data-paving=high][data-residents=ready]')
  const z=await page.evaluate(()=>window.qaFeet()[2])
  await page.keyboard.up('w')
  await page.keyboard.down('s')
  await page.waitForFunction(z=>window.qaFeet()[2]>z+1,z)
  await page.keyboard.up('s')
  const total=await bytes()
  const stats=frameStats(await page.evaluate(()=>window.qaFrames))
  console.log(JSON.stringify({backend,first,total,z,...stats,errors}))
  assert.ok(first>0&&first<30000000&&total>first)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
