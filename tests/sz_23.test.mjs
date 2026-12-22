import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {aimCamera}=await server.ssrLoadModule('/src/aimCamera.ts')
const {airRifle}=await server.ssrLoadModule('/src/airRifle.ts')
await server.close()

function fixture(blocks=[]){
  const camera=new PerspectiveCamera(65,1.6,.18,600)
  const sight=aimCamera(camera,blocks)
  sight.allow('shoulder',true)
  const feet={x:2,y:.055,z:5}
  const step=(snap=true,pitch=-.12)=>{
    camera.position.set(2,2,9)
    camera.rotation.set(-.12,.25,0,'YXZ')
    return sight.apply(feet,.25,pitch,1/60,snap)
  }
  const hit=()=>{
    const dir=camera.getWorldDirection(new Vector3())
    return dir.multiplyScalar((feet.y-camera.position.y)/dir.y).add(camera.position)
  }
  return {camera,sight,feet,hit,step}
}

test('sight requires a rifle and a selected shoulder view, with independent hold and toggle',()=>{
  const {sight:s}=fixture()
  s.toggleAim()
  s.hold(true)
  assert.equal(s.mode,'third')
  assert.equal(s.aiming,false)
  s.hold(false)
  s.cycle()
  assert.equal(s.mode,'ots')
  assert.equal(s.aiming,false)
  s.hold(true)
  assert.ok(s.aiming)
  s.hold(false)
  assert.equal(s.aiming,false)
  s.toggleAim()
  s.hold(true)
  s.hold(false)
  assert.ok(s.aiming)
  s.release()
  assert.equal(s.aiming,false)
  s.allow('full')
  s.cycle()
  s.toggleAim()
  assert.equal(s.aiming,false)
})

test('paving stays centred throughout the eye transition and the shoulder pose returns exactly',()=>{
  for(const left of [false,true])for(const pitch of [-.1,-.27,-.55]){
    const {sight:s,step,hit,camera,feet}=fixture()
    s.cycle()
    if(left)s.swap()
    step(true,pitch)
    const p=camera.position.clone(),target=hit(),fov=camera.fov
    s.toggleAim()
    for(let i=0;i<60;i++){
      step(false,pitch)
      assert.ok(hit().distanceTo(target)<1e-6)
    }
    assert.equal(s.mode,'ots')
    assert.equal(s.blend,1)
    assert.equal(camera.position.x,feet.x)
    assert.equal(camera.position.z,feet.z)
    assert.equal(camera.fov,30)
    s.toggleAim()
    for(let i=0;i<60;i++)step(false,pitch)
    assert.ok(camera.position.distanceTo(p)<1e-6)
    assert.equal(camera.fov,fov)
  }
})

test('reduced motion snaps, pre-zoom never widens and mode or access changes release the lens',()=>{
  const {sight:s,step,camera}=fixture()
  s.cycle()
  s.toggleZoom()
  step()
  const zoom=camera.fov
  s.toggleAim()
  assert.ok(step())
  assert.ok(camera.fov<=zoom)
  assert.equal(s.blend,1)
  s.cycle()
  step()
  assert.equal(s.mode,'third')
  assert.equal(s.aiming,false)
  assert.equal(camera.fov,65)
  s.cycle()
  s.toggleAim()
  step()
  s.allow('none')
  assert.equal(s.blend,0)
  assert.equal(camera.near,.18)
  assert.equal(camera.fov,65)
})

test('optic follows the eye, leaves the character model and detaches at teardown',()=>{
  const {sight:s,camera,step}=fixture()
  const scene=new Group(),actor=new Group()
  scene.add(actor)
  const gun=airRifle(actor)
  const tick=()=>{actor.visible=!step();gun.update(camera,1/60,true,1,true,true,s.blend)}
  s.cycle()
  tick()
  assert.equal(gun.optic.visible,false)
  s.toggleAim()
  tick()
  assert.equal(actor.visible,false)
  assert.ok(gun.optic.visible&&gun.optic.parent===scene)
  assert.ok(gun.optic.position.equals(camera.position))
  assert.ok(gun.optic.quaternion.equals(camera.quaternion))
  gun.dispose()
  assert.equal(scene.children.length,1)
  assert.equal(actor.children.length,0)
})
