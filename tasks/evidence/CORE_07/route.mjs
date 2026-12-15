import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('qa-output/CORE_07',{recursive:true})
const site=await preview({preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await b.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.addInitScript(()=>{
 const raf=requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>raf(t=>f(window.stamp??t))
})
await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?play&walkAudit')
await page.waitForSelector('canvas[data-paving=high]')
assert.equal(await page.locator('.walk-toggle').getAttribute('aria-pressed'),'true')
await page.evaluate(()=>{window.stamp=performance.now()+500})
const step=async(n=1,ms=50)=>page.evaluate(async([n,ms])=>{
  while(n--){window.stamp+=ms;await new Promise(resolve=>requestAnimationFrame(resolve))}
},[n,ms])
async function save(name){
 await step(3,0)
 await page.screenshot({path:'qa-output/CORE_07/'+name+'.png'})
 console.log(name,await page.locator('.walk-toggle').getAttribute('data-feet'))
}
await step(3)
await save('back')
for(let i=1;i<=4;i++){
 await page.mouse.move(326,285)
 await page.mouse.down()
 await page.mouse.move(326+Math.PI*100,285)
 await page.mouse.up()
 await step(2)
 if(i===1)await save('side')
 if(i===2)await save('front')
}
await page.keyboard.down('w')
await step(11)
await save('walk')
await page.keyboard.down('Shift')
await step(8)
await save('run')
await page.keyboard.press('Space')
await step(7)
await save('jump')
await step(25,100)
await page.keyboard.up('w')
await page.keyboard.up('Shift')
await step(12)
await save('fountain')
async function travel(key,n){
 await page.keyboard.down(key)
 await step(n,100)
 await page.keyboard.up(key)
}
await page.keyboard.down('Shift')
await travel('d',21)
await travel('w',91)
await travel('a',12)
await travel('w',39)
await save('gate')
await travel('w',6)
await save('door')
await travel('w',16)
await page.mouse.move(630,290)
await page.mouse.down()
await page.mouse.move(630-200*(Math.PI/2-.026),290)
await page.mouse.up()
await step(9)
await save('crossing')
await travel('w',49)
await save('organ')
const [x,y,z]=JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
assert.ok(x<-24 && Math.abs(y-.43)<.01 && Math.abs(z+85)<.5)
await page.keyboard.up('Shift')
await step(12)
await save('idle-organ')
assert.deepEqual(errors,[])
}finally{await b.close();await site.close()}
