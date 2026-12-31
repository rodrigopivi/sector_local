// SL_67. Plays M06 in a build with a handle on the scene (tasks/evidence/SL_26/hook.mjs qa-output/dist-h). Keys and touches are real; the sight turns as the mouse would.
// The robot learns who belongs to the cartel only from the two signs on the screen.
//   MODE=desktop|phone LEVEL=easy|normal|hard EARLY=1 LOSE=innocent|misses|escaped|time WANT=en node tasks/evidence/SL_67/play.mjs
// EARLY tries to fire at the first one found, which must do nothing but say why.
import {hear,speech} from '../SL_65/speech.mjs'
import {listen,tunes} from '../SL_63/tunes.mjs'
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const {MODE='desktop',LEVEL='normal',LOSE='',WANT='es',EARLY=''}=process.env,touch=MODE==='phone',name=['m06',MODE,LEVEL,LOSE,EARLY&&'early',WANT==='en'?'en':''].filter(Boolean).join('-');fs.mkdirSync('qa-output/play',{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const {cityId,version,seed}=data,save=JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,5).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}),errors=[],t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a)
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});await listen(c);await hear(c);const p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(/M06|rror/.test(q.text()))log(q.text().slice(0,300))})
 if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await c.addInitScript(([v,level,language])=>{if(!localStorage.getItem('sectorlocal.campaign.v1.arequipa'))localStorage.setItem('sectorlocal.campaign.v1.arequipa',v);localStorage.setItem('apu.walk.v1',JSON.stringify({difficulty:level,language}))},[save,LEVEL,WANT])
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=${touch?'low':'high'}`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.lookout'),null,{timeout:60000})
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:`qa-output/play/${name}-${k}.jpg`,type:'jpeg',quality:85})
 const text=()=>p.locator('.lookout .brief').innerText().then(t=>t.replace(/\n+/g,' | ')),pins=()=>p.locator('.mission-pin:not([hidden])').allInnerTexts(),press=(k,sel)=>touch?p.locator(sel).tap():p.keyboard.press(k)
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=g.walk.feet;return {f:[f.x,f.y,f.z],d:[-e[8],-e[10]]}})
 const box=touch&&await p.locator('.pad').boundingBox();let held=new Set(),stick=false
 const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 async function move(x,z){if(touch){const cx=box.x+box.width/2,cy=box.y+box.height/2;if(!stick){await T('touchStart',cx,cy);stick=true}await T('touchMove',cx+x*42,cy-z*42);return}
  const w=new Set();if(z>.38)w.add('w');if(z<-.38)w.add('s');if(x>.38)w.add('d');if(x<-.38)w.add('a')
  for(const k of held)if(!w.has(k))await p.keyboard.up(k);for(const k of w)if(!held.has(k))await p.keyboard.down(k);held=w}
 async function stop(){if(stick){await T('touchEnd');stick=false}for(const k of held)await p.keyboard.up(k);held=new Set()}
 async function to(...way){for(const [x,z] of way)for(let k=0;;k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d)||1;if(l<.4)break
  if(k>(z===57.2?45:700)){await stop();await shot('stuck');throw Error('stuck before '+[x,z]+' at '+f)}await move((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);await wait(12)}await stop()}
 log(await pins(),await text());await shot('0-away')
 await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:3,z:51.6}));await p.waitForSelector('.lookout[data-state=offer] .accept:enabled',{timeout:40000});await wait(900);log(await text());await shot('1-offer')
 await press('e','.lookout .accept');await wait(700);log(await text(),await pins())
 // Up two floors on foot.
 await to([2.4,57],[2.45,61.4],[2.25,68],[2.1,75.4]);log('landing',(await st()).f.map(v=>v.toFixed(1)).join(),await text());await to([-2.3,75.3],[-2.2,68],[-2.05,61.5],[-1.7,58.4]);await to([-1.62,57.2]).catch(async()=>{await stop()})
 await p.waitForSelector('.lookout.talking',{state:'attached'});await wait(600);log('roof',(await st()).f.map(v=>v.toFixed(1)).join(),await text());await shot('2-roof')
 await press('e',touch?'.lookout .accept':'');await wait(300);log(await text())
 const sign=await p.evaluate(()=>{const {guests}=window.__game.residents,i=guests.findIndex(g=>g.x===3.4&&g.z===53.2);window.__watched=guests.slice(i+1,i+12);return i});assert.ok(sign>=0)
 if(touch)await p.locator('.view-aim').tap();else await p.keyboard.press('g');await wait(700)
 await shot('3-wide');log(await text())
 if(touch){log('button',await p.locator('.view-zoom').innerText());await p.locator('.view-zoom').tap();await wait(300);await p.locator('.view-zoom').tap();await wait(100);log('button',await p.locator('.view-zoom').innerText())}else{await p.mouse.move(640,300);await p.keyboard.press('x');await wait(300);await p.keyboard.press('x')}
 await wait(500)
 /** One small turn towards a person. Returns how far off the sight still is, in metres at their distance. */
 const look=(i,up=1.05,lead=0)=>p.evaluate(([i,up,lead])=>{const g=window.__game,c=g.camera,o=window.__watched[i],e=c.matrixWorld.elements,yaw=Math.atan2(e[8],e[10]),pitch=Math.asin(-e[9]),x=o.x-Math.sin(o.yaw)*o.speed*lead,z=o.z-Math.cos(o.yaw)*o.speed*lead,dx=x-c.position.x,dz=z-c.position.z,l=Math.hypot(dx,dz)
  let a=Math.atan2(-dx,-dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const q=Math.atan2(.06+up-c.position.y,l)-pitch,k=.005*.95*Math.tan(c.fov*Math.PI/360)/Math.tan(65*Math.PI/360);g.walk.orbit(-a/k*.6,-q/k*.6);return {off:Math.hypot(a,q)*l,gone:o.gone,x:o.x,z:o.z}},[i,up,lead])
 const panel=()=>p.evaluate(()=>{const e=document.querySelector('.lookout .signs');return e.hidden?'':[...e.querySelectorAll('i')].map(i=>i.dataset.known).join()}),title=()=>p.locator('.lookout strong').innerText(),step=()=>p.evaluate(()=>document.querySelector('.mission-lost:not([hidden])')?'lost':document.querySelector('.lookout').dataset.state)
 const total=Number((await title()).match(/\/ (\d)/)[1]),cartel=[],others=[],pics=new Set(),n=await p.evaluate(()=>window.__watched.filter(o=>!o.gone).length)
 if(LOSE==='time'){await p.waitForSelector('.mission-lost:not([hidden])',{timeout:260000})}
 else{
  // Two people may cross and the wrong one be noted: like a player, the robot looks a second time.
  for(let turn=0;turn<3*n&&await step()==='active'&&cartel.length<total&&!/^(Faltan|Left)/.test(await title());turn++){
   const i=turn%n;if(cartel.includes(i))continue
   const until=Date.now()+30000;let last=''
   /* The panel may still speak of a neighbour while the sight turns. */let on=0;
   for(;;){const {off}=await look(i);await wait(45);on=off<.35?on+1:0;const q=on>3?await panel():'';if(q&&q!==last){last=q;if(!pics.has(q)&&pics.size<7){pics.add(q);await wait(250);await look(i);await shot('4-'+q.replace(',','-'))}}
    if(/yes,yes/.test(q)){cartel.push(i);break}
    /* The cross may have passed over the last one on its way. */if(/^(Faltan|Left)/.test(await title()))break;if(/\bno\b/.test(q)){others.push(i);break}
    if(Date.now()>until)throw Error('never sure of '+i+' '+q+' '+JSON.stringify(await look(i)))}
   log('person',i,last,await title())
   if(EARLY&&cartel.length===1&&!pics.has('early')){pics.add('early');await look(i);if(touch)await p.locator('.lookout .shoot').tap();else await p.keyboard.press('z');await wait(500);const t=await text();log('early',t);assert.match(t,/Todavía no puedes disparar|cannot shoot yet/);assert.equal(await step(),'active');await shot('4-early')}
  }
  await wait(500);log(await text());await shot('5-found')
  const shoot=async()=>{if(touch)await p.locator('.lookout .shoot').tap();else await p.keyboard.press('z')}
  if(LOSE==='misses'){await p.evaluate(()=>window.__game.walk.orbit(0,-900));for(let k=0;k<6&&await step()==='active';k++){await shoot();await wait(1500);log(await text())}}
  else{
   const aims=LOSE==='innocent'?[others[0]??await p.evaluate(([c,n])=>[...Array(n).keys()].find(i=>!c.includes(i)),[cartel,n])]:LOSE==='escaped'?cartel.slice(0,1):cartel
   const seen=new Set(aims)
   for(const i of aims){const until=Date.now()+25000;let since=0
    for(;;){const q=await look(i,1.05,.05);if(q.gone||await step()!=='active')break;await wait(30);if(q.off<.13&&Date.now()-since>1400){since=Date.now();await shoot();await wait(120);if(!pics.has('shot')){pics.add('shot');await shot('6-shot');await wait(400);await look(i);await shot('6-down')}log(await title(),(await text()).split(' | ')[2])}
     if(Date.now()>until)break}
    if(!LOSE)for(const k of await p.evaluate(()=>window.__watched.flatMap((o,k)=>!o.gone&&o.speed>1.3?[k]:[])))if(!seen.has(k)){seen.add(k);aims.push(k)}}
   if(LOSE==='escaped')await p.waitForSelector('.mission-lost:not([hidden])',{timeout:60000})
  }
 }
 await p.waitForFunction(()=>document.querySelector('.mission-lost:not([hidden])')||document.querySelector('.lookout').dataset.state==='done',null,{timeout:8000});await wait(600)
 const lost=await step()==='lost';await shot('9-end')
 if(lost){log('LOST',(await p.locator('.mission-lost').innerText()).replace(/\n+/g,' | '));await press('e','.mission-lost button');await wait(1200);log('again',(await st()).f.map(v=>v.toFixed(1)).join(),await text());assert.equal(await p.getAttribute('.lookout','data-state'),'offer')}
 else{await wait(3500);log(await text());assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sectorlocal.campaign.v1.arequipa')).completed.length),6);await press('e','.lookout .accept');await wait(800);assert.equal(await p.locator('.lookout:not([hidden])').count(),0);await shot('10-free')
  // SL_73. Mission 7 follows: one Toño, who offers it at the Portal de San Agustín (SL_76).
  await p.waitForSelector('.siege',{state:'attached'});await wait(1500);log('next',await pins());assert.match((await pins()).join(),/Toño/)
  // The one of mission 6 is gone, and the new one is made when the player comes near.
  assert.equal(await p.evaluate(()=>{let n=0;window.__game.scene.traverse(o=>{if(o.name==='Resident tono.plaza')n++});return n}),0)
  // Down both flights on foot, and across the plaza in one step.
  await to([-2.05,59.6],[-2.05,61.8],[-2.2,68],[-2.3,75.3],[2.1,75.4],[2.25,68],[2.45,61.4],[2.4,57],[2.4,53]);log('down',(await st()).f.map(v=>v.toFixed(1)).join());await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:-51.2,z:-10.4}))
await p.waitForSelector('.siege[data-state=offer] .accept:enabled',{timeout:15000});assert.equal(await p.evaluate(()=>{let n=0;window.__game.scene.traverse(o=>{if(o.name==='Resident tono.plaza')n++});return n}),1);log('siege',await p.locator('.siege .brief').innerText().then(t=>t.slice(0,120).replace(/\n+/g,' | ')),(await st()).f.map(v=>v.toFixed(1)).join())}
 assert.equal(lost,!!LOSE);assert.deepEqual(errors,[]);log('ok, errors 0')
}catch(e){log('FAIL',e.message.slice(0,500));code=1;try{await b.contexts()[0].pages()[0].screenshot({path:`qa-output/play/${name}-fail.jpg`,type:'jpeg'})}catch{}}finally{try{log('spoken',await speech(b.contexts()[0].pages()[0]));log('tune',JSON.stringify(await tunes(b.contexts()[0].pages()[0])))}catch{}await b.close();await s.close();process.exit(code)}
