// SL_53. From the fountain to the ring on foot, in a build with a handle on the scene (tasks/evidence/SL_26/hook.mjs qa-output/dist-h):
// the card and the mark that lead to the café, the door, don Beto's words, the ring, and back to the café.
// MODE=desktop|phone [FAR=1: walk the whole way from the plaza] [WANT=en] node tasks/evidence/SL_53/way.mjs
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs';import assert from 'node:assert/strict'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const touch=process.env.MODE==='phone',en=process.env.WANT==='en',name=(touch?'phone':'desktop')+'-way',out='qa-output/play/';fs.mkdirSync(out,{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']})
const errors=[],t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a);let code=0
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})
 if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 const {cityId,version,seed}=data,completed=data.missions.slice(0,2).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))
 await c.addInitScript(([k,v,en])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:en?'en':'es'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed}),en])
 await c.addInitScript(()=>{window.__said=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!window.__said.includes(this))window.__said.push(this);return play.call(this)}});const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(q.type()==='error'||/M03/.test(q.text()))log(q.text().slice(0,300))})
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?walkAudit&quality=${touch?'low':'high'}`)
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}${name}-${n}.jpg`,type:'jpeg',quality:80})
 const card=()=>p.locator('.invitation .brief').innerText().then(t=>t.replace(/\n+/g,' | ')),offer=()=>p.locator('.ring-ui .offer').innerText().then(t=>t.replace(/\n+/g,' | '))
 const pin=()=>p.locator('.mission-pin:not([hidden])').allInnerTexts(),press=sel=>touch?p.locator(sel).tap():p.keyboard.press('e')
 await p.waitForSelector('.invitation:not([hidden]) .brief');await wait(1500)
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=g.walk.feet;return {f:[f.x,f.y,f.z],d:[-e[8],-e[10]]}})
 const from=(await st()).f;log('start',from.map(v=>v.toFixed(1)).join(),await card(),await pin());assert.ok(from[2]>-20,'begins in the plaza');assert.equal(await p.locator('.ring-ui').isVisible(),false);await shot('1-plaza')
 const box=touch&&await p.locator('.pad').boundingBox();let held=new Set(),stick=false
 const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 async function go(x,z){if(touch){const cx=box.x+box.width/2,cy=box.y+box.height/2;if(!stick){await T('touchStart',cx,cy);stick=true}await T('touchMove',cx+x*42,cy-z*42);return}
  const w=new Set();if(z>.38)w.add('w');if(z<-.38)w.add('s');if(x>.38)w.add('d');if(x<-.38)w.add('a')
  for(const k of held)if(!w.has(k))await p.keyboard.up(k);for(const k of w)if(!held.has(k))await p.keyboard.down(k);held=w}
 async function stop(){if(stick){await T('touchEnd');stick=false}for(const k of held)await p.keyboard.up(k);held=new Set()}
 async function to(...way){for(const [x,z] of way)for(let k=0;;k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d);if(l<.35)break
  if(k>900){await stop();await shot('stuck');throw Error('stuck '+[x,z]+' at '+f)}await go((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);await wait(12)}await stop()}
 if(process.env.FAR)await to([10,-13.6],[25,-13.6],[36,-26],[46,-34],[43,-42],[36,-44.5],[-38,-44.5],[-46,-47],[-53,-55],[-57,-66],[-57,-108],[-56.6,-115],[-54.6,-119],[-51,-120.7],[8,-120.7])
 else await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:3,y:.035,z:-120.7}))
 await to([10.5,-122.4]);await wait(500);log('door',await card(),await pin(),'offer:',await p.locator('.walk-hud').innerText().catch(()=>''));await shot('2-door')
 await wait(900);await shot('3-open');await to([10.5,-127.2],[10.9,-130.2]);await wait(700);log('bar',(await st()).f.map(v=>v.toFixed(2)).join())
 await p.waitForSelector('.ring-ui .go:enabled');const voice=()=>p.evaluate(()=>window.__said.map(a=>[a.src.match(/m03-beto-\d/)?.[0],a.paused,+a.currentTime.toFixed(1)]))
 for(let k=0;k<4;k++){log(await offer());await wait(700);if(!en){const v=await voice(),on=v.filter(a=>!a[1]);log('voice',JSON.stringify(v));assert.deepEqual(on.map(a=>a[0]),k<3?['m03-beto-'+(k+1)]:[])}else assert.equal((await voice()).length,0);
  if(k===1&&!en){await (touch?p.locator('.walk-hud .pause').tap():p.keyboard.press('p'));await wait(300);assert.ok((await voice()).every(a=>a[1]),'silent in the pause');await p.locator('.walk-pause button').first().click();await wait(500);assert.ok((await voice()).some(a=>!a[1]),'goes on after the pause')}
await wait(500);await shot('4-word'+k);if(k<3)await press('.ring-ui .go');await wait(300)}
 const before=(await st()).f;await press('.ring-ui .go');await p.waitForFunction(()=>document.querySelector('.ring-ui').dataset.phase==='fight');await shot('5-ring')
 if(touch){await p.locator('.ring-ui .pause').tap();await p.locator('.ring-ui .out').tap()}else await p.keyboard.press('q')
 await wait(900);const after=(await st()).f;log('left at',after.map(v=>v.toFixed(2)).join(),await p.locator('.ring-ui').isVisible());assert.ok(Math.hypot(after[0]-before[0],after[2]-before[2])<.1&&Math.abs(after[1]-.035)<.02);await shot('6-back')
 // The room keeps its walls and floor after the ring, and the way out is free.
 await to([10.5,-127.2],[10.5,-122.4]);const free=(await st()).f;log('outside again',free.map(v=>v.toFixed(2)).join(),await card());assert.deepEqual(errors,[])
}catch(e){log('FAIL',e.message.slice(0,400));code=1}finally{log('errors',errors.length);await b.close();await s.close();process.exit(code)}
