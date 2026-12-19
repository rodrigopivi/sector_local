// ANIM_09 rider poses on both renderers.
//   node tasks/evidence/ANIM_09/shots.mjs <gpu|gl>
// Headless Chrome (SwiftShader), 720 × 540, its own Vite cache under
// qa-output. Each state is one bicycle and one rider at the origin.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const backend=process.argv[2]??'gpu'
const dir='tasks/evidence/ANIM_09/shots/'
mkdirSync(dir,{recursive:true})
const dev=await createServer({cacheDir:resolve('qa-output/ANIM_09/vite-shots'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(let shot=0;shot<8;shot++)for(const view of ['left','front','back']){
    const p=await browser.newPage({viewport:{width:720,height:540}})
    if(backend==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    const errors=[]
    p.on('pageerror',e=>errors.push(String(e).slice(0,300)))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    await p.goto(`${dev.resolvedUrls.local[0]}tasks/evidence/ANIM_09/rider.html?shot=${shot}&view=${view}`)
    await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.ready==='1',null,{timeout:120000})
    await p.waitForTimeout(300)
    const label=await p.title(),got=await p.locator('canvas').getAttribute('data-backend')
    await p.screenshot({path:`${dir}${backend}-${shot}-${view}.jpg`,quality:85})
    console.log(backend,got,shot,view,label,errors.length?'ERRORS '+errors.join(' | '):'')
    await p.close()
  }
}finally{
  await browser.close()
  await dev.close()
}
