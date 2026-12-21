// Same walking camera, same Mercaderes coordinates, with and without GEN_12.
// Use the existing development placement hook. Never bundle it in production.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/GEN_12/matched'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const mode of ['gpu','gl'])for(let run=0;run<3;run++)for(const active of [false,true]){
 const page=await browser.newPage({viewport:{width:960,height:600}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(gl=>{
   if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
   let i=33
   Math.random=()=>((i=(Math.imul(i,1664525)+1013904223)>>>0)/4294967296)
 },mode==='gl')
 await page.goto('http://127.0.0.1:5173/?quality=low&play&walkAudit'+(active?'&pilot=mercaderes':''))
 await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&window.__residents.ready)
 // Allow background street compilation to finish before a debug teleport.
 await page.waitForTimeout(3000)
 await page.evaluate(async()=>{
   const walk=(await import('/src/debug/hooks.ts')).walkHook()
   walk.place(121.81886444567232,-66.60422294080773,0)
 })
 await page.waitForTimeout(1500)
 const info=await page.evaluate(async()=>{
   const gaps=[]
   for(let i=0,last=0;i<91;i++){
     const t=await new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
     if(last)gaps.push(t-last)
     last=t
   }
   const {backend,drawCalls,triangles,geometries,textures}=window.__aqpDebug.perf()
   return {backend,drawCalls,triangles,geometries,textures,
    position:window.__camera.position.toArray(),rotation:window.__camera.quaternion.toArray(),
    p95:+gaps.sort((a,b)=>a-b)[85].toFixed(2),worst:+gaps.at(-1).toFixed(2)}
 })
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({run,active,...info}))
 if(!run)await page.screenshot({path:out+'/'+mode+(active?'-on':'-off')+'.jpg',quality:90})
 await page.close()
}
}finally{await browser.close()}
