import test from 'node:test'
import assert from 'node:assert/strict'
import {FLOCKS,flockObjective,rules} from '../src/cities/arequipa/flock.ts'
import {campaign} from '../src/generative/mission/bridge.ts'
import {compileCampaign} from '../src/generative/mission/graph.ts'
import {bindProfiles,capabilities} from '../src/generative/capabilities/index.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}

const profile=bindProfiles(compileCampaign(data),raw),ids=FLOCKS.map(f=>f.id)
function setup(game=campaign(data),limits=rules){
  const access=capabilities(profile,game.read,{camera:'third',distance:4,cursor:true,climate:raw.climates['Bright Day']})
  const controls={area:'plaza.flock',aim:'ots',paused:false,cinematic:false,touch:false,moving:false,lensClearance:4,reducedMotion:false,sheltered:false,onFoot:true}
  const create=()=>flockObjective(game,access,()=>controls,limits)
  assert.ok(game.begin('M01'))
  assert.throws(create,/stage/)
  assert.ok(game.dispatch(game.read().token,'accepted'))
  const task=create()
  const clear=id=>{for(let i=0;i<limits.quota;i++){assert.ok(task.shoot());task.hit(id)}}
  return {game,controls,task,clear}
}

test('a pellet leaves only behind the scope, on foot, at the railing and with the game running',()=>{
  const {controls,task}=setup()
  for(const [key,value] of Object.entries({onFoot:false,area:'outside',paused:true,cinematic:true,aim:'third'})){
    const old=controls[key]
    controls[key]=value
    assert.equal(task.shoot(),false,key)
    controls[key]=old
  }
  assert.ok(task.shoot())
  assert.equal(task.stats.shots,1)
})

test('three birds clear a flock, further ones count for accuracy only and four flocks end the job',()=>{
  const {game,task}=setup()
  assert.equal(task.hit('elsewhere'),null)
  assert.deepEqual([1,2,3,4].map(()=>task.hit('west')),[2,1,0,null])
  assert.deepEqual(game.read().targets,['west'])
  assert.equal(task.stats.hits,4)
  for(const id of ids.filter(i=>i!=='west'))for(let i=0;i<3;i++)task.hit(id)
  assert.equal(task.stats.cleared,4)
  assert.equal(game.read().next,'M02')
  assert.deepEqual(game.read().inventory,['airRifle','cash','cleanFlockCash'])
  assert.equal(task.active(),false)
  assert.equal(task.shoot(),false)
  assert.equal(task.hit('west'),null)
})

test('one scared person costs the clean bonus, and nothing else',()=>{
  const {game,task,clear}=setup()
  assert.equal(task.scare(0),false)
  assert.ok(task.scare(2))
  assert.equal(task.stats.panicked,2)
  assert.equal(game.read().pressure,rules.panicHeat)
  for(let i=0;i<20;i++)task.scare(1)
  assert.equal(game.read().pressure,100)
  ids.forEach(clear)
  assert.deepEqual(game.read().inventory,['airRifle','cash'])
})

test('the clock ends the attempt without a reward, and the next one starts from nothing',()=>{
  const {game,task,clear}=setup()
  clear('south')
  task.tick(rules.seconds-1)
  assert.ok(task.active())
  task.tick(-50)
  task.tick(5)
  assert.ok(task.out)
  assert.equal(task.stats.time,rules.seconds)
  assert.equal(task.shoot(),false)
  assert.equal(task.hit('west'),null)
  assert.equal(task.scare(1),false)
  const old=game.read().token
  assert.ok(game.abort(old))
  assert.deepEqual(game.read().ledger,[])
  const again=setup(game)
  assert.deepEqual(again.task.stats,{shots:0,hits:0,counted:0,wanted:12,time:0,panicked:0,cleared:0})
  assert.deepEqual(game.read().targets,[])
  assert.equal(task.hit('south'),null)
  ids.forEach(again.clear)
  assert.equal(game.read().next,'M02')
})

test('one save, and a replay does not pay twice',()=>{
  let saved=null,writes=0
  const store={getItem:()=>saved,setItem:(_,s)=>{saved=s;writes++}}
  ids.forEach(setup(campaign(data,store)).clear)
  const restored=campaign(data,store)
  assert.equal(restored.read().next,'M02')
  const before=structuredClone(restored.read().ledger)
  ids.forEach(setup(restored).clear)
  assert.equal(writes,1)
  assert.deepEqual(restored.read().ledger,before)
})

test('a save of the older mission stays valid',()=>{
  // Written by the version in which the flocks were scattered on foot.
  const old=JSON.stringify({cityId:'arequipa',version:data.version,seed:data.seed,completed:[{id:'M01',clean:false,evidence:['accepted','flockCleared'],pressure:4}]})
  const game=campaign(data,{getItem:()=>old,setItem(){}})
  assert.equal(game.read().status,'saved')
  assert.equal(game.read().next,'M02')
  assert.deepEqual(game.read().inventory,['airRifle','cash'])
})

test('unusable limits are refused',()=>{
  for(const bad of [{quota:0},{quota:1.5},{seconds:0},{seconds:NaN},{panicHeat:-1},{panicHeat:200}])
    assert.throws(()=>setup(campaign(data),{...rules,...bad}),/tuning/)
})
