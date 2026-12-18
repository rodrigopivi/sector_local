// Start npm run dev -- --port 5176 before running this script.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ART_17/studio'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1060,height:870}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:5176/tools/residents/studio.html')
  await p.waitForSelector('canvas[data-ready]',{timeout:60000})
  const select=p.getByLabel('Residente',{exact:true}),styles=p.getByLabel('Vestuario')
  assert.equal(await select.locator('option').count(),42)
  const shot=async label=>{
    await p.waitForTimeout(400)
    await p.screenshot({path:out+'/'+label+'.jpg',quality:92})
  }
  await select.selectOption('41')
  assert.equal(await p.locator('input[name=weight]').count(),0)
  assert.equal(await p.locator('input[name=height]').inputValue(),'1.29')
  await p.getByLabel('Giro').fill('144')
  await shot('pack')
  await p.getByLabel('Giro').fill('18')
  await select.selectOption('40')
  await p.click('#face')
  await shot('boy')
  await p.click('#body')
  await select.selectOption('19')
  assert.equal(await p.locator('input[name=weight]').count(),1)
  await shot('bands')
  await styles.selectOption('scarf')
  await shot('scarf')
  assert.match(await p.locator('textarea').inputValue(),/"style":"scarf"/)
  await p.click('#reset')
  assert.equal(await styles.inputValue(),'bands')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
