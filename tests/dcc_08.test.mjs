import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'
import {hash,split} from '../tools/blender/export/glb.mjs'

const raw=readFileSync('content/assets/sanFrancisco/portal.glb')
const spec=JSON.parse(readFileSync('content/assets/sanFrancisco/portal.json'))
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/sanFrancisco/'+name+'.ts')
const {buildChurch,portalMode}=await load('church')
const {district:layout}=await load('contracts')
const {decodePortal,levelFor}=await load('portalStudy')
await server.close()
const map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const normal=buildChurch({layout,stone})
// DCC_20. The study belongs to the church before the Blender model.
globalThis.location={search:'?sanfrancisco=old'}
const old=buildChurch({layout,stone})
globalThis.location={search:'?play&portal=study'}
const study=buildChurch({layout,stone})
delete globalThis.location
const door=study.group.getObjectByName('SanFranciscoDoor')
const models=await decodePortal(Uint8Array.from(raw).buffer,door.children[0].material)

test('closed original export is digest pinned, self contained and keeps its sockets',()=>{
  assert.equal(hash(raw),spec.sha256)
  assert.equal(hash(readFileSync(spec.recipe)),spec.source)
  const {doc}=split(raw)
  assert.ok(!doc.images&&!doc.buffers[0].uri&&!doc.extensionsUsed)
  assert.deepEqual(doc.nodes.filter(n=>n.mesh===undefined).map(n=>n.name),['threshold','hinge','latch'])
  for(const n of doc.nodes.filter(n=>n.mesh===undefined))assert.deepEqual(n.translation??[0,0,0],spec.sockets[n.name])
  assert.deepEqual(spec.sockets.threshold,[0,0,0])
  assert.ok(spec.sockets.hinge[0]<0)
})
test('bad and truncated files fail before mounting',async()=>{
  const bad=Uint8Array.from(raw)
  bad[120]^=1
  await assert.rejects(decodePortal(bad.buffer,stone),/digest/)
  await assert.rejects(decodePortal(bad.slice(0,-1).buffer,stone),/size/)
})
test('ordinary play and missions keep the original church',()=>{
  assert.equal(normal.group.children.length,3)
  for(const search of ['?play','?portal=other','?campaign=opening&portal=study','?pilot=x&portal=control']){
    globalThis.location={search}
    try{assert.equal(portalMode(),undefined)}finally{delete globalThis.location}
  }
})
test('portal does not alter any solid, step, ramp or passage',()=>{
  assert.deepEqual(study.solids,old.solids)
  for(let x=61;x<=77;x+=.2)for(let z=-453.65;z<-430;z+=.05)
    assert.equal(study.height(x,z),normal.height(x,z))
  const [x,y,z]=door.userData.threshold
  assert.deepEqual([x,z],[layout.church.portal.x,layout.church.portal.z])
  assert.equal(y,normal.height(x,z))
})
test('one closed surface at either detail, no duplicate triangles or old door behind it',()=>{
  const [x,y,z]=door.userData.threshold
  study.group.updateMatrixWorld()
  const retained=study.group.children.filter(o=>o!==door)
  for(const model of Object.values(models)){
    assert.ok(model.castShadow&&model.receiveShadow)
    assert.equal(model.material,door.children[0].material)
    assert.equal(model.geometry.groups.length,0)
    const {index,attributes:{position:p}}=model.geometry
    const keys=new Set()
    for(let i=0;i<index.count;i+=3){
      const key=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,index.getX(i+j)).toArray().join(',')).sort().join('|')
      assert.ok(!keys.has(key),key)
      keys.add(key)
    }
    model.position.set(x,y,z)
    model.updateMatrixWorld()
    for(const u of [-1.56,-.45,0,.45,1.56])for(const h of [.003,.32,1.48,2.86,3.05]){
      const ray=new Raycaster(new Vector3(x+u,y+h,z+1),new Vector3(0,0,-1))
      const hit=ray.intersectObject(model)[0]
      assert.ok(hit&&hit.point.z<z&&hit.point.z>z-.41)
      assert.ok(ray.intersectObjects(retained).every(m=>m.point.z<z-.41))
    }
  }
  assert.ok(models.near.geometry.index.count>models.middle.geometry.index.count)
})
test('the two projected height bands resist LOD flicker in both directions',()=>{
  let level='control'
  const levels=[53,54,51,159,160,135,131,45,41].map(px=>level=levelFor(level,px))
  assert.deepEqual(levels,['control','middle','middle','middle','near','near','middle','middle','control'])
})
