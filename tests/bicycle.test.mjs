import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'vite'

// VEH_01: bicycle speeds, braking, turning, lean and the map's floor rules.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {createBicycle,BICYCLE}=await server.ssrLoadModule('/src/vehicles/bicycle.ts')
const {groundSampler,collisionLayout}=await server.ssrLoadModule('/src/traversal.ts')
const {district}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts')
const {estimates}=await server.ssrLoadModule('/src/plaza.ts')
const {parkedBicycles}=await server.ssrLoadModule('/src/vehicles/parking.ts')
const {parkedBicyclesMesh}=await server.ssrLoadModule('/src/vehicles/bicycleModel.ts')
const {createRideControl}=await server.ssrLoadModule('/src/rideControl.ts')
const {Scene}=await server.ssrLoadModule('three/webgpu')
await server.close()

const g=9.81
const flat=()=>0
const open=(o={})=>createBicycle({ground:flat,blocks:[],start:{x:0,z:35,yaw:0},walkways:false,surface:()=>'paving',...o})
const ride=(bike,seconds,controls,hz=60)=>{for(let i=0;i<Math.round(seconds*hz);i++)bike.step(1/hz,controls)}
const pedal={drive:1,brake:0,steer:0},sprint={...pedal,sprint:true},coast={drive:0,brake:0,steer:0}
const ground=groundSampler()
const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
const map=(start,o={})=>createBicycle({ground,blocks,start,...o})

test('pedalling reaches a brisk cruise and a sprint well above the walker\'s run (VEH_03)',()=>{
  const bike=open()
  ride(bike,1,pedal)
  const first=bike.state.speed
  assert.ok(first>2.3 && first<3.6,'first second '+first)
  ride(bike,3,pedal)
  assert.ok(bike.state.speed>7.6,'cruise within 4 s '+bike.state.speed)
  ride(bike,56,pedal)
  const cruise=bike.state.speed
  assert.ok(cruise>7.6 && cruise<8.4,'cruise '+cruise)
  assert.ok(Math.abs(bike.state.cadence-cruise/BICYCLE.wheelRadius/BICYCLE.gear*60/(2*Math.PI))<1e-9)
  assert.ok(bike.state.cadence>45 && bike.state.cadence<70,'cadence '+bike.state.cadence)
  // Out of the saddle to get up to speed, then sitting to spin at it.
  ride(bike,.5,sprint)
  assert.ok(bike.state.standing,'stands to sprint')
  ride(bike,59.5,sprint)
  assert.ok(bike.state.speed>10.5 && bike.state.speed<11.4,'sprint '+bike.state.speed)
  assert.ok(!bike.state.standing,'sits at sprint speed')
})

test('holding the sprint stands once and sits once; cadence never flickers (VEH_03)',()=>{
  const bike=open()
  let stand=0,spin=0,lastStand=false,lastSpin=false
  for(const [sec,c] of [[6,pedal],[10,sprint],[5,pedal]])for(let i=0;i<sec*60;i++){
    bike.step(1/60,c)
    if(bike.state.standing!==lastStand){stand++;lastStand=bike.state.standing}
    const on=bike.state.cadence>0
    if(on!==lastSpin){spin++;lastSpin=on}
  }
  assert.equal(stand,2,'stand up, then sit')
  assert.equal(spin,1,'legs start once and keep turning')
})

test('coasting loses speed to rolling and air drag; cranks freewheel',()=>{
  const bike=open()
  ride(bike,60,pedal)
  const v0=bike.state.speed,crank=bike.state.crank
  ride(bike,10,coast)
  const lost=v0-bike.state.speed
  assert.ok(lost>1 && lost<2.4,'lost '+lost)
  assert.equal(bike.state.crank,crank)
  assert.equal(bike.state.cadence,0)
})

test('full braking from 5 m/s stops within a realistic distance and never reverses',()=>{
  const bike=open()
  ride(bike,60,pedal)
  const v=bike.state.speed,z0=bike.state.z
  let t=0
  while(bike.state.speed>0 && t<5){bike.step(1/60,{drive:0,brake:1,steer:0});t+=1/60}
  const distance=z0-bike.state.z
  assert.equal(bike.state.speed,0)
  assert.ok(t>1 && t<1.5,'stopping time '+t)
  // v²/2a with the brakes plus drag, about 3 m from 5 m/s.
  assert.ok(Math.abs(distance-v*v/(2*BICYCLE.brake))<.6,'distance '+distance)
  assert.ok(bike.state.footDown)
  // Holding the brake at a standstill walks the bicycle back, after a
  // short beat rather than at once (VEH_04: 0.25 s, was 0.6 s).
  ride(bike,.2,{drive:0,brake:1,steer:0})
  assert.equal(bike.state.speed,0)
  ride(bike,.4,{drive:0,brake:1,steer:0})
  assert.ok(bike.state.speed<0 && bike.state.speed>=-BICYCLE.backward)
})

test('turn radius widens with speed and the lean matches tan(lean) = v²/(gR)',()=>{
  for(const [target,controls] of [[3.5,{drive:.35,brake:0,steer:1}],[8,{drive:1,brake:0,steer:1}]]){
    const bike=open()
    ride(bike,60,{...controls,steer:0})
    const v=bike.state.speed
    ride(bike,4,controls)
    const yaw0=bike.state.yaw
    ride(bike,1,controls)
    const omega=Math.abs(bike.state.yaw-yaw0),speed=bike.state.speed,R=speed/omega
    assert.ok(bike.state.yaw<yaw0,'positive steer turns right')
    assert.ok(Math.abs(speed-target)<1.6,'speed '+speed+' near '+target)
    assert.ok(R>=speed*speed/(g*Math.tan(BICYCLE.leanMax))-.05,'radius '+R)
    assert.ok(R>=BICYCLE.wheelbase/Math.tan(BICYCLE.steerMax)-.05)
    const lean=Math.atan(speed*speed/(g*R))
    assert.ok(Math.abs(bike.state.lean-lean)<.03,'lean '+bike.state.lean+' vs '+lean)
    assert.ok(bike.state.lean>0 && bike.state.lean<=BICYCLE.leanMax+1e-9)
    void v
  }
})

test('lean lags the steering input, and a stationary bicycle pivots with a foot down',()=>{
  const bike=open()
  ride(bike,30,pedal)
  bike.step(1/60,{...pedal,steer:1})
  assert.ok(bike.state.steer>0 && bike.state.lean<bike.state.steer*.5)
  const still=open()
  ride(still,1,{drive:0,brake:0,steer:1})
  assert.equal(still.state.speed,0)
  assert.ok(still.state.yaw<-.5,'pivot '+still.state.yaw)
  assert.ok(Math.abs(still.state.x)<1e-9 && Math.abs(still.state.z-35)<1e-9)
})

test('30 and 60 Hz frames ride the same path',()=>{
  const a=open(),b=open()
  const path=t=>({drive:1,brake:t>8?.6:0,steer:Math.sin(t*.9),sprint:t>4&&t<6})
  // The same input held for each 1/30 s: both rates take the same 240 Hz substeps.
  for(let i=0;i<600;i++)a.step(1/60,path(Math.floor(i/2)/30))
  for(let i=0;i<300;i++)b.step(1/30,path(i/30))
  assert.ok(Math.hypot(a.state.x-b.state.x,a.state.z-b.state.z)<1e-9,JSON.stringify([a.state.x,a.state.z,b.state.x,b.state.z]))
  assert.ok(Math.abs(a.state.speed-b.state.speed)<1e-9)
})

test('paving near pedestrians holds a walkway pace; cobbles add drag',()=>{
  const plaza=createBicycle({ground:()=>.055,blocks:[],start:{x:0,z:35,yaw:0},surface:()=>'paving'})
  ride(plaza,30,sprint)
  assert.equal(plaza.state.surface,'paving')
  assert.ok(Math.abs(plaza.state.speed-BICYCLE.walkway)<.25,'walkway '+plaza.state.speed)
  const lane=district.section(-250).edges
  const street=map({x:(lane[1]+lane[2])/2,z:-160,yaw:0})
  const cobbles=[]
  for(let i=0;i<60*40;i++){
    street.step(1/60,pedal)
    if(street.state.surface==='cobbles')cobbles.push(street.state.speed)
  }
  assert.ok(cobbles.length>600)
  const cruise=cobbles.at(-1)
  // Cobbles and the street's 0.3–0.4 % climb towards the church.
  assert.ok(cruise>6.2 && cruise<7.2,'cobble cruise '+cruise)
})

test('flights of steps stop the bicycle at the foot, never on a riser',()=>{
  // From the road in front of the Cathedral towards its long flight.
  // Its three low treads are 7 cm each, but together they are a flight.
  for(const x of [6,-20]){
    const bike=map({x,z:-44,yaw:0})
    let worst=0,last=bike.state.y
    for(let i=0;i<60*12;i++){
      bike.step(1/60,pedal)
      worst=Math.max(worst,Math.abs(bike.state.y-last));last=bike.state.y
    }
    assert.equal(bike.state.stopped,'stairs')
    assert.equal(bike.state.speed,0)
    // Over the kerb of the forecourt (ENV_89), but not on a step.
    assert.ok(bike.state.y<.1,JSON.stringify(bike.state))
    assert.ok(worst<=BICYCLE.kerb)
    // Backing away with a foot down is possible.
    const z=bike.state.z
    ride(bike,3,{drive:0,brake:1,steer:0})
    assert.ok(bike.state.z>z+.5)
  }
})

test('a sidewalk kerb is climbed slowly and stops a fast bicycle',()=>{
  // A row clear of the planters on the cobbles.
  const z=-207,e=district.section(z).edges
  const fast=map({x:e[2]-.6,z,yaw:Math.PI/2})
  let hit
  for(let i=0;i<600 && !hit;i++){fast.step(1/60,sprint);if(fast.state.stopped==='kerb')hit={...fast.state}}
  assert.ok(hit,'kerb stop')
  assert.ok(hit.impact>BICYCLE.kerbSpeed)
  assert.ok(hit.x>e[1]-.2,'stops at the kerb')
  // Pedalling on from the stop climbs it.
  ride(fast,6,{drive:.6,brake:0,steer:0})
  assert.ok(fast.state.x<e[1]-1)
  const slow=map({x:e[1]+1.5,z,yaw:Math.PI/2})
  ride(slow,6,{drive:.6,brake:0,steer:0})
  assert.ok(slow.state.x<e[1]-1,'climbs onto the sidewalk '+slow.state.x)
  assert.ok(Math.abs(slow.state.y-ground(slow.state))<.02)
})

test('a head-on wall stops the bicycle; a glancing one lets it slide',()=>{
  const e=district.section(-250).edges
  const head=map({x:(e[0]+e[1])/2,z:-250,yaw:Math.PI/2},{walkways:false})
  ride(head,4,sprint)
  assert.equal(head.state.stopped,'wall')
  assert.ok(head.state.x>e[0]-.05,'outside the wall '+head.state.x)
  const glance=map({x:e[0]+1.1,z:-240,yaw:.12},{walkways:false})
  ride(glance,6,pedal)
  assert.ok(glance.state.z< -248,'slides along '+glance.state.z)
  assert.ok(glance.state.x>e[0]+.2)
  // A bicycle placed overlapping a wall steps clear of it.
  const box={x:0,z:30,top:Infinity,c:1,s:0,w:1,d:1}
  const inside=createBicycle({ground:flat,blocks:[box],start:{x:0,z:31.4,yaw:Math.PI/2}})
  assert.ok(inside.state.z>=31+BICYCLE.halfWidth-1e-3,'clear at '+inside.state.z)
})

test('people ahead stop the bicycle',()=>{
  const bike=open({people:()=>[{x:0,z:25}]})
  ride(bike,10,pedal)
  assert.equal(bike.state.stopped,'person')
  assert.ok(bike.state.z>25+.3)
})

test('the bicycle stays on the walkable floor along Calle San Francisco and both plazas',()=>{
  const runs=[
    // Down the street's cobbles, steering to the lane centre.
    {start:{x:68,z:-135,yaw:0},target:(x,z)=>{const e=district.section(z).edges;return (e[1]+e[2])/2},until:b=>b.state.z< -425},
    // Round the main plaza walk.
    {start:{x:-30,z:34,yaw:-Math.PI/2},target:null,until:(b,t)=>t>40},
  ]
  for(const run of runs){
    const bike=map(run.start)
    let t=0
    while(t<120 && !run.until(bike,t)){
      let steer=0
      if(run.target){
        const err=run.target(bike.state.x,bike.state.z)-bike.state.x
        steer=Math.max(-1,Math.min(1,err*.6+Math.sin(bike.state.yaw)*1.5))
      }else steer=.08
      bike.step(1/60,{drive:1,brake:0,steer})
      t+=1/60
      // The frame rides on its two tyre contacts.
      const f={x:-Math.sin(bike.state.yaw)*BICYCLE.wheelbase/2,z:-Math.cos(bike.state.yaw)*BICYCLE.wheelbase/2}
      const a=ground({x:bike.state.x+f.x,z:bike.state.z+f.z}),b=ground({x:bike.state.x-f.x,z:bike.state.z-f.z})
      assert.ok(a!==undefined && b!==undefined,'wheels on the floor')
      assert.ok(Math.abs(bike.state.y-(a+b)/2)<1e-9 && Math.abs(a-b)<.2,`floor at ${bike.state.x.toFixed(2)},${bike.state.z.toFixed(2)}: ${bike.state.y} vs ${a}, ${b}`)
    }
    assert.ok(t>20,'rode '+t)
    if(run.target)assert.ok(bike.state.z< -425,'reached Zela '+bike.state.z+' '+bike.state.stopped)
  }
})

test('the rider mounts and dismounts beside the frame, on the free side',()=>{
  const bike=open()
  const right=bike.beside()
  assert.equal(right.side,1)
  assert.ok(Math.abs(right.x-.7)<1e-9 && Math.abs(right.z-35)<1e-9)
  const wall={x:1.5,z:35,top:Infinity,c:1,s:0,w:.5,d:2}
  const walled=open({blocks:[wall]})
  assert.equal(walled.beside().side,-1)
  const boxed=open({blocks:[wall,{...wall,x:-1.5}]})
  assert.equal(boxed.beside(),null)
  // The footprint covers both tyres and the bars.
  const f=bike.footprint()
  assert.ok(Math.abs(f.d-(BICYCLE.wheelbase/2+BICYCLE.wheelRadius))<1e-9 && f.w===BICYCLE.halfWidth)
})

test('vehicle modules stay free of the renderer',()=>{
  // The models (ART_20) are the renderer side; physics and parking data are not.
  for(const file of readdirSync(new URL('../src/vehicles/',import.meta.url)).filter(f=>f.endsWith('.ts') && !f.endsWith('Model.ts'))){
    const text=readFileSync(new URL('../src/vehicles/'+file,import.meta.url),'utf8')
    assert.ok(!/from ['"]three/.test(text),file)
  }
})

test('a contact that starts inside a collider is pushed out through the nearest face (VEH_02)',()=>{
  // A post 1 m square; the bicycle starts with its rear contact disc centred
  // inside the post's east half (0.35 east, 0.1 south of the centre), as a
  // bicycle leaning on a lamp does. The disc sits a wheelbase half plus a
  // tyre radius less its own radius behind the midpoint.
  const post={x:0,z:0,top:Infinity,c:1,s:0,w:.5,d:.5}
  const reach=BICYCLE.wheelbase/2+BICYCLE.wheelRadius-BICYCLE.halfWidth
  const bike=createBicycle({ground:flat,blocks:[post],start:{x:.35,z:.1-reach,yaw:0},walkways:false,surface:()=>'paving'})
  // Out through the east face: the contact disc clears the box by its radius.
  assert.ok(Math.abs(bike.state.x-(.5+BICYCLE.halfWidth))<1e-3,'stepped east to '+bike.state.x)
  assert.ok(Math.abs(bike.state.z-(.1-reach))<1e-9,'only sideways')
  ride(bike,2,pedal)
  assert.ok(bike.state.speed>1 && !bike.state.stopped,'rides away '+bike.state.speed)
})

test('every parked bicycle can be ridden at least 2 m from its spot (VEH_02)',()=>{
  const all=createTraversal(estimates.bays,estimates.floor).blocks
  // A rider eases out of a tight spot at walking pace rather than pedalling
  // hard into it; at full pace a steered bicycle circles back, so the test
  // keeps the farthest point reached.
  const plans=[{drive:.2,brake:0,steer:0},pedal].flatMap(go=>[[go],[{...go,steer:1}],[{...go,steer:-1}],
    [{drive:0,brake:1,steer:0},{...go,steer:1}],[{drive:0,brake:1,steer:0},{...go,steer:-1}],
    // Back out turning with the brake held, then ride off (VEH_04: pedalling
    // stops a backward roll at once, so backing out is its own step).
    [{drive:0,brake:1,steer:1},{drive:0,brake:1,steer:1},go],
    [{drive:0,brake:1,steer:-1},{drive:0,brake:1,steer:-1},go]])
  for(const p of parkedBicycles){
    // The ridden bicycle's own parked collider leaves with it.
    const blocks=all.filter(k=>!(Math.abs(k.x-p.x)<1e-6 && Math.abs(k.z-p.z)<1e-6))
    let best=0
    for(const plan of plans){
      const bike=createBicycle({ground,blocks,start:{x:p.x,z:p.z,yaw:p.yaw},walkways:false})
      for(const [i,c] of plan.entries())for(let f=0;f<(i<plan.length-1?1.5:4)*60;f++){
        bike.step(1/60,c)
        best=Math.max(best,Math.hypot(bike.state.x-p.x,bike.state.z-p.z))
      }
    }
    assert.ok(best>=2,`${p.id}: at most ${best.toFixed(2)} m from its spot`)
  }
})

test('getting on hides the parked copy and rolls a lamp bicycle clear without a jump (VEH_02)',()=>{
  const scene=new Scene()
  const main=parkedBicycles.filter(b=>b.plaza==='main')
  const mesh=parkedBicyclesMesh(main,()=>.055)
  scene.add(mesh)
  const ride=createRideControl(scene)
  const blocks=createTraversal(estimates.bays,estimates.floor).blocks
  ride.attach(blocks)
  const lamp=main.find(b=>b.stand==='lamp')
  const [start,n]=mesh.userData.ranges.get(lamp.id)
  const position=mesh.geometry.getAttribute('position')
  const spread=()=>{
    let lo=Infinity,hi=-Infinity
    for(let i=start;i<start+n;i++){lo=Math.min(lo,position.getX(i));hi=Math.max(hi,position.getX(i))}
    return hi-lo
  }
  assert.ok(spread()>.3,'parked copy drawn')
  // Stand on the open side of the bicycle, away from the post.
  const side=lamp.lean>0?-1:1,r={x:Math.cos(lamp.yaw),z:-Math.sin(lamp.yaw)}
  const feet={x:lamp.x+r.x*side*.75,y:.055,z:lamp.z+r.z*side*.75}
  const root={position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{y:0}}
  const actor={root,reset(){},ride(){},pose(){}}
  assert.equal(ride.mount(feet,actor),true)
  assert.equal(spread(),0,'parked copy hidden while ridden')
  // The vehicle starts clear of the post; the model and rider roll there
  // through the mount clip, a frame at a time.
  const model=scene.getObjectByName('Bicicleta '+lamp.id)
  let last={x:lamp.x,z:lamp.z},biggest=0
  const none={drive:0,brake:0,steer:0}
  for(let i=0;i<60;i++){
    ride.step(1/60,none,actor,false)
    const at=model.position
    biggest=Math.max(biggest,Math.hypot(at.x-last.x,at.z-last.z))
    last={x:at.x,z:at.z}
  }
  const freed=Math.hypot(ride.state.x-lamp.x,ride.state.z-lamp.z)
  assert.ok(freed>.3,'stepped clear of the post '+freed)
  assert.ok(Math.abs(model.position.x-ride.state.x)<1e-9 && Math.abs(model.position.z-ride.state.z)<1e-9,'model at the vehicle after the clip')
  assert.ok(biggest<.03,'no jump: largest step '+biggest.toFixed(3)+' m')
  ride.forceOff()
})

test('the drawn bars follow the input visibly at speed; turning is unchanged (VEH_04)',()=>{
  const bike=open()
  ride(bike,10,pedal)
  ride(bike,.6,{...pedal,steer:1})
  const {steer,bars,speed}=bike.state
  assert.ok(speed>7,'at cruise '+speed)
  // The physics steers a few degrees at speed; the bars show at least 12°.
  assert.ok(steer<.12,'physical steer '+steer)
  assert.ok(bars>=12*Math.PI/180,'bars '+(bars*180/Math.PI).toFixed(1)+'°')
  ride(bike,.8,{...pedal,steer:0})
  assert.ok(Math.abs(bike.state.bars)<.02,'bars return straight '+bike.state.bars)
  // At walking pace the bars are the physical steering.
  const slow=open()
  ride(slow,1,{drive:.15,brake:0,steer:0})
  ride(slow,1,{drive:.15,brake:0,steer:-1})
  assert.ok(Math.abs(slow.state.bars-slow.state.steer)<.03,'walking pace '+slow.state.bars+' vs '+slow.state.steer)
})

test('pedalling stops a backward roll at once; braking walks back after a short beat (VEH_04)',()=>{
  const bike=open()
  ride(bike,2,{drive:0,brake:1,steer:0})
  assert.ok(bike.state.speed<=-.5,'walking back '+bike.state.speed)
  let t=0
  while(bike.state.speed<=0 && t<2){bike.step(1/60,pedal);t+=1/60}
  assert.ok(t<.3,'moving forward after '+t.toFixed(2)+' s')
  ride(bike,1,pedal)
  assert.ok(bike.state.speed>2,'pedalling off '+bike.state.speed)
  // Forward to backward: brake to a stop, then the walk back starts quickly.
  t=0
  while(bike.state.speed>=0 && t<4){bike.step(1/60,{drive:0,brake:1,steer:0});t+=1/60}
  assert.ok(t<1.2,'rolling back after '+t.toFixed(2)+' s')
})
