import test from 'node:test'
import assert from 'node:assert/strict'
import {streetWarmup} from '../src/gradualDraws.ts'

test('prime the first item and wait for movement before preparing the streets',async()=>{
  const events=[]
  let visible=false
  const warm=streetWarmup(async ([object])=>{
    events.push([object,visible])
    await Promise.resolve()
    events.push(['settled',visible])
  },async()=>{events.push(['rest',visible])},()=>true)
  // As in plaza.prepareStreet, the object is exposed only during submission.
  async function prepare(){
    for(const mesh of ['plaque','street','shop']){
      visible=true
      const work=warm.submit([mesh])
      visible=false
      await work
    }
  }
  const done=prepare()
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(warm.first&&warm.waiting)
  assert.deepEqual(events,[['plaque',true],['settled',false]])
  warm.depart()
  await done
  assert.deepEqual(events.slice(2),[['rest',false],['street',true],['settled',false],
    ['rest',false],['shop',true],['settled',false],['rest',false]])
})

test('early movement is remembered and tour or camera jump can skip an item',async()=>{
  const calls=[]
  let walk=false
  const warm=streetWarmup(async o=>calls.push(o),async()=>{},()=>walk)
  warm.depart()
  await warm.submit(['hidden'])
  walk=true
  await warm.submit(['visible'])
  assert.deepEqual(calls,[['visible']])
  assert.ok(!warm.waiting)
})
