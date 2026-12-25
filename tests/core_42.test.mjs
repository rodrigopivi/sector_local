// CORE_42. The pictures of the residents are decoded beside the game and handed over one by one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {loadAtlas,handOver}=await vite.ssrLoadModule('/src/residents/atlas.ts')
await vite.close()
class Bitmap{width=8;height=8;closed=0;close(){this.closed++}}
function stub(t,values){
  const old=Object.fromEntries(Object.keys(values).map(k=>[k,globalThis[k]]))
  Object.assign(globalThis,values)
  t.after(()=>Object.assign(globalThis,old))
}

test('a picture is made from the file, upright for both renderers and with its colours untouched',async t=>{
  const asked=[],blob={},signal=new AbortController().signal
  stub(t,{ImageBitmap:Bitmap,fetch:async(...a)=>{asked.push(a);return {ok:true,blob:async()=>blob}},createImageBitmap:async(...a)=>{asked.push(a);return new Bitmap()}})
  const map=await loadAtlas('faces.webp',signal)
  assert.deepEqual(asked[0],['faces.webp',{signal}])
  assert.equal(asked[1][0],blob)
  assert.deepEqual(asked[1][1],{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  // Turned over once, in the bitmap. Three must not do it again.
  assert.deepEqual([map.flipY,map.colorSpace,map.anisotropy,map.version],[false,'srgb',4,1])
})
test('a missing picture is an error, so nobody appears without a face',async t=>{
  stub(t,{fetch:async()=>({ok:false,status:404})})
  await assert.rejects(loadAtlas('faces.webp'),/404/)
})
test('the copy in ordinary memory is freed after the graphics chip has the picture',t=>{
  stub(t,{ImageBitmap:Bitmap})
  const image=new Bitmap(),seen=[]
  handOver({initTexture:map=>seen.push(map.image.closed)},{image})
  assert.deepEqual(seen,[0])
  assert.equal(image.closed,1)
  // An image element has nothing to free.
  handOver({initTexture(){}},{image:{}})
})
