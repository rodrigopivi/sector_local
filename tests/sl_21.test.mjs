import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three/webgpu'
import {createServer} from 'vite'
import {campaign} from '../src/generative/mission/bridge.ts'
import {compileCampaign} from '../src/generative/mission/graph.ts'
import {bindProfiles,capabilities} from '../src/generative/capabilities/index.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {followCamera}=await server.ssrLoadModule('/src/follow.ts')
await server.close()
function fixture(blocks=[]){
  const camera=new PerspectiveCamera(65,1.6,.18,600)
  const rig=followCamera(camera,blocks)
  const feet={x:0,y:0,z:0}
  const step=(snap=true)=>{
    rig.follow(feet,1/60,snap)
    return rig.applyAim(feet,1/60,snap)
  }
  step()
  rig.sight.allow('full')
  return {camera,rig,s:rig.sight,step}
}
test('aim blends and restores the exact original lens and position',()=>{
  const {camera,s,step}=fixture()
  const start=camera.position.clone()
  s.cycle()
  step(false)
  assert.ok(camera.position.x>0&&camera.position.x<.53)
  for(let i=0;i<60;i++)step(false)
  assert.equal(camera.position.x,.53)
  s.swap()
  step()
  assert.equal(camera.position.x,-.53)
  s.cycle()
  assert.ok(step())
  assert.deepEqual(camera.position.toArray(),[0,1.55,0])
  assert.equal(camera.fov,72)
  s.cycle()
  assert.equal(step(),false)
  assert.ok(camera.position.equals(start))
  assert.equal(camera.fov,65)
  assert.equal(camera.near,.18)
})
test('sweep retracts against the diagonal wall and the opposite side stays free',()=>{
  const {camera,s,step}=fixture([{x:.64,z:1,w:.22,d:.28,c:1,s:0,top:4}])
  s.cycle()
  step()
  assert.ok(camera.position.x<=.271)
  s.swap()
  step()
  assert.equal(camera.position.x,-.53)
})
test('zoom and aim sensitivity are independent of follow zoom and forced FPS cannot cycle',()=>{
  const {camera,rig,s,step}=fixture()
  s.hold(true)
  rig.zoom(-2000)
  step()
  assert.ok(camera.fov<25)
  rig.orbit(100,0)
  assert.ok(Math.abs(rig.yaw)<.2)
  s.hold(false)
  step()
  assert.ok(camera.position.z>3)
  s.allow('forced')
  s.cycle()
  assert.equal(s.mode,'fps')
  step()
  s.allow('none')
  s.hold(true)
  s.cycle()
  assert.equal(s.mode,'third')
  assert.equal(camera.near,.18)
})
test('authored mission access includes OTS in M01, FPS after M13 and forced siege view',()=>{
  const graph=compileCampaign(data)
  const game=campaign(graph)
  const service=capabilities(bindProfiles(graph,raw),game.read,{climate:raw.climates['Bright Day'],camera:'third',distance:3.5,cursor:true})
  for(const mission of data.missions){
    assert.ok(game.begin(mission.id))
    while(game.read().stage){
      const {stage,token}=game.read()
      const rule=raw.bindings[mission.id].stages[stage.id]
      const frame=service.sample({area:rule.areas[0],aim:'fps',moving:false,paused:false,cinematic:false,touch:false,reducedMotion:false,sheltered:false,lensClearance:4})
      if(mission.id==='M01')assert.equal(frame.cameraAccess,'shoulder')
      if(mission.id==='M02')assert.equal(frame.cameraAccess,'none')
      if(mission.id<='M13')assert.notEqual(frame.camera,'fps')
      if(mission.id==='M14')assert.equal(frame.cameraAccess,'full')
      if(rule.actions.includes('waves'))assert.equal(frame.cameraAccess,'forced')
      for(const target of stage.targets??[undefined])assert.ok(game.dispatch(token,stage.events[0],target))
    }
  }
})
