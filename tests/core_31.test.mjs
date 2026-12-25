import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from '../tools/chrome.mjs'
import {createServer} from 'vite'

// CORE_31: two objects that share a WebGL 2 program. The second must wait for
// the first one's preparation, and that wait must always end.
const page='/core31.js',source=`
import * as THREE from 'three/webgpu'
import {createRenderer,prepareDraws,shareWaits} from '/src/renderer.ts'
window.kit={THREE,createRenderer,prepareDraws,shareWaits}
`
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:[],include:['three/webgpu']},cacheDir:'qa-output/CORE_31/cache-'+process.pid,logLevel:'error',plugins:[{
  name:'core31',resolveId:id=>id===page?id:undefined,load:id=>id===page?source:undefined,
  configureServer(s){s.middlewares.use('/core31.html',(_,res)=>{res.setHeader('content-type','text/html');res.end(`<canvas width=64 height=64></canvas><script type=module src=${page}></script>`)})},
}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
test.after(async()=>{await browser.close();await server.close()})

/** A page whose programs report "not finished" for slow ms after linking. */
async function open(slow){
  const p=await (await browser.newContext()).newPage(),errors=[]
  p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(slow=>{
    Object.defineProperty(navigator,'gpu',{value:undefined})
    window.slow=slow
    const P=WebGL2RenderingContext.prototype,linked=new WeakMap(),link=P.linkProgram,get=P.getProgramParameter
    P.linkProgram=function(p){linked.set(p,performance.now());return link.call(this,p)}
    P.getProgramParameter=function(p,k){return k===0x91B1 && !this.isContextLost() && performance.now()-linked.get(p)<window.slow?false:get.call(this,p,k)}
    /** Two boxes with their own materials and one shader, prepared one after the other. */
    window.pair=async(ours,between=()=>{})=>{
      const {THREE,createRenderer,prepareDraws}=window.kit
      let renderer
      if(ours)renderer=await createRenderer(document.querySelector('canvas'))
      else{renderer=new THREE.WebGPURenderer({canvas:document.querySelector('canvas'),forceWebGL:true});await renderer.init()}
      const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),light=new THREE.DirectionalLight()
      camera.position.z=4;scene.add(light)
      const box=c=>{const m=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:c}));scene.add(m);m.visible=false;return m}
      const a=box(0xff0000),b=box(0x00ff00),took=[],t0=performance.now()
      const prepare=(m,i)=>{m.visible=true;const work=prepareDraws(renderer,scene,camera,null,[m]);m.visible=false;return work.then(()=>{took[i]=performance.now()-t0})}
      const first=prepare(a,0),second=prepare(b,1)
      between({renderer,a,b,scene})
      const result=await Promise.race([Promise.all([first,second]).then(()=>'both'),new Promise(r=>setTimeout(r,15000,'hung'))])
      return {result,took,renderer,scene,camera,a,b,backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'}
    }
  },slow)
  await p.goto(server.resolvedUrls.local[0]+'core31.html')
  await p.waitForFunction(()=>window.kit)
  return {p,errors,close:()=>p.context().close()}
}
const parallel=p=>p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2').getExtension('KHR_parallel_shader_compile'))

test('Three alone reports the second object ready at once, and ours waits with the first',async()=>{
  const {p,errors,close}=await open(1200)
  assert.ok(await parallel(p),'this browser prepares programs in parallel')
  const early=await p.evaluate(async()=>{const {result,took,backend}=await pair(false);return {result,took,backend}})
  assert.deepEqual([early.backend,early.result],['WebGL 2','both'])
  assert.ok(early.took[0]>=1100 && early.took[1]<400,'the early return: '+early.took)
  await close()
  const next=await open(1200),both=await next.p.evaluate(async()=>{
    const {result,took,backend,renderer,scene,camera,b}=await pair(true)
    // Draw the second one straight away, as the game does.
    b.visible=true;renderer.render(scene,camera)
    const {gl}=renderer.backend
    return {result,took,backend,error:gl.getError()}
  })
  assert.deepEqual([both.backend,both.result,both.error],['WebGL 2','both',0])
  assert.ok(both.took.every(ms=>ms>=1100 && ms<4000),'both wait: '+both.took)
  assert.deepEqual([...errors,...next.errors].filter(e=>/uniform buffer|INVALID/.test(e)),[])
  await next.close()
})
test('drawing on an early return is the CORE_30 error',async()=>{
  const {p,errors,close}=await open(1200)
  const drawn=await p.evaluate(async()=>{
    let shown
    const real=await pair(false,({renderer,scene,b})=>{
      // One frame later the second object believes it is ready.
      shown=new Promise(r=>requestAnimationFrame(()=>{b.visible=true;const c=new window.kit.THREE.PerspectiveCamera();c.position.z=4;renderer.render(scene,c);r(renderer.backend.gl.getError())}))
    })
    return [real.result,await shown]
  })
  assert.equal(drawn[0],'both')
  assert.equal(drawn[1],0x502,'GL_INVALID_OPERATION')
  assert.ok(errors.some(e=>/uniform buffer that is too small/.test(e)),errors.join())
  await close()
})
test('a lost context, a disposed owner and a disposed waiter all let go',async()=>{
  for(const event of ['lost','owner','waiter']){
    const {p,close}=await open(1500)
    const out=await p.evaluate(async event=>{
      const {result,took,renderer,scene,camera,b}=await pair(true,({renderer,a,b})=>setTimeout(()=>{
        if(event==='lost')renderer.backend.gl.getExtension('WEBGL_lose_context').loseContext()
        else{const m=event==='owner'?a:b;m.removeFromParent();m.geometry.dispose();m.material.dispose()}
      },200))
      let error=0
      if(event==='owner'){b.visible=true;renderer.render(scene,camera);error=renderer.backend.gl.getError()}
      return {result,took,error}
    },event)
    assert.equal(out.result,'both',event+' hangs')
    assert.ok(out.took.every(ms=>ms<4000),event+' '+out.took)
    assert.equal(out.error,0,event+': the one that stays draws without an error')
    await close()
  }
})

const {shareWaits}=await server.ssrLoadModule('/src/renderer.ts')
/** Three's part of the contract: a new pipeline adds a promise, a cached one does not. */
function fake(start,backend={}){
  const cache=new Map()
  return {backend,_pipelines:{getForRender(object,promises=null){
    let pipeline=cache.get(object.key)
    if(!pipeline){cache.set(object.key,pipeline={});promises?.push(start(object))}
    return pipeline
  }}}
}
const wait=(renderer,key)=>{const promises=[];renderer._pipelines.getForRender({key},promises);return promises}
test('a preparation that breaks or never ends holds nobody for good',async()=>{
  const broken=fake(()=>Promise.reject(Error('link')))
  shareWaits(broken,50)
  const own=wait(broken,'a'),shared=wait(broken,'a')
  await assert.rejects(Promise.all(own),/link/)
  assert.equal(shared.length,1)
  await Promise.all(shared)
  const stuck=fake(()=>new Promise(()=>{}))
  shareWaits(stuck,50)
  wait(stuck,'a')
  const t=performance.now()
  await Promise.all(wait(stuck,'a'))
  assert.ok(performance.now()-t<1000)
  assert.deepEqual(wait(stuck,'a'),[],'and later objects go ahead as before')
})
test('only objects that share an unfinished program wait, and never twice',async()=>{
  let finish
  const r=fake(o=>o.key==='slow'?new Promise(f=>{finish=f}):Promise.resolve())
  shareWaits(r)
  wait(r,'slow')
  assert.equal(wait(r,'quick').length,1)
  const promises=[]
  for(let i=0;i<3;i++)r._pipelines.getForRender({key:'slow'},promises)
  assert.equal(promises.length,1)
  // An ordinary draw passes no list and is never delayed.
  assert.ok(r._pipelines.getForRender({key:'slow'}))
  finish();await Promise.all(promises)
  assert.deepEqual(wait(r,'slow'),[])
})
test('WebGPU is left as it was',()=>{
  const r=fake(()=>Promise.resolve(),{isWebGPUBackend:true}),before=r._pipelines.getForRender
  shareWaits(r)
  assert.equal(r._pipelines.getForRender,before)
})

test('the greeter starts his day while his shaders are still being prepared',async()=>{
  const {readFileSync}=await import('node:fs'),vite=await (await import('vite')).createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/CORE_31/cache-visitor-'+process.pid,logLevel:'error'})
  const load=path=>vite.ssrLoadModule(path),old=globalThis.fetch
  const T=await load('three/webgpu'),P=await load('/src/pedestrians.ts'),V=await load('/src/cities/arequipa/visitor.ts'),M=await load('/src/residents/model.ts')
  await vite.close()
  const read=path=>new Uint8Array(readFileSync(new URL('../'+path,import.meta.url))).buffer
  globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>read('content/fixtures/gen41/'+String(url).split('?')[0].split('/').pop())})
  try{
    const sim=P.crowdSimulation({west:false,market:false}),group=new T.Group(),camera=new T.PerspectiveCamera(60,1.6,.1,400),player={x:0,y:.055,z:35}
    const crowd={...sim,root:group,meshes:[{material:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]}]}
    camera.position.set(0,1.8,39);camera.updateMatrixWorld()
    let finish
    const visit=await V.mountVisitors({scene:new T.Scene(),camera,crowd,data:M.parse(read('src/residents/residents.bin')),reduced:()=>false,compile:()=>new Promise(r=>{finish=r}),obstacles:()=>[]},V.members.slice(0,1))
    const one=visit.list[0],tick=n=>{for(let i=0;i<n;i++){sim.update(1/60,player);visit.update(1/60,player)}}
    tick(200)
    assert.ok(one.shown && sim.guests.length===1,'present')
    assert.equal(one.actor.root.visible,false)
    finish();await new Promise(r=>setTimeout(r))
    tick(1)
    assert.equal(one.actor.root.visible,true)
    await visit.dispose()
  }finally{globalThis.fetch=old}
})
