import test from 'node:test'
import assert from 'node:assert/strict'
import {spread,sumProfile,sumHeap,sumCollections,shorten,subsystem,phases,covered,paired,largest} from '../tools/engine/profile/sum.mjs'
import {nameAt} from '../tools/engine/profile/open.mjs'

// ENG_01: the sums behind the measurements, on a small made-up profile.
const node=(id,functionName,url,children=[])=>({id,callFrame:{functionName,url,lineNumber:0,columnNumber:0},children})
const resolve=f=>({file:shorten(f.url),name:f.functionName})
const at='http://127.0.0.1:1/src/'
// loop → people → ground, loop → drawing → Three.js, plus waiting and collecting.
const profile={startTime:1000,endTime:11000,nodes:[
  node(1,'(root)','',[2,7,8]),node(2,'tick',at+'cities/arequipa/start.ts',[3,5]),
  node(3,'update',at+'pedestrians.ts',[4]),node(4,'ground',at+'traversal.ts'),
  node(5,'render',at+'lighting.ts?v=1',[6]),node(6,'getNodeBuilderState','/x/node_modules/three/build/three.webgpu.js'),
  node(7,'(idle)',''),node(8,'(garbage collector)',''),
],samples:[3,4,6,5,7,8,2],timeDeltas:[0,1000,2000,3000,1000,1000,1000]}

test('own, inclusive and subsystem time of a profile',()=>{
  const s=sumProfile(profile,resolve)
  assert.equal(s.idle,1);assert.equal(s.busy,9);assert.equal(s.collecting,1)
  assert.deepEqual(s.own,{'src/pedestrians.ts':1,'src/traversal.ts':2,'three/build/three.webgpu.js':3,'src/lighting.ts':1,'(garbage collector)':1,'src/cities/arequipa/start.ts':1})
  assert.equal(s.inclusive['src/cities/arequipa/start.ts'],8)
  assert.equal(s.inclusive['src/pedestrians.ts'],3)
  // The ground asked for by people counts for people.
  assert.deepEqual(s.systems,{people:3,drawing:4,'(garbage collector)':1,'page and loop':1})
  assert.equal(s.work['materials: write shader text'],3);assert.equal(s.work['drawing: the rest'],1)
  assert.equal(Object.values(s.work).reduce((a,b)=>a+b,0),s.busy)
})
test('only a part of a profile, cut inside a sample',()=>{
  const s=sumProfile(profile,resolve,{from:3000,to:5500})
  assert.equal(s.busy,2.5)
  assert.deepEqual(s.own,{'src/traversal.ts':1,'three/build/three.webgpu.js':1.5})
})
test('files and subsystems by path',()=>{
  assert.equal(shorten('http://h/src/a/b.ts?t=1'),'src/a/b.ts')
  assert.equal(shorten('../../node_modules/three/build/three.core.js'),'three/build/three.core.js')
  assert.equal(shorten('/cache/.vite/deps/three_webgpu.js?v=2'),'three/three_webgpu.js')
  assert.equal(shorten(''),'browser')
  assert.deepEqual(['src/residents/model.ts','src/sectors.ts','src/chili/layout.ts','src/vehicles/bicycle.ts'].map(subsystem),['people','street memory and detail','city building','player and collision'])
})
test('percentiles use the nearest rank and count long frames',()=>{
  const s=spread([...Array(99).fill(10),200],[100])
  assert.deepEqual([s.n,s.median,s.p95,s.p99,s.worst,s.over100],[100,10,10,10,200,1])
  assert.equal(spread([]).median,null)
  assert.deepEqual(largest({a:1,b:3},1),[['b',3,75]])
})
test('allocations, collections, stages, overlaps and pairs',()=>{
  const heap={head:{callFrame:{functionName:'(root)',url:''},selfSize:0,children:[{callFrame:{functionName:'walk',url:at+'pedestrians.ts'},selfSize:100,children:[{callFrame:{functionName:'inside',url:at+'grau/layout.ts'},selfSize:50,children:[]}]}]}}
  assert.deepEqual(sumHeap(heap,resolve),{total:150,by:{'src/pedestrians.ts:walk':100,'src/grau/layout.ts:inside':50},systems:{people:150}})
  const gc=(name,tid,dur)=>({name,ph:'X',pid:1,tid,ts:5,dur})
  assert.deepEqual(sumCollections([gc('MinorGC',1,1000),gc('MinorGC',1,3000),gc('MajorGC',1,8000),gc('MinorGC',2,9000)],{pid:1,tid:1}),{minor:{count:2,total:4,worst:3},major:{count:1,total:8,worst:8}})
  assert.deepEqual(phases([['b',30],['a',10],['none',undefined]]),{a:10,b:20})
  assert.equal(covered([[0,5],[3,8],[10,12]]),10)
  assert.deepEqual(paired([1,1,1,1,1],[2,2,2,2,2]),{pairs:5,up:5,down:0,same:0,median:1,p:.063})
  assert.equal(paired([1,2],[1,2]).p,1)
})
test('a name for a place in the source',()=>{
  const lines=['export function clearance(x:number){','const near=(x:number)=>x','  update(dt:number){']
  assert.deepEqual([nameAt(lines,0,7),nameAt(lines,1,11),nameAt(lines,2,8)],['clearance','near','update'])
})
