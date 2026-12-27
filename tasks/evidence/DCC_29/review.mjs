// Use the same preview, tour cameras and native frame sampling for both builds.
import {preview} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [dist,out]=process.argv.slice(2)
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
      },gl)
      await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?naveAudit')
      const canvas=page.locator('canvas[data-backend]').first()
      await canvas.waitFor({timeout:90000})
      const backend=await canvas.getAttribute('data-backend')
      assert.equal(backend,gl?'WebGL 2':'WebGPU')
      const folder=out+'/'+(gl?'gl':'gpu')
      await mkdir(folder,{recursive:true})
      await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
      const samples={}
      for(const [pose,step] of [['Nave'],['Altar'],['Órgano'],['Ingreso',35],['Ingreso',75],['Nave',0]]){
        const mood=step===0?'Noche':'Amanecer'
        await page.locator('.lighting button').filter({hasText:mood}).evaluate(b=>b.click())
        await page.selectOption('select',{label:pose},{force:true})
        if(step)await page.locator('input[type=range]').evaluate((e,v)=>{
          e.value=v
          e.dispatchEvent(new Event('input'))
        },step)
        const key=mood+'-'+pose+(step||'')
        samples[key]=await page.evaluate(async()=>{
          const times=[]
          for(let i=0;i<25;i++)times.push(await new Promise(requestAnimationFrame))
          return times.slice(9).map((t,i)=>Math.round((t-times[i+8])*10)/10)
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
