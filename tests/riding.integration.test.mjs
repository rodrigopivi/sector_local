import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer as listen } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// CORE_13: riding a parked bicycle in the browser, on both renderers, with
// the keyboard and with touch. The debug API (development builds) reports
// the bicycle; the rider must stay on the walkable floor and out of colliders.
const root=new URL('../',import.meta.url).pathname
const ssr=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {collisionLayout,groundSampler}=await ssr.ssrLoadModule('/src/traversal.ts')
const {portalDimensions:LAYOUT}=await ssr.ssrLoadModule('/src/portalStairs.ts')
const {parkedBicycles,parkedBlock}=await ssr.ssrLoadModule('/src/vehicles/parking.ts')
const {BICYCLE}=await ssr.ssrLoadModule('/src/vehicles/bicycle.ts')
await ssr.close()
const {blocks:BLOCKS}=collisionLayout(LAYOUT.bays,LAYOUT.floor)
const ground=groundSampler()
const freePort=()=>new Promise((resolve,reject)=>{
  const s=listen().once('error',reject).listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>resolve(port))})
})
const inside=(p,b,margin=0)=>{
  const dx=p.x-b.x,dz=p.z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c
  return Math.abs(u)<b.w-margin && Math.abs(v)<b.d-margin
}
/** Tyre contacts of a bicycle state: never inside a collider, always on the floor. */
function checkRide(samples,skip){
  const solids=BLOCKS.filter(b=>!skip.some(k=>k.x===b.x && k.z===b.z))
  const problems=[]
  for(const s of samples){
    const f={x:s.x-Math.sin(s.yaw)*BICYCLE.wheelbase/2,z:s.z-Math.cos(s.yaw)*BICYCLE.wheelbase/2}
    const r={x:s.x+Math.sin(s.yaw)*BICYCLE.wheelbase/2,z:s.z+Math.cos(s.yaw)*BICYCLE.wheelbase/2}
    for(const p of [f,r]){
      const y=ground(p)
      if(y===undefined)problems.push(`off the floor at ${p.x.toFixed(2)},${p.z.toFixed(2)}`)
      const hit=solids.find(b=>s.y<b.top && inside(p,b,.01))
      if(hit)problems.push(`tyre inside a collider at ${p.x.toFixed(2)},${p.z.toFixed(2)}`)
    }
  }
  return problems
}

async function session(t,{webgl=false,touch=false}={}){
  const port=await freePort()
  const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
  await server.listen()
  t.after(()=>server.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const context=await browser.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'}:{viewport:{width:960,height:540}})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&walkAudit`)
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
  const api=(fn,arg)=>page.evaluate(([fn,arg])=>window.__aqpDebug[fn](arg),[fn,arg])
  // Record the bicycle every animation frame.
  await page.evaluate(()=>{
    window.__ride=[]
    const tick=()=>{const s=window.__aqpDebug?.bikeState();if(s)window.__ride.push(s);requestAnimationFrame(tick)}
    requestAnimationFrame(tick)
  })
  const samples=()=>page.evaluate(()=>window.__ride)
  const bike=()=>api('bikeState')
  const notice=()=>page.locator('.walk-hud output').innerText()
  return {page,errors,api,samples,bike,notice}
}
const home=id=>parkedBlock(parkedBicycles.find(b=>b.id===id))

for(const webgl of [false,true]){
  test(`ride a parked bicycle with the keyboard on ${webgl?'WebGL 2':'the default renderer'}`,async t=>{
    const {page,errors,api,samples,bike,notice}=await session(t,{webgl})
    const backend=(await api('state')).renderer.backend
    console.log('# backend',backend)
    if(webgl)assert.equal(backend,'WebGL 2')
    assert.equal((await api('go','bici')).placed,true)
    await page.waitForFunction(()=>document.querySelector('.walk-hud output').textContent.includes('Subir a la bicicleta'))
    assert.equal(await page.locator('.walk-hud .explore').textContent(),'Subir')
    await page.keyboard.press('KeyE')
    let b=await bike()
    assert.ok(b && b.phase==='mounting','mounting '+JSON.stringify(b))
    const id=b.bike
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})
    assert.equal(await page.evaluate(()=>document.body.classList.contains('riding')),true)
    assert.match(await page.locator('.walk-hud span').innerText(),/W pedalear/)
    assert.equal(await notice(),'','the get-on prompt clears')
    // Pedal off: swerve out round the parked bicycle ahead, then west along
    // the north walk inside the benches.
    await page.keyboard.down('KeyW')
    // Steer by heading, not by key-hold time: a fixed hold turns the faster
    // bicycle (VEH_03) a different amount with every frame pace (VEH_04).
    const heading=(above,limit)=>page.waitForFunction(([above,limit])=>{
      const yaw=window.__aqpDebug.bikeState().yaw
      return above?yaw>limit:yaw<limit
    },[above,limit],{timeout:5000,polling:'raf'})
    await page.keyboard.down('KeyA');await heading(true,2.6);await page.keyboard.up('KeyA')
    assert.ok((await bike()).yaw-Math.PI/2>.4,'turned left '+(await bike()).yaw)
    await page.keyboard.down('KeyD');await heading(false,1.85);await page.keyboard.up('KeyD')
    // Frame cost over the last stretch of the ride.
    await api('setPerf',false);await api('setPerf',true)
    await page.waitForTimeout(2200)
    const riding=await api('perf')
    b=await bike()
    b=await bike()
    assert.ok(b.speed>2.5,'speed '+b.speed)
    assert.ok(b.cadence>20,'cadence '+b.cadence)
    assert.ok(Math.abs(b.lean)<.1,'upright on the straight '+b.lean)
    // E while moving asks to stop first.
    await page.keyboard.press('KeyE')
    assert.match(await notice(),/Frena del todo/)
    assert.equal((await bike()).phase,'riding')
    await page.waitForTimeout(800)
    await page.keyboard.up('KeyW')
    // Brake to a stop with a foot down, then get off.
    await page.keyboard.down('KeyS')
    await page.waitForFunction(()=>Math.abs(window.__aqpDebug.bikeState().speed)<.05,null,{timeout:8000})
    await page.keyboard.up('KeyS')
    await page.waitForTimeout(500)
    await page.keyboard.press('KeyE')
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:5000})
    const after=(await api('state')).player
    const ride=await samples()
    assert.ok(ride.length>200,'frames recorded '+ride.length)
    const top=Math.max(...ride.map(s=>s.speed))
    // ANIM_10: no walkway cap for the player (it held 3.6 m/s on all paving).
    // VEH_03: the cruise target is 8 m/s (29 km/h), well above the walker's
    // run, and is reached along the north walk.
    assert.ok(top>7 && top<8.4,'cruise pace on the plaza paving '+top)
    assert.deepEqual(checkRide(ride,[home(id)]),[])
    // Standing on the floor beside the bicycle, outside every collider.
    const floor=ground(after)
    assert.ok(floor!==undefined && Math.abs(floor-after.y)<.05,'feet on the floor '+JSON.stringify(after))
    const last=ride.at(-1)
    assert.ok(Math.hypot(after.x-last.x,after.z-last.z)>.5,'stepped off to the side')
    assert.equal(await page.evaluate(()=>document.body.classList.contains('riding')),false)
    // Walking on down the same walk, for the frame cost comparison: the
    // camera moves every frame in both.
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(300)
    await api('setPerf',false);await api('setPerf',true)
    await page.waitForTimeout(2200)
    const walking=await api('perf')
    await page.keyboard.up('KeyW')
    const walked=(await api('state')).player
    assert.ok(Math.hypot(walked.x-after.x,walked.z-after.z)>.3,'walks after riding')
    // Frame time while riding stays within the walking budget (headless software rendering).
    console.log('# frame ms walking',walking.meanMs.toFixed(2),'riding',riding.meanMs.toFixed(2),'cpu',walking.cpuMeanMs.toFixed(2),riding.cpuMeanMs.toFixed(2),'draws',walking.drawCalls,riding.drawCalls)
    assert.ok(riding.cpuMeanMs<=walking.cpuMeanMs*1.3+1.5,'CPU per frame riding '+riding.cpuMeanMs+' vs '+walking.cpuMeanMs)
    assert.ok(riding.meanMs<=walking.meanMs*1.1,'frame interval riding '+riding.meanMs+' vs '+walking.meanMs)
    // Seven bicycle parts, each in the colour and shadow passes.
    assert.ok(riding.drawCalls<=walking.drawCalls+40,'draws riding '+riding.drawCalls+' vs '+walking.drawCalls)
    // A teleport while riding parks the bicycle and puts the rider on foot.
    assert.equal((await api('go','bici')).placed,true)
    assert.ok(await page.evaluate(()=>window.__aqpDebug.mount()),'mount the next bicycle')
    assert.equal(await notice(),'','the debug mount clears the prompt too')
    await page.waitForTimeout(300)
    assert.equal((await api('go','plaza')).placed,true)
    assert.equal(await bike(),null)
    const there=(await api('state')).player
    assert.ok(Math.abs(there.x-44)<1e-3 && Math.abs(there.z+440)<1e-3)
    assert.equal(await page.evaluate(()=>document.body.classList.contains('riding')),false)
    assert.deepEqual(errors,[])
  })
}

test('ride with touch and reduced motion: stick, brake button, Subir and Bajarse; pause freezes the ride; leaving Caminar parks the bicycle',async t=>{
  const {page,errors,api,bike}=await session(t,{webgl:true,touch:true})
  assert.equal((await api('go','bici')).placed,true)
  await page.waitForFunction(()=>document.querySelector('.walk-hud .explore').textContent==='Subir')
  const cdp=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const tapOn=async selector=>{
    const r=await page.locator(selector).boundingBox()
    const p={x:r.x+r.width/2,y:r.y+r.height/2,id:9}
    await send('touchStart',p);await page.waitForTimeout(60);await send('touchEnd')
  }
  await tapOn('.walk-hud .explore')
  await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})
  assert.equal(await page.locator('.walk-hud .brake').isVisible(),true)
  assert.equal(await page.locator('.walk-hud .jump').isVisible(),false)
  assert.equal(await page.locator('.walk-hud .explore').textContent(),'Bajarse')
  // Push the stick forward and a little right.
  const pad=await page.locator('.pad').boundingBox()
  const c={x:pad.x+pad.width/2,y:pad.y+pad.height/2,id:1}
  await send('touchStart',c)
  await send('touchMove',{...c,x:c.x+14,y:c.y-40})
  await page.waitForTimeout(2500)
  const b=await bike()
  assert.ok(b.speed>1.5,'pedalling '+b.speed)
  assert.ok(b.steer>0,'steering right '+b.steer)
  await send('touchEnd')
  // Pause holds the bicycle exactly where it is, and resuming holds no input.
  await page.locator('.walk-hud .pause').tap()
  const held=await bike()
  await page.waitForTimeout(600)
  assert.deepEqual(await bike(),held)
  await page.locator('.walk-pause').getByRole('button',{name:'Continuar'}).tap()
  await page.waitForFunction(()=>!document.querySelector('.walk-pause').open)
  // Hold the brake.
  const brake=await page.locator('.walk-hud .brake').boundingBox()
  const p={x:brake.x+brake.width/2,y:brake.y+brake.height/2,id:2}
  await send('touchStart',p)
  await page.waitForFunction(()=>Math.abs(window.__aqpDebug.bikeState().speed)<.05,null,{timeout:8000})
  await send('touchEnd')
  await page.waitForTimeout(500)
  await tapOn('.walk-hud .explore')
  await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:5000})
  assert.equal(await page.locator('.walk-hud .jump').isVisible(),true)
  // Leaving Caminar mid-ride parks the bicycle and restores the tour.
  assert.equal((await api('go','bici')).placed,true)
  assert.ok(await api('mount'))
  await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})
  await page.locator('.walk-toggle').tap()
  await page.waitForFunction(()=>!window.__aqpDebug.state().walking)
  assert.equal(await bike(),null)
  assert.equal(await page.evaluate(()=>document.body.classList.contains('riding')),false)
  assert.deepEqual(errors,[])
})
