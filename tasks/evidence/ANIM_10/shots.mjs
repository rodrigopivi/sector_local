// ANIM_10 pedal-cycle strips: node tasks/evidence/ANIM_10/shots.mjs [gpu|gl] [mode] [view] [frames]
// Headless Chrome (SwiftShader). One frame per 1/frames of a crank turn,
// each after riding from a mount at the mode's cadence.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const [backend='gpu',mode='cruise',view='left',count='8']=process.argv.slice(2)
const dir='tasks/evidence/ANIM_10/shots/'
mkdirSync(dir,{recursive:true})
const dev=await createServer({cacheDir:resolve('qa-output/ANIM_10/vite-shots'),server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:480,height:400}})
  if(backend==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e).slice(0,300)))
  await p.goto(`${dev.resolvedUrls.local[0]}tasks/evidence/ANIM_10/rider.html`)
  await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.ready==='1',null,{timeout:120000})
  const cadence={cruise:62,sprint:90,turn:58}[mode]
  const turn=60/cadence
  for(let i=0;i<+count;i++){
    const crank=await p.evaluate(([m,s,v])=>window.frame(m,s,v),[mode,1+turn*i/+count,view])
    await p.screenshot({path:`${dir}${backend}-${mode}-${view}-${i}.jpg`,quality:85})
    console.log(i,'crank',(crank%(2*Math.PI)).toFixed(2))
  }
  if(errors.length)console.log('ERRORS',errors.join(' | '))
}finally{
  await browser.close()
  await dev.close()
}
