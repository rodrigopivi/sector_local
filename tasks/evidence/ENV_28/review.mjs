// From the project root: node tasks/evidence/ENV_28/review.mjs
// The development hook only places the starting camera for each shot or run.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdirSync,writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ENV_28/'+(process.env.RUN??'review')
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
      for(const [label,x,z,yaw] of [['francisco',62,-78,0],['cafe',-42,-120.6,0],['side',-54,-77,0],['wide',-56,-77,0],['west-gate',-57,-120.7,-Math.PI/2],['east-gate',66,-120.7,Math.PI/2],['west',-54.8,-107,0],['east',62.6,-109,0],['lane',-43,-120.6,-Math.PI/2],['reverse',39,-120.6,Math.PI/2],['gate',6,-121,Math.PI]]){
        await place(x,z,yaw)
        await shot(label)
      }
      await page.locator('.walk-toggle').click()
      await page.evaluate(()=>{window.__residentsLive=true})
      const shots=[['bench','sit',0,3.4,1.25,.35],['walker','walk',1,6,1.5,.7],['walker-side','walk',3,6,1.1,Math.PI/2],
        ['browser','browse',1,3.6,1.5,2.6],['nave','pray',0,3.2,1.65,.45],['nave-pews','sit',6,6,2.2,.9],
        ['face-hat','sit',4,1.7,1.25,.25],['face-long','sit',0,1.6,1.25,.15],['face-walker','walk',3,2.4,1.6,.25],['back-bun','walk',4,2.2,1.9,3.3]]
      for(const [label,role,nth,dist,h,ang] of shots){
        await page.evaluate(([role,nth,dist,h,ang])=>{
          const p=window.__residents.people.filter(p=>p.role===role)[nth],c=window.__camera,a=p.yaw+ang
          const t=dist<=2.5?(p.role==='sit'||p.role==='pray'?1.2:1.5):1
          c.position.set(p.x-Math.sin(a)*dist,p.y+h,p.z-Math.cos(a)*dist);c.lookAt(p.x,p.y+t,p.z);c.fov=dist<=2.5?26:40;c.updateProjectionMatrix()
        },[role,nth,dist,h,ang])
        await page.waitForTimeout(600)
        await page.screenshot({path:out+'/'+name+'-'+label+'.jpg',type:'jpeg',quality:86})
      }
      // Hold a fixed side camera while a customer walks along the curb.
      await page.evaluate(()=>{
        const p=window.__residents.people.find(p=>p.route==='passage'),c=window.__camera
        c.position.set(p.x+4,p.y+1.12,p.z-.65)
        c.lookAt(p.x,p.y+.95,p.z-.65)
        c.fov=34
        c.updateProjectionMatrix()
      })
      for(let i=0;i<6;i++){
        await page.waitForTimeout(120)
        await page.screenshot({path:out+'/'+name+'-step-'+i+'.jpg',type:'jpeg',quality:86})
      }
      await page.evaluate(()=>{window.__residentsLive=false;window.__camera.fov=56;window.__camera.updateProjectionMatrix()})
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
