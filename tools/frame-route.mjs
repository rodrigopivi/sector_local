// Run after npm run build. Keep the browser clock live during timing and
// freeze only for the subsequent matched visual comparison.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out=process.env.FRAME_DIR || 'qa-output/CORE_06/replay'
const sha=data=>createHash('sha256').update(data).digest('hex')
const html=await readFile('dist/index.html','utf8')
const bundle=html.match(/src="([^"]+\.js)"/)[1]
const code=await readFile('dist/'+bundle)
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const route=[
  ['Amanecer','Pileta',false],['Amanecer','Órgano',false],
  ['Noche','Catedral',false],['Noche','Catedral',true],
]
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
    cb(window.still ?? time+window.offset)
    if(draws>before)window.framesDrawn.push({still:window.still,time,start,draws:draws-before,cpu:performance.now()-start})
  })
  window.offset=0
}
const percentile=(values,p)=>values.toSorted((a,b)=>a-b)[Math.ceil(p*values.length)-1]
try{
  for(const [name,fallback,hasTouch] of [['WebGPU',false,false],['WebGL2',true,false],['Touch',true,true]]){
    const viewport=hasTouch?{width:390,height:844}:{width:1280,height:720}
    const folder=out+'/'+name
    await mkdir(folder,{recursive:true})
    const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/Invalid ShaderModule|Invalid RenderPipeline/.test(m.text()))errors.push(m.text())})
    await page.addInitScript(instrument,fallback)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tour')
    await page.waitForSelector('canvas[data-backend]',{timeout:60000})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    assert.equal(backend,fallback?'WebGL 2':'WebGPU')
    assert.equal(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches),hasTouch)
    await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
    const results=[]
    for(const [mood,pose,wet] of route){
      await page.locator('.lighting button').filter({hasText:mood}).evaluate(b=>b.click())
      await page.selectOption('select',{label:pose},{force:true})
      if(wet){
        await page.locator('.weather').evaluate(b=>b.click())
        await page.waitForSelector('.weather[aria-pressed=true]',{state:'attached'})
      }
      await page.evaluate(n=>{
        window.still=undefined
        window.offset=n*1000000
        window.framesDrawn=[]
      },results.length)
      // Discard 12 submitted frames and sample 60 complete intervals.
      await page.waitForFunction(()=>window.framesDrawn.length>=73,null,{timeout:60000})
      const still=(results.length+1)*1000000
      const frames=await page.evaluate(ms=>{
        window.still=ms
        return window.framesDrawn.slice(12,73)
      },still)
      await page.waitForFunction(()=>window.framesDrawn.at(-1).still===window.still)
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      const file=mood+'-'+pose+(wet?'-rain':'')+'.png'
      const png=await page.screenshot({path:folder+'/'+file})
      const intervals=frames.slice(1).map((v,i)=>v.start-frames[i].start)
      const fps=60000/(frames.at(-1).start-frames[0].start)
      const row={file,still,sha256:sha(png),fps,p95Ms:percentile(intervals,.95),
        cpuMs:percentile(frames.map(f=>f.cpu),.5),draws:percentile(frames.map(f=>f.draws),.5),frames}
      results.push(row)
      console.log(name,file,fps.toFixed(1),row.p95Ms.toFixed(1),row.draws)
    }
    assert.deepEqual(errors,[])
    await writeFile(folder+'/route.json',JSON.stringify({chrome:browser.version(),viewport,backend,hasTouch,
      bundle,bytes:code.length,sha256:sha(code),results,errors},null,2)+'\n')
    await page.close()
  }
}finally{await browser.close();await server.close()}
