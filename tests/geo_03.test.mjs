import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {extract,valid,inside,pin} from '../tools/geo/extract/map.mjs'

const read=name=>readFileSync(new URL('../tasks/evidence/GEO_03/'+name+'.json',import.meta.url))
const source=JSON.parse(read('source')), report=JSON.parse(read('report'))
const pilot=extract(source)
const hash=data=>createHash('sha256').update(data).digest('hex')

test('pinned source reproduces the complete projected map',()=>{
  assert.equal(hash(read('source')),report.sourceHash)
  assert.equal(hash(JSON.stringify(pilot)+'\n'),report.mapHash)
  assert.deepEqual(pilot.issues,[['shared outline','w23811932','r9349873']])
  assert.deepEqual(pilot.ends,report.degreeOne.map(([id])=>id))
  assert.equal(pilot.areas.filter(a=>a.role==='building').length,543)
})
test('both routes retain shared junction nodes, staggered crossings and access tags',()=>{
  const byId=id=>pilot.streets.find(w=>w.id===id)
  assert.equal(byId(23994451).tags.oneway,'yes')
  assert.equal(byId(1487430465).tags.highway,'footway')
  for(const [route,ids] of [[report.santa,[419739135,23994452,1487430464,1487430465,354948232]],
    [report.francisco,[532762161,557992128,1186024101,391465236]]]){
    for(const {id,node} of route){
      assert.ok(byId(id).nodes.includes(node))
      assert.ok(ids.some(road=>byId(road).nodes.includes(node)))
    }
  }
  assert.deepEqual(report.santa.map(c=>c.id),[127637373,23994451,23552136,23798530,110829876,23552137])
  assert.deepEqual(report.francisco.slice(1).map(c=>Math.round(c.leg)),[65,123,124])
  for(const way of [...report.ref6,...report.ref7])assert.ok(way.maxDelta<.071)
})
test('keep protected sites, walls and interior rings distinct',()=>{
  const area=id=>pilot.areas.find(a=>a.id===id)
  for(const id of ['w23811932','w405340982','w402179849','w402523841'])assert.ok(area(id).protected)
  assert.equal(pilot.walls[0].id,432939230)
  assert.equal(area('r9349873').inner.length,15)
  for(const a of pilot.areas)for(const hole of a.inner)assert.ok(inside(hole[0],a.outer))
})
test('reject broken references and exclude self-crossing or open footprints',()=>{
  assert.equal(valid([[0,0],[4,4],[0,3],[5,0],[0,0]]),false)
  assert.equal(valid([[0,0],[0,2],[1,2],[1,0]]),false)
  const broken=structuredClone(source)
  broken.ways.find(w=>w.id===402523841).nodes.pop()
  assert.ok(extract(broken).issues.some(([reason,id])=>reason==='invalid polygon'&&id==='w402523841'))
  broken.ways.find(w=>w.id===419739135).nodes.push(-1)
  assert.throws(()=>extract(broken),/Missing node/)
})
test('pinning is order-independent and removes contributor metadata, preserving access',()=>{
  const elements=[
    {id:1,type:'node',lat:-16.3988,lon:-71.537,user:'private'},
    {id:2,type:'node',lat:-16.3987,lon:-71.537},
    ...[3,4].map(id=>({id,type:'way',nodes:[1,2],tags:{highway:'service',access:'private','foot:conditional':'no @ (Su)'}}))
  ]
  const data=pin({elements})
  assert.deepEqual(data,pin({elements:elements.reverse()}))
  assert.equal(data.nodes[0].user,undefined)
  assert.equal(data.ways[0].tags['foot:conditional'],'no @ (Su)')
  assert.equal(data.ways[0].tags.access,'private')
  assert.deepEqual(extract(data).issues,[['duplicate edge',4,3,1,2]])
})
