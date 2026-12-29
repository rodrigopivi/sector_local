import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const architecture=process.env.ARCHITECTURE==='1'
const gardens=process.env.GARDENS==='1'
const fountain=process.env.FOUNTAIN==='1'
const interior=process.env.INTERIOR==='1'
const views=interior?['Nave','Altar','Órgano']:fountain?['Pileta','Cascadas','Tuturutu','Trompeta']:gardens?['Jardines','Alameda','Galería','Misti','Paseo','Pileta','Apertura']:architecture
  ? ['Fachada','Campanario','Pórtico','Calle Flores','Galería municipal','Bandera','Bóvedas','San Agustín']
  : ['Pórtico','Calle Flores','Bóvedas','Jardines']
const out=process.env.MATERIAL_DIR || 'qa-output/materials'
await mkdir(out,{recursive:true})
const files={}
for(const file of (await readdir('dist',{recursive:true,withFileTypes:true})).filter(f=>f.isFile())){
  const path=file.parentPath+'/'+file.name
  const data=await readFile(path)
  files[path]={bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')}
}
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const fallback of [false,true]){
    const viewport={width:architecture||gardens||fountain||interior?1280:960,height:architecture||gardens||fountain||interior?720:540}
    const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/Invalid ShaderModule|Error while parsing|Invalid RenderPipeline/.test(m.text()))errors.push(m.text())})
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
        cb(time)
        if(count>before)samples.push({start,calls:count-before,cpu:performance.now()-start})
      })
    },fallback)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+(gardens?'/?tour&gardenAudit':'/?tour'))
    await page.waitForSelector('canvas[data-backend]',{timeout:60000})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    const transfer=await page.evaluate(()=>['navigation','resource'].flatMap(t=>performance.getEntriesByType(t)).map(e=>({path:new URL(e.name).pathname,bytes:e.transferSize})))
    const results=[]
    const folder=out+'/'+backend.replaceAll(' ','')
    await mkdir(folder,{recursive:true})
    await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
    if(architecture && !fallback){
      const extra=['Arco oeste','Torre','Puerta oeste','Puerta este','Soportales']
      const options=await page.locator('option').allTextContents()
      views.push(...extra.filter(v=>options.includes(v)))
    }
    for(const mood of fountain||interior?['Amanecer','Ocaso']:architecture||gardens?['Amanecer']:['Amanecer','Tarde']){
      await page.locator('.lighting button').filter({hasText:mood}).evaluate(b=>b.click())
      for(const pose of views){
        await page.selectOption('select',{label:pose},{force:true})
        if(fountain && mood==='Amanecer' && ['Pileta','Tuturutu'].includes(pose)){
          await page.mouse.move(640,100)
          await page.mouse.down()
          await page.mouse.move(640,pose==='Pileta'?162:353)
          await page.mouse.up()
          for(let i=0;i<4;i++){
            await page.waitForTimeout(110)
            await page.screenshot({path:folder+'/flow-'+pose+'-'+i+'.png'})
          }
          await page.selectOption('select',{label:pose},{force:true})
        }
        await page.evaluate(()=>{window.samples.length=0})
        await page.waitForFunction(()=>window.samples.length>=15,null,{timeout:60000})
        const samples=await page.evaluate(()=>window.samples.slice(3,15))
        const intervals=samples.slice(1).map((v,i)=>v.start-samples[i].start)
        const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]
        const row={mood,pose,calls:median(samples.map(s=>s.calls)),cpuMs:median(samples.map(s=>s.cpu)),intervalMs:median(intervals),samples}
        results.push(row)
        await page.screenshot({path:folder+'/'+mood+'-'+pose+'.png'})
      }
    }
    if(interior){
      await page.locator('.lighting button').first().evaluate(b=>b.click())
      await page.selectOption('select',{label:'Nave'},{force:true})
      await page.mouse.move(640,240)
      await page.mouse.down()
      await page.mouse.move(710,323,{steps:4})
      await page.mouse.up()
      await page.waitForTimeout(350)
      const floor=await page.screenshot({path:folder+'/Piso.png'})
      assert.ok(!floor.equals(await readFile(folder+'/Amanecer-Nave.png')))
      await page.selectOption('select',{label:'Ingreso'},{force:true})
      const frames=new Map()
      for(const step of [25,35,45,75,100,75,45,35,25,0]){
        await page.locator('input[type=range]').evaluate((e,v)=>{
          e.value=String(v)
          e.dispatchEvent(new Event('input'))
        },step)
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        if(!step)continue
        const shot=await page.screenshot({path:folder+'/Ingreso-'+step+'.png'})
        if(frames.has(step))assert.ok(shot.equals(frames.get(step)),'return '+step)
        frames.set(step,shot)
      }
    }
    if(!interior&&!architecture&&!fountain)for(const pose of gardens?views.slice(0,4):views){
      await page.selectOption('select',{label:pose},{force:true})
      const cx=viewport.width/2,cy=viewport.height/2
      await page.mouse.move(cx,cy)
      await page.mouse.down()
      for(const x of [490,500,510,520]){
        await page.mouse.move(cx+x-480,cy+25)
        await page.screenshot({path:folder+'/pan-'+pose+'-'+x+'.png'})
      }
      await page.mouse.up()
    }
    const layers=await page.locator('canvas').getAttribute('data-garden')
    const bytes=transfer.reduce((n,e)=>n+e.bytes,0)
    await writeFile(folder+'/route.json',JSON.stringify({backend,chrome:browser.version(),viewport,files,bytes,transfer,results,errors,layers:layers?JSON.parse(layers):undefined},null,2))
    console.log(backend,bytes,results.map(r=>[r.calls,r.cpuMs.toFixed(2),r.intervalMs.toFixed(2)]))
    assert.deepEqual(errors,[])
    if(fallback)assert.equal(backend,'WebGL 2')
    await page.close()
  }
}finally{await browser.close();await server.close()}
