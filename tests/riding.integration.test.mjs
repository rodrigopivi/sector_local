import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer as listen } from 'node:net'
import { chromium } from '../tools/chrome.mjs'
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
  if(EXTRA)await page.addInitScript(slowRide,EXTRA)
  await page.goto(`http://127.0.0.1:${port}/?play&walkAudit`)
  const playing=()=>page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000}).catch(async error=>{
    const seen=await page.evaluate(()=>JSON.stringify({walking:window.__aqpDebug?.state().walking,canvas:{...document.querySelector('canvas')?.dataset}}))
    throw new Error('the game did not start: '+seen+' '+errors.join(' | '),{cause:error})
  })
  await playing()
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
  return {page,errors,api,samples,bike,notice,playing}
}
const median=values=>{const s=[...values].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2}
// CORE_32. Milliseconds of busy work added to each ride frame, to prove that
// the cost check still fails when riding gets slower. Normally none.
const EXTRA=Number(process.env.AQP_RIDE_EXTRA_MS??0)
/** Keep the main thread busy inside the timed part of a ride frame, where the ride reads the reduced motion setting. */
function slowRide(extra){
  const own=Object.getOwnPropertyDescriptor(MediaQueryList.prototype,'matches').get
  let last
  Object.defineProperty(MediaQueryList.prototype,'matches',{get(){
    const now=document.timeline.currentTime
    if(last!==now && this.media.includes('reduced-motion') && window.__aqpDebug?.bikeState()){
      last=now
      const end=performance.now()+extra
      while(performance.now()<end);
    }
    return own.call(this)
  }})
}
const home=id=>parkedBlock(parkedBicycles.find(b=>b.id===id))

for(const webgl of [false,true]){
  test(`ride a parked bicycle with the keyboard on ${webgl?'WebGL 2':'the default renderer'}`,async t=>{
    const {page,errors,api,samples,bike,notice,playing}=await session(t,{webgl})
    const backend=(await api('state')).renderer.backend
    console.log('# backend',backend)
    if(webgl)assert.equal(backend,'WebGL 2')
    assert.equal((await api('go','bici')).placed,true)
    await page.waitForFunction(()=>document.querySelector('.walk-hud output').textContent.includes('Subir a la bicicleta'))
    assert.equal(await page.locator('.walk-hud .explore').textContent(),'Subir')
    await page.keyboard.press('KeyE')
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})
    // CORE_51. Getting on lasts 0.8 s, which a busy machine can spend before it answers. The page's own record misses nothing.
    let b=(await samples())[0]
    assert.equal(b.phase,'mounting','mounting '+JSON.stringify(b))
    const id=b.bike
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
    },[above,limit],{timeout:15000,polling:'raf'}).catch(async error=>{
      throw new Error('steering to '+limit+': '+JSON.stringify(await bike()),{cause:error})
    })
    await page.keyboard.down('KeyA');await heading(true,2.6);await page.keyboard.up('KeyA')
    assert.ok((await bike()).yaw-Math.PI/2>.4,'turned left '+(await bike()).yaw)
    await page.keyboard.down('KeyD');await heading(false,1.85);await page.keyboard.up('KeyD')
    await page.waitForTimeout(2200)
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
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(500)
    await page.keyboard.up('KeyW')
    const walked=(await api('state')).player
    assert.ok(Math.hypot(walked.x-after.x,walked.z-after.z)>.3,'walks after riding')
    // A teleport back to the stands: the second bicycle is still there.
    assert.equal((await api('go','bici')).placed,true)
    assert.ok(await page.evaluate(()=>window.__aqpDebug.mount()),'mount the next bicycle')
    assert.equal(await notice(),'','the debug mount clears the prompt too')
    // CORE_32. What a frame costs riding and on foot. Other programs change
    // the speed of the machine within seconds, so the two alternate in short
    // legs along the same walk. Each ride is compared with the legs on foot
    // just before and just after it, and the median of the rounds decides.
    // The camera moves in every leg. A burst of other work can still fall on
    // most of the rides, so a set over a limit is measured again on a fresh
    // page, three sets at most. A ride that is slow fails them all.
    const seated=()=>page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})
    // Get off as soon as the game allows. Waiting to see a speed of zero can
    // miss it: a held brake starts walking the bicycle back after 0.25 s.
    const stop=async()=>{
      await page.keyboard.down('KeyS')
      await page.waitForFunction(()=>window.__aqpDebug.dismount()==='ok',null,{timeout:8000,polling:'raf'})
      await page.keyboard.up('KeyS')
      await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:5000})
    }
    // Draws are the mean of all frames too. One frame says nothing: the far
    // shadow layers are drawn in every second and fourth (CORE_46).
    const measured=async move=>{
      await api('setPerf',false);await api('setPerf',true)
      await page.evaluate(()=>{
        const counts=window.__draws=[]
        const tick=()=>{if(window.__draws===counts){counts.push(window.__aqpDebug.perf().drawCalls);requestAnimationFrame(tick)}}
        requestAnimationFrame(tick)
      })
      await move()
      return page.evaluate(()=>{
        const counts=window.__draws
        window.__draws=undefined
        return {...window.__aqpDebug.perf(),drawCalls:counts.reduce((sum,n)=>sum+n,0)/counts.length}
      })
    }
    // Out 1.2 m and back, to end within reach of the bicycle. The page itself
    // presses the keys: on a busy machine a key released from here comes late,
    // and the walker is metres away by then.
    const onFoot=()=>measured(()=>page.evaluate(()=>new Promise((resolve,reject)=>{
      const press=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))
      const feet=()=>window.__aqpDebug.state().player,from=feet(),until=performance.now()+15000
      let back=false,nearest=Infinity
      press('keydown','KeyW')
      const step=()=>{
        const p=feet(),d=Math.hypot(p.x-from.x,p.z-from.z)
        if(performance.now()>until){press('keyup',back?'KeyS':'KeyW');reject(new Error('walked only '+d));return}
        if(!back && d>1.2){back=true;press('keyup','KeyW');press('keydown','KeyS')}
        else if(back && (d<.3 || d>nearest+.05)){press('keyup','KeyS');resolve();return}
        // Inertia carries the walker a little further out after the turn.
        if(back)nearest=d>1.2?Infinity:Math.min(nearest,d)
        requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })))
    const sets=[]
    for(let over=true;over && sets.length<3;){
      if(sets.length){
        await page.reload()
        await playing()
        // The city is still being filled in the first seconds of play.
        await page.waitForTimeout(8000)
        assert.equal((await api('go','bici')).placed,true)
        assert.ok(await api('mount'))
      }
      await seated()
      await page.keyboard.down('KeyW')
      await page.keyboard.down('KeyA');await heading(true,2.6);await page.keyboard.up('KeyA')
      await page.keyboard.down('KeyD');await heading(false,1.85);await page.keyboard.up('KeyD')
      await page.keyboard.up('KeyW')
      await stop()
      const rounds=[]
      for(let before=await onFoot();rounds.length<5;){
        // A passer-by or a bench can keep the walker from coming back. The
        // set ends there, and counts only with three rounds or more.
        if(!await api('mount'))break
        await seated()
        await page.keyboard.down('KeyW')
        await page.waitForTimeout(200)
        const riding=await measured(()=>page.waitForTimeout(1200))
        const speed=(await bike()).speed
        await page.keyboard.up('KeyW')
        await stop()
        const next=await onFoot()
        const foot=key=>(before[key]+next[key])/2
        assert.ok(Math.min(before.frames,riding.frames,next.frames)>10,'frames measured')
        rounds.push({cpu:riding.cpuMeanMs/foot('cpuMeanMs'),interval:riding.meanMs/foot('meanMs'),draws:riding.drawCalls-foot('drawCalls'),
          note:`${speed.toFixed(1)} m/s cpu ${foot('cpuMeanMs').toFixed(2)}>${riding.cpuMeanMs.toFixed(2)}`})
        before=next
      }
      const [cpu,interval,draws]=['cpu','interval','draws'].map(k=>rounds.length<3?Infinity:median(rounds.map(r=>r[k])))
      sets.push(`cpu x${cpu.toFixed(3)} interval x${interval.toFixed(3)} draws +${draws.toFixed(1)} (${rounds.map(r=>r.note+' x'+r.cpu.toFixed(2)).join(', ')})`)
      console.log('# riding against walking: '+sets.at(-1))
      // Measured: 0.98 to 1.18 times the walking cost (CORE_32). Seven bicycle
      // parts, each in the colour and shadow passes.
      over=cpu>1.25 || interval>1.1 || draws>40
      if(over && sets.length===3)assert.fail('a frame costs too much riding (limits: cpu x1.25, interval x1.1, draws +40), three sets: '+sets.join(' | '))
    }
    // A teleport while riding parks the bicycle and puts the rider on foot.
    // Beside the stands again if the last walk ended out of reach.
    if(!await api('mount')){
      await page.reload()
      await playing()
      assert.equal((await api('go','bici')).placed,true)
      assert.ok(await api('mount'),'mount before the teleport')
    }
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
  await page.locator('.walk-hud .pause').tap()
  await page.locator('.walk-pause .leave').tap()
  await page.waitForFunction(()=>!window.__aqpDebug.state().walking)
  assert.equal(await bike(),null)
  assert.equal(await page.evaluate(()=>document.body.classList.contains('riding')),false)
  assert.deepEqual(errors,[])
})
