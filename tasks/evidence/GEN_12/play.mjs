import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const [base='http://127.0.0.1:4173',mode='gpu',variant='mercaderes',out='qa-output/GEN_12']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const touch=mode==='touch',gl=mode!=='gpu',night=variant.endsWith('night')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:600},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.addInitScript(()=>{
 let n=33
 Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
})
page.on('console',m=>{if(/warning|error/.test(m.type()))console.log(m.text().slice(0,200))})
const snap=name=>page.screenshot({path:out+'/'+mode+'-'+variant.replace('&','-')+'-'+name+'.jpg',quality:90})
page.setDefaultTimeout(12000)
const walk=()=>page.waitForSelector('.walking .walk-toggle',{timeout:45000})
if(variant==='invalid'){
 await page.route('**/pilot/mercaderes/pack.json',r=>r.fulfill({json:{schemaVersion:999}}))
 await page.goto(base+'/?quality=low&walkAudit&play&pilot=mercaderes')
 await walk()
 const feet=JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
 assert.equal(feet[0],0)
 assert.equal(feet[2],35)
 assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('sector-zone/pilot/'))),false)
 assert.deepEqual(errors,[])
 console.log('invalid pack restored plaza spawn')
}else{
await page.goto(base+'/?quality=low&walkAudit&pilot='+variant)
await walk()
await page.waitForTimeout(1500)
if(night){await page.locator('.weather').click();await page.waitForTimeout(3500)}
console.log('start',await page.locator('.walk-toggle').getAttribute('data-feet'))
await snap('start')
const approach=async()=>{
 if(touch){
  const b=await page.locator('.pad').boundingBox()
  const session=await page.context().newCDPSession(page)
  const send=(type,d)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:d===null?[]:[{x:b.x+52,y:b.y+52+d}]})
  await send('touchStart',0);await send('touchMove',-32)
  try{await page.waitForFunction(()=>document.querySelector('.explore').textContent==='Saludar')}finally{await send('touchEnd',null)}
 }else{
  await page.keyboard.down('w')
  try{await page.waitForFunction(()=>document.querySelector('.explore').textContent==='Saludar')}finally{await page.keyboard.up('w')}
 }
}
await approach()
console.log('approach',await page.locator('.walk-toggle').getAttribute('data-feet'))
const greet=async()=>{
 if(touch)await page.locator('.explore').tap()
 else await page.keyboard.press('e')
 await page.locator('dialog[open]').waitFor()
}
await greet()
await page.waitForTimeout(1000)
await snap('greet')
const choose=async label=>{
 const b=page.getByRole('button',{name:label,exact:true})
 if(touch)await b.tap()
 else await b.click()
}
await choose('Salir de la conversación')
if(mode==='gpu'&&variant==='mercaderes'){
 for(let i=0;i<9;i++){
  await greet()
  if(i%2)await choose('Siguiente')
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>!document.body.classList.contains('conversation'))
  assert.equal(await page.evaluate(()=>Object.entries(localStorage).some(([k,v])=>k.startsWith('sector-zone/pilot/')&&v.includes('pilot.greeted'))),false)
 }
 console.log('10 cancellations without reward')
}
await greet()
if(touch)await choose('Omitir')
else{await choose('Siguiente');await page.waitForTimeout(400);await choose('Terminar')}
const saves=()=>page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('sector-zone/pilot/')))
const saved=await saves()
console.log('reward',saved)
assert.equal(saved.length,1)
assert.equal(JSON.parse(saved[0][1]).at(-1),'pilot.greeted')
if(base.endsWith(':5173')){
 const ride=await page.evaluate(async()=>{
   const d=window.__aqpDebug
   const perf=d.perf()
   const placed=d.go('bici').placed
   return {placed,mounted:d.mount(),perf}
 })
 console.log('post-greeting',ride)
 assert.ok(ride.placed&&ride.mounted)
 await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.speed>.4)
 await page.keyboard.up('w')
}
await page.reload()
await walk()
assert.deepEqual(await saves(),saved)
await page.waitForFunction(()=>document.querySelector('.walk-hud output').textContent.includes('Saludo completado'))
if(mode==='gpu'&&variant==='mercaderes'){
 await page.keyboard.down('d')
 await page.waitForFunction(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[0]>125)
 await page.keyboard.up('d')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>document.querySelector('.explore').textContent==='Inspeccionar')
 await page.keyboard.up('w')
 await page.keyboard.press('e')
 await page.waitForFunction(()=>document.querySelector('.walk-hud output').textContent.includes('Bicicleta del comerciante'))
 console.log('inspected display bike')
}
assert.deepEqual(errors,[])
console.log('reload ok')
}
} finally {await browser.close()}
