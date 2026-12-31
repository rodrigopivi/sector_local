// SL_68. The card of each mission at the size of the owner's iPhone 14 in landscape: offer, rules open, and just after accepting. Pictures and measures.
//   node tasks/evidence/SL_68/phone.mjs [1,2,4,5,6] [es|en]
import assert from 'node:assert/strict';import fs from 'node:fs';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const list=(process.argv[2]??'1,2,3,4,5,6').split(',').map(Number),language=process.argv[3]??'es',size={width:750,height:326};fs.mkdirSync('qa-output/play',{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--mute-audio']}),{cityId,version,seed}=data;let code=0
await Promise.all([0,1].map(async lane=>{for(const n of list.filter((_,i)=>i%2===lane)){
 const c=await b.newContext({viewport:size,hasTouch:true,isMobile:true,deviceScaleFactor:2}),p=await c.newPage(),errors=[];p.setDefaultTimeout(40000);p.on('pageerror',e=>errors.push(e.message))
 try{
  await c.addInitScript(([v,language])=>{localStorage.setItem('sectorlocal.campaign.v1.arequipa',v);localStorage.setItem('apu.walk.v1',JSON.stringify({language}))},[JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,n-1).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}),language])
  await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=low`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:70000});await p.waitForTimeout(1500)
  const shot=k=>p.screenshot({path:`qa-output/play/m${n}-${k}${language==='en'?'-en':''}.jpg`,type:'jpeg',quality:82}),card=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('.clean-plaza:not([hidden]) .brief')].find(e=>e.offsetParent!==null||e.getClientRects().length);if(!e)return;const r=e.getBoundingClientRect(),hit=[...document.querySelectorAll('.walk-hud button,.minimap,.clean-plaza .shoot')].filter(o=>{const q=o.getBoundingClientRect(),s=getComputedStyle(o);return q.width&&s.visibility==='visible'&&s.display!=='none'&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top}).map(o=>o.className);return {state:e.parentElement.dataset.state,h:Math.round(r.height),w:Math.round(r.width),top:Math.round(r.top),inside:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth,over:hit}})
  console.log(n,'at start',await card(),await p.evaluate(()=>{const f=window.__game.walk.feet;return [f.x,f.z].map(Math.round).join()}));await shot('0')
  const offer=await p.locator('.clean-plaza[data-state=offer]:not([hidden]) .accept').count()
  if(offer){
   await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled');await p.waitForTimeout(400);let m=await card();console.log(n,'offer',m);await shot('1-offer');assert.ok(m.h<size.height/2&&m.inside&&!m.over.length)
   await p.locator('.clean-plaza[data-state=offer] .rules').tap();await p.waitForTimeout(200);m=await card();console.log(n,'rules',m);await shot('2-rules');assert.ok(m.inside)
   await p.locator('.clean-plaza[data-state=offer] .rules').tap();await p.waitForTimeout(100);assert.ok((await card()).h<size.height/2)
   await p.locator('.clean-plaza[data-state=offer] .accept').tap();await p.waitForTimeout(1500);m=await card();console.log(n,'running',m);await shot('3-running');assert.ok(m.h<80&&m.inside&&!m.over.length)
   const pin=await p.evaluate(()=>{const t=document.querySelector('.mission-pin:not([hidden])')?.getBoundingClientRect(),r=[...document.querySelectorAll('.clean-plaza:not([hidden]) .brief')].find(e=>e.getClientRects().length).getBoundingClientRect();return !t||t.top>=r.bottom-1});assert.ok(pin,'the sign is under the bar')
   if(n===1){await p.locator('.walk-hud .pause').tap();await p.waitForTimeout(400);await shot('4-pause');await p.locator('.walk-pause .leave').tap();await p.waitForFunction(()=>!document.body.classList.contains('walking'))}
  }
  assert.deepEqual(errors,[])
 }catch(e){code=1;console.log(n,'FAIL',e.message.slice(0,300));await p.screenshot({path:`qa-output/play/m${n}-fail.jpg`,type:'jpeg'}).catch(()=>{})}finally{await c.close()}
}}));await b.close();await s.close();process.exit(code)
