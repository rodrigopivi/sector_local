import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {campaign} from '../src/generative/mission/bridge.ts'

const data = JSON.parse(readFileSync('content/scenarios/arequipa.json'))
function memory() {
  const values = new Map()
  return {values, getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v)}
}
const send = (c,...args) => assert.equal(c.dispatch(c.read().token,...args),true)
function complete(c) {
  const id = c.read().next
  assert.ok(c.begin(id))
  for (const s of c.read().mission.stages) {
    for (const target of s.targets ?? [undefined]) send(c,s.events[0],target)
  }
  assert.equal(c.read().mission,undefined)
}

test('all product rows, sequential prerequisites, act limits and postgame', () => {
  const rows = readFileSync('GAME_DESIGN_PLAN.md','utf8').split('\n').filter(l => /^\| \*\*\d+/.test(l))
  assert.equal(rows.length,31)
  const c = campaign(data)
  for (const [i,line] of rows.entries()) {
    const m = data.missions[i]
    assert.deepEqual([String(i+1),m.title,m.location,m.weatherOverride,m.objective,m.payoff],
      line.split('|').slice(1,-1).map(v=>v.trim().replaceAll('*','')))
    assert.equal(m.id,'M'+String(i+1).padStart(2,'0'))
    assert.equal(c.read().next,m.id)
    assert.equal(c.read().act,i<13?1:i<27?2:3)
    assert.equal(c.read().postgame,false)
    assert.equal(c.read().inventory.includes('freeRoam'),false)
    assert.equal(c.begin(data.missions[i+1]?.id),false)
    if ([1,2,6,17,24,27].includes(i+1)) {
      assert.ok(c.begin(m.id))
      assert.ok(c.read().temporary.length)
      assert.ok(c.abort(c.read().token))
      assert.deepEqual(c.read().temporary,[])
    }
    if (i===5) {
      c.begin(m.id)
      assert.ok(c.read().temporary.includes('scope'))
      assert.ok(!c.read().inventory.includes('fpsAim'))
    }
    complete(c)
    assert.equal(c.read().inventory.includes('fpsAim'),i>=12)
    assert.equal(c.read().inventory.includes('thermalScope'),i>=17)
  }
  assert.ok(c.read().postgame)
  assert.equal(c.read().world.sky,'brightDay')
  assert.deepEqual(c.read().inventory.slice(-3),['freeRoam','allClimates','plazaSurvival'])
})

test('skip dialogue only, distinct homes, panic on last shot, chase alternatives and stale events',()=>{
  for (const stop of ['disable','sprintTackle']) {
    const c = campaign(data)
    c.begin('M01')
    send(c,'skip')
    const t = c.read().token
    assert.ok(!c.dispatch(t,'skip'))
    send(c,'flockCleared','south')
    assert.ok(!c.dispatch(t,'flockCleared','south'))
    for (const home of ['north','east','west']) send(c,'flockCleared',home,home==='west')
    assert.ok(!c.dispatch(t,'flockCleared','west'))
    assert.ok(!c.read().inventory.includes('cleanFlockCash'))
    c.begin('M02')
    assert.ok(!c.dispatch(c.read().token,'gearRecovered'))
    send(c,'gearStolen')
    send(c,stop)
    assert.equal(c.read().next,'M02')
    send(c,'gearRecovered')
    assert.ok(c.read().inventory.includes('staminaUpgrade'))
  }
})

test('restore each boundary, breach, siege settlement, unique statue and replay',()=>{
  const store = memory()
  let c = campaign(data,store)
  for (let n=1;n<=30;n++) {
    if (n===30) {
      c.begin('M30')
      send(c,'recovered')
      assert.equal(c.read().world.tuturutu,'carried')
      send(c,'placed')
      assert.equal(c.read().world.tuturutu,'placed')
      assert.ok(c.abort(c.read().token))
      assert.equal(c.read().world.tuturutu,'stolen')
    }
    complete(c)
    c = campaign(data,store)
    assert.equal(c.read().world.mainDoors,n>=27?'breached':'locked')
    assert.equal(c.read().world.tuturutu,n<10?'fountain':n<30?'stolen':'placed')
    assert.equal(c.read().inventory.includes('obsidianSealClue'),n>=10)
  }
  const saved = c.read()
  for (const id of ['M27','M28','M29','M30']) {
    assert.ok(c.begin(id))
    for (const s of c.read().mission.stages) send(c,s.events[0])
    assert.deepEqual(c.read(),saved)
  }
  assert.equal(saved.ledger.filter(r=>r.grants.includes('relicBlaster')).length,1)
  assert.equal(store.values.size,1)
  assert.equal([...store.values.keys()][0],'sectorlocal.campaign.v1.arequipa')
})

test('denial and version migration protect existing progress',()=>{
  const deny = ()=>{throw Error('denied')}
  for (const store of [{getItem:deny,setItem:deny},{getItem:()=>null,setItem:deny}]) {
    const c = campaign(data,store)
    complete(c)
    assert.equal(c.read().status,'memory')
    assert.equal(c.read().next,'M02')
  }
  const store = memory()
  complete(campaign(data,store))
  const [[key,raw]] = store.values
  const v2 = {...data,version:2}
  assert.equal(campaign(v2,store,{version:1,ids:['M01']}).read().next,'M02')
  for (const bad of [raw,'{',raw.replace('arequipa','other'),raw.replace('M01','M02'),raw.replace('true','null')]) {
    store.setItem(key,bad)
    const c = campaign(bad===raw?v2:data,store)
    assert.equal(c.read().status,'protected')
    assert.equal(c.read().next,'M01')
    complete(c)
    assert.equal(store.getItem(key),bad)
  }
})

test('unreachable requirements, invalid nodes, bounded retry and activation rollback',()=>{
  const d = structuredClone(data)
  const first = d.missions[0]
  first.requires=['fpsAim']
  assert.throws(()=>campaign(d),/unreachable/)
  first.requires=[]
  const stage = first.stages[1]
  stage.retry={event:'miss',to:'nowhere',max:1}
  assert.throws(()=>campaign(d),/retry/)
  stage.retry.to=first.stages[0].id
  stage.retry.max=Infinity
  assert.throws(()=>campaign(d),/retry/)
  stage.retry.max=1
  const c = campaign(d)
  c.begin('M01')
  send(c,'accepted')
  const prev=c.read()
  assert.throws(()=>c.begin('M01',()=>{throw Error('load')}),/load/)
  assert.equal(c.read().token,prev.token)
  send(c,'miss')
  send(c,'accepted')
  assert.ok(!c.dispatch(prev.token,'miss'))
  assert.ok(!c.dispatch(c.read().token,'miss'))
})

test('checkpoint evidence, pressure, stale storage and witness latch',()=>{
  const store = memory()
  const c = campaign(data,store)
  const stale = campaign(data,store)
  c.begin('M01')
  assert.ok(c.response(c.read().token,18,true))
  send(c,'accepted')
  for (const t of c.read().stage.targets) send(c,'flockCleared',t)
  const saved = campaign(data,store).read()
  assert.equal(saved.pressure,18)
  assert.ok(!saved.inventory.includes('cleanFlockCash'))
  complete(stale)
  assert.equal(stale.read().status,'protected')
  assert.equal(campaign(data,store).read().pressure,18)
  const [[key,raw]] = store.values
  for (const bad of [raw.replace('flockCleared','gearRecovered'), raw.replace('18','101'), 'x'.repeat(65537)]) {
    store.setItem(key,bad)
    assert.equal(campaign(data,store).read().status,'protected')
  }
})
