// GEN_02: the pinned outputs of Mercaderes.
// A failure here means Mercaderes outputs moved. Review the change against
// tasks/evidence/GEN_02/README.md before re-pinning reference.json; never
// regenerate it silently.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {reference} from '../tools/generative/baseline.mjs'

const pinned=JSON.parse(readFileSync('tasks/evidence/GEN_02/reference.json','utf8'))
const live=await reference('.')

test('parcels, geometry buffers, lights and collisions are as pinned on 25 December 2026',()=>{
  const {parcels,meshes,bufferBytes,triangles,lights,collisions}=live.reference
  // MOD_22 pinned them again on the open map. Against reference.json only the corner of Jerusalén and the houses
  // beside it moved (measured in ENV_69), and the later streets brought their own collisions.
  // GEN_59 adds 26 walls and changes two rails for four. Without them the older collisions are the same (881609a4).
  // GEN_55 takes away the rail of Santa Marta and adds five blocks past it. The other 1,752 are the same.
  assert.deepEqual(parcels,{count:54,bytes:11374,sha256:'91021c8043a3ac65c20b673eacddb331ffca1aca3f43cf806a5a6e1805c23a89'})
  assert.deepEqual(meshes.map(m=>createHash('sha256').update(JSON.stringify(m)).digest('hex').slice(0,16)),
    ['a076f52120642194','ce63b731c8ebdb30','2f6a5af8e76c23db','3a2620fff07558f3','f52f1704e78fec98','762acc31a934e5f9','63698b0a411ee089','8afdfacd44326eef'])
  assert.deepEqual([bufferBytes,triangles],[29056496,335874])
  assert.deepEqual(lights,{count:54,sha256:'6146d3ac2ada9791a118634b3c80fc8a99f9019d9cc0010b14e96ef2f2d2518e'})
  assert.deepEqual(collisions,{count:1757,sha256:'5d72193aa35cf600281927d5ac30cba5ae0061926760657ec6052245da70b909'})
  assert.deepEqual(live.repeatable,{sameProcess:true,afterControl:true})
})

test('the known seed change alters only its own block, never lights or collisions',()=>{
  const c=live.seedControl
  assert.deepEqual(c,pinned.seedControl)
  assert.equal(c.from,7)
  assert.equal(c.parcelsChanged,true)
  assert.equal(c.lightsChanged,false)
  assert.equal(c.collisionsChanged,false)
  // Block one's masonry batch and its glass panes; the other blocks are untouched.
  assert.deepEqual(c.meshesChanged.map(m=>m.index),[0,1])
  assert.deepEqual(c.meshesChanged[1].buffers,['paneInfo'])
})
