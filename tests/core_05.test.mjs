import assert from 'node:assert/strict'
import test from 'node:test'
import {qualityPolicy,pavingStream,preferred} from '../src/quality.ts'

test('manual tiers, touch defaults and invalid preferences',()=>{
  assert.equal(preferred('broken'),'auto')
  assert.equal(qualityPolicy('auto',true).tier,'low')
  for(const mode of ['low','medium','high']){
    const p=qualityPolicy(mode,false)
    for(let i=0;i<500;i++)assert.equal(p.observe(.05,true),false)
    assert.equal(p.tier,mode)
  }
})
test('three consecutive slow windows in active play, reset on pause or recovery',()=>{
  const p=qualityPolicy('auto',false)
  const run=(n,dt)=>{for(let i=0;i<n;i++)p.observe(dt,true)}
  run(80,.05)
  p.observe(.05,false)
  run(80,.05)
  run(200,.01)
  run(119,.05)
  assert.equal(p.tier,'high')
  assert.ok(p.observe(.05,true))
  assert.equal(p.tier,'medium')
  run(600,.01)
  assert.equal(p.tier,'medium')
  p.select('high')
  assert.equal(p.tier,'high')
})
test('one load, no stale publication, reuse across repeated toggles',async()=>{
  let resolve,calls=0
  const installed=[],states=[]
  const select=pavingStream(()=>{calls++;return new Promise(r=>resolve=r)},v=>installed.push(v),v=>states.push(v))
  const first=select(true)
  assert.equal(select(true),first)
  select(false)
  resolve('detail')
  await first
  assert.deepEqual(installed,[])
  assert.equal(states.at(-1),'low')
  for(let i=0;i<5;i++){select(true);select(true);select(false)}
  assert.equal(calls,1)
  assert.equal(installed.length,10)
  assert.equal(installed.at(-1),undefined)
})
test('failed detail leaves preview untouched and retries with a new request',async()=>{
  let calls=0
  const states=[],seen=[]
  const select=pavingStream(async()=>{if(!calls++)throw Error();return 1},v=>seen.push(v),v=>states.push(v))
  await select(true)
  assert.deepEqual(seen,[])
  assert.equal(states.at(-1),'fallback')
  await select(true)
  assert.deepEqual(seen,[1])
})
