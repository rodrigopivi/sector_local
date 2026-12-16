import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createGait}=await server.ssrLoadModule('/src/gait.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {createTraversal,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()

function route(hz,mode,reduced=false){
  const stairs=mode==='stairs' || mode==='climb'
  const player=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,
    stairs?cathedral.world(0,3):undefined)
  const dt=1/hz,gait=createGait(),frames=[]
  for(let i=-Math.floor(hz*.45);i<hz*1.65;i++){
    const moving=mode!=='stand' && (i>=0 || !stairs) && (mode!=='stop' || i<hz*.3)
    if(mode==='stop' && i===Math.ceil(hz*.3))player.stop()
    const {x,y,z}=player.feet
    player.step(dt,0,moving?-1:0,!stairs && mode!=='walk',mode!=='climb' && (i===0 || i===Math.floor(.4*hz)))
    const speed=Math.hypot(player.feet.x-x,player.feet.z-z)*hz
    const pose=gait.update(dt,speed,player.airborne,reduced,(player.feet.y-y)*hz)
    if(i>=0)frames.push({...structuredClone(pose),air:player.airborne,y:player.feet.y,active:gait.active})
  }
  return frames
}

for(const hz of [30,60,120]){
  test('standing jump tucks, extends, absorbs contact and settles at '+hz+' Hz',()=>{
    const frames=route(hz,'stand'),low=route(hz,'stand',true)
    assert.ok(frames[0].air && frames[0].y>.055)
    assert.ok(frames[0].spread<.15)
    const landed=frames.findIndex(f=>!f.air)
    assert.ok(Math.abs(landed/hz-4.6/6)<.04)
    assert.ok(frames.slice(landed).every(f=>!f.air && f.feet.every(leg=>leg.lift===0)))
    const apex=frames[Math.floor(.38*hz)]
    assert.ok(apex.feet[0].lift>.15 && frames[landed-1].feet[0].lift<.01)
    const absorbed=frames[landed+Math.floor(.08*hz)]
    assert.ok(absorbed.height<.85 && absorbed.lean<-.15)
    assert.ok(low[landed+Math.floor(.08*hz)].height>absorbed.height+.06)
    assert.ok(!frames.at(-1).active && frames.at(-1).height===.96)
  })
  test('walking, sprinting, interrupted input and stairs at '+hz+' Hz',()=>{
    const climb=route(hz,'climb')
    assert.ok(climb.every(f=>!f.air && f.spread===.104))
    assert.ok(climb.at(-1).y>=.428)
    for(const mode of ['walk','sprint','stop','stairs']){
      const frames=route(hz,mode),landed=frames.findIndex(f=>!f.air)
      assert.ok(landed>hz*.6 && frames.slice(landed).every(f=>!f.air))
      assert.ok(frames[landed].feet[0].lift===0)
      if(mode==='stairs')assert.ok(frames[landed].y>.11 && landed<hz*.76)
      if(mode==='stop')assert.ok(!frames.at(-1).active && frames.at(-1).height===.96)
      else{
        const resumed=frames.slice(landed+Math.ceil(.32*hz))
        assert.ok(resumed.every(f=>f.active && f.spread===.104))
        for(const side of [0,1])assert.ok(resumed.some(f=>f.feet[side].lift>.07))
      }
    }
  })
}
test('rig reset during a jump clears the airborne pose and height history',()=>{
  const actor=protagonist()
  const hips=actor.root.children.find(part=>part.isBone)
  const height=hips.position.y
  actor.pose(1/60,0,false,false)
  for(let i=1;i<=20;i++){
    actor.root.position.y=4.6*i/60-6*(i/60)**2
    actor.pose(1/60,0,true,false)
  }
  assert.ok(hips.position.y<height-.06)
  actor.reset()
  assert.equal(hips.position.y,height)
  assert.equal(actor.pose(1/60,0,false,false),false)
})
