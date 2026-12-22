import test from 'node:test'
import assert from 'node:assert/strict'
import {clear,pavingHit,observe,tuning} from '../src/cities/arequipa/sightlines.ts'
import {HOMES,flockSimulation,PAVING} from '../src/pigeons.ts'
import scenario from '../content/scenarios/arequipa.json' with {type:'json'}
import {campaign} from '../src/generative/mission/bridge.ts'
const p=(x,z,y=PAVING)=>({x,y,z})
const eye=p(1,12,1.8),player=p(0,10,1.4),hit=p(0,0)
const wall={x:0,z:7,top:2,c:Math.SQRT1_2,s:Math.SQRT1_2,w:.13,d:.13}
const tourist={...p(0,7),id:'guest',role:'tourist',sheltered:false,height:1.68,yaw:Math.PI}
test('a visible patch of paving may be blocked from the player or from the shoulder',()=>{
  assert.ok(clear(eye,hit,[wall],[]))
  assert.equal(clear(player,hit,[wall],[]),false)
  const other={...wall,x:7/12}
  assert.equal(clear(eye,hit,[other],[]),false)
  assert.ok(clear(player,hit,[other],[]))
  assert.ok(clear(player,hit,[{...wall,top:.5}],[]))
  assert.equal(clear(player,hit,[],[tourist]),false)
  assert.equal(clear(player,hit,[],[],q=>q.z<1&&q.z>.1?.23:PAVING),false)
})
test('no ground target for a horizontal beam or beyond the range budget',()=>{
  assert.equal(pavingHit(eye,p(0,-1,0)),null)
  assert.equal(pavingHit(eye,p(0,-1,-.01)),null)
  assert.equal(pavingHit(eye,p(0,-1,-.2)).y,PAVING)
})
test('tourist sound, shelter, occlusion and patrol cone are independent',()=>{
  const people=[tourist,{...tourist,role:'patrol',yaw:0},{...tourist,yaw:0,sheltered:true}]
  const result=observe(people,[],player,hit,true)
  assert.deepEqual(result.map(w=>w.sees),[true,false,false])
  assert.ok(result.every(w=>!w.hears))
  const loud=observe(people,[{...wall,z:9}],player,hit,false)
  assert.ok(loud.every(w=>w.hears&&!w.sees))
  assert.ok(loud[2].sheltered)
})
test('mission doubles the four home counts and keeps ambient state independent',()=>{
  const sim=flockSimulation({homes:HOMES.map(h=>({...h,count:h.count*tuning.density}))})
  assert.equal(sim.birds.length,60)
  assert.equal(flockSimulation().birds.length,30)
  assert.deepEqual(HOMES.map((_,i)=>sim.clearHome(i,player,()=>true)),[18,14,16,12])
})
test('cash and bonus are ledger grants once only, with the current air rifle policy',()=>{
  const game=campaign(scenario)
  for(const clean of [true,false]){
    assert.ok(game.begin('M01'))
    assert.ok(game.dispatch(game.read().token,'accepted'))
    const {token}=game.read()
    game.response(token,clean?0:12,!clean)
    for(const h of HOMES)assert.ok(game.dispatch(token,'flockCleared',h.id))
    assert.equal(game.read().next,'M02')
    assert.deepEqual(game.read().ledger,[{id:'M01',grants:['airRifle','cash','cleanFlockCash']}])
  }
})
