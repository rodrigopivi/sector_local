// From the project root: node tasks/evidence/ENV_29/review.mjs
// The development hook only places the starting camera for each shot or run.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdirSync,writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ENV_29/'+(process.env.RUN??'review')
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const name of (process.env.MODES??'webgpu webgl2 touch').split(' ')){
    const touch=name==='touch',errors=[]
    const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
    if(!name.startsWith('webgpu'))await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(server.resolvedUrls.local[0]+'?play&walkAudit&quality='+(touch||name.endsWith('-low')?'low':'high'))
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:120000})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    assert.equal(backend,name.startsWith('webgpu')?'WebGPU':'WebGL 2')
    await page.evaluate(async()=>{window.hook=(await import('/src/debug/hooks.ts')).walkHook()})
    const place=(x,z,yaw)=>page.evaluate(a=>window.hook.place(...a),[x,z,yaw])
    const shot=async label=>{
      await page.waitForTimeout(450)
      await page.screenshot({path:out+'/'+name+'-'+label+'.jpg',type:'jpeg',quality:90})
    }
    const metrics={backend,errors}
    if(!touch){
      for(const [label,x,z,yaw] of [['west',-56,-120.75,-Math.PI/2],['east',64,-120.75,Math.PI/2],['left',-48,-65.8,-Math.PI/2],['right',59,-63.5,Math.PI/2],['santa',-51,-50,0],['francisco',59,-49,0]]){
        await place(x,z,yaw)
        await shot(label)
      }
      for(const phase of [4,0]){
        await page.locator('.lighting button').nth(phase).click()
        await page.waitForFunction(p=>Number(document.querySelector('.lighting').dataset.phase)===p,phase,{timeout:60000})
        await page.evaluate(()=>document.activeElement.blur())
        if(phase===4){
          await place(-49,-65.8,-Math.PI/2)
          await shot('arch-night')
          await place(63,-120.75,Math.PI/2)
          await shot('east-night')
        }
      }
    }
    if(!process.env.SHOTS){
      const dir=touch?-1:1
      const x0=touch?62:-54,x1=touch?-54:62
      await place(x0,-66,0)
      const cdp=await page.context().newCDPSession(page)
      const pad=touch?await page.locator('.pad').boundingBox():null
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const move=async(key,axis,sign,end)=>{
        if(touch){
          const thumb={x:pad.x+pad.width/2,y:pad.y+pad.height/2,id:1}
          await send('touchStart',thumb)
          await send('touchMove',{...thumb,[axis==='x'?'x':'y']:thumb[axis==='x'?'x':'y']+sign*62})
        }else{
          await page.keyboard.down('Shift')
          await page.keyboard.down(key)
        }
        await page.waitForFunction(([axis,sign,end])=>sign*(window.hook.player.feet[axis]-end)>=0,[axis,sign,end],{timeout:60000})
        if(touch)await send('touchEnd')
        else{await page.keyboard.up(key);await page.keyboard.up('Shift')}
        await page.waitForTimeout(400)
      }
      if(touch)await page.locator('.jump').tap()
      else await page.keyboard.press('Space')
      await page.waitForFunction(()=>window.hook.player.airborne,null,{timeout:2500})
      await move('w','z',-1,-119.4)
      if(touch)await page.locator('.explore').tap()
      else await page.keyboard.press('e')
      assert.match(await page.locator('.walk-hud output').textContent(),/Pasaje de la Catedral/)
      await shot('turn')
      await page.evaluate(()=>window.__aqpDebug.setPerf(true))
      await move('d','x',dir,x1-dir*1.25)
      await page.waitForFunction(()=>window.__aqpDebug.perf().drawCalls>0)
      metrics.lane=await page.evaluate(()=>window.__aqpDebug.perf())
      await page.evaluate(()=>window.__aqpDebug.setPerf(false))
      await move('s','z',1,-67.5)
      metrics.finish=await page.evaluate(()=>window.__aqpDebug.state().player)
      assert.ok(Math.abs(metrics.finish.x-x1)<2 && metrics.finish.z>-68)
    }
    writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
    console.log(name,metrics.finish,metrics.lane?.meanMs,errors)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();await server.close()}
