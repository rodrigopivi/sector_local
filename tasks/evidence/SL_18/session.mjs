import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
const {cityId,seed,version}=data
const save=JSON.stringify({cityId,seed,version,completed:[{id:'M01',clean:true,pressure:0,evidence:data.missions[0].stages.map(s=>s.events[0])}]})
const key='sectorlocal.campaign.v1.arequipa'
try{
 for(const gl of [true,false])for(const touch of [false,true]){
  const name=(gl?'gl':'gpu')+(touch?'-touch':'')
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:600},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  await page.addInitScript(instrument,gl)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Campaña'))console.error(m.text())})
  const shot=async id=>page.screenshot({path:'qa-output/SL_18/'+name+'-'+id+'.jpg',quality:86})
  async function load(query){
    await page.goto(url+'?walkAudit&quality=low&'+query)
    await page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
    await page.waitForTimeout(1200)
  }
  const feet=()=>page.locator('.walk-toggle').getAttribute('data-feet')
  const light=()=>page.locator('.lighting').getAttribute('data-opening')
  const button=page.locator('.opening button')
  const action=async code=>{
    if(touch)await button.tap()
    else await page.keyboard.press(code)
    await page.waitForTimeout(350)
  }
  const metrics=async label=>{
    await page.evaluate(()=>window.qaFrames=[])
    await page.waitForTimeout(1300)
    console.log(JSON.stringify({name,label,backend:await page.locator('canvas').first().getAttribute('data-backend'),...frameStats(await page.evaluate(()=>window.qaFrames))}))
  }
  await load(process.env.BASE?'play':'campaign=opening')
  if(process.env.BASE){
    await shot('before')
    await metrics('before')
    await page.close()
    continue
  }
  const view=()=>page.locator('.walk-toggle').getAttribute('data-view')
  const original=await view()
  assert.ok(original)
  const spawn=await feet()
  console.log(name,spawn,await page.locator('.opening').textContent({timeout:4000}))
  await shot('ready')
  await action('e')
  assert.equal(await light(),'Bright Day')
  await shot('active')
  await metrics('active')
  if(touch)await page.locator('.pause').tap()
  else await page.keyboard.press('p')
  await page.locator('#game-language').selectOption('en')
  if(touch)await page.locator('.walk-pause button[autofocus]').tap()
  else await page.keyboard.press('p')
  assert.match(await button.textContent(),/Leave/)
  if(!touch){
    await page.mouse.move(500,320)
    await page.mouse.wheel(0,180)
    await page.waitForTimeout(200)
    assert.notEqual(await view(),original)
  }
  await page.keyboard.down('w')
  await page.waitForTimeout(600)
  await page.keyboard.up('w')
  assert.notEqual(await feet(),spawn)
  await action('q')
  assert.equal(await feet(),spawn)
  assert.equal(await view(),original)
  assert.equal(await light(),null)
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null)
  if(!touch){
    await page.locator('.lighting button').last().click()
    await page.locator('.weather').click()
    const rain=on=>page.waitForSelector('.weather[aria-pressed="'+on+'"]',{state:'attached'})
    await rain(true)
    await action('e')
    await rain(false)
    await action('q')
    await rain(true)
    assert.equal(await page.locator('.lighting button').last().getAttribute('aria-pressed'),'true')
    await action('e')
    await page.keyboard.press('Escape')
    assert.equal(await light(),null)
    await page.waitForSelector('.walking',{state:'detached'})
  }
  await page.evaluate(([k,s])=>localStorage.setItem(k,s),[key,save])
  await load('campaign=opening')
  await action('e')
  assert.equal(await light(),'Sunny Afternoon')
  await shot('second')
  await action('q')
  await load('campaign=opening&replay=M01')
  assert.match(await page.locator('.opening small').textContent(),/Replay/)
  await action('e')
  assert.equal(await light(),'Bright Day')
  await action('q')
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),save)
  if(!touch)for(const query of ['play','campaign=opening&pilot=mercaderes&play']){
    await load(query)
    assert.equal(await page.locator('.opening').count(),0)
  }
  assert.deepEqual(errors,[])
  console.log(name,'passed')
  await page.close()
 }
}finally{await browser.close();await server.close()}
