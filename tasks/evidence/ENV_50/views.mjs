// Santa Catalina matched views.
//   node tasks/evidence/ENV_50/views.mjs <tag> <root> <gpu|gl>
// Clear morning (0) and night (4), 960 × 600, seed 33, low texture mode,
// headless Chrome, its own Vite cache. Records median draws and frame
// intervals over 1.5 s at each pose.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/ENV_50/views/'
mkdirSync(dir,{recursive:true})
export const poses={
  shop:[-22,1.5,-186,-16,2,-180,70],
  street:[-55,1.5,-212,-47,2,-219,70],
  bench:[-55,1.45,-240,-62,1.25,-245,68],
  walk:[-56,1.55,-198,-56,1.55,-239,68],
  shopClose:[-19,1.45,-184,-16,1.8,-180,74],
  moral:[-48,1.42,-184,12,3,-185,62],
  ugarte:[-47,1.64,-309,24,3,-308,64],
  corner:[-58,1.3,-181,-49,5,-195,66],
  visitor:[-56,1.65,-305,-64,3,-305,68],
}
const dev=await createServer({root,cacheDir:resolve('qa-output/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
  const p=await browser.newPage({viewport:{width:960,height:600}})
  await p.addInitScript(fallback=>{
    if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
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
  p.on('pageerror',e=>console.error(String(e).slice(0,300)))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__camera && window.qaFrames.length>4,null,{timeout:120000})
  await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
  await p.evaluate(()=>{window.__residentsLive=true})
  await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  const report={backend:await p.locator('canvas').getAttribute('data-backend'),poses}
  for(const phase of (tag==="baseline-walk"?[]:[0,4])){
    await p.locator('.lighting button').nth(phase).click({force:true})
    await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
    for(const [name,v] of Object.entries(poses)){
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
  // Walk past the businesses at eye level. Sample a continuous 10 m
  // segment independently of the settled shots above.
  if(tag.startsWith('final') || tag==='baseline-walk'){
    await p.locator('.lighting button').first().click({force:true})
    await p.waitForFunction(()=>+document.querySelector('.lighting').dataset.phase===0)
    await p.evaluate(async()=>{
      const c=window.__camera
      c.position.set(-56,1.55,-234)
      c.lookAt(-62,1.75,-244)
      c.fov=66
      c.updateProjectionMatrix()
      await new Promise(resolve=>setTimeout(resolve,1500))
      window.qaFrames=[]
      const start=performance.now()
      await new Promise(resolve=>{
        function step(now){
          const t=Math.min(1,(now-start)/6500)
          c.position.z=-234-10*t
          c.updateMatrixWorld()
          if(t<1)requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      })
    })
    const frames=await p.evaluate(()=>window.qaFrames)
    report.passing={...frameStats(frames),worstMs:Math.max(...frames.slice(1).map(([t],i)=>t-frames[i][0]))}
    await p.screenshot({path:`${dir}${tag}-passing.jpg`,quality:85})
    await p.evaluate(()=>document.querySelector('.weather').click())
    await p.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')
    await p.waitForTimeout(5000)
    await p.screenshot({path:`${dir}${tag}-wet.jpg`,quality:85})
  }
  writeFileSync(`${dir}${tag}.json`,JSON.stringify(report,null,1)+'\n')
}finally{await browser.close();await dev.close()}
