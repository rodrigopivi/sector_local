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
const {apron,atrium,atriumLift,cathedralDeck,cathedralLift,eastHeight,cornerPedestal,basilicaSteps,pedestalWrap}=await load('elevations')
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
    // Fourth tread down on the west; the graded east landing on the east.
    near(ground(cathedral.world(sign*47.5,7.6)),sign<0?cathedralDeck-4*apron.rise:eastHeight(47.5,7.6),'side')
  }
  for(let z=14.8;z<19.82;z+=.071)check([stairs],0,z,cathedral.world(0,z))
  for(const x of [-34,0,26])near(ground(cathedral.world(x,-12)),.43+cathedralLift,'nave')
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
test('Zela, the wrapping courses and the garden flight agree with the walking surface',()=>{
  // On the San Francisco crossing (X 69) the floor's 4 mm blend toward the
  // garden level is unpaved cobbles, as before ENV_42; check the flight.
  for(const x of [55.03,59,69,75,80,82.5])
    for(let z=-439;z<(x===69?-436:-431);z+=.077)check(park,x,z)
  // Offset so no sample falls exactly on a riser of the garden flight.
  for(const z of [-437.5,-442,-448,-451])
    for(let x=43.03;x<58;x+=.107)check(park,x,z)
  for(const z of [-142,-212,-321,-417]){
    const {axis}=district.section(z)
    check(park,axis,z)
  }
  // ENV_42: seven courses climb from the Zela sidewalk inside the old fence
  // line. Zela's rising walk buries the lowest ones toward the east.
  const drops=x=>{
    let count=0,last=districtFloor(x,-438.5)
    for(let z=-438.47;z< -434.5;z+=.03){
      const y=districtFloor(x,z)
      if(last-y>.05)count++
      last=y
    }
    return count
  }
  assert.equal(drops(69),atrium.count)
  assert.ok(drops(82)<drops(69))
  // The garden flight keeps every course along the whole side: no ramp.
  for(let z=-440;z>precinct.front;z-=.5){
    let count=0,last=districtFloor(precinct.divide+.05,z)
    for(let x=precinct.divide-.02;x>precinct.divide-2.4;x-=.03){
      const y=districtFloor(x,z)
      if(last-y>.05)count++
      last=y
    }
    assert.equal(count,atrium.count,'garden flight at '+z)
  }
  near(districtFloor(precinct.divide+.5,-445),districtFloor(precinct.divide-3,-445)+atriumLift,'atrium height')
})
test('the garden flight, the atrium and the Zela flight admit a grounded round trip',()=>{
  // ENV_42: no ramp. Up the garden flight through the rail's opening at the
  // corner, across the atrium, down to Zela through the fence and back.
  const {bays,floor}=portalDimensions
  const player=createTraversal(bays,floor,{x:44,z:-440})
  for(const [x,z] of [[57,-440],[69,-440],[69,-431],[69,-440],[57,-440],[44,-440]]){
    for(let i=0;i<500;i++){
      const dx=x-player.feet.x,dz=z-player.feet.z,d=Math.hypot(dx,dz)
      if(d<.1)break
      const y=player.feet.y
      player.step(1/60,dx/d,dz/d,true)
      assert.ok(!player.airborne&&Math.abs(y-player.feet.y)<=atrium.rise+1e-9,JSON.stringify([y,player.feet]))
      if(i===499)assert.fail('blocked '+JSON.stringify(player.feet))
    }
  }
})

// ENV_46: each front corner pedestal reaches the plaza past every tread, and
// the player cannot stand inside it.
test('Cathedral corner pedestals stand on the plaza inside the lowest treads',()=>{
  const blocks=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8).blocks
  const low=basilicaSteps.at(-1)
  for(const side of [-1,1]){
    const p=cornerPedestal(cathedral.length,side)
    near(Math.abs(p.x)+p.w/2,low.right,'outer face meets the lowest side tread')
    near(p.z+p.d/2,basilicaSteps.at(-1-pedestalWrap).front,'the lowest treads wrap its front')
    assert.ok(p.z-p.d/2<apron.front,'it reaches back onto the platform')
    const w=cathedral.world(p.x,p.z)
    assert.ok(blocks.some(b=>{
      const dx=w.x-b.x,dz=w.z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz
      return Math.abs(u)<=b.w && Math.abs(v)<=b.d && b.w*2>=p.w-.01 && b.d*2>=p.d-.01
    }),'collider covers the pedestal')
  }
})
