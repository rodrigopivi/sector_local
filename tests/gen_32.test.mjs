import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
import pinned from '../tasks/evidence/GEN_02/reference.json' with {type:'json'}
import pack from '../content/fixtures/gen31/mercaderes.json' with {type:'json'}
// CORE_33: this file guards building code against a pinned older map, so load that map.
globalThis.location={search:'?jerusalen=off&moran=off&grau=off&interiors=off&north=off'}

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_32/test-cache'})
const {marketBuildings}=await server.ssrLoadModule('/src/mercaderes/build.ts')
const {parcels}=await server.ssrLoadModule('/src/mercaderes/frontages.ts')
const {RECESS,FRONTS,tradeOf}=await server.ssrLoadModule('/src/mercaderes/displays.ts')
const {streetLevel}=await server.ssrLoadModule('/src/passageLayout.ts')
await server.close()

const material=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const parcel=parcels.find(p=>p.block===1&&p.side==='north'&&p.start===116.6&&p.end===129)
const stock=pack.records.find(r=>r.kind==='frontage')
const hash=data=>createHash('sha256').update(data).digest('hex')

// Hash triangle corners in draw order, ignoring only the two recessed volumes.
// Variable stock counts can shift all later indices in the batched mesh.
function outsideWindows(g){
  const attrs=Object.values(g.attributes)
  const pos=g.attributes.position.array
  const rows=new Float32Array(g.index.count*attrs.reduce((sum,a)=>sum+a.itemSize,0))
  let n=0
  const pitch=parcel.width/3
  const risers=[0,2].map(i=>FRONTS[tradeOf(parcel.seed,i,3,1)].riser)
  const inside=i=>{
    const dx=pos[3*i]-parcel.x,dz=pos[3*i+2]-parcel.z,y=pos[3*i+1]-streetLevel
    const u=dx*parcel.nz-dz*parcel.nx,v=dx*parcel.nx+dz*parcel.nz
    // ENV_58 allows 3 mm depth and 1 mm height tolerance around the recess.
    return Math.abs(Math.abs(u)-pitch)<pitch/2-.35 &&
      v>=RECESS.back-.00301 && v<=RECESS.front+.00301 &&
      y>=risers[u<0?0:1]-.00101 && y<=RECESS.top+.00101
  }
  const indices=g.index.array
  for(let i=0;i<indices.length;i+=3){
    if(inside(indices[i])&&inside(indices[i+1])&&inside(indices[i+2]))continue
    for(let j=i;j<i+3;j++)for(const a of attrs){
      const offset=indices[j]*a.itemSize
      for(let k=0;k<a.itemSize;k++)rows[n++]=a.array[offset+k]
    }
  }
  return hash(rows.subarray(0,n))
}

function snapshot(seed){
  const {group,lights}=marketBuildings(material,{parcel,seed})
  let triangles=0,bytes=0,exterior
  const meshes=[]
  group.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    if(!meshes.length)exterior=outsideWindows(g)
    triangles+=g.index.count/3
    const buffers={}
    for(const [name,a] of Object.entries({...g.attributes,index:g.index})){
      bytes+=a.array.byteLength
      buffers[name]=hash(a.array)
    }
    meshes.push(buffers)
    g.dispose()
  })
  return {meshes,lights:hash(JSON.stringify(lights)),triangles,bytes,exterior}
}

test('the measured stock seed preserves every buffer and light',()=>{
  const a=snapshot(stock.seed)
  assert.equal(a.lights,pinned.reference.lights.sha256)
  assert.deepEqual(a.meshes,pinned.reference.meshes.map(m=>
    Object.fromEntries(Object.entries(m.buffers).map(([k,v])=>[k,v.sha256]))))
  assert.equal(a.bytes,pinned.reference.bufferBytes)
})

test('a stock change stays inside both display recesses and leaves no shared state',t=>{
  const original=structuredClone(parcels)
  const a=snapshot(stock.seed),b=snapshot(8)
  assert.notDeepEqual(a.meshes[0],b.meshes[0])
  assert.deepEqual(a.meshes.slice(1),b.meshes.slice(1))
  assert.equal(a.exterior,b.exterior)
  assert.equal(a.lights,b.lights)
  assert.ok(b.triangles<=340000)
  assert.deepEqual(snapshot(8),b)
  assert.deepEqual(snapshot(stock.seed),a)
  assert.deepEqual(parcels,original)
  t.diagnostic(JSON.stringify({triangles:b.triangles,bytes:b.bytes}))
})

test('invalid stock and forged, missing or landmark slots fail before construction',()=>{
  for(const seed of [-1,1.1,NaN,Infinity,2**32,'7',null,undefined])
    assert.throws(()=>marketBuildings(material,{parcel,seed}),/uint32/)
  for(const p of [undefined,{...parcel},{...parcel,width:1},...parcels.filter(p=>p.style!=='display')])
    assert.throws(()=>marketBuildings(material,{parcel:p,seed:7}),/existing display/)
})
