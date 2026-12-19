import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Box3 } from 'three/webgpu'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {clearance,followCamera,RIDE}=await server.ssrLoadModule('/src/follow.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {createTraversal,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()
const spawn={x:0,y:.055,z:35}
const makePlayer=()=>createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8)
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)

test('orbit is independent, returns to the same view and centers the protagonist',()=>{
  const camera=new PerspectiveCamera(65,16/9,.07,42000)
  const rig=followCamera(camera,makePlayer().blocks)
  rig.follow(spawn,0,false)
  const start=camera.position.clone()
  for(let i=0;i<4;i++){
    rig.orbit(-Math.PI*100,0)
    rig.follow(spawn,.1,false)
    const direction=new Vector3(spawn.x,spawn.y+1.22,spawn.z).sub(camera.position).normalize()
    near(camera.getWorldDirection(new Vector3()).dot(direction),1)
  }
  near(start.distanceTo(camera.position),0)
  assert.deepEqual(spawn,{x:0,y:.055,z:35})
})
test('camera clears walls, including parallel rays and rotated piers, then recovers',()=>{
  const wall={x:0,z:1,c:1,s:0,w:2,d:.1,top:Infinity}
  const camera=new PerspectiveCamera()
  const rig=followCamera(camera,[wall])
  const feet={x:0,y:0,z:0}
  rig.follow(feet,0,false)
  near(camera.position.z,.75)
  assert.ok(camera.position.y>2)
  rig.orbit(-Math.PI*100,0)
  rig.follow(feet,.01,false)
  assert.ok(camera.position.x>.75 && camera.position.x<2)
  rig.follow(feet,.01,true)
  assert.ok(camera.position.x>3)
  const c=Math.SQRT1_2
  near(clearance(feet,c,c,4,1,[{...wall,c,s:c,x:c,z:c}]),.75)
  near(clearance(feet,1,0,4,1,[wall]),4)
  near(clearance(feet,0,1,4,1,[{...wall,top:.6}]),4)
})
test('the nave crossing allows a full orbit without entering the pew banks',()=>{
  const feet={...cathedral.world(0,-12),y:.43}
  const camera=new PerspectiveCamera()
  const player=makePlayer()
  const rig=followCamera(camera,player.blocks)
  for(let i=0;i<72;i++){
    rig.orbit(200*Math.PI/36,0)
    rig.follow(feet,.05,true)
    const local=cathedral.local(camera.position)
    assert.ok(Math.abs(local.x)<1.85 || Math.abs(local.z+12)<1.26)
    assert.ok(camera.position.distanceTo(new Vector3(feet.x,feet.y+1.65,feet.z))>.7)
  }
})
test('one articulated body animates, stops, jumps and resets without accumulating geometry',()=>{
  const actor=protagonist()
  const bounds=new Box3().setFromObject(actor.root,true)
  assert.ok(bounds.min.y>-.01 && bounds.min.y<.01 && bounds.max.y>1.7 && bounds.max.y<1.9)
  const transforms=()=>{
    actor.root.updateMatrixWorld()
    const list=[]
    actor.root.traverse(part=>{if(part.isMesh)list.push(part.matrixWorld.toArray())})
    return list
  }
  const start=transforms()
  for(const speed of [1.9,6.4]){
    for(let i=0;i<30;i++)actor.pose(1/60,speed,false,false)
    const stride=transforms()
    assert.notDeepEqual(stride,start)
    actor.pose(.1,speed,true,false)
    assert.notDeepEqual(transforms(),stride)
    for(let i=0;i<90;i++)actor.pose(1/60,0,false,true)
    assert.deepEqual(transforms(),start)
  }
  actor.root.rotation.y=1
  actor.reset()
  assert.deepEqual(transforms(),start)
})
test('zoom eases to bounded distances, clears obstacles and recenters behind the actor',()=>{
  const camera=new PerspectiveCamera(65,16/9,.07,42000)
  const blocks=[]
  const rig=followCamera(camera,blocks)
  rig.follow(spawn,0,false)
  rig.zoom(-1e5)
  rig.follow(spawn,.02,false)
  assert.ok(camera.position.z-spawn.z>2.5)
  rig.follow(spawn,.02,true)
  near(camera.position.z-spawn.z,1.65*Math.cos(.15))
  for(const h of [0,1.8]){
    const p=new Vector3(0,spawn.y+h,spawn.z)
    camera.updateMatrixWorld()
    assert.ok(Math.abs(p.project(camera).y)<1)
  }
  rig.zoom(1e5)
  rig.orbit(0,-999)
  rig.follow(spawn,.02,true)
  near(camera.position.z-spawn.z,5.5*Math.cos(.235))
  assert.ok(camera.position.y>spawn.y+.2)
  blocks.push({x:0,z:36,c:1,s:0,w:1,d:.1,top:Infinity})
  rig.follow(spawn,.02,false)
  near(camera.position.z-spawn.z,.75)
  rig.center(Math.PI/2)
  rig.follow(spawn,.02,true)
  near(camera.position.x,3.5*Math.cos(.15))
})

test('continuous knees blend both sides and retain calf attachment through the sprint cycle',()=>{
  const actor=protagonist(),legs=[]
  actor.root.traverse(o=>{if(o.isSkinnedMesh)legs.push(o)})
  assert.equal(legs.length,2)
  const samples=legs.map(mesh=>{
    const {position,skinWeight}=mesh.geometry.attributes
    const zones=new Set()
    let calf=-1
    for(let i=0;i<position.count;i++){
      const a=skinWeight.getX(i),b=skinWeight.getY(i),c=skinWeight.getZ(i)
      near(a+b+c,1)
      if(a*b>0)zones.add('above')
      if(c*b>0)zones.add('below')
      if(b===1)zones.add('cap')
      if(Math.abs(position.getY(i)+.594)<.001 && position.getZ(i)>.07){
        near(c,1)
        calf=i
      }
    }
    assert.equal(zones.size,3)
    assert.ok(calf>=0)
    return {mesh,calf,rest:new Vector3().fromBufferAttribute(position,calf)}
  })
  let deepest=0
  for(let i=0;i<90;i++){
    actor.pose(1/60,6.4,i>=80,false)
    actor.root.updateMatrixWorld(true)
    for(const {mesh,calf,rest} of samples){
      const [,knee,shin]=mesh.skeleton.bones
      deepest=Math.max(deepest,-shin.rotation.x)
      near(knee.rotation.x,shin.rotation.x/2)
      const actual=mesh.applyBoneTransform(calf,rest.clone()).applyMatrix4(mesh.matrixWorld)
      const expected=rest.clone().sub(shin.position).applyMatrix4(shin.matrixWorld)
      near(actual.distanceTo(expected),0)
    }
  }
  assert.ok(deepest>Math.PI/2)
  actor.reset()
  actor.root.updateMatrixWorld(true)
  const bounds=new Box3().setFromObject(actor.root,true)
  near(bounds.min.y,0,.01)
})

test('clear glasses and sculpted face stay together during movement and reset',()=>{
  const actor=protagonist()
  const face=actor.root.getObjectByName('Rostro')
  const glasses=actor.root.getObjectByName('Montura')
  const lenses=actor.root.getObjectByName('Cristales')
  assert.equal(face.parent,glasses.parent)
  assert.equal(face.parent,lenses.parent)
  assert.ok(lenses.material.transparent && lenses.material.opacity<.2 && !lenses.material.depthWrite)
  const p=face.geometry.attributes.position
  const uv=face.geometry.attributes.uv
  let nose=0
  for(let i=0;i<p.count;i++){
    assert.ok(uv.getX(i)>=0 && uv.getX(i)<=1 && uv.getY(i)>=0 && uv.getY(i)<=1)
    nose=Math.min(nose,p.getZ(i))
  }
  lenses.geometry.computeBoundingBox()
  const bounds=lenses.geometry.boundingBox
  assert.ok(nose<bounds.min.z && bounds.min.x<-.058 && bounds.max.x>.058)
  const relative=()=>{
    actor.root.updateMatrixWorld(true)
    return glasses.matrixWorld.clone().invert().multiply(face.matrixWorld)
  }
  for(const air of [false,true]){
    actor.pose(.1,6.4,air,false)
    const transform=relative()
    transform.elements.forEach((n,i)=>near(n,i%5===0?1:0))
  }
  actor.reset()
  assert.equal(actor.root.getObjectByName('Montura'),glasses)
})

test('riding frames the bicycle: longer boom, lower camera, trailing yaw and a wider view at speed (CORE_13)',()=>{
  const camera=new PerspectiveCamera(65,16/9,.07,42000)
  const rig=followCamera(camera,[])
  const at={x:0,y:.055,z:0}
  rig.follow(at,0,false)
  const boom=()=>Math.hypot(camera.position.x-at.x,camera.position.z-at.z)
  const walking=boom()
  // Riding west (heading π/2) at cruise.
  rig.ride({speed:4.8,heading:Math.PI/2})
  for(let i=0;i<180;i++)rig.follow(at,1/60,false)
  assert.ok(boom()>walking+.6,'longer boom '+boom()+' vs '+walking)
  // Lower: a flatter look over the bars than the walking default.
  assert.ok(camera.rotation.x>-.12,'flatter pitch '+camera.rotation.x)
  near(rig.yaw,Math.PI/2,.02)
  // Behind the rider: the camera sits east of a westbound bicycle.
  assert.ok(camera.position.x>at.x+3,'behind '+camera.position.x)
  assert.ok(camera.fov>RIDE.fov+3 && camera.fov<=RIDE.fov+RIDE.fovGain,'wider '+camera.fov)
  // A manual look round holds for a moment before the trail resumes.
  rig.orbit(-200,0)
  const looked=rig.yaw
  for(let i=0;i<30;i++)rig.follow(at,1/60,false)
  near(rig.yaw,looked,1e-9)
  for(let i=0;i<300;i++)rig.follow(at,1/60,false)
  near(rig.yaw,Math.PI/2,.02)
  // Off the bicycle the frame and the field of view return.
  rig.ride(undefined)
  for(let i=0;i<240;i++)rig.follow(at,1/60,false)
  // The boom length returns; the flatter riding pitch is kept until the player looks round.
  near(boom(),walking,.05)
  near(camera.fov,RIDE.fov,1e-9)
})
test('reduced motion keeps the riding field of view fixed; walking never changes it',()=>{
  const camera=new PerspectiveCamera(50,16/9,.07,42000)
  const rig=followCamera(camera,[])
  for(let i=0;i<60;i++)rig.follow({x:0,y:0,z:0},1/60,false)
  assert.equal(camera.fov,50)
  rig.ride({speed:7,heading:0})
  for(let i=0;i<120;i++)rig.follow({x:0,y:0,z:0},1/60,true)
  assert.equal(camera.fov,RIDE.fov)
})
