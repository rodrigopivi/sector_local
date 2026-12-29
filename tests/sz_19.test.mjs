import test from 'node:test'
import assert from 'node:assert/strict'
import {FLOCKS} from '../src/cities/arequipa/flock.ts'
import {flockSimulation} from '../src/pigeons.ts'
import scenario from '../content/scenarios/arequipa.json' with {type:'json'}
import {campaign} from '../src/generative/mission/bridge.ts'
const HOMES=FLOCKS
test('the mission has its own birds and leaves those of the plaza alone',()=>{
  const sim=flockSimulation({homes:FLOCKS.map(f=>({x:f.perches[0][0],z:f.perches[0][1],radius:2.2,count:f.count}))})
  assert.equal(sim.birds.length,38)
  assert.equal(flockSimulation().birds.length,30)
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
