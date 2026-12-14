import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Raycaster, Vector3 } from 'three/webgpu'

test('nave finish preserves the walk, empty seal mount and four material batches',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {buildNave}=await server.ssrLoadModule('/src/nave.ts')
  const nave=buildNave()
  nave.updateMatrixWorld()
  const seal=nave.getObjectByName('Organ seal')
  assert.equal(seal.children.length,0)
  assert.deepEqual(seal.position.toArray(),[-39.19,3.24,0])
  const meshes=nave.children.filter(c=>c.isMesh)
  assert.equal(meshes.length,4)
  const plaster=meshes.find(m=>m.material.map).material.map
  assert.ok(plaster.image.data.every(channel=>channel>=190),'plaster texture channel overflow')
  for(const mesh of meshes){
    for(const attr of ['color','uv','position']){
      const values=mesh.geometry.getAttribute(attr)
      assert.equal(values.count,mesh.geometry.getAttribute('position').count)
      assert.ok(values.array.every(Number.isFinite))
    }
  }
  for(const z of [-.85,0,.85]){
    const ray=new Raycaster(new Vector3(-29,2.08,z-12),new Vector3(1,0,0),0,59)
    assert.equal(ray.intersectObject(nave,true).length,0)
  }
})
