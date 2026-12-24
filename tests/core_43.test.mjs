// CORE_43 • Houses change their detail where it is too small to notice, not in front of the player.
import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {createServer} from 'vite'
import {MeshBasicMaterial,PerspectiveCamera} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
after(()=>server.close())
test('a house shows its full parts long before the player reaches it',async()=>{
  const {houseParts}=await server.ssrLoadModule('/src/houseParts.ts')
  const triangle={position:[0,0,0,1,0,0,1,1,0],normal:[0,0,1,0,0,1,0,0,1],index:[0,1,2]}
  const many=[...Array(40)].flatMap(()=>triangle.index),part={...triangle,index:many,simple:triangle}
  const k=houseParts();k.place(part,0,0,0,0,1,1,1,1,1,1,1,0,1);k.lift(0)
  const mesh=k.mesh(new MeshBasicMaterial()),at=z=>{const c=new PerspectiveCamera();c.position.set(0,0,z);c.updateMatrixWorld();mesh.onBeforeRender(null,null,c);return mesh.geometry.instanceCount}
  const simple=at(45),full=at(3)
  assert.ok(full>simple)
  assert.equal(at(45),simple);assert.equal(at(28),full)
})
