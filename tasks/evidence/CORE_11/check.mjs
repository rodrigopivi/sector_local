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
   let last=0
   function sample(t){
     if(last&&t-last>45)window.gaps.push([Math.round(t),Math.round(t-last),document.querySelector('.walk-toggle')?.dataset.feet])
     last=t;requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
 })
 const start=Date.now()
 await p.goto(url+'?play&walkAudit&quality=low')
 await p.waitForSelector('canvas[data-backend]')
 results.control=Date.now()-start
 results.backend=await p.locator('canvas').getAttribute('data-backend')
 const sample=async name=>{
   const {frames,gaps}=await p.evaluate(()=>{const v={frames:window.qaFrames,gaps:window.gaps};window.qaFrames=[];window.gaps=[];return v})
   results[name]={...frameStats(frames),gaps}
   console.log(mode,name,results[name].frameMaxMs,results[name].cpuMaxMs,gaps.slice(-3))
   writeFileSync('qa-output/CORE_11/'+tag+'-'+mode+'.json',JSON.stringify(results,null,2))
 }
 await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready')
 await sample('start')
 if(!process.env.RAIN_ONLY){
 await p.keyboard.down('s')
 await p.waitForFunction(()=>window.qaFeet()[2]>=39.7)
 await p.keyboard.up('s')
 await p.keyboard.down('d')
 await p.waitForFunction(()=>window.qaFeet()[0]>51)
 await p.keyboard.up('d')
 await p.waitForTimeout(400)
 await sample('east')
 }
 await p.keyboard.press('Escape')
 await p.locator('.lighting button').nth(4).click()
 await p.waitForFunction(()=>+document.querySelector('.lighting').dataset.phase===4)
 await sample('night')
 const shot=name=>p.screenshot({path:'qa-output/CORE_11/'+tag+'-'+mode+'-'+name+'.jpg',quality:85})
 if(process.env.CAPTURE)await shot('dry')
 if(process.env.CANCEL){
   await p.evaluate(()=>{
     const buttons=document.querySelectorAll('.lighting button')
     document.querySelector('.weather').click()
     buttons[0].click()
     buttons[4].click()
   })
   await p.waitForTimeout(1200)
   const dry=await p.locator('.weather').evaluate(b=>!b.disabled && b.getAttribute('aria-pressed')==='false')
   if(!dry)throw Error('Dawn cancellation failed')
 }
 const click=Date.now()
 await p.locator('.weather').click()
 await p.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true')
 results.rainStart=Date.now()-click
 if(process.env.CAPTURE){
   await p.waitForTimeout(800);await shot('falling')
   await p.waitForTimeout(2400);await shot('middle')
   await p.waitForTimeout(7000);await shot('wet')
 }else await p.waitForTimeout(10500)
 await sample('rain')
 await p.locator('.weather').click()
 await p.waitForTimeout(3300)
 await sample('dry')
 if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
}
}finally{await server.close()}
