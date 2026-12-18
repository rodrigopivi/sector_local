// ENV_43 matched views of the second report.
// node tasks/evidence/ENV_43/views.mjs <tag> <root> <gpu|gl>
// Clear morning preset (0) as in the user's screenshots, 960 × 600,
// seed 33, low texture mode, headless Chrome. Poses: [eye, target, fov].
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [tag='review',root='.',backend='gpu',only]=process.argv.slice(2)
const dir='tasks/evidence/ENV_43/views/'
mkdirSync(dir,{recursive:true})
export const poses={
  pointedDoor:[71,1.7,-167,76,1.4,-171.5,62],
  sillarDoor:[71.5,1.7,-150,76,1.2,-154.5,62],
  moral:[66,3.2,-175.5,66,0,-190,60],
  zela:[68,3.4,-424,68,0,-436,60],
  mouthFlush:[63,2.4,-129,58.5,0,-125.2,60],
  eastCorner:[66,2.4,-64,71.4,0,-71.2,60],
  eastStreet:[60,1.7,-48,64,1.5,-80,62],
  westCorner:[-56,2.4,-66,-61.7,0,-73.4,60],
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
