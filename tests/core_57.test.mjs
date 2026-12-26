import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MeshBasicMaterial,Object3D,PerspectiveCamera} from 'three/webgpu'
import {createServer} from 'vite'

// CORE_57: the lists of house parts change in one step before a picture, never while Three draws it.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {chooseParts,cube,far,houseParts,ways}=await server.ssrLoadModule('/src/houseParts.ts')
await server.close()

const simple={position:[0,0,0,1,0,0,1,1,0],normal:[0,0,1,0,0,1,0,0,1],index:[0,1,2]},part={...cube,simple}
const street=z=>{const k=houseParts();for(const x of [0,40]){k.place(part,x,0,z,0,1,1,1,1,1,1,1,255,ways.form);k.lift(0)}return k.mesh(new MeshBasicMaterial())}
const eye=(x,z)=>{const c=new PerspectiveCamera();c.position.set(x,0,z);c.updateMatrixWorld();return c}

test('one step before the picture brings every street up to date, and drawing changes none',()=>{
  const streets=[street(0),street(600)],lists=streets.map(m=>m.geometry.attributes.partIndex),state=()=>streets.map((m,i)=>[m.geometry.instanceCount,lists[i].version])
  chooseParts(eye(0,-600));const away=state()
  chooseParts(eye(0,0));const near=state()
  assert.ok(near[0][1]>away[0][1],'the near street has a new list')
  assert.deepEqual(near[1],away[1],'the other one stays')
  // Nothing hangs on the drawing of a mesh, where a new list would come too late.
  for(const m of streets)assert.equal(m.onBeforeRender,Object3D.prototype.onBeforeRender)
  chooseParts(eye(0,0));assert.deepEqual(state(),near,'the same place writes nothing')
  // The whole list is sent, however many changes came before.
  chooseParts(eye(0,far.near+5));chooseParts(eye(0,0))
  assert.deepEqual(lists[0].updateRanges,[{start:0,count:streets[0].geometry.instanceCount}])
})

test('the scene asks for it only for the camera of the player',()=>{
  const plaza=readFileSync(new URL('../src/plaza.ts',import.meta.url),'utf8')
  assert.match(plaza,/scene\.onBeforeRender=\(_renderer,_scene,from\)=>\{[^}]*if\(from===camera\)chooseParts\(camera\)/)
})
