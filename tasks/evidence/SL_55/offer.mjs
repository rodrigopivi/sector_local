// SL_55. The offer of M04 on a desk and on a phone, in both languages. Needs qa-output/dist-h (tasks/evidence/SL_26/hook.mjs).
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const {cityId,version,seed}=data,save=JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))})
try{for(const [name,touch,language] of [['desktop',false,'es'],['phone',true,'es'],['phone-en',true,'en']]){
  const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}),p=await c.newPage()
  await c.addInitScript(([v,language])=>{localStorage.setItem('sectorlocal.campaign.v1.arequipa',v);localStorage.setItem('apu.walk.v1',JSON.stringify({language}))},[save,language])
  await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=low`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.express'))
  await p.evaluate(()=>{const g=window.__game;Object.assign(g.walk.feet,{x:-20.4,z:-35.9})});await p.waitForSelector('.express[data-state=offer] .accept:enabled');await p.waitForTimeout(600)
  await p.screenshot({path:`qa-output/play/${name}.jpg`,type:'jpeg',quality:80})
  const fits=await p.evaluate(()=>{const r=document.querySelector('.express .brief').getBoundingClientRect(),a=document.querySelector('.express .accept').getBoundingClientRect();return [r.top>=0,r.bottom<=innerHeight,a.bottom<=innerHeight]})
  console.log(name,fits,(await p.locator('.express .brief span').innerText()));if(fits.includes(false))code=1;await c.close()}
}catch(e){console.log('FAIL',e.message.slice(0,300));code=1}finally{await b.close();await s.close();process.exit(code)}
