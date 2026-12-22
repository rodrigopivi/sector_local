// GEN_50 • A removed resident leaves nothing behind, and shipped motion carries no provenance.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'vite'
import {ClipError} from '../tools/generative/clips/clip.mjs'
import {HOME,ROOT,openLibrary,rightsFile} from '../tools/generative/clips/compile.mjs'
import {readRigMap} from '../tools/generative/rigs/rigmap.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_50/test-cache',logLevel:'error'})
const {ownShared}=await server.ssrLoadModule('/src/residents/pilot.ts'),{keeperLight}=await server.ssrLoadModule('/src/generative/keeperLight.ts'),T=await server.ssrLoadModule('three/webgpu')
await server.close()

function crowd(){
  const map=[new T.Texture(),new T.Texture(),new T.Texture()]
  return {map,data:{},shadow:new T.MeshBasicMaterial({map:map[2],transparent:true,depthWrite:false}),
    materials:[new T.MeshStandardMaterial({map:map[0],roughness:.77}),new T.MeshStandardMaterial({map:map[1],vertexColors:true,side:T.DoubleSide,alphaTest:.3})]}
}
test('own copies look the same, share the textures and go without touching the crowd',()=>{
  const c=crowd(),gone=[];for(const x of [...c.map,...c.materials,c.shadow])x.addEventListener('dispose',()=>gone.push(x))
  const own=ownShared(c),pairs=[[c.materials[0],own.shared.materials[0]],[c.materials[1],own.shared.materials[1]],[c.shadow,own.shared.shadow]]
  assert.equal(own.shared.data,c.data)
  for(const [a,b] of pairs){
    assert.notEqual(a,b);assert.equal(a.map,b.map)
    for(const k of ['type','roughness','metalness','vertexColors','side','alphaTest','transparent','depthWrite'])assert.equal(a[k],b[k],k)
  }
  const freed=[];for(const [,b] of pairs)b.addEventListener('dispose',()=>freed.push(b))
  own.dispose();assert.equal(freed.length,3);assert.deepEqual(gone,[])
  assert.equal(ownShared({...c,shadow:undefined}).shared.shadow,undefined)
})
test('the shopkeeper’s glow stays on its own face',()=>{
  const c=crowd(),own=ownShared(c),light=keeperLight(own.shared.materials[0]);light.update(1,1,false)
  assert.equal(light.face.emissiveMap,c.map[0]);assert.ok(light.face.emissiveIntensity>0)
  assert.equal(c.materials[0].emissive.getHex(),0);assert.equal(own.shared.materials[0].emissive.getHex(),0)
})
test('the library a browser reads names no source, and the record beside it covers every clip',t=>{
  const text=readFileSync(join(HOME,'library.json'),'utf8'),m=JSON.parse(text)
  assert.doesNotMatch(text,/provenance|kimodo|nvidia|licen[cs]e|author/i)
  const record=JSON.parse(readFileSync(join(HOME,rightsFile(m)),'utf8'))
  assert.deepEqual(Object.keys(record.clips).sort(),Object.keys(m.clips).sort())
  // A missing, partial or mismatched record is refused by the authoring tools.
  const map=readRigMap(join(ROOT,'content/fixtures/gen39/resident.rig.json')),dir=mkdtempSync(join(tmpdir(),'gen50-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  for(const f of readdirSync(HOME))if(/^(library|clips-|rights-)/.test(f))cpSync(join(HOME,f),join(dir,f))
  assert.ok(openLibrary(dir,map))
  const path=join(dir,rightsFile(m)),refused=change=>{const r=structuredClone(record);change(r.clips);writeFileSync(path,JSON.stringify(r));assert.throws(()=>openLibrary(dir,map),e=>e instanceof ClipError&&e.code==='rights')}
  refused(c=>delete c['move.walk']);refused(c=>delete c['move.walk'].provenance.licence);refused(c=>c['move.walk'].sha256='0'.repeat(64));refused(c=>c['rest.sit'].provenance.redistributable=false)
  rmSync(path);assert.throws(()=>openLibrary(dir,map),e=>e.code==='rights')
})
