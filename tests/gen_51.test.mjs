import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {town,files,V,N,L} from '../tasks/evidence/GEN_51/scene.mjs'

const city=V.plaza(),{ground,clear}=city,ID='plaza.visitor',FAR={x:60,y:.055,z:60}
const finish=(s,n=400,most=1e5)=>{for(let i=0;i<most;i++){const p=s.advance(n);if(p!==undefined)return p}return undefined}
/** Every tenth of a metre of a route: room, level ground. */
function check(from,path,label){
  let a=from
  for(const b of path){
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.1));let last=ground(a)
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=ground({x,z})
      assert.notEqual(y,undefined,label+' stays on ground')
      assert.ok(Math.abs(y-last)<=N.CLIMB+1e-9,`${label} climbs ${y-last} at ${x},${z}`)
      assert.ok(clear(x,z)>.28,`${label} passes ${clear(x,z)} from a solid at ${x},${z}`);last=y
    }
    a=b
  }
}

test('routes join every entry and stop, clear and level, and replan or give up',()=>{
  const all=[...V.entries,...V.stops]
  for(const [i,from] of all.entries())for(const [j,to] of all.entries())if(i!==j&&(i+j)%2){
    const path=finish(city.navigation.search(from,to));assert.ok(path,`${from.x},${from.z} to ${to.x},${to.z}`)
    check(from,path,`${from.x},${from.z} to ${to.x},${to.z}`)
  }
  const [from,to]=[V.stops[0],V.stops[2]],free=finish(city.navigation.search(from,to)),mid=free[Math.floor(free.length/2)]
  const round=finish(city.navigation.search(from,to,[{x:mid.x,z:mid.z,r:.85}]))
  assert.ok(round,'a person in the way is passed');check(from,round,'round');let a=from
  for(const b of round){for(let i=0;i<=20;i++)assert.ok(Math.hypot(a.x+(b.x-a.x)*i/20-mid.x,a.z+(b.z-a.z)*i/20-mid.z)>.7);a=b}
  assert.equal(finish(city.navigation.search(from,to,[{x:to.x,z:to.z,r:3}])),null,'somebody on the goal')
  const ring=Array.from({length:40},(_,i)=>({x:from.x+3*Math.cos(i*Math.PI/20),z:from.z+3*Math.sin(i*Math.PI/20),r:.6}))
  assert.equal(finish(city.navigation.search(from,to,ring)),null,'shut in')
})

test('a place has one holder and neighbours are not squeezed',()=>{
  const p=L.createPlaces([L.placeAt('a',{x:0,z:0,yaw:0,seat:.5}),L.placeAt('b',{x:.4,z:0,yaw:0,seat:.5}),L.placeAt('c',{x:2,z:0,yaw:0,seat:.5})])
  const a=p.reserve('a','one');assert.ok(a);assert.equal(p.reserve('a','two'),null);assert.equal(p.reserve('b','two'),null);assert.ok(p.reserve('c','two'))
  a.release();assert.ok(p.reserve('b','three'))
})

/** Live for some minutes and check every frame. */
async function live({seed,minutes,player}){
  // The streets beyond the plaza only add time. run.mjs lives with everybody.
  const h=await town({seed,west:false,market:false}),r=h.visit.actor.root.position,s=h.visit.visitor,log={sat:0,greeted:0,still:0,walked:0},p={...FAR};let last,was
  for(let i=0;i<minutes*3600;i++){
    player(p,i/60,r);h.step(1/60,p);const st=s.state;if(!h.visit.shown)continue
    assert.notEqual(ground(r),undefined,'on valid ground')
    if(last){
      const d=Math.hypot(r.x-last.x,r.z-last.z);log.walked+=d
      assert.ok(d<.03,'no jump');assert.ok(Math.abs(r.y-last.y)<=N.CLIMB,'no steep step')
      log.still=st.doing==='walk'&&d<1e-4?log.still+1:0;assert.ok(log.still<600,'trapped at '+r.x+','+r.z)
    }
    if(!st.seated&&st.doing!=='sit')for(const o of h.sim.people)if(!o.gone&&o.speed>.05)assert.ok(Math.hypot(o.x-r.x,o.z-r.z)>.42,`${o.role} within ${Math.hypot(o.x-r.x,o.z-r.z)}`)
    if(st.seated){
      if(!was)log.sat++
      assert.equal(h.sim.places.holder(st.seat),ID)
      for(const o of h.sim.people)if(!o.gone&&(o.role==='sit'||o.rest))assert.ok(Math.hypot(o.x-r.x,o.z-r.z)>.45,'one person to a seat')
    }
    if(st.doing==='greet'&&log.doing!=='greet')log.greeted++
    log.doing=st.doing;was=st.seated;last={x:r.x,y:r.y,z:r.z}
  }
  return {h,log}
}
test('strolls and sits among the crowd without a player nearby',async()=>{
  {const {h,log}=await live({seed:11,minutes:4.5,player:()=>{}});assert.ok(log.sat>0&&log.walked>100,JSON.stringify(log));await h.visit.dispose()}
})
test('greets a player who follows them, and is never walked through or trapped',async()=>{
  let least=9
  const {h,log}=await live({seed:7,minutes:2.5,player(p,t,r){
    if(t<1)return;if(p.x===60){p.x=r.x+6;p.z=r.z}
    const dx=r.x-p.x,dz=r.z-p.z,d=Math.hypot(dx,dz),k=Math.min(2/60,Math.max(0,d-.75));if(d>0){p.x+=dx/d*k;p.z+=dz/d*k}
    if(t>8)least=Math.min(least,d)
  }})
  assert.ok(log.greeted>0,JSON.stringify(log));assert.ok(least>.55,'closest '+least);await h.visit.dispose()
})
test('is solid only for a player close by on the same level',async()=>{
  const h=await town(),r=h.visit.actor.root.position,at=(d,y=.055)=>({x:r.x,y,z:r.z+d}),solid=()=>h.blocks.filter(b=>b===h.visit.block).length
  h.step(1/60,FAR);assert.ok(h.visit.shown);assert.equal(solid(),0)
  h.step(1/60,at(3));h.step(1/60,at(3));assert.equal(solid(),1)
  h.step(1/60,at(3,7));assert.equal(solid(),0)
  h.step(1/60,at(3));assert.equal(solid(),1);h.step(1/60,null);assert.equal(solid(),0)
  h.step(1/60,at(3));assert.equal(solid(),1);await h.visit.dispose();assert.equal(solid(),0)
})
test('missing motion leaves the city as it was',async()=>{
  for(const missing of [/^library/,/^clips-/]){
    files.missing=missing;let sim,world
    try{await assert.rejects(town({seen:x=>{({sim,world}=x)}}))}finally{files.missing=null}
    assert.equal(sim.guests.length,0);assert.equal(world.children.length,0)
    for(const s of L.gardenPlaces)assert.notEqual(sim.places.holder(s.id),ID)
  }
})
test('evacuation, return and teardown free the seat and leave nothing',async()=>{
  const h=await town({seed:11}),v=h.visit,held=()=>L.gardenPlaces.filter(s=>h.sim.places.holder(s.id)===ID)
  const until=(ok,most)=>{for(let i=0;i<most*60;i++){if(ok())return true;h.step(1/60,FAR)}return false}
  assert.ok(until(()=>v.visitor.state.seated,400),'sits');h.sim.evacuate();v.leave()
  assert.ok(until(()=>!v.shown,60),'leaves');assert.equal(held().length,0);assert.equal(h.sim.guests.length,0);assert.ok(!h.blocks.includes(v.block))
  for(let i=0;i<120;i++)h.step(1/60,FAR);assert.ok(!v.shown,'stays away')
  v.restore();h.sim.restore();h.step(1/60,FAR);assert.ok(v.shown,'returns')
  assert.ok(until(()=>held().length>0,400));let freed=0
  h.materials.forEach(m=>m.addEventListener('dispose',()=>freed++));await v.dispose()
  assert.equal(held().length,0);assert.equal(h.sim.guests.length,0);assert.equal(h.world.children.length,0);assert.ok(!h.blocks.includes(v.block));assert.equal(freed,0,'the crowd keeps its materials')
  const early=await town();early.visit.leave();early.step(1/60,FAR);assert.ok(!early.visit.shown,'nobody arrives during an evacuation');await early.visit.dispose()
})
test('only ordinary play invites the visitor, and only the adopted files ship',()=>{
  const start=readFileSync('src/cities/arequipa/start.ts','utf8'),mount=readFileSync('src/cities/arequipa/visitor.ts','utf8')
  assert.match(start,/if\(!pilot&&!requested&&residentData&&walk\.feet&&residents\.ready/);assert.doesNotMatch(start,/^import (?!type).*'\.\/visitor'/m)
  assert.doesNotMatch(mount,/rights-|greet\.bow|turn\./)
})
