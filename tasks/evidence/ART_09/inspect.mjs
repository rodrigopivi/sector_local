import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const fallback=process.env.FACE_WEBGL==='1'
const out='qa-output/ART_09/'+(fallback?'webgl/':'')
await mkdir(out,{recursive:true})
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
if(fallback)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?play&walkAudit')
await page.waitForSelector('canvas[data-paving=high]')
assert.equal(await page.locator('canvas').getAttribute('data-backend'),fallback?'WebGL 2':'WebGPU')
assert.equal(await page.locator('.walk-toggle').getAttribute('aria-pressed'),'true')
await page.evaluate(()=>{window.stamp=performance.now()+500})
const step=async(n=1,ms=50)=>page.evaluate(async([n,ms])=>{
  while(n--){window.stamp+=ms;await new Promise(resolve=>requestAnimationFrame(resolve))}
},[n,ms])
async function save(name){
 await step(3,0)
 await page.screenshot({path:out+name+'.png'})
 console.log(name,await page.locator('.walk-toggle').getAttribute('data-feet'))
}
await step(3)
async function closeView(name){
 await page.mouse.move(540,325)
 await page.mouse.wheel(0,-900)
 await page.waitForTimeout(100)
 await step(14)
 await save(name)
}
await page.mouse.move(280,280)
await page.mouse.down()
await page.mouse.move(280+Math.PI*200,280)
await page.mouse.up()
await closeView('portrait')
await page.setViewportSize({width:2304,height:2592})
for(const [name,dx] of [['front',0],['oblique',145],['profile',169]]){
 if(dx){
   await page.mouse.move(550,950)
   await page.mouse.down()
   await page.mouse.move(550+dx,950)
   await page.mouse.up()
 }
 await step(5)
 await page.screenshot({path:out+name+'.png',clip:{x:880,y:30,width:544,height:555}})
}
assert.deepEqual(errors,[])
}finally{await b.close();await site.close()}
