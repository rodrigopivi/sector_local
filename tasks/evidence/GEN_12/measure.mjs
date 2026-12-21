import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const base=process.argv[2]??'http://127.0.0.1:4173/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const backend of ['WebGPU','WebGL 2']){
 for(let run=0;run<3;run++)for(const name of ['ordinary','mercaderes','portales']){
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(gl=>{
    if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
    let n=33
    Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  },backend==='WebGL 2')
  const ordinary=name==='ordinary'
  await page.goto(base+'?quality=low&play&walkAudit'+(ordinary?'':'&pilot='+name))
  await page.waitForSelector('.walking .walk-toggle',{timeout:60000})
  const start=await page.evaluate(()=>{
    const entries=performance.getEntriesByType('resource')
    return {backend:document.querySelector('canvas').dataset.backend,hook:!!window.__aqpDebug,
      packs:entries.filter(e=>e.name.includes('/pilot/')||e.name.includes('/pilot-')).map(e=>new URL(e.name).pathname),
      bytes:entries.reduce((a,b)=>a+b.transferSize,0),ready:Math.round(performance.now())}
  })
  assert.equal(start.backend,backend)
  assert.equal(start.hook,false)
  assert.equal(start.packs.length,ordinary?0:2)
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready')
  await page.waitForTimeout(800)
  if(!ordinary){
    await page.keyboard.down('w')
    await page.waitForFunction(()=>document.querySelector('.explore').textContent==='Saludar')
    await page.keyboard.up('w')
  }
  await page.evaluate(()=>{
    window.gaps=[]
    let last=performance.now()
    const loop=()=>{const t=performance.now();window.gaps.push(t-last);last=t;requestAnimationFrame(loop)}
    requestAnimationFrame(loop)
  })
  if(!ordinary){await page.keyboard.press('e');await page.locator('dialog[open]').waitFor()}
  await page.waitForFunction(()=>window.gaps.length>=90)
  const frames=await page.evaluate(()=>window.gaps.slice(0,90).sort((a,b)=>a-b))
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({run,name,...start,p95:+frames[85].toFixed(2),worst:+frames.at(-1).toFixed(2)}))
  await page.close()
 }
}
}finally{await browser.close()}
