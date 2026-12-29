import test from 'node:test'
import assert from 'node:assert/strict'
import {flockSimulation} from '../src/pigeons.ts'
import {FLOCKS,flockObjective,rules} from '../src/cities/arequipa/flock.ts'
import {campaign} from '../src/generative/mission/bridge.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}

const start=()=>flockSimulation({homes:FLOCKS.map(f=>({x:f.perches[0][0],z:f.perches[0][1],radius:2.2,count:f.count}))})
const run=(sim,s)=>{for(let i=0;i<s*60;i++)sim.update(1/60,null)}

test('a finished flock leaves within seconds from the ground, the air, the glide and the climb',()=>{
  const seen=new Set()
  for(const wait of [0,.5,3,9,14,16,18,20]){
    const sim=start(),of=h=>sim.birds.filter(b=>b.home===h)
    if(wait)sim.alarm(1,-21,2)
    run(sim,wait)
    of(1).forEach(b=>seen.add(b.state))
    sim.dismiss(1,{x:-21,z:0})
    run(sim,2.5)
    assert.ok(of(1).every(b=>b.y>9),'still low after '+wait)
    run(sim,4)
    assert.ok(of(1).every(b=>b.state==='gone'),'still there after '+wait)
    // The other flocks do not mind, and nobody comes back.
    assert.ok(sim.birds.filter(b=>b.home!==1).every(b=>b.state==='ground'))
    run(sim,30)
    assert.ok(of(1).every(b=>b.state==='gone'))
  }
  assert.deepEqual([...seen].sort(),['away','flee','ground','land'])
})
test('the large number moves with every hit that counts, in any order of flocks and in a replay',()=>{
  let saved=null
  const store={getItem:()=>saved,setItem:(_,s)=>{saved=s}}
  for(const replay of [false,true]){
    const game=campaign(data,store)
    assert.equal(game.read().completed.length,replay?1:0)
    game.begin('M01');game.dispatch(game.read().token,'accepted')
    const task=flockObjective(game,{allows:()=>true},()=>({onFoot:true,aim:'ots'}))
    let n=0
    for(let round=0;round<rules.quota;round++)for(const {id} of FLOCKS){
      assert.equal(task.hit(id),rules.quota-round-1)
      assert.equal(task.stats.counted,++n)
      if(round===rules.quota-1&&n<12){assert.equal(task.hit(id),null);assert.equal(task.stats.counted,n)}
    }
    assert.equal(n,task.stats.wanted)
    assert.equal(game.read().token,undefined)
  }
})
