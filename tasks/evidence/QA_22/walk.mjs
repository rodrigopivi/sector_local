import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/QA_22/views/'
// Prebundle the engine with its addons in one pass so the shadow
// node and renderer share the same Three.js shader stack.
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}
// Only cycle runs relocate a single parked bicycle to the approach.
// Physics, input, mounting and the street geometry are unchanged.
const cycle=tag.startsWith('cycle')
const d=tag.includes('north')?-1:1
const plugins=cycle?[{name:'crossing-fixture',enforce:'pre',transform(code,id){
 if(id.endsWith('/vehicles/parking.ts')){
  return code.replace("'plaza-east','main',40.7,11,0,", "'plaza-east','main',186.8,"+(-64.5-d*9)+","+(d===1?Math.PI:0)+",")
 }
}}]:[]
const dev=await createServer({root,plugins,optimizeDeps,cacheDir:resolve('qa-output/QA_22/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const desktop=tag.startsWith('desktop')
const browser=await chromium.launch({headless:!desktop,channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
import assert from 'node:assert/strict'
mkdirSync(dir,{recursive:true})
try{
 const {market,marketRoute}=await dev.ssrLoadModule('/src/mercaderes/route.ts')
 const touch=backend==='gl'
 const p=await browser.newPage(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}})
 const errors=[],runs=[]
 p.on('pageerror',e=>errors.push(String(e)))
 if(touch)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(dev.resolvedUrls.local[0]+'?play&walkAudit&quality=low')
 await p.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.residents==='ready',null,{timeout:180000})
 await p.evaluate(async()=>{window.hook=(await import('/src/debug/hooks.ts')).walkHook()})
 const renderer=await p.locator('canvas').getAttribute('data-backend')
 const device=await p.evaluate(async()=>{
  const a=await navigator.gpu?.requestAdapter(),i=a?.info
  return {vendor:i?.vendor,architecture:i?.architecture,fallback:i?.isFallbackAdapter,dpr:devicePixelRatio}
 })
 const cdp=await p.context().newCDPSession(p)
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 async function run(name,x,z,yaw,axis,target,d,timeout=7000){
  await p.evaluate(args=>{window.hook.place(...args);window.samples=[];window.intervals=[];const runId=window.runId=(window.runId||0)+1
   let last=-Infinity,prev
   function tick(t){
    if(window.runId!==runId)return
    if(prev)window.intervals.push(Math.round((t-prev)*10)/10)
    prev=t
    if(t-last>=250){
     const {x,y,z}=window.hook.player.feet,c=window.__camera.position
     window.samples.push([t,x,y,z,c.x,c.y,c.z].map(v=>+v.toFixed(3)))
     last=t
    }
    requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
  },[x,z,yaw])
  if(touch){
   const r=await p.locator('.pad').boundingBox(),c={x:r.x+r.width/2,y:r.y+r.height/2,id:1}
   await send('touchStart',c);await send('touchMove',{...c,y:c.y-67})
  }else{await p.keyboard.down('Shift');await p.keyboard.down('w')}
  const ok=await p.waitForFunction(([a,t,d])=>(window.hook.player.feet[a]-t)*d>=-.035,[axis,target,d],{timeout}).then(()=>true,()=>false)
  if(touch)await send('touchEnd')
  else{await p.keyboard.up('w');await p.keyboard.up('Shift')}
  await p.waitForTimeout(400)
  const result=await p.evaluate(()=>{window.runId++;return {end:window.hook.player.feet,samples:window.samples,intervals:window.intervals}})
  console.log(name,target,ok,result.end)
  runs.push({name,target,ok,...result})
  writeFileSync(dir+tag+'.json',JSON.stringify({renderer,device,touch,errors,runs}))
  if(timeout>10000)await p.screenshot({path:dir+tag+'-'+name+'.jpg'})
  return result.end
 }
 if(cycle){
  const z=-64.5-d*9
  await p.evaluate(z=>window.hook.place(186,z,0),z)
  if(touch)await p.locator('.walk-hud .explore').tap()
  else await p.keyboard.press('e')
  await p.waitForFunction(()=>window.hook.ride.state?.phase==='riding',null,{timeout:5000})
  if(touch){
   const r=await p.locator('.pad').boundingBox(),c={x:r.x+r.width/2,y:r.y+r.height/2,id:1}
   await send('touchStart',c);await send('touchMove',{...c,y:c.y-40})
  }else await p.keyboard.down('w')
  await p.waitForFunction(d=>(window.hook.ride.state.z+64.5)*d>=9,d,{timeout:10000})
  const end=await p.evaluate(()=>window.hook.ride.state)
  assert.ok(Math.abs(end.x-186.8)<.1)
  assert.deepEqual(errors,[])
  writeFileSync(dir+tag+'.json',JSON.stringify({renderer,touch,z,end,errors}))
 }else{
  if(desktop){
   if(tag==='desktop-profile'){
    await p.evaluate(()=>window.hook.place(63,-63.5,-Math.PI/2))
    await p.waitForTimeout(2500)
    await cdp.send('Profiler.enable')
    await cdp.send('Profiler.start')
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await p.waitForTimeout(1200)
    const {profile}=await cdp.send('Profiler.stop')
    const counts={}
    for(const n of profile.nodes){
     const key=n.callFrame.functionName||'(anonymous)'
     counts[key]=(counts[key]||0)+n.hitCount
    }
    writeFileSync(dir+tag+'.json',JSON.stringify(Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,30),null,1))
   }else{
   if(tag==='desktop-settled'||tag==='desktop-primed'){
    if(tag==='desktop-primed')await p.keyboard.press('F8')
    await p.evaluate(()=>window.hook.place(63,-63.5,-Math.PI/2))
    await p.waitForTimeout(2500)
   }
   await run('entry',63,-63.5,-Math.PI/2,'x',144,1,20000)
   await run('approach',510,-63.5,-Math.PI/2,'x',marketRoute.face-.32,1,15000)
   await run('turn',marketRoute.face-.32,-63.5,Math.PI/2,'x',523,-1,15000)
   }
  }else{
   const end=await run('east',63,-63.5,-Math.PI/2,'x',marketRoute.face-.32,1,130000)
   await run('west',end.x,-63.5,Math.PI/2,'x',65,-1,130000)
   for(const j of market.crossings.slice(0,3))for(const d of [-1,1])
    await run(d<0?j.north:j.south,j.x,j.z,d<0?0:Math.PI,'z',d<0?j.z0+.68:j.z1-.68,d)
   for(const c of market.corridors){
    const stop=await run('gallery '+c.x,c.x,c.z-2,Math.PI,'z',c.z-.8,1)
    assert.ok(stop.z<c.z-.32)
   }
   await run('south rail',70,53,-Math.PI/2,'x',73.3,1)
  }
  assert.deepEqual(errors,[])
 assert.ok(runs.every(r=>r.ok&&r.samples.every(s=>s.every(Number.isFinite)&&s[5]>s[2]+.15)))
 }
}finally{await browser.close();await dev.close()}
