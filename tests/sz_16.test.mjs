import test from 'node:test'
import assert from 'node:assert/strict'
import {flockObjective} from '../src/cities/arequipa/flock.ts'
import {flockSimulation,HOMES} from '../src/pigeons.ts'
import {campaign} from '../src/generative/mission/bridge.ts'
import {compileCampaign} from '../src/generative/mission/graph.ts'
import {bindProfiles,capabilities} from '../src/generative/capabilities/index.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}

const profile=bindProfiles(compileCampaign(data),raw)
const tuning={range:20,panicHeat:4,patrolHeat:8}
function setup(reduced=false,game=campaign(data)){
  const access=capabilities(profile,game.read,{camera:'third',distance:4,cursor:true,climate:raw.climates['Bright Day']})
  const flock=flockSimulation({reduced:()=>reduced})
  const scene={onFoot:true,equipment:'silencedAirRifle',hit:null,player:null,cameraClear:true,playerClear:true,
    witnesses:[],controls:{area:'plaza.flock',aim:'ots',paused:false,cinematic:false,touch:reduced,
      moving:false,lensClearance:4,reducedMotion:reduced,sheltered:false}}
  const create=()=>flockObjective(game,access,flock,()=>scene,tuning)
  assert.ok(game.begin('M01'))
  assert.throws(create,/stage/)
  assert.ok(game.dispatch(game.read().token,'accepted'))
  const token=game.read().token
  const act=create()
  let sequence=0
  function fire(index,overrides={}){
    const {x,z}=HOMES[index]
    scene.hit={x,z}
    scene.player={x,z:z+10}
    return act({token,actor:'player',sequence:sequence++,...overrides})
  }
  return {game,flock,scene,fire,act,token,create}
}

test('only a new, authorized shot at a visible, reachable home counts',()=>{
  const {game,scene,fire,act,token,flock}=setup()
  for(const overrides of [{actor:'resident'},{token:{}},{sequence:NaN},{sequence:-1}])assert.equal(fire(0,overrides),null)
  for(const [object,values] of [[scene,{onFoot:false,cameraClear:false,playerClear:false,equipment:'none'}],
    [scene.controls,{area:'plaza.admin',paused:true,cinematic:true,aim:'fps'}]]){
    for(const [key,value] of Object.entries(values)){
      const old=object[key]
      object[key]=value
      assert.equal(fire(0),null)
      object[key]=old
    }
  }
  let sequence=100
  for(const hit of [null,{x:0,z:0},{x:0,z:-24},{x:NaN,z:18}]){
    scene.hit=hit
    assert.equal(act({actor:'player',sequence:sequence++,token}),null)
  }
  assert.ok(flock.birds.every(b=>b.state==='ground'))
  assert.equal(fire(0,{sequence:103}),null)
  assert.equal(fire(0,{sequence:104}).count,9)
  assert.equal(fire(1,{sequence:104}),null)
  assert.deepEqual(game.read().targets,['south'])
  assert.ok(flock.birds.filter(b=>b.home!==0).every(b=>b.state==='ground'))
})

test('ambient alarm, tremor, landing and repeated departures never grant extra homes',()=>{
  const {fire,flock,game}=setup()
  flock.update(.03,{x:0,z:18,speed:1})
  assert.equal(fire(0),null)
  flock.scatter()
  assert.equal(fire(1),null)
  assert.deepEqual(game.read().targets,[])
  for(let i=0;i<1800;i++)flock.update(1/60,null)
  assert.ok(fire(1))
  for(let i=0;i<1800;i++)flock.update(1/60,null)
  assert.equal(fire(1),null)
  assert.deepEqual(game.read().targets,['west'])
  const west=flock.birds.filter(b=>b.home===1)
  assert.ok(west.every(b=>b.state==='away'))
  game.abort(game.read().token)
  for(let i=0;i<600;i++)flock.update(1/60,null)
  assert.ok(west.every(b=>b.state==='ground'))
})

test('clean reduced-motion touch run persists once and replay cannot change settlement',()=>{
  let saved=null,writes=0
  const store={getItem:()=>saved,setItem:(_,s)=>{saved=s;writes++}}
  const {game,fire,scene}=setup(true,campaign(data,store))
  scene.witnesses=[{id:'inside',role:'tourist',sees:false,hears:true,sheltered:true}]
  for(const i of [2,3,1,0])assert.equal(fire(i).count,HOMES[i].count)
  assert.equal(fire(0),null)
  const restored=campaign(data,store)
  assert.deepEqual(restored.read().inventory,['airRifle','cash','cleanFlockCash'])
  assert.equal(restored.read().next,'M02')
  const replay=setup(false,restored)
  replay.scene.equipment='airRifle'
  for(const i of [0,1,2,3])assert.ok(replay.fire(i))
  assert.equal(writes,1)
  assert.deepEqual(restored.read().ledger,game.read().ledger)
})

test('final tick includes panic and patrol heat before reward and deduplicates witnesses',()=>{
  const {game,fire,scene}=setup()
  for(const i of [2,0,1])fire(i)
  const tourist={id:'guest',role:'tourist',sees:false,hears:true,sheltered:false}
  scene.witnesses=[tourist,tourist,{id:'guard',role:'patrol',sees:true}]
  assert.deepEqual(fire(3),{home:'north',count:6,heat:12,panic:['guest'],patrol:['guard']})
  assert.equal(game.read().pressure,12)
  assert.deepEqual(game.read().inventory,['airRifle','cash'])
})

test('unsilenced action and patrol detection each forfeit the bonus for the entire attempt',()=>{
  for(const patrol of [true,false]){
    const {game,fire,scene}=setup()
    if(patrol)scene.witnesses=[{id:'guard',role:'patrol',sees:true}]
    else scene.equipment='airRifle'
    fire(1)
    scene.equipment='silencedAirRifle'
    scene.witnesses=[]
    for(const i of [0,2,3])fire(i)
    assert.equal(game.read().pressure,patrol?8:0)
    assert.deepEqual(game.read().inventory,['airRifle','cash'])
  }
})

test('abort discards the provisional result and old commands cannot follow a retry',()=>{
  const {game,scene,fire,token}=setup()
  scene.witnesses=[{id:'guest',role:'civilian',sees:true}]
  assert.equal(fire(0).heat,4)
  assert.ok(game.abort(token))
  assert.deepEqual(game.read().ledger,[])
  assert.equal(game.read().pressure,0)
  const retry=setup(false,game)
  assert.equal(fire(1),null)
  assert.equal(fire(1,{token:retry.token}),null)
  assert.deepEqual(game.read().targets,[])
  assert.ok(retry.fire(1))
})

test('a fully airborne group cannot be claimed during its landing glide',()=>{
  const {flock,fire,game}=setup()
  flock.scatter()
  const south=flock.birds.filter(b=>b.home===0)
  for(let i=0;i<1200&&!south.some(b=>b.state==='land');i++)flock.update(1/60,null)
  assert.ok(south.some(b=>b.state==='land'))
  assert.equal(fire(0),null)
  assert.deepEqual(game.read().targets,[])
})
