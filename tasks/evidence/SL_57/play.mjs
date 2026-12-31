// SL_57. Plays M05 in a build with a handle on the scene (tasks/evidence/SL_26/hook.mjs qa-output/dist-h). The keys and the touches are real; the sight turns as the mouse would.
//   MODE=desktop|phone LEVEL=easy|normal|hard CLICK=1 COVER=1 LOSE=shot|slow|flee WANT=en TALK=1 (nobody is cut short) node tasks/evidence/SL_57/play.mjs
import {hear,speech} from '../SL_65/speech.mjs'
import {listen,tunes} from '../SL_63/tunes.mjs'
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const UP=+(process.env.UP??1.15),{MODE='desktop',LEVEL='normal',LOSE='',WANT='es'}=process.env,touch=MODE==='phone',name=MODE+'-'+LEVEL+(LOSE&&'-'+LOSE);fs.mkdirSync('qa-output/play',{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const {cityId,version,seed}=data,save=JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,4).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}),errors=[],t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a)
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});await listen(c);await hear(c);const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(/M05|rror/.test(q.text()))log(q.text().slice(0,300))})
 if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await c.addInitScript(([v,level,language])=>{if(!localStorage.getItem('sectorlocal.campaign.v1.arequipa'))localStorage.setItem('sectorlocal.campaign.v1.arequipa',v);localStorage.setItem('apu.walk.v1',JSON.stringify({difficulty:level,language}))},[save,LEVEL,WANT])
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=${touch?'low':'high'}`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.ambush'),null,{timeout:60000})
 const put=(x,z)=>p.evaluate(([x,z])=>Object.assign(window.__game.walk.feet,{x,z}),[x,z]),wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:`qa-output/play/${name}-${k}.jpg`,type:'jpeg',quality:82})
 const text=()=>p.locator('.ambush .brief').innerText().then(t=>t.replace(/\n+/g,' | ')),pins=()=>p.locator('.mission-pin:not([hidden])').allInnerTexts(),press=(k,sel)=>touch?p.locator(sel).tap():p.keyboard.press(k)
 /** Turns the view to a place at some height over the player's feet. */
 const look=(x,z,up=1.1,y)=>p.evaluate(([x,z,up,y])=>{const g=window.__game,c=g.camera,f=g.walk.feet;for(let i=0;i<1;i++){const e=c.matrixWorld.elements,yaw=Math.atan2(e[8],e[10]),pitch=Math.asin(-e[9]),dx=x-c.position.x,dz=z-c.position.z,ty=(y??f.y)+up
  let a=Math.atan2(-dx,-dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const q=Math.atan2(ty-c.position.y,Math.hypot(dx,dz))-pitch,k=window.__turn??=.005;g.walk.orbit(-a/k,-q/k);return [a,q]}},[x,z,up,y])
 log(await pins(),await text());await shot('0-away')
 await put(-52.3,-68.4);await p.waitForSelector('.ambush[data-state=offer] .accept:enabled',{timeout:30000});await wait(700);log(await text());await shot('1-offer')
 await press('e','.ambush .accept');await wait(4500);log(await text(),await pins());await look(-56,-97);await wait(400);await shot('2-street')
 await put(-56.2,-95);await p.waitForFunction(()=>/trampa|trap/.test(document.querySelector('.ambush .brief').innerText));await wait(2300);await shot('3-vans');await wait(2600);log(await text());await shot('4-thug')
 // SL_58. The leader says who they are. At the player's pace, or alone when nobody presses anything.
 for(let k=0;k<4;k++){await p.waitForSelector('.ambush.talking .state',{state:'attached',timeout:15000});await wait(k?500:1100);log(await text());await shot('4-talk'+k);if(process.env.TALK||LOSE==='slow'&&k===0)await p.waitForFunction(t=>document.querySelector('.ambush .brief').innerText!==t,await p.locator('.ambush .brief').innerText(),{timeout:15000});else await press('e','.explore');await wait(150)}
 if(LOSE!=='slow'){
  await p.waitForFunction(()=>/Golpea|Golpear|Strike/.test(document.querySelector('.explore').textContent),null,{timeout:15000});await shot('5-strike');await press('e','.explore');await wait(900);await shot('6-blow')
  await p.waitForSelector('.ambush.armed .state',{timeout:8000});await wait(500);log(await text());await shot('7-armed')
  if(LOSE==='flee')await put(-56,-60)
  const until=Date.now()+(+process.env.MOST||110000);let k=0,pics=0,since=0,fired=0,last=0,traced=0,healing=false
  // Behind a stack while nobody can be seen from there; the sight on whoever shows.
  for(;;){const q=await p.evaluate(()=>{const g=window.__game,f=g.walk.feet;return {f:{...f},shown:document.querySelector('.ambush').dataset.state,armed:document.querySelector('.ambush').classList.contains('armed'),lost:!!document.querySelector('.mission-lost:not([hidden])'),dots:[...document.querySelectorAll('.minimap .patrol')].length,foes:g.residents.guests.filter(o=>!o.gone&&o.x>-64&&o.x<-48&&o.z<-70&&o.z>-126&&Math.hypot(o.x+56.6,o.z+113.5)>.2&&Math.hypot(o.x+55.9,o.z+81.5)>.2&&Math.hypot(o.x-f.x,o.z-f.z)>.5).map(o=>{// In sight: nothing as high as a person between both.
     const dx=o.x-f.x,dz=o.z-f.z,seen=!g.walk.blocks.some(b=>{if(b.top<f.y+1.4||Math.abs(b.x-f.x)>40+b.w||Math.abs(b.z-f.z)>40+b.d)return false;let t0=0,t1=1;for(const [p,d,h] of [[b.c*(f.x-b.x)-b.s*(f.z-b.z),b.c*dx-b.s*dz,b.w],[b.s*(f.x-b.x)+b.c*(f.z-b.z),b.s*dx+b.c*dz,b.d]]){if(!d){if(Math.abs(p)>h)return false;continue}const u=(-h-p)/d,v=(h-p)/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}return t0<=t1})
     return {x:o.x,y:f.y,z:o.z,down:false,seen}})}})
   if(q.lost||q.shown==='done')break;
   if(process.env.TRACE&&Date.now()-traced>1200){traced=Date.now();log(await p.evaluate(()=>document.querySelector('.ambush strong').textContent+' '+document.querySelector('.ambush .life b').style.transform+' '+document.querySelector('.ambush .state output').textContent),'me',q.f.x.toFixed(1),q.f.z.toFixed(1),'foes',q.foes.map(o=>o.x.toFixed(0)+','+o.z.toFixed(0)).join(' '),healing?'heals':'')}if(Date.now()>until)throw Error('too long '+await text())
   const near=q.foes.filter(o=>!o.down).sort((a,b)=>Math.hypot(a.x-q.f.x,a.z-q.f.z)-Math.hypot(b.x-q.f.x,b.z-q.f.z))
   if(process.env.COVER&&near[0]&&q.armed&&!LOSE){// Behind the crates for a while after some shots, on the side away from the nearest one. It is put there, as if it had walked.
    const away=near[0].z<-92?-90.9:-93.5,life=await p.evaluate(()=>+document.querySelector('.ambush .life b').style.transform.slice(7,-1)),turn=fired&&fired%3===0&&last!==fired
    healing=life<.5||healing&&life<.85;if((turn||healing)&&!near.some(o=>o.seen&&Math.abs(q.f.z-away)<.5&&Math.abs(q.f.x+59.4)<.5)){last=fired;await put(-59.4,away);await wait(healing?300:900);continue}
    if(!healing)await put(-59.4+1.25,away)}
   if(near[0]&&q.armed&&LOSE!=='shot'){const sight=near.filter(o=>o.seen);if(process.env.COVER&&!sight.length){await wait(60);continue}
    const foe=process.env.COVER?sight[0]:near[k%Math.min(2,near.length)],d=await look(foe.x,foe.z,UP,foe.y);await wait(60);const e=await look(foe.x,foe.z,UP,foe.y)
    if(Math.abs(e?.[0]??0)<.03&&Date.now()-since>550){since=Date.now();fired++;touch?await p.locator('.ambush .shoot').dispatchEvent('pointerdown'):process.env.CLICK?await p.mouse.click(700,360):await p.keyboard.press('z');if(pics<4&&fired%5===2){pics++;await shot('8-fight'+pics)}if(fired%6===0)k++}}
   await wait(40)}
  log('fired',fired)
 }else await p.waitForSelector('.mission-lost:not([hidden])',{timeout:30000})
 await wait(500);const lost=await p.locator('.mission-lost:not([hidden])').count();await shot('9-end')
 if(lost){log('LOST',(await p.locator('.mission-lost').innerText()).replace(/\n+/g,' | '));await press('e','.mission-lost button');await wait(900);const f=await p.evaluate(()=>({...window.__game.walk.feet}));log('again',f.x.toFixed(1),f.z.toFixed(1),await text());assert.ok(Math.hypot(f.x+52.5,f.z+68.5)<2);assert.equal(await p.getAttribute('.ambush','data-state'),'offer')}
 else{log(await text());assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sectorlocal.campaign.v1.arequipa')).completed.length),5);await press('e','.ambush .accept');await wait(1500);/* SL_66. The next mission follows. */const next=await pins();log(next,await p.locator('.lookout .brief').innerText());assert.match(next.join(),/Toño/);await put(3,51.6);await p.waitForSelector('.lookout[data-state=offer] .accept:enabled',{timeout:30000});await press('e','.lookout .accept');await wait(600);assert.equal(await p.getAttribute('.lookout','data-state'),'active');await shot('10-free')}
 if(!process.env.ANY)assert.equal(!!lost,!!LOSE);assert.deepEqual(errors,[]);log('ok')
}catch(e){log('FAIL',e.message.slice(0,500));code=1;try{await b.contexts()[0].pages()[0].screenshot({path:`qa-output/play/${name}-fail.jpg`,type:'jpeg'})}catch{}}finally{try{log('spoken',await speech(b.contexts()[0].pages()[0]));log('tune of victory',JSON.stringify(await tunes(b.contexts()[0].pages()[0])))}catch{}await b.close();await s.close();process.exit(code)}
