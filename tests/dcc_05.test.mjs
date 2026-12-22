import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group} from 'three'
import {authority,proxy} from '../tools/blender/detail/authority.mjs'
import {select,swap,inspect} from '../tools/blender/detail/ladder.mjs'
import {load} from '../tools/blender/detail/load.mjs'

const report=JSON.parse(readFileSync('tasks/evidence/DCC_05/report.json'))
const verify=await authority()

test('projected height has separate approach and retreat bands even after a teleport',()=>{
  for(const [from,size,to] of [
    ['distant',53,'distant'],['distant',54,'middle'],['middle',42,'middle'],['middle',41,'distant'],
    ['middle',159,'middle'],['middle',160,'near'],['near',132,'near'],['near',131,'middle'],
    ['distant',300,'near'],['near',1,'distant']
  ])assert.equal(select(from,size),to)
  assert.throws(()=>select('near',NaN))
})

test('measured walk has four matched swaps with at most a pixel of stone silhouette drift',()=>{
  assert.deepEqual(report.events.map(e=>e.to),['middle','near','middle','distant'])
  for(const [i,event] of report.events.entries()){
    assert.equal(select(event.from,event.pixels),event.to)
    assert.ok(event.maxPx<=1)
    for(const pose of ['before','after'])
      assert.ok(readFileSync('tasks/evidence/DCC_05/swap-'+i+'-'+pose+'.png').length>1000)
  }
  assert.equal(report.calls,3)
})

test('church blockers, closed threshold, four rises, ramp and camera reach match',()=>{
  const actual=verify()
  assert.deepEqual(actual,report.authority)
  assert.equal(actual.closed,.85)
  assert.deepEqual(actual.mouth,[3.24,2.6])
  assert.deepEqual(actual.flight,[12.3,11.66])
  assert.deepEqual(actual.ramp,[2.3,1.66])
})

test('reject even a duplicate blocker or a centimetre of threshold drift',()=>{
  const extra=proxy()
  extra.boxes.push(extra.boxes[0])
  assert.throws(()=>verify(extra),/blockers/)
  const moved=proxy()
  moved.threshold[1]+=.01
  assert.throws(()=>verify(moved),/threshold/)
})

test('native exports keep only visual geometry and fixed anchors during swaps',
  {skip:process.env.DCC_05_VERIFY!=='1'},async()=>{
    const {scenes,metrics}=await load()
    const root=new Group()
    for(const name of ['distant','middle','near','middle','distant']){
      const next=scenes[name]
      swap(root,next)
      assert.equal(root.children.length,1)
      assert.equal(root.children[0],next)
      assert.deepEqual(verify(),report.authority)
      assert.deepEqual(metrics[name],report.metrics[name])
      assert.equal(inspect(next,name).groups,3)
    }
    const scene=scenes.near
    scene.getObjectByName('threshold').position.y=.01
    assert.throws(()=>inspect(scene,'near'),/socket/)
    scene.getObjectByName('threshold').position.y=0
    const a=scene.getObjectByName('stone').geometry.index.array
    const first=a[0]
    a[0]=a[1]
    a[1]=first
    assert.throws(()=>inspect(scene,'near'),/inverted/)
  })
