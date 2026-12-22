import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 for(const before of [true,false]){
  const {server,url}=await serve(resolve(before?process.env.BASE:'dist'))
  try{
   for(const mobile of [true,false]){
    const viewport=mobile?{width:844,height:390}:{width:960,height:600}
    const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
    await page.addInitScript(instrument,mobile)
    const name=(before?'before':'after')+(mobile?'-phone':'-desktop')
    const shot=async label=>page.screenshot({path:'qa-output/UI_03/'+name+'-'+label+'.jpg',quality:84})
    const menu=page.locator('.lighting'),rain=page.locator('.weather')
    const shown=before||!mobile
    await page.goto(url+'?quality=low&walkAudit&campaign=opening')
    await page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
    await page.waitForTimeout(1300)
    await shot('ready')
    assert.equal(await menu.isVisible(),shown)
    await page.evaluate(()=>window.qaFrames=[])
    await page.waitForTimeout(1200)
    console.log(JSON.stringify({name,backend:await page.locator('canvas').first().getAttribute('data-backend'),...frameStats(await page.evaluate(()=>window.qaFrames))}))
    if(!before){
      assert.match(await page.locator('.opening-info span').innerText(),/palomas/)
      await page.locator('.pause').click()
      await page.locator('#game-language').selectOption('en')
      await page.locator('.walk-pause button[autofocus]').click()
      await page.waitForSelector('.opening button:enabled')
      assert.match(await page.locator('.opening-info span').innerText(),/pigeons/)
      if(mobile){
        await page.setViewportSize({width:568,height:320})
        await shot('small')
        await page.setViewportSize(viewport)
      }
      await page.locator('.opening button').click()
      assert.equal(await menu.getAttribute('data-opening'),'Bright Day')
      await page.locator('.opening button').click()
      assert.equal(await menu.getAttribute('data-opening'),null)
    }
    await page.locator('.walk-toggle').click()
    await page.waitForSelector('.walking',{state:'detached'})
    assert.equal(await menu.isVisible(),shown)
    await menu.locator('button').last().evaluate(b=>b.click())
    assert.equal(await rain.isVisible(),shown)
    await page.locator('.walk-toggle').click()
    assert.equal(await rain.isVisible(),shown)
    assert.equal(await menu.isVisible(),shown)
    await page.close()
   }
  }finally{await server.close()}
 }
}finally{await browser.close()}
