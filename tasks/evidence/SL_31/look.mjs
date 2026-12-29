// Opens a production build at the plain address and beside it. node tasks/evidence/SL_31/look.mjs, after vite build --outDir dist
import {preview} from 'vite';import {chromium} from '../../../tools/chrome.mjs';import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const s=await preview({logLevel:'error',build:{outDir:'dist'},preview:{host:'127.0.0.1',port:0}}),url=`http://127.0.0.1:${s.httpServer.address().port}/`
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const {cityId,version,seed}=data,save=n=>JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,n).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))})
try{for(const [name,query,n,phone] of [['new','',0,false],['new-phone','',0,true],['M01-done','',1,false],['campaign','?campaign=opening',0,false],['play','?play',0,false],['tour','?tour',0,false]]){
 const c=await b.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}),errors=[]
 if(phone)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 if(n)await c.addInitScript(([k,v])=>localStorage.setItem(k,v),['sectorlocal.campaign.v1.arequipa',save(n)])
 const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url+query)
 await p.waitForFunction(()=>!document.querySelector('.city-load'));if(!/play|tour/.test(query))await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled');await p.waitForTimeout(1200)
 console.log(name,await p.locator('canvas').getAttribute('data-backend'),'walking',await p.evaluate(()=>document.body.classList.contains('walking')),'|',(await p.locator('.clean-plaza .brief strong').allTextContents()).join()||'no mission','| errors',errors.length)
 await p.screenshot({path:`qa-output/${name}.jpg`,type:'jpeg',quality:70});await c.close()}}catch(e){console.log('FAIL',e.message.slice(0,300));code=1}finally{await b.close();await s.close();process.exit(code)}
