import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,InstancedMesh,Mesh,MeshStandardMaterial,Object3D,PerspectiveCamera,Raycaster,Scene,SkinnedMesh,Skeleton,Bone,BufferGeometry,Matrix4,Texture,Vector3} from 'three/webgpu'
import {createServer} from 'vite'

// ENV_61: the furnished cafe behind ?interiors, its light, sound and shelter.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule(p)
const {collisionLayout,createTraversal,currentThreshold,openThreshold,radius}=await load('/src/traversal.ts')
const {followCamera}=await load('/src/follow.ts')
const {streets}=await load('/src/streets.ts')
const {passageDining}=await load('/src/passageDining.ts')
const {chair}=await load('/src/passageLayout.ts')
const {buildCafe,cafePlan,floorShade,furnish,furnishedCafe,pull,sets}=await load('/src/interiors/cafe.ts')
const {bounds,doorway,indoors,lamps,lightPeople,vaultAt}=await load('/src/interiors/shelter.ts')
const {problems}=await load('/src/interiors/layout.ts')
const {createRain}=await load('/src/rain.ts')
const {pavingVisibility}=await load('/src/rainVisibility.ts')
await server.close()

const bays={Flores:15,Municipal:15,'San Agustín':15}
const gap=(b,p)=>{const x=p.x-b.x,z=p.z-b.z;return Math.hypot(Math.max(0,Math.abs(b.c*x-b.s*z)-b.w),Math.max(0,Math.abs(b.s*x+b.c*z)-b.d))}
function opened(t,open=true){
  const cafe=furnishedCafe()
  openThreshold(cafe.threshold)
  if(open){cafe.threshold.toggle();for(let i=0;i<120;i++)cafe.threshold.step(1/60,[])}
  t.after(()=>openThreshold())
  return cafe
}
function built(t,open){
  const cafe=opened(t,open),map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
  const town=streets(stone,true),scene=new Scene(),terrace=passageDining()
  const room=buildCafe(cafe,scene,stone,stone,town.getObjectByName('Pasaje de la Catedral').material)
  scene.add(town,terrace,room)
  furnish(room,terrace,scene)
  scene.updateMatrixWorld(true)
  return {cafe,scene,room,terrace,town}
}

test('the plan holds, every seat and the service point can be reached',()=>{
  assert.deepEqual(problems(cafePlan),[])
  assert.equal(cafePlan.spots.filter(s=>s.kind==='seat').length,10)
  assert.equal(cafePlan.spots.filter(s=>s.id==='cafe-service').length,1)
})

test('every chair can be pulled out, even with the one behind it pulled out too',()=>{
  // The chair measured from the table: seat and back reach .95 m from its middle, .21 m to each side.
  const chairs=sets.flatMap(([x,z],set)=>[-1,1].map(side=>({set,x0:x-.21,x1:x+.21,z0:Math.min(z+side*.48,z+side*(.95+pull)),z1:Math.max(z+side*.48,z+side*(.95+pull))})))
  const others=cafePlan.fixtures.filter(f=>!f.id.startsWith('cafe-table')).map(f=>({x0:f.left+10.5,x1:f.right+10.5,z0:f.far-125,z1:f.near-125}))
  const tops=sets.map(([x,z],set)=>({set,x0:x-.41,x1:x+.41,z0:z-.4,z1:z+.4}))
  const meet=(a,b)=>a.x0<b.x1 && b.x0<a.x1 && a.z0<b.z1 && b.z0<a.z1
  for(const c of chairs){
    assert.ok(c.x0>=bounds.x0 && c.z0>=bounds.z0 && c.z1<=bounds.z1,`wall ${JSON.stringify(c)}`)
    for(const o of [...others,...chairs.filter(d=>d!==c),...tops.filter(d=>d.set!==c.set)])assert.ok(!meet(c,o),`${JSON.stringify(c)} ${JSON.stringify(o)}`)
  }
  assert.ok(pull>=.35 && chair.offset<.95)
})

test('all furniture stops the player and the walk from the street to the counter stays open',t=>{
  const cafe=opened(t),{blocks}=collisionLayout(bays,6.8)
  assert.equal(cafe.place.fixtures.length,cafePlan.fixtures.length)
  for(const f of cafe.place.fixtures)assert.ok(blocks.some(b=>b.x===f.x && b.z===f.z && b.w===f.w && b.d===f.d),f.id)
  const player=createTraversal(bays,6.8,{x:10.5,z:-123})
  const go=(dx,dz,s)=>{for(let i=0;i<s*60;i++){player.step(1/60,dx,dz);for(const f of cafe.place.fixtures)assert.ok(gap(f,player.feet)>=radius-1e-3,f.id)}}
  while(player.feet.z>-130)go(0,-1,.1)
  player.stop()
  go(1,0,1.5);assert.ok(player.feet.x>11 && player.feet.x<11.65-radius+.01)
  go(-1,0,3);go(0,-1,3);go(1,0,3);go(0,1,.2)
  go(-1,0,.6);player.stop()
  player.feet.x=10.5;go(0,1,6);assert.ok(player.feet.z>-124.4,`${player.feet.z}`)
})

test('what is drawn stays inside the room, stands on something, and leaves the door axis clear',t=>{
  const {room,scene,terrace}=built(t)
  const names=room.children.map(o=>o.name)
  for(const n of ['carpintería','vajilla','bombillas','cuadros','vitrina','mesas','servicio'])assert.ok(names.includes('Café · '+n),n)
  // The tables lend their buffers instead of copying them.
  assert.equal(room.getObjectByName('Café · mesas').geometry,terrace.getObjectByName('Terrazas').geometry)
  const v=new Vector3(),m=new Matrix4()
  for(const mesh of room.children){
    if(/muros|hoja|travesaño|piso/.test(mesh.name))continue
    const p=mesh.geometry.getAttribute('position')
    for(let k=0;k<(mesh instanceof InstancedMesh?mesh.count:1);k++){
      if(mesh instanceof InstancedMesh)mesh.getMatrixAt(k,m);else m.identity()
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m)
        assert.ok(Number.isFinite(v.x+v.y+v.z))
        assert.ok(v.x>bounds.x0-.02 && v.x<bounds.x1+.02 && v.z>bounds.z0-.02 && v.z<bounds.z1+.02 && v.y>.03 && v.y<vaultAt(v.x)+.05,`${mesh.name} ${v.toArray()}`)
      }
    }
  }
  const ray=new Raycaster(),hit=(from,to)=>{const a=new Vector3(...from),b=new Vector3(...to);ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);return ray.intersectObjects(scene.children,true)[0]}
  for(const x of [9.8,10.2,10.6,11,11.3])for(const y of [.6,1.6]){
    const h=hit([x,y,-122],[x,y,-136])
    assert.ok(h.point.z<-133.7,`${x} ${y} ${h.object.name} ${h.point.z}`)
  }
  // Shapes that lie on the counter touch it.
  assert.ok(hit([11.92,3.4,-129.42],[11.92,0,-129.42]).point.y<1.24)
})

test('people get the light of the room before they are first drawn, and only people',()=>{
  const scene=new Scene(),crowd=new Group()
  scene.add(crowd);lightPeople(scene)
  const person=()=>{const mesh=new SkinnedMesh(new BufferGeometry(),[new MeshStandardMaterial(),new MeshStandardMaterial()]);mesh.name='resident';mesh.bind(new Skeleton([new Bone()]));return mesh}
  const a=person(),b=person(),player=new Group(),leg=new SkinnedMesh(new BufferGeometry(),new MeshStandardMaterial())
  crowd.add(a);crowd.add(b)
  leg.bind(new Skeleton([new Bone()]));player.add(new Mesh(new BufferGeometry(),leg.material),leg);scene.add(player)
  const wall=new Group();wall.add(new Mesh(new BufferGeometry(),new MeshStandardMaterial()));scene.add(wall)
  for(const m of [...a.material,...b.material,leg.material])assert.ok(m.emissiveNode && m.aoNode)
  // One pair of nodes for all keeps one shader for the whole crowd.
  assert.equal(new Set([...a.material,...b.material].map(m=>m.emissiveNode)).size,1)
  assert.equal(wall.children[0].material.emissiveNode,undefined)
  // Leaving and coming back changes nothing.
  const version=leg.material.version;scene.remove(player);scene.add(player);assert.equal(leg.material.version,version)
})

test('the light outside follows the door, and the floor is darker under the tables',t=>{
  const {cafe}=built(t)
  assert.equal(doorway.value,1)
  cafe.threshold.toggle();for(let i=0;i<30;i++)cafe.threshold.step(1/60,[])
  assert.ok(doorway.value>0 && doorway.value<1);assert.equal(doorway.value,cafe.door.amount)
  for(let i=0;i<90;i++)cafe.threshold.step(1/60,[])
  assert.equal(doorway.value,0)
  const {image:{data,width,height}}=floorShade(),at=(x,z)=>data[Math.floor((z-bounds.z0)/(bounds.z1-bounds.z0)*height)*width+Math.floor((x-bounds.x0)/(bounds.x1-bounds.x0)*width)]
  for(const [x,z] of sets)assert.ok(at(x+.25,z)<at(10.6,-130)*.75,`${at(x+.25,z)} ${at(10.6,-130)}`)
  for(const l of lamps)assert.ok(l.y>2.4 && l.y+.24<vaultAt(l.x))
})

test('rain is loud in the street, faint inside, and changes smoothly with the door',t=>{
  const cafe=opened(t,false),stone=()=>{const m=new MeshStandardMaterial(),map=new Texture();Object.assign(m,{map,normalMap:map,roughnessMap:map,aoMap:map});return m}
  const scene=new Scene(),rain=createRain(scene,stone(),new Mesh(new BufferGeometry(),stone()),false)
  rain.enable(true)
  assert.equal(rain.audible(10.5,-120.5),1)
  const shut=rain.audible(10.5,-130)
  assert.ok(shut>0 && shut<.2)
  cafe.threshold.toggle()
  let last=shut
  for(let i=0;i<90;i++){cafe.threshold.step(1/60,[]);const v=rain.audible(10.5,-130);assert.ok(v>=last && v-last<.02);last=v}
  assert.ok(last>shut*1.5)
  assert.ok(rain.audible(10.5,-127)>last)
  for(let z=-122,before=rain.audible(10.5,z);z>-131;z-=.02){const v=rain.audible(10.5,z);assert.ok(Math.abs(v-before)<.03,`${z} ${before} ${v}`);before=v}
  assert.equal(indoors({x:10.5,z:-124}),0);assert.equal(indoors({x:10.5,z:-128}),1);assert.equal(indoors({x:30,z:-128}),0)
  openThreshold()
  assert.equal(rain.audible(10.5,-130),.18)
})

test('wet paving needs its mirror from inside only when the open door is in view',t=>{
  const cafe=opened(t,false),visible=pavingVisibility(new Matrix4(),currentThreshold),camera=new PerspectiveCamera(56,16/9,.25,1000)
  const look=(x,z,tx,tz)=>{camera.position.set(x,1.8,z);camera.lookAt(tx,1.4,tz);camera.updateMatrixWorld(true);return visible(camera)}
  assert.equal(look(10.5,-131,10.5,-120),false)
  assert.equal(look(10.5,-121,10.5,-125),true)
  cafe.threshold.toggle();for(let i=0;i<120;i++)cafe.threshold.step(1/60,[])
  assert.equal(look(10.5,-131,10.5,-120),true)
  assert.equal(look(10.5,-129,10.5,-134),false)
  openThreshold();assert.equal(currentThreshold(),undefined)
  assert.equal(look(10.5,-131,10.5,-120),true)
})

test('the camera stays under the vault',t=>{
  const cafe=opened(t),player=createTraversal(bays,6.8,{x:10.5,z:-128})
  for(const x of [7.6,8.45,10.5,11.3,12.65])for(const z of [-127,-129.7,-131,-134])for(let turn=0;turn<16;turn++){
    const camera=new PerspectiveCamera(65,16/9,.18),rig=followCamera(camera,player.blocks)
    rig.orbit(-turn*Math.PI/8/.005,160);rig.zoom(4000);rig.follow({x,y:.035,z},1/60,true)
    const roof=cafe.threshold.overhead(camera.position)
    if(roof!==undefined)assert.ok(camera.position.y<roof-.1,`${[x,z,turn]} ${camera.position.y} ${roof}`)
  }
})
