// ART_19 matched views. node tasks/evidence/ART_19/views.mjs <tag> <root> <gpu|gl>
// Fixed Moral pass, seed 33, 960 × 540, vertical FOV 56°, low textures.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const folder='tasks/evidence/ART_19/'
mkdirSync(folder+'views',{recursive:true})
const dir=folder+'views/'+tag+'-'+backend
const poses={moral:[66,1.68,-177,68,1,-185.5],arm:[56,1.62,-182,73,1.2,-186]}
const dev=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  await p.addInitScript(instrument,backend==='gl')
  await p.addInitScript(()=>{let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);})
  p.on('pageerror',console.error)
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__camera && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
  await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  const report={backend:await p.locator('canvas').getAttribute('data-backend'),residents:await p.evaluate(()=>window.__residents.people.length)}
  const plan=[[1,poses],[4,{moral:poses.moral}]]
  // Freeze one point of an actual simulated pass for matched frame sampling.
  await p.evaluate(()=>{
    const traffic=window.__traffic
    if(!traffic)return
    for(let i=0;i<600 && (traffic.vehicle?.x??100)>68;i++)traffic.update(.033,{x:66,z:-177},false)
    if(!traffic.vehicle || traffic.vehicle.x>68)throw Error('No crossing')
    traffic.update=()=>{}
  })
  for(const [phase,set] of plan){
    await p.locator('.lighting button').nth(phase).click({force:true})
    await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
    if(phase===4){await p.locator('.weather').click({force:true});await p.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')}
    for(const [name,pose] of Object.entries(set)){
      await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.fov=56;c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},pose)
      await p.waitForTimeout(1400)
      await p.evaluate(()=>{window.qaFrames=[]})
      await p.waitForTimeout(2000)
      const key=phase+'-'+name
      const shown=await p.evaluate(()=>window.__residents.meshes.filter(m=>m?.visible).length)
      report[key]={pose,shown,heapBytes:await p.evaluate(()=>performance.memory.usedJSHeapSize),...frameStats(await p.evaluate(()=>window.qaFrames))}
      await p.screenshot({path:dir+'-'+key+'.jpg',quality:86})
      writeFileSync(dir+'.json',JSON.stringify(report,null,2)+'\n')
      console.log(key,'shown',shown,'draws',report[key].drawsMedian,'frame',report[key].frameMedianMs)
    }
  }
}finally{await browser.close();await dev.close()}
function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      if(fn)proto[key]=function(...args){draws++;return fn.apply(this,args)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.qaFrames=[]
  window.requestAnimationFrame=cb=>raf(time=>{
    const start=performance.now(),before=draws
    cb(time)
    if(draws>before)window.qaFrames.push([time,draws-before,performance.now()-start])
  })
}
