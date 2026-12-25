// Frames while standing, walking and riding: real clock, work per frame, time of the graphics chip, own time by file, allocations.
//   node tools/engine/profile/frames.mjs DIST [webgl] [rounds=3] [quality=high] [seconds=8] [only=clock|gpu|cpu|heap]
import {calmly,serve,launch,open,quiet,origin,cpu,sources,save,about} from './open.mjs';import {spread,sumProfile,sumHeap,sumCollections,covered,largest,round} from './sum.mjs'
const [dist='qa-output/ENG_01/dist',...f]=process.argv.slice(2),flag=(n,d)=>f.find(x=>x.startsWith(n+'='))?.split('=')[1]??d
const webgl=f.includes('webgl'),quality=flag('quality','high'),seconds=+flag('seconds',8),only=flag('only'),name='frames-'+(webgl?'webgl':'webgpu')+(quality==='high'?'':'-'+quality)
// Place, direction to look (a point), key held. The bicycle is plaza-west of src/vehicles/parking.ts.
export const scenes={
  'standing, plaza':{at:[20,-20],look:[6,-72]},
  'walking, plaza':{at:[31,-29],look:[-40,-29],keys:['w']},
  'standing, Jerusalén':{at:[187,-110],look:[188,-160]},
  'walking, Jerusalén':{at:[187,-110],look:[188,-160],keys:['w']},
  'riding, plaza':{bike:true,look:[-40,-29],keys:['w']},
}
// Inclusive time is kept for these functions only.
const watched=/:(clearance|place|walk|freeOfCarts|renderShadow|updateShadow|updateMatrixWorld|_projectObject|needsRefresh|updateForRender|writeBuffer|updateAttribute|bindings|animate|nearest|solid)@/
const waits=ms=>new Promise(r=>setTimeout(r,ms))
/** Stands the player somewhere and turns the real camera, as the mouse does. */
export async function put(page,{at,look}){
  await page.evaluate(async({at,look})=>{
    const g=__game,tick=()=>new Promise(requestAnimationFrame)
    if(at)Object.assign(g.walk.feet,{x:at[0],z:at[1]})
    await tick();await tick()
    const yaw=()=>{const e=g.camera.matrixWorld.elements;return Math.atan2(-e[8],-e[10])}
    const want=Math.atan2(look[0]-g.walk.feet.x,look[1]-g.walk.feet.z)
    for(let i=0,step=100;i<40;i++){const a=yaw(),d=Math.atan2(Math.sin(want-a),Math.cos(want-a));if(Math.abs(d)<.02)break
      g.walk.orbit(step,0);for(let k=0;k<12;k++)await tick();const got=Math.atan2(Math.sin(yaw()-a),Math.cos(yaw()-a));if(Math.abs(got)>.0005){const left=Math.atan2(Math.sin(want-yaw()),Math.cos(want-yaw()));step=Math.max(-900,Math.min(900,step*left/got))}}
  },{at,look})
}
export async function begin(page,scene){
  if(scene.bike){
    await page.evaluate(()=>Object.assign(__game.walk.feet,{x:-41.4,z:-25}));await waits(400);await page.keyboard.press('e');await waits(3500)
  }else await put(page,scene)
  await waits(1500)
  for(const k of scene.keys??[])await page.keyboard.down(k)
  // Off the kerb and along the street.
  if(scene.bike){await waits(700);for(const [k,ms] of [['d',400],['a',650]]){await page.keyboard.down(k);await waits(ms);await page.keyboard.up(k)}}
  await waits(scene.keys&&!scene.bike?2000:500)
}
export async function end(page,scene){for(const k of scene.keys??[])await page.keyboard.up(k);await waits(300)}
const feet=page=>page.evaluate(()=>[__game.walk.feet.x,__game.walk.feet.z,__game.walk.onFoot])

if(import.meta.url.endsWith(process.argv[1].split('/').at(-1))){
  await quiet();const site=await serve(dist),resolve=sources(dist),got=Object.fromEntries(Object.keys(scenes).map(k=>[k,{interval:[],work:[],parts:{},gpu:[],travelled:[],draws:[],triangles:[]}])),errors=[]
  let info
  const session=async(kind,query,run)=>{
    if(only&&only!==kind)return
    await calmly(async()=>{const b=await launch()
    try{info??=await about(b);const s=await open(b,site.url+'?play&quality='+quality+query,{webgl});for(const [name,scene] of Object.entries(scenes)){if(scene.bike&&f.includes('nobike'))continue;await begin(s.page,scene);const from=await feet(s.page);await run(s,got[name]);const to=await feet(s.page);got[name].travelled.push([kind,round(Math.hypot(to[0]-from[0],to[1]-from[1]),1),to[2]?'on foot':'riding',to.slice(0,2).map(v=>round(v,0)).join(' ')]);await end(s.page,scene)}
      errors.push(...s.errors)}finally{await b.close()}},got)
  }
  for(let i=0;i<+flag('rounds',3);i++){
    await session('clock','',async({page},o)=>{
      const r=await page.evaluate(async s=>{const from=performance.now(),R=__game.renderer.info.render;await new Promise(q=>setTimeout(q,s*1000));return {f:__probe.frames.filter(x=>x.at>from),d:R.drawCalls,t:R.triangles}},seconds)
      // Only frames in which the game drew. Between them the pacer lets some pass.
      const drawn=r.f.filter(x=>x.parts['drawing calls']!==undefined)
      o.interval.push(...drawn.slice(1).map((x,i)=>x.t-drawn[i].t));o.work.push(...drawn.map(x=>x.work));o.draws.push(r.d);o.triangles.push(r.t)
      for(const x of drawn)for(const k of Object.keys(x.parts))(o.parts[k]??=[]).push(x.parts[k])
    })
    await session('gpu','&measure',async({page},o)=>{
      const g=await page.evaluate(async s=>{if(!__probe.read)return null;__probe.gpu.length=0;window.__after=()=>__probe.read();await new Promise(q=>setTimeout(q,s*1000));window.__after=undefined;return __probe.gpu},Math.min(seconds,5))
      for(const {passes} of g??[]){o.gpu.push(covered(passes.map(p=>[p[1],p[2]])))}
    })
    await session('cpu','',async({page,cdp},o)=>{
      const count=()=>page.evaluate(()=>__probe.frames.filter(x=>x.parts['drawing calls']!==undefined).length),stop=await cpu(cdp),from=await count();await waits(seconds*1000);const drawn=await count()-from;const s=sumProfile(await stop(),resolve)
      ;(o.profiles??=[]).push(s);o.frames=(o.frames??0)+drawn
    })
    await session('heap','',async({page,cdp},o)=>{
      const b=page.context().browser(),count=()=>page.evaluate(()=>__probe.frames.filter(x=>x.parts['drawing calls']!==undefined).length)
      // Collections first and alone: the sampler of allocations below disturbs them.
      await b.startTracing(page,{categories:['v8.gc','devtools.timeline']});const before=await count();await waits(seconds*500);const passed=await count()-before
      const events=JSON.parse((await b.stopTracing()).toString()).traceEvents,threads={}
      for(const e of events)if(/^(Minor|Major)GC$/.test(e.name))threads[e.pid+' '+e.tid]=(threads[e.pid+' '+e.tid]??0)+1
      const [pid,tid]=(Object.entries(threads).sort((a,b)=>b[1]-a[1])[0]?.[0]??'0 0').split(' ').map(Number)
      await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.startSampling',{samplingInterval:16384,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
      const from=await count();await waits(seconds*500);const n=await count()-from,h=sumHeap((await cdp.send('HeapProfiler.stopSampling')).profile,resolve)
      ;(o.heap??=[]).push({kBPerFrame:round(h.total/n/1000,1),systems:largest(h.systems,6).map(([k,v,s])=>[k,round(v/n/1000,1),s]),top:largest(h.by,8).map(([k,v,s])=>[k,round(v/n/1000,1),s]),frames:passed,collections:sumCollections(events,{pid,tid})})
    })
    console.log('round',i+1)
  }
  const out={what:'frames',quality,window:'1440 × 900 at 2 pixels',seconds,rounds:+flag('rounds',3),info,errors:[...new Set(errors)],scenes:{}}
  for(const [name,o] of Object.entries(got)){
    const p=o.profiles,add=k=>{const s={};for(const x of p)for(const [n,v] of Object.entries(x[k]))s[n]=(s[n]??0)+v/o.frames;return largest(s,k==='calls'?1e4:k==='systems'?10:16,k==='calls'?p.reduce((s,x)=>s+x.busy,0)/o.frames:undefined)}
    out.scenes[name]={interval:spread(o.interval,[20,34,50,100]),work:spread(o.work,[8.3,16.7]),parts:Object.fromEntries(Object.entries(o.parts).map(([k,v])=>[k,spread(v)])),draws:o.draws,triangles:o.triangles,
      gpu:o.gpu.length?spread(o.gpu):null,
      ...(p?{cpuPerFrame:{busy:round(p.reduce((s,x)=>s+x.busy,0)/o.frames),collecting:round(p.reduce((s,x)=>s+x.collecting,0)/o.frames,3),systems:add('systems'),files:add('inclusive'),own:add('own'),functions:add('functions'),inside:add('calls').filter(([k])=>watched.test(k))}}:{}),heap:o.heap,travelled:o.travelled}
    const w=out.scenes[name];console.log(name.padEnd(20),'interval',JSON.stringify(w.interval),'\n  work',JSON.stringify(w.work),'\n  gpu',JSON.stringify(w.gpu),JSON.stringify(w.travelled))
  }
  console.log(save(name+(only?'-'+only:''),out));await site.close()
}
