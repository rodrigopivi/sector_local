import {launch,instrument,frameStats,serve} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const [tag,...modes]=process.argv.slice(2)
const {server,url}=await serve(resolve(process.env.BUILD_DIR??'dist'))
try{
for(const mode of modes){
 const browser=await launch()
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[],results={errors}
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.setDefaultTimeout(90000)
 await p.addInitScript(instrument,mode==='gl')
 await p.addInitScript(()=>{
   window.gaps=[]
   window.links=[]
   const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram
   proto.linkProgram=function(program){
     const feet=document.querySelector('.walk-toggle')?.dataset.feet
     if(feet)window.links.push(JSON.parse(feet))
     return link.call(this,program)
   }
   let last=0
   function sample(t){
     if(last&&t-last>45)window.gaps.push([Math.round(t),Math.round(t-last),document.querySelector('.walk-toggle')?.dataset.feet])
     last=t;requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
 })
 const start=Date.now()
 p.on('console',m=>{if(m.type()==='log')console.log(m.text())})
 await p.goto(url+'?play&walkAudit&quality=low')
 await p.waitForSelector('canvas[data-backend]')
 results.control=Date.now()-start
 results.backend=await p.locator('canvas').getAttribute('data-backend')
 const sample=async name=>{
   const {frames,gaps}=await p.evaluate(()=>{const v={frames:window.qaFrames,gaps:window.gaps};window.qaFrames=[];window.gaps=[];return v})
   results[name]={...frameStats(frames),gaps}
   console.log(mode,name,results[name].frameMaxMs,results[name].cpuMaxMs,gaps.slice(-3))
   writeFileSync('qa-output/CORE_12/'+tag+'-'+mode+'.json',JSON.stringify(results,null,2))
 }
 await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready')
 await sample('start')
 await p.keyboard.down('s')
 await p.waitForFunction(()=>window.qaFeet()[2]>=39.7)
 await p.keyboard.up('s')
 await p.keyboard.down('d')
 await p.waitForFunction(()=>window.qaFeet()[0]>51)
 await p.keyboard.up('d')
 await p.waitForTimeout(400)
 await sample('east')
 results.walkLinks=await p.evaluate(()=>window.links.filter(([x,,z])=>x>0||z>35))
 console.log(mode,'links',results.walkLinks.slice(-10))
 writeFileSync('qa-output/CORE_12/'+tag+'-'+mode+'.json',JSON.stringify(results,null,2))
 if(process.env.VERIFY && mode==='gl' && results.walkLinks.length)throw Error('New WebGL programs during first walk')
 if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
}
}finally{await server.close()}
