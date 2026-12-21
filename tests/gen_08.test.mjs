import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Scene} from 'three/webgpu'
import {blockDistance} from '../tools/generative/baseline.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_08/test-cache'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {pilotBicycle}=await load('generative/adapters/bicycle')
const {validatePack,PackError}=await load('generative/validate')
const {resolvePack,toWorld}=await load('generative/resolve')
const {marketFloor}=await load('mercaderes/route')
const {parkedBicycles}=await load('vehicles/parking')
const {bicycleMaterial,bicycleModel}=await load('vehicles/bicycleModel')
const {createRideControl}=await load('rideControl')
const {clearance}=await load('follow')
const {collisionLayout}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
await server.close()
const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const fixture=read('content/fixtures/gen31/mercaderes')
const bike=read('content/pilot/bicycle')
const families=read('content/fixtures/gen04/families')
const text=JSON.stringify({...fixture,records:fixture.records.map(r=>r.id===bike.id?bike:r)})
const pack=validatePack(text,read('content/fixtures/gen03/cities')[0])
const resolve=changes=>resolvePack(pack,{families,ground:marketFloor,scenario:changes&&
  {id:'author.b',packId:pack.id,contentVersion:2,records:{[bike.id]:changes}}})
const alternative=read('content/fixtures/gen04/scenario').records[bike.id]
const city=collisionLayout(portalDimensions.bays,portalDimensions.floor)
const baseline=read('tasks/evidence/GEN_02/reference')
const sample=baseline.studies[2]
const door=baseline.pilot.bays.find(b=>b.kind==='door')
const near=(v,w,t=1e-5)=>assert.ok(Math.abs(v-w)<t,v+' vs '+w)

test('the stand uses the measured yaw once and matches the measured position',t=>{
  assert.deepEqual(bike,fixture.records.find(r=>r.kind==='bicycle'))
  const scene=resolve()
  const {mesh,block,dispose}=pilotBicycle(scene)
  const stand=sample.anchors['shop.pilot.stand']
  near(mesh.rotation.y,stand.bike.yaw,.000051)
  for(const k of ['x','y','z'])near(mesh.position[k],stand[k],.00051)
  near(block.c,Math.cos(mesh.rotation.y))
  near(block.s,Math.sin(mesh.rotation.y))
  const g=mesh.geometry
  t.diagnostic(JSON.stringify({block,triangles:(g.index?.count??g.attributes.position.count)/3,
    bytes:Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,g.index?.array.byteLength??0)}))
  dispose()
})

function examine(changes){
  const scene=resolve(changes)
  const pilot=pilotBicycle(scene)
  const {mesh,block}=pilot
  const record=scene.records.find(r=>r.id===bike.id)
  const {paint,basket,lean,steer}=record.params
  const original=bicycleModel({paint:parseInt(paint.slice(1),16),basket:basket==='none'?null:basket,frame:record.family},mesh.material)
  original.pose({lean,steer,wheel:0,crank:.9,stand:true})
  const g=mesh.geometry.attributes
  const p=g.position
  let start=0
  for(const [name,part] of Object.entries(original.parts)){
    const geom=part.geometry.clone().applyMatrix4(part.matrix)
    const local=geom.attributes.position
    let bottom=Infinity
    for(let i=0;i<local.count;i++){
      const j=start+i
      // The grounding adjustment changes only height and longitudinal position.
      if(name!=='stand'||lean<=0)near(p.getX(j),local.getX(i))
      if(p.getY(j)<.01){
        assert.ok(Math.abs(p.getX(j))<.635,'ground contact stays off the drain')
        if(name==='stand')assert.equal(Math.sign(p.getX(j)),lean>0?1:-1)
      }
      assert.ok(Math.abs(p.getX(j))<=block.w&&Math.abs(p.getZ(j))<=block.d)
      assert.ok(p.getY(j)+mesh.position.y<=block.top+1e-6)
      bottom=Math.min(bottom,p.getY(j))
    }
    if(['frontWheel','rearWheel','stand'].includes(name))near(bottom,0)
    else assert.ok(bottom>0,name+' penetrates pavement')
    assert.deepEqual(g.color.array.subarray(start*3,(start+local.count)*3),geom.attributes.color.array)
    start+=local.count
    geom.dispose()
  }
  assert.equal(start,p.count)
  const wall=scene.anchors.find(a=>a.id==='market.north.pilot')
  for(const x of [-block.w,block.w])for(const z of [-block.d,block.d]){
    const q=toWorld(record.transform,{x,z,yaw:0})
    near(marketFloor(q.x,q.z),mesh.position.y)
    const outward=-(q.x-wall.x)*Math.sin(wall.yaw)-(q.z-wall.z)*Math.cos(wall.yaw)
    const lateral=(q.x-wall.x)*Math.cos(wall.yaw)-(q.z-wall.z)*Math.sin(wall.yaw)
    assert.ok(lateral<door.from-1,'whole obstacle beyond door and one metre margin')
    assert.ok(outward>2.2,'entire obstacle clears the walking strip '+outward)
    if(Math.abs(lean)<=.12)assert.ok(outward>2.265,'both pilot variants clear the drain')
  }
  const extent=Math.hypot(block.w,block.d)
  assert.ok(city.blocks.every(b=>blockDistance(b,block.x,block.z)>extent),'clear of city solids')
  const entrance=scene.anchors.find(a=>a.id==='shop.pilot.entry')
  const distance=(x,z)=>Math.hypot(Math.max(0,Math.abs((x-block.x)*block.c-(z-block.z)*block.s)-block.w),
    Math.max(0,Math.abs((x-block.x)*block.s+(z-block.z)*block.c)-block.d))
  assert.ok(distance(entrance.x,entrance.z)>2)
  assert.ok(distance(wall.x,wall.z)>2)
  const feet={...sample.shot.player,y:mesh.position.y}
  for(const boom of [3.5,4.6]){
    const reach=boom*Math.cos(.15)
    near(clearance(feet,-Math.sin(wall.yaw),-Math.cos(wall.yaw),reach,feet.y+.94,[...city.blocks,block]),reach)
  }
  return pilot
}

test('tyre and stand contacts, lean, steering, basket, paint, doorway and follow boom',()=>{
  const green=examine(),red=examine(alternative)
  const paintOnly=examine({paint:alternative.paint})
  assert.deepEqual(green.mesh.geometry.attributes.position.array,paintOnly.mesh.geometry.attributes.position.array)
  assert.notDeepEqual(green.mesh.geometry.attributes.color.array,paintOnly.mesh.geometry.attributes.color.array)
  assert.ok(red.mesh.geometry.attributes.position.count<green.mesh.geometry.attributes.position.count)
  for(const b of [green,red,paintOnly])b.dispose()
  for(const lean of [-.3,.3])for(const steer of [-.6,.6])examine({lean,steer}).dispose()
})

test('decorative bicycle has no ride prompt, owns one geometry and borrows shared material',()=>{
  const saved=structuredClone(parkedBicycles)
  const root=new Scene(),shared=bicycleMaterial()
  const b=pilotBicycle(resolve(),shared)
  assert.equal(b.rideable,false)
  assert.equal(b.mesh.material,shared)
  assert.equal(b.mesh.userData.ranges,undefined)
  root.add(b.mesh)
  const ride=createRideControl(root)
  ride.attach([...city.blocks,b.block])
  assert.equal(ride.nearest(b.mesh.position),undefined)
  assert.equal(ride.mount(b.mesh.position,{}),false)
  assert.deepEqual(parkedBicycles,saved)
  assert.equal(city.bicycles.has(b.id),false)
  let freed=0,materials=0
  b.mesh.geometry.addEventListener('dispose',()=>freed++)
  shared.addEventListener('dispose',()=>materials++)
  b.dispose();b.dispose()
  assert.equal(root.children.length,0)
  assert.equal(freed,1)
  assert.equal(materials,0)
  shared.dispose()
  const owned=pilotBicycle(resolve())
  owned.mesh.material.addEventListener('dispose',()=>materials++)
  owned.dispose();owned.dispose()
  assert.equal(materials,2)
})

test('reject duplicate IDs, shifted stands, a second rotation and invalid prop options',()=>{
  for(const change of [(r,s)=>s.records.push(r),r=>r.id=parkedBicycles[0].id,r=>r.transform.yaw+=Math.PI/2,
    (r,s)=>s.anchors.find(a=>a.id===r.anchor).x-=.01,r=>r.params.rideable=true,r=>r.params.stand='lamp',
    r=>r.params.lean=NaN,r=>r.params.steer=.61,r=>r.params.paint='blue',r=>r.params.basket='other']){
    const scene=structuredClone(resolve())
    change(scene.records.find(r=>r.kind==='bicycle'),scene)
    assert.throws(()=>pilotBicycle(scene),e=>e instanceof PackError&&e.code==='bicycle')
  }
})
