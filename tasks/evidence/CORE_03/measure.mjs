// Run after npm run build. Keep the browser clock live during timing and
// freeze only for the subsequent matched visual comparison.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out=process.env.FRAME_DIR || 'qa-output/CORE_03/timing'
const sha=data=>createHash('sha256').update(data).digest('hex')
const html=await readFile('dist/index.html','utf8')
const bundle=html.match(/src="([^"]+\.js)"/)[1]
const code=await readFile('dist/'+bundle)
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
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
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    await page.waitForSelector('canvas[data-backend]',{timeout:60000})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    assert.equal(backend,fallback?'WebGL 2':'WebGPU')
    assert.equal(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches),hasTouch)

    await page.waitForSelector('canvas[data-paving="high"],canvas[data-paving="low"]')
    await page.getByRole('button',{name:'Caminar'}).click()
    const results=[]
    for(const moving of [false,true]){
      if(moving)await page.keyboard.down('w')
      await page.evaluate(()=>{window.framesDrawn=[]})
      await page.waitForFunction(()=>window.framesDrawn.length>=43,null,{timeout:60000})
      const frames=await page.evaluate(()=>window.framesDrawn.slice(12,43))
      if(moving)await page.keyboard.up('w')
      const intervals=frames.slice(1).map((v,i)=>v.start-frames[i].start)
      results.push({moving,fps:30000/(frames.at(-1).start-frames[0].start),
        p95Ms:percentile(intervals,.95),medianCallbackMs:percentile(frames.map(f=>f.cpu),.5),
        draws:percentile(frames.map(f=>f.draws),.5),frames})
    }
    const paving=await page.locator('canvas').getAttribute('data-paving')
    assert.deepEqual(errors,[])
    const info={backend,viewport,hasTouch,paving,browser:browser.version(),bundle,sha256:sha(code),results}
    await writeFile(folder+'/timing.json',JSON.stringify(info,null,1)+'\n')
    console.log(name,results.map(r=>[r.fps,r.medianCallbackMs,r.draws]))
    await page.close()
  }
}finally{await browser.close();await server.close()}
