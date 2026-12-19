// VEH_02 browser check: get on each main-plaza bicycle parked against a lamp
// and ride it away. Headless Chrome (SwiftShader), Vite dev server.
//   node tasks/evidence/VEH_02/lamp.mjs [gpu|gl]
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
const backend=process.argv[2]??'gl'
const out='tasks/evidence/VEH_02/'
const dev=await createServer({cacheDir:resolve('qa-output/VEH_02/vite'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e).slice(0,300)))
  if(backend==='gl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(dev.resolvedUrls.local[0]+'?play&walkAudit')
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:240000})
  const {parked}=await page.evaluate(async()=>({parked:(await import('/src/vehicles/parking.ts')).parkedBicycles.filter(b=>b.stand==='lamp')}))
  for(const b of parked){
    // Stand on the open side, away from the post.
    const side=b.lean>0?-1:1,r={x:Math.cos(b.yaw),z:-Math.sin(b.yaw)}
    await page.evaluate(async([x,z,yaw])=>{(await import('/src/debug/hooks.ts')).walkHook().place(x,z,yaw)},[b.x+r.x*side*.75,b.z+r.z*side*.75,b.yaw])
    await page.waitForTimeout(800)
    await page.keyboard.press('KeyE')
    const s0=await page.evaluate(()=>window.__aqpDebug.bikeState())
    if(s0?.bike!==b.id)throw new Error('mounted '+s0?.bike+' not '+b.id)
    await page.waitForTimeout(400)
    await page.screenshot({path:`${out}${backend}-${b.id}-mount.jpg`,quality:80})
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding')
    const start=await page.evaluate(()=>window.__aqpDebug.bikeState())
    // Away from the post: steer to the open side while pedalling.
    const turn=side>0?'KeyD':'KeyA'
    await page.keyboard.down('KeyW');await page.keyboard.down(turn)
    await page.waitForTimeout(500)
    await page.keyboard.up(turn)
    await page.waitForTimeout(2500)
    await page.keyboard.up('KeyW')
    const end=await page.evaluate(()=>window.__aqpDebug.bikeState())
    const d=Math.hypot(end.x-b.x,end.z-b.z)
    console.log(backend,b.id,'freed',Math.hypot(start.x-b.x,start.z-b.z).toFixed(2),'m; rode to',d.toFixed(2),'m from the spot at',end.speed.toFixed(2),'m/s',end.stopped??'')
    await page.keyboard.down('KeyS')
    await page.waitForFunction(()=>Math.abs(window.__aqpDebug.bikeState().speed)<.05)
    await page.keyboard.up('KeyS')
    await page.waitForTimeout(500)
    await page.evaluate(()=>window.__aqpDebug.dismount())
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null)
  }
  console.log('errors',errors.length?errors:'none')
}finally{
  await browser.close()
  await dev.close()
}
