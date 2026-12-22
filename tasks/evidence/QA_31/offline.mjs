// QA_31 offline replay: no browser or GPU.   node tasks/evidence/QA_31/offline.mjs OUT.json
// Parts run as parallel processes, one per body and check.
import {spawn} from 'node:child_process'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const [out,part]=process.argv.slice(2);if(!out)throw Error('usage: offline.mjs OUT.json')
const PARTS=['shared.short','shared.reference','shared.tall','second.short','second.reference','second.tall','cancel.reference','benches.reference','blocked.reference']
if(!part){
  const run=id=>new Promise((done,no)=>{const c=spawn(process.execPath,[fileURLToPath(import.meta.url),out,id],{stdio:['ignore','pipe','inherit']});let t='';c.stdout.on('data',d=>t+=d);c.on('close',code=>code?no(Error(id+' failed')):done([id,JSON.parse(t)]))})
  const queue=[...PARTS],results={};await Promise.all(Array.from({length:4},async()=>{for(let id;id=queue.shift();){const [k,v]=await run(id);results[k]=v}}))
  writeFileSync(out,JSON.stringify(Object.fromEntries(PARTS.map(k=>[k,results[k]])),null,1)+'\n');for(const k of PARTS)console.log(k,JSON.stringify(results[k]).slice(0,600));process.exit(0)
}
const {stage,play,facts,problems,city,SEATS,STATURES,cathedral,S}=await import('../GEN_44/scene.mjs'),{direct,resolveSequence}=await import('./director.mjs')
const SEQ=JSON.parse(readFileSync(new URL('./sequences.json',import.meta.url),'utf8')),[name,body]=part.split('.'),stature=STATURES[body],mm=v=>+(v*1e3).toFixed(1)
async function staged(key,extra={}){
  const q=SEQ[key],first=q.steps.find(s=>s.do==='sit').seat,seat=SEATS.find(s=>s.id===first),probe=await stage({stature,at:{x:seat.x,z:seat.z}}),s=resolveSequence(q,{cathedral,wayIn:id=>probe.plan(id).plan.ways[0]})
  const h=await stage({stature,at:{x:s.start[0],z:s.start[1]},yaw:s.yaw,people:s.people,style:s.style,...extra});return {h,s,seat}
}
/** Split a log into its sittings, because each keeps its own feet. */
const sittings=log=>{const l=[];let on=false;for(const f of log){const held=['down','seated','up'].includes(f.phase);if(held&&!on)l.push([]);if(held)l.at(-1).push(f);on=held}return l}
let result
if(name==='shared'||name==='second'){
  const {h,s,seat}=await staged(name),clips=new Set(),start=h.performer.play;h.performer.play=id=>{const p=start(id);if(p?.clip)clips.add(p.clip);return p}
  play(h,direct(h,s),{seat});const by={};let step=0
  h.log.forEach((f,i)=>{const b=by[f.label]??={seconds:0,sinkMm:0,hangMm:0,pelvisMmPerFrame:0};b.seconds=+(b.seconds+1/60).toFixed(4);b.sinkMm=Math.max(b.sinkMm,...f.low.map(v=>mm(-v)));b.hangMm=Math.max(b.hangMm,mm(Math.min(...f.low)));if(i){const d=mm(f.hips.distanceTo(h.log[i-1].hips));b.pelvisMmPerFrame=Math.max(b.pelvisMmPerFrame,d);step=Math.max(step,mm(f.root.distanceTo(h.log[i-1].root)))}})
  const sat=sittings(h.log);result={seconds:+(h.log.length/60).toFixed(1),style:s.style,clips:[...clips],sittings:sat.length,problems:[...new Set(sat.flatMap(problems))],released:h.ledger.released,holder:h.ledger.holder(seat.id)??null,visible:h.log.every(f=>f.visible),rootMmPerFrame:step,labels:by}
}else if(name==='cancel'){
  // Interrupt every phase of the short sequence, and tear down in the middle of each.
  result={}
  for(const phase of ['walk','greet','approach','turn','down','seated','up','leave'])for(const how of ['cancel','release']){
    const {h,s,seat}=await staged('bench');let hit=-1,n=0,last;const jumps=[]
    for(const label of direct(h,s)){h.step();n++;const p=h.by.hips.getWorldPosition(new h.Vector3());if(last&&hit>=0)jumps.push(p.distanceTo(last));last=p;if(label===phase&&hit<0&&(h.sitting.state.phase===phase||['walk','greet'].includes(phase))){hit=n;break}}
    if(how==='release'){h.sitting.release();h.performer.release();h.actor.update(1/60);result[phase+'.'+how]={reached:hit>0,holder:h.ledger.holder(seat.id)??null,released:h.ledger.released};continue}
    h.halt();h.walk?.stop();h.sitting.cancel();for(let i=0;i<360;i++){h.step();const p=h.by.hips.getWorldPosition(new h.Vector3());jumps.push(p.distanceTo(last));last=p}
    result[phase+'.'+how]={reached:hit>0,free:h.sitting.state.free,holder:h.ledger.holder(seat.id)??null,released:h.ledger.released,pelvisMmPerFrame:mm(Math.max(...jumps)),onGroundMm:mm(h.actor.root.position.y-city(h.actor.root.position)),clear:+h.clear(h.actor.root.position.x,h.actor.root.position.z).toFixed(2)}
  }
}else if(name==='benches'){
  // Do the crowd's sitters share a bench with the demonstration's seat?
  const {createServer}=await import('vite'),v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/QA_31/cache-'+process.pid,logLevel:'error'})
  const {benches}=await v.ssrLoadModule('/src/gardenLayout.ts');await v.close()
  const text=readFileSync('src/pedestrians.ts','utf8'),used=[...text.matchAll(/benchSeat\((\d+),/g)].map(m=>+m[1]),seat=SEATS[0],near=benches.map(([x,z],i)=>({bench:i,metres:+Math.hypot(x-seat.x,z-seat.z).toFixed(2)})).sort((a,b)=>a.metres-b.metres)[0]
  result={benches:benches.length,crowdUses:[...new Set(used)],demonstrationBench:near,shared:used.includes(near.bench)}
}else{
  // A person standing in every way in, then a stale and an occupied seat.
  const seat=SEATS[0],probe=await stage({stature,at:{x:seat.x,z:seat.z}}),plan=probe.plan(seat.id).plan,h=await stage({stature,at:{x:42,z:-33},people:[[plan.stand.x,plan.stand.z]]}),blocked=h.plan(seat.id)
  const l=S.createSeats(SEATS),a=l.reserve(seat.id,'one'),b=l.reserve(seat.id,'two');a.release();a.release();const c=l.reserve(seat.id,'two')
  result={blockedReason:blocked.reason,blockedPlan:blocked.plan??null,secondWhileHeld:b??null,afterRelease:!!c,released:l.released}
}
process.stdout.write(JSON.stringify(result));process.exit(0)
