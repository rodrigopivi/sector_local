import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir,writeFile,readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out=process.env.RAIN_DIR||'qa-output/rain'
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const fallback of [false,true]){
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
    page.on('console',m=>{
      if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,420))
      if(m.type()==='error'||/Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer/.test(m.text()))errors.push(m.text())
    })
    await page.addInitScript(force=>{
      // Match the frozen QA_09 route across independent browser contexts.
      let seed=419
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      if(force)Object.defineProperty(navigator,'gpu',{value:undefined})
      if(!force){
        let device,querySet,count=0
        const request=GPUAdapter.prototype.requestDevice
        GPUAdapter.prototype.requestDevice=async function(options){
          device=await request.call(this,options)
          return device
        }
        const begin=GPUCommandEncoder.prototype.beginRenderPass
        GPUCommandEncoder.prototype.beginRenderPass=function(desc){
          if(querySet){
            desc={...desc,timestampWrites:{querySet,beginningOfPassWriteIndex:count++,endOfPassWriteIndex:count++}}
          }
          return begin.call(this,desc)
        }
        window.sample=async()=>{
          const render=()=>document.querySelector('canvas').dispatchEvent(new Event('sample'))
          for(let i=0;i<4;i++){await window.paint();render()}
          await device.queue.onSubmittedWorkDone()
          const samples=[]
          const size=2048
          const resolved=device.createBuffer({size,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
          const read=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
          const queries=device.createQuerySet({type:'timestamp',count:size/8})
          for(let i=0;i<12;i++){
            await window.paint()
            count=0
            querySet=queries
            render()
            querySet=null
            const encoder=device.createCommandEncoder()
            encoder.resolveQuerySet(queries,0,count,resolved,0)
            encoder.copyBufferToBuffer(resolved,0,read,0,count*8)
            device.queue.submit([encoder.finish()])
            await read.mapAsync(GPUMapMode.READ)
            const ticks=new BigUint64Array(read.getMappedRange(),0,count)
            const times=Array.from(ticks,Number)
            samples.push({passes:count/2,ms:(Math.max(...times)-Math.min(...times))/1e6})
            read.unmap()
          }
          queries.destroy()
          read.destroy()
          resolved.destroy()
          return samples
        }
      }
      const raf=requestAnimationFrame.bind(window)
      window.sim=1000
      window.paint=()=>new Promise(resolve=>raf(resolve))
      window.requestAnimationFrame=fn=>raf(()=>fn(window.sim))
    },fallback)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tour&rainAudit')
    await page.waitForSelector('canvas[data-backend]')
    const canvas=page.locator('canvas'),button=page.locator('.weather')
    const backend=await canvas.getAttribute('data-backend')
    assert.equal(backend,fallback?'WebGL 2':'WebGPU')
    const folder=out+'/'+backend.replaceAll(' ','')
    await mkdir(folder,{recursive:true})
    await page.getByRole('button',{name:'Noche'}).click()
    await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
    const settle=()=>page.evaluate(async()=>{for(let i=0;i<4;i++)await window.paint()})
    const view=async label=>{
      await page.selectOption('select',{label},{force:true})
      await settle()
    }
    const rain=async enabled=>{
      await button.evaluate(b=>b.click())
      await page.waitForFunction(on=>document.querySelector('.weather').getAttribute('aria-pressed')===String(on),enabled,{timeout:15000})
      await settle()
      assert.deepEqual(errors,[])
    }
    const present=async()=>{
      await page.evaluate(async()=>{
        await window.paint()
        document.querySelector('canvas').dispatchEvent(new Event('sample'))
        await window.paint()
        await window.paint()
      })
    }
    const sample=async()=>{
      if(fallback)return []
      const times=await page.evaluate(()=>window.sample())
      assert.ok(times.every(t=>t.passes>=15&&t.ms>0))
      return times
    }
    const bytes=()=>page.evaluate(()=>performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.transferSize,0))
    const before=await bytes()
    const results=[],doorways=[]
    for(const label of ['Pileta','Pórtico','Bóvedas','Nave','Órgano','Catedral']){
      await view(label)
      await present()
      const dry=await page.screenshot({path:folder+'/dry-'+label+'.png'})
      await rain(true)
      await present()
      const wet=await page.screenshot({path:folder+'/wet-'+label+'.png'})
      const on=await sample()
      await rain(false)
      await present()
      const restored=await page.screenshot()
      const off=await sample()
      const same=wet.equals(dry),reset=restored.equals(dry)
      console.log(backend,label,{same,reset,on:on[0],off:off[0]})
      results.push({label,same,reset,off,on})
      if(!reset)await writeFile(folder+'/return-'+label+'.png',restored)
    }
    const transfer=await bytes()-before
    await rain(true)
    for(const [name,offset] of [['Cathedral',-38],['Cathedral',0],['Cathedral',38],['Municipal',0],['San Agustín',0],['Flores',0]]){
      const path=folder+'/'+name+'-'+offset
      for(const distance of [-3,-1,0,1,2,3,5]){
        await page.evaluate(detail=>document.querySelector('canvas').dispatchEvent(new CustomEvent('cross',{detail})),{name,offset,distance})
        await present()
        if(name==='Cathedral'&&distance===-3)doorways.push({offset,distance,on:await sample()})
        if([-3,1,3].includes(distance))await page.screenshot({path:path+'-at-'+distance+'.png'})
      }
    }
    await view('Catedral')
    for(const ms of [1000,1100,1200]){
      await page.evaluate(time=>{window.sim=time},ms)
      await settle()
      await present()
      await page.screenshot({path:folder+'/drops-'+ms+'.png'})
    }
    const frames=await Promise.all([1000,1100,1200].map(ms=>readFile(folder+'/drops-'+ms+'.png')))
    assert.ok(!frames[0].equals(frames[1])&&!frames[1].equals(frames[2]))
    await page.locator('.lighting button').first().evaluate(b=>b.click())
    await page.waitForSelector('.weather[hidden][aria-pressed=false]',{state:'attached'})
    await writeFile(folder+'/report.json',JSON.stringify({backend,chrome:browser.version(),seed:419,transfer,results,doorways,errors},null,2))
    if(!fallback && process.argv.includes('--check-culling')){
      const dryPasses=results[0].off[0].passes
      for(const {label,on,off} of results){
        const extra=['Nave','Órgano'].includes(label)?0:1
        assert.ok(off.every(v=>v.passes===dryPasses),label+' dry')
        assert.ok(on.every(v=>v.passes===dryPasses+extra),label+' wet')
      }
      assert.ok(doorways.every(d=>d.on.every(v=>v.passes===dryPasses+1)),'reflection through doors')
    }
    assert.ok(results.every(r=>r.reset))
    assert.ok(results.filter(r=>['Nave','Órgano'].includes(r.label)).every(r=>r.same))
    assert.ok(results.filter(r=>['Pileta','Pórtico','Catedral'].includes(r.label)).every(r=>!r.same))
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();await server.close()}
