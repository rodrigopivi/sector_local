import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {createBicycle}=await load("vehicles/bicycle")
const {streets}=await load("streets")
const {marketPaving,marketBuildings}=await load('mercaderes/build')
const {market,runs,marketName,marketFloor,marketRoute}=await load('mercaderes/route')
const {cobbles}=await load('terraces')
const {sidewalkPaving}=await load('passageDining')
const {groundSampler,createTraversal,radius}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {followCamera}=await load('follow')
const {surfaceAt}=await load('vehicles/surface')
const {passageClearance}=await load('rain')
await server.close()
const player=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const near=(a,b,eps=.001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)

test('visible paving and ground agree across the old rail, return and old ground boundary',()=>{
  const meshes=[cobbles(),sidewalkPaving(),marketPaving()].map(g=>new Mesh(g))
  const ground=groundSampler()
  for(const x of [73.99,74.01,74.3,75.5,76.8,77.1,88,116.6,125,146.6,149.99,150.01,176,185.1,260,308.4,432,481,548]){
    const {north,south}=market.section(x)
    for(let z=north+.017;z<south;z+=.057){
      const hit=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0),0,2).intersectObjects(meshes)
      assert.ok(hit.length,'missing paving '+[x,z])
      near(hit[0].point.y,ground({x,z}),.01)
      if(x>74){
        assert.ok(hit.every(h=>h.object===meshes[2]),'overlap '+[x,z])
        assert.equal(surfaceAt({x,z},ground({x,z})),'paving')
      }
    }
  }
})

test('sprint out and walk back on centre and both side strips without airborne frames',()=>{
  for(const side of [-1,0,1]){
    const line=x=>{
      const s=market.section(x)
      return side===0?s.z:side<0?s.north+1.1:s.south-1.1
    }
    const p=player(71,line(71))
    for(const direction of [1,-1]){
      const target=direction===1?548:71
      for(let i=0;i<7500 && (target-p.feet.x)*direction>.1;i++){
        const v=line(p.feet.x+direction)-p.feet.z
        p.step(1/30,direction,v,direction>0)
        assert.equal(p.airborne,false)
        near(p.feet.z,line(p.feet.x),.2)
      }
      near(p.feet.x,target,.4)
    }
  }
})

test('diagonal jumps stop inside the Colón rail and camera orbits stay in the street',()=>{
  for(const sign of [-1,1]){
    const p=player(546,-62.35+sign*2)
    for(let i=0;i<30;i++)p.step(.1,1,sign,true,i===0)
    near(p.feet.x,marketRoute.face-radius,.02)
    const camera=new PerspectiveCamera(),rig=followCamera(camera,p.blocks)
    for(const x of [75,99,125,145,150,185,308,432,520,p.feet.x]){
      const s=market.section(x)
      const z=sign===1?s.south-.65:s.north+.65
      for(let i=0;i<48;i++){
        rig.center(i*Math.PI/24)
        rig.follow({x,y:marketFloor(x,z),z},1/60,true)
        const q=camera.position
        assert.ok(q.x<marketRoute.face)
        if(q.x>74)assert.ok(q.y>marketFloor(q.x,q.z)+.15)
      }
    }
  }
})

test('rain reaches open paving and stays away from the shops',()=>{
  for(let x=75;x<marketRoute.face;x+=.5){
    const s=market.section(x)
    assert.ok(passageClearance(x,s.z)>1)
    // North of the street, the mouth of Jerusalén is wider than the south one.
    const j=market.crossings[0],mouth=x>j.x1&&x<=j.north1
    if(!s.junction&&!mouth)for(const z of [s.north+.5,s.south-.5])assert.ok(passageClearance(x,z)<0)
  }
})

test('the full scenery builds and lights every block without querying beyond Colón',async()=>{
  const {MeshStandardMaterial,Texture}=await import('three/webgpu')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const {group,lights}=marketBuildings(stone)
  const scenery=[group,streets(stone)]
  for(const object of scenery)object.updateMatrixWorld()
  for(const {a,b} of runs.filter(r=>r.side==='north')){
    const start=new Vector3(a.x,1.59,market.section(a.x).z)
    const end=new Vector3(b.x,1.59,market.section(b.x).z)
    const ray=new Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end))
    assert.equal(ray.intersectObjects(scenery,true).length,0,'blocked sightline at '+a.x)
  }
  assert.equal(group.children.length,8)
  for(const lot of market.lots)assert.ok(lights.some(l=>l.x>lot.x0 && l.x<lot.x1 &&
    (lot.side==='north'?l.z<market.section(l.x).z:l.z>market.section(l.x).z)))
  for(const mesh of group.children){
    mesh.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius))
  }
})

test('all four closed arms have wet paving, named returns, side walls and a retreat from each barrier',()=>{
  const mesh=new Mesh(marketPaving())
  // Jerusalén (CORE_33) and San Juan de Dios (ENV_74) are open. Their tests are in env_69 and env_74.
  for(const j of market.crossings.slice(1,3))for(const d of [-1,1]){
    const p=player(j.x,j.z)
    for(let i=0;i<50;i++)p.step(.1,0,d,true)
    near(p.feet.z,(d<0?j.z0:j.z1)-d*(.36+radius),.02)
    assert.equal(marketName(p.feet.x,p.feet.z),'Calle '+(d<0?j.north:j.south))
    for(const side of [-1,1]){
      const z=j.z+9*d,q=player(j.x,z)
      assert.ok(passageClearance(j.x,z)>1)
      const ray=new Raycaster(new Vector3(j.x,1,z),new Vector3(0,-1,0))
      near(ray.intersectObject(mesh)[0].point.y,marketFloor(j.x,z))
      for(let i=0;i<20;i++)q.step(.1,side,0,true)
      near(q.feet.x,(side<0?j.x0:j.x1)-side*(.2+radius),.02)
    }
    for(let i=0;i<100 && (p.feet.z-j.z)*d>.1;i++)p.step(.05,0,-d,true)
    assert.equal(marketName(p.feet.x,p.feet.z),'Calle Mercaderes')
  }
  for(const c of market.corridors){
    const p=player(c.x,c.z-2)
    for(let i=0;i<20;i++)p.step(.1,0,1,true)
    assert.ok(p.feet.z<c.z-radius)
    assert.equal(marketFloor(c.x,c.z+.1),undefined)
  }
  assert.equal(market.corridors.length,3)
  assert.equal(marketFloor(market.crossings[3].x,-62.3),undefined)
})

test('the existing bicycle can cross on the separate Jerusalén alignment in both directions',()=>{
  const {cycle,z}=market.crossings[0]
  for(const d of [-1,1])for(const x of [cycle.x-.42,cycle.x,cycle.x+.42]){
    const bike=createBicycle({ground:groundSampler(),blocks:player(x,z).blocks,start:{x,z:z-d*9,yaw:d===1?Math.PI:0}})
    for(let i=0;i<600 && (bike.state.z-z)*d<9;i++)bike.step(1/60,{drive:1,brake:0,steer:0})
    assert.ok((bike.state.z-z)*d>=9)
    near(bike.state.x,x)
  }
})
