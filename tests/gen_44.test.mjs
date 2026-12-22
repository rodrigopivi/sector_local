// GEN_44 • Sitting on seats described by one transform.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {R,ROUTE,S,SEATS,STATURES,facts,hands,play,problems,sitDown,stage} from '../tasks/evidence/GEN_44/scene.mjs'
import {demonstration} from '../tasks/evidence/GEN_44/host.mjs'

const [bench,block]=SEATS,open=()=>9,flat=()=>.055,build={leg:.8,stature:1.65}
const resolve=(seat,o={})=>S.resolveSeat({...bench,...seat},{...build,...o.build},{ground:o.ground??flat,clear:o.clear??open})
/** Standing on its own feet, on the ground, with nothing left over. */
function recovered(h,say){
  h.halt();for(let i=0;i<260;i++)h.step()
  const f=facts(h,bench),p=h.actor.root.position
  assert.equal(h.sitting.state.phase,'idle',say);assert.equal(h.ledger.holder(bench.id),null,say);assert.equal(h.ledger.released,1,say)
  assert.ok(Math.abs(p.y-h.ground(p))<1e-9&&f.low.every(v=>Math.abs(v)<.012),say+JSON.stringify(f.low))
  assert.ok(f.hips.y-p.y>.8*h.build.leg&&Math.hypot(f.hips.x-p.x,f.hips.z-p.z)<.06,say+' is not upright')
  // Navigation still works, and the seat can be used again.
  h.go([{x:p.x+1,z:p.z+.8}]);for(let i=0;i<360;i++)h.step()
  assert.ok(!h.path.length&&!h.walk,say+' cannot walk');assert.ok(h.ledger.reserve(bench.id,'next'),say)
}

test('one seat transform gives the stand, facing, pelvis and ways in, or a reason',()=>{
  const {plan}=resolve({}),f=[-Math.sin(bench.yaw),-Math.cos(bench.yaw)],ahead=(p,o=bench)=>(p.x-o.x)*f[0]+(p.z-o.z)*f[1]
  assert.equal(plan.yaw,bench.yaw);assert.equal(plan.ways.length,5);assert.ok(ahead(plan.stand)>bench.front+.05)
  assert.ok(ahead(plan.pelvis)>=0&&ahead(plan.pelvis)<bench.front)
  // The same seat turned and moved gives the same plan, turned and moved.
  const other=resolve({x:3,z:-7,yaw:bench.yaw+1.1}).plan,d=(p,s)=>Math.hypot(p.x-s.x,p.z-s.z)
  assert.ok(Math.abs(d(other.stand,{x:3,z:-7})-d(plan.stand,bench))<1e-12)
  // A shorter body sits nearer the edge.
  assert.ok(ahead(resolve({},{build:{leg:.72,stature:1.5}}).plan.pelvis)>ahead(resolve({},{build:{leg:.92,stature:1.85}}).plan.pelvis))
  assert.match(resolve({y:.2}).reason,/too low/);assert.match(resolve({y:1}).reason,/too high/)
  assert.match(resolve({yaw:NaN}).reason,/not usable/);assert.match(resolve({},{ground:()=>undefined}).reason,/no ground/)
  assert.match(resolve({},{clear:()=>0}).reason,/in front/)
  assert.match(resolve({},{clear:(x,z)=>Math.hypot(x-plan.stand.x,z-plan.stand.z)<.1?9:0}).reason,/way to the seat is blocked/)
  // A drop at the side removes only the ways across it.
  const cliff=resolve({},{ground:p=>p.z>bench.z+.4?-2:.055});assert.ok(cliff.plan.ways.length>=2&&cliff.plan.ways.length<5)
})
test('a seat has one holder and releases once',()=>{
  const l=S.createSeats(SEATS),a=l.reserve(bench.id,'a');assert.ok(a.valid);assert.equal(l.reserve(bench.id,'b'),null);assert.equal(l.reserve('nowhere','b'),null)
  a.release();a.release();assert.equal(l.released,1);assert.equal(a.valid,false)
  const b=l.reserve(bench.id,'b');a.release();assert.equal(l.holder(bench.id),'b')
  l.remove(bench.id);assert.equal(b.valid,false);b.release();assert.equal(l.reserve(bench.id,'c'),null);assert.throws(()=>S.createSeats([bench,bench]))
})
for(const [id,stature] of Object.entries(STATURES))test(`the ${id} body sits, rests and rises on the flat bench and the slope`,async()=>{
  for(const seat of SEATS){
    let gap;const h=await sitDown(seat.id,{stature,each(h,f){if(f.phase==='seated'&&!gap)gap=hands(h)}})
    assert.deepEqual(problems(h.log),[],id+' '+seat.id);assert.equal(h.ledger.released,1)
    assert.ok(gap.every(v=>v>-.012&&v<.012),`${id} ${seat.id} hands ${gap}`)
    // Every phase once, in order.
    assert.deepEqual(h.log.map(f=>f.phase).filter((p,i,l)=>p!==l[i-1]),['approach','turn','down','seated','up','leave','idle'])
  }
})
test('the checks catch a sinking pelvis, a teleport, a slide, a lost foot and a blink',async()=>{
  const h=await sitDown(bench.id),spoil=fn=>{const log=h.log.map(f=>({...f,hips:f.hips.clone(),root:f.root.clone(),soles:f.soles.map(s=>s.clone()),low:[...f.low]}));fn(log,log.findIndex(f=>f.phase==='seated'));return problems(log)}
  assert.deepEqual(problems(h.log),[])
  assert.deepEqual(spoil((l,i)=>{for(let k=i;k<i+20;k++)l[k].gap-=.03}),['sank into the seat'])
  assert.deepEqual(spoil((l,i)=>{l[i].hips.x+=.3}),['pelvis jumped']);assert.deepEqual(spoil((l,i)=>{l[i].root.z+=.05}),['root moved'])
  assert.deepEqual(spoil((l,i)=>{l[i].soles[0].x+=.02}),['foot slipped']);assert.deepEqual(spoil((l,i)=>{l[i].visible=false}),['vanished'])
  // The same faults made in the pose, not the log.
  const live=async fault=>{const seen=await sitDown(bench.id,{seconds:9.5,each(h){if(h.sitting.state.phase==='seated'){fault(h);h.log[h.log.length-1]=facts(h,bench)}}});return problems(seen.log)}
  assert.ok((await live(h=>{h.by.hips.position.y-=.05})).includes('sank into the seat'))
  assert.ok((await live(h=>{h.by.root.position.x+=.2})).includes('pelvis jumped'))
})
test('cancelling in any phase frees the seat once and leaves the resident standing',async()=>{
  for(const phase of ['approach','turn','down','seated','up','leave'])for(const late of phase==='down'?[0,60,130]:[5]){
    let n=0;const h=await sitDown(bench.id,{measure:false,each(h,f){if(f.phase===phase&&n++===late){h.sitting.cancel();h.sitting.cancel();return false}}})
    recovered(h,`cancelled in ${phase} ${late}`)
  }
})
test('a seat that disappears in any phase lets the resident recover',async()=>{
  for(const phase of ['approach','turn','down','seated','up']){
    let n=0;const h=await sitDown(bench.id,{measure:false,each(h,f){if(f.phase===phase&&n++===20){h.ledger.remove(bench.id);return false}}})
    h.halt();for(let i=0;i<260;i++)h.step();h.go([{x:41.8,z:-27}]);for(let i=0;i<300;i++)h.step()
    assert.equal(h.sitting.state.phase,'idle',phase);assert.equal(h.ledger.released,1,phase);assert.equal(h.ledger.reserve(bench.id,'x'),null)
    if(phase!=='up')assert.match(h.sitting.state.reason,/seat has gone/,phase)
    assert.ok(facts(h,bench).low.every(v=>Math.abs(v)<.012))
  }
})
test('an occupied seat, a stale reservation and blocked ways are refused before anyone moves',async()=>{
  const h=await stage({at:{x:42.2,z:-28}}),{plan}=h.plan(bench.id),other=h.ledger.reserve(bench.id,'someone')
  assert.equal(h.ledger.reserve(bench.id,'keeper.pilot'),null)
  other.release();assert.equal(h.sitting.begin(other,plan),false)
  const wrong=h.ledger.reserve(block.id,'keeper.pilot');assert.equal(h.sitting.begin(wrong,plan),false);assert.equal(h.sitting.state.phase,'idle');wrong.release()
  // A person on the best way in: another way is used. People on all of them: no plan.
  const free=plan.ways[0].from,round=await sitDown(bench.id,{people:[[free.x,free.z]]});assert.deepEqual(problems(round.log),[]);assert.ok(Math.hypot(round.log[0].root.x-free.x,round.log[0].root.z-free.z)>.4)
  assert.match((await sitDown(bench.id,{people:plan.ways.map(w=>[w.from.x,w.from.z])})).reason,/blocked/)
  // Someone steps in during the approach: the host stops and gives up.
  let n=0;const stop=await sitDown(bench.id,{measure:false,each(h,f){if(f.phase==='approach'&&n++===25){h.halt();h.sitting.cancel();return false}}});recovered(stop,'blocked on the way')
})
test('being carried off, released or given bad time never leaves a pose or a hold behind',async()=>{
  let n=0;const h=await sitDown(bench.id,{measure:false,each(h,f){if(f.phase==='seated'&&n++===10)return false}})
  const pose=()=>h.bones.map(b=>b.quaternion.toArray()),before=pose();for(const dt of [0,-1,NaN,Infinity])h.sitting.update(dt);assert.deepEqual(pose(),before)
  h.actor.root.position.x+=1;recovered(h,'carried off')
  const g=await sitDown(bench.id,{measure:false,each:(h,f)=>f.phase!=='seated'});g.sitting.release();g.sitting.release();recovered(g,'released')
})
test('uneven frames sit the same way',async()=>{
  const uneven=[1/60,1/30,1/90,1/20,1/60,1/144],h=await sitDown(block.id,{step:i=>uneven[i%6]}),found=problems(h.log).filter(p=>p!=='pelvis jumped')
  assert.deepEqual(found,[]) // The pelvis limit is per 60 Hz frame.
})
test('climb, descend, greet, sit, rise and walk on as one actor with one reservation',async()=>{
  const h=await stage({at:ROUTE.at,yaw:ROUTE.yaw,people:[[ROUTE.friend.x,ROUTE.friend.z]]}),mesh=h.actor.mesh
  play(h,demonstration(h,ROUTE),{seat:bench})
  assert.deepEqual(problems(h.log),[]);assert.equal(h.actor.mesh,mesh);assert.equal(h.ledger.released,1);assert.equal(h.ledger.holder(bench.id),null)
  assert.deepEqual([...new Set(h.log.map(f=>f.label))],['climb','descend','greet','approach','turn','down','seated','up','leave'])
  assert.ok(Math.max(...h.log.map(f=>f.root.y))-Math.min(...h.log.map(f=>f.root.y))>1.3)
})
test('only the plaza visitor and the seat record load seating, and a clip that travels is refused',async()=>{
  const files=readdirSync('src',{recursive:true}).filter(f=>f.endsWith('.ts')&&!f.includes('motion/seating')&&!['pedestrians.ts','residents/places.ts','residents/visitor.ts','cities/arequipa/visitor.ts'].includes(f))
  for(const f of files)assert.doesNotMatch(readFileSync('src/'+f,'utf8'),/motion\/seating/,f)
  const h=await stage({at:{x:42,z:-28}});assert.throws(()=>R.createSitting(h.actor,{loop:true,root:{policy:'distance'}}))
})
