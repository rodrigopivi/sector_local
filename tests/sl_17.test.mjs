import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}
import study from '../tasks/evidence/SL_14/results.json' with {type:'json'}
import {campaign} from '../src/generative/mission/bridge.ts'
import {compileCampaign} from '../src/generative/mission/graph.ts'
import {bindProfiles,capabilities} from '../src/generative/capabilities/index.ts'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {pursuit,pursuitRoute,pursuitTrial}=await load('cities/arequipa/pursuit')
const {collisionLayout,radius,createTraversal}=await load('traversal')
const {frontage,portalDimensions}=await load('portalStairs')
const {clearance}=await load('pedestrians')
await server.close()
const {blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
const route=pursuitRoute()
const profile=bindProfiles(compileCampaign(data),raw)
function opening(store){
  const game=campaign(data,store)
  game.begin('M01')
  game.dispatch(game.read().token,'accepted')
  for(const home of ['south','north','east','west'])game.dispatch(game.read().token,'flockCleared',home)
  return game
}
function setup(game=opening(),rules={}){
  assert.ok(game.begin('M02'))
  const access=capabilities(profile,game.read,{camera:'third',distance:4,cursor:true,climate:raw.climates['Bright Day']})
  const chase=pursuit(game,access,{...pursuitTrial,...rules})
  const player={x:-1,y:.055,z:-12}
  const frame={controls:{area:'fountain.north',paused:false,cinematic:false,moving:true,touch:false,
    sheltered:false,reducedMotion:false,aim:'third',lensClearance:4},
    from:player,to:player,facing:{x:1,z:0},blocks:[],visible:()=>true,occupied:()=>false,safe:()=>true,
    sprinting:true,onFoot:true,focused:true}
  let sequence=0
  const cmd=action=>({sequence:sequence++,actor:'player',token:game.read().token,action,target:action==='recover'?'tourist.gear':'pickup.runner'})
  function start(){
    chase.advance(.1,frame,cmd('witness'))
    assert.equal(chase.read().phase,'chase')
    assert.equal(chase.read().distance,0)
    frame.controls.area='portales.chase'
  }
  return {game,...chase,frame,cmd,start}
}

test('installed route matches SL_14 and supports a runner every 5 cm',()=>{
  // SL_50 goes on where the study ends.
  assert.ok(route.lengths.length>=study.path.anchors.length)
  for(const [i,[x,y,z,d]] of study.path.anchors.entries()){
    const p=route.at(route.lengths[i])
    assert.ok(Math.hypot(x-p.x,y-p.y,z-p.z)<.001&&Math.abs(d-route.lengths[i])<.001)
  }
  for(let d=0;d<=route.total;d+=.05){
    const p=route.at(d)
    assert.ok(clearance(p.x,p.z,blocks)>radius)
  }
})

test('menu, focus and cutscene stop clocks, temporary loss freezes the marker and reacquisition resets it',()=>{
  const s=setup()
  s.start()
  s.advance(.2,s.frame)
  const initial=s.read()
  s.frame.visible=()=>false
  for(const frame of [{focused:false},{controls:{...s.frame.controls,paused:true}},{controls:{...s.frame.controls,cinematic:true}}])
    s.advance(.25,{...s.frame,...frame})
  assert.deepEqual(s.read(),initial)
  for(let i=0;i<12;i++)s.advance(.25,s.frame)
  assert.deepEqual(s.read().lastSeen,initial.position)
  assert.ok(s.read().hidden>2.9)
  s.frame.visible=()=>true
  s.advance(.1,s.frame)
  assert.equal(s.read().hidden,0)
  assert.deepEqual(s.read().lastSeen,s.read().position)
  s.frame.visible=()=>false
  for(let i=0;i<25;i++)s.advance(.25,s.frame)
  assert.equal(s.read().phase,'lost')
  assert.equal(s.game.read().next,'M02')
  assert.deepEqual(s.game.read().temporary,[])
})

test('a real Flores pier blocks sight and interaction, a moving obstruction holds the runner',()=>{
  const s=setup()
  s.start()
  const edge=frontage('Flores'),axis=-edge.length/portalDimensions.bays.Flores/2
  for(let i=0;i<120*30;i++){
    if(s.read().distance>=75.35&&edge.local(s.read().position).x<=axis+.02)break
    s.advance(1/120,s.frame)
  }
  assert.ok(Math.abs(edge.local(s.read().position).x-axis)<.05)
  const stationary=s.read().position
  s.frame.from=s.frame.to={...edge.world(axis,1.6),y:.055}
  s.frame.facing={x:1,z:0}
  s.frame.blocks=blocks
  s.frame.occupied=()=>true
  s.advance(.2,s.frame,s.cmd('disable'))
  assert.equal(s.read().phase,'chase')
  assert.ok(s.read().hidden>.19)
  assert.deepEqual(s.read().position,stationary)
  s.frame.from=s.frame.to={...edge.world(axis,-1.5),y:.101}
  s.advance(.2,s.frame,s.cmd('disable'))
  assert.equal(s.read().phase,'secured')
})

test('swept contact catches a mid-frame crossing with both endpoints outside reach',()=>{
  const s=setup()
  s.start()
  s.frame.occupied=()=>true
  s.frame.from={x:-1.4,y:.055,z:-12}
  s.frame.to={x:1.4,y:.055,z:-12}
  s.advance(.01,s.frame,s.cmd('tackle'))
  assert.equal(s.read().phase,'secured')
  assert.equal(s.game.read().next,'M02')
})

test('unauthorized or unsafe attempts cannot stop the runner',()=>{
  const s=setup()
  s.start()
  s.frame.occupied=()=>true
  for(const patch of [{sprinting:false},{onFoot:false},{safe:()=>false},{visible:()=>false},
    {facing:{x:-1,z:0}},{from:{...s.frame.from,y:4},to:{...s.frame.to,y:4}},
    {controls:{...s.frame.controls,area:'plaza.admin'}}]){
    s.advance(.01,{...s.frame,...patch},s.cmd('tackle'))
  }
  for(const patch of [{target:'civilian'},{actor:'other'},{token:{}}])
    s.advance(.01,s.frame,{...s.cmd('disable'),...patch})
  assert.equal(s.read().phase,'chase')
  assert.equal(s.cancel(),true)
  assert.equal(s.cancel(),false)
  assert.equal(s.game.read().next,'M02')
})

test('confirmed escape at different frame rates, fresh retry rejects old attempt and stage tickets',()=>{
  const durations=[]
  for(const hz of [15,60,144]){
    const s=setup()
    s.start()
    const stale=s.cmd('disable')
    let frames=0
    while(s.read().phase==='chase'&&frames<150*hz){s.advance(1/hz,s.frame);frames++}
    durations.push(frames/hz)
    assert.equal(s.read().phase,'escaped')
    assert.equal(s.read().distance,route.total)
    const retry=setup(s.game)
    const witness=retry.cmd('witness')
    retry.start()
    retry.advance(.1,retry.frame,stale)
    retry.advance(.1,retry.frame,{...witness,action:'disable'})
    assert.equal(retry.read().phase,'chase')
    assert.equal(s.cancel(),false)
    assert.equal(s.game.read().ledger.length,1)
  }
  assert.ok(Math.max(...durations)-Math.min(...durations)<.07)
  console.log('Escape seconds at 15, 60, 144 Hz',durations)
})

test('valid contact exactly on the escape line wins, contact beyond it loses',()=>{
  for(const extra of [0,.01]){
    const s=setup()
    s.start()
    for(let i=0;i<15000&&s.read().distance<route.total-.6;i++)s.advance(.01,s.frame)
    assert.ok(s.read().distance>=route.total-.6)
    const end=route.at(route.total)
    const ahead=pursuitTrial.tackle+extra
    s.frame.from=s.frame.to={...end,x:end.x+end.tx*ahead,z:end.z+end.tz*ahead}
    s.frame.facing={x:-end.tx,z:-end.tz}
    s.advance(.25,s.frame,s.cmd('tackle'))
    assert.equal(s.read().phase,extra?'escaped':'secured')
  }
})

test('only matching gear in reach settles each stop, reload and replay preserve one grant',()=>{
  for(const stop of ['tackle','disable']){
    let saved=null,writes=0
    const store={getItem:()=>saved,setItem:(_,s)=>{saved=s;writes++}}
    const s=setup(opening(store))
    s.start()
    s.frame.controls.touch=true
    s.advance(.1,s.frame,s.cmd(stop))
    assert.equal(s.read().phase,'secured')
    assert.equal(s.game.read().ledger.length,1)
    const recover=s.cmd('recover')
    s.advance(.1,s.frame,{...recover,target:'different'})
    s.advance(.1,{...s.frame,to:{...s.frame.to,x:20}},recover)
    assert.equal(s.game.read().next,'M02')
    s.advance(.1,s.frame,recover)
    assert.equal(s.read().phase,'secured')
    const fresh=s.cmd('recover')
    s.advance(.1,s.frame,fresh)
    s.advance(.1,s.frame,fresh)
    assert.equal(s.read().phase,'recovered')
    const restored=campaign(data,store)
    assert.equal(restored.read().next,'M03')
    assert.ok(['sprintTackle','staminaUpgrade'].every(k=>restored.read().inventory.includes(k)))
    const replay=setup(restored)
    replay.start()
    for(const a of [stop,'recover'])replay.advance(.1,replay.frame,replay.cmd(a))
    assert.equal(writes,2)
    assert.deepEqual(replay.game.read().ledger,s.game.read().ledger)
  }
})

test('a missed or paused action cannot be delivered again after the obstruction clears',()=>{
  const s=setup()
  s.start()
  for(const patch of [{safe:()=>false},{focused:false}]){
    const cmd=s.cmd('tackle')
    s.advance(.05,{...s.frame,...patch},cmd)
    s.advance(.05,s.frame,cmd)
    assert.equal(s.read().phase,'chase')
  }
  s.advance(.05,s.frame,s.cmd('tackle'))
  assert.equal(s.read().phase,'secured')
  assert.ok(s.cancel())
  assert.deepEqual(s.game.read().temporary,[])
  assert.equal(s.game.read().ledger.length,1)
})

test('installed sprint acceleration closes a two-second head start on the east path',()=>{
  for(const hz of [30,60]){
    const s=setup(),dt=1/hz
    const actor=createTraversal(portalDimensions.bays,portalDimensions.floor,route.at(0))
    s.frame.controls.touch=hz===30
    s.frame.blocks=actor.blocks
    s.start()
    s.frame.from=s.frame.to={...actor.feet}
    for(let i=0;i<2*hz;i++)s.advance(dt,s.frame)
    assert.ok(s.read().distance>8)
    for(let i=0;i<8*hz&&s.read().phase==='chase';i++){
      const p=s.read().position
      const x=p.x-actor.feet.x,z=p.z-actor.feet.z,d=Math.hypot(x,z)
      s.frame.from={...actor.feet}
      s.frame.facing={x:x/d,z:z/d}
      actor.step(dt,x/d,z/d,true)
      s.frame.to={...actor.feet}
      s.advance(dt,s.frame,d<1.6?s.cmd('tackle'):undefined)
    }
    assert.equal(s.read().phase,'secured')
    assert.equal(s.game.read().ledger.length,1)
  }
})

test('theft trigger requires the fountain and a restored player, old sessions cannot cancel replacements',()=>{
  const s=setup()
  s.advance(.1,{...s.frame,controls:{...s.frame.controls,area:'portales.chase'}},s.cmd('witness'))
  s.advance(.1,{...s.frame,controls:{...s.frame.controls,cinematic:true}},s.cmd('witness'))
  assert.equal(s.read().phase,'theft')
  s.start()
  const old=s.cmd('disable')
  assert.ok(s.game.abort(old.token))
  const next=setup(s.game)
  next.start()
  s.advance(.1,s.frame,old)
  assert.equal(s.read().phase,'cancelled')
  assert.equal(s.cancel(),false)
  assert.equal(next.game.read().stage.id,'chase')
})

test('runner yields and accelerates again without cutting across the turn',()=>{
  const s=setup()
  s.start()
  for(let i=0;i<12;i++)s.advance(.25,s.frame)
  const before=s.read()
  s.frame.occupied=()=>true
  s.advance(.2,s.frame)
  assert.equal(s.read().distance,before.distance)
  s.frame.occupied=()=>false
  s.advance(.1,s.frame)
  assert.ok(s.read().distance>before.distance&&s.read().speed<=pursuitTrial.acceleration*.1+1e-6)
  let steps=0
  s.frame.occupied=(a,b)=>{
    const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2}
    assert.ok(clearance(mid.x,mid.z,blocks)>radius)
    steps++
    return false
  }
  while(s.read().phase==='chase'&&steps<15000)s.advance(.2,s.frame)
  assert.equal(s.read().phase,'escaped')
})
