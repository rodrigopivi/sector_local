import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('qa-output/ENV_22',{recursive:true})
const site=await preview({build:{outDir:process.env.RUN==="before"?"qa-output/ENV_22/base":"dist"},preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
if(process.env.GL)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.addInitScript(()=>{
 let seed=48;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const raf=requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>raf(t=>f(window.stamp??t))
})
await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?play&walkAudit')
await page.waitForSelector('canvas[data-paving=high]',{timeout:60000}).catch(async error=>{console.log(errors,await page.locator('footer').textContent());throw error})
assert.equal(await page.locator('.walk-toggle').getAttribute('aria-pressed'),'true')
await page.evaluate(()=>{window.stamp=performance.now()+500})
const step=async(n=1,ms=50)=>page.evaluate(async([n,ms])=>{
  while(n--){window.stamp+=ms;await new Promise(resolve=>requestAnimationFrame(resolve))}
},[n,ms])
const dir='qa-output/ENV_22/'+(process.env.RUN||'after')
await mkdir(dir,{recursive:true})
await step(3)
const position=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
const angle=Math.atan2(2.1,-102.7),c=Math.cos(angle),s=Math.sin(angle)
const lane=Math.hypot(2.1,102.7)/45
const a=lane*2,b=lane*4,mid=lane*3
let yaw=0
await page.mouse.click(640,360)
await page.waitForFunction(()=>document.pointerLockElement)
async function look(target){
  const turn= Math.atan2(Math.sin(yaw-target),Math.cos(yaw-target))
  const movementX=Math.round(turn/.005)
  await page.evaluate(movementX=>document.dispatchEvent(new MouseEvent('mousemove',{movementX})),movementX)
  yaw-=movementX*.005
}
async function go(x,z){
  const [u,,v]=await position()
  const dx=7.15+c*x+s*z-u,dz=56.65-s*x+c*z-v
  const distance=Math.hypot(dx,dz)
  await look(Math.atan2(-dx,-dz))
  const t=distance/6.4+6.4/36-.1
  const frames=Math.ceil(t/.1)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await step(frames,1000*t/frames)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await step(6,100)
  const [px,y,pz]=await position()
  console.log(x.toFixed(1),z,px,y,pz)
  assert.ok(Math.hypot(px-u-dx,pz-v-dz)<.16,'missed destination')
  return y
}
async function save(name,view){
  await look(view)
  await step(7,75)
  await page.screenshot({path:dir+'/'+name+'.jpg',quality:92})
}
await go(mid,3)
await go(mid,-2.5)
await go(a,-2.5)
await save('entrance',angle)
if(process.env.RUN!=='before'){
  await go(a,-12)
  await save('climb',angle)
  await go(a,-16.5)
  await save('landing',angle)
  await go(a,-19.25)
  await go(mid,-19.25)
  await save('passage',angle+Math.PI)
  assert.ok(await go(mid,-2.6)>6.8)
  await save('balcony',angle+Math.PI)
  await go(mid,-19.25)
  await go(b,-19.25)
  await go(b,-13)
  await save('upper',angle+Math.PI)
  assert.ok(await go(b,-3)>13.6)
  await save('roof',angle+Math.PI)
  await go(b,-14)
  await save('descent',angle)
  await go(b,-19.25)
  await go(a,-19.25)
  assert.equal(await go(a,-2.5),.101)
}
assert.deepEqual(errors,[])
}finally{await browser.close();await site.close()}
