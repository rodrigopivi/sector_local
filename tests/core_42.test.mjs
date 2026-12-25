// CORE_42. The pictures of the residents are decoded beside the game and handed over one by one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arrive,gradualDraws} from '../src/gradualDraws.ts'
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

// People who arrive are drawn whole, on every device, and never with a half finished pipeline.
function stage(){
  const items=new Map(),state=new Map(),log=[],scene={},view={}
  const renderer={_compilationPromises:null,_currentRenderContext:{},
    _objects:{get(o,m){const k=o.name+m.name;if(!items.has(k))items.set(k,{pipeline:null});return items.get(k)}},
    _renderObjectDirect(o,m){const item=this._objects.get(o,m);if(item.pipeline&&!state.get(item.pipeline)?.pipeline)throw Error('unfinished '+o.name+m.name);item.pipeline??=done();log.push(o.name+m.name)},
    _createObjectPipeline(o,m){state.set(this._objects.get(o,m).pipeline={name:o.name+m.name},{})},
    backend:{isWebGPUBackend:true,get:p=>state.get(p)??{}}}
  const done=()=>{const p={};state.set(p,{pipeline:{}});return p}
  const gradual=gradualDraws(renderer,scene,c=>c===view?-1:undefined,()=>0)
  const root={name:'root',parent:scene},body={name:'body',parent:root},bag={name:'bag',parent:{parent:body}},wall={name:'wall',parent:scene}
  const face={name:' face'},cloth={name:' cloth'},parts=[[wall,cloth],[body,face],[body,cloth],[bag,cloth]]
  return {root,finish:name=>{for(const [p,d] of state)if(p.name===name)d.pipeline={}},
    frame(complete){gradual.frame(false,complete);for(const [o,m] of parts)renderer._handleObjectFunction(o,m,scene,view,{},null,null,undefined);return log.splice(0)}}
}
test('somebody who arrives is drawn whole, and nothing else is held back',async()=>{
  const s=stage(),end=arrive(s.root);let over=false
  assert.deepEqual(s.frame(),['wall cloth'])
  s.finish('body face');s.finish('body cloth');s.frame()
  assert.deepEqual(s.frame(),['wall cloth'],'the bag is still missing')
  void end().then(()=>{over=true})
  s.frame();await null;assert.equal(over,false,'not everybody is there yet')
  s.finish('bag cloth');s.frame()
  assert.deepEqual(s.frame(),['wall cloth','body face','body cloth','bag cloth'])
  s.frame();await null;assert.equal(over,true)
})
test('a complete redraw leaves nobody out',()=>{
  const s=stage();arrive(s.root)
  assert.deepEqual(s.frame(),['wall cloth'])
  for(const name of ['body face','body cloth','bag cloth'])s.finish(name)
  assert.deepEqual(s.frame(true),['wall cloth','body face','body cloth','bag cloth'])
  assert.deepEqual(s.frame(),['wall cloth','body face','body cloth','bag cloth'],'and they stay')
})
test('somebody who leaves before the first picture of them does no harm',async()=>{
  const {default:Nodes}=await import('three/src/renderers/common/nodes/Nodes.js')
  const waiting={isRenderObject:true},nodes=new Nodes({},{})
  assert.throws(()=>nodes.delete(waiting),/usedTimes/,'Three r180 alone fails, so the care is still needed')
  gradualDraws({_nodes:nodes,_objects:{},backend:{},_renderObjectDirect(){},_createObjectPipeline(){}},{},()=>-1)
  nodes.delete(waiting);assert.equal(nodes.has(waiting),false)
  const built={isRenderObject:true},state=nodes.get(built).nodeBuilderState={usedTimes:3}
  nodes.delete(built);assert.equal(state.usedTimes,2,'a finished one is counted as before')
})
