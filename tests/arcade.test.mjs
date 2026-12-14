import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three/webgpu'
import { createServer } from 'vite'

test('arcade finish preserves lanterns and foot clearance with alternate bay counts',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  for(const [name,count] of [['Municipal',14],['Flores',16],['San Agustín',17]]){
    const run=portales(name,100,count,6.8,stone)
    run.updateMatrixWorld()
    const lamps=run.children.filter(m=>m.material.emissive.getHex()!==0)
    assert.deepEqual(lamps.map(m=>m.count),name==='Flores'?[count+1,count]:[count])
    for(const mesh of run.children){
      assert.ok(mesh.isInstancedMesh)
      assert.ok(mesh.geometry.getAttribute('uv').array.every(Number.isFinite))
    }
    for(const height of [.24,7.04]){
      const along=new Raycaster(new Vector3(-50,height,-2.6),new Vector3(1,0,0),0,100)
      assert.equal(along.intersectObject(run,true).length,0)
    }
    for(let i=0;i<count;i++){
      const x=(i+.5)*100/count-50
      for(const offset of [-1,1]){
        const across=new Raycaster(new Vector3(x+offset,.24,2),new Vector3(0,0,-1),0,4.6)
        assert.equal(across.intersectObject(run,true).length,0)
      }
    }
  }
})
