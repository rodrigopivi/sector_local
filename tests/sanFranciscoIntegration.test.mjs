import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture,Raycaster,Vector3,Matrix4} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {buildDistrict,walkingSurface}=await load('sanFrancisco/route'),{parkCircuit}=await load('sanFrancisco/park')
const {district}=await load('sanFrancisco/contracts')
const {SEAT}=await load('sanFrancisco/park')
const {createTraversal,groundSampler}=await load('traversal')
const {portalDimensions:{bays,floor}}=await load('portalStairs')
await server.close()
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const {group,lights,seats,solids}=buildDistrict({layout:district,stone})
group.updateMatrixWorld()
const ground=groundSampler()
const player=(x,z)=>createTraversal(bays,floor,{x,z})

test('the same assembled footprints reach movement and camera, including all 62 planted boxes',()=>{
  const {blocks}=player(69,-442)
  for(const b of solids){
    assert.ok(blocks.some(k=>k.x===b.x&&k.z===b.z&&k.w===b.width/2&&k.d===b.depth/2&&
      k.top===b.top&&k.s===Math.sin(b.yaw)&&k.c===Math.cos(b.yaw)))
  }
  const boxes=group.getObjectByName('Jardineras')
  assert.equal(boxes.count,62)
  for(let i=0;i<boxes.count;i++){
    const m=new Matrix4()
    boxes.getMatrixAt(i,m)
    const {x,y,z}=new Vector3().setFromMatrixPosition(m)
    const b=solids.find(p=>Math.hypot(x-p.x,z-p.z)<.0001)
    assert.ok(b&&b.top>y+1.3&&Math.abs(y-walkingSurface(x,z))<.001)
  }
  assert.equal(lights.length,19)
  assert.equal(seats.length,6)
  assert.equal(group.children.length,5)
})

test('apron steps and guarded ramp support player, shoes and follow camera at the visible heights',()=>{
  for(const x of [69,75])for(let j=0;j<93;j++){
    const z=district.church.portal.z+.19+j*.1
    const h=walkingSurface(x,z),p=player(x,z)
    const hit=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0)).intersectObject(group)[0]
    if(h>walkingSurface(69,-442))assert.ok(hit&&Math.abs(hit.point.y-h)<.001)
    assert.equal(h,p.feet.y)
    assert.equal(h,ground({x,z}))
    assert.equal(h,p.blocks.stairClearance(x,z))
  }
})

test('walk the published garden circuit in both directions through the integrated geometry',()=>{
  const samples=parkCircuit.map(([x,z])=>({x,z}))
  const p=player(samples[0].x,samples[0].z)
  for(const target of [...samples,...samples.slice().reverse()]){
    for(let i=0;i<1000;i++){
      const x=target.x-p.feet.x,z=target.z-p.feet.z,d=Math.hypot(x,z)
      if(d<.12)break
      p.step(1/60,x/d,z/d,true,i===4)
      if(i===999)assert.fail('blocked at '+JSON.stringify(p.feet))
    }
    p.stop()
  }
})

test('all façade solids back a visible wall and all park seats remain reachable',()=>{
  const front=group.children[0]
  for(const b of solids.slice(0,59)){
    const n=new Vector3(Math.cos(b.yaw),0,-Math.sin(b.yaw))
    const origin=new Vector3(b.x,district.section(b.z).street+1.6,b.z).addScaledVector(n,2)
    const hit=new Raycaster(origin,n.negate(),0,2.5).intersectObject(front)[0]
    assert.ok(hit&&hit.distance>=1.1,JSON.stringify([b,hit?.distance]))
  }
  for(const seat of seats){
    const facing=Math.sign(Math.sin(seat.yaw))
    const p=player(seat.x+1.4*facing,seat.z)
    for(let i=0;i<90;i++)p.step(1/60,-facing,0,false)
    assert.ok(Math.abs(Math.abs(p.feet.x-seat.x)-.64)<.01)
    // ENV_44: the main plaza's iron bench, seat top 0.51 m above the paving.
    assert.ok(Math.abs(seat.y-p.feet.y-SEAT)<.001)
  }
})
