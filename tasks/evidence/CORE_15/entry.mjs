import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gl']=process.argv.slice(2)
const dir='tasks/evidence/CORE_15/views/'
mkdirSync(dir,{recursive:true})
// Prebundle the engine with its addons in one pass so the shadow
// node and renderer share the same Three.js shader stack.
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}
const plugins=[{name:'capture-pipelines',enforce:'pre',transform(code,id){
 if(id.endsWith('/src/plaza.ts') && tag.startsWith('probe-spawn')){
   if(tag.endsWith('off'))return code.replace('of barriers.children','of []')
   return code.replace('await compile([rail])',`
      const start=performance.now()
      await compile([rail])
      window.rails.push([start,performance.now()-start])`)
 }
 if(id.endsWith('/src/main.ts'))return code.replace("  document.body.classList.add('plaza')",`
  window.links=[]
  const render=renderer.renderObject
  renderer.renderObject=function(m,...args){
    if(!window.cost)return render.call(this,m,...args)
    const t=performance.now()
    const result=render.call(this,m,...args)
    const dt=performance.now()-t
    const key=[m.name||m.type,m.parent?.name,m.parent?.parent?.name].join('/')
    const item=window.cost[key]??={n:0,ms:0}
    item.n++
    item.ms+=dt
    return result
  }
  const b=renderer.backend,create=b.createRenderPipeline
  b.createRenderPipeline=function(ro,...rest){
    const m=ro.object,desc=[]
    for(let o=m;o;o=o.parent)desc.push(o.name||o.type)
    window.links.push([desc.join('/'),m.geometry?.attributes.position?.count,ro.material?.name])
    return create.call(this,ro,...rest)
  }
  document.body.classList.add('plaza')`)
}}]
const dev=await createServer({plugins,root,optimizeDeps,cacheDir:resolve('qa-output/CORE_15/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
  for(let iteration=0;iteration<(tag.startsWith('probe')?1:3);iteration++){
    const p=await browser.newPage({viewport:{width:960,height:600}})
    await p.addInitScript(fallback=>{
      if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
      const logError=console.error
      console.error=(...args)=>{
        if(String(args[0]).includes('No stack defined'))logError(new Error().stack)
        logError(...args)
      }
      let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
      let draws=0
      for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
        if(!proto)continue
        for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
          const fn=proto[key];if(fn)proto[key]=function(...a){draws++;return fn.apply(this,a)}
        }
      }
      const raf=window.requestAnimationFrame.bind(window)
      window.qaFrames=[]
      window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now(),b=draws;cb(t);if(draws>b){window.qaFrames.push([t,draws-b,performance.now()-s]);if(window.cost){window.first=window.cost;window.cost=null}}})
    },backend==='gl')
    const errors=[]
    p.on('pageerror',e=>{errors.push(String(e));console.error(String(e).slice(0,300))})
    p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,1000));console.log(m.text().slice(0,500))}})
    await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
    await p.waitForFunction(()=>window.__camera && window.qaFrames.length>4,null,{timeout:120000})
    await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
    await p.evaluate(()=>{window.__residentsLive=true})
    await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
    const report={backend:await p.locator('canvas').getAttribute('data-backend')}
    {
      // A fresh page for each pair. Repeat in place with warm pipelines.
      await p.evaluate(async()=>{
        window.hook=(await import('/src/debug/hooks.ts')).walkHook()
        window.qaFrames=window.qaFrames.slice(-1)
        window.rails=[]
        window.start=performance.now()
        window.hook.place(0,35,0)
      })
      await p.waitForTimeout(5500)
      report.spawn=frameStats(await p.evaluate(()=>window.qaFrames))
      if(tag.startsWith('probe-spawn')){
        report.preparation=await p.evaluate(()=>({
          gaps:window.qaFrames.slice(1).map(([t],i)=>[t-window.start,t-window.qaFrames[i][0]]).filter(([,dt])=>dt>35),
          rails:window.rails.map(([t,ms])=>[t-window.start,ms])
        }))
      }
      for(const pass of ['cold','warm']){
        const samples={}
        for(const [label,x,z,dir] of [
          ['entry',76,-64.5,1],['rivero',301,-63.4,1],['peral',425,-63.1,1],
          ['colon',544,-62.4,1],['reverse',544,-62.4,-1],['west',192,-64.5,-1]
        ]){
          await p.evaluate(([x,z,d])=>{
            window.cost={};window.links=[];window.qaFrames=window.qaFrames.slice(-1)
            window.hook.place(x,z,-d*Math.PI/2)
          },[x,z,dir])
          await p.waitForTimeout(660)
          const frames=await p.evaluate(()=>window.qaFrames)
          samples[label]={first:await p.evaluate(()=>Object.entries(window.first).sort((a,b)=>b[1].ms-a[1].ms).slice(0,12)),programs:await p.evaluate(()=>window.links),...frameStats(frames),intervals:frames.slice(1).map((v,i)=>Math.round(10*(v[0]-frames[i][0]))/10)}
        }
        report[pass]=samples
        console.log(iteration,pass,Object.values(samples).map(s=>s.frameMaxMs))
      }
    }
    report.errors=errors
    writeFileSync(dir+tag+'-'+iteration+'.json',JSON.stringify(report,null,1)+'\n')
    await p.close()
    assert.deepEqual(errors,[])
    if(!tag.startsWith('probe')){
      assert.ok(report.cold.entry.frameMaxMs<100,'cold entry reached 100 ms')
      assert.ok(report.cold.reverse.frameMaxMs<100,'cold reversal reached 100 ms')
    }
  }
}finally{await browser.close();await dev.close()}
