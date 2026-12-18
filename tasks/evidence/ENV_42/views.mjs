// ENV_42 matched views of the raised Cathedral and San Francisco flights.
// node tasks/evidence/ENV_42/views.mjs <tag> <root> <gpu|gl>
// Clear morning preset (0) as in the user's screenshots, 960 × 600,
// seed 33, low texture mode, headless Chrome. Poses: [eye, target, fov].
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [tag='review',root='.',backend='gpu',only]=process.argv.slice(2)
const dir='tasks/evidence/ENV_42/views/'
mkdirSync(dir,{recursive:true})
export const poses={
  cathedralFront:[8,1.65,-48,10,1.5,-72,62],
  cathedralWest:[-50,1.65,-50,-44,1.4,-66,62],
  cathedralEast:[54,1.65,-52,47,1.3,-62,62],
  zelaFlight:[64,1.9,-430,66,1.5,-445,62],
  zelaCorner:[50,1.8,-431,58,1.6,-440,62],
  gardenFlight:[44,2.2,-433,56,1.8,-455,62],
  gardenAlong:[50,1.7,-455,54,1.6,-437,62],
  atriumTop:[64,40,-445,64,0,-445.01,60],
}
const dev=await createServer({root,cacheDir:'qa-output/.vite-'+tag,server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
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
