// ENV_45 matched views of the church's garden side against the user's photographs.
//   node tasks/evidence/ENV_45/views.mjs <tag> <root> <gpu|gl>
// Clear morning (0) and night (4), 960 × 600, seed 33, low texture mode,
// headless Chrome, its own Vite cache. Records median draws and frame
// intervals over 1.5 s at each pose.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/ENV_45/views/'
mkdirSync(dir,{recursive:true})
export const poses={
  // Street View from the park aisle towards the side and the front.
  aisle:[49,1.7,-437,62,6,-468,62],
  // Facing the nave and its side chapel portal across the garden.
  chapel:[44,1.7,-472,63,5,-474,62],
  // The user's screenshot: the foot of the flight beside the tower.
  flight:[52.5,1.7,-452,55,2.5,-478,58],
  // From the north end of the garden back towards the tower.
  north:[50,1.7,-482,58,4,-458,62],
  overview:[28,22,-452,60,3,-470,56],
}
const dev=await createServer({root,cacheDir:resolve('qa-output/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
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
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__camera && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
  await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  const report={backend:await p.locator('canvas').getAttribute('data-backend'),poses}
  for(const phase of [0,4]){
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
  writeFileSync(`${dir}${tag}.json`,JSON.stringify(report,null,1)+'\n')
}finally{await browser.close();await dev.close()}
