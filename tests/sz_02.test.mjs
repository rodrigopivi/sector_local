import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign} from '../src/generative/mission/bridge.ts'
import {compileCampaign} from '../src/generative/mission/graph.ts'
import {attach,bindProfiles,capabilities} from '../src/generative/capabilities/index.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}

const config = compileCampaign(data)
const profile = bindProfiles(config,raw)
const base = {climate:raw.climates['Bright Day'],camera:'third',distance:4,cursor:true}
const input = {area:'plaza',moving:true,aim:'third',lensClearance:8,paused:false,touch:false,
  cinematic:false,reducedMotion:false,sheltered:false}
function advance(c) {
  const {token,stage} = c.read()
  for(const target of stage.targets ?? [undefined]) assert.ok(c.dispatch(token,stage.events[0],target))
}
function at(id) {
  const c = campaign(config)
  while(c.read().next && c.read().next!==id) {
    c.begin(c.read().next)
    while(c.read().stage) advance(c)
  }
  if(id) assert.ok(c.begin(id))
  return [c,capabilities(profile,c.read,base)]
}

test('all authored stages reject other areas, stale tickets and locked controls',()=>{
  const c = campaign(config)
  const s = capabilities(profile,c.read,base)
  assert.equal(s.sample(input),null)
  for (const m of data.missions) {
    c.begin(m.id)
    for (const stage of m.stages) {
      const rule = raw.bindings[m.id].stages[stage.id]
      const i = {...input,area:rule.areas[0]}
      const frame = s.sample(i,3)
      assert.equal(frame.meter.kind,c.read().act===3?'chaos':'heat')
      assert.deepEqual(frame.climate,raw.climates[m.weatherOverride])
      assert.deepEqual(frame.actions,rule.actions)
      for (const patch of [{area:'elsewhere'},{paused:true},{cinematic:true}]) {
        assert.ok(!s.allows(frame.token,rule.actions[0],{...i,...patch}))
      }
      advance(c)
      assert.ok(!s.allows(frame.token,rule.actions[0],i))
    }
  }
})

test('missing gear, unknown action or climate fail before activation',()=>{
  for(const mutate of [
    p=>p.bindings.M05.stages.ambushSurvived.actions=['combat'],
    p=>p.bindings.M01.stages.accepted.actions=['invented'],
    p=>delete p.climates.Night,
    p=>p.climates.Night.rain=2,
    p=>p.cityId='other',
  ]) {
    const p=structuredClone(raw)
    mutate(p)
    assert.throws(()=>bindProfiles(config,p))
  }
})

test('temporary scope, unlocked FPS, independent movement, touch and obstruction',()=>{
  const [c,s]=at('M06')
  const i={...input,area:'roof.scan',aim:'scope',touch:true}
  assert.equal(s.sample(i).camera,'third')
  advance(c)
  const f=s.sample(i)
  assert.equal(f.camera,'scope')
  assert.ok(f.moving && f.input==='touch')
  assert.equal(s.sample({...i,aim:'fps'}).camera,'third')
  assert.equal(s.sample({...i,aim:'ots',lensClearance:0.6}).distance,0.5)
  assert.equal(s.sample({...i,cinematic:true}).moving,false)
  assert.ok(!s.postgame('Night'))
  const [,later]=at('M14')
  assert.equal(later.sample({...i,aim:'fps'}).camera,'fps')
})

test('rain interruption, pause, shelter and rollback through a host port',()=>{
  const [c,s]=at('M13')
  let state={...base,population:'ordinary'}
  let restores=0
  const host=attach(s,{capture:()=>state,apply:f=>{state=f},restore:b=>{state=b;restores++}})
  assert.equal(host.update(input,1).climate.rain,0.5)
  assert.equal(host.update({...input,paused:true},4).climate.rain,0.5)
  assert.equal(host.update({...input,sheltered:true},0.4).climate.rain,0)
  assert.equal(host.update(input,0).climate.rain,0.7)
  c.begin('M01')
  assert.ok(host.update(input,0.4).climate.rain<0.6)
  assert.equal(host.update(input,2).climate.rain,0)
  c.abort(c.read().token)
  assert.equal(host.update(input,0),null)
  host.release()
  assert.equal(restores,1)
  assert.deepEqual(state,{...base,population:'ordinary'})
  c.begin('M13')
  const broken=attach(s,{capture:()=>1,apply:()=>{throw Error('apply')},restore:()=>restores++})
  assert.throws(()=>broken.update(input,1),/apply/)
  assert.equal(restores,2)
})

test('tower, steps, main doors, nave and altar require separate stages',()=>{
  const [,roof]=at('M22')
  assert.equal(roof.sample({...input,area:'opposite.roof',aim:'thermal'}).camera,'thermal')
  assert.equal(roof.sample({...input,area:'cathedral.nave',aim:'thermal'}).camera,'third')
  const [c,s]=at('M25')
  advance(c)
  assert.deepEqual(s.sample({...input,area:'cathedral.steps'},2).actions,['combat'])
  assert.equal(s.sample(input).climate.blackout,1)
  c.abort(c.read().token)
  assert.equal(s.sample(input),null)
  const [door,d]=at('M27')
  advance(door)
  assert.deepEqual(d.sample({...input,area:'cathedral.main'}).actions,['breach'])
  assert.deepEqual(d.sample({...input,area:'cathedral.rear'}).actions,[])
  const [,quake]=at('M28')
  assert.equal(quake.sample({...input,reducedMotion:true},2).climate.tremor,0)
  const [siege,b]=at('M29')
  const nave={...input,area:'cathedral.nave'}
  assert.equal(b.sample(nave).camera,'fps')
  assert.deepEqual(b.sample(nave).actions,['waves'])
  advance(siege)
  assert.deepEqual(b.sample(nave).actions,[])
  assert.deepEqual(b.sample({...input,area:'cathedral.altar'}).actions,['priest'])
})

test('eruption weather alone cannot start survival or siege',()=>{
  const [,s]=at()
  assert.ok(s.postgame('Full Orange Eruption'))
  assert.deepEqual(s.sample(input,2).actions,[])
  assert.ok(s.postgame('Full Orange Eruption',true))
  assert.deepEqual(s.sample(input).actions,['survival'])
  assert.deepEqual(s.sample({...input,area:'cathedral.nave'}).actions,[])
  s.restore()
  assert.equal(s.sample(input),null)
})

test('runtime denial if the installed equipment or scenario disagrees with the binding',()=>{
  const [c]=at('M01')
  advance(c)
  const i={...input,area:'plaza.flock'}
  for (const patch of [{temporary:[]},{cityId:'other'},{mission:{...c.read().mission,weatherOverride:'Night'}}]) {
    const s=capabilities(profile,()=>({...c.read(),...patch}),base)
    assert.equal(s.sample(i),null)
  }
})
