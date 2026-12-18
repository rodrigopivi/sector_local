import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {cathedral,groundSampler,createTraversal}=await load('traversal')
const {district,precinct,districtFloor}=await load('sanFrancisco/contracts')
const {portalDimensions}=await load('portalStairs')
const {cobbles,cathedralPaving,passagePaving,parkPaving}=await load('terraces')
const {routeWalks}=await load('sanFrancisco/route')
const {sidewalkPaving}=await load('passageDining')
await server.close()
const ground=groundSampler()
const road=new Mesh(cobbles()),stairs=new Mesh(cathedralPaving())
const lane=[road,new Mesh(passagePaving()),new Mesh(sidewalkPaving())]
const park=[road,new Mesh(parkPaving()),new Mesh(routeWalks())]
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<.002,msg+' '+a+' vs '+b)
function check(meshes,x,z,p={x,z}){
  const hit=new Raycaster(new Vector3(x,5,z),new Vector3(0,-1,0)).intersectObjects(meshes)[0]
  assert.ok(hit,'missing surface at '+[x,z])
  near(hit.point.y,ground(p),'ground mismatch at '+[x,z])
}
test('level Cathedral and unequal lateral flights meet the graded east landing',()=>{
  for(const sign of [-1,1]){
    let drops=0,previous
    for(let u=45.9;u<48.14;u+=.063){
      const p=cathedral.world(sign*u,7.6)
      check([stairs],sign*u,7.6,p)
      const y=ground(p)
      if(previous-y>.06)drops++
      previous=y
    }
    // Include the last west drop to the street at the outer edge.
    if(previous-ground(cathedral.world(sign*48.22,7.6))>.06)drops++
    assert.equal(drops,sign<0?6:3)
    near(ground(cathedral.world(sign*47.5,7.6)),sign<0?.35:.46475,'side')
  }
  for(let z=14.8;z<19.82;z+=.071)check([stairs],0,z,cathedral.world(0,z))
  for(const x of [-34,0,26])near(ground(cathedral.world(x,-12)),1.15,'nave')
})
test('passage cobbles stay under the six treads and the smooth bypass',()=>{
  for(const z of [-120.75,-122.45,-118.9]){
    let jumps=0
    for(let x=-31;x< -18;x+=.041){
      check(lane,x,z)
      const delta=ground({x,z})-ground({x:x-.041,z})
      assert.ok(delta>=0&&delta<.101)
      if(delta>.05)jumps++
    }
    assert.equal(jumps,z===-120.75?6:0)
  }
  for(let z=-126.5;z< -75;z+=.23)check(lane,-55,z)
})
test('Zela, the wrapping courses and the garden incline agree with the walking surface',()=>{
  for(const x of [55.03,59,69,75,80,82.5])
    for(let z=-437;z< -431;z+=.077)check(park,x,z)
  for(const z of [-437.5,-442,-448,-451])
    for(let x=43;x<58;x+=.107)check(park,x,z)
  for(const z of [-142,-212,-321,-417]){
    const {axis}=district.section(z)
    check(park,axis,z)
  }
  const drops=x=>{
    let count=0,last=districtFloor(x,-436.01)
    for(let z=-435.99;z< -434.5;z+=.03){
      const y=districtFloor(x,z)
      if(last-y>.05)count++
      last=y
    }
    return count
  }
  assert.equal(drops(69),5)
  assert.ok(drops(82)<drops(69))
  const x=precinct.divide-.22
  assert.ok(districtFloor(x,-448)>districtFloor(x,-437))
})
test('the park ramp and gate admit a grounded round trip',()=>{
  const {bays,floor}=portalDimensions
  const player=createTraversal(bays,floor,{x:44,z:-448})
  for(const [x,z] of [[57,-448],[57,-437.5],[69,-437.5],[69,-431],[69,-438],[57,-438],[57,-448],[44,-448]]){
    for(let i=0;i<500;i++){
      const dx=x-player.feet.x,dz=z-player.feet.z,d=Math.hypot(dx,dz)
      if(d<.1)break
      const y=player.feet.y
      player.step(1/60,dx/d,dz/d,true)
      assert.ok(!player.airborne&&Math.abs(y-player.feet.y)<.125,JSON.stringify([y,player.feet]))
      if(i===499)assert.fail('blocked '+JSON.stringify(player.feet))
    }
  }
})
