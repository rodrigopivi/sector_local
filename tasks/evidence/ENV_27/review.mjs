// From the project root: node tasks/evidence/ENV_27/review.mjs
// The development hook only places the starting camera for each shot or run.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdirSync,writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ENV_27/'+(process.env.RUN??'review')
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const name of (process.env.MODES??'webgpu webgl2 touch').split(' ')){
    const touch=name==='touch',errors=[]
    const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
    if(!name.startsWith('webgpu'))await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==="error"||m.type()==="warning")console.log(m.text().slice(0,350))})
    await page.goto(server.resolvedUrls.local[0]+'?play&walkAudit&quality='+(touch||name.endsWith('-low')?'low':'high'))
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:120000})
    const backend=await page.locator('canvas').getAttribute('data-backend')
    assert.equal(backend,name.startsWith('webgpu')?'WebGPU':'WebGL 2')
    await page.evaluate(async()=>{window.hook=(await import('/src/debug/hooks.ts')).walkHook()})
    const place=(x,z,yaw)=>page.evaluate(a=>window.hook.place(...a),[x,z,yaw])
    const shot=async label=>{
      await page.waitForTimeout(450)
      await page.screenshot({path:out+'/'+name+'-'+label+'.jpg',type:'jpeg',quality:90})
    }
    const metrics={backend,errors}
    const light=async phase=>{
      await page.locator('.lighting button').nth(phase).click()
      await page.waitForFunction(p=>Number(document.querySelector('.lighting').dataset.phase)===p,phase,{timeout:60000})
    }
    const rain=async on=>{
      assert.equal(await page.locator('.weather').getAttribute('aria-pressed'),String(!on))
      await page.locator('.weather').click()
      await page.waitForFunction(w=>document.querySelector('.weather').getAttribute('aria-pressed')===String(w),on,{timeout:60000})
    }
    const lane=()=>place(-43,-120.6,-Math.PI/2)
    const measure=async label=>{
      await page.evaluate(()=>{document.activeElement.blur();window.__aqpDebug.setPerf(true)})
      if(touch)await page.locator('.jump').tap()
      else await page.keyboard.press('Space')
      await page.waitForFunction(()=>window.hook.player.airborne,null,{timeout:4000})
      await page.waitForTimeout(3500)
      assert.equal(await page.locator('.weather').getAttribute('aria-pressed'),String(label==='wet'))
      metrics[label]=await page.evaluate(()=>window.__aqpDebug.perf())
      await page.evaluate(()=>window.__aqpDebug.setPerf(false))
    }
    await lane()
    await shot('dawn')
    for(const i of (touch||process.env.QUICK?[4]:[1,2,3,4])){
      await light(i)
      await shot('dry-'+i)
      if(i===4)await measure('dry')
      await rain(true)
      await shot('wet-'+i)
      if(i===4){
        await measure('wet')
        for(const [label,x,z,yaw] of [['reverse',39,-120.6,Math.PI/2],['side',-54,-77,0],['francisco',62,-78,0],['gate',6,-121,Math.PI],['table',-30.2,-120.6,0],['nave',6,-80,0]]){
          await place(x,z,yaw)
          await shot(label)
        }
      }
      await rain(false)
    }
    await light(0)
    await lane()
    await shot('restored')
    assert.equal(await page.locator('.weather').isVisible(),false)
    if(!touch){
      await page.locator('.walk-toggle').click()
      await page.evaluate(async()=>{
        const {frontage,portalDimensions}=await import('/src/portalStairs.ts')
        const edge=frontage('San Agustín')
        const point=edge.world(edge.length/2-2,-2.6)
        const c=window.__camera
        c.position.set(point.x,portalDimensions.floor*2+1.66,point.z)
        c.lookAt(-54,2,-98)
        c.updateMatrixWorld()
        window.dispatchEvent(new Event('resize'))
      })
      await shot('roof')
    }
    writeFileSync(out+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
    console.log(name,metrics.dry.meanMs,metrics.wet.meanMs,errors.length)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();await server.close()}
