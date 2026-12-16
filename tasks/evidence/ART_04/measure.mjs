// ART_04 cost and visual evidence. From the repository root:
//   node tasks/evidence/ART_04/measure.mjs [base-sha]
// Builds the base and this branch in qa-output/ART_04/evidence, then compares
// matched headless runs: WebGPU and WebGL 2, quality Low and High, 1280×720,
// seeded Math.random, standing at the spawn facing the first flock and then
// walking into it. Counts real draw calls per rendered frame by wrapping the
// GPU and WebGL draw entry points, as tasks/evidence/CORE_03/measure.mjs does.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const root=new URL('../../../',import.meta.url).pathname
const here=new URL('./',import.meta.url).pathname
const scratch=root+'qa-output/ART_04/evidence/'
const base=process.argv[2]??'df5a8bb0d1'
if(!/^[0-9a-f]{7,40}$/i.test(base))throw new Error('Expected a base commit SHA')
mkdirSync(here+'stills',{recursive:true})
function build(dir,out){
  const env={...process.env};delete env.NODE_ENV
  execFileSync(process.execPath,[root+'node_modules/vite/bin/vite.js','build','--outDir',out,'--emptyOutDir','--logLevel','error'],{cwd:dir,env,stdio:'pipe'})
}
const size=dir=>{let n=0;const walk=d=>{for(const f of readdirSync(d)){const p=d+'/'+f;statSync(p).isDirectory()?walk(p):n+=statSync(p).size}};walk(dir);return n}
const mainChunk=dir=>{const f=readdirSync(dir+'/assets').find(f=>/^index-.*\.js$/.test(f));return statSync(dir+'/assets/'+f).size}
rmSync(scratch,{recursive:true,force:true});mkdirSync(scratch+'base-src',{recursive:true})
execFileSync('sh',['-c','git archive "$1" | tar -x -C "$2"','sh',base,scratch+'base-src'],{cwd:root})
symlinkSync(root+'node_modules',scratch+'base-src/node_modules')
build(scratch+'base-src',scratch+'base');build(root,scratch+'branch')
const result={base,branch:execFileSync('git',['rev-parse','--short','HEAD'],{cwd:root}).toString().trim(),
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
try{
  for(const variant of ['base','branch']){
    const server=await preview({root,logLevel:'silent',build:{outDir:scratch+variant},preview:{host:'127.0.0.1',port:0}})
    const url='http://127.0.0.1:'+server.httpServer.address().port+'/'
    for(const [renderer,fallback] of [['WebGPU',false],['WebGL 2',true]])for(const quality of ['low','high']){
      const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.addInitScript(instrument,fallback)
      await page.goto(url+'?play&walkAudit&quality='+quality)
      await page.waitForSelector('canvas[data-paving="high"],canvas[data-paving="low"]',{timeout:120000})
      await page.waitForTimeout(1500)
      const run={variant,renderer:await page.locator('canvas').getAttribute('data-backend'),quality,phases:{}}
      for(const phase of ['standing','walking']){
        if(phase==='walking')await page.keyboard.down('w')
        await page.evaluate(()=>{window.framesDrawn=[]})
        await page.waitForFunction(()=>window.framesDrawn.length>=90,null,{timeout:60000})
        const frames=await page.evaluate(()=>window.framesDrawn.slice(0,90))
        if(phase==='walking')await page.keyboard.up('w')
        const gaps=frames.slice(1).map((f,i)=>f.time-frames[i].time)
        run.phases[phase]={draws:median(frames.map(f=>f.draws)),cpuMedianMs:+median(frames.map(f=>f.cpu)).toFixed(2),
          cpuP95Ms:+p95(frames.map(f=>f.cpu)).toFixed(2),frameMedianMs:+median(gaps).toFixed(2),frameP95Ms:+p95(gaps).toFixed(2)}
        if(variant==='branch' && phase==='standing' && quality==='high')
          await page.screenshot({path:here+'stills/'+(fallback?'webgl2':'webgpu')+'-spawn.jpg',type:'jpeg',quality:88})
      }
      run.errors=errors
      result.runs.push(run)
      await page.close()
    }
    // Branch only: a scattered flock and the resettled one, from the spawn path.
    if(variant==='branch')for(const [name,fallback] of [['webgpu',false],['webgl2',true]]){
      const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
      await page.addInitScript(instrument,fallback)
      await page.goto(url+'?play&walkAudit&quality=high')
      await page.waitForSelector('canvas[data-paving="high"]',{timeout:120000})
      const feet=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
      // Short taps keep a walk; stop about 5 m from the flock and step left of it.
      while((await feet())[2]>24.2){await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');await page.waitForTimeout(120)}
      while((await feet())[0]>-2.6){await page.keyboard.down('a');await page.waitForTimeout(200);await page.keyboard.up('a');await page.waitForTimeout(100)}
      await page.waitForTimeout(900)
      await page.screenshot({path:here+'stills/'+name+'-flock.jpg',type:'jpeg',quality:88})
      await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new CustomEvent('tremor')))
      for(const ms of [300,800]){await page.waitForTimeout(ms===300?300:500);await page.screenshot({path:here+'stills/'+name+'-tremor-'+ms+'ms.jpg',type:'jpeg',quality:88})}
      await page.waitForTimeout(22000)
      await page.screenshot({path:here+'stills/'+name+'-resettled.jpg',type:'jpeg',quality:88})
      await page.close()
    }
    await server.close()
  }
}finally{await browser.close()}
writeFileSync(here+'measure.json',JSON.stringify(result,null,2)+'\n')
for(const r of result.runs)console.log(r.variant,r.renderer,r.quality,JSON.stringify(r.phases),r.errors.length)
console.log(JSON.stringify(result.bytes))
