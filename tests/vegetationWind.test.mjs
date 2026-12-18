import test from 'node:test'
import assert from 'node:assert/strict'
import {Texture} from 'three/webgpu'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {advanceWind,vegetation,turf}=await server.ssrLoadModule('/src/vegetation.ts')
await server.close()

test('wind ramps at the same rate at 30 and 60 Hz and holds through pause',()=>{
  for(const fps of [30,60]){
    advanceWind(0,true)
    for(let i=0;i<fps/2;i++)advanceWind(1/fps,false)
    const half=advanceWind(0,false).clone()
    assert.ok(Math.abs(half.x-.5)<1e-6 && Math.abs(half.y-.5)<1e-6)
    assert.ok(advanceWind(0,false).equals(half))
    for(let i=0;i<fps;i++)advanceWind(1/fps,false)
    assert.equal(advanceWind(0,false).y,1)
  }
})
test('reduced motion restores the rest pose and long gaps cannot skip a gust',()=>{
  advanceWind(.05,false)
  assert.deepEqual(advanceWind(.1,true).toArray(),[0,0])
  assert.deepEqual(advanceWind(60,false).toArray(),[.1,.1])
  for(let i=0;i<628;i++)advanceWind(.1,false)
  assert.ok(Math.abs(advanceWind(0,false).x-(62.9-20*Math.PI))<1e-8)
})
test('only leaf and palm surfaces bend and leaf cutouts keep their original map',()=>{
  const map=new Texture(),leaves=vegetation(map,.21),blades=vegetation(null,.36)
  assert.ok(leaves.positionNode && blades.positionNode)
  assert.equal(leaves.map,map)
  assert.equal(leaves.alphaTest,.34)
  assert.equal(blades.alphaTest,0)
  assert.equal(turf(map).positionNode,null)
})
