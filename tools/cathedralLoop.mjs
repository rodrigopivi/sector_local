// QA_19 • Verify the Cathedral loop on the combined production build.
//
//   node tools/cathedralLoop.mjs [stage ...]
//
// Stages (default: build loops views compare):
//   build    Production builds of this checkout and of the pre-extension base
//            (BASE, default 3860d43) into OUT/dist and OUT/base.
//   loops    Continuous loops on OUT/dist with real keyboard or touch input.
//            Production has no development hooks. ?walkAudit publishes the feet
//            position on the Caminar button, which is the only thing read back.
//   views    The five REF_05 views at 1.65 m, dry Amanecer and wet Noche, on the
//            development server (window.__camera is development only).
//   hitch    The first framing of the closed rear gate on fresh pages.
//   compare  Bytes, frame times, draw calls and errors of both builds at the
//            spawn and in existing plaza, interior and rooftop tour views.
//
// Environment: OUT for results (default qa-output/QA_19; builds always go to
// qa-output/QA_19), BASE, LOOPS (comma list of
// input:renderer:quality:direction:pace, see DEFAULT_LOOPS), PACES, DIRECTIONS.
// Every stage runs in a child process because vite preview and build change
// NODE_ENV for the rest of the process.
//
// The route, the steering rules and the simulator are exported for
// tests/cathedralLoop.test.mjs, which drives the same plan through the real
// traversal at several frame rates without a browser.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Plaza metres. The street axes follow REF_05 and the ENV_24 straightened walls.
export const SPAWN=[0,35]
export const START=[-54,-66]
export const WEST_X=-54,EAST_X=62.4,LANE_Z=-120.6,FRONT_Z=-66
// West rail at Z −127 between the street walls (src/barriers.ts). The capsule
// stops 0.68 m short of the rail axis: half the weighted feet plus the radius.
export const RAIL_Z=-127,RAIL_STOP=RAIL_Z+.68
export const STREETS={west:{outer:-63.6,inner:-50},east:{outer:73.3,inner:58}}
// Cathedral door axes (local X −38, 0 and 38) 6 m outside and 6 m inside the
// façade, from the Cathedral frontage transform. The test checks them.
export const DOORS=[
  {local:38,out:[43.83,-65.32],in:[44.14,-77.31]},
  {local:0,out:[5.84,-66.30],in:[6.16,-78.30]},
  {local:-38,out:[-32.14,-67.29],in:[-31.83,-79.28]},
]
// The rear wall of the lane and the closed gate axis (src/passageLayout.ts).
export const GATE={x:6,rear:-116.5}

// REF_05 review views at 1.65 m above paving, position → target.
export const REF_VIEWS=[
  {name:'west',label:'West arrival',from:[-55,-107],to:[-55.6,-120.6]},
  {name:'lane',label:'Along the lane',from:[-43,-120.6],to:[15,-120.7]},
  {name:'dining',label:'Dining lane',from:[39,-120.7],to:[-5,-120.6]},
  {name:'east',label:'East arrival',from:[63,-109],to:[63.6,-120.7]},
  // The rear entrance stays closed (ENV_25 deferred). Look at the gate from
  // the lane, then back out from the threshold.
  {name:'gate',label:'Rear doorway',from:[6,-122.4],to:[6,-116.5]},
  {name:'gate-out',label:'Rear doorway, looking out',from:[6,-117.2],to:[6,-126]},
]

// Speeds from src/traversal.ts: walk 2.2, run 6.4 after 2 s, sprint 8 m/s.
export const PACES=['walk','run','sprint']
export const SPEED={walk:2.2,run:6.4,sprint:8}
export const TOUCH_WALK=SPEED.walk*28/32
// Joystick deflection in CSS pixels. Below 28.8 px the input stays a walk,
// beyond 55 px the outer ring sprints (src/walk.ts). A held partial walk
// scales the 2.2 m/s cruise by its deflection: 28 px gives 1.925 m/s.
export const STICK={walk:28,run:44,sprint:72}
const KEYS={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}

const go=(x,z,opt={})=>({op:'go',to:[x,z],...opt})
const explore=expect=>({op:'explore',expect})
// Push into a rail end or the gate with sprint and a jump, then come back.
const push=(label,keys,from,bound)=>({op:'push',label,keys,from,bound})

// Turn at a rear junction and test both ends of its rail, head on and into the corner.
function rails(side){
  if(side==='east')return [go(EAST_X,-135,{stop:true}),explore('Calle San Francisco'),go(EAST_X,LANE_Z,{stop:true})]
  const {outer,inner}=STREETS[side]
  const out=Math.sign(outer)>0?'d':'a',inn=out==='d'?'a':'d'
  // Approach from the roadway outside the inward-folded leaves. Aim the
  // diagonal at the actual rail end, clear of the shop wall at z = -125.
  const z=-123.4,sign=Math.sign(outer),axis=side==='west'?WEST_X:EAST_X
  const ox=outer-sign*.85,ix=inner+sign*.85
  return [
    push(side+'-outer','w',[ox,z],{zMin:RAIL_STOP}),
    push(side+'-outer-corner','w'+out,[outer-sign*3.8,z],{zMin:RAIL_STOP}),
    push(side+'-inner','w',[ix,z],{zMin:RAIL_STOP}),
    push(side+'-inner-corner','w'+inn,[inner+sign*3.8,z],{zMin:RAIL_STOP}),
    go(axis,LANE_Z,{stop:true}),
  ]
}
function doors(order){
  // Both transverse arches are gated. Turn around each front pier on
  // the plaza side and enter through the matching gap in the front fence.
  const street=d=>d.local>0?EAST_X:WEST_X
  const first=order[0],last=order.at(-1)
  return [
    go(street(first),-51),go(first.out[0],-51,{stop:true}),
    ...order.flatMap(d=>[go(...d.out),go(...d.in,{stop:true}),explore('Nave'),go(...d.out)]),
    go(last.out[0],-51),go(street(last),-51,{stop:true}),
  ]
}
const lane=x=>[
  go(GATE.x,LANE_Z,{stop:true}),explore('Pasaje de la Catedral'),
  push('gate','s',[GATE.x,-119.6],{zMax:GATE.rear-.32}),
  {op:'pause',keys:x>0?'d':'a'},
  {op:'orbit'},
  go(x,LANE_Z,{jumpAt:9}),
]

// One complete loop from START and back. 'west' takes Santa Catalina first,
// 'east' takes the front of the Cathedral first and returns down Santa Catalina.
export function loop(direction){
  const byDoors=[...DOORS]
  if(direction==='west')return [
    explore('Plaza de Armas'),
    go(WEST_X,-95,{stop:true}),explore('Calle Santa Catalina'),
    go(WEST_X,-117,{jumpAt:3}),go(WEST_X,LANE_Z,{stop:true}),
    ...rails('west'),
    go(-43,LANE_Z),...lane(EAST_X),
    go(EAST_X,LANE_Z,{stop:true}),...rails('east'),
    go(EAST_X,-95,{stop:true}),explore('Calle San Francisco'),
    go(EAST_X,-69,{jumpAt:3}),go(EAST_X,FRONT_Z),
    ...doors(byDoors),
    go(...START,{stop:true}),explore('Plaza de Armas'),
  ]
  return [
    explore('Plaza de Armas'),
    ...doors(byDoors.reverse()),
    go(EAST_X,FRONT_Z),go(EAST_X,-95,{stop:true}),explore('Calle San Francisco'),
    go(EAST_X,-117,{jumpAt:3}),go(EAST_X,LANE_Z,{stop:true}),
    ...rails('east'),
    go(52,LANE_Z),...lane(WEST_X),
    go(WEST_X,LANE_Z,{stop:true}),...rails('west'),
    go(WEST_X,-95,{stop:true}),explore('Calle Santa Catalina'),
    go(WEST_X,-69,{jumpAt:3}),go(...START,{stop:true}),explore('Plaza de Armas'),
  ]
}
// Production cannot place the player, so the first loop walks in from the spawn.
export const ACCESS=[go(-52,SPAWN[1]),go(...START,{stop:true})]

// After a dash the player may have slid along the shop wall behind the
// terrace tables. Retrace the slide along the wall, then step back.
export function recovery(feet,from){
  if(Math.abs(feet.x-from[0])<1.5)return [from]
  return [[from[0],feet.z],from]
}

// Keyboard steering with fixed yaw 0: W is −Z and D is +X. The major axis key
// always holds. The minor key corrects drift with hysteresis. A walk releases
// every key briefly before the automatic run would start after 2 s.
export function steer(state,feet,target,{input,pace,now}){
  const dx=target[0]-feet.x,dz=target[1]-feet.z
  if(input==='touch'){
    const d=Math.hypot(dx,dz)||1,r=STICK[pace]
    return {stick:[dx/d*r,dz/d*r]}
  }
  const keys=new Set()
  const major=Math.abs(dx)>=Math.abs(dz)?'x':'z'
  const minor=major==='x'?dz:dx
  if(major==='x')keys.add(dx>0?'d':'a');else keys.add(dz>0?'s':'w')
  if(Math.abs(minor)>.35)state.correct=true
  else if(Math.abs(minor)<.08)state.correct=false
  if(state.correct)keys.add(major==='x'?(dz>0?'s':'w'):(dx>0?'d':'a'))
  if(pace==='sprint')keys.add('shift')
  if(pace==='walk'){
    state.since??=now
    if(now-state.since>1.6){state.since=undefined;return {keys:new Set()}}
  }
  return {keys}
}
// The input vector a command produces, as src/walk.ts derives it at yaw 0.
export function wish(cmd){
  if(cmd.stick){
    const [x,y]=cmd.stick,d=Math.hypot(x,y),scale=Math.max(32,d)
    return {x:x/scale,z:y/scale,sprint:d>55}
  }
  let x=0,z=0
  for(const k of cmd.keys)if(KEYS[k]){x+=KEYS[k][0];z+=KEYS[k][1]}
  return {x,z,sprint:cmd.keys.has('shift')}
}
export function keysCommand(keys,pace){
  const set=new Set(keys.split(''))
  if(pace==='sprint')set.add('shift')
  return {keys:set}
}
export function keysVector(keys){return wish({keys:new Set(keys.split(''))})}

// Drive a plan through a traversal without a browser. The controller samples
// every `tick` seconds like the browser runner; physics steps at `hz`.
export function simulate(player,plan,{input='keyboard',pace='run',hz=60,tick=.04,announce=()=>''}={}){
  const log=[],state={}
  let t=0,cmd={keys:new Set()},speedSamples=[]
  const dt=1/hz
  function advance(seconds,jump=false){
    const w=wish(cmd)
    let first=jump
    for(let left=seconds;left>1e-9;left-=dt){
      const before={x:player.feet.x,z:player.feet.z}
      player.step(Math.min(dt,left),w.x,w.z,w.sprint,first)
      first=false
      t+=Math.min(dt,left)
      speedSamples.push(Math.hypot(player.feet.x-before.x,player.feet.z-before.z)/Math.min(dt,left))
    }
  }
  const at=()=>({x:player.feet.x,y:player.feet.y,z:player.feet.z})
  for(let i=0;i<plan.length;i++){
    const step=plan[i]
    if(step.op==='go'){
      const tol=step.stop?.4:1.1
      let jumped=step.jumpAt===undefined,peak=-Infinity,ground=player.feet.y,limit=t+240
      speedSamples=[]
      while(Math.hypot(step.to[0]-player.feet.x,step.to[1]-player.feet.z)>tol){
        if(t>limit)throw new Error('stuck before '+step.to+' at '+JSON.stringify(at()))
        cmd=steer(state,player.feet,step.to,{input,pace,now:t})
        const d=Math.hypot(step.to[0]-player.feet.x,step.to[1]-player.feet.z)
        const jump=!jumped && d<step.jumpAt
        if(jump){jumped=true;ground=player.feet.y}
        advance(tick,jump)
        if(jumped && step.jumpAt!==undefined)peak=Math.max(peak,player.feet.y-ground)
      }
      if(step.stop){cmd={keys:new Set()};advance(.5);steerTo(player,step.to)}
      log.push({op:'go',to:step.to,feet:at(),pace:player.pace,jump:step.jumpAt!==undefined?peak:undefined,
        speed:speedSamples.length?speedSamples.toSorted((a,b)=>a-b)[Math.floor(speedSamples.length*.9)]:0})
    }else if(step.op==='explore'){
      log.push({op:'explore',expect:step.expect,text:announce(player.feet),feet:at()})
    }else if(step.op==='push'){
      const back=steerTo(player,step.from)
      let worst={x:player.feet.x,z:player.feet.z},peak=-Infinity,ground=player.feet.y
      cmd=keysCommand(step.keys,'sprint')
      for(let k=0;k<30;k++){
        advance(tick,k===6)
        peak=Math.max(peak,player.feet.y-ground)
        if(step.bound.zMin!==undefined && player.feet.z<worst.z)worst={...at()}
        if(step.bound.zMax!==undefined && player.feet.z>worst.z)worst={...at()}
      }
      cmd={keys:new Set()};advance(.4)
      const after=at()
      log.push({op:'push',label:step.label,worst,jump:peak,bound:step.bound,feet:after,reached:back,recovered:steerTo(player,step.from)})
    }else if(step.op==='pause'||step.op==='orbit'){
      log.push({op:step.op,feet:at()})
    }
  }
  return {log,seconds:t}
  // Walk back to a push origin, then stand still.
  function steerTo(p,to){
    const s={},limit=t+90
    for(const point of recovery(p.feet,to)){
      while(Math.hypot(point[0]-p.feet.x,point[1]-p.feet.z)>.3 && t<limit){
        cmd=steer(s,p.feet,point,{input,pace:'walk',now:t})
        advance(tick)
      }
    }
    cmd={keys:new Set()};advance(.4)
    return Math.hypot(to[0]-p.feet.x,to[1]-p.feet.z)<=.3
  }
}

// ——— Browser stages ———————————————————————————————————————————————————————

const root=fileURLToPath(new URL('../',import.meta.url))
const OUT=root+(process.env.OUT??'qa-output/QA_19')+'/'
const BASE=process.env.BASE??'3860d43'
// Keep builds separate from OUT. SF_QA uses its own snapshots for QA_20.
const BUILDS=root+(process.env.SF_QA==='1'?'qa-output/QA_20/':'qa-output/QA_19/')
// input:renderer:quality:direction:pace. Touch runs emulated on WebGL 2 at
// 844 × 390 with reduced motion, as in ENV_24 and ENV_27.
export const DEFAULT_LOOPS=[
  ...['west','east'].flatMap(d=>PACES.map(p=>'keyboard:webgpu:high:'+d+':'+p)),
  ...['west','east'].flatMap(d=>PACES.map(p=>'touch:webgl2:low:'+d+':'+p)),
  'keyboard:webgl2:high:west:sprint','touch:webgpu:low:east:sprint',
]

function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      if(fn)proto[key]=function(...args){draws++;return fn.apply(this,args)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.qaFrames=[]
  window.requestAnimationFrame=cb=>raf(time=>{
    const start=performance.now(),before=draws
    cb(time)
    if(draws>before)window.qaFrames.push([time,draws-before,performance.now()-start])
  })
  window.qaFeet=()=>{const f=document.querySelector('.walk-toggle')?.dataset.feet;return f?JSON.parse(f):null}
  // The game advances on the requestAnimationFrame timestamp. Timestamp
  // each position on that same timeline. Mutation delivery can lag behind
  // the simulation by a whole render, particularly during shader compilation.
  window.qaTrack=[]
  new MutationObserver(list=>{
    for(const m of list){
      const f=m.target.dataset.feet
      if(f)window.qaTrack.push([document.timeline.currentTime/1000,...JSON.parse(f)])
    }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-feet']})
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const median=v=>v.length?v.toSorted((a,b)=>a-b)[Math.floor(v.length/2)]:null
const p95=v=>v.length?v.toSorted((a,b)=>a-b)[Math.ceil(.95*v.length)-1]:null
const round=(v,n=2)=>v==null?v:+v.toFixed(n)
export function frameStats(frames){
  const gaps=frames.slice(1).map((f,i)=>f[0]-frames[i][0])
  return {frames:frames.length,frameMedianMs:round(median(gaps)),frameP95Ms:round(p95(gaps)),frameMaxMs:round(gaps.length?Math.max(...gaps):null),
    cpuMaxMs:round(frames.length?Math.max(...frames.map(f=>f[2])):null),
    drawsMedian:median(frames.map(f=>f[1])),drawsMax:frames.length?Math.max(...frames.map(f=>f[1])):null,
    cpuMedianMs:round(median(frames.map(f=>f[2]))),cpuP95Ms:round(p95(frames.map(f=>f[2])))}
}
async function hardware(page){
  return page.evaluate(async()=>{
    const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const adapter=await navigator.gpu?.requestAdapter?.().catch(()=>null)
    return {webgl:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
      webgpu:adapter?{vendor:adapter.info?.vendor,architecture:adapter.info?.architecture,description:adapter.info?.description,fallback:adapter.info?.isFallbackAdapter??adapter.isFallbackAdapter}:null}
  })
}
export {launch,serve,openPage,instrument}
async function launch(){
  const {chromium}=await import('playwright-core')
  return chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
}
async function openPage(browser,{touch,fallback,url,errors}){
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'}
    :{viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:'no-preference'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(instrument,fallback)
  await page.goto(url)
  await page.waitForSelector('canvas[data-backend]',{timeout:180000})
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
  return page
}
async function serve(dir){
  const {preview}=await import('vite')
  const server=await preview({root,logLevel:'silent',build:{outDir:dir},preview:{host:'127.0.0.1',port:0}})
  return {server,url:'http://127.0.0.1:'+server.httpServer.address().port+'/'}
}

function build(){
  const env={...process.env};delete env.NODE_ENV
  const vite=root+'node_modules/vite/bin/vite.js'
  const src=BUILDS+'base-src'
  rmSync(src,{recursive:true,force:true});mkdirSync(src,{recursive:true})
  execFileSync('sh',['-c','git archive "$1" | tar -x -C "$2"','sh',BASE,src],{cwd:root})
  symlinkSync(root+'node_modules',src+'/node_modules')
  for(const [dir,out] of [[root,BUILDS+'dist'],[src,BUILDS+'base']])
    execFileSync(process.execPath,[vite,'build','--outDir',out,'--emptyOutDir','--logLevel','error'],{cwd:dir,env,stdio:'inherit'})
  const commit=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root}).toString().trim()
  const dirty=execFileSync('git',['status','--porcelain','--','src','index.html','public'],{cwd:root}).toString().trim()!==''
  writeFileSync(BUILDS+'build.json',JSON.stringify({branch:commit,base:BASE,sourceChanges:dirty,bytes:{branch:bytes(BUILDS+'dist'),base:bytes(BUILDS+'base')}},null,2)+'\n')
}
function bytes(dir){
  let total=0
  const walk=d=>{for(const f of readdirSync(d)){const p=d+'/'+f;statSync(p).isDirectory()?walk(p):total+=statSync(p).size}}
  walk(dir)
  const entry=readdirSync(dir+'/assets').find(f=>/^index-.*\.js$/.test(f))
  const js=readdirSync(dir+'/assets').filter(f=>f.endsWith('.js')).reduce((n,f)=>n+statSync(dir+'/assets/'+f).size,0)
  return {total,entryJs:statSync(dir+'/assets/'+entry).size,allJs:js}
}

// Real input on the production build. Keyboard runs keep the camera yaw at 0.
export async function runLoop(browser,url,spec,route,output=OUT){
  const [input,renderer,quality,direction,pace]=spec.split(':')
  const touch=input==='touch',errors=[],events=[],samples=[]
  const page=await openPage(browser,{touch,fallback:renderer==='webgl2',url:url+'?play&walkAudit&quality='+quality,errors})
  const backend=await page.locator('canvas').getAttribute('data-backend')
  if(backend!==(renderer==='webgl2'?'WebGL 2':'WebGPU'))throw new Error(spec+' started '+backend)
  const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const cdp=touch?await page.context().newCDPSession(page):null
  const box=async sel=>{const b=await page.locator(sel).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}}
  const pad=touch?await box('.pad'):null
  const held=new Set()
  let stick=null,extra=[]
  const t0=Date.now()
  const now=()=>(Date.now()-t0)/1000
  const feet=async()=>{const f=await page.evaluate(()=>window.qaFeet());const p={x:f[0],y:f[1],z:f[2],t:now()};samples.push(p);return p}
  const touches=()=>[...(stick?[{x:stick.x,y:stick.y,id:1}]:[]),...extra]
  async function touchSend(type){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:touches()})}
  const keyName={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',shift:'ShiftLeft'}
  async function apply(cmd){
    if(touch){
      const next=cmd.stick?{x:pad.x+cmd.stick[0],y:pad.y+cmd.stick[1]}:null
      if(next && !stick){
        // Press inside the joystick first. A sprint deflection lies outside it.
        stick={x:pad.x,y:pad.y};await touchSend('touchStart')
        stick=next;await touchSend('touchMove')
      }
      else if(next){stick=next;await touchSend('touchMove')}
      else if(stick){stick=null;extra.length?await touchSend('touchMove'):await touchSend('touchEnd')}
      return
    }
    const keys=cmd.keys??new Set()
    for(const k of [...held])if(!keys.has(k)){await page.keyboard.up(keyName[k]);held.delete(k)}
    for(const k of keys)if(!held.has(k)){await page.keyboard.down(keyName[k]);held.add(k)}
  }
  const idle=()=>apply(touch?{}:{keys:new Set()})
  // A button press alongside any held joystick finger, as a second touch.
  async function press(selector,key){
    if(!touch){await page.keyboard.press(key);return}
    const b=await box(selector)
    extra=[{x:b.x,y:b.y,id:2}]
    await touchSend(stick?'touchMove':'touchStart')
    await sleep(70)
    extra=[]
    stick?await touchSend('touchMove'):await touchSend('touchEnd')
  }
  async function still(ms=400){await idle();await sleep(ms)}
  async function hud(){await sleep(150);return page.locator('.walk-hud output').textContent()}
  // One steering state for the whole run, so a keyboard walk keeps lifting
  // the keys every 1.6 s across waypoints.
  const state={}
  async function goTo(to,{stop,jumpAt,tol,speed=pace}={}){
    const start=now()
    await page.evaluate(()=>{window.qaTrack=[]})
    tol??=1.1
    let jumped=jumpAt===undefined,ground=0,peak=-Infinity,f=await feet()
    let nearest=Infinity,lastProgress=start
    while(Math.hypot(to[0]-f.x,to[1]-f.z)>tol){
      const remaining=Math.hypot(to[0]-f.x,to[1]-f.z)
      if(remaining<nearest-.1){nearest=remaining;lastProgress=now()}
      if(now()-lastProgress>12 || now()-start>300)throw new Error(spec+' stuck before '+to+' at '+JSON.stringify(f))
      await apply(steer(state,f,to,{input,pace:speed,now:now()}))
      if(!jumped && Math.hypot(to[0]-f.x,to[1]-f.z)<jumpAt){jumped=true;ground=f.y;await press('.jump','Space')}
      await sleep(40)
      f=await feet()
      if(jumpAt!==undefined && jumped)peak=Math.max(peak,f.y-ground)
    }
    // Snapshot this leg before the recursive braking correction resets qaTrack.
    const track=await page.evaluate(()=>window.qaTrack)
    // Settle, then finish a stop at walking pace so the braking overshoot of
    // a run or sprint does not matter.
    if(stop){await still(500);if(speed!=='walk')await goTo(to,{tol:.35,speed:'walk'});await still(400)}
    // Ground speed over 0.5 s windows of simulation time.
    const speeds=[]
    for(let i=0,j=0;i<track.length;i++){
      while(j<track.length && track[j][0]-track[i][0]<.5)j++
      if(j===track.length)break
      const a=track[i],b=track[j]
      speeds.push(Math.hypot(b[1]-a[1],b[3]-a[3])/(b[0]-a[0]))
    }
    return {seconds:round(now()-start),speedMax:round(speeds.length?Math.max(...speeds):0),jump:jumpAt!==undefined?round(peak):undefined,feet:await feet()}
  }
  // Dash into a rail end or the gate with sprint and a jump, then recover.
  async function pushInto(step){
    await goTo(step.from,{tol:.35,speed:'walk'})
    const cmd=touch?{stick:(()=>{const v=keysVector(step.keys),d=Math.hypot(v.x,v.z);return [v.x/d*STICK.sprint,v.z/d*STICK.sprint]})()}:keysCommand(step.keys,'sprint')
    let worst=await feet(),peak=-Infinity
    const ground=worst.y,start=now()
    await apply(cmd)
    let jumped=false
    while(now()-start<1.4){
      await sleep(40)
      if(!jumped && now()-start>.25){jumped=true;await press('.jump','Space')}
      const f=await feet()
      peak=Math.max(peak,f.y-ground)
      if(step.bound.zMin!==undefined && f.z<worst.z)worst=f
      if(step.bound.zMax!==undefined && f.z>worst.z)worst=f
    }
    await still(400)
    await still(300)
    let back
    for(const point of recovery(await feet(),step.from))back=await goTo(point,{tol:.35,speed:'walk'})
    // Require contact. Stopping short against unrelated geometry is a failure.
    const [side,end]=step.label.split('-')
    const targetX=step.label==='gate'?GATE.x:STREETS[side][end]
    const held=Math.abs(worst.z-(step.bound.zMin??step.bound.zMax))<=.02 && Math.abs(worst.x-targetX)<1.6
    return {label:step.label,worst:{x:round(worst.x),z:round(worst.z)},jump:round(peak),held,recovered:Math.hypot(back.feet.x-step.from[0],back.feet.z-step.from[1])<.5}
  }
  async function pauseCheck(keys){
    const cmd=touch?{stick:(()=>{const v=keysVector(keys);return [v.x*STICK.run,v.z*STICK.run]})()}:{keys:new Set(keys)}
    const origin=await feet()
    await apply(cmd)
    await sleep(700)
    const moving=await feet()
    if(touch){await apply({});await press('.pause')}else await page.keyboard.press('KeyP')
    await sleep(200)
    const open=await page.evaluate(()=>document.querySelector('.walk-pause').open)
    const a=await feet();await sleep(1200);const b=await feet()
    if(touch)await page.locator('.walk-pause button').tap();else await page.keyboard.press('KeyP')
    await sleep(300)
    const closed=await page.evaluate(()=>!document.querySelector('.walk-pause').open)
    const c=await feet();await sleep(500);const d=await feet()
    await idle();await sleep(100)
    await apply(cmd);await sleep(500);const e=await feet();await still()
    return {movingBefore:round(Math.hypot(moving.x-origin.x,moving.z-origin.z)),open,frozen:a.x===b.x&&a.z===b.z,closed,
      heldAfterResume:round(Math.hypot(d.x-c.x,d.z-c.z)),movesAfterRepress:round(Math.hypot(e.x-d.x,e.z-d.z))}
  }
  // Orbit the camera 150 px, check the new heading of forward input, then orbit back.
  async function orbitCheck(){
    const forward=async()=>{
      const a=await feet()
      await apply(touch?{stick:[0,-STICK.walk]}:{keys:new Set(['w'])})
      await sleep(600);await still(300)
      const b=await feet()
      // Back up the same way, so repeated probes stay clear of the tables.
      // Input is camera relative, so this also works while the view is turned.
      await apply(touch?{stick:[0,STICK.walk]}:{keys:new Set(['s'])})
      await sleep(600);await still(300)
      return Math.atan2(b.x-a.x,-(b.z-a.z))
    }
    const drag=async dx=>{
      const vw=page.viewportSize(),x=vw.width*.55,y=vw.height*.3
      if(touch){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:3}]})
        for(let i=1;i<=10;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/10,y,id:3}]});await sleep(16)}
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await page.mouse.move(x,y);await page.mouse.down()
        for(let i=1;i<=10;i++){await page.mouse.move(x+dx*i/10,y);await sleep(16)}
        await page.mouse.up()
      }
      await sleep(250)
    }
    const before=await forward()
    await drag(150)
    const turned=await forward()
    await drag(-150)
    const after=await forward()
    const shot=output+'loops/'+spec.replaceAll(':','-')+'-orbit.jpg'
    return {before:round(before),turned:round(turned),after:round(after),expectedTurn:.75,pointerLocked:await page.evaluate(()=>!!document.pointerLockElement),shot}
  }
  const frames=async label=>{const f=await page.evaluate(()=>{const v=window.qaFrames;window.qaFrames=[];return v});events.push({op:'frames',label,...frameStats(f)})}
  try{
    await page.evaluate(()=>document.activeElement?.blur())
    await page.evaluate(()=>{window.qaFrames=[]})
    events.push({op:'start',feet:await feet()})
    const plan=route??[...ACCESS,...loop(direction)]
    let segment=0
    for(const step of plan){
      if(step.op==='go'){
        const r=await goTo(step.to,step)
        events.push({op:'go',to:step.to,...r})
        if(++segment%6===0)await frames('route')
      }else if(step.op==='explore'){
        await still(200)
        await press('.explore','KeyE')
        const text=await hud()
        events.push({op:'explore',expect:step.expect,text,ok:text.includes(step.expect),feet:await feet()})
      }else if(step.op==='push')events.push({op:'push',...await pushInto(step)})
      else if(step.op==='pause')events.push({op:'pause',...await pauseCheck(step.keys)})
      else if(step.op==='orbit'){
        const r=await orbitCheck()
        await page.screenshot({path:r.shot,type:'jpeg',quality:80})
        events.push({op:'orbit',...r,shot:r.shot.slice(root.length)})
      }
    }
    await frames('route')
    await page.screenshot({path:output+'loops/'+spec.replaceAll(':','-')+'-end.jpg',type:'jpeg',quality:80})
    // Recovery: a lost window focus releases held input, then leaving and
    // re-entering Caminar restarts at the spawn.
    await apply(touch?{stick:[0,STICK.sprint]}:keysCommand('s','sprint'))
    await sleep(600)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await sleep(350)
    const a=await feet();await sleep(500);const b=await feet()
    await idle()
    events.push({op:'blur',stoppedWhileHeld:a.x===b.x&&a.z===b.z})
    if(touch){await page.locator('.walk-toggle').tap();await sleep(400);await page.locator('.walk-toggle').tap()}
    else{await page.keyboard.press('Escape');await sleep(400);await page.locator('.walk-toggle').click()}
    await sleep(600)
    const spawn=await feet()
    events.push({op:'respawn',feet:{x:round(spawn.x),z:round(spawn.z)},ok:Math.hypot(spawn.x-SPAWN[0],spawn.z-SPAWN[1])<.5})
  }catch(error){
    events.push({op:'error',message:String(error.message??error)})
    await page.screenshot({path:output+'loops/'+spec.replaceAll(':','-')+'-failure.jpg',type:'jpeg',quality:80}).catch(()=>{})
  }finally{
    await page.close()
  }
  const failures=events.filter(e=>e.op==='error'||e.ok===false||e.held===false||e.recovered===false
    ||(e.op==='pause'&&!(e.movingBefore>.3&&e.open&&e.frozen&&e.closed&&e.heldAfterResume<.05&&e.movesAfterRepress>.3))
    ||(e.op==='orbit'&&!(Math.abs(e.before)<.12&&Math.abs(e.after)<.12&&Math.abs(e.turned-e.expectedTurn)<.15))
    ||(e.op==='blur'&&!e.stoppedWhileHeld)||(e.jump!==undefined&&e.jump!==null&&e.jump<.3))
  // The fastest leg must match the cruise of the requested pace within 5 %:
  // one 16.7 ms frame at a 0.5 s window edge already shifts a reading 3.3 %.
  const cruise=touch && pace==='walk'?TOUCH_WALK:SPEED[pace]
  const top=Math.max(0,...events.filter(e=>e.op==='go').map(e=>e.speedMax))
  // A partial joystick walks between its nominal 1.925 m/s and the 2.2 m/s
  // walk: emulated touch lands within a few pixels of the intended deflection.
  const paceOk=touch && pace==='walk'?top>=cruise*.95 && top<=SPEED.walk*1.05:Math.abs(top-cruise)<=cruise*.05
  return {spec,input,renderer:backend,quality,direction,pace,reducedMotion:reduced,seconds:round(now()),topSpeed:top,cruise:round(cruise,3),paceOk,
    errors,failures:failures.length+(paceOk?0:1)+errors.length,events}
}

async function loops(){
  mkdirSync(OUT+'loops',{recursive:true})
  const {server,url}=await serve(BUILDS+'dist')
  const browser=await launch()
  const specs=(process.env.LOOPS?.split(',')??DEFAULT_LOOPS)
  const results=[]
  try{
    for(const spec of specs){
      const r=await runLoop(browser,url,spec)
      results.push(r)
      const f=r.events.filter(e=>e.op==='frames')
      console.log(spec,r.seconds+'s','failures',r.failures,'errors',r.errors.length,f.map(x=>x.frameMedianMs).join('/'))
      writeFileSync(OUT+'loops/'+spec.replaceAll(':','-')+'.json',JSON.stringify(r,null,2)+'\n')
    }
  }finally{await browser.close();await server.close()}
  writeFileSync(OUT+'loops.json',JSON.stringify({headless:true,hardware:await probeHardware(),runs:results.map(({events,...r})=>r)},null,2)+'\n')
  if(results.some(r=>r.failures))throw new Error('Cathedral loop checks failed. See '+OUT+'loops.json')
}
async function probeHardware(){
  const browser=await launch()
  try{const page=await browser.newPage();await page.goto('about:blank');return await hardware(page)}finally{await browser.close()}
}

// Roof terraces of San Agustín and Flores looking at both approaches, matched
// on the base and branch development servers (ENV_27 roof framing).
const ROOFS=[{name:'roof-west',front:'San Agustín',side:1,target:[-54,2,-98]},{name:'roof-east',front:'Flores',side:-1,target:[62,2,-98]}]
async function roofs(browser,createServer,result){
  for(const [variant,dir] of [['base',BUILDS+'base-src'],['branch',root]]){
    const dev=await createServer({root:dir,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
    await dev.listen()
    for(const [name,fallback] of [['webgpu',false],['webgl2',true]]){
      const errors=[]
      const page=await openPage(browser,{touch:false,fallback,url:dev.resolvedUrls.local[0]+'?quality=high',errors})
      await page.waitForFunction(()=>window.__camera,null,{timeout:60000})
      const record=result[variant+'-'+name+'-roofs']={backend:await page.locator('canvas').getAttribute('data-backend'),errors,views:{}}
      for(const r of ROOFS){
        await page.evaluate(async r=>{
          const {frontage,portalDimensions}=await import('/src/portalStairs.ts')
          const edge=frontage(r.front),point=edge.world(r.side*(edge.length/2-2),-2.6),c=window.__camera
          c.position.set(point.x,portalDimensions.floor*2+1.66,point.z);c.lookAt(...r.target);c.fov=56;c.updateProjectionMatrix();c.updateMatrixWorld()
          window.dispatchEvent(new Event('resize'))
        },r)
        await page.evaluate(()=>{window.qaFrames=[]})
        await sleep(1200)
        record.views[r.name]=frameStats(await page.evaluate(()=>window.qaFrames))
        await page.screenshot({path:OUT+'views/'+variant+'-'+name+'-'+r.name+'.jpg',type:'jpeg',quality:86})
      }
      await page.close()
    }
    await dev.close()
  }
}

// The REF_05 views on the development server with the development camera.
async function views(){
  const {createServer}=await import('vite')
  mkdirSync(OUT+'views',{recursive:true})
  const dev=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
  await dev.listen()
  const browser=await launch()
  const result={}
  try{
    await roofs(browser,createServer,result)
    for(const [name,fallback] of [['webgpu',false],['webgl2',true]])for(const quality of ['high','low']){
      const errors=[]
      const page=await openPage(browser,{touch:false,fallback,url:dev.resolvedUrls.local[0]+'?quality='+quality,errors})
      await page.waitForFunction(()=>window.__camera,null,{timeout:60000})
      const phase=async i=>{
        await page.locator('.lighting button').nth(i).click()
        await page.waitForFunction(p=>Number(document.querySelector('.lighting').dataset.phase)===p,i,{timeout:60000})
      }
      const rain=async on=>{
        if(await page.locator('.weather').getAttribute('aria-pressed')!==String(on))await page.locator('.weather').click()
        await page.waitForFunction(w=>document.querySelector('.weather').getAttribute('aria-pressed')===String(w),on,{timeout:60000})
      }
      const record=result[name+'-'+quality]={backend:await page.locator('canvas').getAttribute('data-backend'),errors,views:{}}
      for(const [condition,i,wet] of [['dry-day',0,false],['wet-night',4,true]]){
        await phase(i)
        if(wet)await rain(true)
        for(const v of REF_VIEWS){
          await page.evaluate(({from,to})=>{
            const c=window.__camera
            c.position.set(from[0],1.65+.035,from[1]);c.lookAt(to[0],1.65+.035,to[1]);c.fov=56;c.updateProjectionMatrix();c.updateMatrixWorld()
            window.dispatchEvent(new Event('resize'))
          },v)
          await page.evaluate(()=>{window.qaFrames=[]})
          await sleep(wet?1400:900)
          const frames=await page.evaluate(()=>window.qaFrames)
          if(quality==='high'||v.name==='lane')await page.screenshot({path:OUT+'views/'+name+'-'+quality+'-'+condition+'-'+v.name+'.jpg',type:'jpeg',quality:86})
          record.views[condition+'-'+v.name]=frameStats(frames)
        }
        if(wet)await rain(false)
      }
      await phase(0)
      await page.close()
    }
  }finally{await browser.close();await dev.close()}
  writeFileSync(OUT+'views.json',JSON.stringify({headless:true,cameraHeight:1.65,result},null,2)+'\n')
}

// The first framing of the closed rear gate, on fresh pages, either straight
// after load or after the lane view, in daylight. Reports the longest frame.
async function hitch(){
  const {createServer}=await import('vite')
  const dev=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
  await dev.listen()
  const browser=await launch()
  const runs=[]
  const gate=REF_VIEWS.find(v=>v.name==='gate'),laneView=REF_VIEWS.find(v=>v.name==='lane')
  try{
    for(const [name,fallback] of [['webgpu',false],['webgl2',true]])for(const order of [['gate','gate'],['lane','gate','gate']])for(const trial of [1,2]){
      const errors=[]
      const page=await openPage(browser,{touch:false,fallback,url:dev.resolvedUrls.local[0]+'?quality=high',errors})
      await page.waitForFunction(()=>window.__camera,null,{timeout:60000})
      await sleep(2000)
      const steps=[]
      for(const label of order){
        const v=label==='gate'?gate:laneView
        await page.evaluate(()=>{window.qaFrames=[]})
        await page.evaluate(({from,to})=>{
          const c=window.__camera
          c.position.set(from[0],1.685,from[1]);c.lookAt(to[0],1.685,to[1]);c.fov=56;c.updateProjectionMatrix();c.updateMatrixWorld()
          window.dispatchEvent(new Event('resize'))
        },v)
        await sleep(2500)
        steps.push({view:label,...frameStats(await page.evaluate(()=>window.qaFrames))})
      }
      runs.push({renderer:name,order:order.join(' → '),trial,steps,errors})
      console.log(name,order.join('>'),trial,steps.map(s=>s.view+':'+s.cpuMaxMs+'/'+s.frameMaxMs+'/'+s.drawsMedian).join(' '))
      await page.close()
    }
  }finally{await browser.close();await dev.close()}
  writeFileSync(OUT+'hitch.json',JSON.stringify({headless:true,runs},null,2)+'\n')
}

// Base and branch production builds at the spawn, then existing tour views.
// Plaza, interior and tower views of the existing tour menu.
const TOUR=['Apertura','Catedral','Pileta','Galería','Esquina','Ingreso','Nave','Altar','Puerta oeste','Puerta este','Torre']
async function compare(){
  const browser=await launch()
  const runs=[]
  try{
    for(const variant of ['base','dist']){
      const {server,url}=await serve(BUILDS+variant)
      for(const [config,fallback,touch,quality] of [['webgpu-high',false,false,'high'],['webgl2-high',true,false,'high'],['webgpu-low',false,false,'low'],['webgl2-low',true,false,'low'],['touch-webgl2-low',true,true,'low']]){
        const errors=[],t=Date.now()
        const page=await openPage(browser,{touch,fallback,url:url+'?quality='+quality,errors})
        const ready=Date.now()-t
        const options=await page.$$eval('nav select option',o=>o.map(x=>x.textContent))
        const run={variant:variant==='dist'?'branch':'base',config,ready,phases:{}}
        const sample=async label=>{
          await page.evaluate(()=>{window.qaFrames=[]})
          await sleep(1800)
          run.phases[label]=frameStats(await page.evaluate(()=>window.qaFrames))
        }
        for(const label of TOUR.filter(l=>options.includes(l))){
          await page.locator('nav select').selectOption({label})
          await sleep(2500)
          await sample(label)
          if(!touch && quality==='high')await page.screenshot({path:OUT+'compare/'+run.variant+'-'+config+'-'+label+'.jpg',type:'jpeg',quality:80})
        }
        run.tourViews=options
        run.errors=errors
        runs.push(run)
        console.log(run.variant,config,ready+'ms',Object.entries(run.phases).map(([k,v])=>k+':'+v.frameMedianMs+'/'+v.drawsMedian).join(' '),errors.length)
        await page.close()
      }
      await server.close()
    }
  }finally{await browser.close()}
  writeFileSync(OUT+'compare.json',JSON.stringify({headless:true,base:BASE,runs},null,2)+'\n')
}

if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]){
  const stages=process.argv.slice(2)
  mkdirSync(OUT+'compare',{recursive:true})
  if(!stages.length || stages.length>1){
    // Orchestrate: one clean child process per stage.
    for(const stage of stages.length?stages:['build','loops','views','compare']){
      const env={...process.env};delete env.NODE_ENV
      execFileSync(process.execPath,[fileURLToPath(import.meta.url),stage],{cwd:root,env,stdio:'inherit'})
    }
  }else{
    const stage=stages[0]
    if(stage!=='build' && stage!=='views' && !existsSync(BUILDS+'dist/index.html'))throw new Error('Run the build stage first')
    await ({build,loops,views,compare,hitch}[stage]??(()=>{throw new Error('Unknown stage '+stage)}))()
  }
}
