// The QA_31 review page's extra entry. build.mjs bundles it beside the unchanged
// game. With ?qa31 in the address it measures by itself and posts the result to
// the server that served it, so a laptop and a phone run the same code.
import {BoxGeometry,Mesh,MeshStandardMaterial,Vector3} from 'three/webgpu'
import {validatePack} from '../../../src/generative/validate'
import {resolvePack} from '../../../src/generative/resolve'
import {marketFloor} from '../../../src/mercaderes/route'
import {bindResident} from '../../../src/generative/adapters/resident'
import {createResident,ownShared,sharedFrom} from '../../../src/residents/pilot'
import * as M from '../../../src/residents/model'
import {SceneSession} from '../../../src/generative/session'
import {clipRegistry,libraryKey} from '../../../src/generative/motion/actions/library'
import {prepareMotion} from '../../../src/generative/motion/actions/resident'
import {createContact} from '../../../src/generative/motion/contact/resident'
import {createSeats,resolveSeat} from '../../../src/generative/motion/seating/seat'
import {createSitting} from '../../../src/generative/motion/seating/resident'
import {groundSampler} from '../../../src/footPlant'
import {cathedral,collisionLayout} from '../../../src/traversal'
import {clearance} from '../../../src/pedestrians'
import {createHost} from '../GEN_44/host.mjs'
import {direct,resolveSequence} from './director.mjs'
import SEQUENCES from './sequences.json'
import packText from '../../../content/fixtures/gen31/mercaderes.json?raw'
import cities from '../../../content/fixtures/gen03/cities.json'
import families from '../../../content/fixtures/gen04/families.json'
import keeper from '../../../content/pilot/keeper.json'
import motion from '../../../content/fixtures/gen42/motion.json'
import {seats} from '../../../content/fixtures/gen44/seats.json'
const files={...import.meta.glob('../../../content/fixtures/gen41/library.json',{query:'?url',import:'default',eager:true}),...import.meta.glob('../../../content/fixtures/gen41/clips-*.bin',{query:'?url',import:'default',eager:true})}
const at=name=>Object.entries(files).find(([k])=>k.endsWith('/'+name))?.[1]
const registry=clipRegistry(()=>async f=>{const r=await fetch(at(f));if(!r.ok)throw Error('HTTP '+r.status);return new Uint8Array(await r.arrayBuffer())})
let data
const frame=()=>new Promise(requestAnimationFrame),wait=ms=>new Promise(r=>setTimeout(r,ms))

/** Mount one resident that plays a sequence in real time. */
export async function mount({sequence='bench',stature=1.65,borrow=false}={}){
  const crowd=window.__residents,world=crowd.root.parent,pack=validatePack(packText,cities[0])
  const scene=resolvePack(pack,{families,ground:marketFloor,scenario:{id:'height',packId:pack.id,contentVersion:pack.contentVersion,records:{'keeper.pilot':{heightM:stature}}}})
  data??=M.parse(await (await fetch(M.DATA_URL)).arrayBuffer())
  // borrow: the crowd's own materials, as before GEN_50. It leaks and is kept as the control.
  const lent=sharedFrom(crowd,data),own=borrow?null:ownShared(lent),shared=own?.shared??lent
  const actor=createResident({...bindResident(pack,scene,'keeper.pilot',keeper,{gaze:true}),transform:{x:0,y:0,z:0,yaw:0},gesture:'wave'},shared)
  const ground=groundSampler(),{blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8),bones=actor.mesh.skeleton.bones,by=Object.fromEntries(bones.map(b=>[b.name,b]))
  const clear=(x,z,id)=>{const s=seats.find(s=>s.id===id);return clearance(x,z,s?blocks.filter(b=>{const dx=s.x-b.x,dz=s.z-b.z;return Math.abs(b.c*dx-b.s*dz)>b.w||Math.abs(b.s*dx+b.c*dz)>b.d}):blocks)}
  const build={leg:(by.shinL.position.length()+by.footL.position.length())*by.root.scale.y,stature},s=resolveSequence(SEQUENCES[sequence],{cathedral,wayIn:id=>resolveSeat(seats.find(q=>q.id===id),build,{ground,clear}).plan.ways[0]})
  const doc=structuredClone(motion);for(const r of doc.requests)r.style=s.style
  const session=new SceneSession(),box={}
  const ticket=await session.prepare(box,[async(b,scope)=>{b.motion=await prepareMotion(JSON.stringify(doc),scene,registry,scope);b.performer=b.motion.bind(actor);b.clip=(await scope.use(registry,libraryKey(doc.library))).clip('rest.sit');scope.defer(()=>actor.dispose())}]);ticket.activate()
  const sitting=box.clip?createSitting(actor,box.clip):null,ledger=createSeats(seats)
  // The GEN_44 host needs a sitting to ask. Without a clip nobody ever sits.
  const h=createHost({actor,performer:box.performer,contact:createContact(actor,{ground}),sitting:sitting??{state:{free:true,phase:'idle'},update(){}},ledger,ground,clear,seats,by,bones,Vector3,resolveSeat,build,parts:{}},{x:s.start[0],z:s.start[1]},s.yaw);if(!sitting)h.sitting=null
  let block=null
  if(sequence==='second'){const q=seats[1];block=new Mesh(new BoxGeometry(1,.62,.44),new MeshStandardMaterial({color:0x8a8178,roughness:.9}));block.position.set(q.x-Math.sin(q.yaw)*(q.front-.22),q.y-.31,q.z-Math.cos(q.yaw)*(q.front-.22));block.rotation.y=q.yaw;world.add(block)}
  world.add(actor.root)
  const skipped=[],labels=direct(h,s,skipped),cpu=[],demo={h,skipped,ledger,cpu,label:'start',done:false,fallbacks:[...box.motion.fallbacks]}
  let last,id=requestAnimationFrame(function tick(t){
    id=requestAnimationFrame(tick);const dt=last===undefined?1/60:Math.min(.05,(t-last)/1000);last=t
    if(demo.done||!(dt>0))return
    const a=performance.now(),next=labels.next();if(next.done){demo.done=true;return}
    demo.label=next.value;h.step(dt);cpu.push([demo.label,performance.now()-a])
  })
  demo.dispose=async()=>{cancelAnimationFrame(id);sitting?.release();actor.root.removeFromParent();if(block){block.removeFromParent();block.geometry.dispose();block.material.dispose()}await session.dispose();own?.dispose()}
  return demo
}
/** Hold one view, on a seat, from the front corner. */
export function look(seat=seats[0]){const c=window.__camera,y=seat.yaw+.7;c.position.set(seat.x-Math.sin(y)*4.4,seat.y+1.1,seat.z-Math.cos(y)*4.4);c.lookAt(seat.x,seat.y+.35,seat.z);c.fov=45;c.updateProjectionMatrix();c.updateMatrixWorld()}
const rank=(l,p)=>{const s=[...l].sort((a,b)=>a-b);return s.length?+s[Math.min(s.length-1,Math.ceil(s.length*p)-1)].toFixed(2):null}
const tails=l=>({frames:l.length,medianMs:rank(l,.5),p95Ms:rank(l,.95),p99Ms:rank(l,.99),worstMs:rank(l,1),over100Ms:l.filter(v=>v>100).length})
/**
 * Gaps between frames the game drew, with the label they belong to, until stop() is called. The game
 * draws at most 60 times a second, or 30 on touch, and skips the other browser frames: those have no
 * draw calls. Our callback follows the game's, which queued its own first.
 */
function recorder(label){const gaps=[],every=[];let last,seen,on=true,draws=0,cost=0;requestAnimationFrame(function f(t){
  if(!on)return;if(seen!==undefined)every.push(t-seen);seen=t
  const a=performance.now(),d=window.__aqpDebug.perf();cost+=performance.now()-a
  if(d.drawCalls>0){draws=d.drawCalls;if(last!==undefined)gaps.push([label(),t-last]);last=t}
  requestAnimationFrame(f)});return ()=>{on=false;return {gaps,every,draws,readMs:+(cost/Math.max(1,every.length)).toFixed(3)}}}
const memory=()=>{globalThis.gc?.();const p=window.__aqpDebug.perf();return {drawCalls:p.drawCalls,triangles:p.triangles,geometries:p.geometries,textures:p.textures,heapMB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null}}
/** Control, first run, repeat run, control. Same page, camera and crowd. */
export async function measure({quiet=5000,control=5000}={}){
  window.__residentsLive=true;look();await wait(quiet);look()
  const r={agent:navigator.userAgent,screen:[innerWidth,innerHeight,devicePixelRatio],touch:matchMedia('(pointer:coarse)').matches,hidden:document.hidden,backend:window.__aqpDebug.perf().backend,tier:document.querySelector('canvas').dataset.quality,secure:isSecureContext}
  const idle=async()=>{const stop=recorder(()=>'control');await wait(control);const {gaps,every,draws,readMs}=stop();return {...tails(gaps.map(g=>g[1])),browserFrameMs:rank(every,.5),readMs,...memory(),drawCalls:draws}}
  r.before=await idle();r.runs=[]
  for(let i=0;i<2;i++){
    let demo,label='mount';const stop=recorder(()=>demo?.done?'done':demo?demo.label:label),a=performance.now();demo=await mount();const ready=performance.now()-a;let live
    for(let t=performance.now();!demo.done&&performance.now()-t<60000;){await frame();if(demo.label==='seated')live=memory()}
    const {gaps,every,draws}=stop(),by={};for(const [l,g] of gaps)(by[l]??=[]).push(g)
    r.runs.push({readyMs:+ready.toFixed(1),finished:demo.done,released:demo.ledger.released,fallbacks:demo.fallbacks,...tails(gaps.map(g=>g[1])),browserFrameMs:rank(every,.5),drawCalls:draws,worstByLabel:Object.fromEntries(Object.entries(by).map(([l,g])=>[l,rank(g,1)])),cpuMs:{median:rank(demo.cpu.map(c=>c[1]),.5),p95:rank(demo.cpu.map(c=>c[1]),.95),most:rank(demo.cpu.map(c=>c[1]),1)},live})
    await demo.dispose();await wait(600)
  }
  r.after=await idle();return r
}
/**
 * Mount and tear down n times, stopping in a different phase each time. kind 'idle' waits as long
 * without mounting, which shows the city's own growth. listeners counts what the crowd's face material still holds.
 */
export async function cycles(n=10,kind='own'){
  const face=window.__residents.meshes.find(m=>m).material[0],row=(phase,extra)=>({phase,...extra,...memory(),listeners:face._listeners?.dispose?.length??0,children:window.__residents.root.parent.children.length})
  window.__residentsLive=true;look();await wait(3000);const phases=['greet','approach','turn','down','seated'],seconds=[1,4,6,8,10],rows=[row('none')]
  for(let i=0;i<n;i++){
    if(kind==='idle'){await wait(seconds[i%5]*1000+600);rows.push(row('idle'));continue}
    const want=phases[i%phases.length],d=await mount({borrow:kind==='borrowed'});for(let t=performance.now();d.label!==want&&!d.done&&performance.now()-t<15000;)await frame();await wait(200);const got=d.label;await d.dispose();await wait(400);rows.push(row(got,{holder:d.ledger.holder('plaza.bench')??null}))
  }
  return rows
}
window.__qa31={mount,look,measure,cycles,memory}
const params=new URLSearchParams(location.search)
if(params.has('qa31')){
  const note=document.createElement('div');note.style.cssText='position:fixed;z-index:99999;left:0;right:0;bottom:0;padding:14px;font:600 17px system-ui;background:#000c;color:#fff;text-align:center;pointer-events:none';note.textContent='QA_31: cargando… / loading…';document.body.append(note)
  const say=t=>{note.textContent='QA_31: '+t},errors=[];addEventListener('error',e=>errors.push(String(e.message).slice(0,200)))
  ;(async()=>{
    // Keep the phone awake: a locked screen stops the frames.
    await navigator.wakeLock?.request('screen').catch(()=>{})
    for(let t=0;!(window.__camera&&window.__aqpDebug&&document.querySelector('canvas')?.dataset.residents==='ready');t++){if(t>240)throw Error('The city did not load');await wait(500)}
    say('midiendo, no toques la pantalla · measuring, please do not touch (about 1 min)');const r=await measure()
    say('desmontaje · teardown (about 1 min)');r.cycles=await cycles();r.errors=errors
    await fetch('/qa31-report',{method:'POST',body:JSON.stringify(r)});say('listo, gracias · done, thank you')
  })().catch(async e=>{say('error: '+e.message);await fetch('/qa31-report',{method:'POST',body:JSON.stringify({failed:String(e),errors,agent:navigator.userAgent})}).catch(()=>{})})
}
