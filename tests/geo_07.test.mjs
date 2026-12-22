import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Raycaster,Vector3} from 'three'
import {study} from '../tools/geo/frontages/build.mjs'
import {metrics} from '../tools/geo/frontages/report.mjs'
import {inside} from '../tools/geo/extract/map.mjs'

const build=await study(),blocks=build(),lots=blocks.flatMap(b=>b.lots)
const hashes=blocks=>blocks.map(b=>metrics(b.batches).sha256)
test('stable independent GEN streams, two materials per block and bounded geometry',()=>{
  assert.deepEqual(hashes(build()),hashes(blocks))
  const other=build(43)
  for(const [i,b] of blocks.entries()){
    assert.equal(b.lots.length,7)
    assert.notEqual(hashes(other)[i],hashes(blocks)[i])
    assert.ok(new Set(b.lots.map(l=>l.spec.family)).size>=2)
    const before=metrics(b.lots.flatMap(l=>[l.stone,l.glass])),after=metrics(b.batches)
    assert.equal(after.draws,2)
    assert.equal(before.triangles,after.triangles)
    assert.ok(after.bytes<=before.bytes+after.triangles*6)
  }
})
test('landmark and mission exclusions preserve neighbours, explicit entry wins',()=>{
  const [a,b,c,d]=lots.map(l=>l.spec.plan.id)
  const [first]=build(42,{[a]:{landmark:'church'},[b]:{mission:'reserved'},[c]:{entry:1,family:'gallery'}})
  assert.deepEqual(first.reserved.map(r=>r.id),[a,b])
  assert.equal(first.lots.length,5)
  assert.equal(first.lots[0].spec.plan.entry,1)
  assert.ok(first.lots[0].spec.plan.gallery)
  assert.equal(first.lots[1].spec.plan.id,d)
  assert.deepEqual(metrics([first.lots[1].stone]),metrics([lots[3].stone]))
  assert.throws(()=>build(42,{[a]:{entry:99}}),/Invalid opening/)
  assert.throws(()=>build(42,{typo:{mission:true}}),/Unknown lot/)
})
test('all vertices inside lot within 0.1 mm float tolerance, closed bodies clear street and adjacent lots',()=>{
  for(const {ring,footprint,point,spec:s,stone,glass} of lots){
    const [nx,nz]=s.normal
    for(const geo of [stone,glass]){
      const p=geo.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i)
        assert.ok(inside([x,z],ring)||inside([x-nx*.0001,z-nz*.0001],ring),s.plan.id)
      }
    }
    for(const corner of footprint)assert.equal(lots.filter(l=>l.footprint!==footprint&&inside(corner,l.footprint)).length,0)
    assert.ok(!inside(point(s.door,s.setback-.01),footprint))
    assert.ok(inside(point(s.door,s.setback+.01),footprint))
  }
})
test('raycast the built ramps, level landings and two ascending stair risers',()=>{
  let count=0
  for(const {spec:s,stone,point,street,lane} of lots){
    const mesh=new Mesh(stone)
    const y=(u,d)=>{
      const [x,z]=point(u,d)
      const hit=new Raycaster(new Vector3(x,s.threshold+1,z),new Vector3(0,-1,0)).intersectObject(mesh)[0]
      assert.ok(hit,[s.plan.id,u,d].join(" "))
      return hit.point.y
    }
    assert.ok(s.opening>=2.08)
    for(const u of [lane-.64,lane,lane+.64]){
      assert.ok(Math.abs(u-s.door)<s.opening/2)
      let prev=street(u)
      for(let j=1;j<=32;j++){
        const h=y(u,s.run*j/32)
        assert.ok(Math.abs(h-prev)<=s.run/32/12+.0001,s.plan.id)
        prev=h
      }
      for(const d of [s.run+.01,s.setback-.08,s.setback+.05])
        assert.ok(Math.abs(y(u,d)-s.threshold)<.0001,[s.plan.id,u-s.door,d,y(u,d)-s.threshold].join(" "))
    }
    if(s.stairs){
      count++
      const steps=[-.4,-.18,.1].map(v=>y(s.door-.65,s.run+v))
      for(let i=1;i<3;i++)assert.ok(steps[i]-steps[i-1]>.08&&steps[i]-steps[i-1]<.15)
    }
  }
  assert.equal(count,5)
})
