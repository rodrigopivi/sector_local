// Mercaderes matched views.
//   node tasks/evidence/ENV_54/views.mjs <tag> <root> <gpu|gl>
// Clear morning (0) and rainy night (4), 960 × 600, seed 33, low texture mode,
// headless Chrome, its own Vite cache. Records median draws and frame
// intervals over 1.5 s at each pose.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/ENV_54/views/'
mkdirSync(dir,{recursive:true})
export const poses={
  entry:[65,1.59,-65.2,95,1.75,-65,70],
  arch:[76.4,1.59,-65.1,50,3,-65.25,65],
  east:[126.4,1.59,-64.83,150,2.3,-64.7,70],
  west:[126.4,1.59,-64.83,70,3,-65.2,54],
  end:[176.4,1.59,-64.55,200,2,-64.4,70],
  back:[176.4,1.59,-64.55,75,3,-65.1,60],
}
const dev=await createServer({root,cacheDir:resolve('qa-output/ENV_54/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
  const p=await browser.newPage({viewport:{width:960,height:600}})
  await p.addInitScript(fallback=>{
    if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
    const logError=console.error
    console.error=(...args)=>{
      if(String(args[0]).includes('No stack defined'))logError(new Error().stack)
      logError(...args)
    }
    let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
    let draws=0
    for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
      if(!proto)continue
      for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
        const fn=proto[key];if(fn)proto[key]=function(...a){draws++;return fn.apply(this,a)}
      }
    }
    const raf=window.requestAnimationFrame.bind(window)
    window.qaFrames=[]
    window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now(),b=draws;cb(t);if(draws>b)window.qaFrames.push([t,draws-b,performance.now()-s])})
  },backend==='gl')
  const errors=[]
  p.on('pageerror',e=>{errors.push(String(e));console.error(String(e).slice(0,300))})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,1000));console.log(m.text().slice(0,500))}})
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__camera && window.qaFrames.length>4,null,{timeout:120000})
  await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
  await p.evaluate(()=>{window.__residentsLive=true})
  await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  const report={backend:await p.locator('canvas').getAttribute('data-backend'),poses}
  // Drive the development camera through the seam before the static views.
  // Movement, collision and camera boom are exercised in mercaderes.test.mjs.
  if(tag.startsWith('sweep')){
    await p.evaluate(()=>{
      const c=window.__camera
      c.position.set(64,1.59,-65)
      c.lookAt(90,1.7,-65)
      c.fov=70
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
    })
    await p.waitForTimeout(1000)
    for(const direction of [1,-1]){
      const frames=await p.evaluate(async d=>{
        const c=window.__camera
        window.qaFrames=[]
        for(let i=0;i<=240;i++){
          await new Promise(requestAnimationFrame)
          const x=64+(d>0?i:240-i)*112/240
          c.position.set(x,1.59,-65)
          c.lookAt(x+d*30,1.9,-65)
          c.updateMatrixWorld()
        }
        return window.qaFrames
      },direction)
      report['sweep'+direction]=frameStats(frames)
    }
  }
  if(tag.startsWith('walk')){
    // Enter through Caminar and let its background pipeline preparation
    // run at spawn. The hook sets the starting position and heading only.
    await p.evaluate(async()=>{
      window.hook=(await import('/src/debug/hooks.ts')).walkHook()
      window.hook.place(0,35,0)
    })
    await p.waitForTimeout(4500)
    await p.evaluate(()=>window.hook.place(64,-65,-Math.PI/2))
    await p.waitForTimeout(800)
    await p.keyboard.down('Shift')
    for(const d of [1,-1]){
      await p.evaluate(()=>{window.qaFrames=[]})
      await p.keyboard.down('w')
      await p.waitForFunction(d=>d===1?window.hook.player.feet.x>=174:window.hook.player.feet.x<=70,d,{timeout:40000})
      await p.keyboard.up('w')
      const frames=await p.evaluate(()=>window.qaFrames)
      const feet=await p.evaluate(()=>window.hook.player.feet)
      report['play'+d]={...frameStats(frames),feet}
      console.log(d,report['play'+d])
      if(d===1){
        await p.screenshot({path:dir+tag+'-out.jpg'})
        await p.evaluate(()=>{window.qaFrames=[];window.hook.place(175,-65,Math.PI/2)})
        await p.waitForTimeout(1200)
        report.turn=frameStats(await p.evaluate(()=>window.qaFrames))
        await p.screenshot({path:dir+tag+'-return.jpg'})
      }
    }
    await p.keyboard.up('Shift')
  }
  for(const phase of tag.startsWith('walk')?[]:[0,4]){
    await p.locator('.lighting button').nth(phase).click({force:true})
    await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
    if(phase===4){
      await p.evaluate(()=>{window.qaFrames=[]})
      await p.locator('.weather').click({force:true})
      await p.waitForSelector('.weather[aria-pressed=true]',{timeout:60000})
      await p.waitForTimeout(2500)
      report.rain=frameStats(await p.evaluate(()=>window.qaFrames))
    }
    for(const [name,v] of Object.entries(poses)){
      if(phase && !['entry','east','west'].includes(name))continue
      await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3,6));c.fov=v[6];c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},v)
      await p.waitForTimeout(1800)
      await p.evaluate(()=>{window.qaFrames=[]})
      await p.waitForTimeout(1500)
      const key=phase+'-'+name
      report[key]=frameStats(await p.evaluate(()=>window.qaFrames))
      await p.screenshot({path:`${dir}${tag}-${key}.jpg`,quality:85})
      console.log(tag,key,report[key].drawsMedian,report[key].frameMedianMs)
    }
  }
  report.errors=errors
  writeFileSync(`${dir}${tag}.json`,JSON.stringify(report,null,1)+'\n')
}finally{await browser.close();await dev.close()}
