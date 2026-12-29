import test from 'node:test'
import assert from 'node:assert/strict'
import {selectInstance,checkCity} from '../src/instances/registry.ts'
import {sectorLocalArequipa as current} from '../src/instances/sectorLocalArequipa.ts'
import {campaign} from '../src/generative/mission/bridge.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import manifest from '../content/cities/arequipa/manifest.json' with {type:'json'}

const select=(query,fixtures=new Map())=>selectInstance(new URLSearchParams(query),fixtures)
test('the plain address starts the game, and old URLs and the named instance select the same modes',()=>{
  for(const prefix of ['','city=arequipa&','instance=sectorlocal-arequipa&game=sectorlocal&']){
    for(const [query,mode] of [['','opening'],['quality=low','opening'],['tour','tour'],['tour&quality=low','tour'],['play','walk'],['campaign=opening','opening'],['play&campaign=opening&replay=M01','opening']]){
      const chosen=select(prefix+query)
      assert.equal(chosen.id,'arequipa')
      assert.equal(chosen.mode,mode)
    }
  }
})
test('unsupported combinations fail before loading a city or accessing storage',()=>{
  const fixtures=new Map([['harbor',()=>assert.fail('unexpected load')]])
  for(const query of ['instance=unknown','instance=','instance=../src/main','game=other','city=other',
    'city=arequipa&city=harbor','campaign=unknown','campaign=opening&city=harbor',
    'instance=sectorlocal-arequipa&city=harbor','game=sectorlocal&city=harbor'])
    assert.throws(()=>select(query,fixtures),/Unsupported|Ambiguous/)
  assert.throws(()=>select('city=harbor'),/Unsupported/)
  assert.equal(select('city=harbor&play&cityFrame',fixtures).load,fixtures.get('harbor'))
})
test('the registered city retains the reviewed frame, revision and spawn',()=>{
  checkCity(current.city,manifest)
  for(const key of ['revision','frame','spawn'])
    assert.throws(()=>checkCity(current.city,{...manifest,[key]:null}),new RegExp(key))
})
test('a completed legacy mission reloads under the same key without a write',()=>{
  const {cityId,version,seed}=data
  const m=data.missions[0]
  const completed=[{id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}]
  const keys=[]
  const store={getItem(key){keys.push(key);return JSON.stringify({cityId,version,seed,completed})},
    setItem(){throw Error('unexpected write')}}
  assert.equal(campaign(data,store,undefined,current.saveKey).read().next,'M02')
  assert.deepEqual(keys,['sectorlocal.campaign.v1.arequipa'])
})
test('an alternate host key cannot accidentally read the default checkpoint',()=>{
  const keys=[]
  const storage={getItem(key){keys.push(key);return null},setItem(){assert.fail('unexpected write')}}
  assert.equal(campaign(data,storage,undefined,'fixture.slot').read().next,'M01')
  assert.deepEqual(keys,['fixture.slot'])
})
