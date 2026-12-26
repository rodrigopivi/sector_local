// Run in the candidate worktree. Pass the control revision as the first argument.
// Freeze the animation clock in both builds, but let preparation run normally.
import {build,preview} from 'vite'
import {execFileSync} from 'node:child_process'
import {writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from '../../../tools/chrome.mjs'
import {expose} from '../../../tools/engine/profile/build.mjs'
import {compareImages} from '../../../tools/capture.mjs'
const [control='43e0c4bc',card='CORE_54']=process.argv.slice(2)
const dir=resolve('qa-output',card,'pictures')
const views=[[0,35,0,-45],[37,-29,36,-66],[49,-45,65,-60],[66,-58,67,-100],[99,-65,140,-66],[109,-66,85,-65]]
const rows=[]
for(const name of ['before','after']){
  const outDir=dir+'/'+name
  const instrument={name:'control',enforce:'pre',transform(source,id){
    if(!/src\/(cities\/arequipa\/start|interiors\/craft|pedestrians|lighting|renderer|gradualDraws|sectors)\.ts$/.test(id))return
    const path=id.slice(process.cwd().length+1)
    const code=name==='before'?execFileSync('git',['show',control+':'+path],{encoding:'utf8'}):source
    return {code:code.replace('if(foot&&(foot.x!==x0||foot.z!==z0))streets.depart()', 'if(streets.waiting)streets.depart()').replace('document.hidden?undefined:pacer.step(ms)','document.hidden?undefined:0')
      .replace('residents.update(1/60,','residents.update(0,').replace('animate((ms-pausedMs)/1000)','animate(0)'),map:null}
  }}
  await build({plugins:[instrument,expose()],build:{outDir},logLevel:'error'})
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  try{
    for(const api of ['webgl','webgpu']){
      const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
      try{
        const p=await b.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        await p.addInitScript(gl=>{
          let seed=419
          Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
          if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
        },api==='webgl')
        await p.clock.setFixedTime(new Date('2026-12-26T13:00:00Z'))
        await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?play&quality=high')
        await p.waitForFunction(()=>window.__game?.data.residents==='ready',null,{timeout:90000})
        await p.waitForTimeout(5000)
        for(const [i,view] of views.entries()){
          const image=await p.evaluate(async ([view,api])=>{
            const g=window.__game
            if(!!g.renderer.backend.isWebGPUBackend!==(api==='webgpu'))throw Error('Renderer mismatch')
            const [x,z,u,v]=view
            window.__frame=c=>{c.position.set(x,1.95,z);c.lookAt(u,2.6,v);c.updateMatrixWorld();return true}
            for(let j=0;j<12;j++)await new Promise(requestAnimationFrame)
            return new Promise(done=>{window.__after=()=>{window.__after=null;done(g.renderer.domElement.toDataURL())}})
          },[view,api])
          const bytes=Buffer.from(image.split(',')[1],'base64'),file=api+'-'+i+'.png'
          writeFileSync(outDir+'/'+file,bytes)
          if(name==='after'){
            const diff=compareImages(readFileSync(dir+'/before/'+file),bytes)
            rows.push({file,view,...diff})
            console.log(file,diff.pixels)
          }
        }
        if(errors.length)throw Error(errors.join())
      }finally{await b.close()}
    }
  }finally{await server.close()}
}
writeFileSync(dir+'/results.json',JSON.stringify(rows,null,2))
