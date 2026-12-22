import {launch,serve,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  await page.addInitScript(instrument,false)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url+'?play&quality=low&walkAudit')
  await page.waitForSelector('canvas[data-residents=ready]')
  await page.waitForTimeout(3500)
  await page.evaluate(()=>window.qaFrames=[])
  await page.waitForTimeout(5000)
  console.log(frameStats(await page.evaluate(()=>window.qaFrames)))
  if(!process.env.BASE){
    await page.goto(url+'?quality=low&walkAudit&pilot=mercaderes')
    await page.waitForSelector('.walking .walk-toggle')
    await page.waitForTimeout(1500)
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(()=>document.querySelector('.explore').textContent==='Saludar')
    }finally{await page.keyboard.up('w')}
    await page.keyboard.press('p')
    await page.selectOption('#game-language','en')
    await page.getByText('Resume',{exact:true}).click()
    await page.waitForFunction(()=>document.querySelector('.explore').textContent==='Greet')
    await page.keyboard.press('e')
    const dialog=page.locator('dialog[open]')
    assert.equal(await dialog.getAttribute('lang'),'en')
    assert.equal(await dialog.locator('strong').textContent(),'Shopkeeper')
    assert.equal(await dialog.locator('p').textContent(),'Good morning. Looking for the plaza?')
    await dialog.locator('button').last().click()
    assert.equal(await dialog.locator('strong').textContent(),'You')
    assert.equal(await dialog.locator('p').textContent(),'Yes, thank you.')
    console.log('Live merchant language switch passed')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
