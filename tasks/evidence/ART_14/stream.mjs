// After npm run build, exercise the production stream with a delayed face
// atlas and a missing body file. Results go in ignored scratch space.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const out='qa-output/ART_14/stream'
mkdirSync(out,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const runs=[]
try{
  for(const mode of ['desktop','touch','missing']){
    const touch=mode==='touch',missing=mode==='missing'
    const page=await browser.newPage(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:720}})
    if(touch)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',m=>{
      if(m.type()==='error' && !(missing && m.text().includes('404')))errors.push(m.text())
    })
    let release
    const hold=new Promise(resolve=>{release=resolve})
    if(missing)await page.route(/residents-[^/]+\.bin$/,r=>r.fulfill({status:404,body:'missing'}))
    else await page.route(/faces-[^/]+\.webp$/,async r=>{await hold;await r.continue()})
    await page.goto(server.resolvedUrls.local[0]+'?walkAudit&play&quality='+(touch?'low':'high'))
    const canvas=page.locator('canvas')
    await page.waitForSelector('canvas[data-residents]',{timeout:90000})
    const backend=await canvas.getAttribute('data-backend')
    assert.equal(backend,touch?'WebGL 2':'WebGPU')
    if(missing)await page.waitForSelector('canvas[data-residents="failed"]')
    else assert.equal(await canvas.getAttribute('data-residents'),'loading')
    // Movement remains usable without the body file or the face atlas.
    const toggle=page.locator('.walk-toggle')
    await page.waitForFunction(()=>document.querySelector('.walk-toggle')?.dataset.feet)
    const start=JSON.parse(await toggle.getAttribute('data-feet'))
    await page.keyboard.down('w')
    await page.waitForFunction(z=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[2]<z-1,start[2])
    await page.keyboard.up('w')
    assert.equal(await canvas.getAttribute('data-residents'),missing?'failed':'loading')
    release()
    if(!missing){
      await page.waitForSelector('canvas[data-residents="ready"]',{timeout:90000})
      await page.waitForTimeout(700)
      await page.screenshot({path:out+'/'+mode+'.jpg',type:'jpeg',quality:87})
    }
    const requests=await page.evaluate(()=>{
      const load=performance.getEntriesByType('navigation')[0].loadEventStart
      return performance.getEntriesByType('resource').filter(e=>/\/(faces|clothes|residents)-[^/]+\.(bin|webp)$/.test(e.name))
        .map(e=>({file:e.name.split('/').at(-1),msAfterLoad:e.startTime-load}))
    })
    if(!missing)assert.equal(requests.length,3)
    assert.ok(requests.every(r=>r.msAfterLoad>=0))
    assert.deepEqual(errors,[])
    runs.push({mode,backend,status:await canvas.getAttribute('data-residents'),requests,errors})
    await page.close()
  }
  writeFileSync(out+'/runs.json',JSON.stringify(runs,null,2)+'\n')
  console.log(runs)
}finally{await browser.close();await server.close()}
