// Run at the repo root. Use RUN=before on 3750ffe and RUN=after on ART_17.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ART_17/'+(process.env.RUN??'review')
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const name of (process.env.MODES??'webgpu webgl2 touch').split(' ')){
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
  for(const [label,index,angle,distance] of [
   ['east',8,.84,3.85],['west',9,-1.2,3.7],['boy',2,-.38,4.2],['girl',4,.45,3.85],
   ['clothes',6,-.4,4.2],['live',8,.82,5.1],
  ]){
   if(touch && !['east','boy','live'].includes(label))continue
   await page.evaluate(([index,angle,distance,label])=>{
    const c=window.__camera,r=window.__residents,p=r.people[index]
    const a=p.yaw+angle
    const offset=index===8||index===9?.45:0
    const x=p.x-Math.sin(p.yaw)*offset,z=p.z-Math.cos(p.yaw)*offset
    c.position.set(x-Math.sin(a)*distance,1.38,z-Math.cos(a)*distance)
    c.lookAt(x,.91,z);c.fov=32
    if(label==='live')window.__residentsLive=true
    c.updateProjectionMatrix()
   },[index,angle,distance,label])
   await page.waitForTimeout(600)
   await page.screenshot({path:out+'/'+name+'-'+label+'.jpg',type:'jpeg',quality:94})
   if(label==='live'){
    await page.evaluate(()=>window.__aqpDebug.setPerf(true))
    await page.waitForFunction(()=>window.__aqpDebug.perf().frames>=90)
    metrics.live=await page.evaluate(()=>window.__aqpDebug.perf())
   }
  }
  writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
  console.log(name,metrics.live.meanMs,errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
