import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/ENV_40/'+tag
const dev=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false}})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'})
 await p.addInitScript(instrument,backend==='gl')
 await p.addInitScript(()=>{let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
 await p.waitForFunction(()=>window.__camera&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
 await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
 const report={backend:await p.locator('canvas').getAttribute('data-backend')}
 const views={front:[6,1.65,-43,6,3,-72],west:[-54,1.7,-64,-39,2,-65],east:[59,1.7,-65,50,2,-64],
 passage:[-33,1.35,-120.75,-16,1,-120.75],down:[-15,1.7,-120.75,-32,-.3,-120.75],
 zela:[69,2.7,-428,66,7,-454],park:[45,2.7,-439,57,3,-450]}
 for(const [phase,poses] of [[1,views],[4,{passage:views.passage}]]){
  await p.locator('.lighting button').nth(phase).click({force:true})
  await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
  if(phase===4){await p.locator('.weather').click({force:true});await p.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')}
  for(const [name,pose] of Object.entries(poses)){
   await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.fov=56;c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},pose)
   await p.waitForTimeout(1200)
   await p.evaluate(()=>{window.qaFrames=[]})
   await p.waitForTimeout(1500)
   const key=phase+'-'+name
   report[key]={pose,...frameStats(await p.evaluate(()=>window.qaFrames))}
   await p.screenshot({path:dir+'-'+key+'.jpg',quality:88})
   writeFileSync(dir+'.json',JSON.stringify(report,null,2)+'\n')
   console.log(key,report[key].frames)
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
  window.qaFeet=()=>{const f=document.querySelector('.walk-toggle')?.dataset.feet;return f?JSON.parse(f):null}
  // The game advances on the requestAnimationFrame timestamp. Timestamp
  // each position on that same timeline. Mutation delivery can lag behind
  // the simulation by a whole render, particularly during shader compilation.
  window.qaTrack=[]
  new MutationObserver(list=>{
    for(const m of list){
      const f=m.target.dataset.feet
      if(f)window.qaTrack.push([document.timeline.currentTime/1000,...JSON.parse(f)])
    }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-feet']})
}
