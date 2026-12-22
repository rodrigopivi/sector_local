import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,Group} from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {airRifle}=await server.ssrLoadModule('/src/airRifle.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {bearing,interactionRadius}=await server.ssrLoadModule('/src/cities/arequipa/waypoint.ts')
await server.close()

test('return bearings track camera yaw across the behind-camera boundary',()=>{
  assert.equal(interactionRadius,2)
  const north={x:0,z:-1}
  assert.deepEqual([[0,-1],[1,-1],[1,0],[.01,1],[-.01,1],[-1,0]].map(([x,z])=>bearing(north,x,z)),['↑','↗','→','↓','↓','←'])
  assert.equal(bearing({x:1,z:0},0,-1),'←')
})

function lens(side){
  const camera=new PerspectiveCamera()
  camera.position.set(side*.53,1.7,1.75)
  camera.lookAt(0,0,-17)
  return camera
}

test('both hand centres follow the gun through carry and either aiming shoulder',()=>{
  const actor=protagonist()
  const weapon=airRifle(actor.root)
  for(const side of [1,-1])for(const aim of [true,false]){
    actor.pose(.016,0,false,true,0)
    const frame=weapon.update(lens(side),.016,aim,side,true,true)
    actor.brace(frame)
    actor.root.updateMatrixWorld(true)
    for(const [i,{elbow}] of actor.joints.limbs.entries()){
      const hand=elbow.localToWorld(new Vector3(0,-.335,0))
      const error=hand.distanceTo(new Vector3(...frame.hands[i].at))
      assert.ok(error<.015,JSON.stringify({side,aim,i,error}))
    }
  }
})

test('barrel points at the reticle on the paving, with optional silencer and removable model',()=>{
  for(const side of [1,-1]){
    const root=new Group(),weapon=airRifle(root)
    weapon.update(lens(side),.016,true,side,false,true)
    assert.equal(weapon.tip.visible,false)
    const axis=new Vector3(0,0,-1).applyQuaternion(weapon.root.quaternion)
    const hit=weapon.root.position.clone().addScaledVector(axis,-weapon.root.position.y/axis.y)
    assert.ok(hit.distanceTo(new Vector3(0,0,-17))<.001)
    weapon.dispose()
    assert.equal(root.children.length,0)
  }
})

test('recoil decays and reduced motion keeps a stable pose',()=>{
  const gun=airRifle(new Group()),camera=lens(1)
  const tick=reduced=>gun.update(camera,1/60,true,1,true,reduced)
  tick(true)
  const rest=gun.root.position.clone()
  gun.fire()
  assert.ok(tick(false).kick>.5)
  assert.ok(gun.root.position.z>rest.z)
  for(let i=0;i<30;i++)tick(false)
  assert.ok(gun.root.position.distanceTo(rest)<.001)
  gun.fire()
  assert.equal(tick(true).kick,0)
  assert.ok(gun.root.position.equals(rest))
})
