// QA_21 bicycle acceptance rides, on both renderers.
//   node tasks/evidence/QA_21/rides.mjs [gpu|gl|both] [plaza|street|garden|all] [desktop]
// Chrome (headless unless desktop is specified) against the Vite dev server. The player is
// placed beside a parked bicycle (dev-only walk hook), gets on with E, and an
// in-page autopilot rides the planned route (routes.json, from plan.mjs) by
// pressing the same keys a player would: W, S, A, D and Shift, steering by
// pulse width. Every frame's bicycle state is recorded; stills are taken at
// the mount, at speed and during a lean. Results go to
// tasks/evidence/QA_21/veh04/.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const [which='both',only='all',mode]=process.argv.slice(2)
const desktop=mode==='desktop'
const dir=desktop?'tasks/evidence/QA_21/desktop/':'tasks/evidence/QA_21/veh04/'
mkdirSync(dir,{recursive:true})
const routes=JSON.parse(readFileSync('tasks/evidence/QA_21/routes.json','utf8'))
// Speed plan per route: the street has long straights for the sprint target.
const PLAN={plaza:{cruise:true},street:{sprint:true},garden:{cruise:true}}

const ssr=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent',cacheDir:resolve('qa-output/QA_21/vite-ssr')})
const {createTraversal,groundSampler}=await ssr.ssrLoadModule('/src/traversal.ts')
const {estimates}=await ssr.ssrLoadModule('/src/plaza.ts')
const {BICYCLE}=await ssr.ssrLoadModule('/src/vehicles/bicycle.ts')
await ssr.close()
const ground=groundSampler(estimates)
const BLOCKS=createTraversal(estimates.bays,estimates.floor).blocks

/** Tyre contacts on the walkable floor and outside every collider but the ridden bicycle's home. */
function audit(trace,home){
  const solids=BLOCKS.filter(b=>!(Math.abs(b.x-home.x)<1e-6 && Math.abs(b.z-home.z)<1e-6))
  let off=0,inside=0
  for(const s of trace){
    for(const sign of [-1,1]){
      const p={x:s.x-sign*Math.sin(s.yaw)*BICYCLE.wheelbase/2,z:s.z-sign*Math.cos(s.yaw)*BICYCLE.wheelbase/2}
      if(ground(p)===undefined)off++
      if(solids.some(b=>{
        if(s.y>=b.top)return false
        const dx=p.x-b.x,dz=p.z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c
        return Math.abs(u)<b.w-.01 && Math.abs(v)<b.d-.01
      }))inside++
    }
  }
  return {off,inside}
}

const dev=await createServer({cacheDir:resolve('qa-output/QA_21/vite'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',headless:!desktop,args:desktop?['--use-angle=metal']:['--enable-unsafe-swiftshader']})
const summary=[]
try{
  for(const backend of which==='both'?['gpu','gl']:[which])for(const [name,route] of Object.entries(routes)){
    if(only!=='all' && only!==name)continue
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e).slice(0,300)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    if(backend==='gl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.goto(dev.resolvedUrls.local[0]+'?play&walkAudit')
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:240000})
    const renderer=await page.evaluate(()=>window.__aqpDebug.state().renderer.backend)
    if(desktop){
      const device=await page.evaluate(async()=>{
        const canvas=document.querySelector('canvas')
        const gl=document.createElement('canvas').getContext('webgl2')
        const debug=gl?.getExtension('WEBGL_debug_renderer_info')
        const driver=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null
        const adapter=await navigator.gpu?.requestAdapter()
        const info=adapter?.info
        return {driver,adapter:info && {vendor:info.vendor,architecture:info.architecture,
          fallback:info.isFallbackAdapter},dpr:devicePixelRatio,
          paving:canvas.dataset.paving,viewport:[innerWidth,innerHeight],drawingBuffer:[canvas.width,canvas.height],
          visible:document.visibilityState}
      })
      writeFileSync(dir+backend+'-'+name+'-device.json',JSON.stringify({chrome:browser.version(),renderer,...device},null,2)+'\n')
      if(!device.driver || /SwiftShader|llvmpipe/i.test(device.driver) ||
        (backend==='gpu' && (renderer!=='WebGPU'||!device.adapter || device.adapter.fallback)))
        throw new Error('Expected hardware rendering, got '+JSON.stringify(device))
    }
    // Stand beside the bicycle, through the same placement the debug places use.
    await page.evaluate(async({x,z,yaw})=>{
      const {walkHook}=await import('/src/debug/hooks.ts')
      walkHook().place(x,z,yaw)
    },route.stand)
    await page.waitForTimeout(1500)
    await page.evaluate(()=>window.__aqpDebug.setPerf(true))
    await page.keyboard.press('KeyE')
    const bike=(await page.evaluate(()=>window.__aqpDebug.bikeState()))?.bike
    if(bike!==route.bike)throw new Error(`${name}: mounted ${bike}, expected ${route.bike}`)
    await page.waitForTimeout(350)
    await page.screenshot({path:`${dir}${backend}-${name}-mount.jpg`,quality:82})
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})

    // Autopilot, in the page so it acts every frame.
    await page.evaluate(({path,plan})=>{
      const keys=new Set()
      const key=(code,down)=>{
        if(down===keys.has(code))return
        if(down)keys.add(code);else keys.delete(code)
        window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true}))
      }
      const A={trace:[],done:false,stuck:0,recoveries:0,wp:1,lean:{v:0},top:{v:0},shot:null,t0:performance.now()}
      window.__auto=A
      let pwm=0,stuckFor=0,backing=0
      const tick=()=>{
        const s=window.__aqpDebug.bikeState()
        if(!s){A.done=true;return}
        const t=(performance.now()-A.t0)/1000
        A.trace.push({t:+t.toFixed(3),x:s.x,y:s.y,z:s.z,yaw:s.yaw,speed:s.speed,steer:s.steer,lean:s.lean,cadence:s.cadence,standing:s.standing,surface:s.surface,stopped:s.stopped})
        if(A.done){key('KeyW',false);key('ShiftLeft',false);key('KeyA',false);key('KeyD',false);key('KeyS',s.speed>.02);if(s.speed>.02)requestAnimationFrame(tick);return}
        // Next waypoint within reach: move on.
        while(A.wp<path.length-1 && Math.hypot(path[A.wp].x-s.x,path[A.wp].z-s.z)<2.2)A.wp++
        const w=path[A.wp]
        const last=A.wp===path.length-1
        if(last && Math.hypot(w.x-s.x,w.z-s.z)<1.5){A.done=true;A.end=t}
        const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw)
        // Pure pursuit on the path itself, not at the waypoint: waypoints are
        // up to 20 m apart and chasing them cuts the corners at speed.
        const a0=path[A.wp-1]||s,sx=w.x-a0.x,sz=w.z-a0.z,sl=Math.hypot(sx,sz)||1
        let u=Math.max(0,Math.min(1,((s.x-a0.x)*sx+(s.z-a0.z)*sz)/(sl*sl)))
        let left=3+.4*Math.max(0,s.speed),k=A.wp,px=a0.x+sx*u,pz=a0.z+sz*u
        for(;;){
          const q=path[k],d=Math.hypot(q.x-px,q.z-pz)
          if(d>=left||k===path.length-1){const f=d>left?left/d:1;px+=(q.x-px)*f;pz+=(q.z-pz)*f;break}
          left-=d;px=q.x;pz=q.z;k++
        }
        const dx=px-s.x,dz=pz-s.z
        const err=Math.atan2(dx*rx+dz*rz,dx*fx+dz*fz)
        // Stuck against something: walk the bicycle back with the brake, then go on.
        if(backing>0){
          backing--
          key('KeyW',false);key('ShiftLeft',false)
          // Back straight off the obstacle, then turn the bicycle on the spot
          // toward the route with a foot down.
          if(backing>30){key('KeyS',true);key('KeyA',false);key('KeyD',false)}
          else{key('KeyS',false);key('KeyA',err<0);key('KeyD',err>0)}
          requestAnimationFrame(tick);return
        }
        if(s.stopped && Math.abs(s.speed)<.05){stuckFor++}else stuckFor=0
        if(stuckFor>45){A.recoveries++;stuckFor=0;backing=70;A.stuck++}
        // Pace: slow for kerbs and sharp turns ahead, sprint on the street's straights.
        // VEH_03 speeds: cruise 8 m/s with W held, sprint 11 on the street.
        // Look ahead a braking distance (at about 4 m/s², gentler than the
        // brakes) for corners, kerbs and the end of the route.
        const turn=Math.abs(err)
        let target=plan.sprint?11:9
        const reach=Math.max(7,s.speed*s.speed/8+4)
        let along=Math.hypot(path[A.wp].x-s.x,path[A.wp].z-s.z),prev=s
        for(let k=A.wp;k<path.length && along<reach;k++){
          const p=path[k],q=path[k+1]
          if(p.kerb)target=Math.min(target,1.9+Math.sqrt(Math.max(0,along-2)*8))
          if(q){
            const a1=Math.atan2(p.x-prev.x,p.z-prev.z),a2=Math.atan2(q.x-p.x,q.z-p.z)
            const bend=Math.abs(Math.atan2(Math.sin(a2-a1),Math.cos(a2-a1)))
            const safe=bend>1.2?2.5:bend>.6?3.5:bend>.3?5.5:Infinity
            target=Math.min(target,safe+Math.sqrt(along*8))
            along+=Math.hypot(q.x-p.x,q.z-p.z)
          }else target=Math.min(target,Math.sqrt(Math.max(0,along-3)*8)+.5)
          prev=p
        }
        if(turn>.35)target=Math.min(target,3.2)
        if(turn>.8)target=1.6
        const sprint=plan.sprint && target>8.5 && turn<.15
        key('ShiftLeft',sprint)
        key('KeyW',s.speed<target)
        key('KeyS',s.speed>target+.6)
        // Steering by pulse width.
        const want=Math.max(-1,Math.min(1,err*2.2))
        pwm+=Math.abs(want)
        const on=pwm>=1
        if(on)pwm-=1
        key('KeyD',on && want>0)
        key('KeyA',on && want<0)
        if(s.speed>A.top.v)A.top={v:s.speed,t}
        if(Math.abs(s.lean)>Math.abs(A.lean.v))A.lean={v:s.lean,t}
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },{path:route.path,plan:PLAN[name]})

    // Wait for the end, taking stills at speed and in a lean.
    const limit=Date.now()+route.length/1.2*1000+30000
    let shotSpeed=false,shotLean=false,shotStreet=false,perfMid
    while(Date.now()<limit){
      await page.waitForTimeout(250)
      const a=await page.evaluate(()=>{const s=window.__aqpDebug.bikeState();return {done:window.__auto.done,z:s?.z,speed:s?.speed??0,lean:s?.lean??0,t:window.__auto.trace.length}})
      if(!shotSpeed && a.speed>(PLAN[name].sprint?9:7)){shotSpeed=true;await page.screenshot({path:`${dir}${backend}-${name}-speed.jpg`,quality:82});perfMid=await page.evaluate(()=>window.__aqpDebug.perf())}
      if(!shotLean && Math.abs(a.lean)>.18){shotLean=true;await page.screenshot({path:`${dir}${backend}-${name}-lean.jpg`,quality:82})}
      if(desktop && name==='street' && !shotStreet && a.z< -205 && a.speed>9){
        shotStreet=true
        await page.screenshot({path:dir+backend+'-street-sprint.jpg',quality:86})
      }
      if(a.done)break
    }
    const finished=await page.evaluate(()=>window.__auto.done)
    // Stop and get off.
    await page.waitForFunction(()=>Math.abs(window.__aqpDebug.bikeState()?.speed??0)<.05,null,{timeout:10000}).catch(()=>{})
    await page.evaluate(()=>{for(const c of ['KeyS','KeyW','KeyA','KeyD','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c}))})
    await page.waitForTimeout(600)
    const off=await page.evaluate(()=>window.__aqpDebug.dismount())
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:5000}).catch(()=>{})
    const perfEnd=await page.evaluate(()=>window.__aqpDebug.perf())
    const auto=await page.evaluate(()=>{const a=window.__auto;return {trace:a.trace,recoveries:a.recoveries,top:a.top,lean:a.lean,end:a.end,wp:a.wp}})
    const trace=auto.trace
    const {off:offFloor,inside}=audit(trace,route.home)
    const stops={}
    for(let i=1;i<trace.length;i++)if(trace[i].stopped && trace[i].stopped!==trace[i-1].stopped)stops[trace[i].stopped]=(stops[trace[i].stopped]??0)+1
    const frames=trace.slice(1).map((s,i)=>s.t-trace[i].t)
    const dist=trace.slice(1).reduce((d,s,i)=>d+Math.hypot(s.x-trace[i].x,s.z-trace[i].z),0)
    const result={route:name,label:route.label,backend:renderer,bike,finished,seconds:auto.end??null,distance:+dist.toFixed(1),planned:route.length,
      topSpeed:+auto.top.v.toFixed(2),topKmh:+(auto.top.v*3.6).toFixed(1),deepestLean:+auto.lean.v.toFixed(3),
      stops,recoveries:auto.recoveries,offFloorContacts:offFloor,contactsInColliders:inside,frames:trace.length,
      frameMeanMs:+(frames.reduce((a,b)=>a+b,0)/frames.length*1000).toFixed(2),
      perf:{atSpeed:perfMid&&{meanMs:+perfMid.meanMs.toFixed(2),p95Ms:+perfMid.p95Ms.toFixed(2),cpuMeanMs:+perfMid.cpuMeanMs.toFixed(2),drawCalls:perfMid.drawCalls,triangles:perfMid.triangles},
        end:{meanMs:+perfEnd.meanMs.toFixed(2),p95Ms:+perfEnd.p95Ms.toFixed(2),cpuMeanMs:+perfEnd.cpuMeanMs.toFixed(2),drawCalls:perfEnd.drawCalls}},
      dismount:off,errors}
    // Speed trace, thinned to 10 Hz.
    const csv=['t,x,z,yaw,speed_mps,kmh,lean,steer,cadence,standing,surface,stopped']
    let next=0
    for(const s of trace)if(s.t>=next){next+=.1;csv.push([s.t.toFixed(2),s.x.toFixed(2),s.z.toFixed(2),s.yaw.toFixed(3),s.speed.toFixed(3),(s.speed*3.6).toFixed(1),s.lean.toFixed(3),s.steer.toFixed(3),s.cadence.toFixed(0),s.standing?1:0,s.surface,s.stopped??''].join(','))}
    writeFileSync(`${dir}${backend}-${name}-trace.csv`,csv.join('\n')+'\n')
    writeFileSync(`${dir}${backend}-${name}.json`,JSON.stringify(result,null,1))
    console.log(JSON.stringify(result))
    summary.push(result)
    await page.close()
  }
}finally{
  await browser.close()
  await dev.close()
}
writeFileSync(`${dir}summary-${which}-${only}.json`,JSON.stringify(summary,null,1))
