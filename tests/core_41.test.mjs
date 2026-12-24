// CORE_41 • Three keeps the vertex format a mesh was first drawn with. A person who gets a used mesh must bring the same one.
import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {PerspectiveCamera} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
after(()=>server.close())
const P=await server.ssrLoadModule('/src/pedestrians.ts'),M=await server.ssrLoadModule('/src/residents/model.ts')
const file=readFileSync('src/residents/residents.bin'),data=M.parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
const format=g=>JSON.stringify(Object.entries(g.attributes).map(([n,a])=>[n,a.array.constructor.name,a.itemSize,a.normalized]).sort())

test('every mesh keeps the format it was first drawn with, and the used ones go round',t=>{
  const c=P.pedestrians({west:true,market:true,data,keep:{make:140,drop:170}});t.after(()=>c.dispose())
  const first=new Map(),kinds=new Set();let again=0,most=0
  for(let tour=0;tour<3;tour++)for(const [x,z] of [[0,35],[-176,-300],[8,-250],[150,-60],[-57,-230],[-120,-184]]){
    const cam=new PerspectiveCamera(60,16/9,.1,900);cam.position.set(x,1.7,z);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
    for(let k=0;k<200;k++)c.update(0,{x,z},cam)
    const now=c.meshes.filter(Boolean);most=Math.max(most,now.length)
    for(const m of now){
      const f=format(m.geometry);kinds.add(f)
      if(!first.has(m))first.set(m,f)
      else{again++;assert.equal(f,first.get(m))}
    }
  }
  assert.ok(kinds.size>1,'the people of the test all have one format')
  assert.ok(again>50,`${again} used again`)
  assert.ok(first.size<=most*kinds.size,`${first.size} meshes for ${most} people`)
})
