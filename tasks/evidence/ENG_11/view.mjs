// The profile in the running game: a picture, its own cost, and the frames with and without it in turns.
//   node tasks/evidence/ENG_11/view.mjs OUT [webgl]
import {mkdirSync,writeFileSync} from 'node:fs'
import {develop,launch,open,quiet,machine} from '../../../tools/engine/profile/open.mjs'
const [out,way]=process.argv.slice(2),webgl=way==='webgl',name=webgl?'webgl':'webgpu';mkdirSync(out,{recursive:true})
await quiet();const site=await develop(),b=await launch()
try{
  const {page,errors}=await open(b,site.url+'?play&quality=high',{webgl}),power=machine().power
  // CPU time of whole frames from the probe, eight seconds each, in turns.
  const cost=on=>page.evaluate(async on=>{__aqpDebug.setProfile(on);await new Promise(r=>setTimeout(r,1000));const from=performance.now();await new Promise(r=>setTimeout(r,8000))
    const w=__probe.frames.filter(f=>f.at>from).map(f=>f.work).sort((a,b)=>a-b);return {frames:w.length,median:w[w.length>>1],p95:w[Math.floor(w.length*.95)]}},on)
  await page.keyboard.down('w');const turns=[];for(let i=0;i<4;i++)for(const on of i%2?[true,false]:[false,true])turns.push({on,...await cost(on)})
  await page.keyboard.up('w');await page.evaluate(()=>__aqpDebug.setProfile(true));await page.waitForTimeout(33000)
  const report=await page.evaluate(()=>__aqpDebug.profile()),text=await page.evaluate(()=>document.querySelector('.aqp-debug-hud').textContent);await page.screenshot({path:`${out}/${name}.png`})
  const off=await page.evaluate(()=>{__aqpDebug.defaults();return document.querySelector('.aqp-debug-hud').hidden})
  writeFileSync(`${out}/${name}.json`,JSON.stringify({power:[power,machine().power],turns,report,text,hiddenAfterDefaults:off,errors},null,1));console.log(name,JSON.stringify(turns),text,off,errors)
}finally{await b.close();await site.close()}
