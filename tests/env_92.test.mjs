import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Texture,TextureLoader,MeshStandardMaterial} from 'three/webgpu'

const plan=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {fountainTurf,raisedTurf}=await server.ssrLoadModule('/src/turf.ts')
const {gardens}=await server.ssrLoadModule('/src/gardens.ts')
await server.close()

test('short grass stays inside the chains and only tips can move',()=>{
  const g=fountainTurf(),{position:p,sward,normal}=g.attributes
  assert.deepEqual(p.array,fountainTurf().attributes.position.array)
  assert.equal(p.count,sward.count)
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(normal.array.every(Number.isFinite))
  let tips=0
  for(let i=0;i<p.count;i++){
    const bend=sward.getW(i)
    assert.ok(Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))+.008*bend<9.6)
    assert.ok(p.getY(i)>.05&&p.getY(i)<.18)
    if(bend)tips++
  }
  assert.ok(tips>1000)
  assert.ok(g.index.count/3<30000)
})

test('all raised beds keep their plan area, winding and foot clearance',()=>{
  for(const ring of Object.values(plan.lawns)){
    const g=raisedTurf(ring),p=g.attributes.position,idx=g.index.array
    const area=Math.abs(ring.slice(1).reduce((s,[x,z],i)=>s+x*ring[i][1]-z*ring[i][0],0))
    let actual=0
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      const twice=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      assert.ok(twice>0)
      actual+=twice
    }
    assert.ok(Math.abs(actual-area)<.001)
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i))<.032)
  }
})

test('the plaza garden stays below its original triangle and geometry budgets',async t=>{
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  const previous=globalThis.location
  t.after(()=>{if(previous)globalThis.location=previous;else delete globalThis.location})
  globalThis.location={search:''}
  const {root,wet}=await gardens(new MeshStandardMaterial())
  assert.equal(wet.value,0)
  assert.equal(root.children.length,38)
  const seen=new Set()
  let triangles=0,bytes=0
  for(const mesh of root.children){
    const g=mesh.geometry
    triangles+=(g.index?.count??g.attributes.position.count)/3*(mesh.count??1)
    if(seen.has(g))continue
    seen.add(g)
    for(const a of [g.index,...Object.values(g.attributes)])bytes+=a?.array.byteLength??0
  }
  assert.ok(triangles<506769,triangles)
  assert.ok(bytes<=6611734,bytes)
})
