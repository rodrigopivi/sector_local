import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
const out='qa-output/SL_21/'
try{
 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:600},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(instrument,touch)
  const name=touch?'phone':'desktop'
  async function load(query){
    await page.goto(url+'?quality=low&walkAudit&play&'+query)
    await page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
    await page.waitForTimeout(1500)
  }
  const mode=()=>page.locator('.view-controls').getAttribute('data-mode')
  const view=()=>page.locator('.walk-toggle').getAttribute('data-view')
  const change=async (key='v')=>{
    if(touch)await page.locator(key==='v'?'.view-cycle':'.view-side').tap()
    else await page.keyboard.press(key)
    await page.waitForTimeout(touch?200:900)
  }
  async function shot(id){
    await page.screenshot({path:out+name+'-'+id+'.jpg',quality:87})
    await page.evaluate(()=>window.qaFrames=[])
    await page.waitForTimeout(1000)
    console.log(JSON.stringify({name,id,backend:await page.locator('canvas').first().getAttribute('data-backend'),...frameStats(await page.evaluate(()=>window.qaFrames))}))
  }
  await load('camera=lab')
  if(process.env.BASE){await shot('before');await page.close();continue}
  assert.equal(await mode(),'third')
  const start=await view()
  await shot('third')
  await change()
  assert.equal(await mode(),'ots')
  await shot('right')
  const right=JSON.parse(await view())
  if(touch){
    await page.locator('.view-zoom').tap()
    await page.waitForTimeout(250)
    assert.ok(JSON.parse(await view()).at(-1)<30)
    await page.locator('.view-zoom').tap()
  }
  await change('x')
  await shot('left')
  assert.ok(right[0]>0&&JSON.parse(await view())[0]<0)
  await change()
  assert.equal(await mode(),'fps')
  await shot('fps')
  await page.keyboard.press('p')
  await page.keyboard.press('v')
  assert.equal(await mode(),'fps')
  await page.keyboard.press('p')
  await change()
  assert.equal(await view(),start)
  if(!touch){
    await page.mouse.move(500,280)
    await page.mouse.down({button:'right'})
    await page.waitForTimeout(850)
    assert.equal(await mode(),'ots')
    await page.mouse.wheel(0,-200)
    await page.waitForTimeout(700)
    assert.ok(JSON.parse(await view()).at(-1)<48)
    await page.mouse.up({button:'right'})
    await page.waitForTimeout(900)
    assert.equal(await mode(),'third')
  }
  await change()
  const origin=JSON.parse(await view())
  await page.keyboard.down('d')
  await page.waitForTimeout(500)
  await page.keyboard.up('d')
  const moved=JSON.parse(await view())
  assert.ok(moved[0]>origin[0])
  assert.deepEqual(moved.slice(3,7),origin.slice(3,7))
  await load('camera=lab&campaign=opening')
  assert.equal(await page.locator('.view-cycle').isVisible(),false)
  const original=await view()
  await page.locator('.opening button').click()
  await page.waitForSelector('.view-cycle')
  await change()
  assert.equal(await mode(),'ots')
  await shot('mission')
  await change()
  assert.equal(await mode(),'third')
  await change()
  await page.locator('.opening button').click()
  await page.waitForTimeout(450)
  assert.equal(await view(),original)
  assert.equal(await page.locator('.view-cycle').isVisible(),false)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close();await server.close()}
