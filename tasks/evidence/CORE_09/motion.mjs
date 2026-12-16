// CORE_09 pace capture. Run from the repository root after `npm run build`:
//   node tasks/evidence/CORE_09/motion.mjs          (default renderer, WebGPU when available)
//   GL=1 node tasks/evidence/CORE_09/motion.mjs     (forced WebGL 2)
// Production build, deterministic 60 Hz frame clock, seeded random, 1280 × 720.
// Records horizontal speed from the ?walkAudit feet position and writes
// <renderer>-pace.json and <renderer>-sheet.jpg into this directory.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const here=new URL('./',import.meta.url).pathname
const renderer=process.env.GL?'webgl2':'webgpu'
const scratch='qa-output/CORE_09/'+renderer
await mkdir(scratch,{recursive:true})
const site=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const result={renderer,chrome:browser.version(),headless:true,hz:60,phases:{}}
const shots=[]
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
let yaw=0
// Each phase starts from a fresh load at the spawn, so routes do not depend on each other.
async function load(){
  await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?play&walkAudit')
  await page.waitForSelector('canvas[data-paving=high]',{timeout:60000})
  result.backend=await page.locator('canvas').getAttribute('data-backend')
  await page.evaluate(()=>{window.stamp=performance.now()+500})
  await step(3)
  yaw=0
  await page.mouse.click(640,360)
  await page.waitForFunction(()=>document.pointerLockElement)
}
const step=async(n=1,ms=50)=>page.evaluate(async([n,ms])=>{
  while(n--){window.stamp+=ms;await new Promise(resolve=>requestAnimationFrame(resolve))}
},[n,ms])
const position=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet')??'[0,0.055,35]')
async function look(target){
  const turn=Math.atan2(Math.sin(yaw-target),Math.cos(yaw-target))
  const movementX=Math.round(turn/.005)
  await page.evaluate(movementX=>document.dispatchEvent(new MouseEvent('mousemove',{movementX})),movementX)
  yaw-=movementX*.005
}
async function shot(label){
  const file=scratch+'/'+label+'.jpg'
  await page.screenshot({path:file,quality:88,clip:{x:320,y:40,width:640,height:640}})
  shots.push([label,file])
}
// Hold keys for a number of 60 Hz frames and record speed, taking stills at given times.
async function hold(name,keys,seconds,stills={}){
  for(const k of keys)await page.keyboard.down(k)
  const speeds=[]
  let last=await position()
  for(let i=1;i<=Math.round(seconds*60);i++){
    await step(1,1000/60)
    const p=await position()
    speeds.push(Math.hypot(p[0]-last[0],p[2]-last[2])*60)
    last=p
    if(stills[i/60])await shot(stills[i/60])
  }
  for(const k of [...keys].reverse())await page.keyboard.up(k)
  // Seconds after the press, mean speed per 0.25 s window.
  const windows=[]
  for(let i=0;i<speeds.length;i+=15)windows.push(+(speeds.slice(i,i+15).reduce((a,b)=>a+b)/Math.min(15,speeds.length-i)).toFixed(3))
  result.phases[name]={seconds,quarterSecondMeans:windows,max:+Math.max(...speeds).toFixed(3),end:last}
  await step(20,50)
}
// Flat ground from the spawn: W only for 4.5 s, then turn and sprint 2 s.
await load()
await hold('flat W',['w'],4.5,{1:'1-walk-1s',1.9:'2-walk-1.9s',3.5:'3-run-3.5s'})
await look(Math.PI)
await step(6,50)
await hold('flat Shift+W',['Shift','w'],2,{1.5:'4-sprint-1.5s'})
// Municipal lower flight, ENV_23 route: W only from 0.75 m before the first riser.
const angle=Math.atan2(2.1,-102.7),c=Math.cos(angle),s=Math.sin(angle)
const lane=Math.hypot(2.1,102.7)/45,a=lane*2,mid=lane*3
async function go(x,z){
  const target=()=>({x:7.15+c*x+s*z,z:56.65-s*x+c*z})
  let shift=false,held=false,previous=await position(),ms=50
  for(let i=0;i<1200;i++){
    const p=await position(),[u,,v]=p,t=target(),dx=t.x-u,dz=t.z-v,d=Math.hypot(dx,dz)
    const speed=Math.hypot(u-previous[0],v-previous[2])*1000/ms
    previous=p
    if(d<.06 && speed<.05)break
    await look(Math.atan2(-dx,-dz))
    // Sprint while far. Within 3 m release everything (holding W for 2 s would
    // run at 6.4 m/s) and tap W only once braking has slowed to a walk.
    const far=d>3
    if(far!==shift){await page.keyboard[far?'down':'up']('Shift');shift=far}
    const press=far || (d>=.06 && speed<1)
    if(press!==held){await page.keyboard[press?'down':'up']('w');held=press}
    ms=far?50:1000/60
    await step(1,ms)
    if(!far && held){await page.keyboard.up('w');held=false}
  }
  if(shift)await page.keyboard.up('Shift')
  if(held)await page.keyboard.up('w')
  await step(10,100)
  const [px,,pz]=await position(),t=target()
  assert.ok(Math.hypot(px-t.x,pz-t.z)<.2,'missed destination '+[x,z])
}
await load()
await go(mid,3);await go(mid,-2.5);await go(a,-2.5);await go(a,-7.1)
await look(angle)
await step(7,75)
await hold('stairs W',['w'],4.5,{1.5:'5-stair-walk-1.5s',4:'6-stair-run-4s'})
result.errors=errors
// Contact sheet, six stills in one row at half size.
const images=await Promise.all(shots.map(([,f])=>readFile(f,'base64')))
const sheet=await page.evaluate(async images=>{
  const canvas=document.createElement('canvas');canvas.width=images.length*320;canvas.height=320
  const g=canvas.getContext('2d')
  for(const [i,b] of images.entries()){const img=new Image();img.src='data:image/jpeg;base64,'+b;await img.decode();g.drawImage(img,i*320,0,320,320)}
  return canvas.toDataURL('image/jpeg',.86).split(',')[1]
},images)
await writeFile(here+renderer+'-sheet.jpg',Buffer.from(sheet,'base64'))
result.sheet=shots.map(([label])=>label)
}finally{await browser.close();await site.close()}
await writeFile(here+renderer+'-pace.json',JSON.stringify(result,null,2)+'\n')
console.log(result.backend,JSON.stringify(Object.fromEntries(Object.entries(result.phases).map(([k,v])=>[k,v.quarterSecondMeans]))),result.errors)
