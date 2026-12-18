// ANIM_06 matched side views on the Cathedral door steps and the ANIM_02
// curb rerun. Runs the Vite dev server so the walk hook can place the player.
//   ROOT=. OUT=qa-output/ANIM_06/frames/branch-webgpu node tasks/evidence/ANIM_06/capture.mjs
// GL=1 hides navigator.gpu for WebGL 2. ROOT can point at a base checkout.
// Time advances only through stamped 60 Hz frames with seeded randomness.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const root=resolve(process.env.ROOT||'.'),out=process.env.OUT||'qa-output/ANIM_06/frames/branch-webgpu'
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const clip={x:440,y:150,width:400,height:470}
// Cathedral door steps in plaza metres. The steps rise toward local −Z.
const yawUp=-0.025968187211556262
const doors={central:{up:[5.9065,-68.7012],down:[6.0312,-73.4996]},
  'lateral-left':{up:[-32.0807,-69.6879],down:[-31.956,-74.4863]},
  'lateral-right':{up:[43.8937,-67.7145],down:[44.0183,-72.5129]}}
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
  await page.goto(url+'/?play&walkAudit')
  await page.waitForSelector('canvas[data-paving=high]',{timeout:180000})
  const backend=await page.locator('canvas').getAttribute('data-backend')
  await page.evaluate(()=>{window.stamp=performance.now()+500})
  const step=(n=1)=>page.evaluate(async n=>{
    while(n--){window.stamp+=1000/60;await new Promise(r=>requestAnimationFrame(r))}
  },n)
  const feet=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
  const place=(x,z,yaw)=>page.evaluate(async([x,z,yaw])=>{
    const {walkHook}=await import('/src/debug/hooks.ts')
    return walkHook().place(x,z,yaw)
  },[x,z,yaw])
  await mkdir(out,{recursive:true})
  const log={backend,root:process.env.ROOT||'.',sequences:{}}
  // Face across the steps so the centred camera looks at them side-on.
  const side=yawUp+Math.PI/2
  await place(...doors.central.up,side)
  await step(30)
  const before=await feet()
  await page.keyboard.down('KeyD');await step(20);await page.keyboard.up('KeyD');await step(30)
  const after=await feet()
  // D moves toward decreasing plaza Z here if it climbs; pick keys from that.
  const climb=after[2]<before[2]?'KeyD':'KeyA',descend=climb==='KeyD'?'KeyA':'KeyD'
  log.keys={climb,descend}
  async function record(name,frames,every,key,hold){
    const list=[]
    await page.keyboard.down(key)
    for(let i=0;i<frames;i++){
      if(i===hold)await page.keyboard.up(key)
      await step(every)
      const file=name+'-'+String(i).padStart(3,'0')+'.png'
      await writeFile(out+'/'+file,await page.screenshot({clip}))
      list.push({file,feet:await feet()})
    }
    await page.keyboard.up(key)
    log.sequences[name]=list
  }
  for(const [door,{up,down}] of Object.entries(doors)){
    await place(...up,side);await step(45)
    await record(door+'-up',40,3,climb,32)
    await place(...down,side);await step(45)
    await record(door+'-down',40,3,descend,32)
  }
  // Central run: hold past the two-second auto-run before reaching the steps.
  await place(5.7793,-63.8029,side);await step(45)
  await record('central-run-up',60,3,climb,60)
  // Jump onto the steps from the atrium.
  await place(5.92,-68.1,side);await step(45)
  await page.keyboard.down(climb)
  await step(10)
  await page.keyboard.press('Space')
  await record('central-jump',36,3,climb,24)
  // ANIM_02 side sequence from spawn with D held for 40 frames.
  await page.evaluate(async()=>{const {walkHook}=await import('/src/debug/hooks.ts');walkHook().place(0,35,0)})
  await step(3)
  const frames=[]
  await page.keyboard.down('KeyD')
  for(let i=0;i<54;i++){
    if(i===21)await page.keyboard.down('ShiftLeft')
    if(i===40){await page.keyboard.up('KeyD');await page.keyboard.up('ShiftLeft')}
    await step(3)
    const file='curb-'+String(i).padStart(3,'0')+'.png'
    await writeFile(out+'/'+file,await page.screenshot({clip:{x:458,y:208,width:364,height:380}}))
    frames.push({file,feet:await feet()})
  }
  log.sequences.curb=frames
  assert.deepEqual(errors,[])
  await writeFile(out+'/log.json',JSON.stringify(log,null,1))
  console.log(backend,JSON.stringify(log.keys))
}finally{await browser.close();await server.close()}
