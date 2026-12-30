import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {moralFlow,moralTraffic}=await server.ssrLoadModule('/src/sanFrancisco/traffic.ts')
const {crowdSimulation}=await server.ssrLoadModule('/src/pedestrians.ts')
const {roadBarriers}=await server.ssrLoadModule('/src/barriers.ts')
const {fromRoad,moralLine}=await server.ssrLoadModule('/src/bolivar/layout.ts')
const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()
const clear={x:65,z:-177}
function setup(){
  const sim=crowdSimulation()
  const flow=moralFlow(sim)
  const {road,conflict}=sim.crossings.list.find(c=>c.id==='moral')
  const step=(n,player=clear)=>{for(let i=0;i<n;i++)flow.update(.05,player)}
  // CORE_33: cars come from San José, so let one drive up until the crossing waits for it.
  const approach=()=>{let n=0;while(!sim.crossings.state('moral').held){step(1);assert.ok(++n<2000,'no car came')}return n}
  return {sim,flow,road,conflict,step,approach}
}

test('Moral only, decreasing X, hidden ends, repeatable variable gaps and no parked cars',()=>{
  assert.equal(moralFlow(crowdSimulation({district:false})),undefined)
  function trace(){
    const {flow,step,road,sim}=setup()
    const arrivals=[]
    let last
    for(let i=0;i<17000;i++){
      step(1)
      const car=flow.vehicle
      if(car){
        if(last===undefined){assert.ok(car.x-car.w>road.x1+6);arrivals.push(i)}
        else assert.ok(car.x<last)
        if(car.x> -77){assert.equal(car.z,flow.z);assert.ok(car.z-car.d>road.z0 && car.z+car.d<road.z1)}
        // ENV_83: west of Santa Catalina it follows the bends, on the road and on its side of it.
        else if(car.x< -80&&car.x> -250){assert.ok([-1,1].every(s=>fromRoad(car.x,car.z+s*car.d)<=0),`${car.x} ${car.z}`);assert.ok(car.z<moralLine(car.x))}
      }else if(last!==undefined)assert.ok(last+2.14< -252)
      last=car?.x
      for(const id of ['ugarte','zela'])assert.equal(sim.crossings.state(id).held,false)
    }
    assert.ok(arrivals.length>=4)
    assert.notEqual(arrivals[1]-arrivals[0],arrivals[2]-arrivals[1])
    return arrivals
  }
  assert.deepEqual(trace(),trace())
})

test('pause freezes a pass, tour and restart release holds, reduced motion suppresses new passes',()=>{
  const {flow,sim,step,approach}=setup()
  const drive=approach()
  const x=flow.vehicle.x
  assert.ok(sim.crossings.state('moral').held)
  flow.update(0,clear)
  assert.equal(flow.vehicle.x,x)
  step(1,null)
  assert.equal(flow.vehicle,undefined)
  assert.ok(!sim.crossings.state('moral').held)
  for(let i=0;i<1700;i++)flow.update(.1,clear,true)
  assert.equal(flow.vehicle,undefined)
  step(drive)
  assert.equal(flow.vehicle.x,x)
  for(let i=0;i<1700;i++)flow.update(.1,clear,true)
  assert.equal(flow.vehicle,undefined)
  assert.ok(!sim.crossings.state('moral').held)
})

test('player or crossing stroller keeps the car behind the sidewalk, then smooth restart',()=>{
  const {flow,sim,step,conflict}=setup()
  const stroller=sim.people.find(p=>p.pushchair && p.district)
  Object.assign(stroller,{x:68,z:flow.z})
  step(900)
  assert.ok(flow.vehicle.x-flow.vehicle.w>conflict.x1)
  assert.equal(flow.speed,0)
  assert.ok(sim.crossings.state('moral').held)
  stroller.z=-175
  step(80,{x:66,z:flow.z})
  assert.equal(flow.speed,0)
  assert.ok(!sim.crossings.state('moral').held)
  step(1)
  assert.ok(flow.speed>0 && flow.speed<.2)
  step(230)
  assert.ok(flow.vehicle.x<46 && flow.vehicle.x> -56)
  // ENV_83: it drives on to the far side of Villalba.
  let more=0
  while(flow.vehicle){step(1);assert.ok(++more<3000)}
  assert.equal(flow.vehicle,undefined)
  assert.ok(!sim.crossings.state('moral').held)
})

test('live crowd clears multiple passes, including stroller nose and children',()=>{
  const {sim,flow,conflict}=setup()
  let passes=0,inside=false
  for(let i=0;i<17000;i++){
    sim.update(.05,clear)
    flow.update(.05,clear)
    const b=flow.vehicle
    if(!b)continue
    const crossing=b.x-b.w<conflict.x1 && b.x+b.w>conflict.x0
    if(crossing && !inside)passes++
    inside=crossing
    if(crossing)assert.ok(sim.crossings.state('moral').held)
    for(const p of sim.people){
      if(p.gone || !p.district || Math.abs(p.x-b.x)>b.w+.4)continue
      assert.ok(Math.abs(p.z-b.z)>b.d+(p.pushchair?1.15:.3),p.route)
    }
  }
  assert.ok(passes>=3)
})

test('sprint from curb and side arm cannot penetrate a moving or stopped vehicle',()=>{
  for(const side of [true,false]){
    const {flow,step}=setup()
    step(169)
    const {x,z}=flow.vehicle
    const player=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,{x:x-(side?3:6),z:z+(side?3:0)})
    let closest=Infinity
    for(let i=0;i<50;i++){
      const b=flow.vehicle
      player.blocks.push(b)
      player.step(.05,side?0:1,side?-1:0,true)
      player.blocks.pop()
      flow.update(.05,player.feet)
      const gap=Math.hypot(Math.max(0,Math.abs(b.x-player.feet.x)-b.w),Math.max(0,Math.abs(z-player.feet.z)-b.d))
      closest=Math.min(closest,gap)
      assert.ok(gap>.319)
    }
    assert.ok(closest<1)
  }
})

test('visible rail banks leave the full body clear, including both mirrors',()=>{
  const sim=crowdSimulation(),traffic=moralTraffic(sim)
  const rails=roadBarriers()
  rails.updateMatrixWorld()
  for(let i=0;i<95;i++)traffic.update(.05,clear,false)
  const b=traffic.vehicle
  for(const dz of [-b.d,0,b.d]){
    const ray=new Raycaster(new Vector3(100,.94,b.z+dz),new Vector3(-1,0,0),0,185)
    assert.equal(ray.intersectObject(rails,true).length,0)
  }
})

test('the car stops for a person of a mission in the road, and goes on without them (SL_45)',()=>{
  const {sim,flow,step}=setup(),guest={x:-110,z:-186.2,yaw:0,speed:0,role:'browse',gone:false}
  sim.guests.push(guest)
  let n=0
  while(!(flow.vehicle&&flow.vehicle.x<-90)){step(1);assert.ok(++n<4000,'no car came')}
  for(let i=0;i<400;i++){step(1);assert.ok(flow.vehicle.x-flow.vehicle.w>guest.x+.4,'over them at '+flow.vehicle.x)}
  assert.ok(flow.speed<.05)
  // On the sidewalk nobody is in the way.
  guest.z=-181.5;step(200)
  assert.ok(flow.vehicle.x<guest.x-5)
})
