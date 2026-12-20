// Mercaderes matched views.
//   node tasks/evidence/ENV_57/views.mjs <tag> <root> <gpu|gl>
// Clear morning (0), dusk (2) and rainy night (4), 960 × 600, seed 33, low texture mode,
// headless Chrome, its own Vite cache. Records median draws and frame
// intervals over 400 ms at each pose.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/ENV_57/views/'
mkdirSync(dir,{recursive:true})
// Prebundle the engine with its addons in one pass so the shadow
// node and renderer share the same Three.js shader stack.
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}
const dev=await createServer({root,optimizeDeps,cacheDir:resolve('qa-output/ENV_57/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const {mercaderes}=await dev.ssrLoadModule('/src/mercaderes/layout.ts')
const map=mercaderes(),poses={}
for(const p of map.stage('full',.32).poses){
  poses[Math.round(p.m)+(p.dx>0?'east':'west')]=[p.x,p.y,p.z,p.x+p.dx*30,p.y+1,p.z+p.dz*30,68]
}
for(const [key,x] of [['bench',104],['shop',242],['trees',349],['east',501]]){
  const z=map.section(x).z
  poses[key]=[x-5,1.59,z+1,x,1.45,z-3.3,65]
}
if(tag.startsWith('verify')){
  const z=map.section(347).z
  poses.queue=[348,1.59,z+.3,347,1.4,z-5,70]
  for(const key of Object.keys(poses))if(!['queue','bench','15west','trees','480west'].includes(key))delete poses[key]
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
  const trace=tag.startsWith('trace')
  for(let iteration=0;iteration<(trace?3:1);iteration++){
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
      window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now(),b=draws;cb(t);if(draws>b)window.qaFrames.push([t,draws-b,performance.now()-s])})
    },backend==='gl')
    const errors=[]
    p.on('pageerror',e=>{errors.push(String(e));console.error(String(e).slice(0,300))})
    p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,1000));console.log(m.text().slice(0,500))}})
    await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
    await p.waitForFunction(()=>window.__camera && window.qaFrames.length>4,null,{timeout:120000})
    await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
    await p.evaluate(()=>{window.__residentsLive=true})
    await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
    const report={backend:await p.locator('canvas').getAttribute('data-backend'),poses}
    const profile=tag.startsWith('profile')
    if(profile){
      const cdp=await p.context().newCDPSession(p)
      await cdp.send('Profiler.enable')
      await p.evaluate(async()=>{
        window.hook=(await import('/src/debug/hooks.ts')).walkHook()
        window.hook.place(0,35,0)
      })
      await p.waitForTimeout(5500)
      const last=tag.includes('colon')?544:175
      for(const [label,x,z,d] of [['entry',76,-64.5,1],['end',last,-62.4,1],['reverse',last,-62.4,-1],['warm',last,-62.4,1]]){
        await cdp.send('Profiler.start')
        await p.evaluate(([x,z,d])=>{
          window.qaFrames=window.qaFrames.slice(-1)
          window.hook.place(x,z,-d*Math.PI/2)
        },[x,z,d])
        await p.waitForTimeout(700)
        const {profile}=await cdp.send('Profiler.stop')
        const calls={}
        for(const {callFrame,hitCount} of profile.nodes){
          const fn=callFrame.functionName||'anonymous'
          calls[fn]=(calls[fn]??0)+hitCount
        }
        const top=Object.entries(calls).sort((a,b)=>b[1]-a[1]).slice(0,20)
        report[label]={...frameStats(await p.evaluate(()=>window.qaFrames)),top}
        console.log(label,report[label].frameMaxMs,JSON.stringify(top.slice(0,8)))
      }
    }
    if(tag.startsWith('walk')){
      await p.evaluate(async()=>{
        window.hook=(await import('/src/debug/hooks.ts')).walkHook()
        window.hook.place(0,35,0)
      })
      await p.waitForTimeout(5500)
      for(const direction of [1,-1]){
        await p.evaluate(()=>{window.qaFrames=window.qaFrames.slice(-1)})
        await p.evaluate(d=>window.hook.place(d===1?160:201,-64.5,-d*Math.PI/2),direction)
        await p.waitForTimeout(650)
        report['place'+direction]=frameStats(await p.evaluate(()=>window.qaFrames))
        await p.evaluate(()=>{window.qaFrames=[]})
        await p.keyboard.down('Shift')
        await p.keyboard.down('w')
        await p.waitForFunction(d=>d===1?window.hook.player.feet.x>200:window.hook.player.feet.x<161,direction,{timeout:20000})
        await p.keyboard.up('w')
        await p.keyboard.up('Shift')
        const [frames,feet]=await p.evaluate(()=>[window.qaFrames,window.hook.player.feet])
        report['leg'+direction]={...frameStats(frames),feet}
      }
    }
    if(trace){
      // A fresh page for each pair. Repeat in place with warm pipelines.
      await p.evaluate(async()=>{
        window.hook=(await import('/src/debug/hooks.ts')).walkHook()
        window.hook.place(0,35,0)
      })
      await p.waitForTimeout(5500)
      for(const pass of ['cold','warm']){
        const samples={}
        for(const [label,x,z,dir] of [
          ['entry',76,-64.5,1],['rivero',301,-63.4,1],['peral',425,-63.1,1],
          ['colon',544,-62.4,1],['reverse',544,-62.4,-1],['west',192,-64.5,-1]
        ]){
          await p.evaluate(([x,z,d])=>{
            window.qaFrames=window.qaFrames.slice(-1)
            window.hook.place(x,z,-d*Math.PI/2)
          },[x,z,dir])
          await p.waitForTimeout(660)
          const frames=await p.evaluate(()=>window.qaFrames)
          samples[label]={...frameStats(frames),intervals:frames.slice(1).map((v,i)=>Math.round(10*(v[0]-frames[i][0]))/10)}
        }
        report[pass]=samples
        console.log(iteration,pass,Object.values(samples).map(s=>s.frameMaxMs))
      }
    }
    for(const phase of profile||trace||tag.startsWith('walk')?[]:[0,2,4]){
      await p.locator('.lighting button').nth(phase).click({force:true})
      await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
      if(phase===4){
        await p.evaluate(()=>{window.qaFrames=[]})
        await p.locator('.weather').click({force:true})
        await p.waitForSelector('.weather[aria-pressed=true]',{timeout:60000})
        await p.waitForTimeout(2500)
        report.rain=frameStats(await p.evaluate(()=>window.qaFrames))
      }
      for(const [name,v] of Object.entries(poses)){
        await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3,6));c.fov=v[6];c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},v)
        await p.waitForTimeout(230)
        await p.evaluate(()=>{window.qaFrames=[]})
        await p.waitForTimeout(400)
        const key=phase+'-'+name
        const counters=await p.evaluate(()=>window.__aqpDebug.perf())
        report[key]={...frameStats(await p.evaluate(()=>window.qaFrames)),triangles:counters.triangles}
        await p.screenshot({path:`${dir}${tag}-${key}.jpg`,quality:73})
        console.log(tag,key,report[key].drawsMedian,report[key].frameMedianMs)
      }
    }
    report.errors=errors
    writeFileSync(dir+tag+(trace?'-'+iteration:'')+'.json',JSON.stringify(report,null,1)+'\n')
    await p.close()
  }
}finally{await browser.close();await dev.close()}
