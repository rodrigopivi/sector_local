import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {extract,inside,valid} from '../tools/geo/extract/map.mjs'
import {generate} from '../tools/geo/streets/network.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../tasks/evidence/'+name,import.meta.url)))
const {frame,blocks}=read('GEO_06/blocks.json')
const map=extract(read('GEO_03/source.json'))
const {data, floor}=await generate()
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function length(line){
  return line.slice(1).reduce((sum,p,i)=>sum+distance(p,line[i]),0)
}
function area(g){
  const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates
  return polys.reduce((sum,rings)=>sum+rings.reduce((part,ring,i)=>{
    assert.ok(valid(ring))
    const twice=ring.slice(1).reduce((v,[x,z],j)=>v+x*ring[j][1]-z*ring[j][0],0)
    return part+(i?-1:1)*Math.abs(twice)/2
  },0),0)
}

test('two closed blocks reconcile to generated street joins and OSM records',()=>{
  assert.equal(frame,data.frame)
  assert.deepEqual(blocks.map(b=>b.id),['moral-ugarte','ugarte-zela'])
  for(const b of blocks){
    const [south,north]=b.id.split('-')
    const corners=[north,south].flatMap((name,i)=>{
      const {rows}=data.streets.find(s=>s.id===name)
      return [rows[0],rows.at(-1)].map(row=>{
        const [x,,z]=row.vertices.at(i===0?-1:0)
        return [x,z]
      })
    })
    assert.deepEqual(b.corners.map(c=>c.xz),corners)
    const ids=new Set([...b.mapped,...b.inferred].map(p=>p.id))
    for(const c of b.corners)assert.ok(c.owner==='reserved'||ids.has(c.owner))
    for(const id of b.sourceIds){
      assert.equal(map.areas.find(a=>a.id===id)?.role,'building')
      assert.ok(ids.has(id)||b.review.includes(id))
    }
  }
})

test('serialized polygon areas balance and narrow residual spaces remain unassigned',()=>{
  for(const b of blocks){
    const sum=area(b.protected)+area(b.unassigned)+b.mapped.reduce((s,p)=>s+area(p.mask),0)+
      b.inferred.reduce((s,p)=>s+area(p.polygon),0)
    assert.ok(Math.abs(sum-area(b.boundary))<1e-6)
    assert.ok(area(b.unassigned)>0&&area(b.protected)>0)
    assert.ok(b.areaM2.overlap<1e-6&&b.areaM2.mismatch<1e-6)
  }
})

test('inferred IDs are unique and every frontage meets a walkable street edge',()=>{
  const lots=blocks.flatMap(b=>b.inferred)
  assert.equal(lots.length,14)
  assert.equal(new Set(lots.map(p=>p.id)).size,lots.length)
  for(const p of lots){
    assert.ok(length(p.front)>=6&&p.depth>=5)
    for(const [x,z] of p.front){
      const [dx,dz]=({santa:[-.2,0],francisco:[.2,0],moral:[0,.2],zela:[0,-.2],
        ugarte:[0,p.id.startsWith('moral-')?-.2:.2]})[p.street]
      assert.ok(Number.isFinite(floor(x+dx,z+dz)),p.id)
      assert.ok(!inside([x+dx,z+dz],p.polygon.coordinates[0]))
    }
  }
})
