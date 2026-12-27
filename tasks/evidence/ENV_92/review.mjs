// Use the same preview, tour cameras and native frame sampling for both builds.
import {preview} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dist=process.argv[3]??'dist',out=process.argv[2]
assert.ok(dist&&out)
const server=await preview({build:{outDir:dist},preview:{host:'127.0.0.1',port:0}})
const viewport={width:960,height:600}
try{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const gl of [false,true]){
      const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce',locale:'es-PE'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(force=>{
      if(force)Object.defineProperty(navigator,'gpu',{value:undefined})
      let count=0
      const samples=window.samples=[]
      // Count graphics submissions including shadow and post passes per animation callback.
      for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
        if(!proto)continue
        for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
          const fn=proto[key]
          if(fn)proto[key]=function(...args){count++;return fn.apply(this,args)}
        }
      }
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=cb=>raf(time=>{
        const before=count,start=performance.now()
        cb(window.studyTime ?? time)
        if(count>before)samples.push({start,calls:count-before,cpu:performance.now()-start})
      })
    },gl)
      // Change only the two tour camera poses in this browser response.
      await page.route('**/start-*.js',async route=>{
        const response=await route.fetch()
        const source=await response.text()
        const body=source.replace('Misti:[-54,8.55,32,1.29,20,-72]','Misti:[-8.25,1.58,-10.44,-6.9,.06,-7.89]')
          .replace('Chachani:[-36,8.55,54,-78.5,17,-72]','Chachani:[-2.45,.64,-10.36,-1.38,.16,-8.97]')
        assert.notEqual(body,source)
        await route.fulfill({response,body})
      })
      await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/')
      const canvas=page.locator('canvas[data-backend]').first()
      await canvas.waitFor({timeout:90000})
      const backend=await canvas.getAttribute('data-backend')
      assert.equal(backend,gl?'WebGL 2':'WebGPU')
      const folder=out+'/'+(gl?'gl':'gpu')
      await mkdir(folder,{recursive:true})
      await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
      const samples={}
      for(const [pose,key] of [['Misti','corner'],['Chachani','edge'],['Jardines','wide'],['Paseo','beds'],['Misti','wet']]){
        const mood=key==='wet'?'Noche':key==='beds'?'Tarde':'Amanecer'
        await page.locator('.lighting button').filter({hasText:mood}).evaluate(b=>b.click())
        await page.selectOption('select',{label:pose},{force:true})
        if(key==='wet'){
          await page.locator('.weather').evaluate(b=>b.click())
          await page.waitForSelector('.weather[aria-pressed=true]',{state:'attached'})
        }
        await page.waitForFunction(()=>window.samples.length>=12)
        samples[key]=await page.evaluate(async()=>{
          for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)
          window.samples.length=0
          for(let i=0;i<240&&window.samples.length<32;i++)await new Promise(requestAnimationFrame)
          if(window.samples.length<32)throw Error('No steady frames')
          return window.samples.slice(-20).map(({calls,cpu,start},i,a)=>
            [calls,+cpu.toFixed(2),i?+(start-a[i-1].start).toFixed(2):null])
        })
        await page.screenshot({path:folder+'/'+key+'.jpg',quality:93})
      }
      console.log(backend,errors)
      await writeFile(folder+'/frames.json',JSON.stringify({backend,viewport,chrome:browser.version(),samples,errors},null,2)+'\n')
      assert.deepEqual(errors,[])
      await page.close()
    }
  }finally{await browser.close()}
}finally{await server.close()}
