// Offline acceptance check. Never import planning fixtures into the game.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {installed} from '../../../src/cities/arequipa/pilotCity.ts'
import {validatePack} from '../../../src/generative/validate.ts'

const read=p=>readFileSync(p,'utf8')
const spec=read('GAME_DESIGN_PLAN.md').split('\n')
const study=JSON.parse(read('tasks/evidence/SZ_14/opening.json'))
assert.equal(study.status,'planning-only')
assert.equal(study.cityId,installed.cityId)
const expected=[
  ['Operation Clean Plaza','Plaza de Armas','Bright Day',
    'The Cathedral admin/mayor hires you to clear a massive pigeon flock ruining the sillar stone. Silenced air-rifle bonus for not panicking tourists.',
    'Air Rifle / Silenced Pistol & Cash'],
  ['Tourist Takedown','Plaza & Portales','Sunny Afternoon',
    "A pickpocket snatches a tourist's gear by the fountain and bolts. Chase through the portales and alleys; sprint-tackle or disable.",
    'Sprint-Tackle & Stamina Upgrade']
]
const [flock,chase]=study.missions
assert.deepEqual(study.missions.map(m=>[m.id,m.triggerZone,m.objectiveType,m.next]),[
  ['M01','plaza.admin','DESTROY_N','M02'],['M02','fountain.north','WAYPOINT_CHASE','M03']
])
assert.deepEqual(flock.parameters.attemptAccess,['airRifle','missionAim'])
assert.equal(flock.parameters.distinctBy,'homeId')
assert.equal(flock.parameters.required,'all')
assert.deepEqual(flock.unlockReward,{id:'opening.flock',equipmentPolicy:'design.airRifleOrSilencedPistol',
  cash:'balance.m01',bonus:'balance.m01Clean'})
assert.deepEqual(chase.parameters.attemptAccess,['sprintTackle','missionDisable'])
assert.deepEqual(chase.parameters.stops,['sprintTackle','disable'])
assert.equal(chase.parameters.completion,'gearRecovered')
assert.deepEqual(chase.unlockReward,{id:'opening.recovery',abilities:['sprintTackle','staminaUpgrade']})

const {policy}=installed
const packs=installed.variants.map(({id})=>{
  const pack=validatePack(read('public/pilot/'+id+'/pack.json'),policy)
  installed.checkPack(pack,id)
  const missions=pack.records.filter(r=>r.kind==='mission')
  assert.equal(missions.length,1)
  const m=missions[0]
  assert.deepEqual([m.id,m.triggerZone,m.objectiveType,m.weatherOverride,m.unlockReward],
    ['mission.greeting','shop.pilot.entry','INTERACT',null,{kind:'flag',id:'pilot.greeted'}])
  return pack
})
assert.ok(packs.length)
for(const [i,m] of study.missions.entries()){
  const lines=spec.filter(line=>line.startsWith('| **'+(i+1)+'** |'))
  assert.equal(lines.length,1)
  const row=lines[0].split('|').slice(2,-1).map(x=>x.trim().replaceAll('*',''))
  assert.deepEqual(row,expected[i],m.id+' design changed. Review the bindings and payoff.')
  assert.equal(m.title,row[0])
  assert.equal(m.weatherOverride,row[2][0].toLowerCase()+row[2].slice(1).replaceAll(' ',''))
  // A registered climate or handler alone cannot authorize a mission.
  const registered={
    objective:policy.capabilities.includes(m.objectiveType),
    climate:policy.climates.includes(m.weatherOverride),
    trigger:packs.some(p=>p.catalog.anchors.some(a=>a.id===m.triggerZone)),
    rewardFlag:policy.flags.includes(m.unlockReward.id)
  }
  for(const pack of packs){
    for(const [field,value,code] of [
      ['objectiveType',m.objectiveType,'schema'],
      ['weatherOverride',m.weatherOverride,'schema'],
      ['triggerZone',m.triggerZone,'missing'],
      ['unlockReward/id',m.unlockReward.id,'missing']
    ]){
      const candidate=structuredClone(pack)
      const index=candidate.records.findIndex(r=>r.kind==='mission')
      const record=candidate.records[index]
      if(field==='unlockReward/id')record.unlockReward.id=value
      else record[field]=value
      assert.throws(()=>validatePack(JSON.stringify(candidate),policy),
        e=>e.constructor.name==='PackError'&&e.at==='/records/'+index+'/'+field&&e.code===code)
    }
  }
  console.log(m.id,row[1],row[2],registered)
}
console.log(packs.length,'published variants checked. Planning missions remain outside the pilot.')
