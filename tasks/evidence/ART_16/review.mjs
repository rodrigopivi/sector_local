// Run at the repo root. Use RUN=before on c3f433d and RUN=after on ART_16.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ART_16/'+(process.env.RUN??'review')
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
   ['elder',3,.25,.94],['profile',3,1.08,.94],['walker',5,.3,1],['portrait',9,.3,1.2],
   ['seated',17,.47,1.8],['standing',1,.25,4.8],['lane',0,0,0],
  ]){
   if(touch && !['elder','lane'].includes(label))continue
   await page.evaluate(([index,angle,distance])=>{
    const c=window.__camera,r=window.__residents,p=r.people[index]
    const target=r.rigs[index].head.getWorldPosition(c.position.clone())
    target.y+=distance>3?-.58:.11
    const a=p.yaw+angle
    c.position.set(target.x-Math.sin(a)*distance,target.y+.04,target.z-Math.cos(a)*distance)
    c.lookAt(target);c.fov=distance>3?31:26
    if(!distance){c.position.set(-49,1.46,-120.55);c.lookAt(-27,1.04,-121);c.fov=56;window.__residentsLive=true}
    c.updateProjectionMatrix()
   },[index,angle,distance])
   await page.waitForTimeout(600)
   await page.screenshot({path:out+'/'+name+'-'+label+'.jpg',type:'jpeg',quality:94})
   if(label==='lane'){
    await page.evaluate(()=>window.__aqpDebug.setPerf(true))
    await page.waitForFunction(()=>window.__aqpDebug.perf().frames>=90)
    metrics.lane=await page.evaluate(()=>window.__aqpDebug.perf())
   }
  }
  writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
  console.log(name,metrics.lane.meanMs,errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
