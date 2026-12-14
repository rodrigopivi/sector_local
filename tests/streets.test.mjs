import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three/webgpu'

test('street corners keep the crossings clear and step back to a visible far block',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {streets}=await server.ssrLoadModule('/src/streets.ts')
  const root=streets(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}))
  root.updateMatrixWorld()
  function depth(x,z,dx,dz){
    const ray=new Raycaster(new Vector3(x,1.65,z),new Vector3(dx,0,dz))
    const hit=ray.intersectObject(root,true)[0]
    assert.ok(hit,'empty horizon from '+[x,z,dx,dz])
    return hit.distance
  }
  for(const sign of [-1,1]){
    for(const z of [-66,-62,51,54])assert.ok(depth(0,z,sign,0)>120)
    for(const [center,side] of [[-51,1],[60,-1]]){
      for(const delta of [-2,0,2])assert.ok(depth(center+delta,0,0,sign)>120)
      const nearer=depth(center+side*6,0,0,sign)
      assert.ok(nearer>80 && nearer<105)
    }
  }
  assert.ok(root.children.length<=6)
  for(const mesh of root.children){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    mesh.geometry.computeBoundingBox()
    assert.ok(mesh.geometry.boundingBox.max.y<13)
  }
})
