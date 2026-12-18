// ANIM_05 matched idle captures. Build first, then run for example
//   DIST=qa-output/ANIM_05/dist-branch OUT=qa-output/ANIM_05/frames/branch-webgpu node tasks/evidence/ANIM_05/idle.mjs
// Add GL=1 to hide navigator.gpu and use the WebGL 2 fallback.
// Time advances only through stamped 60 Hz animation frames and randomness
// is seeded, so a rerun of the same build gives the same pose sequence.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const dist=resolve(process.env.DIST||'dist'),out=process.env.OUT||'qa-output/ANIM_05/frames/branch'
const site=await preview({build:{outDir:dist},preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const clip={x:470,y:170,width:340,height:450}
// A fixed patch of upper facade. Any camera sway would change it.
const facade={x:40,y:40,width:200,height:90}
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(gl=>{
    if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
    let seed=48
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>raf(t=>f(window.stamp??t))
  },Boolean(process.env.GL))
  await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?play&walkAudit')
  await page.waitForSelector('canvas[data-paving=high]',{timeout:120000})
  const backend=await page.locator('canvas').getAttribute('data-backend')
  await page.evaluate(()=>{window.stamp=performance.now()+500})
  const step=(n=1)=>page.evaluate(async n=>{
    while(n--){window.stamp+=1000/60;await new Promise(r=>requestAnimationFrame(r))}
  },n)
  const feet=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet')||'null')
  await mkdir(out,{recursive:true})
  const log={backend,dist:process.env.DIST||'dist',sequences:{}}
  async function record(name,frames,every,before){
    const list=[]
    for(let i=0;i<frames;i++){
      if(before)await before(i)
      await step(every)
      const file=name+'-'+String(i).padStart(3,'0')+'.png'
      await writeFile(out+'/'+file,await page.screenshot({clip}))
      list.push({file,t:+(i*every/60).toFixed(3),feet:await feet()})
    }
    log.sequences[name]=list
  }
  // Settle on the spawn, then stand still for 16 s seen from behind.
  await step(90)
  const still=await page.screenshot({clip:facade})
  await record('rear',64,15)
  log.facadeUnchanged=still.equals(await page.screenshot({clip:facade}))
  // Swing the camera around with a mouse drag, then watch the face.
  await page.mouse.move(640,360)
  await page.mouse.down()
  for(let i=1;i<=20;i++)await page.mouse.move(640+i*32,360,{steps:1})
  await page.mouse.up()
  await step(60)
  await record('front',64,15)
  // First step out of idle, then the stop and the return to idle.
  await record('start',30,3,async i=>{if(i===4)await page.keyboard.down('KeyW')})
  await page.keyboard.up('KeyW')
  await record('stop',40,6)
  assert.deepEqual(errors,[])
  await writeFile(out+'/log.json',JSON.stringify(log,null,1))
  console.log(backend,log.facadeUnchanged)
}finally{await browser.close();await site.close()}
