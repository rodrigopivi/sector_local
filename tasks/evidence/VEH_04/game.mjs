// VEH_04 evidence: steering stills and reverse timings in the game.
// Run from the repository root: node tasks/evidence/VEH_04/game.mjs
// Headless Chrome (SwiftShader) on the Vite dev server, both renderers.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const out='tasks/evidence/VEH_04/'
const server=await createServer({logLevel:'error',cacheDir:'qa-output/VEH_04/vite',server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const lines=[]
try{
  for(const [name,webgl] of [['gpu',false],['gl',true]]){
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e).slice(0,300)))
    await page.goto(server.resolvedUrls.local[0]+'?play&walkAudit')
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
    await page.evaluate(()=>window.__aqpDebug.go('bici'))
    await page.waitForTimeout(800)
    await page.keyboard.press('KeyE')
    await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:5000})
    const bike=()=>page.evaluate(()=>window.__aqpDebug.bikeState())
    const deg=r=>(r*180/Math.PI).toFixed(1)
    // Walking pace first: full lock is visible as before.
    await page.keyboard.down('KeyA');await page.waitForTimeout(500)
    let b=await bike()
    lines.push(`${name}: at ${b.speed.toFixed(1)} m/s holding A: bars ${deg(b.bars)}°, physical steer ${deg(b.steer)}°`)
    await page.keyboard.up('KeyA')
    // Pedal off onto the north walk, then steer at cruise.
    await page.keyboard.down('KeyW')
    await page.keyboard.down('KeyA');await page.waitForTimeout(650);await page.keyboard.up('KeyA')
    await page.keyboard.down('KeyD');await page.waitForTimeout(1150);await page.keyboard.up('KeyD')
    await page.waitForTimeout(1000)
    await page.keyboard.down('KeyD');await page.waitForTimeout(450)
    b=await bike()
    await page.screenshot({path:`${out}${name}-1-steer-at-speed.jpg`,type:'jpeg',quality:80})
    lines.push(`${name}: at ${b.speed.toFixed(1)} m/s holding D: bars ${deg(b.bars)}°, physical steer ${deg(b.steer)}°, lean ${deg(b.lean)}°`)
    // Orbit the camera to the front quarter, then steer again at cruise.
    await page.mouse.move(640,400);await page.mouse.down()
    for(let i=1;i<=20;i++)await page.mouse.move(640+i*24,400)
    await page.mouse.up()
    await page.keyboard.up('KeyD');await page.waitForTimeout(500)
    await page.keyboard.down('KeyA');await page.waitForTimeout(450)
    await page.screenshot({path:`${out}${name}-1b-steer-front.jpg`,type:'jpeg',quality:80})
    await page.keyboard.up('KeyA');await page.keyboard.up('KeyW')
    // Brake to a stop and walk back with S held, then W.
    await page.keyboard.down('KeyS')
    const t0=Date.now()
    await page.waitForFunction(()=>window.__aqpDebug.bikeState().speed<-.05,null,{timeout:8000})
    const backAfter=(Date.now()-t0)/1000
    await page.waitForTimeout(800)
    b=await bike()
    await page.screenshot({path:`${out}${name}-2-walking-back.jpg`,type:'jpeg',quality:80})
    await page.keyboard.up('KeyS');await page.keyboard.down('KeyW')
    const forward=await page.evaluate(()=>new Promise(done=>{
      const t0=performance.now()
      const tick=()=>{const s=window.__aqpDebug.bikeState();if(s.speed>0)done((performance.now()-t0)/1000);else requestAnimationFrame(tick)}
      tick()
    }))
    await page.waitForTimeout(600)
    const after=await bike()
    await page.keyboard.up('KeyW')
    lines.push(`${name}: S from cruise rolls back after ${backAfter.toFixed(2)} s (stop and walk back), back at ${b.speed.toFixed(2)} m/s; W then moves forward after ${forward.toFixed(2)} s, ${after.speed.toFixed(1)} m/s 0.6 s later; page errors ${errors.length}`)
    console.log(lines.slice(-3).join('\n'))
    await page.close()
  }
  writeFileSync(out+'game.txt',lines.join('\n')+'\n')
}finally{await browser.close();await server.close()}
