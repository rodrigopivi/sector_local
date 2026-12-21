// ENV_58 Mercaderes shop windows: matched views of every display shop.
//   node tasks/evidence/ENV_58/views.mjs <tag> <root> <gpu|gl>
// Derived from tasks/evidence/ENV_56/views.mjs. Clear morning (0) and rainy
// night (4), 960 × 600, seed 33, low texture mode, headless Chrome, its own
// Vite cache. Each display shop is seen straight on and obliquely from
// pedestrian height (1.6 m). Records median draws, triangles and frame
// intervals over 400 ms at each pose.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu']=process.argv.slice(2)
const dir='tasks/evidence/ENV_58/views/'
mkdirSync(dir,{recursive:true})
// Prebundle the engine with its addons in one pass so the shadow
// node and renderer share the same Three.js shader stack.
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}
const dev=await createServer({root,optimizeDeps,cacheDir:resolve('qa-output/ENV_58/.vite-'+tag),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const {mercaderes}=await dev.ssrLoadModule('/src/mercaderes/layout.ts')
const {parcels}=await dev.ssrLoadModule('/src/mercaderes/frontages.ts')
const poses={}
// u runs along the front, (nx, nz) points into the street.
for(const f of parcels.filter(p=>p.style==='display')){
  // Two display fronts share block 2 north. The plain name stays with the
  // eastern one, as in the first captures; the other is named by its x.
  let name=`b${f.block}${f.side[0]}`
  if(parcels.some(p=>p.style==='display' && p!==f && p.block===f.block && p.side===f.side && p.x>f.x))name+=Math.round(f.x)
  const ux=f.nz,uz=-f.nx
  const at=(u,v,y)=>[f.x+u*ux+v*f.nx,y,f.z+u*uz+v*f.nz]
  poses[name+'-front']=[...at(0,4.2,1.6),...at(0,0,1.35),70]
  poses[name+'-oblique']=[...at(5.5,3.6,1.6),...at(-1,0,1.3),62]
}
poses.street=(()=>{const f=parcels.find(p=>p.style==='display' && p.block===3 && p.side==='south');return [f.x+9*f.nz+2.6*f.nx,1.6,f.z-9*f.nx+2.6*f.nz,f.x-6*f.nz,1.5,f.z+6*f.nx,70]})()
// Optional filters for quick looks: ONLY=<regex of pose names>, PHASES=0,4.
if(process.env.ONLY)for(const k of Object.keys(poses))if(!new RegExp(process.env.ONLY).test(k))delete poses[k]
const phases=(process.env.PHASES||'0,4').split(',').map(Number)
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
  for(const phase of phases){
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
      await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3,6));c.fov=v[6];c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},v)
      await p.waitForTimeout(230)
      await p.evaluate(()=>{window.qaFrames=[]})
      await p.waitForTimeout(400)
      const key=phase+'-'+name
      const counters=await p.evaluate(()=>window.__aqpDebug.perf())
      report[key]={...frameStats(await p.evaluate(()=>window.qaFrames)),triangles:counters.triangles}
      await p.screenshot({path:`${dir}${tag}-${key}.jpg`,quality:73})
      console.log(tag,key,report[key].drawsMedian,report[key].frameMedianMs)
    }
  }
  report.errors=errors
  writeFileSync(dir+tag+'.json',JSON.stringify(report,null,1)+'\n')
  await p.close()
}finally{await browser.close();await dev.close()}
