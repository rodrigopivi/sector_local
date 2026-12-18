// ANIM_06 frame cost while standing and walking on the plaza paving, where
// every frame samples the ground under both shoes. Motion stays enabled.
// Adapted from tasks/evidence/ANIM_05/measure.mjs. Base and branch builds alternate in ABBA order on each
// backend. Run after building both, for example
//   BASE=qa-output/ANIM_06/dist-base BRANCH=qa-output/ANIM_06/dist-branch node tasks/evidence/ANIM_06/measure.mjs
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {resolve} from 'node:path'

const builds={base:resolve(process.env.BASE||'qa-output/ANIM_06/dist-base'),branch:resolve(process.env.BRANCH||'dist')}
const percentile=(values,p)=>values.toSorted((a,b)=>a-b)[Math.ceil(p*values.length)-1]
const bundles={}
for(const [name,dir] of Object.entries(builds)){
  const html=await readFile(dir+'/index.html','utf8')
  const code=await readFile(dir+'/'+html.match(/src="\/?([^"]+\.js)"/)[1])
  bundles[name]={bytes:code.length,gzip:gzipSync(code,{level:9}).length}
}
function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let seed=48
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      if(fn)proto[key]=function(...args){draws++;return fn.apply(this,args)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.framesDrawn=[]
  window.requestAnimationFrame=cb=>raf(time=>{
    const start=performance.now(),before=draws
    cb(time)
    if(draws>before)window.framesDrawn.push({start,draws:draws-before,cpu:performance.now()-start})
  })
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const runs=[],version=browser.version()
try{
  for(const [label,fallback,hasTouch] of [['WebGPU',false,false],['WebGL2',true,false],['Touch',true,true]]){
    for(const build of ['base','branch','branch','base']){
      const server=await preview({build:{outDir:builds[build]},preview:{host:'127.0.0.1',port:0},logLevel:'error'})
      const viewport=hasTouch?{width:390,height:844}:{width:1280,height:720}
      const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.addInitScript(instrument,fallback)
      await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?play')
      await page.waitForSelector('canvas[data-paving="high"],canvas[data-paving="low"]',{timeout:120000})
      // Let the spawn settle and the idle fade in before sampling.
      await page.waitForTimeout(3000)
      const result={label,build}
      for(const moving of [false,true]){
        if(moving)await page.keyboard.down('KeyW')
        await page.evaluate(()=>{window.framesDrawn=[]})
        await page.waitForFunction(()=>window.framesDrawn.length>=73,null,{timeout:60000})
        const frames=await page.evaluate(()=>window.framesDrawn.slice(12,73))
        if(moving)await page.keyboard.up('KeyW')
        const intervals=frames.slice(1).map((v,i)=>v.start-frames[i].start)
        result[moving?'walking':'standing']={fps:+(60000/(frames.at(-1).start-frames[0].start)).toFixed(1),
          intervalP95Ms:+percentile(intervals,.95).toFixed(2),
          callbackMedianMs:+percentile(frames.map(f=>f.cpu),.5).toFixed(2),
          callbackP95Ms:+percentile(frames.map(f=>f.cpu),.95).toFixed(2),
          draws:percentile(frames.map(f=>f.draws),.5)}
      }
      assert.deepEqual(errors,[])
      runs.push(result)
      console.log(JSON.stringify(result))
      await page.close()
      await server.close()
    }
  }
}finally{await browser.close()}
await writeFile(process.env.OUT||'tasks/evidence/ANIM_06/measure.json',JSON.stringify({browser:version,bundles,runs},null,1)+'\n')
