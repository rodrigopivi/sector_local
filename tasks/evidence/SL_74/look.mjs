// SL_74. The savings, the menu of finished missions and the signs, in a build with a handle (tasks/evidence/SL_26/hook.mjs qa-output/dist-h).
//   node tasks/evidence/SL_74/look.mjs [es|en]   MODE=desktop|phone for one size
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const lang=process.argv[2]??'es',{cityId,version,seed}=data,s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const box=(p,q)=>p.evaluate(q=>{const e=[...document.querySelectorAll(q)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),r:Math.round(r.right),b:Math.round(r.bottom),t:e.innerText}},q)
const meet=(a,b)=>a&&b&&a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b
for(const phone of [false,true].filter(p=>!process.env.MODE||p===(process.env.MODE==='phone'))){
 const name=(phone?'phone':'desktop')+'-'+lang,c=await b.newContext(phone?{viewport:{width:750,height:326},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:720}}),p=await c.newPage(),errors=[];p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message))
 const shot=k=>p.screenshot({path:`qa-output/play/look-${name}-${k}.jpg`,type:'jpeg',quality:82}),wait=ms=>p.waitForTimeout(ms)
 try{
  await c.addInitScript(([v,language])=>{localStorage.setItem('sectorlocal.campaign.v1.arequipa',v);localStorage.setItem('apu.walk.v1',JSON.stringify({language}))},[JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}),lang])
  const go=async()=>{await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.purse')&&document.body.classList.contains('walking')&&!document.querySelector('.city-load'),null,{timeout:70000});await wait(1200)}
  await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=${phone?'low':'high'}`);await go()
  const money=await box(p,'.purse b');console.log(name,'savings',money);assert.equal(money.t,'S/ 370')
  // Far from the courier, who is the next: the sign.
  await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:0,z:20}));await wait(900)
  for(let i=0;i<8;i++){await p.evaluate(()=>window.__game.walk.orbit(200,0));await wait(250);const pin=await box(p,'.mission-pin');if(i%4===0)console.log(name,'sign',pin);assert.ok(pin.b<(phone?100:110),'high');for(const q of ['.clean-plaza:not([hidden]) .brief','.minimap','.purse b','.walk-hud .pause'])assert.ok(!meet(pin,await box(p,q)),q+JSON.stringify([pin,await box(p,q)]))}
  await shot('sign')
  if(phone){
   for(const q of ['.walk-hud .pause','.clean-plaza:not([hidden]) .brief','.walk-hud .explore','.walk-hud .jump'])assert.ok(!meet(money,await box(p,q)),q)
   await p.locator('.walk-hud .pause').tap();await wait(300);await shot('pause');await p.locator('.walk-pause .replays summary').tap();await wait(200);await p.locator('.walk-pause .replays button').last().scrollIntoViewIfNeeded();await shot('pause-open')
  }else{await p.keyboard.press('Backquote');await wait(300);await shot('menu')
   console.log(name,'menu',await box(p,'.replays.side'))
   await p.keyboard.press('p');await wait(300);await shot('pause');await p.keyboard.press('p');await wait(200)}
  const list=phone?'.walk-pause .replays':'.replays.side';assert.deepEqual(await p.locator(list+' button').count(),3)
  await Promise.all([p.waitForNavigation(),p.locator(list+' button').nth(1)[phone?'tap':'click']()]);await go()
  const f=await p.evaluate(()=>[window.__game.walk.feet.x,window.__game.walk.feet.z].map(Math.round).join());console.log(name,'again',p.url().split('?')[1],f,(await box(p,'.takedown .brief'))?.t.replace(/\n+/g,' | ').slice(0,90))
  assert.match(p.url(),/replay=M02/);assert.equal((await box(p,'.purse b')).t,'S/ 370')
  // The chase and its text.
  await p.waitForSelector('.takedown[data-state=offer] .accept:enabled');if(phone)await p.locator('.takedown .accept').tap();else await p.keyboard.press('e')
  await p.waitForSelector('.takedown .how.shown');const t0=Date.now();await wait(1200);const how=await box(p,'.takedown .how');console.log(name,'how',how);await shot('chase')
  for(const q of ['.takedown .brief','.walk-hud .pad','.mission-pin','.view-cycle'])assert.ok(!meet(how,await box(p,q)),q+JSON.stringify([how,await box(p,q)]));assert.ok(how.r<(phone?250:290))
  await p.waitForFunction(()=>!document.querySelector('.takedown .how.shown')||document.querySelector('.mission-lost:not([hidden])'),null,{timeout:26000});const seen=(Date.now()-t0)/1000;console.log(name,'gone after',seen.toFixed(1));assert.ok(seen>10&&seen<23)
  assert.deepEqual(errors,[]);console.log(name,'ok')
 }catch(e){code=1;console.log(name,'FAIL',e.message.slice(0,500),errors);await shot('fail').catch(()=>{})}finally{await c.close()}
}
await b.close();await s.close();process.exit(code)
