import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare} from '../tools/generative/compile.mjs'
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
