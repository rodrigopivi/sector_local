// SL_56. Tries M04 on foot, gets off half way, and is arrested. Needs qa-output/dist-h (tasks/evidence/SL_26/hook.mjs). MODE=desktop|phone
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const touch=process.env.MODE==='phone',name=touch?'phone':'desktop';fs.mkdirSync('qa-output/play',{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const {cityId,version,seed}=data,save=JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}),errors=[]
try{
  const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}),p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message))
  await c.addInitScript(v=>localStorage.setItem('sectorlocal.campaign.v1.arequipa',v),save)
  await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=low`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.express'),null,{timeout:40000})
  const put=(x,z)=>p.evaluate(([x,z])=>Object.assign(window.__game.walk.feet,{x,z}),[x,z]),wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:`qa-output/play/${name}-${k}.jpg`,type:'jpeg',quality:80})
  const text=()=>p.locator('.express .brief').innerText().then(t=>t.replace(/\n+/g,' | ')),clock=async()=>{const [,m,q]=(await text()).match(/(\d):(\d\d)/);return m*60+ +q},pins=()=>p.locator('.mission-pin:not([hidden])').allInnerTexts()
  const press=(k,sel)=>touch?p.locator(sel).tap():p.keyboard.press(k),log=(...a)=>console.log(name,...a),bike=()=>p.evaluate(()=>window.__game.walk.riding)
  await put(-20.4,-35.9);await p.waitForSelector('.express[data-state=offer] .accept:enabled');await wait(500);await shot('offer');await press('e','.express .accept');await wait(900)
  const full=await clock();log(await text(),await pins());await shot('to-bike');assert.match((await pins()).join(),/Bicicleta/);assert.equal((await pins()).length,1)
  // On foot to the client: nobody takes the package, and the clock stands.
  await put(-179.5,-157);await wait(1500);log('on foot at the client:',await text());assert.match(await text(),/Súbete a la bicicleta/);assert.equal(await clock(),full);assert.doesNotMatch(await p.locator('.explore').innerText(),/Dar la mano/)
  await put(-25.4,-38.4);await p.waitForFunction(()=>document.querySelector('.explore').textContent==='Subir');await press('e','.explore');await p.waitForFunction(()=>window.__game.walk.riding);await wait(2600)
  log('riding:',await text(),await pins());assert.ok(await clock()<full);assert.match((await pins()).join(),/Cliente/);await shot('riding')
  // Off again: the clock goes on, and the mark leads back.
  await press('e','.explore');await p.waitForFunction(()=>!window.__game.walk.riding);await wait(500);const at=await clock();await wait(1600);log('off again:',await text(),await pins())
  assert.ok(await clock()<at);assert.match(await text(),/es en bicicleta/);assert.match((await pins()).join(),/Bicicleta/)
  // An officer comes. Afterwards a bicycle is beside the player.
  await put(-91,-71);await p.waitForSelector('.express[data-state=lost] .brief',{timeout:25000});await wait(1200);log(await text());await press('e','.express .accept');await wait(900)
  const far=await p.evaluate(()=>{const f=window.__game.walk.feet;return Math.min(...window.__game.walk.mark().bikes.bikes.map(b=>Math.hypot(b.x-f.x,b.z-f.z)))});log('after the arrest a bicycle at',far.toFixed(1),await text());assert.ok(far<6)
  assert.equal(await bike(),false);assert.deepEqual(errors,[]);log('ok')
}catch(e){console.log('FAIL',e.message.slice(0,500));code=1}finally{await b.close();await s.close();process.exit(code)}
