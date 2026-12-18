// ENV_41 matched views of each reported defect.
// node tasks/evidence/ENV_41/views.mjs <tag> <root> <gpu|gl>
// Clear morning preset (0) as in the user's screenshots, 960 × 600,
// seed 33, low texture mode, headless Chrome. Poses: [eye, target, fov].
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [tag='review',root='.',backend='gpu',only]=process.argv.slice(2)
const dir='tasks/evidence/ENV_41/views/'
mkdirSync(dir,{recursive:true})
export const poses={
  cornice:[69,2.4,-121,76,5.5,-132,62],
  eaves:[72.5,2.2,-309.5,79.5,7.5,-299,62],
  corner:[73,2.3,-431,80,5,-420,62],
  mouth:[66,3.5,-108,66,0,-140,56],
  mouthLow:[64,1.65,-112,62,.5,-124,56],
  seam:[67,1.7,-113,57,3.5,-126,60],
  step:[12,1.6,-53,14,1,-70,56],
  footingWest:[-44,1.4,-54,-39,1.2,-68,56],
  footingEast:[43.5,1.6,-50,47,1.2,-59.5,56],
}
const dev=await createServer({root,server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:960,height:600}})
  if(backend==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.addInitScript(()=>{let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})
  p.on('pageerror',e=>console.error(String(e).slice(0,300)))
  await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
  await p.waitForFunction(()=>window.__camera && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
  await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  await p.locator('.lighting button').nth(0).click({force:true})
  await p.waitForFunction(()=>+document.querySelector('.lighting').dataset.phase===0,null,{timeout:60000})
  const report={backend:await p.locator('canvas').getAttribute('data-backend'),poses}
  for(const [name,v] of Object.entries(poses).filter(([k])=>!only || k===only)){
    await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3,6));c.fov=v[6];c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},v)
    await p.waitForTimeout(1800)
    await p.screenshot({path:`${dir}${tag}-${name}.jpg`,quality:85})
    console.log(tag,name)
  }
  if(!only)writeFileSync(`${dir}${tag}.json`,JSON.stringify(report,null,1)+'\n')
}finally{await browser.close();await dev.close()}
