import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const nave=process.argv.includes('--nave')
const arcade=process.argv.includes('--arcade')
const depth=process.argv.includes('--depth')
const weather=process.argv.includes('--weather')
const baseline=process.argv.includes('--baseline')
const fountain=process.argv.includes('--fountain')
const garden=process.argv.includes('--garden')
const out=garden ? process.env.GARDEN_DIR || 'qa-output/ENV_20' : fountain ? process.env.FOUNTAIN_DIR || 'qa-output/ENV_19' : weather ? process.env.WEATHER_DIR || 'qa-output/ENV_18' : depth ? process.env.DEPTH_DIR || 'qa-output/ENV_17' : arcade ? process.env.ARCADE_DIR || 'qa-output/ENV_16' : nave ? process.env.NAVE_DIR || 'qa-output/ENV_15' : process.env.STREET_DIR || 'qa-output/ENV_14'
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
    const viewport={width:1280,height:720}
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
        cb(window.studyTime ?? time)
        if(count>before)samples.push({start,calls:count-before,cpu:performance.now()-start})
      })
    },fallback)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+(fountain?'/?tour&fountainAudit':weather?'/?tour&weatherAudit':depth?'/?tour&arcadeDepth':arcade?'/?tour&rainAudit':nave?'/?tour&naveAudit':'/?tour'))
    await page.waitForSelector('canvas[data-backend]',{timeout:60000})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    const transfer=await page.evaluate(()=>['navigation','resource'].flatMap(t=>performance.getEntriesByType(t)).map(e=>({path:new URL(e.name).pathname,bytes:e.transferSize})))
    const results=[]
    const folder=out+'/'+backend.replaceAll(' ','')
    await mkdir(folder,{recursive:true})
    await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
    assert.equal(backend,fallback?'WebGL 2':'WebGPU')
    for(const [mood,pose,step] of garden ? [
      ['Amanecer','Jardines'],['Tarde','Paseo'],['Tarde','Alameda'],
      ...[false,true].flatMap(wet=>[0,40,70,100].map(t=>['Noche','Catedral',t+(wet?'-rain':'')])),
    ] : fountain ? [
      ...['Amanecer','Noche'].flatMap(m=>['Bronce','Tuturutu','Caída','Cascadas','Pileta'].map(v=>[m,v])),
    ] : weather ? [
      ...['Noroeste','Noreste','Suroeste','Sureste'].map(v=>['Amanecer',v]),
      ['Noche','Catedral'],['Noche','San Agustín'],['Noche','Noroeste'],['Noche','Catedral','-rain'],
      ...baseline ? [] : ['Tarde','Ocaso','Erupción'].flatMap(m=>[[m,'Catedral','-rain'],[m,'Catedral']]),
    ] : depth ? [
      ...['San Agustín norte','San Agustín sur','Flores norte','Flores sur','Municipal oeste','Municipal este',
        'Cubiertas','Umbral','Bóvedas','Galería municipal'].map(v=>['Amanecer',v]),
      ['Noche','Umbral'],['Tarde','Flores norte'],
    ] : arcade ? [
      ...['Amanecer','Tarde'].flatMap(m=>['Portal','San Agustín','Galería municipal','Calle Flores','Bandera'].map(v=>[m,v])),
      ['Amanecer','Bóvedas'],['Noche','Portal'],
    ] : nave ? [
      ...['Nave','Piso','Izquierda','Avance','Derecha','Santuario','Altar','Órgano'].map(v=>['Amanecer',v]),
      ['Ocaso','Piso'],['Ocaso','Santuario'],
    ] : [
      ['Amanecer','San Agustín'],['Amanecer','San Agustín',5],['Amanecer','San Agustín',10],
      ['Amanecer','Calle Flores'],['Amanecer','Misti'],['Amanecer','Fachada'],
      ['Noche','San Agustín'],['Noche','Calle Flores'],
    ]){
      await page.locator('.lighting button').filter({hasText:mood}).evaluate(b=>b.click())
      if(pose==='Portal'){
        await page.locator('canvas').evaluate(c=>c.dispatchEvent(new CustomEvent('cross',
          {detail:{name:'San Agustín',offset:0,distance:4.3}})))
        await page.mouse.move(12,360)
        await page.mouse.down()
        await page.mouse.move(640,284,{steps:6})
        await page.mouse.up()
      }else await page.selectOption('select',{label:pose},{force:true})
      if(weather || garden && mood==='Noche'){
        const button=page.locator('.weather')
        assert.equal(await button.evaluate(b=>b.hidden),mood==='Amanecer')
        const on=await button.getAttribute('aria-pressed')==='true'
        if(!baseline && mood==='Tarde' && step)assert.ok(on,'rain persists from Noche')
        const wet=garden ? step.endsWith('-rain') : Boolean(step)
        if(on!==wet){
          await button.evaluate(b=>b.click())
          await page.waitForFunction(wet=>document.querySelector('.weather').getAttribute('aria-pressed')===String(wet),wet)
        }
      }
      if(!weather&&step)await page.locator('input[type=range]').evaluate((e,v)=>{
        e.value=String(v)
        e.dispatchEvent(new Event('input'))
      },garden?parseInt(step):step)
      // Drive the same animation instants on both builds, while measuring
      // elapsed costs on the native performance clock.
      if(fountain || garden)await page.evaluate(n=>{
        window.studyTime=n*1000000
      },results.length+1)
      await page.evaluate(()=>{window.samples.length=0})
      if(fountain || garden){
        await page.evaluate(async()=>{
          for(let i=0;i<16;i++){
            window.studyTime+=50
            await new Promise(requestAnimationFrame)
          }
          await new Promise(requestAnimationFrame)
        })
      }
      await page.waitForFunction(()=>window.samples.length>=15,null,{timeout:60000})
      const samples=await page.evaluate(()=>window.samples.slice(3,15))
      const intervals=samples.slice(1).map((v,i)=>v.start-samples[i].start)
      const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]
      const row={mood,pose,step,calls:median(samples.map(s=>s.calls)),cpuMs:median(samples.map(s=>s.cpu)),intervalMs:median(intervals),samples}
      results.push(row)
      await page.screenshot({path:folder+'/'+mood+'-'+pose+(step||'')+'.png'})
      if(fountain && pose==='Caída'){
        let last=await readFile(folder+'/'+mood+'-'+pose+'.png')
        for(let i=1;i<=3;i++){
          await page.evaluate(async()=>{
            window.studyTime+=100
            await new Promise(requestAnimationFrame)
            await new Promise(requestAnimationFrame)
          })
          const shot=await page.screenshot({path:folder+'/'+mood+'-'+pose+i+'.png'})
          assert.ok(!last.equals(shot),'flow must move')
          last=shot
        }
      }
      if(pose==='Portal' && mood==='Amanecer'){
        await page.mouse.down()
        for(const x of [660,680,700]){
          await page.mouse.move(x,284,{steps:8})
          await page.screenshot({path:folder+'/pan-'+x+'.png'})
        }
        await page.mouse.up()
      }
    }
    if(weather && !baseline){
      const rain=page.locator('.weather')
      await rain.evaluate(b=>b.click())
      await page.waitForSelector('.weather[aria-pressed=true]',{state:'attached'})
      await page.locator('.lighting button').first().evaluate(b=>b.click())
      await page.waitForSelector('.weather[hidden][aria-pressed=false]',{state:'attached'})
      for(const m of ['Tarde','Ocaso','Erupción','Noche']){
        const path=folder+'/'+m+'-Catedral'
        assert.ok(!(await readFile(path+'.png')).equals(await readFile(path+'-rain.png')))
      }
    }
    const bytes=transfer.reduce((n,e)=>n+e.bytes,0)
    await writeFile(folder+'/route.json',JSON.stringify({backend,chrome:browser.version(),viewport,files,bytes,transfer,results,errors},null,2))
    console.log(backend,bytes,results.map(r=>[r.calls,r.cpuMs.toFixed(2),r.intervalMs.toFixed(2)]))
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();await server.close()}
