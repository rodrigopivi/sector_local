import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
// CORE_33: this file guards building code against a pinned older map, so load that map.
globalThis.location={search:'?jerusalen=off&moran=off&grau=off&interiors=off&north=off'}

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_06/test-cache'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {marketBuildings}=await load('mercaderes/build')
const {marketFloor}=await load('mercaderes/route')
const {parcels}=await load('mercaderes/frontages')
const {bindFrontage}=await load('generative/adapters/frontage')
const {validatePack,PackError}=await load('generative/validate')
const {resolvePack}=await load('generative/resolve')
await server.close()

const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const {reference}=read('tasks/evidence/GEN_02/reference')
const fixture=read('content/fixtures/gen31/mercaderes')
const shop=read('content/pilot/shop')
const families=read('content/fixtures/gen04/families')
const text=JSON.stringify({...fixture,records:fixture.records.map(r=>r.id===shop.id?shop:r)})
const pack=validatePack(text,read('content/fixtures/gen03/cities')[0])
const scene=seed=>resolvePack(pack,{families,ground:marketFloor,scenario:seed===undefined?undefined:
  {id:'author.b',packId:fixture.id,contentVersion:2,records:{[shop.id]:{seed}}}})
const material=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const hash=data=>createHash('sha256').update(data).digest('hex')
function snapshot(stock){
  const {group,lights}=marketBuildings(material,stock)
  const meshes=[]
  group.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    meshes.push(Object.fromEntries(Object.entries({...g.attributes,index:g.index}).map(([k,v])=>[k,hash(v.array)])))
    g.dispose()
  })
  return {meshes,lights:hash(JSON.stringify(lights))}
}

test('one resolved display matches the measured lot, original buffers, lights and pedestrian surfaces',()=>{
  assert.deepEqual(shop,fixture.records.find(r=>r.id===shop.id))
  const {stock,entrance,counter,lookAt}=bindFrontage(scene())
  assert.equal(stock.parcel,parcels.find(p=>p.start===116.6&&p.side==='north'))
  assert.equal(parcels.length,54)
  for(const p of parcels)assert.ok(Number.isFinite(marketFloor(p.x+p.nx,p.z+p.nz)),p.x+' pavement')
  for(const a of [entrance,counter]){
    assert.equal(a.clearanceM,.6)
    assert.equal(a.y,marketFloor(a.x,a.z))
  }
  assert.equal(lookAt.y,counter.y+1.58)
  assert.deepEqual(snapshot(stock),{lights:reference.lights.sha256,meshes:reference.meshes.map(m=>
    Object.fromEntries(Object.entries(m.buffers).map(([k,v])=>[k,v.sha256])))})
})

test('scenario stock uses exactly the isolated GEN_32 path, including zero',()=>{
  const before=structuredClone(parcels)
  const {stock}=bindFrontage(scene(8))
  assert.equal(bindFrontage(scene(0)).stock.seed,0)
  assert.deepEqual(snapshot(stock),snapshot({parcel:stock.parcel,seed:8}))
  assert.deepEqual(parcels,before)
})

test('no extra lots, landmark substitutions, structural changes or moved anchors',()=>{
  function reject(change){
    const copy=structuredClone(scene())
    change(copy,copy.records.find(r=>r.id===shop.id))
    assert.throws(()=>bindFrontage(copy),e=>e instanceof PackError && e.code==='frontage')
  }
  reject((s,r)=>s.records.push(r))
  reject((s,r)=>s.records.splice(s.records.indexOf(r),1))
  for(const family of ['bank','clock'])reject((s,r)=>r.family=family)
  for(const p of parcels.filter(p=>p.style==='bank'))reject((s,r)=>Object.assign(r.transform,{x:p.x,z:p.z}))
  reject((s,r)=>r.params.width=20)
  reject((s,r)=>r.params.finish='wood')
  reject((s,r)=>r.transform.yaw+=.01)
  for(const id of [shop.anchor,'shop.pilot.entry','shop.pilot.counter','keeper.pilot.gaze'])
    reject(s=>s.anchors.find(a=>a.id===id).x+=.01)
})
