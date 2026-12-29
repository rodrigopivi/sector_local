import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {createBicycle}=await server.ssrLoadModule('/src/vehicles/bicycle.ts')
const {collisionLayout,groundSampler}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()

/** Rides 1.5 m up to an edge at z 0 and 1.5 m on. The floor is given by the distance beyond the edge. */
function ride(floor,{speed=0,angle=0,sprint=false,hz=60}={}){
  const a=angle*Math.PI/180,bike=createBicycle({ground:p=>floor(-p.z),blocks:[],start:{x:0,z:0,yaw:a},walkways:false,surface:()=>'paving'})
  bike.place(Math.sin(a)*1.5,Math.cos(a)*1.5,a);bike.state.speed=speed
  let jump=0,tip=0,least=Infinity,y=bike.state.y,pitch=bike.state.pitch
  for(let i=0;i<hz*6 && -bike.state.z<1.5*Math.cos(a) && !bike.state.stopped;i++){
    bike.step(1/hz,{drive:1,brake:0,steer:0,sprint})
    jump=Math.max(jump,Math.abs(bike.state.y-y));y=bike.state.y
    tip=Math.max(tip,Math.abs(bike.state.pitch-pitch));pitch=bike.state.pitch
    least=Math.min(least,bike.state.speed)
  }
  return {stopped:bike.state.stopped,over:-bike.state.z>=1.4*Math.cos(a),jump,tip,least,end:bike.state}
}
// Where the floor rises, and which way. One place out of each part of the city.
const SPOTS=[[-381.25,-460,0.97,-0.22],
  [-247.25,-460,-0.94,0.33],
  [-61.25,-460,-1,0],
  [-52.75,-460,1,0],
  [191.25,-460,-1,-0.02],
  [96,-433.75,0.17,-0.99],
  [-374.25,-382.5,0.99,-0.17],
  [-245.25,-382.5,-1,-0.02],
  [-61.25,-382.5,-1,-0.03],
  [-52.75,-382.5,1,-0.03],
  [74.75,-382.5,1,-0.03],
  [189.25,-382.5,-1,-0.04],
  [277.5,-309.75,0,-1],
  [-376.25,-274.5,0.97,0.25],
  [-245.25,-274.5,-1,-0.03],
  [-61.25,-274.5,-1,-0.03],
  [-52.75,-274.5,1,-0.03],
  [63.75,-274.5,-1,-0.04],
  [193.75,-274.5,1,0],
  [-385.25,-250.5,0.94,0.34],
  [-436.25,-163.5,0.9,0.44],
  [-245.75,-163.5,-1,-0.02],
  [-61.25,-163.5,-1,-0.02],
  [-52.75,-163.5,1,-0.03],
  [71.75,-163.5,1,0.02],
  [184.75,-163.5,-1,-0.07],
  [-382.5,-74.25,0.35,-0.94],
  [-248.25,-53,0.95,0.31],
  [-49.5,-53.25,0,-1],
  [55.5,-53.25,0,-1],
  [-459.25,-52.5,0.97,0.22],
  [-55.25,-52.5,-1,0],
  [186.75,-47.5,0.92,0.39],
  [-312.25,-8.5,0.13,0.99],
  [277.5,0.75,0,1],
  [15.5,55.25,-0.13,0.99],
  [147.5,55.25,0.09,-1],
  [179.25,55.5,-0.99,-0.12],
  [-400.5,55.75,0.43,0.9],
  [-382.5,55.75,0.36,0.93],
  [-268.5,56.25,0,1],
  [-163.5,56.25,0,1],
  [-291.75,166.5,-0.99,-0.15],
  [-174.25,166.5,1,-0.03],
  [-0.75,166.5,1,0],
  [-389.75,172.5,0.88,-0.48]]
const kerb=(rise,bevel=0)=>d=>rise*Math.min(1,Math.max(0,bevel?d/bevel:+(d>0)))
const flight=(rise,tread,n,from=0)=>d=>rise*Math.min(n,Math.max(0,Math.ceil((d-from)/tread)))

test('every height of sidewalk is ridden over, up and down, at any speed and angle',()=>{
  for(const rise of [.04,.08,.12,.16,.18])for(const s of [1,-1])for(const bevel of [0,.1,.3])for(const angle of [0,45,65])for(const [speed,sprint] of [[0],[2],[8],[11,true]]){
    const r=ride(kerb(s*rise,bevel),{speed,angle,sprint}),what=JSON.stringify({rise:s*rise,bevel,angle,speed,r})
    assert.ok(r.over&&!r.stopped,what)
    if(speed===8)assert.ok(r.least>7,'keeps its speed '+what)
  }
})
test('the rider is lifted within a few pictures, not in one',()=>{
  for(const s of [1,-1])for(const speed of [2,8,11]){
    const r=ride(kerb(s*.16),{speed,sprint:speed>8})
    assert.ok(r.jump<.045,`${speed} m/s: ${r.jump}`)
    assert.ok(r.tip<.09,`${speed} m/s pitch: ${r.tip}`)
  }
})
test('a narrow sidewalk is crossed in one go',()=>{
  for(const width of [.6,1,1.4])for(const speed of [0,8])assert.ok(ride(d=>d>0&&d<width?.12:0,{speed}).over,width+' '+speed)
})
test('flights and high edges still stop the bicycle at once',()=>{
  for(const speed of [0,3,8,11]){
    for(const floor of [flight(.15,.3,4),flight(-.15,.3,4),flight(.07,.35,3),flight(.17,.4,2),kerb(.25),kerb(-.25),kerb(.4)]){
      const r=ride(floor,{speed})
      assert.equal(r.stopped,'stairs',speed+' '+floor(.05)+' '+floor(.5))
      assert.ok(-r.end.z<=0)
    }
    // A kerb, one metre of sidewalk, then a flight.
    const r=ride(d=>(d>0?.12:0)+flight(.15,.3,4,.9)(d),{speed})
    assert.equal(r.stopped,'stairs')
    assert.ok(Math.abs(r.end.y)<.14,'not on the flight '+r.end.y)
  }
})
test('sidewalks of the city that used to stop it',()=>{
  const ground=groundSampler(),{blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
  // Straight across, out of a list of 3,833 edges: see tasks/evidence/VEH_05.
  for(const [x,z,gx,gz] of SPOTS)for(const s of [1,-1])for(const speed of [0,8,11]){
    const bike=createBicycle({ground,blocks,start:{x:x-s*gx*1.25,z:z-s*gz*1.25,yaw:Math.atan2(-s*gx,-s*gz)},walkways:false})
    bike.state.speed=speed
    const beyond=()=>s*((bike.state.x-x)*gx+(bike.state.z-z)*gz)
    for(let i=0;i<240 && beyond()<.7;i++){bike.step(1/60,{drive:1,brake:0,steer:0});assert.equal(bike.state.stopped,null,[x,z,s,speed].join())}
    assert.ok(beyond()>=.7,[x,z,s,speed].join())
  }
})
test('garden beds stay closed to the bicycle',()=>{
  const ground=groundSampler()
  for(const [x,z,gx,gz] of [[-15.25,-37,0.87,0.5],[-13.5,-37.25,0,1],[-4.75,-37,-0.71,0.71],[4.75,-37,0.71,0.71],[13.5,-37.25,0,1],[26.25,-36,0.5,0.87]])for(const speed of [0,8]){
    const bike=createBicycle({ground,blocks:[],start:{x:x-gx*1.25,z:z-gz*1.25,yaw:Math.atan2(-gx,-gz)},walkways:false})
    bike.state.speed=speed
    for(let i=0;i<240 && !bike.state.stopped;i++)bike.step(1/60,{drive:1,brake:0,steer:0})
    assert.equal(bike.state.stopped,'stairs')
    assert.ok((bike.state.x-x)*gx+(bike.state.z-z)*gz<0)
  }
})
