import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_33/tests',logLevel:'error'})
const {pilot}=await server.ssrLoadModule('/src/generative/pilot.ts')
const {keeperLight}=await server.ssrLoadModule('/src/generative/keeperLight.ts')
const {parse}=await server.ssrLoadModule('/src/residents/model.ts')
const T=await server.ssrLoadModule('three/webgpu')
await server.close()

test('keeper fill changes only intensity, respects daylight and snaps for reduced motion',()=>{
  const source=new T.MeshStandardMaterial({map:new T.Texture()})
  const light=keeperLight(source)
  const {face}=light,version=face.version
  assert.notEqual(face,source)
  assert.equal(face.emissiveMap,source.map)
  assert.equal(face.map,source.map)
  light.update(1,0,false)
  assert.equal(face.emissiveIntensity,0)
  light.update(.1,1,false)
  const quarter=face.emissiveIntensity
  assert.ok(quarter>0)
  light.update(.4,1,false)
  assert.ok(Math.abs(face.emissiveIntensity-4*quarter)<1e-8)
  light.clear()
  assert.equal(face.emissiveIntensity,0)
  light.update(.01,.5,true)
  assert.ok(Math.abs(face.emissiveIntensity-2*quarter)<1e-8)
  assert.equal(face.version,version)
  assert.equal(source.emissive.getHex(),0)
  assert.equal(source.emissiveMap,null)
  face.dispose()
  source.map.dispose()
  source.dispose()
})

test('mount and compile rollback preserve scene lights and release only the private materials',async t=>{
  const data=parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
  const atlas=new T.Texture(),cloth=new T.Texture()
  const materials=[new T.MeshStandardMaterial({map:atlas}),new T.MeshStandardMaterial({map:cloth})]
  const crowd={root:new T.Group(),meshes:[{material:materials}],blocks:[]}
  const scene=new T.Scene(),sentinel=new T.PointLight()
  scene.add(sentinel)
  function check(){
    const lights=[]
    scene.traverse(o=>{if(o.isLight)lights.push(o.uuid)})
    assert.deepEqual(lights,[sentinel.uuid])
  }
  let borrowed=0
  for(const m of [...materials,atlas,cloth])m.addEventListener('dispose',()=>borrowed++)
  t.mock.method(globalThis,'fetch',async()=>new Response(readFileSync('public/pilot/mercaderes/pack.json')))
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window})
  for(const fail of [false,true]){
    const p=await pilot('mercaderes',false)
    p.onShared(data)
    let released=0
    const pending=p.mount({scene,camera:new T.PerspectiveCamera(),walk:{install:()=>()=>{}},crowd,
      reduced:()=>false,compile:async parts=>{
        check()
        const [face,outfit]=parts.find(o=>o.isSkinnedMesh).material
        assert.notEqual(face,materials[0])
        assert.equal(face.emissiveMap,atlas)
        // Its own copy, or three.js would keep the keeper reachable through the crowd's material (GEN_50).
        assert.notEqual(outfit,materials[1])
        assert.equal(outfit.map,cloth)
        for(const m of [face,outfit])m.addEventListener('dispose',()=>released++)
        if(fail)throw Error('compile failed')
      }})
    if(fail)await assert.rejects(pending,/compile failed/)
    else{
      const session=await pending
      check()
      assert.equal(released,0)
      await session.dispose()
      await session.dispose()
    }
    check()
    assert.equal(released,2)
    assert.equal(borrowed,0)
  }
})
