import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,PerspectiveCamera,Raycaster,Texture,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {district:l,precinct,districtName,districtFloor,routeBase,atriumEdge}=await load('sanFrancisco/contracts')
const {atrium}=await load('elevations')
const {buildDistrict,routeWalks}=await load('sanFrancisco/route')
const {createTraversal}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {followCamera}=await load('follow')
const {clearance}=await load('rain')
await server.close()
const player=p=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x:p.x,z:p.z})
const path=id=>l.paths.find(p=>p.id===id).samples

test('the long route stays outside the nave and the park branches from the gate',()=>{
  for(const c of l.crossings){
    assert.equal(districtName(l.section(c.z).axis,c.z),c.name)
    assert.ok(clearance(l.section(c.z).axis,c.z)>1)
  }
  for(const [x,z] of [[65,-145],[67,-230],[70,-420],[69,-440],[25,-461]])assert.ok(clearance(x,z)>1)
  assert.ok(clearance(69,-460)<0)
  assert.equal(districtName(61,-129),'Calle San Francisco')
  assert.equal(districtName(69,-443),'Templo de San Francisco')
  assert.equal(districtName(23,-461),'Plaza San Francisco')
})

for(const id of ['left-walk','centre','right-walk'])for(const sprint of [false,true]){
  test(id+' round trip at '+(sprint?'sprint':'walk')+' pace',()=>{
    const start={x:64.8,z:-121},p=player(start)
    const outbound=path(id).filter(s=>s.z>=l.crossings[2].z)
    const park=[...path('park-link').slice(1),{x:24,z:-442},{x:24,z:-478}]
    const fence=l.church.fence
    const dt=1/60
    for(const goal of [...outbound,path('forecourt')[0],fence,{x:69,z:-452},fence,
      ...park,...park.slice(0,-1).reverse(),fence,path('forecourt')[0],...outbound.reverse(),start]){
      for(let i=0;i<1800;i++){
        const dx=goal.x-p.feet.x,dz=goal.z-p.feet.z,d=Math.hypot(dx,dz)
        if(d<.14)break
        const amount=sprint?Math.min(1,Math.sqrt(d*.6)):.86
        const y=p.feet.y
        p.step(dt,amount*dx/d,amount*dz/d,sprint)
        // ENV_42: the church flights rise 15 cm a course.
        assert.ok(Math.abs(p.feet.y-y)<(p.feet.z< -434?atrium.rise+.001:.08),JSON.stringify([p.feet,y,goal]))
        assert.equal(p.airborne,false)
        if(i===1799)assert.fail('blocked '+JSON.stringify([p.feet,goal]))
      }
    }
  })
}

test('follow boom retracts on both sidewalks, including the narrow approach',()=>{
  const camera=new PerspectiveCamera()
  for(const id of ['left-walk','right-walk'])for(const s of path(id)){
    const p=player(s),rig=followCamera(camera,p.blocks)
    rig.zoom(1200)
    for(let i=0;i<16;i++){
      rig.orbit(Math.PI/8/.005,0)
      rig.follow(p.feet,1/60,true)
      const {x,z,y}=camera.position
      assert.ok(y>1)
      for(const b of p.blocks){
        if(y>b.top)continue
        const dx=x-b.x,dz=z-b.z
        assert.ok(Math.abs(dx*b.c-dz*b.s)>=b.w || Math.abs(dx*b.s+dz*b.c)>=b.d)
      }
    }
  }
})

test('preview keeps the portal visible and sampled sidewalks match the ground solver',()=>{
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const preview=buildDistrict({layout:l,stone})
  preview.group.updateMatrixWorld()
  const g=routeWalks(),v=g.getAttribute('position')
  for(let i=0;i<v.count;i++){
    const h=routeBase(v.getX(i),v.getZ(i))
    if(h!==undefined)assert.ok(Math.abs(h-v.getY(i))<.0001)
  }
  const eye=new Vector3(...l.cameras[0].position)
  const target=new Vector3(69,3,precinct.front)
  const ray=new Raycaster(eye,target.clone().sub(eye).normalize())
  const hits=ray.intersectObject(preview.group,true)
  assert.ok(hits.length && hits[0].distance>330)
  assert.equal(precinct.south,l.church.fence.z)
})

test('park perimeter, church door, railing and west annex stop sprint jumps',()=>{
  const {west,east,north,south,divide,front}=precinct
  // The Zela rail stands at the top of the flight (ENV_42).
  for(const [x,z,dx,dz,bound] of [[69,front+3,0,-1,front],[60,south+3,0,-1,atriumEdge],
    [west+3,-463,-1,0,west],[25,north+3,0,-1,north],[divide-3,-469,1,0,divide],
    [east-3,-445,1,0,east]]){
    const p=player({x,z})
    for(let i=0;i<45;i++){
      p.step(1/30,dx,dz,true,i===5)
      const gap=(bound-(dx?p.feet.x:p.feet.z))*(dx||dz)
      assert.ok(gap>=.319)
      if(i===44)assert.ok(gap<.42)
    }
  }
})
