import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshStandardMaterial,Object3D,PerspectiveCamera,Raycaster,Scene,Texture,Vector3} from 'three/webgpu'
import {createServer} from 'vite'

// ENV_60: the cafe door behind ?interiors. Node has no address bar, so the
// ordinary map is what loads, and each test opens the cafe itself.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule(p)
const {interiors}=await load('/src/plaza.ts')
const {collisionLayout,createTraversal,currentThreshold,groundSampler,openThreshold,radius}=await load('/src/traversal.ts')
const {createBicycle,BICYCLE}=await load('/src/vehicles/bicycle.ts')
const {createRideControl}=await load('/src/rideControl.ts')
const {followCamera}=await load('/src/follow.ts')
const {streets}=await load('/src/streets.ts')
const {barePlan,buildCafe,margin,openCafe,residentsIn,swing}=await load('/src/interiors/doors.ts')
const {problems}=await load('/src/interiors/layout.ts')
globalThis.__parked=await load('/src/vehicles/parking.ts')
await server.close()

const bays={Flores:15,Municipal:15,'San Agustín':15}
const gap=(b,p)=>{const x=p.x-b.x,z=p.z-b.z;return Math.hypot(Math.max(0,Math.abs(b.c*x-b.s*z)-b.w),Math.max(0,Math.abs(b.s*x+b.c*z)-b.d))}
const man=(x,z)=>({x,z,radius})
function opened(t){
  const cafe=openCafe()
  openThreshold(cafe.threshold)
  t.after(()=>openThreshold())
  return cafe
}
const run=(door,seconds,people=[],each)=>{for(let i=0;i<Math.round(seconds*60);i++){door.step(1/60,people);each?.()}}
/** The player and the door together, in the order of walk.ts. */
function session(cafe,x,z){
  const player=createTraversal(bays,6.8,{x,z})
  const go=(dx,dz,seconds,sprint=false,each)=>{
    for(let i=0;i<Math.round(seconds*60);i++){
      player.step(1/60,dx,dz,sprint)
      cafe.threshold.step(1/60,[{...player.feet,radius}])
      for(const b of cafe.door.blocks)assert.ok(gap(b,player.feet)>=radius-1e-3,'inside a leaf')
      each?.()
    }
    return player.feet
  }
  return {player,go}
}

test('the ordinary map keeps its wall, and only the shop row changes with the cafe',t=>{
  assert.equal(interiors,false);assert.equal(currentThreshold(),undefined)
  const before=collisionLayout(bays,6.8).blocks.map(b=>JSON.stringify(b)),ground=groundSampler()
  assert.ok(ground({x:10.5,z:-130})<0)
  const shut=createTraversal(bays,6.8,{x:10.5,z:-123.5})
  for(let i=0;i<120;i++)shut.step(1/60,0,-1)
  assert.ok(shut.feet.z>-124.46)
  opened(t)
  const after=collisionLayout(bays,6.8).blocks.map(b=>JSON.stringify(b))
  assert.equal(before.filter(b=>!after.includes(b)).length,1)
  // One wall becomes its pieces beside the cafe, five cafe walls and two leaves.
  assert.ok(after.length-before.length<=9)
  assert.equal(ground({x:10.5,z:-130}),.035)
  assert.deepEqual(problems(barePlan),[])
})

test('open, reverse half way and close again, at any frame rate',()=>{
  const {door}=openCafe()
  assert.equal(door.amount,0);assert.equal(door.step(1/60,[]),false)
  door.toggle();run(door,swing/2)
  assert.ok(Math.abs(door.amount-.5)<.02)
  door.toggle();run(door,swing/4)
  assert.ok(Math.abs(door.amount-.25)<.02)
  door.toggle();run(door,swing)
  assert.equal(door.amount,1);assert.equal(door.moving,false)
  door.toggle();run(door,swing+.1)
  assert.equal(door.amount,0);assert.equal(door.moving,false)
  for(const hz of [15,30,144]){
    const d=openCafe().door
    d.toggle();for(let i=0;i<hz*.6;i++)d.step(1/hz,[])
    assert.ok(Math.abs(d.amount-.6/swing)<.03,`${hz} Hz ${d.amount}`)
  }
})

test('a closing door gives way to anyone in it and closes once they leave',()=>{
  const {door,place}=openCafe()
  door.toggle();run(door,swing+.1)
  door.toggle();run(door,swing/2)
  const person=[man(10.5,-125.7)]
  run(door,swing,person)
  assert.equal(door.amount,1);assert.equal(door.held,true);assert.equal(door.open,false)
  run(door,swing+.1)
  assert.equal(door.amount,0)
  // Shut, it does not open by itself for someone standing against it.
  run(door,1,[man(10.5,-125.7)]);assert.equal(door.amount,0)
  // Opening, it waits for someone behind it and touches nobody anywhere.
  door.toggle();run(door,1,person)
  assert.ok(door.held && door.amount<1)
  run(door,swing+.1);assert.equal(door.amount,1)
  for(let x=9.4;x<=11.6;x+=.1)for(let z=-127;z<=-124.4;z+=.1){
    if(place.walls.some(b=>gap(b,{x,z})<radius))continue
    for(const closing of [false,true]){
      const d=openCafe().door
      d.toggle()
      if(closing){run(d,swing+.1);d.toggle()}
      run(d,swing/3)
      const p=man(x,z)
      if(d.blocks.some(b=>gap(b,p)<radius))continue
      const start=Math.min(...d.blocks.map(b=>gap(b,p)))
      run(d,swing*1.5,[p],()=>assert.ok(Math.min(...d.blocks.map(b=>gap(b,p)))>=Math.min(start,radius+margin)-1e-9,`${x} ${z}`))
    }
  }
})

test('a resident counts like the player',t=>{
  const cafe=opened(t),scene=new Scene(),crowd=new Object3D(),mesh=new Object3D(),bone=new Object3D()
  mesh.name='resident';mesh.add(bone);crowd.add(mesh);scene.add(crowd)
  bone.position.set(10.3,.035,-125.8)
  assert.deepEqual(residentsIn(scene),[{x:10.3,z:-125.8,radius:.3}])
  cafe.live.crowd=()=>residentsIn(scene)
  cafe.threshold.toggle();run(cafe.threshold,2)
  assert.ok(cafe.door.held && cafe.door.amount<1)
  bone.position.z=-129
  run(cafe.threshold,2);assert.equal(cafe.door.amount,1)
  cafe.threshold.toggle();run(cafe.threshold,.5);bone.position.z=-125.8;run(cafe.threshold,2)
  assert.equal(cafe.door.amount,1)
})

test('the player crosses many times in both directions, whatever the door is doing',t=>{
  const cafe=opened(t),{player,go}=session(cafe,10.5,-123)
  assert.equal(cafe.threshold.offer(player.feet).label,'Abrir puerta')
  go(0,-1,1);assert.ok(player.feet.z>-125)
  cafe.threshold.toggle();go(0,0,1.4)
  for(let i=0;i<12;i++){
    go(0,-1,2.4,i%2===0);assert.ok(player.feet.z<-127,`in ${i} ${player.feet.z}`)
    assert.equal(player.feet.y,.035);assert.equal(player.airborne,false)
    go(0,1,4,i%2===0);assert.ok(player.feet.z>-124.4,`out ${i} ${player.feet.z}`)
    player.stop();player.feet.x=10.5;player.feet.z=-123
  }
  // Press the button at every moment of a crossing. Nobody is ever stuck.
  for(let i=0;i<20;i++){
    const s=session(cafe,10.5,-123)
    if(!cafe.door.open)cafe.threshold.toggle()
    s.go(0,0,1.4);s.go(0,-1,.1*i);cafe.threshold.toggle();s.go(0,-1,1)
    if(!cafe.door.open)cafe.threshold.toggle()
    s.go(0,-1,2);s.go(0,1,.3);s.go(0,0,1.5);s.go(0,1,3)
    assert.ok(s.player.feet.z>-124.4,`${i} ${s.player.feet.z}`)
  }
})

test('starting inside behind a shut door still leaves a way out',t=>{
  const cafe=opened(t)
  for(const [x,z] of [[10.5,-125.7],[10.5,-127],[7.6,-134],[13,-126.8]]){
    if(cafe.door.open)cafe.threshold.toggle()
    run(cafe.threshold,2)
    const {player,go}=session(cafe,x,z)
    go(Math.sign(10.5-x)*Math.min(1,Math.abs(10.5-x)),0,x===10.5?0:Math.abs(10.5-x)/2.2)
    player.feet.x=10.5
    while(player.feet.z<-128)go(0,.8,.1)
    player.stop()
    assert.equal(cafe.threshold.offer(player.feet)?.label,'Abrir puerta')
    cafe.threshold.toggle();go(0,0,.2)
    // In the way of the leaves the prompt says so, and a step back frees them.
    if(z===-125.7){assert.match(cafe.threshold.offer(player.feet).hint,/paso atrás/);go(0,-1,.6)}
    go(0,0,1.5);go(0,1,3)
    assert.ok(player.feet.z>-124.4,`${x} ${z} ${player.feet.z}`)
  }
  assert.equal(cafe.threshold.offer({x:10.5,z:-120}),undefined)
  assert.equal(cafe.threshold.offer({x:7.6,z:-133}),undefined)
})

test('the camera stays under the crossbar and the ceiling at every zoom and angle',t=>{
  const cafe=opened(t)
  cafe.threshold.toggle();run(cafe.threshold,2)
  const player=createTraversal(bays,6.8,{x:10.5,z:-128})
  let highest=0,checked=0
  for(const z of [-122.5,-123.7,-124.6,-125.2,-125.8,-126.4,-127.2,-129,-131.5,-134])for(const x of z>-126.5?[10.1,10.5,10.9]:[7.6,9,10.5,13])
    for(let turn=0;turn<24;turn++)for(const [pitch,zoom] of [[0,0],[-.8,4000],[-.8,0],[.3,4000]]){
      const camera=new PerspectiveCamera(65,16/9,.18),rig=followCamera(camera,player.blocks),feet={x,y:.035,z}
      rig.orbit(-turn*Math.PI/12/.005,-pitch/.005);if(zoom)rig.zoom(zoom)
      rig.follow(feet,1/60,true)
      const e=camera.position,aim=1.2+feet.y
      for(let i=1;i<=40;i++){
        const k=i/40,p={x:x+(e.x-x)*k,z:z+(e.z-z)*k},roof=cafe.place.overhead(p),y=aim+(e.y-aim)*k
        if(roof!==undefined){checked++;highest=Math.max(highest,y);assert.ok(y<roof-.1,`${[x,z,turn,pitch]} ${y} under ${roof}`)}
      }
      for(const b of player.blocks)if(b.top>e.y)assert.ok(gap(b,e)>=.1499,`wall ${[x,z,turn,pitch]}`)
    }
  assert.ok(checked>1000 && highest>4)
})

test('bicycles stop at the line in front of the door, and riders get off outside it',t=>{
  const cafe=opened(t)
  cafe.threshold.toggle();run(cafe.threshold,2)
  const line=cafe.threshold.landing,ride=createRideControl(new Scene())
  const world=createTraversal(bays,6.8)
  ride.attach(world.blocks)
  const count=world.blocks.length
  const actor={reset(){},ride(){},root:new Object3D()}
  const s=()=>ride.state
  // Take the first bicycle and set it down on the way to the door.
  const {parkedBicycles}=globalThis.__parked
  const bike=parkedBicycles[0]
  assert.ok(ride.mount({x:bike.x,y:.05,z:bike.z+.5},actor))
  for(let i=0;i<120;i++)ride.step(1/60,{drive:0,brake:0,steer:0},actor,true)
  Object.assign(s(),{x:10.5,z:-121.3,yaw:0,speed:0})
  let told=false
  for(let i=0;i<240;i++){ride.step(1/60,{drive:1,brake:0,steer:0},actor,true);told||=ride.atDoor()}
  const reach=BICYCLE.wheelbase/2+BICYCLE.wheelRadius
  assert.ok(told)
  assert.ok(s().z-reach>=line.z+line.d-1e-3,`front tyre at ${s().z-reach}`)
  for(let i=0;i<60;i++)ride.step(1/60,{drive:0,brake:1,steer:0},actor,true)
  assert.equal(ride.dismount(),'ok')
  let off
  for(let i=0;i<240 && !off;i++)off=ride.step(1/60,{drive:0,brake:0,steer:0},actor,true)?.off
  assert.ok(off)
  // The line is a rule for riding, not a wall on foot.
  assert.equal(world.blocks.includes(line),false)
  assert.ok(world.blocks.length<=count)
  const parked=ride.moved[0]
  assert.ok(parked.z-reach>=line.z+line.d-1e-3)
  // Riding along the front from either side, tyres never enter either.
  for(const [x,yaw] of [[14.2,Math.PI/2],[13.2,Math.PI/2+.4],[13,Math.PI/4]]){
    const b=createBicycle({ground:groundSampler(),blocks:[...world.blocks,line],start:{x,z:-123,yaw},walkways:false})
    for(let i=0;i<400;i++){
      b.step(1/60,{drive:1,brake:0,steer:Math.sin(i/20)})
      for(const k of [-reach,reach])assert.ok(gap(line,{x:b.state.x-Math.sin(b.state.yaw)*k,z:b.state.z-Math.cos(b.state.yaw)*k})>-1e-9)
      const f=b.footprint()
      assert.ok(gap(f,{x:line.x,z:line.z})>.2,'across the landing')
    }
  }
})

test('the drawn wall has a real hole, and the drawn room is closed',t=>{
  const cafe=opened(t),map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
  const town=streets(stone,true),scene=new Scene()
  const passage=town.getObjectByName('Pasaje de la Catedral')
  const room=buildCafe(cafe,scene,stone,stone,passage.material)
  scene.add(town,room)
  const hit=(from,to)=>{
    scene.updateMatrixWorld(true)
    const a=new Vector3(...from),b=new Vector3(...to),ray=new Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b))
    return ray.intersectObjects(scene.children,true)[0]
  }
  const materials=new Set();scene.traverse(o=>{if(o.isMesh)materials.add(o.material)})
  assert.match(hit([10.2,1.6,-122],[10.2,1.6,-134]).object.name,/hoja/)
  cafe.threshold.toggle();run(cafe.threshold,2)
  // Open, the first thing seen through the door is the back wall of the room.
  for(const x of [9.75,10.1,10.5,10.9,11.25])for(const y of [.1,1.6,3,4.1]){
    const h=hit([x,y,-122],[x,y,-136])
    assert.equal(h?.object.name,'Café · muros');assert.ok(Math.abs(h.point.z+134.35)<.01,`${x} ${y} ${h.point.z}`)
  }
  // From the middle of the room every direction ends on the room, the door or the lamps, except out through the opening.
  const eye=[10.2,1.6,-130.4];let out=0,inside=0
  for(let i=0;i<900;i++){
    const y=1-2*(i+.5)/900,r=Math.sqrt(1-y*y),a=i*2.39996,h=hit(eye,[eye[0]+Math.cos(a)*r*20,eye[1]+y*20,eye[2]+Math.sin(a)*r*20])
    if(h?.object.name.startsWith('Café'))inside++
    else{
      out++
      const k=(-126.4-eye[2])/(Math.sin(a)*r)
      assert.ok(k>0 && Math.abs(eye[0]+Math.cos(a)*r*k-10.5)<=.93 && eye[1]+y*k<4.83 && eye[1]+y*k>0,`gap towards ${a} ${y}`)
    }
  }
  assert.ok(inside>850 && out>0)
})
