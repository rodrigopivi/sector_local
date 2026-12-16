// CORE_08 stair motion capture. Run from the repository root after `npm run build`:
//   node tasks/evidence/CORE_08/motion.mjs            (default renderer, WebGPU when available)
//   GL=1 node tasks/evidence/CORE_08/motion.mjs       (forced WebGL 2)
// Uses the ENV_23 Municipal climb: same route, deterministic frame clock and
// 1280 × 720 view. Writes contact sheets and motion.json into this directory.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const here=new URL('./',import.meta.url).pathname
const renderer=process.env.GL?'webgl2':'webgpu'
const scratch='qa-output/CORE_08/'+renderer
await mkdir(scratch,{recursive:true})
const site=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const result={renderer,chrome:browser.version(),headless:true,runs:{}}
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
await page.waitForSelector('canvas[data-paving=high]',{timeout:60000})
result.backend=await page.locator('canvas').getAttribute('data-backend')
await page.evaluate(()=>{window.stamp=performance.now()+500})
const step=async(n=1,ms=50)=>page.evaluate(async([n,ms])=>{
  while(n--){window.stamp+=ms;await new Promise(resolve=>requestAnimationFrame(resolve))}
},[n,ms])
await step(3)
const position=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
// Municipal frontage and stair lanes, as in tasks/evidence/ENV_23/motion.mjs.
const angle=Math.atan2(2.1,-102.7),c=Math.cos(angle),s=Math.sin(angle)
const lane=Math.hypot(2.1,102.7)/45
const a=lane*2,mid=lane*3
let yaw=0
await page.mouse.click(640,360)
await page.waitForFunction(()=>document.pointerLockElement)
async function look(target){
  const turn=Math.atan2(Math.sin(yaw-target),Math.cos(yaw-target))
  const movementX=Math.round(turn/.005)
  await page.evaluate(movementX=>document.dispatchEvent(new MouseEvent('mousemove',{movementX})),movementX)
  yaw-=movementX*.005
}
// Closed-loop steering: re-aim every 50 ms, sprint while far, walk the last metre.
async function go(x,z){
  const target=()=>({x:7.15+c*x+s*z,z:56.65-s*x+c*z})
  let shift=false,held=false
  for(let i=0;i<600;i++){
    const [u,,v]=await position(),t=target(),dx=t.x-u,dz=t.z-v,d=Math.hypot(dx,dz)
    if(d<.06)break
    await look(Math.atan2(-dx,-dz))
    if(!held){await page.keyboard.down('w');held=true}
    if(d>1.2 && !shift){await page.keyboard.down('Shift');shift=true}
    if(d<=1.2 && shift){await page.keyboard.up('Shift');shift=false}
    await step(1,d<.4?1000/60:50)
  }
  if(shift)await page.keyboard.up('Shift')
  if(held)await page.keyboard.up('w')
  await step(6,100)
  const [px,,pz]=await position(),t=target()
  assert.ok(Math.hypot(px-t.x,pz-t.z)<.2,'missed destination '+[x,z])
}
const depthOf=([px,,pz])=>s*(7.15-px)+c*(56.65-pz)-7.85
// Hold W (and Shift to run) and sample 48 frames at 60 Hz once 1.2 m onto the flight.
async function climb(name,run,down,every=1){
  await look(down?angle+Math.PI:angle)
  await step(7,75)
  if(run)await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  const samples=[],shots=[]
  for(let i=0;i<2700 && samples.length<48;i++){
    await step(1,1000/60)
    if(i%every)continue
    const p=await position(),depth=depthOf(p)
    if(down?depth>9.2:depth<1.2)continue
    if(samples.length%3===0){
      const file=scratch+'/'+name+'-'+String(samples.length).padStart(2,'0')+'.jpg'
      await page.screenshot({path:file,quality:88,clip:{x:320,y:40,width:640,height:640}})
      shots.push(file)
    }
    samples.push([depth,p[1]])
  }
  await page.keyboard.up('w');if(run)await page.keyboard.up('Shift')
  await step(10,100)
  assert.equal(samples.length,48,name+' did not reach the flight')
  const rise=samples.slice(1).map(([,y],i)=>y-samples[i][1])
  const speed=samples.slice(1).map(([d],i)=>Math.abs(d-samples[i][0])*60/every)
  const jerk=rise.slice(1).map((r,i)=>Math.abs(r-rise[i]))
  result.runs[name]={frames:48,sampleEvery:every,meanSpeed:speed.reduce((x,y)=>x+y)/speed.length,
    meanRiseMm:1000*rise.reduce((x,y)=>x+y)/rise.length,largestRiseMm:1000*Math.max(...rise.map(Math.abs)),
    largestRiseChangeMm:1000*Math.max(...jerk),start:samples[0],end:samples.at(-1)}
  // Contact sheet: 16 frames, 8 per row, at half size.
  const images=await Promise.all(shots.map(f=>readFile(f,'base64')))
  const sheet=await page.evaluate(async images=>{
    const canvas=document.createElement('canvas');canvas.width=8*320;canvas.height=Math.ceil(images.length/8)*320
    const g=canvas.getContext('2d')
    for(const [i,b] of images.entries()){const img=new Image();img.src='data:image/jpeg;base64,'+b;await img.decode();g.drawImage(img,(i%8)*320,Math.floor(i/8)*320,320,320)}
    return canvas.toDataURL('image/jpeg',.86).split(',')[1]
  },images)
  await writeFile(here+renderer+'-'+name+'.jpg',Buffer.from(sheet,'base64'))
}
// Reach the foot of the lower Municipal flight, then climb it walking and
// running and run back down. Return to the foot between runs.
await go(mid,3);await go(mid,-2.5);await go(a,-2.5);await go(a,-7.1)
await climb('walk-up',false,false)
await go(a,-2.5);await go(a,-7.1)
await climb('run-up',true,false)
await go(a,-18.6)
await climb('run-down',true,true)
// The same descent walking, sampled every third frame to cover the same depths.
await go(a,-18.6)
await climb('walk-down',false,true,3)
result.errors=errors
}finally{await browser.close();await site.close()}
await writeFile(here+renderer+'-motion.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result.runs,null,1),result.backend,result.errors)
