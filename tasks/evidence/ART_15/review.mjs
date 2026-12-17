// Run at the repo root. Use RUN=before on 4b08aae and RUN=after on ART_15.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ART_15/'+(process.env.RUN??'review')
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
  await page.evaluate(()=>{window.__residentsLive=true})
  const metrics={backend,errors}
  for(const phase of [0,4]){
   if(phase){
    await page.locator('.lighting button').nth(4).click()
    await page.waitForFunction(()=>Number(document.querySelector('.lighting').dataset.phase)===4)
    await page.locator('.weather').click()
    await page.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')
   }
   for(const [label,x,z,u,v,fov] of [['west',-45.45,-120.66,-46,-123.15,42],['wall',-19.4,-120.8,-19,-118,44],['solo',26.3,-120.5,27,-123.15,44],['lane',-49,-120.55,-27,-121,56],['east',47.4,-120.6,48,-118,44],['centre',6,-120.55,5.4,-123.15,44]]){
    if((touch||phase)&&!['west','lane'].includes(label))continue
    await page.evaluate(([x,z,u,v,fov])=>{
     const c=window.__camera
     c.position.set(x,1.46,z);c.lookAt(u,1.04,v);c.fov=fov;c.updateProjectionMatrix()
    },[x,z,u,v,fov])
    await page.waitForTimeout(650)
    const key=(phase?'night-':'day-')+label
    await page.screenshot({path:out+'/'+name+'-'+key+'.jpg',type:'jpeg',quality:90})
    if(label==='lane'){
     await page.evaluate(()=>window.__aqpDebug.setPerf(true))
     await page.waitForFunction(()=>window.__aqpDebug.perf().frames>=90)
     metrics[key]=await page.evaluate(()=>window.__aqpDebug.perf())
     await page.evaluate(()=>window.__aqpDebug.setPerf(false))
    }
   }
  }
  writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
  console.log(name,metrics['day-lane'].meanMs,errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
