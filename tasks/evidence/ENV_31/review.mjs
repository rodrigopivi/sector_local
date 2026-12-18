// Run at the repo root. Use RUN=before on 08e5daf and RUN=final on ENV_31.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ENV_31/'+(process.env.RUN??'review')
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const name of (process.env.MODES??'webgpu webgl2').split(' ')){
  const touch=name==='touch',errors=[]
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
  if(name!=='webgpu')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'?quality='+(touch?'low':'high'))
  await page.waitForFunction(()=>window.__camera && window.__residents?.ready && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
  const backend=await page.locator('canvas').getAttribute('data-backend')
  assert.equal(backend,name==='webgpu'?'WebGPU':'WebGL 2')
  await page.waitForTimeout(1800)
  const metrics={backend,errors}
  // Match the walk lens. Jitter the eye by 0.15 mm per frame, well
  // below one pixel at the target. Count large temporal changes in the ROI.
  for(const [label,x,z,u,y,v,fov] of [
   ['corner',-59,-59,-62.65,2,-55.82,45],
   ['flores',68,-59,71.75,2,-56.2,40],
   ['municipal',62,60,58.4,2,63.45,39],
   ['header',-58,1,-61.16,3.67,-1.05,34],
   ['restaurant',-54,-121,-50,4,-126,50],
   ['base',-54,-71,-50,.6,-74,33],
   ['door',3,-120,6,2,-116,42],
   ['columns',56,-64,53,1,-71,46],
  ]){
   if(process.env.VIEW && label!==process.env.VIEW)continue
   const result=await page.evaluate(async([x,z,u,y,v,fov,near])=>{
     const c=window.__camera,canvas=document.querySelector('canvas')
     const sample=document.createElement('canvas')
     sample.width=canvas.width;sample.height=canvas.height
     const ctx=sample.getContext('2d',{willReadFrequently:true})
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     c.near=near;c.fov=fov;c.position.set(x,1.8,z);c.lookAt(u,y,v);c.updateProjectionMatrix()
     await new Promise(r=>setTimeout(r,600))
     let last,changes=0,peak=0
     const bins=new Uint32Array(96*49)
     for(let i=0;i<12;i++){
       c.position.x=x+i*.00015
       await frame();await frame()
       ctx.drawImage(canvas,0,0)
       const rgba=ctx.getImageData(160,110,960,490).data
       if(last){
         let count=0
         for(let j=0;j<rgba.length;j+=4)
           if(Math.abs(rgba[j+1]-last[j+1])>30){
             count++;bins[Math.floor(j/38400)*96+Math.floor((j/4)%960/10)]++
           }
         changes+=count;peak=Math.max(peak,count)
       }
       last=rgba
     }
     const clusters=Array.from(bins,(n,i)=>[n,160+i%96*10,110+Math.floor(i/96)*10])
        .sort((a,b)=>b[0]-a[0]).slice(0,6)
     return {changes,peak,near,clusters}
   },[x,z,u,y,v,fov,Number(process.env.NEAR??.18)])
   metrics[label]=result
   console.log(name,label,result)
   await page.screenshot({path:out+'/'+name+'-'+label+'.jpg',quality:92})
   if(label==='corner'){
     await page.evaluate(()=>window.__aqpDebug.setPerf(true))
     await page.waitForFunction(()=>window.__aqpDebug.perf().frames>=90)
     metrics.live=await page.evaluate(()=>window.__aqpDebug.perf())
     await page.evaluate(()=>window.__aqpDebug.setPerf(false))
   }
  }
  writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
  console.log(name,metrics.live?.meanMs,errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
