// Plays M02 with real input in a build with a handle on the scene (tasks/evidence/SL_26/hook.mjs qa-output/dist-h).
// SLIP=1: hold him once without the blow. MODE=desktop|phone [LEVEL=easy|normal|hard] [SPRINT=0] [WAIT=1] [LOSE=1: stand still first, then try again. LOSE=time: run behind him until the time is over] [WANT=en] [LEAVE=1] [REPLAY=1] node play.mjs
import {listen,tunes} from '../SL_63/tunes.mjs'
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const touch=process.env.MODE==='phone',name=(touch?'phone':'desktop')+(process.env.LOSE?'-lose':'')+'-'+(process.env.LEVEL??'normal'),out='qa-output/play/',sprint=process.env.SPRINT!=='0';fs.mkdirSync(out,{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']})
const errors=[],t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a);let code=0
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})
 await listen(c);if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 const {cityId,version,seed}=data,m=data.missions[0]
 await c.addInitScript(([key,v,en,difficulty])=>{if(!localStorage.getItem(key))localStorage.setItem(key,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:en?'en':'es',difficulty}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:[{id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}]}),process.env.WANT==='en',process.env.LEVEL??'normal'])
 await c.addInitScript(()=>{window.__said=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!window.__said.includes(this))window.__said.push(this);return play.call(this)}});const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(q.type()==='error'||/M02|Campaña/.test(q.text()))log(q.text().slice(0,300))})
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?campaign=opening&walkAudit&quality=${touch?'low':'high'}`)
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}${name}-${n}.jpg`,type:'jpeg',quality:80})
 const text=()=>p.locator('.brief').innerText().then(t=>t.replace(/\n+/g,' | ')),state=()=>p.getAttribute('.takedown','data-state')
 const press=(key,sel)=>touch?p.locator(sel).tap():p.keyboard.press(key)
 await p.waitForSelector('.takedown[data-state=offer] .accept:enabled');await wait(1500);log(await text());await shot('1-offer')
 const box=touch&&await p.locator('.pad').boundingBox();let held=new Set(),stick=false
 const touchTo=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 async function go(x,z){
  if(touch){const cx=box.x+box.width/2,cy=box.y+box.height/2,r=sprint?64:48;if(!stick){await touchTo('touchStart',cx,cy);stick=true}await touchTo('touchMove',cx+x*r,cy-z*r);return}
  const want=new Set();if(z>.38)want.add('w');if(z<-.38)want.add('s');if(x>.38)want.add('d');if(x<-.38)want.add('a');if(sprint)want.add('Shift')
  for(const k of held)if(!want.has(k))await p.keyboard.up(k);for(const k of want)if(!held.has(k))await p.keyboard.down(k);held=want}
 async function stop(){if(stick){await touchTo('touchEnd');stick=false}for(const k of held)await p.keyboard.up(k);held=new Set()}
 const jump=async()=>{if(!touch){await p.keyboard.press('Space');return}const q=await p.locator('.jump').boundingBox();const cx=box.x+box.width/2,cy=box.y+box.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy-60,id:1},{x:q.x+q.width/2,y:q.y+q.height/2,id:2}]});await wait(40);await touchTo('touchEnd');stick=false}
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,q=g.residents.guests[1];return {f:JSON.parse(document.querySelector('.walk-toggle').dataset.feet),d:[-e[8],-e[10]],t:[q.x,q.z],speed:q.speed,can:document.querySelector('.takedown .shoot').matches('.ready:not([hidden])'),crates:(g.scene.getObjectByName('Crates')?.children??[]).map(c=>[c.position.x,c.position.z,c.position.y])}})
 const sound=()=>p.evaluate(()=>{const a=window.__said.at(-1);return a&&{file:a.currentSrc.split('/').pop().replace(/-[^-]*$/,''),at:+a.currentTime.toFixed(1),paused:a.paused,heard:window.__said.length}})
 const over=async(what,reason)=>{await p.waitForSelector('.mission-lost:not([hidden])',{timeout:90000});await stop();const said=await p.locator('.mission-lost').innerText();log(what,said.replace(/\n+/g,' | '));await shot('0-'+what);if(!reason.test(said))throw Error('reason');await press('e','.mission-lost button');await wait(400);log('again',await state(),(await text()).slice(0,300));if(await state()!=='offer')throw Error('no offer')}
 log('asks',JSON.stringify(await sound()))
 if(process.env.LOSE==='1'){await press('e','.accept');const t=Date.now();
  await wait(3000);await over('idle',/escapó|got away/);log('lost after',(Date.now()-t)/1000)}
 // LEAVE=1: quit during the chase, begin again and pause for five seconds.
 if(process.env.LEAVE){const far=()=>p.evaluate(()=>+document.querySelector('.takedown strong').textContent.match(/(\d+) m/)?.[1]),feet=async()=>(await st()).f.map(v=>v.toFixed(1)).join()
  await press('e','.accept');await wait(4500);log('chase',await text());await press('q','.decline');await wait(400);log('left',await state(),await feet())
  await press('e','.accept');await wait(3300);await p.keyboard.press('p');await wait(300);const a=await far();await wait(5000);const z=await far();await p.keyboard.press('p');await wait(250);log('pause',a,z,'after',await far(),await state())
  await press('q','.decline');await wait(400);await press('q','.decline');await wait(300);log('not now',await state(),await text());await press('e','.accept');await wait(300);log('asked again',await state())}
 await press('e','.accept');await wait(900);await shot('2-approach');log(await text());await wait(900);await shot('3-theft');log(await text(),JSON.stringify(await sound()))
 const begun=Date.now(),way=[];let i=0,n=0,shots=0,free=0,blows=0,slipped=false,jumps=0,leapt=0
 await wait(+(process.env.WAIT??.4)*1000)
 while(Date.now()-begun<80000){const {f,d,t,can,crates}=await st();way.push(t)
  if(process.env.LOSE==='time'&&await p.locator('.mission-lost').isVisible()){await over('time',/tiempo|time/);throw Error('end of the time check')}
  if(await state()!=='active'){await stop();log('LOST',await text());await shot('5-lost');throw Error('lost')}
  if(process.env.LOSE==="time"&&way.length%60===20)log((await text()).split('|').slice(1,3).join());if(can&&process.env.LOSE!=='time'){if(touch)await stop();await press('e','.shoot');await wait(140);const said=await text();if(/Lo agarraste|You have him/.test(said)){log('HOLDS HIM');await shot('hold');if(process.env.SLIP&&!slipped){slipped=true;await wait(5200);log('waited',await text())}else{await p.waitForSelector('.shoot.ready:not([hidden])');await press('e','.shoot');for(const t of [150,130,150,250,350]){await wait(t);await shot('blow'+t+'-'+(++blows))}await p.waitForFunction(()=>/no se levanta|staying down/.test(document.querySelector('.takedown .brief').textContent));break}continue}if(/soltó|broke free/.test(said)){log('BROKE FREE',said,((Date.now()-begun)/1000).toFixed(1)+' s');await shot('free'+ ++free)}continue}
  while(i<way.length-1&&Math.hypot(way[i][0]-f[0],way[i][1]-f[2])<1.3)i++
  if(Math.hypot(t[0]-f[0],t[1]-f[2])<4)i=way.length-1
  const near=Math.hypot(t[0]-f[0],t[1]-f[2])<4,[x,z]=near?t:way[i],dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d),fx=d[0]/h,fz=d[1]/h
  await go((dx*-fz+dz*fx)/l,(dx*fx+dz*fz)/l)
  // SL_50. Over the crates.
  const hop=crates.some(([cx,cz,cy])=>{const u=cx-f[0],v=cz-f[2],a=(u*dx+v*dz)/l;return a>0&&a<2&&Math.abs(u*dz-v*dx)/l<.7&&cy-f[1]<.3})
  if(hop&&Date.now()-leapt>900&&process.env.JUMP!=='0'){leapt=Date.now();jumps++;await jump();if(jumps<4){await wait(260);await shot('jump'+jumps)}}
  if(process.env.TRACE&&n%25===24)log('at',f.map(v=>v.toFixed(1)).join(),'aim',x.toFixed(1),z.toFixed(1),'thief',t.map(v=>v.toFixed(1)).join(),((Date.now()-begun)/1000).toFixed(1)+' s',JSON.stringify((await text()).split('|').slice(1,3).join('|').slice(0,70)),'d',d.map(v=>v.toFixed(2)).join(),'crates',crates.map(c=>Math.hypot(c[0]-f[0],c[1]-f[2]).toFixed(1)).join(' '));if(process.env.TRACE&&n%150===149)await shot('trace'+n);if(++n%45===0&&shots<5){log(await text(),'feet',f.map(v=>v.toFixed(1)).join());await shot('4-chase'+shots++)}await wait(15)}
 await stop();log('jumps',jumps,'broke free',free);log('caught after',((Date.now()-begun)/1000).toFixed(1)+' s',await text());await wait(500);await shot('5-stopped')
 for(let k=0;k<60&&(await st()).can===false;k++){const {f,d,t}=await st(),dx=t[0]-f[0],dz=t[1]-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d);await go((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);await wait(30)}
 await stop();await press('e','.shoot');await wait(300);log(await text());await shot('6-recovered');await wait(3200);log(await state(),await text(),(await st()).f.map(v=>v.toFixed(1)).join());await shot('7-done')
 log('save',await p.evaluate(()=>JSON.parse(localStorage['sectorlocal.campaign.v1.arequipa']).completed.map(q=>q.id+(q.clean?' clean':'')).join()))
 // The bag goes back to the tourist. The way there is not played: the player is put a few metres away.
 await p.evaluate(()=>Object.assign(window.__game.walk.feet,{x:8,z:-13.4}));await wait(300)
 for(let k=0;k<200&&await state()!=='done';k++){const {f,d}=await st(),dx=-.2-f[0],dz=-13.4-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d);await go((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);await wait(30)}
 await stop();log('returned',await state(),await text(),(await st()).f.map(v=>v.toFixed(1)).join());log(JSON.stringify(await sound()));await shot('7-returned')
 if(process.env.REPLAY){await p.locator('.decline').click();await wait(400);log('replay',p.url().split('?')[1],await state(),await text())
  for(let k=0;k<150&&await state()!=='offer';k++){const {f,d}=await st(),dx=-1.2-f[0],dz=-11.9-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d);await go((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);await wait(30)}
  await stop();await wait(300);log('offer',await state(),(await st()).f.map(v=>v.toFixed(1)).join(),'piles',(await st()).crates.map(c=>c[2].toFixed(1)).join());await press('e','.accept')
  for(let k=0;k<5;k++){await wait(1000);log('second',await state(),await text())}
  throw Error('end of the replay check')}
 await press('e','.accept');await wait(800);log('M03',await p.locator('.mission-pin:not([hidden])').allInnerTexts(),'crates',await p.evaluate(()=>window.__game.scene.getObjectByName('Crates')?.visible));log('free','card gone',await p.locator('.takedown').count()===0,'walking',await p.evaluate(()=>document.body.classList.contains('walking')));await shot('8-free')
}catch(e){log('FAIL',e.message.slice(0,400));code=1}finally{try{log('tune of victory',JSON.stringify(await tunes(b.contexts()[0].pages()[0])))}catch{}log('errors',errors.length);await b.close();await s.close();process.exit(code)}
