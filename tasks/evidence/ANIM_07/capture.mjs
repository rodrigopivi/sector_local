// ANIM_07 hair and drawcord motion: start, stop, turn and landing, side-on.
//   ROOT=. TAG=branch node tasks/evidence/ANIM_07/capture.mjs
// GL=1 hides navigator.gpu for WebGL 2. REDUCED=1 emulates reduced motion.
// TOUCH=1 emulates a phone (touch, coarse pointer). ROOT can point at a base
// checkout. Time advances only through stamped 60 Hz frames with seeded
// randomness, so the base and branch see the same inputs. Each sequence is
// saved as one contact sheet: every second frame, left to right.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const root=resolve(process.env.ROOT||'.'),tag=process.env.TAG||'branch'
const out='tasks/evidence/ANIM_07/stills'
const server=await createServer({root,cacheDir:resolve('qa-output/.vite-'+tag),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const url='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const clip={x:500,y:170,width:280,height:400}
try{
  const touch=Boolean(process.env.TOUCH)
  const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,hasTouch:touch,isMobile:false,
    reducedMotion:process.env.REDUCED?'reduce':'no-preference'})
  const page=await context.newPage()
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
  await page.goto(url+'/?play&walkAudit'+(touch?'&quality=low':''))
  await page.waitForSelector(touch?'canvas[data-backend]':'canvas[data-paving=high]',{timeout:180000})
  const backend=await page.locator('canvas').getAttribute('data-backend')
  await page.evaluate(()=>{window.stamp=performance.now()+500})
  const step=(n=1)=>page.evaluate(async n=>{
    while(n--){window.stamp+=1000/60;await new Promise(r=>requestAnimationFrame(r))}
  },n)
  const place=(x,z,yaw)=>page.evaluate(async([x,z,yaw])=>{
    const {walkHook}=await import('/src/debug/hooks.ts')
    return walkHook().place(x,z,yaw)
  },[x,z,yaw])
  // The named pivots carry the sway angles (absent on a base checkout).
  const sway=()=>page.evaluate(()=>{
    const scene=window.__residents.root.parent,crown=scene.getObjectByName('Melena'),cord=scene.getObjectByName('Cordón derecho')
    return crown?{hair:[crown.rotation.x,crown.rotation.z],cord:[cord.rotation.x,cord.rotation.z]}:null
  })
  await mkdir(out,{recursive:true})
  const log={backend,root:process.env.ROOT||'.',reduced:Boolean(process.env.REDUCED),touch,sequences:{}}
  // Southern footway facing the main door: D runs to the camera's right,
  // so the character is seen side-on.
  async function sequence(name,setup,frames,every){
    await place(0,35,0);await step(40)
    const shots=[],angles=[]
    await setup()
    for(let i=0;i<frames;i++){
      await step(every)
      shots.push((await page.screenshot({clip})).toString('base64'))
      angles.push(await sway())
    }
    for(const k of ['KeyD','KeyW','ShiftLeft'])await page.keyboard.up(k)
    log.sequences[name]=angles
    // One contact sheet per sequence, composited in the page.
    const sheet=await page.evaluate(async([shots,w,h])=>{
      const c=document.createElement('canvas'),cols=shots.length
      c.width=w*cols/2;c.height=h/2
      const g=c.getContext('2d')
      for(const [i,s] of shots.entries()){
        const img=new Image();img.src='data:image/png;base64,'+s
        await img.decode();g.drawImage(img,i*w/2,0,w/2,h/2)
      }
      return c.toDataURL('image/webp',.86).split(',')[1]
    },[shots,clip.width,clip.height])
    await writeFile(`${out}/${tag}-${name}.webp`,Buffer.from(sheet,'base64'))
  }
  // Start from rest and sprint away.
  await sequence('start',async()=>{await page.keyboard.down('KeyD');await page.keyboard.down('ShiftLeft')},14,2)
  // Sprint, then release and stop.
  await sequence('stop',async()=>{
    await page.keyboard.down('KeyD');await page.keyboard.down('ShiftLeft');await step(70)
    await page.keyboard.up('KeyD');await page.keyboard.up('ShiftLeft')
  },16,3)
  // Running right, then turn toward the door.
  await sequence('turn',async()=>{
    await page.keyboard.down('KeyD');await step(50)
    await page.keyboard.up('KeyD');await page.keyboard.down('KeyW')
  },14,2)
  // Running jump and landing.
  await sequence('landing',async()=>{
    await page.keyboard.down('KeyD');await step(40);await page.keyboard.press('Space')
  },16,3)
  assert.deepEqual(errors,[])
  await writeFile(`${out}/${tag}.json`,JSON.stringify(log,null,1))
  console.log(tag,backend)
}finally{await browser.close();await server.close()}
