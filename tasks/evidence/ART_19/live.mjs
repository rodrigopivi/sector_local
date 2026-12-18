// Run from the worktree root. Check the real walking loop independently
// of the matched stills, without driving the traffic clock from the test.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const dev=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'no-preference'})
  p.setDefaultTimeout(90000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__traffic && document.querySelector('canvas').dataset.residents==='ready')
  await p.evaluate(async()=>{
    const {walkHook}=await import('/src/debug/hooks.ts')
    walkHook().place(68,-178,0)
  })
  await p.waitForFunction(()=>window.__traffic.vehicle?.x<75 && window.__residents.crossings.state('moral').held)
  await p.keyboard.press('p')
  await p.waitForSelector('.walk-pause[open]')
  const at=()=>p.evaluate(()=>window.__traffic.vehicle?.x)
  const x=await at()
  await p.waitForTimeout(700)
  assert.equal(await at(),x)
  await p.keyboard.press('p')
  await p.waitForFunction(()=>window.__traffic.vehicle?.x<65)
  console.log('Paused at',x,'then reached',await at())
  await p.waitForFunction(()=>!window.__residents.crossings.state('moral').held && window.__traffic.vehicle?.x<59)
  await p.evaluate(()=>document.querySelector('.walk-toggle').click())
  await p.waitForFunction(()=>!window.__traffic.vehicle)
  assert.deepEqual(errors,[])
  console.log('Crossing released, tour reset, no page errors.')
}finally{await browser.close();await dev.close()}
