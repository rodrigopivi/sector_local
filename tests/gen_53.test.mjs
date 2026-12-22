// GEN_53 • Several people live in the plaza with the adopted motion.
import test from 'node:test'
import assert from 'node:assert/strict'
import {town,live,look,V,L} from '../tasks/evidence/GEN_53/life.mjs'

const FAR={x:60,y:.055,z:60},START={x:0,y:.055,z:35},IDS=V.members.map(m=>m.id)
const at=o=>o.actor.root.position

test('the cast differs, has one host, and starts on open paving',()=>{
  const {level,clear}=V.plaza(),looks=V.members.map(m=>m.look(()=>.5))
  assert.ok(V.members.length>=4);assert.equal(new Set(IDS).size,IDS.length);assert.deepEqual(V.members.filter(m=>m.host).map(m=>m.id),['plaza.visitor'])
  assert.ok(looks.some(l=>l.sex)&&looks.some(l=>!l.sex));assert.equal(new Set(looks.map(l=>l.face)).size,looks.length)
  assert.equal(new Set(V.members.map(m=>m.speed)).size,looks.length);assert.ok(Math.max(...looks.map(l=>l.height))-Math.min(...looks.map(l=>l.height))>.1)
  for(const m of V.members){assert.ok(level(m.home));assert.ok(clear(m.home.x,m.home.z)>1)}
})
// Seed 11 stopped someone for good beside a bench, and seed 7 face to face with a walker.
for(const [mode,seed] of [['far',11],['walks',7]])test(`everyone gets on with their day among the crowd: ${mode}`,async()=>{
  const {h,out}=await live({minutes:3,seed,mode}),say=JSON.stringify(out)
  assert.equal(out.people,V.members.length);assert.equal(out.offGround,0,say);assert.equal(out.sharedSeats,0,say)
  assert.ok(out.jump<.03&&out.climb<=.2,say);assert.ok(out.crowdMin>.42&&out.eachOther>.5,say);assert.ok(out.still<40,say)
  for(const e of Object.values(out.each))assert.ok(e.walked>60,say)
  assert.ok(Object.values(out.each).filter(e=>e.sat).length>=2,say);if(mode==='walks'){assert.ok(Object.values(out.each).some(e=>e.greeted),say);assert.ok(out.greetGap>3,say)}
  await h.visit.dispose()
})
test('hands go up one at a time, and only the host walks up',async()=>{
  const h=await town({west:false,market:false});await h.visit.complete;look(h,START);h.step(1/60,START)
  // All of them in a half circle ahead of the player.
  h.visit.list.forEach((o,i)=>o.visitor.reset({x:-3+i*2,z:30}));const began=[],was=new Map()
  while(h.time<30){h.step(1/60,START);for(const o of h.visit.list){const d=o.visitor.state.doing;if(d==='greet'&&was.get(o)!=='greet')began.push([o.actor.id,h.time]);was.set(o,d)}}
  assert.ok(new Set(began.map(b=>b[0])).size>=2,JSON.stringify(began));for(let i=1;i<began.length;i++)assert.ok(began[i][1]-began[i-1][1]>5.9,JSON.stringify(began))
  await h.visit.dispose()
  const g=await town({west:false,market:false,cast:[V.members[1]]});look(g,START);let least=99
  while(g.time<40){g.step(1/60,START);const s=g.visit.list[0].visitor.state;if(s.doing==='walk'&&!s.seat)least=Math.min(least,Math.hypot(at(g.visit.list[0]).x-START.x,at(g.visit.list[0]).z-START.z))}
  assert.ok(least>3,'passes at '+least);await g.visit.dispose()
})
test('the others wait for the crowd, and nobody appears right in front of the player',async()=>{
  let ready=false
  const home=V.members[1].home,p={x:home.x,y:.055,z:home.z+6},g=await town({west:false,market:false,ready:()=>ready});look(g,p);g.step(1/60,p)
  assert.equal(g.visit.list.length,1);await new Promise(r=>setTimeout(r,600));assert.equal(g.visit.list.length,1);ready=true;await g.visit.complete;assert.equal(g.visit.list.length,V.members.length)
  g.step(1/60,p);const o=g.visit.list[1];if(o.shown)assert.ok(Math.hypot(at(o).x-p.x,at(o).z-p.z)>6)
  await g.visit.dispose()
})
test('evacuation, return and teardown cover everyone, also those still to come',async()=>{
  const h=await town({seed:11}),held=()=>L.gardenPlaces.filter(s=>IDS.includes(h.sim.places.holder(s.id)))
  await h.visit.complete;while(h.time<60)h.step(1/60,FAR);assert.equal(h.sim.guests.length,V.members.length)
  h.sim.evacuate();h.visit.leave();const end=h.time+90;while(h.time<end&&h.sim.guests.length)h.step(1/60,FAR)
  assert.equal(h.sim.guests.length,0);assert.equal(held().length,0)
  h.visit.restore();h.sim.restore();for(let i=0;i<60;i++)h.step(1/60,FAR);assert.equal(h.sim.guests.length,V.members.length)
  await h.visit.dispose();assert.equal(h.sim.guests.length,0);assert.equal(held().length,0);assert.equal(h.world.children.length,0);assert.equal(h.blocks.length,0)
  const early=await town({west:false,market:false});early.visit.leave();await early.visit.complete;for(let i=0;i<60;i++)early.step(1/60,FAR);assert.equal(early.sim.guests.length,0,'nobody arrives during an evacuation');await early.visit.dispose()
  const gone=await town({west:false,market:false});await gone.visit.dispose();assert.equal(gone.world.children.length,0)
})
test('one who cannot be cast stays away and the rest come',async()=>{
  const warn=console.warn,said=[];console.warn=(...a)=>said.push(String(a[0]))
  try{const h=await town({west:false,market:false,cast:[V.members[0],{...V.members[1],look(){throw Error('no look')}},V.members[2]]});await h.visit.complete
    assert.deepEqual(h.visit.list.map(o=>o.actor.id),[IDS[0],IDS[2]]);assert.deepEqual(said,[IDS[1]]);await h.visit.dispose();assert.equal(h.world.children.length,0)
  }finally{console.warn=warn}
})
