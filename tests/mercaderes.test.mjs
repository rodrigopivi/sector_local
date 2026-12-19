import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {marketPaving}=await load('mercaderes/build')
const {market,marketFloor,firstBlock}=await load('mercaderes/route')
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
  for(const x of [73.99,74.01,74.3,75.5,76.8,77.1,88,116.6,125,146.6,149.99,150.01,176]){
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
      const target=direction===1?177:71
      for(let i=0;i<2000 && (target-p.feet.x)*direction>.1;i++){
        const v=line(p.feet.x+direction)-p.feet.z
        p.step(1/30,direction,v,direction>0)
        assert.equal(p.airborne,false)
        near(p.feet.z,line(p.feet.x),.2)
      }
      near(p.feet.x,target,.4)
    }
  }
})

test('diagonal jumps stop inside the temporary rail and camera orbits stay in the street',()=>{
  for(const sign of [-1,1]){
    const p=player(177,-64.55+sign*2)
    for(let i=0;i<30;i++)p.step(.1,1,sign,true,i===0)
    near(p.feet.x,firstBlock.face-radius,.02)
    const camera=new PerspectiveCamera(),rig=followCamera(camera,p.blocks)
    for(const x of [75,99,125,145,150,p.feet.x]){
      const s=market.section(x)
      const z=sign===1?s.south-.65:s.north+.65
      for(let i=0;i<48;i++){
        rig.center(i*Math.PI/24)
        rig.follow({x,y:marketFloor(x,z),z},1/60,true)
        const q=camera.position
        assert.ok(q.x<firstBlock.face)
        if(q.x>74)assert.ok(q.y>marketFloor(q.x,q.z)+.15)
      }
    }
  }
})

test('rain reaches open paving and stays away from the shops',()=>{
  for(let x=75;x<180;x+=.5){
    const s=market.section(x)
    assert.ok(passageClearance(x,s.z)>1)
    for(const z of [s.north+.5,s.south-.5])assert.ok(passageClearance(x,z)<0)
  }
})
