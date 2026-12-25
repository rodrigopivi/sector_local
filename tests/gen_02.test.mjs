// GEN_02: the pinned post-ENV_58 Mercaderes reference and pilot placement.
// A failure here means Mercaderes outputs moved. Review the change against
// tasks/evidence/GEN_02/README.md before re-pinning reference.json; never
// regenerate it silently.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PILOT,place,resolveAnchors,blockDistance,reference} from '../tools/generative/baseline.mjs'
// CORE_33: this file guards building code against a pinned older map, so load that map.
globalThis.location={search:'?jerusalen=off&moran=off&grau=off&interiors=off&north=off'}

const pinned=JSON.parse(readFileSync('tasks/evidence/GEN_02/reference.json','utf8'))
const live=await reference('.')

test('the contract transform matches content/schema/README.md',()=>{
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' vs '+b)
  // Yaw zero: local −Z is world −Z.
  let p=place({x:1,z:2,yaw:0},{x:3,z:-4,yaw:0})
  near(p.x,4);near(p.z,-2)
  // Owner yaw a adds cos(a)x + sin(a)z to X and −sin(a)x + cos(a)z to Z.
  p=place({x:0,z:0,yaw:Math.PI/2},{x:1,z:-2,yaw:Math.PI})
  near(p.x,-2);near(p.z,-1);near(p.yaw,-Math.PI/2)
  assert.throws(()=>resolveAnchors({catalog:{anchors:[{id:'a',frame:'local',owner:'r',x:0,y:0,z:0,yaw:0,ground:'sample',clearanceM:0}]},
    records:[{kind:'frontage',id:'r',anchor:'a'}]},()=>0),/cycle/)
  near(blockDistance({x:0,z:0,c:1,s:0,w:1,d:1},3,0),2)
  near(blockDistance({x:0,z:0,c:1,s:0,w:1,d:1},0,0),-1)
})

test('parcels, geometry buffers, lights, collisions and floor match the pinned reference exactly',()=>{
  const {reference:a,pilot}=live,{reference:b}=pinned
  assert.deepEqual(a.parcels,b.parcels)
  assert.equal(a.meshes.length,8)
  assert.equal(a.meshes.length,b.meshes.length)
  for(const [i,m] of a.meshes.entries())assert.deepEqual(m,b.meshes[i],'mesh '+i)
  assert.equal(a.bufferBytes,b.bufferBytes)
  assert.equal(a.triangles,b.triangles)
  assert.deepEqual(a.lights,b.lights)
  // MOD_20: the reference was pinned with the church before the Blender model. DCC_20 left out one footprint,
  // the invented arch right of its front. Nothing else in the list moved.
  assert.deepEqual(b.collisions,{count:629,sha256:'a610aa3cffabfd970d3ba02e4aa1907480a4b2d74aff6f908b4c96c720effb70'})
  assert.deepEqual(a.collisions,{count:628,sha256:'6df81b12d4db30bed978f661d115e30d3a98624459e86e65536cac387237d0be'})
  assert.deepEqual(pilot.floor,pinned.pilot.floor)
  assert.deepEqual(pilot.parcel,pinned.pilot.parcel)
  assert.deepEqual(live.repeatable,{sameProcess:true,afterControl:true})
})

test('the known seed change alters only the pilot block, never lights or collisions',()=>{
  const c=live.seedControl
  assert.deepEqual(c,pinned.seedControl)
  assert.equal(c.from,7)
  assert.equal(c.parcelsChanged,true)
  assert.equal(c.lightsChanged,false)
  assert.equal(c.collisionsChanged,false)
  // Block one's masonry batch and its glass panes; the other blocks are untouched.
  assert.deepEqual(c.meshesChanged.map(m=>m.index),[0,1])
  assert.deepEqual(c.meshesChanged[1].buffers,['paneInfo'])
})

test('the pilot lot is block one north, X 116.6–129, a three-bay display with a central door',()=>{
  const {parcel,bays,face}=live.pilot
  assert.deepEqual({block:parcel.block,side:parcel.side,start:parcel.start,end:parcel.end,style:parcel.style},
    {...PILOT,style:'display'})
  assert.deepEqual(bays.map(b=>b.kind),['window','door','window'])
  assert.deepEqual(bays.map(b=>b.lit),[true,null,false])
  // The façade faces the street (+Z): the contract yaw for that is ≈ π − 0.056.
  assert.ok(Math.abs(face.facingYaw-Math.atan2(-parcel.nx,-parcel.nz))<1e-4)
  assert.ok(face.facingYaw>3.08 && face.facingYaw<3.09)
})

test('as frozen, yaw zero places the pilot anchors inside the building',()=>{
  const [frozen]=live.studies
  for(const id of ['shop.pilot.entry','shop.pilot.counter','shop.pilot.stand']){
    const a=frozen.anchors[id]
    assert.ok(a.v<0,id+' is behind the façade')
    assert.equal(a.walkable,false,id)
  }
})

test('proposed anchors stand on sampled ground with clear door, path, furniture, residents and camera',()=>{
  const proposed=live.studies[2],{anchors,shot}=proposed
  for(const [id,a] of Object.entries(anchors)){
    if(id==='keeper.pilot.gaze' || id==='market.north.pilot')continue
    assert.equal(a.walkable,true,id)
    assert.ok(Math.abs(a.y-a.ground)<1e-9,id)
    assert.ok(a.clearance.solid>=.4,id+' solid '+a.clearance.solid)
    assert.ok(a.clearance.furniture.d>=2,id)
    assert.ok(a.clearance.shopper>=1.5,id)
    // The flush strip drain may pass under the entry trigger, not under a body or wheel.
    if(id!=='shop.pilot.entry')assert.ok(a.clearance.drain>=.2,id+' drain '+a.clearance.drain)
  }
  const keeper=anchors['shop.pilot.counter'],stand=anchors['shop.pilot.stand'],entry=anchors['shop.pilot.entry']
  // The entry trigger sits clear in front of the door; the keeper stays off it.
  assert.ok(entry.v>=1.5 && Math.abs(entry.u)<.01)
  assert.ok(keeper.clearance.doorApron>=.3 && keeper.v<=1)
  // The bicycle rests on the furniture line, out of the 2.2 m clear strip and off the walk.
  assert.equal(stand.inClearStrip,false)
  assert.ok(stand.clearance.doorApron>=1.5 && stand.clearance.route.d>=2)
  assert.ok(stand.bike.fromKeeper>=3 && stand.bike.fromEntry>=2)
  // The over-the-shoulder study and both follow booms are unobstructed.
  assert.equal(shot.sightBlockedSamples,0)
  assert.ok(shot.solid>=2 && shot.distance>1.5 && shot.distance<3)
  assert.ok(shot.followBoom.walk>3.4 && shot.followBoom.ride>4.5)
  assert.deepEqual(proposed,pinned.studies[2])
})
