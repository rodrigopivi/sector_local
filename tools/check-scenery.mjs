import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {decodePng} from './capture.mjs'
import assert from 'node:assert/strict'

const out=process.env.SCENERY_DIR || 'qa-output/ART_03/replay'
const walk=process.argv.includes('--walk')
const gallery=process.argv.includes('--gallery')
const fronts=process.argv.includes('--fronts')
const joints=process.argv.includes('--joints')
const bays=process.argv.includes('--bays')
const arcades=bays||joints||fronts||gallery||walk||process.argv.includes('--arcades')
const modes=arcades?['high','low']:process.argv.includes('--baseline')?['original']:['high','low','fallback','wet-upgrade']
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes)for(const webgl of [false,true]){
  const folder=out+'/'+mode+'/'+(webgl?'WebGL2':'WebGPU')
  await mkdir(folder,{recursive:true})
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[],assets=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='warning'&&m.text().includes('KTX2'))console.log(m.text())
    if(m.type()==='error'&&!(mode==='fallback'&&m.text().includes('ERR_FAILED')))errors.push(m.text())
  })
  page.on('request',r=>assets.push(new URL(r.url()).pathname))
  await page.addInitScript(force=>{
    if(force)Object.defineProperty(navigator,'gpu',{value:undefined})
    let seed=419,draws=0,vertices=0
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
      if(!proto)continue
      for(const key of ['draw','drawIndexed','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
        const fn=proto[key]
        if(fn)proto[key]=function(...args){
          draws++
          const gl=proto===WebGL2RenderingContext.prototype
          const count=gl?args[key.startsWith('drawArrays')?2:1]:args[0]
          const instances=gl?(key.endsWith('Instanced')?args.at(-1):1):(args[1]??1)
          vertices+=count*instances
          return fn.apply(this,args)
        }
      }
    }
    const raf=requestAnimationFrame.bind(window)
    window.sim=1000
    window.paint=()=>new Promise(resolve=>raf(resolve))
    window.frames=[]
    window.requestAnimationFrame=cb=>raf(()=>{
      const count=draws,submitted=vertices,start=performance.now()
      cb(window.sim)
      if(draws>count)window.frames.push({draws:draws-count,vertices:vertices-submitted,cpu:performance.now()-start})
    })
  },webgl)
  let resume
  const gate=new Promise(r=>{resume=r})
  const delayed=mode==='fallback'||mode==='wet-upgrade'
  if(delayed)await page.route('**/*.ktx2',async r=>{
    await gate
    if(mode==='fallback')await r.abort()
    else await r.continue()
  })
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tour&sceneryAudit'+(bays?'&arcadeDepth':'')+(walk?'&rainAudit':'')+'&quality='+(mode==='low'?'low':'high'))
  const canvas=page.locator('canvas[data-backend]')
  await canvas.waitFor({timeout:60000})
  assert.equal(await canvas.getAttribute('data-backend'),webgl?'WebGL 2':'WebGPU')
  const rain=page.locator('.weather')
  const night=async()=>{
    await page.keyboard.press('Backquote')
    await page.getByRole('button',{name:'Noche'}).click()
    await rain.click()
    await page.waitForSelector('.weather[aria-pressed=true]')
  }
  if(delayed){
    await night()
    resume()
  }
  if(mode!=='original'){
    await page.waitForFunction(m=>document.querySelector('canvas').dataset.paving===m,mode==='wet-upgrade'?'high':mode,{timeout:45000})
    if(mode==='low')assert.ok(!assets.some(s=>/\.ktx2|basis_transcoder/.test(s)))
    else assert.ok(assets.some(s=>s.endsWith('.ktx2')))
  }
  const results=[]
  let previousStrip
  await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
  if(walk){
    // Move east across the Flores floor LOD boundary using the existing
    // street audit camera. Request each view at a fixed simulation time.
    await page.selectOption('select',{label:'Flores'},{force:true})
    for(let i=0;i<=24;i++){
      const distance=74+i/4
      const samples=await page.evaluate(async distance=>{
        window.frames=[]
        window.sim=100000+(distance-74)*1000
        document.querySelector('canvas').dispatchEvent(new CustomEvent('cross',{
          detail:{name:'San Agustín',offset:0,distance}
        }))
        for(let j=0;j<4;j++){
          window.sim+=50
          await window.paint()
        }
        return window.frames.slice(-1)
      },distance)
      assert.equal(samples.length,1)
      const file='Flores-'+i+'.png'
      await page.screenshot({path:folder+'/'+file})
      results.push({file,distance,samples})
    }
  }else for(const [pose,mood,wet] of bays?[
    ['San Agustín norte','Amanecer'],['San Agustín sur','Amanecer'],
    ['Flores norte','Tarde'],['Flores sur','Tarde'],
    ['Municipal oeste','Ocaso'],['Municipal este','Ocaso'],
    ['Órgano','Amanecer'],['Pileta','Noche'],['Bóvedas','Noche'],
    ['San Agustín sur','Noche',true],['Flores norte','Noche',true],['Municipal este','Noche',true]
  ]:joints?[
    ...Array.from({length:11},(_,i)=>['Junta '+i,'Amanecer']),
    ['Losas de San Agustín','Amanecer'],['Galería municipal','Amanecer'],
    ['Arcos de Flores','Amanecer'],['Arcos municipales','Amanecer'],
    ['Losas de San Agustín','Noche',true],['Arcos de San Agustín','Noche',true]
  ]:fronts?[
    ['Arcos de Flores','Amanecer'],['Arcos municipales','Amanecer'],['Arcos de San Agustín','Amanecer'],
    ['Soportales','Tarde'],['Calle Flores','Tarde'],['Bandera','Ocaso'],['Órgano','Amanecer'],
    ['Arcos de Flores','Noche',true],['Arcos municipales','Noche',true],['Arcos de San Agustín','Noche',true]
  ]:gallery?[
    ['Galería municipal','Amanecer'],['Bóvedas','Amanecer'],['Galería municipal','Tarde'],
    ['Galería municipal','Ocaso'],['Bandera','Ocaso'],['Galería municipal','Noche'],
    ['Galería municipal','Noche',true],['Catedral','Noche',true]
  ]:[
    ['Adoquines','Amanecer'],['Juntas','Amanecer'],['Calle Flores','Amanecer'],['Órgano','Amanecer'],
    ...(arcades?[
      ['Bóvedas','Amanecer'],['Galería municipal','Amanecer'],['Soportales','Tarde'],
      ['Misti','Amanecer'],['Bandera','Ocaso']
    ]:[]),
    ['Pileta','Noche'],['Catedral','Noche'],['Catedral','Noche',true],['Adoquines','Noche',true],
    ...(arcades?[['Calle Flores','Noche',true]]:[])
  ]){
    if(delayed && !wet)continue
    await page.selectOption('select',{label:pose},{force:true})
    await page.locator('.lighting button').filter({hasText:mood}).evaluate(b=>b.click())
    if(wet && await rain.getAttribute('aria-pressed')!=='true'){
      await rain.evaluate(b=>b.click())
      await page.waitForSelector('.weather[aria-pressed=true]',{state:'attached'})
    }
    const samples=await page.evaluate(async n=>{
      window.frames=[]
      for(let i=0;i<16;i++){
        window.sim=n*100000+50*i
        await window.paint()
      }
      await window.paint()
      return window.frames.slice(4,16)
    },(wet?100:0)+(delayed?6:0)+results.length+1)
    assert.equal(samples.length,12)
    const file=mood+'-'+pose+(wet?'-rain':'')+'.png'
    const png=await page.screenshot({path:folder+'/'+file})
    const result={file,samples}
    if(joints && !wet && (pose.startsWith('Junta ') || pose.startsWith('Losas'))){
      const near=pose.startsWith('Losas')
      const {pixels,...stats}=jointStats(png,near,near?undefined:previousStrip)
      result.pavement=stats
      if(!near)previousStrip=pixels
    }
    results.push(result)
  }
  const transfer=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>[r.name,r.transferSize]))
  await writeFile(folder+'/route.json',JSON.stringify({mode,webgl,chrome:browser.version(),assets,transfer,results,errors},null,2))
  console.log(folder,results.length,errors.slice(0,2))
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}

// Fixed 1280 × 720 crops of the shaded floor, away from columns and curb.
// Measure both polarities so replacing bright specks with dark ones is visible.
function jointStats(png,near,previous){
  const {data,width,height,channels}=decodePng(png)
  assert.deepEqual([width,height],[1280,720])
  const rect=near?[655,335,160,135]:[375,670,150,29]
  const [x0,y0,w,h]=rect
  const luma=(x,y)=>{
    const k=(width*y+x)*channels
    return .2126*data[k]+.7152*data[k+1]+.0722*data[k+2]
  }
  const pixels=[]
  let bright=0,dark=0,change=0
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
    const value=luma(x,y)
    const delta=value-(luma(x-2,y)+luma(x+2,y)+luma(x,y-2)+luma(x,y+2))/4
    if(delta>20)bright++
    if(delta< -20)dark++
    if(previous)change+=Math.abs(value-previous[pixels.length])
    pixels.push(value)
  }
  return {rect,pixels,bright,dark,meanStep:previous?change/pixels.length:null}
}
