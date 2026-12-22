import test from 'node:test'
import assert from 'node:assert/strict'
import {town} from '../tasks/evidence/GEN_51/scene.mjs'

const START={x:0,y:.055,z:35}
/** A follow camera four metres behind the player, facing the Cathedral. */
async function begin(options={}){const h=await town({west:false,market:false,...options});look(h,START);return h}
function look(h,p){h.camera.rotation.set(0,0,0);h.camera.position.set(p.x,2.5,p.z+4);h.camera.updateMatrixWorld()}
const gap=(h,p)=>Math.hypot(h.visit.actor.root.position.x-p.x,h.visit.actor.root.position.z-p.z)

test('comes to a waiting player, greets in view, then sits',async()=>{
  for(const seed of [11,5]){
    const h=await begin({seed}),s=h.visit.visitor,r=h.visit.actor.root.position
    while(h.time<35&&s.state.doing!=='greet')h.step(1/60,START)
    assert.equal(s.state.doing,'greet');assert.ok(gap(h,START)<3.4&&gap(h,START)>1.2,'gap '+gap(h,START))
    const side=r.x-START.x,ahead=START.z-r.z;assert.ok(ahead>.8&&Math.abs(side)>.7,`beside and ahead: ${side}, ${ahead}`)
    let greets=1,was='greet',sat=false
    for(let t=0;t<230&&!sat;t+=1/60){h.step(1/60,START);const d=s.state.doing;if(d==='greet'&&was!==d)greets++;was=d;sat=s.state.seated}
    assert.ok(sat,'sits later');assert.ok(greets<=2);await h.visit.dispose()
  }
})
test('stays away from a player who is far off or on another floor',async()=>{
  for(const p of [{x:60,y:.055,z:60},{...START,y:7}]){
    const h=await begin();look(h,p);let least=99;while(h.time<40){h.step(1/60,p);if(h.visit.shown)least=Math.min(least,gap(h,p));assert.notEqual(h.visit.visitor.state.doing,'greet')}
    assert.ok(least>3);await h.visit.dispose()
  }
})
test('gives up on a player who keeps walking away',async()=>{
  const h=await begin(),s=h.visit.visitor,p={...START};let near=0
  // Round the plaza at a run, out of reach.
  for(let i=0;i<150*60;i++){const a=i/60/6;p.x=26*Math.sin(a);p.z=34*Math.cos(a);look(h,p);h.step(1/60,p);if(s.state.doing==='greet'||s.state.seated)near++}
  assert.ok(near>0,'goes on with the day: greets in passing or sits');await h.visit.dispose()
})
test('greets on the way to a bench, frees that seat and sits afterwards',async()=>{
  const FAR={x:60,y:.055,z:60},h=await begin(),s=h.visit.visitor
  while(h.time<60&&!(s.state.seat&&s.state.speed>1))h.step(1/60,FAR)
  const seat=s.state.seat;assert.ok(seat);const r=h.visit.actor.root.position,p={x:r.x,y:.055,z:r.z-3}
  h.step(1/60,p);assert.equal(s.state.doing,'greet');assert.equal(h.sim.places.holder(seat),null)
  let sat=false;for(let t=0;t<240&&!sat;t+=1/60){h.step(1/60,t<12?p:FAR);sat=s.state.seated}
  assert.ok(sat,'sits afterwards');await h.visit.dispose()
})
