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
  const finish=()=>{for(let i=limits.pigeons;i>0;i--){assert.ok(task.shoot());assert.equal(task.hit(),i-1)}}
  return {game,controls,task,finish}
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

test('every pigeon counts, and the eighth ends the job',()=>{
  const {game,task}=setup()
  assert.equal(task.stats.wanted,8)
  assert.deepEqual(Array.from({length:7},()=>task.hit()),[7,6,5,4,3,2,1])
  assert.deepEqual(game.read().targets,ids.slice(0,3))
  // Nobody has to hurry.
  task.tick(3600)
  assert.ok(task.active())
  assert.equal(task.hit(),0)
  assert.equal(game.read().next,'M02')
  assert.deepEqual(game.read().inventory,['airRifle','cash','cleanFlockCash'])
  assert.equal(task.active(),false)
  assert.equal(task.shoot(),false)
  assert.equal(task.hit(),null)
  assert.equal(task.stats.hits,8)
})

test('one scared person costs the clean bonus, and nothing else',()=>{
  const {game,task,finish}=setup()
  assert.equal(task.scare(0),false)
  assert.ok(task.scare(2))
  assert.equal(task.stats.panicked,2)
  assert.equal(game.read().pressure,rules.panicHeat)
  for(let i=0;i<20;i++)task.scare(1)
  assert.equal(game.read().pressure,100)
  finish()
  assert.deepEqual(game.read().inventory,['airRifle','cash'])
})

test('leaving gives nothing, and the next attempt starts from nothing',()=>{
  const {game,task}=setup()
  task.hit();task.tick(5);task.tick(-50)
  assert.equal(task.stats.time,5)
  assert.ok(game.abort(game.read().token))
  assert.deepEqual(game.read().ledger,[])
  const again=setup(game)
  assert.deepEqual(again.task.stats,{shots:0,hits:0,wanted:8,time:0,panicked:0})
  assert.deepEqual(game.read().targets,[])
  assert.equal(task.hit(),null)
  again.finish()
  assert.equal(game.read().next,'M02')
})

test('one save, and a replay does not pay twice',()=>{
  let saved=null,writes=0
  const store={getItem:()=>saved,setItem:(_,s)=>{saved=s;writes++}}
  setup(campaign(data,store)).finish()
  const restored=campaign(data,store)
  assert.equal(restored.read().next,'M02')
  const before=structuredClone(restored.read().ledger)
  setup(restored).finish()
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
  for(const bad of [{pigeons:0},{pigeons:9},{pigeons:NaN},{panicHeat:-1},{panicHeat:200}])
    assert.throws(()=>setup(campaign(data),{...rules,...bad}),/tuning/)
})
