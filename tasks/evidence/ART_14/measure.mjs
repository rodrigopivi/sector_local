// ART_14 cost and visual evidence (adapted from ART_13). From the repository root:
//   node tasks/evidence/ART_14/measure.mjs [base-sha]
// 1. Builds the base and this branch (qa-output/ART_14/evidence) and compares
//    matched headless production runs: WebGPU and WebGL 2 at Low and High,
//    plus emulated touch with reduced motion. 1280×720 (touch 844×390),
//    seeded Math.random, standing at the spawn then walking. Real draw calls
//    are counted per rendered frame by wrapping the GPU and WebGL entry points.
// 2. On the development server, frames residents up close with the dev-only
//    window.__camera and window.__residents and records an evacuation.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

const root=new URL('../../../',import.meta.url).pathname
const here=new URL('./',import.meta.url).pathname
const scratch=root+'qa-output/ART_14/evidence/'
const base=process.argv[2]??'6bc5ac4'
if(!/^[0-9a-f]{7,40}$/i.test(base))throw new Error('Expected a base commit SHA')
mkdirSync(here+'stills',{recursive:true})
function build(dir,out){
  const env={...process.env};delete env.NODE_ENV
  execFileSync(process.execPath,[root+'node_modules/vite/bin/vite.js','build','--outDir',out,'--emptyOutDir','--logLevel','error'],{cwd:dir,env,stdio:'pipe'})
}
const size=dir=>{let n=0;const walk=d=>{for(const f of readdirSync(d)){const p=d+'/'+f;statSync(p).isDirectory()?walk(p):n+=statSync(p).size}};walk(dir);return n}
const mainChunk=dir=>{const f=readdirSync(dir+'/assets').find(f=>/^index-.*\.js$/.test(f));return statSync(dir+'/assets/'+f).size}
// STAGE=pews retakes just the two current pew views without touching the base.
const pews=process.env.STAGE==='pews'
const devOnly=pews || process.env.STAGE==='dev'
if(pews)mkdirSync(scratch,{recursive:true})
if(!devOnly){
rmSync(scratch,{recursive:true,force:true});mkdirSync(scratch+'base-src',{recursive:true})
execFileSync('sh',['-c','git archive "$1" | tar -x -C "$2"','sh',base,scratch+'base-src'],{cwd:root})
symlinkSync(root+'node_modules',scratch+'base-src/node_modules')
build(scratch+'base-src',scratch+'base');build(root,scratch+'branch')
}
const result=devOnly?{runs:[]}:{base,branch:execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root}).toString().trim(),
  headless:true,note:'Headless Chrome with SwiftShader allowed on the development Mac. Not a physical hardware measurement.',
  bytes:{base:{total:size(scratch+'base'),mainJs:mainChunk(scratch+'base')},branch:{total:size(scratch+'branch'),mainJs:mainChunk(scratch+'branch')}},runs:[]}

function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let seed=48
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      if(fn)proto[key]=function(...args){draws++;return fn.apply(this,args)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.framesDrawn=[]
  window.requestAnimationFrame=cb=>raf(time=>{
    const start=performance.now(),before=draws
    cb(time)
    if(draws>before)window.framesDrawn.push({time,draws:draws-before,cpu:performance.now()-start})
  })
}
const median=v=>v.toSorted((a,b)=>a-b)[Math.floor(v.length/2)]
const p95=v=>v.toSorted((a,b)=>a-b)[Math.ceil(.95*v.length)-1]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const configs=[['WebGPU','low',false,false],['WebGPU','high',false,false],['WebGL 2','low',true,false],['WebGL 2','high',true,false],['Touch WebGL 2','low',true,true]]
try{
  for(const variant of devOnly?[]:['base','branch']){
    const server=await preview({root,logLevel:'silent',build:{outDir:scratch+variant},preview:{host:'127.0.0.1',port:0}})
    const url='http://127.0.0.1:'+server.httpServer.address().port+'/'
    for(const [label,quality,fallback,touch] of configs){
      const page=await browser.newPage(touch?{viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:720},deviceScaleFactor:1})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.addInitScript(instrument,fallback)
      await page.goto(url+'?play&walkAudit&quality='+quality)
      await page.waitForSelector('canvas[data-paving="high"],canvas[data-paving="low"]',{timeout:120000})
      if(variant==='branch')await page.waitForSelector('canvas[data-residents="ready"]',{timeout:90000})
      await page.waitForTimeout(2500)
      const run={variant,config:label,renderer:await page.locator('canvas').getAttribute('data-backend'),quality,touch,phases:{}}
      for(const phase of ['standing','walking']){
        if(phase==='walking')await page.keyboard.down('w')
        await page.evaluate(()=>{window.framesDrawn=[]})
        await page.waitForFunction(()=>window.framesDrawn.length>=90,null,{timeout:90000})
        const frames=await page.evaluate(()=>window.framesDrawn.slice(0,90))
        if(phase==='walking')await page.keyboard.up('w')
        const gaps=frames.slice(1).map((f,i)=>f.time-frames[i].time)
        run.phases[phase]={draws:median(frames.map(f=>f.draws)),cpuMedianMs:+median(frames.map(f=>f.cpu)).toFixed(2),
          cpuP95Ms:+p95(frames.map(f=>f.cpu)).toFixed(2),frameMedianMs:+median(gaps).toFixed(2),frameP95Ms:+p95(gaps).toFixed(2)}
      }
      run.transfer=await page.evaluate(()=>performance.getEntriesByType('resource').reduce((n,e)=>n+(e.transferSize||0),0))
      if(quality==='high')await page.screenshot({path:here+'stills/'+variant+'-'+(fallback?'webgl2':'webgpu')+'-spawn.jpg',type:'jpeg',quality:86})
      if(touch)await page.screenshot({path:here+'stills/'+variant+'-touch-spawn.jpg',type:'jpeg',quality:86})
      run.errors=errors
      result.runs.push(run)
      await page.close()
    }
    await server.close()
  }
  // Close framing on the development server (dev-only camera and residents globals).
  // vite preview set NODE_ENV=production in this process, so the dev stage runs
  // in a child process with a clean environment.
  if(!devOnly){
    await browser.close()
    const env={...process.env,STAGE:'dev'};delete env.NODE_ENV
    execFileSync(process.execPath,[new URL(import.meta.url).pathname],{cwd:root,env,stdio:'inherit'})
    const dev=JSON.parse(readFileSync(scratch+'dev.json','utf8'))
    Object.assign(result,{evacuation:dev.evacuation,restored:dev.restored})
    result.runs.push(...dev.runs)
    writeFileSync(here+'measure.json',JSON.stringify(result,null,2)+'\n')
    for(const r of result.runs)console.log(r.variant,r.config,r.quality??'',JSON.stringify(r.phases??{}),r.errors.length)
    console.log(JSON.stringify({bytes:result.bytes,evacuation:result.evacuation,restored:result.restored}))
    process.exit(0)
  }
  for(const [variant,devRoot] of [['base',scratch+'base-src/'],['branch',root]]){
  if(pews && variant!=='branch')continue
  const dev=await createServer({root:devRoot,configFile:devRoot+'vite.config.js',logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
  await dev.listen()
  for(const [label0,fallback] of [['webgpu',false],['webgl2',true]]){
    const name=variant+'-'+label0
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(instrument,fallback)
    await page.goto(dev.resolvedUrls.local[0])
    await page.waitForFunction(()=>window.__residents && window.__camera && window.__residents.ready!==false && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:120000})
    // Keep the tour lively for close-ups (development-only switch, see src/main.ts).
    await page.evaluate(()=>{window.__residentsLive=true})
    await page.waitForTimeout(3000)
    // The ART_10 framings, for direct before and after comparison, plus face close-ups.
    const shots=[['bench','sit',0,3.4,1.25,.35],['walker','walk',1,6,1.5,.7],['walker-side','walk',3,6,1.1,Math.PI/2],
      ['browser','browse',1,3.6,1.5,2.6],['nave','pray',0,3.2,1.65,.45],['nave-pews','sit',-1,6,2.2,.9],
      ['face-hat','sit',4,1.7,1.25,.25],['face-long','sit',0,1.6,1.25,.15],['face-walker','walk',3,2.4,1.6,.25],['back-bun','walk',4,2.2,1.9,3.3]]
    for(const [label,role,nth,dist,h,ang] of shots){
      if(pews && label!=='nave-pews')continue
      await page.evaluate(([role,nth,dist,h,ang])=>{
        const people=window.__residents.people.filter(p=>p.role===role)
        const p=nth===-1?people.filter(p=>p.y>.3).at(-1):people[nth]
        const c=window.__camera,a=p.yaw+ang
        const t=dist<=2.5?(p.role==='sit'||p.role==='pray'?1.2:1.5):1
        c.position.set(p.x-Math.sin(a)*dist,p.y+h,p.z-Math.cos(a)*dist);c.lookAt(p.x,p.y+t,p.z);c.fov=dist<=2.5?26:40;c.updateProjectionMatrix()
      },[role,nth,dist,h,ang])
      await page.waitForTimeout(600)
      await page.screenshot({path:here+'stills/'+name+'-'+label+'.jpg',type:'jpeg',quality:86})
    }
    if(pews){
      await page.close()
      if(errors.length)throw new Error(errors.join('\n'))
      continue
    }
    // A wide view of the plaza, then the evacuation from the same view.
    await page.evaluate(()=>{const c=window.__camera;c.position.set(26,7,30);c.lookAt(0,1,0);c.fov=55;c.updateProjectionMatrix()})
    await page.waitForTimeout(800)
    await page.screenshot({path:here+'stills/'+name+'-plaza.jpg',type:'jpeg',quality:86})
    // The guided tour without the switch: residents settle and hold.
    await page.evaluate(()=>{window.__residentsLive=false})
    await page.waitForTimeout(2500)
    await page.screenshot({path:here+'stills/'+name+'-plaza-tour.jpg',type:'jpeg',quality:86})
    await page.evaluate(()=>{window.__residentsLive=true})
    if(name==='branch-webgpu'){
      await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new CustomEvent('evacuate')))
      for(const s of [1,4,13]){
        await page.waitForTimeout(s===1?1000:s===4?3000:9000)
        await page.screenshot({path:here+'stills/evacuate-'+s+'s.jpg',type:'jpeg',quality:86})
      }
      result.evacuation=await page.evaluate(()=>({cleared:window.__residents.cleared,present:window.__residents.people.filter(p=>!p.gone).length}))
      await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new CustomEvent('residents-return')))
      await page.waitForTimeout(800)
      result.restored=await page.evaluate(()=>window.__residents.people.filter(p=>!p.gone).length)
    }
    result.runs.push({variant:'dev-stills',config:name,errors})
    await page.close()
  }
  await dev.close()
  }
}finally{await browser.close().catch(()=>{})}
if(!pews)writeFileSync(scratch+'dev.json',JSON.stringify(result,null,2)+'\n')
