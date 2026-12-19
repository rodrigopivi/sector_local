// VEH_03 evidence: hold W + Shift in the game and record the bicycle every
// frame. Run from the repository root: node tasks/evidence/VEH_03/sprint.mjs
// Headless Chrome (SwiftShader) on the Vite dev server, both renderers.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const out='tasks/evidence/VEH_03/'
const server=await createServer({logLevel:'error',cacheDir:'qa-output/VEH_03/vite',server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const lines=[]
try{
  for(const [name,webgl] of [['gpu',false],['gl',true]].filter(([n])=>!process.env.ONLY||process.env.ONLY===n)){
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
    await page.evaluate(()=>{
      window.__ride=[]
      const t0=performance.now()
      const tick=()=>{const s=window.__aqpDebug.bikeState();if(s)window.__ride.push({t:(performance.now()-t0)/1000,speed:s.speed,standing:s.standing,cadence:s.cadence,x:s.x,z:s.z,stopped:s.stopped});requestAnimationFrame(tick)}
      requestAnimationFrame(tick)
    })
    // Pedal off, swerving round the parked bicycle ahead onto the north
    // walk (as tests/riding.integration.test.mjs), then hold Shift too.
    await page.keyboard.down('KeyW')
    await page.keyboard.down('KeyA');await page.waitForTimeout(650);await page.keyboard.up('KeyA')
    await page.keyboard.down('KeyD');await page.waitForTimeout(1150);await page.keyboard.up('KeyD')
    await page.keyboard.down('ShiftLeft')
    await page.waitForTimeout(+(process.env.STAND||450))
    await page.screenshot({path:`${out}${name}-1-standing.jpg`,type:'jpeg',quality:80})
    await page.waitForFunction(()=>!window.__aqpDebug.bikeState().standing,null,{timeout:6000}).catch(()=>{})
    await page.waitForTimeout(+(process.env.SEATED||300))
    await page.screenshot({path:`${out}${name}-2-seated-sprint.jpg`,type:'jpeg',quality:80})
    await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft')
    await page.keyboard.down('KeyS');await page.waitForTimeout(1500);await page.keyboard.up('KeyS')
    const ride=await page.evaluate(()=>window.__ride)
    let flips=0,spinFlips=0,last=false,spin=false
    for(const r of ride){if(r.standing!==last){flips++;last=r.standing};const on=r.cadence>0;if(on!==spin){spinFlips++;spin=on}}
    const top=Math.max(...ride.map(r=>r.speed))
    const at=v=>ride.find(r=>r.speed>=v)?.t
    const stops=[...new Set(ride.map(r=>r.stopped).filter(Boolean))]
    const line=`${name}: top ${top.toFixed(2)} m/s (${(top*3.6).toFixed(1)} km/h); 5 m/s at ${at(5)?.toFixed(2)} s, 8 m/s at ${at(8)?.toFixed(2)} s, 10.4 m/s at ${at(10.4)?.toFixed(2)} s; stops ${stops.join(' ')||'none'}; `+
      `standing changed ${flips} times, cadence started/stopped ${spinFlips} times over ${ride.length} frames; page errors ${errors.length}`
    console.log(line);lines.push(line)
    writeFileSync(`${out}${name}-trace.csv`,'t,x,z,speed,standing,cadence\n'+ride.filter((_,i)=>i%3===0).map(r=>`${r.t.toFixed(2)},${r.x.toFixed(1)},${r.z.toFixed(1)},${r.speed.toFixed(2)},${+r.standing},${r.cadence.toFixed(0)}`).join('\n')+'\n')
    await page.close()
  }
  writeFileSync(out+'sprint.txt',lines.join('\n')+'\n')
}finally{await browser.close();await server.close()}
