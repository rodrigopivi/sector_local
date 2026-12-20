import {launch,instrument,frameStats,serve} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve('dist'))
const browser=await launch()
try{
 for(const mobile of [true,false]){
  const kind=mobile?'phone':'desktop'
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[],external=[],files=new Set()
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{
    files.add(r.url())
    if(new URL(r.url()).origin!==new URL(url).origin)external.push(r.url())
  })
  p.setDefaultTimeout(60000)
  await p.addInitScript(instrument,mobile)
  await p.addInitScript(()=>{
    window.AudioContext=class extends AudioContext{
      constructor(){
        super()
        window.ctx=this
      }
      createGain(){
        const node=super.createGain()
        if(!window.meter){
          window.meter=this.createAnalyser()
          node.connect(window.meter)
        }
        return node
      }
    }
    window.peak=()=>{
      const bytes=new Float32Array(window.meter.fftSize)
      window.meter.getFloatTimeDomainData(bytes)
      return Math.max(...bytes.map(Math.abs))
    }
  })
  await p.goto(url+'?play&quality=low')
  await p.waitForSelector('canvas[data-residents=ready]')
  assert.equal(await p.evaluate(()=>window.ctx?.state),'suspended')
  assert.equal(await p.evaluate(()=>!!window.meter),false)
  const gesture=()=>mobile?p.touchscreen.tap(190,360):p.keyboard.press('c')
  const pause=()=>mobile?p.locator('body:has(dialog[open]) dialog button, body:not(:has(dialog[open])) .pause').tap():p.keyboard.press('p')
  const shot=async name=>{
    const box=await p.locator('dialog[open]').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    console.log(kind,name,box)
    await p.screenshot({path:'qa-output/CORE_14/'+name+'-'+kind+'.jpg',quality:85})
    assert.deepEqual(box,[0,0])
  }
  const filesAtStart=files.size
  await gesture()
  await p.waitForFunction(()=>window.meter && window.peak()>.002)
  await p.evaluate(()=>{window.qaFrames=[]})
  await p.waitForTimeout(1250)
  console.log(kind,await p.evaluate(()=>window.peak()),frameStats(await p.evaluate(()=>window.qaFrames)))
  assert.equal(files.size,filesAtStart)
  await pause()
  await p.waitForFunction(()=>window.ctx.state==='suspended')
  const time=await p.evaluate(()=>window.ctx.currentTime)
  await shot('after')
  const slider=p.locator('#sound-level')
  assert.equal(await slider.inputValue(),'55')
  await slider.press('Home')
  if(mobile){
    await p.setViewportSize({width:844,height:390})
    await p.waitForTimeout(300)
    await shot('landscape')
    await p.setViewportSize({width:390,height:844})
  }
  assert.equal(await p.evaluate(()=>window.ctx.currentTime),time)
  await pause()
  await p.waitForFunction(()=>window.ctx.state==='running')
  await p.waitForTimeout(450)
  assert.equal(await p.evaluate(()=>window.peak()),0)
  await p.reload()
  await p.waitForSelector('canvas[data-residents=ready]')
  await gesture()
  await p.waitForFunction(()=>window.meter && window.ctx.currentTime>.4)
  assert.equal(await p.evaluate(()=>window.peak()),0)
  await pause()
  assert.equal(await slider.inputValue(),'0')
  await slider.press('End')
  await pause()
  await p.waitForFunction(()=>window.peak()>.002)
  assert.deepEqual(external,[])
  assert.deepEqual(errors,[])
  console.log(kind,'passed',files.size,'unique local URLs')
  await p.close()
 }
}finally{await browser.close();await server.close()}
