import test from 'node:test'
import assert from 'node:assert/strict'
import {town,T,V} from '../tasks/evidence/GEN_51/scene.mjs'

const START={x:0,y:.055,z:35}
/** A follow camera four metres behind the player, facing the Cathedral. */
async function begin(options={}){const h=await town({west:false,market:false,...options});look(h,START);return h}
function look(h,p,yaw=0){h.camera.position.set(p.x+4*Math.sin(yaw),1.8,p.z+4*Math.cos(yaw));h.camera.rotation.set(0,yaw,0);h.camera.updateMatrixWorld()}
/** Metres of the hand above the ground, and whether he is on screen. */
const v3=new T.Vector3()
function hand(h){const a=h.visit.actor;a.root.updateMatrixWorld(true);return Math.max(...a.mesh.skeleton.bones.filter(b=>/elbow/.test(b.name)).map(b=>b.localToWorld(v3.set(0,-.25,0)).y))}
function onScreen(h){const r=h.visit.actor.root.position;v3.set(r.x,1.2,r.z).project(h.camera);return v3.z<1&&Math.abs(v3.x)<1&&Math.abs(v3.y)<1}
const gap=(h,p)=>Math.hypot(h.visit.actor.root.position.x-p.x,h.visit.actor.root.position.z-p.z)

test('comes to a waiting player, greets in view, then sits',async()=>{
  for(const seed of [11,5]){
    const h=await begin({seed}),s=h.visit.visitor
    while(h.time<35&&s.state.doing!=='greet')h.step(1/60,START)
    assert.equal(s.state.doing,'greet');assert.ok(gap(h,START)<8,'gap '+gap(h,START));assert.ok(onScreen(h),'where the player can see it')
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
  for(let i=0;i<150*60;i++){const a=i/60/6;p.x=26*Math.sin(a);p.z=34*Math.cos(a);look(h,p);h.step(1/60,p);if(s.state.doing==='greet'||s.state.seat)near++}
  assert.ok(near>0,'goes on with the day: greets in passing or heads for a bench');await h.visit.dispose()
})
test('greets on the way to a bench, frees that seat and sits afterwards',async()=>{
  const FAR={x:60,y:.055,z:60},h=await begin(),s=h.visit.visitor
  while(h.time<60&&!(s.state.seat&&s.state.speed>1))h.step(1/60,FAR)
  const seat=s.state.seat;assert.ok(seat);const r=h.visit.actor.root.position,p={x:r.x,y:.055,z:r.z-3};look(h,p,Math.PI)
  h.step(1/60,p);assert.equal(s.state.doing,'greet');assert.equal(h.sim.places.holder(seat),null)
  let sat=false;for(let t=0;t<240&&!sat;t+=1/60){h.step(1/60,t<12?p:FAR);sat=s.state.seated}
  assert.ok(sat,'sits afterwards');await h.visit.dispose()
})

test('elsewhere in the plaza he comes in close by and out of sight, whichever way the player looks',async()=>{
  for(const [x,z] of [[14,0],[-12,2],[-20,-36]])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const p={x,y:.055,z},h=await town({west:false,market:false});look(h,p,yaw);while(h.time<1&&!h.visit.shown)h.step(1/60,p)
    assert.ok(h.visit.shown,'within a second');assert.ok(gap(h,p)<18,'near: '+gap(h,p));assert.ok(!onScreen(h),'out of sight')
    while(h.time<30&&!(hand(h)>1.25))h.step(1/60,p)
    assert.ok(h.time<30,`waves at ${x},${z} facing ${yaw}`);assert.ok(onScreen(h));await h.visit.dispose()
  }
})
test('a player who wanders off at once is still found and greeted',async()=>{
  // The game's walking speed. A runner may outrun him.
  for(const speed of [2.2])for(const turn of [0,.5,-.5]){
    // Walk ahead, look round while walking, and stop now and then.
    const h=await begin(),p={...START};let yaw=0,waved=false
    while(h.time<90&&!waved){
      const on=h.time%9<5;yaw+=on?turn/60:0
      if(on){const x=p.x-Math.sin(yaw)*speed/60,z=p.z-Math.cos(yaw)*speed/60;if(Math.abs(x)<38&&Math.abs(z)<38&&Math.hypot(x,z)>14){p.x=x;p.z=z}else yaw+=Math.PI/60}
      look(h,p,yaw);h.step(1/60,p);waved=hand(h)>1.25
    }
    assert.ok(waved,`waves at ${speed}, turning ${turn}`);assert.ok(gap(h,p)<13);await h.visit.dispose()
  }
})
test('raises his hand soon from any side, also for someone passing',async()=>{
  for(const speed of [0,2.2])for(const deg of [0,90,180]){
    const h=await begin(),a=deg*Math.PI/180,p={x:Math.sin(a)*5,y:.055,z:30-Math.cos(a)*5};h.step(1/60,{x:60,y:.055,z:60})
    look(h,p,Math.atan2(p.x,p.z-30))
    h.visit.visitor.reset({x:0,z:30});const from=h.time
    while(h.time-from<6&&!(hand(h)>1.25)){p.x+=speed*Math.cos(a)/60;p.z+=speed*Math.sin(a)/60;look(h,p,Math.atan2(p.x,p.z-30));h.step(1/60,p)}
    assert.ok(h.time-from<2.8,`${deg} at ${speed}: ${h.time-from}`);assert.ok(gap(h,p)<8);await h.visit.dispose()
  }
})
test('every spot he may come in from joins the paths',()=>{
  const {paving,navigation}=V.plaza();assert.ok(paving.length>500)
  for(let i=0;i<paving.length;i+=7){const s=navigation.search(paving[i],V.stops[0]);let p;while((p=s.advance(2000))===undefined);assert.ok(p,JSON.stringify(paving[i]))}
})

test('is there from the first frame in one place, wherever the player looks, and does not vanish',async()=>{
  for(const yaw of [0,1.6,3.1,-1.6]){
    const h=await town({west:false,market:false}),r=h.visit.actor.root.position,p={...START};look(h,p,yaw);h.step(1/60,p)
    assert.ok(h.visit.shown);assert.ok(Math.hypot(r.x-V.first.x,r.z-V.first.z)<.05,'in his place');if(!yaw)assert.ok(onScreen(h),'in view ahead')
    // The player walks off at once, away from him or not, and never looks back.
    let last={x:r.x,z:r.z}
    while(h.time<9){const x=p.x-Math.sin(yaw)*2.2/60,z=p.z-Math.cos(yaw)*2.2/60;if(Math.abs(x)<30&&z<39){p.x=x;p.z=z}look(h,p,yaw);h.step(1/60,p);assert.ok(Math.hypot(r.x-last.x,r.z-last.z)<.05,'never moves by a jump');last={x:r.x,z:r.z}}
    await h.visit.dispose()
  }
  // At the fountain he still walks up and greets.
  const h=await town({west:false,market:false}),p={x:0,y:.055,z:10.15};look(h,p);while(h.time<40&&!(hand(h)>1.25))h.step(1/60,p)
  assert.ok(h.time<40);assert.ok(onScreen(h));await h.visit.dispose()
})
