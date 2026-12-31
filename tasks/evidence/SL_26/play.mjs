// Plays M01 with real input and points the cross straight at a bird. MODE=desktop|phone [ONE=1: one flock only] [WAIT=1: she goes on alone] [LOSE=miss|person|1: first miss on purpose, then hit a person, and begin again each time] node play.mjs
import {listen,tunes} from '../SL_63/tunes.mjs'
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
const touch=process.env.MODE==='phone',name=touch?'phone':'desktop',out='qa-output/play/';fs.mkdirSync(out,{recursive:true})
const way=JSON.parse(fs.readFileSync('tasks/evidence/SL_24/way.json'))
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']})
const replay=process.env.REPLAY,data=JSON.parse(fs.readFileSync('content/scenarios/arequipa.json'))
const errors=[],t0=Date.now(),log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1),...a)
let code=0
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})
 await listen(c);if(replay)await c.addInitScript(v=>{if(!localStorage.getItem('sectorlocal.campaign.v1.arequipa'))localStorage.setItem('sectorlocal.campaign.v1.arequipa',v)},JSON.stringify({cityId:data.cityId,version:data.version,seed:data.seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}));if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));await c.addInitScript(()=>{window.__said=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!window.__said.includes(this))window.__said.push(this);return play.call(this)}});const p=await c.newPage();p.setDefaultTimeout(40000)
 p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',m=>{if(m.type()==='error'||/M01|Campaña/.test(m.text())){log(m.text().slice(0,200))}})
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?campaign=opening&walkAudit&quality=${touch?'low':'high'}${replay?'&replay=M01':''}`)
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}${name}-${n}.jpg`,type:'jpeg',quality:80})
 const text=()=>p.locator('.brief:visible').first().innerText().then(t=>t.replace(/\n+/g,' | '))
 const press=(key,sel)=>touch?p.locator(sel).tap():p.keyboard.press(key)
 await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled');await wait(1500)
 log(await p.evaluate(()=>document.querySelector('canvas').dataset.renderer??window.__game.renderer.backend.constructor.name),await text());await shot('1-offer')
 await press('e','.accept');await wait(700);log(await text());await shot('2-start')
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=JSON.parse(document.querySelector('.walk-toggle').dataset.feet);return {f,d:[-e[8],-e[9],-e[10]],c:[...g.camera.position],fov:g.camera.fov}})
 // steer with the eight directions or the stick, relative to the view
 let held=new Set(),stick;const box=touch&&await p.locator('.pad').boundingBox().catch(()=>null)
 const touchTo=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 async function go(x,z){
  if(touch){const cx=box.x+box.width/2,cy=box.y+box.height/2;if(!stick){await touchTo('touchStart',cx,cy);stick=true}await touchTo('touchMove',cx+x*60,cy-z*60);return}
  const want=new Set();if(z>.38)want.add('w');if(z<-.38)want.add('s');if(x>.38)want.add('d');if(x<-.38)want.add('a');want.add('Shift')
  for(const k of held)if(!want.has(k))await p.keyboard.up(k);for(const k of want)if(!held.has(k))await p.keyboard.down(k);held=want}
 async function stop(){if(stick){await touchTo('touchEnd');stick=false}for(const k of held)await p.keyboard.up(k);held=new Set()}
 const begun=Date.now()
 const upstairs=[[-2.4,75.8],...way.slice(6)]
 async function walkTo(way,first){for(const [i,[x,z]] of way.entries()){for(let k=0;;k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz);if(l<(i===way.length-1?.3:.4))break
   if(k>600){log('STUCK',i,f);await shot('stuck');throw Error('stuck')}
   const h=Math.hypot(d[0],d[2]),fx=d[0]/h,fz=d[2]/h;await go((dx*-fz+dz*fx)/l,(dx*fx+dz*fz)/l);await wait(15)}
  if(first&&(i===1||i===5||i===8)){log(i,await text());await shot('3-way'+i)}}}
 await walkTo(way,true)
 // The other flight at the landing leads one floor too high. Go back down as the guide says.
 if((await st()).f[1]>8){await stop();log('TOO HIGH',await text());await shot('3-too-high');await walkTo([[-2.4,61.5],...upstairs])}
 await stop();log('up in',(Date.now()-begun)/1000,(await st()).f.map(n=>n.toFixed(2)).join(),await text());await wait(500)
 await shot('4-rail')
 // look with drags
 const at=[640,360];
 async function look(tx,ty,tz,tol,tries=14){for(let k=0;k<tries;k++){const {d,c,fov}=await st(),v=[tx-c[0],ty-c[1],tz-c[2]],yaw=Math.atan2(-d[0],-d[2]),pitch=Math.asin(d[1]),wy=Math.atan2(-v[0],-v[2]),wp=Math.atan2(v[1],Math.hypot(v[0],v[2]))
   let ey=wy-yaw;ey=Math.atan2(Math.sin(ey),Math.cos(ey));const ep=wp-pitch;if(Math.hypot(ey,ep)<tol)return true
   const sens=fov<40?.95*Math.tan(fov*Math.PI/360)/Math.tan(65*Math.PI/360):1,g=.9
   const X=Math.max(-300,Math.min(300,-ey*g/.005/sens)),Y=Math.max(-90,Math.min(90,-ep*g/.005/sens)),cx=touch?430:640,cy=touch?200:330
   if(touch){await touchTo('touchStart',cx,cy);await touchTo('touchMove',cx+X/2,cy+Y/2);await touchTo('touchMove',cx+X,cy+Y);await touchTo('touchEnd')}
   else if(await p.evaluate(()=>!!document.pointerLockElement)){const dx=Math.abs(X)<1?Math.sign(X)*(Math.abs(X)>.4):Math.round(X),dy=Math.abs(Y)<1?Math.sign(Y)*(Math.abs(Y)>.4):Math.round(Y);at[0]+=dx;at[1]+=dy;await p.mouse.move(...at)}
   else{await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+X+(Math.abs(X)<5?6:0),cy+Y);await p.mouse.move(cx+X,cy+Y);await p.mouse.up()}
   await wait(30)}return false}
 await look(0,.1,18,.05);log(await text());await shot('5-view')
 await press('g','.view-aim');await wait(600);await shot('6-scope');log('scope',await text())
 const t1=Date.now();let shots=0;const miss={};const max=+(process.env.SHOTS||20)
 if(!touch){await p.mouse.click(640,360);await wait(300);log('locked',await p.evaluate(()=>!!document.pointerLockElement));await p.mouse.wheel(0,-500)}else await p.locator('.view-zoom').tap()
 const fire=async()=>{if(touch)await p.locator('.shoot').tap();else{await p.mouse.down();await p.mouse.up()}}
 const scopeUp=async()=>{await press('g','.view-aim');await wait(600);if(!touch){if(!await p.evaluate(()=>!!document.pointerLockElement)){await p.mouse.click(640,360);await wait(300)}await p.mouse.wheel(0,-500)}else await p.locator('.view-zoom').tap()}
 // SL_54. A miss and a person both lose the job. The whole screen says so, and it begins again from nothing.
 async function lost(what){await p.waitForSelector('.mission-lost:not([hidden])',{timeout:6000}).catch(async e=>{await shot('no-loss');log(what,await text(),await p.evaluate(()=>JSON.stringify({aim:window.__game.walk.aiming,lock:!!document.pointerLockElement,feet:window.__game.walk.feet,q:document.body.className})));throw e});await wait(450);log(what,(await p.locator('.mission-lost').innerText()).replace(/\n+/g,' | '));await shot('lost-'+what)
  const f=(await st()).f;if(touch)await go(0,1);else{await p.keyboard.down('w');held.add('w')}await wait(500);await stop();const g=(await st()).f
  log('at',g.map(v=>v.toFixed(1)).join());if(Math.hypot(f[0]-g[0],f[2]-g[2])>.05)throw Error('walked behind the screen');if(g[1]>1)throw Error('still on the gallery')
  await press('e','.mission-lost button');await wait(350);log('then',await p.getAttribute('.clean-plaza','data-state'),await text());await shot('again-'+what)
  if(await p.getAttribute('.clean-plaza','data-state')!=='offer')throw Error('no offer')
  await press('e','.accept');await wait(500);const T=await text();log('second',T);if(!/ 0 \/ /.test(T))throw Error('count')
  await walkTo(way);if((await st()).f[1]>8)await walkTo([[-2.4,61.5],...upstairs]);await stop();await wait(300);log('up again',(await st()).f.map(v=>v.toFixed(1)).join());await scopeUp()}
 if(process.env.LOSE){
  if(process.env.LOSE!=='person'){await look(8,.05,3,.01);await fire();await lost('miss')}
  let done=process.env.LOSE==='miss';for(let k=0;k<3&&!done;k++){
   const q=await p.evaluate(()=>{const g=window.__game,c=g.camera.position;return g.residents.people.filter(q=>!q.gone&&Math.abs(q.x)<30&&q.z<30&&q.z>-32&&!(q.speed>.05)).map(q=>[q.x,q.y+1,q.z,Math.hypot(q.x-c.x,q.z-c.z)]).sort((a,b)=>a[3]-b[3])});if(!q.length)throw Error('nobody stands still')
   if(!touch)await p.keyboard.down('Shift');await look(q[k%q.length][0],q[k%q.length][1]-.2,q[k%q.length][2],.002);await fire();if(!touch)await p.keyboard.up('Shift');await wait(700);const T=await text();done=/persona|person\./.test(T);await lost(done?'person':'other')}
  if(!done)throw Error('no person hit')}
 log('marks over pigeons',await p.locator('.targets b').count())
 while(shots<max&&Date.now()-t1<70000){
  const state=await p.getAttribute('.clean-plaza','data-state');if(state!=='active')break
  const list=await p.evaluate(miss=>(window.__game.birds??[]).filter(b=>b.state==='ground').map(b=>[b.x,b.y,b.z,b.home,Math.min(...window.__game.residents.people.filter(q=>!q.gone).map(q=>Math.hypot(q.x-b.x,q.z-b.z)))]).sort((a,b)=>(miss[a[3]]??0)-(miss[b[3]]??0)||a[3]-b[3]||b[4]-a[4]),miss)
  if(!list.length){await wait(300);continue}
  if(process.env.ONE&&list[0][3]!==0){await wait(300);continue}
  const [x,y,z]=list[0],{c}=await st(),r=Math.hypot(x-c[0],c[1]-y,z-c[2]),drop=0
  if(!touch)await p.keyboard.down('Shift')
  const on=await look(x,y+.14+drop,z,touch?.0026:.0016,touch?14:8)
  if(on){touch?await p.locator('.shoot').tap():(await p.mouse.down(),await p.mouse.up());shots++;if(shots===1){await wait(60);await shot('7-shot')}await wait(700);if(shots<4)await shot('8-after'+shots);const T=await text();if(/Fallaste|Por poco/.test(T))miss[list[0][3]]=(miss[list[0][3]]??0)+1;log(shots,r.toFixed(0)+'m',T)}
  if(!touch)await p.keyboard.up('Shift')
  await wait(on?850:50)}
 await wait(400);await shot('9-end');log(await text())
 if(shots<max){// SL_59. Down again to the administrator, who thanks the player aloud and sends them to the tourist.
  const state=()=>p.getAttribute('.clean-plaza','data-state'),sound=()=>p.evaluate(()=>{const a=window.__said.at(-1);return a&&{file:a.currentSrc.split('/').pop().replace(/-[^-]*$/,''),at:+a.currentTime.toFixed(2),paused:a.paused,volume:a.volume,heard:window.__said.length}})
  await p.waitForSelector('.clean-plaza[data-state=closing] .state,.clean-plaza[data-state=closing]',{state:'attached',timeout:8000});log(await text(),await p.locator('.mission-pin:visible').allInnerTexts());const early=await p.locator('.purse b').textContent();log('before she pays',early);if(!replay&&early!=='S/ 0')throw Error('paid early');if(!touch)await p.keyboard.press('g');else if(await p.evaluate(()=>window.__game.walk.aiming))await p.locator('.view-aim').tap();await wait(700);await shot('10-back')
  for(const [x,z] of [...way].reverse().concat([[-.2,34.6]])){for(let k=0;;k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz);if(l<.5||await p.evaluate(()=>document.querySelector('.clean-plaza').classList.contains('talking')))break
    if(k>600){log('STUCK',x,z,f);await shot('stuck');throw Error('stuck')}
    if(k===5)log('down',f.map(v=>v.toFixed(1)).join(),(await p.locator('.mission-pin:visible').allInnerTexts()).join())
    const h=Math.hypot(d[0],d[2]),fx=d[0]/h,fz=d[2]/h;await go((dx*-fz+dz*fx)/l,(dx*fx+dz*fz)/l);await wait(15)}}
  await stop();await p.waitForSelector('.clean-plaza.talking .accept:visible',{timeout:6000});await wait(1300);log(await text(),JSON.stringify(await sound()));await shot('11-thanks')
  await press('p','.walk-hud .pause');await wait(600);const quiet=await sound();await shot('12-pause');await wait(500);if((await sound()).at!==quiet.at||!quiet.paused)throw Error('voice in the pause '+JSON.stringify(quiet))
  await p.keyboard.press('Escape');await wait(200);if(await p.evaluate(()=>window.__game.walk.paused))await p.locator('.walk-pause button,dialog button').first().click();await wait(500);log('after the pause',JSON.stringify(await sound()))
  if(process.env.WAIT){await p.waitForFunction(()=>/tourist|turista/.test(document.querySelector('.clean-plaza.talking .brief')?.innerText??''),null,{timeout:16000});log('went on alone')}else await press('e','.clean-plaza.talking .accept')
  await wait(1200);log(await text(),JSON.stringify(await sound()));await shot('13-next')
  await press('e','.clean-plaza.talking .accept');await wait(200);const cut=await sound();log('cut',JSON.stringify(cut));if(!cut.paused)throw Error('voice goes on')
  await p.waitForFunction(()=>/Misi[oó]n (2|4|1 completa)/i.test([...document.querySelectorAll('.brief')].filter(e=>e.checkVisibility()).map(e=>e.textContent).join()),null,{timeout:15000})
  const f=(await st()).f;if(touch)await go(0,1);else{await p.keyboard.down('w');held.add('w')}await wait(600);await stop();const g=(await st()).f;log('walks again',Math.hypot(f[0]-g[0],f[2]-g[2]).toFixed(2));if(Math.hypot(f[0]-g[0],f[2]-g[2])<.3)throw Error('held')}
 const purse=()=>p.locator('.purse b').innerText();await wait(2500);log('savings',await purse(),p.url().split('?')[1]);if(!(replay?/^S\/ 370$/:/^S\/ (50|70)$/).test(await purse()))throw Error('savings');if(replay&&(/replay/.test(p.url())||!/4/.test(await text())))throw Error('next '+await text())
 log(await text(),(await st()).f.map(n=>n.toFixed(2)).join());await shot('9-result')
 log('save',await p.evaluate(()=>JSON.stringify({...localStorage}).slice(0,500)))
}catch(e){log('FAIL',e.message.slice(0,400));code=1}finally{try{log('tune of victory',JSON.stringify(await tunes(b.contexts()[0].pages()[0])))}catch{}log('errors',errors.length);await b.close();await s.close();process.exit(code)}
