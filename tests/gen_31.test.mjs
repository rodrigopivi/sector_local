import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {prepare} from '../tools/generative/compile.mjs'
import {place,resolveAnchors} from '../tools/generative/baseline.mjs'
import cities from '../content/fixtures/gen03/cities.json' with {type:'json'}
import pinned from '../tasks/evidence/GEN_02/reference.json' with {type:'json'}

const fixture='content/fixtures/gen31/mercaderes.json'
const original='content/fixtures/gen01/mercaderes.json'
const city=cities.find(c=>c.cityId==='arequipa')
const compile=file=>JSON.parse(prepare(file,city).files.get('pack.json'))
const pack=compile(fixture)

test('revision two changes placement only, preserving the off-floor control',()=>{
  assert.deepEqual(readFileSync(original),readFileSync('tasks/evidence/GEN_02/mercaderes.fixture.json'))
  const before=compile(original)
  assert.equal(pack.contentVersion,2)
  const anchors=Object.fromEntries(before.catalog.anchors.map(a=>[a.id,a]))
  Object.assign(anchors['market.north.pilot'],{yaw:pinned.pilot.face.facingYaw,clearanceM:0})
  anchors['shop.pilot.counter'].z=-.95
  Object.assign(anchors['shop.pilot.stand'],{x:-3.1,z:-2.9,yaw:1.5708})
  assert.deepEqual(pack,{...before,contentVersion:2})
})

test('compiled anchors match the measured proposal without overrides or extra rotation',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_31/.vite',logLevel:'silent'})
  try {
    const {marketFloor}=await server.ssrLoadModule('/src/mercaderes/route.ts')
    const {BIKE}=await server.ssrLoadModule('/src/vehicles/parking.ts')
    const poses=resolveAnchors(pack,marketFloor)
    const expected=pinned.studies.find(s=>s.name==='proposed').anchors
    for (const [id,a] of Object.entries(expected)) {
      const p=poses.get(id)
      for (const axis of ['x','y','z']) assert.ok(Math.abs(p[axis]-a[axis])<.00051,id+' '+axis)
      // The original survey rotates its bike footprint separately from its stand.
      const yaw=a.bike?.yaw??a.yaw??expected['shop.pilot.counter'].yaw
      assert.ok(Math.abs(p.yaw-yaw)<.000051,id+' yaw')
    }
    const stand=poses.get('shop.pilot.stand')
    const wall=pinned.pilot.parcel
    const half=BIKE.wheelbase/2+BIKE.wheelRadius
    for (const x of [-BIKE.halfWidth,BIKE.halfWidth]) for (const z of [-half,half]) {
      const p=place(stand,{x,z,yaw:0})
      assert.equal(marketFloor(p.x,p.z),stand.y)
      const offset=(p.x-wall.x)*wall.nx+(p.z-wall.z)*wall.nz
      assert.ok(offset>2.2,'footprint enters clear strip at '+offset)
    }
  } finally { await server.close() }
})
