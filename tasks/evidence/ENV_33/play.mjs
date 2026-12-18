import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='tasks/evidence/ENV_33/'
const dev=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await dev.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'})
  p.on('pageerror',console.error)
  await p.goto(dev.resolvedUrls.local[0]+'?walkAudit')
  await p.waitForFunction(()=>window.__camera&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
  await p.evaluate(async()=>{
    const {walkHook}=await import('/src/debug/hooks.ts')
    window.walk=walkHook()
    window.walk.place(68.5,-120.75,0)
  })
  const record=[]
  await p.keyboard.down('Shift')
  for(const sign of [-1,1]){
    const key=sign<0?'w':'s'
    await p.keyboard.down(key)
    for(const z of (sign<0?[-135,-185,-308,-409,-431,-451]:[-420,-300,-180,-124])){
      await p.waitForFunction(([z,sign])=>sign*(window.walk.player.feet.z-z)>=0,[z,sign],{timeout:90000})
      const state=await p.evaluate(()=>({...window.walk.player.feet,pace:window.walk.player.pace}))
      assert.equal(state.pace,'sprint')
      record.push(state)
      console.log(state)
      if(z===-409||z===-300)await p.screenshot({path:dir+'play'+z+'.jpg',quality:88})
    }
    await p.keyboard.up(key)
  }
  await p.keyboard.up('Shift')
  writeFileSync(dir+'play.json',JSON.stringify(record,null,2)+'\n')
}finally{await browser.close();await dev.close()}
