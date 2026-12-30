// Plays M01 and M02 in one go with real movement, and checks that the page never loads again. A key that exists only here stands for good shots.
// DONE=0|1|2 missions in the save, MODE=desktop|phone, NOSAVE=1: storage refuses, SHORT=1: stop at the offer of M02, DONE=1 BIKE=before|after: only the bicycle, without or after an attempt. node tasks/evidence/SL_29/chain.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const n=+(process.env.DONE??0),touch=process.env.MODE==='phone',name=(touch?'phone':'desktop')+n+(process.env.NOSAVE?'-nosave':''),out='qa-output/play/';fs.mkdirSync(out,{recursive:true})
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'hit',enforce:'pre',transform(c,id){
  if(/arequipa\/cleanPlaza\.ts$/.test(id)){const at="    if(e.code==='KeyZ')trigger()";return swap(c,at,at+"\n    if(e.code==='KeyK'&&job){job.task.shoot();const f=job.flock,i=f.birds.findIndex(b=>b.state==='ground');if(i>=0)settle({kind:'bird',bird:i,at:{x:f.birds[i]!.x,y:.1,z:f.birds[i]!.z}} as any)}")}
  if(/arequipa\/start\.ts$/.test(id)){const at="lighting.render(moved?'moving':false)";return swap(c,at,";(window as any).__game??={scene,camera,residents,flocks,walk};"+at)}}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const errors=[],t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a),need=(ok,s)=>{if(!ok)throw Error('NOT: '+s);log('ok:',s)}
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}),{cityId,version,seed}=data
 if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 if(process.env.NOSAVE)await c.addInitScript(()=>{Storage.prototype.setItem=()=>{throw Error('denied')}})
 if(n)await c.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,n).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(/M0[12]|Campaña/.test(q.text()))log(q.text().slice(0,300))})
 let loads=0;p.on('load',()=>loads++)
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?campaign=opening&walkAudit&quality=low`)
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:`${out}${name}-${k}.jpg`,type:'jpeg',quality:80})
 const text=()=>p.locator('.clean-plaza:not([hidden]) .brief').innerText().then(t=>t.replace(/\n+/g,' | '))
 const press=(key,sel)=>touch?p.locator(sel+':visible').tap():p.keyboard.press(key)
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=g.walk.feet;return {f:[f.x,f.y,f.z],d:[-e[8],-e[10]]}})
 let held=new Set(),stick=false;const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 let box,reach=64
 async function go(x,z){if(touch){const cx=box.x+box.width/2,cy=box.y+box.height/2;if(!stick){await T('touchStart',cx,cy);stick=true}await T('touchMove',cx+x*reach,cy-z*reach);return}
  const w=new Set();if(z>.38)w.add('w');if(z<-.38)w.add('s');if(x>.38)w.add('d');if(x<-.38)w.add('a');w.add('Shift')
  for(const k of held)if(!w.has(k))await p.keyboard.up(k);for(const k of w)if(!held.has(k))await p.keyboard.down(k);held=w}
 async function stop(){if(stick){await T('touchEnd');stick=false}for(const k of held)await p.keyboard.up(k);held=new Set()}
 const steer=async(x,z)=>{const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d);await go((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);return l}
 async function walkTo(way,r=.45){for(const [x,z] of way)for(let k=0;await steer(x,z)>r;k++){if(k>500){await stop();await shot('stuck');throw Error('stuck '+[x,z]+' at '+(await st()).f)}if(process.env.TRACE&&k%20===0)log('to',x.toFixed(1),z.toFixed(1),(await st()).f.map(v=>v.toFixed(2)).join());if(k>60&&k%25===24)await p.keyboard.press('Space');await wait(15);if(k%60===59){await go(k%120===59?1:-1,.2);await wait(350)}}await stop()}
 await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled');await wait(700);box=touch&&await p.locator('.pad').boundingBox();loads=0
 log(await text());if(n!==1){await press('e','.accept');await wait(500)}
 if(n===1)need(/2 \//.test(await text())||await p.locator('.takedown').count()===1,'M02 opens at once')
 else{
 reach=42;const up=JSON.parse(fs.readFileSync('tasks/evidence/SL_24/way.json'));await walkTo(up);await wait(700)
 // The other flight leads one floor too high. Go back down one floor.
 if((await st()).f[1]>8){await walkTo([[-2.4,61.5],[-2.4,75.8],...up.slice(6)]);await wait(700)}
 const {f:rail}=await st();need(rail[1]>3,'on the gallery '+rail.map(v=>v.toFixed(1)))
 for(let i=0;i<100&&!/Plaza despejada|¡Listo/.test(await text());i++){await p.keyboard.press('k');await wait(350)}
 log(await text());await p.waitForSelector('.takedown[data-state=away]',{state:'attached'});await wait(500)
 const {f:after}=await st();log(await text());await shot('1-after')
 need(loads===0&&Math.hypot(after[0]-rail[0],after[1]-rail[1],after[2]-rail[2])<.05,'same page and same place '+after.map(v=>v.toFixed(1)))
 need(await p.locator('.clean-plaza:not([hidden])').count()===1,'one card');log('pin',await p.locator('.mission-pin:not([hidden])').allInnerTexts())
 need(await p.evaluate(()=>!!window.__game.scene.getObjectByName('Entry M02')?.visible&&!window.__game.flocks.root.visible),'mark of M02, clear plaza')
 await wait(6000);await shot('2-later')
 await walkTo([...up].reverse());reach=64;await walkTo([[2,40],[2,30],[2,15]]);await shot('3-plaza');log(await text())
 await walkTo([[9,14],[13.6,9],[14.6,-9],[14.6,-13.6],[8,-13.6]]);await walkTo([[-.9,-11.8]],.6);await wait(400);log(await text());await shot('4-offer')
 need(await p.getAttribute('.takedown','data-state')==='offer','offer of M02')
 }
 if(!process.env.BIKE){
 if(process.env.SHORT)throw Error('end of the short check')
 const play=async()=>{await press('e','.accept');await wait(2300);const way=[];let i=0;const begun=Date.now()
  for(;;){if(Date.now()-begun>90000)throw Error('no catch');const {f}=await st(),s=await p.evaluate(()=>{const q=window.__game.residents.guests[1];return {t:[q.x,q.z],can:document.querySelector('.takedown .shoot').matches('.ready:not([hidden])'),crates:(window.__game.scene.getObjectByName('Crates')?.children??[]).map(c=>[c.position.x,c.position.z])}});way.push(s.t)
   if(await p.getAttribute('.takedown','data-state')!=='active')return false
   if(/Tienes el bolso/.test(await text()))return true
   if(s.can){await stop();await press('e','.shoot');await wait(150);continue}
   if(Math.hypot(s.t[0]-f[0],s.t[1]-f[2])<4)i=way.length-1
   while(i<way.length-1&&Math.hypot(way[i][0]-f[0],way[i][1]-f[2])<1.3)i++
   if(s.crates.some(c=>Math.hypot(c[0]-f[0],c[1]-f[2])<1.9))await p.keyboard.press('Space')
   await steer(...(Math.hypot(s.t[0]-f[0],s.t[1]-f[2])<4?s.t:way[i]));await wait(12)}}
 let won=await play();for(let k=0;k<2&&!won;k++){await stop();log('lost',(await st()).f.map(v=>v.toFixed(1)));won=await play()}
 await stop();const {f:caught}=await st();log('caught at',caught.map(v=>v.toFixed(1)),await text());await wait(300);await shot('5-bag')
 need(Math.hypot(caught[0],caught[2]+12)>30&&loads===0,'no jump back after the catch')
 const back=[];{const m=await server.ssrLoadModule('/src/cities/arequipa/pursuit.ts'),r=m.pursuitRoute();let best=0,d=1e9;for(let s=0;s<r.total;s++){const q=r.at(s),e=Math.hypot(q.x-caught[0],q.z-caught[2]);if(e<d){d=e;best=s}}for(let s=best;s>4;s-=3){const q=r.at(s);back.push([q.x,q.z])}}
 await walkTo(back,1);await shot('6-return');for(let k=0;k<200&&await p.getAttribute('.takedown','data-state')!=='done';k++){await steer(.6,-12.6);await wait(15)}
 await stop();await wait(500);log(await text());await shot('7-done');need(await p.getAttribute('.takedown','data-state')==='done','bag given back on foot')
 log('save',await p.evaluate(()=>JSON.parse(localStorage['sectorlocal.campaign.v1.arequipa']??'{"completed":[]}').completed.map(q=>q.id).join()))
 await p.locator('.takedown .decline').click();await wait(400);log('again:',await p.getAttribute('.takedown','data-state'),await text());await walkTo([[-1.2,-11.9]],.6);await wait(300)
 await press('e','.accept');await wait(3500);need(/Carterista a/.test(await text()),'second chase '+await text());const {f:q0}=await st();await press('q','.decline');await wait(400);const {f:q1}=await st()
 need(Math.hypot(q1[0]-q0[0],q1[2]-q0[2])<.1&&loads===0,'quit without a jump, page never loaded again')
 }else if(process.env.BIKE==='after'){await press('e','.accept');await wait(3000);await press('q','.decline');await wait(400)}
 // A bicycle of the plaza can still be taken, and its place is free afterwards.
 await walkTo([[-1,-19],[-1,-33],[-24,-36.4],[-26.45,-37.7]],.6);await wait(700);log('beside',await p.evaluate(()=>window.__aqpDebug?.bikeNear?.()??document.querySelector('.walk-toggle').dataset.feet),await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>/subir|bici/i.test(e.textContent)&&!e.children.length&&e.offsetParent).map(e=>e.textContent).join(' ; ')));await p.keyboard.press('e');await wait(2500);await shot('8-ride')
 const ride=()=>p.evaluate(()=>window.__aqpDebug.bikeState());need(!!await ride(),'on a bicycle');const r0=await ride();await shot('8-bike')
 await p.keyboard.down('w');await wait(1500);await p.keyboard.up('w');const r1=await ride();log('rode',Math.hypot(r1.x-r0.x,r1.z-r0.z).toFixed(1)+' m')
}catch(e){log('FAIL',e.message.slice(0,400));code=1}finally{log('errors',errors.length);await b.close();await server.close();process.exit(code)}
