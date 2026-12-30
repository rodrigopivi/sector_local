// The offer and the first words of M04, at desktop and phone size, in both languages. node tasks/evidence/SL_46/card.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
// How long the frame takes that makes each uniform.
const hook={name:'see',enforce:'pre',transform(c,id){if(/express\/index\.ts$/.test(id))return swap(c,'kit.dress(bare.body.mesh);','{const t=performance.now();kit.dress(bare.body.mesh);((window as any).__made??=[]).push(+(performance.now()-t).toFixed(1))};')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data
 for(const [name,language,size] of [['desktop','es',{viewport:{width:1280,height:720}}],['phone','es',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}],['english','en',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}]]){
  const x=await b.newContext(size),p=await x.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/M04/.test(m.text()))errors.push(m.text())})
  await p.addInitScript(([k,v,language])=>{localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language,difficulty:'normal'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))}),language])
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);await p.waitForSelector('.express .accept:enabled',{timeout:60000});await p.waitForTimeout(700)
  await p.screenshot({path:`qa-output/play/offer-${name}.jpg`,type:'jpeg',quality:88})
  const fit=await p.evaluate(()=>{const e=document.querySelector('.express'),r=e.getBoundingClientRect(),a=e.querySelector('.accept').getBoundingClientRect(),all=[e,...e.querySelectorAll('*')].filter(q=>q.scrollHeight>q.clientHeight+1&&getComputedStyle(q).overflowY!=='visible').map(q=>q.className+' '+getComputedStyle(q).overflowY);return {card:[r.top,r.bottom].map(Math.round),accept:[a.top,a.bottom].map(Math.round),screen:innerHeight,scrolls:all}})
  if(size.hasTouch)await p.tap('.express .accept');else await p.keyboard.press('e');await p.waitForTimeout(700)
  await p.screenshot({path:`qa-output/play/ride-${name}.jpg`,type:'jpeg',quality:88})
  console.log(name,JSON.stringify(fit),'ms to dress',JSON.stringify(await p.evaluate(()=>window.__made)),'|',(await p.locator('.express').innerText()).replace(/\s+/g,' '),errors);await x.close()
 }
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
