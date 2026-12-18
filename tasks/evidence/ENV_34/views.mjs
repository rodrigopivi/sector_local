// ENV_34 matched views of the San Francisco frontages.
//   node tasks/evidence/ENV_34/views.mjs <tag> <root> <gpu|gl> [set]
// root is a checkout to serve: '.' for main's study facades, or the
// preview copy that wires src/sanFrancisco/frontages.ts into route.ts.
// Adapted from tasks/evidence/ENV_39/views.mjs: 960 × 540, low quality,
// seed 33, reduced motion, 56° vertical field of view. PHASE picks the
// lighting button (default 1, as in ENV_39).
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {frameStats} from '../../../tools/cathedralLoop.mjs'
const [tag='review',root='.',backend='gpu',set='all']=process.argv.slice(2)
const phase=+(process.env.PHASE??1)
const dir='qa-output/ENV_34/views/'+tag
mkdirSync(dir,{recursive:true})
// Eye and target in plaza metres. Reference IDs follow tasks/SAN_FRANCISCO.md.
const refs={
  'ref13-gate':[62.2,1.65,-123,66,3.2,-200],
  'ref16-block1':[70.5,1.65,-141,64.5,4,-205],
  'ref14-block1':[67,1.65,-152,66,4,-215],
  'ref12-moral':[66.5,1.65,-176,77,3.5,-190],
  'ref10-block2':[69,1.65,-214,70,4,-300],
  'ref08-ugarte':[66.5,1.65,-298,69.5,5,-380],
  'ref09-ugarte':[67.5,1.65,-311,70,5,-420],
  'ref07-block3':[65.8,1.65,-318,70,5,-430],
  'ref06-block3':[67.8,1.65,-382,69,6,-454],
  'ref05-zela':[67.8,1.65,-404,69,6,-454],
  'ref04-zela':[67.2,1.65,-414,69,8,-454],
}
// Each face from the opposite sidewalk, looking toward the church (s)
// and back toward the plaza (n). Returns from each cross-street arm.
const faces={}
for(const [leg,z0,z1,lx,rx] of [['1',-130,-180,59.3,74.6],['2',-191,-302,61,76.6],['3',-314,-426,62.4,78.2]]){
  faces[`face${leg}-left-s`]=[rx-1.5,1.65,z0,lx,4,z1]
  faces[`face${leg}-left-n`]=[rx-1.5,1.65,z1,lx,4,z0]
  faces[`face${leg}-right-s`]=[lx+1.5,1.65,z0,rx,4,z1]
  faces[`face${leg}-right-n`]=[lx+1.5,1.65,z1,rx,4,z0]
}
const returns={
  'moral-west':[50,1.65,-185.3,67,4,-185.3],'moral-east':[84,1.65,-185.3,67,4,-185.3],
  'ugarte-west':[51,1.65,-307.8,68,4,-307.8],'ugarte-east':[86,1.65,-307.8,68,4,-307.8],
  'zela-west':[52,1.65,-430.5,70,4,-428],'zela-east':[88,1.65,-430.5,70,4,-428],
}
const poses=set==='one'?{'ref10-block2':refs['ref10-block2']}:set==='refs'?refs:set==='faces'?faces:set==='returns'?returns:{...refs,...faces,...returns}
const dev=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'})
  await p.addInitScript(instrument,backend==='gl')
  await p.addInitScript(()=>{let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__camera&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:120000})
  await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  const report={backend:await p.locator('canvas').getAttribute('data-backend'),root}
  await p.locator('.lighting button').nth(phase).click({force:true})
  await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
  report.phase=phase
  for(const [name,pose] of Object.entries(poses)){
    await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.fov=56;c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},pose)
    await p.waitForTimeout(900)
    await p.evaluate(()=>{window.qaFrames=[]})
    await p.waitForTimeout(1100)
    report[name]={pose,...frameStats(await p.evaluate(()=>window.qaFrames))}
    await p.screenshot({path:`${dir}/${name}.jpg`,quality:88})
    console.log(name,report[name].frames,report[name].draws??'')
  }
  writeFileSync(dir+'.json',JSON.stringify(report,null,1)+'\n')
}finally{await browser.close();await dev.close()}
function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      if(fn)proto[key]=function(...args){draws++;return fn.apply(this,args)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.qaFrames=[]
  window.requestAnimationFrame=cb=>raf(time=>{
    const start=performance.now(),before=draws
    cb(time)
    if(draws>before)window.qaFrames.push([time,draws-before,performance.now()-start])
  })
}
