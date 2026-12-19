import test from 'node:test'
import assert from 'node:assert/strict'
import {spatial} from '../src/ambience.ts'
import {createServer} from 'vite'
import {Mesh,MeshStandardNodeMaterial,Scene,Texture} from 'three/webgpu'

test('turning reverses source direction while distance alone sets level',()=>{
  const ear={x:1,z:5,rightX:1,rightZ:0,inside:false,rain:0}
  const east={x:17,z:5}
  const a=spatial(ear,east,16),b=spatial({...ear,rightX:-1},east,16)
  assert.ok(a.pan>0 && a.pan===-b.pan)
  assert.equal(a.level,.5)
  assert.equal(a.level,b.level)
  assert.deepEqual(spatial(ear,ear,16),{pan:0,level:1})
  assert.ok(spatial(ear,{x:100,z:5},16).level<.03)
})

test('rain sound follows the active shower and the shelter mask',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain}=await server.ssrLoadModule('/src/rain.ts')
  const {cathedral}=await server.ssrLoadModule('/src/traversal.ts')
  const slab=new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const weather=createRain(new Scene(),slab,new Mesh(undefined,slab),false)
  const inside=cathedral.world(0,-5)
  assert.equal(weather.audible(0,35),0)
  weather.enable(true,true)
  weather.animate(.1)
  const start=weather.audible(0,35)
  assert.ok(start>0 && start<.1)
  assert.ok(weather.audible(inside.x,inside.z)<start*.25)
  weather.enable(false)
  assert.equal(weather.audible(0,35),0)
})
