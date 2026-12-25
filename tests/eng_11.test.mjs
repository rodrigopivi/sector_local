// ENG_11. The numbers of the profiler view.
import test from 'node:test'
import assert from 'node:assert/strict'
import {frameStats} from '../src/debug/stats.ts'
import {createProfile,growth,watch} from '../src/debug/profile.ts'

const renderer=()=>({info:{memory:{geometries:10,textures:4}},_pipelines:{caches:{size:20}},domElement:{dataset:{}}})
test('percentiles and long frames of the longer history',()=>{
  const s=frameStats(100);let now=0;s.record(now,1);for(let i=1;i<=100;i++)s.record(now+=i===100?120:i>95?40:16,1)
  assert.deepEqual(s.detail([17.5,34,100]),{frames:100,p50Ms:16,p95Ms:16,p99Ms:40,over:[5,5,1]})
  assert.equal(frameStats(4).detail([1]).p99Ms,0)
})
test('growth is a change per minute, also after the ring went round, and waits half a minute',()=>{
  const g=growth(['a','b'],40);for(let i=0;i<20;i++)g.add(i*1000,[i*2,5]);assert.equal(g.perMinute(),undefined)
  for(let i=20;i<200;i++)g.add(i*1000,[i*2,5]);assert.deepEqual(g.perMinute(),{a:120,b:0});g.reset();assert.equal(g.perMinute(),undefined)
})
test('materials prepared in the last second, streets and obstacles',()=>{
  const r=renderer(),blocks=[{x:0,z:0,c:1,s:0,w:1,d:1},{x:8,z:0,c:1,s:0,w:1,d:1},{x:0,z:9,c:0,s:1,w:5,d:1}],p=createProfile(r,()=>({blocks,feet:{x:2,z:0}}))
  p.frame(0);assert.equal(p.report().prepared,0);r._pipelines.caches.size=27;p.frame(500);assert.equal(p.report().prepared,0);p.frame(1000);assert.equal(p.report().prepared,7)
  // The third is 5 m deep along z after its quarter turn, so it reaches to 4 m.
  assert.deepEqual(p.report().obstacles,{all:3,within5m:2});assert.equal(p.report().sectors,null)
  r.domElement.dataset.sectors=JSON.stringify({parts:9,bytes:1048576,peak:1,released:2,loaded:3,by:{x:1,y:2}});assert.deepEqual(p.report().sectors,{parts:9,resident:2,bytes:1048576,loaded:3,released:2})
  r.domElement.dataset.sectors='failed';assert.equal(p.report().sectors,null)
  assert.equal(createProfile({...renderer(),_pipelines:undefined},()=>undefined).report().resources.materials,0)
})
test('other parts can join and leave',()=>{
  const p=createProfile(renderer(),()=>undefined),off=watch('cola',()=>({waiting:2}));assert.match(p.text(),/cola waiting 2/);assert.deepEqual(p.report().watched,{cola:{waiting:2}});off();off();assert.doesNotMatch(p.text(),/cola/)
})
