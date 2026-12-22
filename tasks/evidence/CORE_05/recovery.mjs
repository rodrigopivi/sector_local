import {serve,launch,instrument} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
const out='qa-output/CORE_05/'
try{
 for(const gl of [true,false]){
  const name=gl?'gl':'gpu'
  const page=await browser.newPage({viewport:gl?{width:844,height:390}:{width:960,height:600},hasTouch:gl,isMobile:gl,reducedMotion:'reduce'})
  await page.addInitScript(instrument,gl)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/Invalid ShaderModule|Error while parsing|Invalid RenderPipeline/.test(m.text()))errors.push(m.text())})
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url())})
  const shot=async key=>page.screenshot({path:out+name+'-'+key+'.jpg',quality:86})
  const play=url+'?play&walkAudit&quality=low'
  const ready=()=>page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
  if(process.env.BASE){
    await page.goto(play)
    await ready()
    await page.waitForTimeout(2000)
    await page.keyboard.press('p')
    await shot('before')
    await page.close()
    continue
  }
  await page.route('**/diff-*.jpg',async r=>{
    await new Promise(resolve=>setTimeout(resolve,1700))
    await r.abort()
  },{times:1})
  await page.goto(play)
  await page.waitForSelector('.city-load progress[value="2"]')
  await shot('loading')
  await page.waitForSelector('.city-load button')
  await shot('retry')
  await page.locator('.city-load button').click()
  await ready()
  await page.waitForTimeout(2000)
  const bytes=await page.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((sum,e)=>sum+e.transferSize,0))
  assert.ok(bytes<30000000)
  const stages=await page.evaluate(()=>performance.getEntriesByType('mark').filter(m=>m.name.startsWith('city-')).map(m=>m.name))
  assert.deepEqual(stages,[...Array.from({length:8},(_,i)=>'city-stage-'+i),'city-ready'])
  console.log(name,'retry',bytes)
  await page.keyboard.press('p')
  await shot('settings')
  await page.route('**/arm-*.ktx2',r=>r.abort(),{times:1})
  const quality=page.locator('#game-quality')
  const state=async value=>page.waitForSelector('canvas[data-paving="'+value+'"]')
  await quality.selectOption('high')
  await state('fallback')
  await page.keyboard.press('p')
  await page.locator('.quality-note button').first().click()
  await state('high')
  await page.keyboard.press('p')
  for(const tier of ['medium','low','high','medium','high','low']){
    await quality.selectOption(tier)
    await state(tier==='high'?'high':'low')
    assert.equal(await page.locator('canvas').getAttribute('data-quality'),tier)
  }
  await page.keyboard.press('p')
  await page.locator('.lighting button').last().click()
  await page.locator('.weather').click()
  await page.waitForSelector('.weather[aria-pressed=true]')
  await page.waitForTimeout(1400)
  await shot('low-rain')
  console.log(name,'paving recovery and changes')
  await page.route('**/*.hdr',r=>r.abort(),{times:1})
  await page.goto(play)
  await ready()
  await page.waitForSelector('canvas[data-environment=fallback]')
  await page.waitForTimeout(1500)
  await shot('fallback')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.qaFeet()[2]<34.5)
  await page.keyboard.up('w')
  await page.locator('.quality-note button').first().click()
  await ready()
  await page.waitForFunction(()=>!document.querySelector('canvas').dataset.environment)
  console.log(name,'HDR recovery',errors)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
