import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Group,Vector3} from 'three'
import {ResourceRegistry} from '../src/generative/resources.ts'
import {compileEntry,place} from '../tools/blender/contract/exchange.mjs'
import {fixture,installation} from '../tools/blender/contract/demo.mjs'

const hash=b=>createHash('sha256').update(b).digest('hex')
const load=()=>compileEntry(fixture,installation())
const near=(a,b)=>assert.ok(new Vector3(...a).distanceTo(new Vector3(...b))<1e-8,a+' vs '+b)
const encode=a=>Buffer.from(JSON.stringify(a))
function reject(edit,pattern){
  const a=JSON.parse(fixture)
  edit(a)
  assert.throws(()=>compileEntry(encode(a),installation()),pattern)
}

test('trusted catalog approves one immutable source and export revision',()=>{
  const {shipping,author,diagnostic}=load()
  assert.equal(shipping.key,'study.door.left')
  assert.equal(shipping.sha256,hash(fixture))
  assert.equal(shipping.version,1)
  assert.equal(author.recipe,'tools/blender/bootstrap/door.py')
  assert.equal(diagnostic,undefined)
  assert.doesNotMatch(JSON.stringify(shipping),/recipe|toolchain|\.py|proxy|author/)
  assert.deepEqual(load().shipping,shipping)
  reject(a=>a.version++,/unapproved/)
  reject(a=>a.rights.attribution='Changed credit',/unapproved/)
  const env=installation()
  env.assets.clear()
  assert.throws(()=>compileEntry(fixture,env),/unapproved/)
})

test('door bounds and anchors match the measured Blender report after exactly one conversion',()=>{
  const {shipping:a}=load()
  const measured=JSON.parse(readFileSync(new URL('../tasks/evidence/DCC_01/report.json',import.meta.url)))
  const control=JSON.parse(installation().inputs.get(a.files[0].path))
  const convert=([x,y,z])=>[x,z,-y]
  assert.equal(measured.metresPerUnit,1)
  near(convert(measured.forward),a.forward)
  near(a.forward,control.forward)
  for(const {id,position} of a.sockets){
    near(convert(measured.objects[id]),position)
    near(control[id],position)
  }
  const points=[]
  for(const {id} of a.slots){
    const [min,max]=measured.objects[id].map(convert)
    near(control[id][0],[min[0],min[1],max[2]])
    near(control[id][1],[max[0],max[1],min[2]])
    points.push(min,max)
  }
  for(const [i,fn] of [Math.min,Math.max].entries())
    near(a.lods[0].bounds[i],[0,1,2].map(k=>fn(...points.map(p=>p[k]))))
})

test('Three.js parent yaw rotates the left hinge around the threshold without translating facing',()=>{
  const {shipping:a}=load()
  const parent=new Group()
  parent.position.set(10,3,-8)
  parent.rotation.y=Math.PI/2
  const result=place(a,{position:parent.position.toArray(),yaw:parent.rotation.y})
  near(result.forward,[-1,0,0])
  near(result.sockets.find(s=>s.id==='hinge').position,[10,4.2,-7.4])
  for(const {id,position} of a.sockets)
    near(parent.localToWorld(new Vector3(...position)).toArray(),result.sockets.find(s=>s.id===id).position)
  near(new Vector3(...a.forward).transformDirection(parent.matrixWorld).toArray(),result.forward)
  near(parent.localToWorld(new Vector3(.48,1.05,-.08)).toArray(),[9.92,4.05,-8.48])
})

test('material slots use existing GEN_05 shared resource identity',async()=>{
  let calls=0
  const registry=new ResourceRegistry(async key=>{
    calls++
    assert.equal(key.kind,'material')
    return {ownership:'borrowed',value:key.key}
  })
  const leases=await Promise.all([load(),load()].flatMap(({shipping})=>
    shipping.slots.map(slot=>registry.acquire(slot.resource))))
  assert.equal(calls,2)
  assert.deepEqual(leases.map(l=>l.value),['wood','brass','wood','brass'])
  for(const lease of leases)lease.release()
  assert.equal(registry.stats.entries,0)
})

test('a separately approved proxy stays outside draw files',()=>{
  const env=installation(),a=JSON.parse(fixture)
  const bytes=Buffer.from('diagnostic')
  env.inputs.set('proxy.glb',bytes)
  a.files.push({id:'clearance',path:'proxy.glb',sha256:hash(bytes),bytes:bytes.length})
  a.proxy='clearance'
  const revised=encode(a)
  env.assets=new Map([[hash(revised),env.assets.get(hash(fixture))]])
  const {shipping,diagnostic}=compileEntry(revised,env)
  assert.equal(diagnostic.id,'clearance')
  assert.equal(shipping.files.length,1)
  assert.doesNotMatch(JSON.stringify(shipping),/clearance|proxy/)
})

test('closed records, supported version, unique IDs and local rights are mandatory',()=>{
  reject(a=>a.schemaVersion=2,/schemaVersion/)
  reject(a=>a.sockets[1].id='leaf',/duplicate ID/)
  reject(a=>a.slots[1].id='leaf',/duplicate ID/)
  reject(a=>delete a.rights,/rights/)
  reject(a=>a.rights.license=' ',/license/)
  reject(a=>a.rights.attribution=null,/attribution/)
  reject(a=>a.slots[0].script='tool.py',/unknown field/)
  reject(a=>a.origin='hinge',/origin/)
  reject(a=>a.space='blender-z-up',/space/)
  reject(a=>a.forward=[0,1,0],/forward/)
  reject(a=>a.sockets[1].position=[0,null,1],/finite/)
  reject(a=>a.lods[0].bounds.reverse(),/bounds/)
  for(const yaw of [Infinity,NaN,4,'1'])assert.throws(()=>place(load().shipping,{position:[0,0,0],yaw}),/yaw/)
  for(const extra of [{scale:-1},{matrix:[]},{position:[NaN,0,0]},{position:[0,501,0]}])
    assert.throws(()=>place(load().shipping,{position:[0,0,0],yaw:0,...extra}),/placement/)
})

test('untrusted paths, unresolved bindings, corrupt bytes and over-budget entries fail closed',()=>{
  for(const path of ['https://example.org/a','//remote/a','file:///a','../a','a/../b','C:\\a','%2f','/a','a?test']){
    reject(a=>a.files[0].path=path,/local relative/)
    reject(a=>a.author.recipe=path,/local relative/)
  }
  reject(a=>a.files[0].path='unknown.glb',/unresolved input/)
  reject(a=>a.lods[0].file='missing',/unresolved file/)
  reject(a=>a.proxy='control',/diagnostic/)
  reject(a=>a.lods[0].slots=['missing'],/unresolved slot/)
  reject(a=>a.slots[0].material='unknown',/unresolved material/)
  reject(a=>a.files[0].bytes++,/length/)
  reject(a=>a.files[0].sha256='0'.repeat(64),/digest/)
  reject(a=>a.author.sha256='0'.repeat(64),/digest/)
  for(const k of ['triangles','bytes','draws'])reject(a=>a.budget[k]=1,/over budget/)
  const env=installation()
  env.inputs.get('door.geometry.json')[0]^=1
  assert.throws(()=>compileEntry(fixture,env),/digest mismatch/)
})

test('a second LOD shares sockets, uses a subset of slots and counts toward aggregate bytes',()=>{
  const env=installation(),a=JSON.parse(fixture)
  const bytes=Buffer.from('stand-in for distant mesh')
  env.inputs.set('far.glb',bytes)
  a.files.push({id:'far-mesh',path:'far.glb',sha256:hash(bytes),bytes:bytes.length})
  a.lods.push({id:'far',file:'far-mesh',bounds:[[-.6,0,-.04],[.6,2.4,.04]],slots:['leaf'],triangles:12,draws:1})
  const revised=encode(a)
  env.assets=new Map([[hash(revised),env.assets.get(hash(fixture))]])
  const {shipping}=compileEntry(revised,env)
  assert.equal(shipping.lods.length,2)
  assert.deepEqual(shipping.sockets,load().shipping.sockets)
  a.budget.bytes=a.files[0].bytes
  assert.throws(()=>compileEntry(encode(a),env),/over budget/)
})

test('reject local resource substitutions and author metadata in installed material bindings',()=>{
  const env=installation()
  const wood=env.materials.get('wood')
  wood.scope='local'
  assert.throws(()=>compileEntry(fixture,env),/unresolved material/)
  wood.scope='city'
  wood.source='private.blend'
  assert.throws(()=>compileEntry(fixture,env),/unknown field/)
})
