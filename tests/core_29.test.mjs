import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {UniformArrayNode} from 'three/webgpu'
import {gradualDraws} from '../src/gradualDraws.ts'
import {shadowHold} from '../src/shadowHold.ts'

// Enough of Three's renderer to see which objects are drawn, and when.
function setup({cost=5,gpu=true}={}){
  const log=[],items=new Map(),state=new Map(),scene={},view={},shadow={},other={}
  let clock=0
  const renderer={
    _compilationPromises:null,_currentRenderContext:{},
    _objects:{get(o,m,s,camera){const k=o.name+(camera===view?'v':'s');if(!items.has(k))items.set(k,{pipeline:null});return items.get(k)}},
    _renderObjectDirect(o,m,s,camera){log.push(o.name);this._objects.get(o,m,s,camera).pipeline??={}},
    _createObjectPipeline(o,m,s,camera){assert.ok(Array.isArray(this._compilationPromises));clock+=cost;log.push('build '+o.name);const item=this._objects.get(o,m,s,camera);item.pipeline={};state.set(item.pipeline,gpu?{}:{programGPU:{},fragmentShader:{}})},
    backend:{isWebGPUBackend:gpu,get:p=>state.get(p)??{}},
  }
  const gradual=gradualDraws(renderer,scene,c=>c===view?-1:c===shadow?0:undefined,()=>clock)
  return {gradual,view,shadow,other,scene,
    draw(names,{camera=view,from=scene}={}){for(const o of names)renderer._handleObjectFunction(o,{},from,camera,{},null,null,undefined)},
    finish(){for(const [p,d] of state){if(gpu)d.pipeline={};else state.set(p,{programGPU:{}})}},take:()=>log.splice(0)}
}
const [a,b,c]=['a','b','c'].map(name=>({name}))

for(const gpu of [true,false])test(`new objects are built a few per frame and drawn when ready, ${gpu?'WebGPU':'WebGL 2'}`,()=>{
  const g=setup({gpu})
  g.gradual.frame(false);g.draw([a]);assert.deepEqual(g.take(),['a'])
  g.gradual.frame(true);g.draw([a,b,c,{name:'d'}])
  assert.deepEqual(g.take(),['a','build b','build c'],'the budget ends after two')
  assert.deepEqual([...g.gradual.missing],[-1])
  g.gradual.frame(true);g.draw([a,b,c]);assert.deepEqual(g.take(),['a'],'nothing is drawn before the driver is done')
  g.finish();g.gradual.frame(true);g.draw([a,b,c]);assert.deepEqual(g.take(),['a','b','c'])
  assert.equal(g.gradual.missing.size,0)
})

test('an expensive object still gets built, one per frame',()=>{
  const g=setup({cost:50})
  g.gradual.frame(true);g.draw([a,b]);g.gradual.frame(true);g.draw([a,b])
  assert.deepEqual(g.take(),['build a','build b'])
})

test('views are told apart, and others are never held back',()=>{
  const g=setup()
  g.gradual.frame(false);g.draw([a])
  g.gradual.frame(true);g.draw([a],{camera:g.shadow});g.draw([b],{camera:g.other});g.draw([c],{from:{}})
  assert.deepEqual(g.take(),['a','build a','b','c']);assert.deepEqual([...g.gradual.missing],[0])
})

test('a driver that never answers does not hide an object for good',()=>{
  const g=setup();let frames=0
  while(frames<500&&!g.take().includes('a')){g.gradual.frame(true);g.draw([a]);frames++}
  assert.ok(frames>60&&frames<200,String(frames))
})

test('a layer that lacks an object is drawn again, also at rest',()=>{
  const h=shadowHold(),box={x0:0,x1:1,y0:0,y1:1,z0:0,z1:1},cover={x:.5,y:.5,half:9,top:200,depth:400}
  for(const i of [0,1,2])h.drawn(i,cover)
  assert.deepEqual(h.pick(false,[box,box,box]),[])
  h.forget(2);assert.deepEqual(h.pick(false,[box,box,box]),[2])
})

test('a uniform array keeps its values when another material is built',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},appType:'custom',logLevel:'error'})
  try{await server.ssrLoadModule('/src/lighting.ts')}finally{await server.close()}
  const node=new UniformArrayNode([1,2,3],'float')
  node.setup({getTypeLength:()=>4,getNodeProperties:()=>({}),getDataFromNode:()=>({})})
  assert.deepEqual([...node.value].filter((_,i)=>i%4===0),[1,2,3])
})
