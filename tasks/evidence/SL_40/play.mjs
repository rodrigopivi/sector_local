// Plays M04 with real keys or touches, from the offer to the last client, and takes pictures.
// Since SL_56 always by bicycle.
//   MODE=webgpu|webgl|phone LEVEL=easy|normal|hard node tasks/evidence/SL_40/play.mjs
// RECALL=1 is caught by bicycle in the second delivery. FAIL=1 first stands in the light of a sereno until caught, and repeats the delivery. ONLY=1 stops after the first delivery. OFF=6 is how far it keeps from each beat.
import {hear,speech} from '../SL_65/speech.mjs'
import {listen,tunes} from '../SL_63/tunes.mjs'
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const {MODE='webgpu',LEVEL='normal'}=process.env,bike=process.env.BIKE!=='0',phone=MODE==='phone',out='qa-output/play/',name=MODE+(bike?'-bike':'')+(process.env.TAG??'')
fs.mkdirSync(out,{recursive:true})
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",";(window as any).__game??={scene,camera,residents,walk};lighting.render(moved?'moving':false)")
  if(/express\/index\.ts$/.test(id))return swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const {clients,beats,giver}=await server.ssrLoadModule('/src/cities/arequipa/express/rules.ts'),{createNavigation}=await server.ssrLoadModule('/src/residents/navigation.ts')
const {createTraversal,groundSampler}=await server.ssrLoadModule('/src/traversal.ts'),{portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts'),{clearance}=await server.ssrLoadModule('/src/pedestrians.ts')
const {blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:-20,z:-35});blocks.push(...[giver,...clients].map(p=>({x:p.x,z:p.z,w:.24,d:.24,c:1,s:0,top:9})));const wide=+(process.env.OFF??6)
const away=(x,z)=>Math.min(...beats.map(([a,b])=>{const u=b.x-a.x,v=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)));return Math.hypot(x-a.x-u*t,z-a.z-v*t)}))
const floor=groundSampler(),nav=createNavigation({ground:floor,clear:(x,z)=>bike&&Math.abs(x)<45&&Math.abs(z)<60&&[0,1,2,3,4,5,6,7,8].some(k=>(floor({x:x+(k&&.6*Math.cos(k*Math.PI/4)),z:z+(k&&.6*Math.sin(k*Math.PI/4))})??0)>.2)?0:clearance(x,z,blocks)-(bike?.35:0),bounds:{x0:-200,x1:330,z0:-330,z1:60}},{climb:.2,most:400000,cost:(x,z)=>{const d=away(x,z);return d<wide?1+(wide-d)*2:1}})
// From a tight place, such as between two parked bicycles, first some steps to open ground.
const way=(a,b)=>{for(const [x,z] of [[0,0],[0,-2],[0,2],[2,0],[-2,0],[0,-4],[4,0],[-4,0],[0,4]]){const s=nav.search({x:a.x+x,z:a.z+z},b);let p;while((p=s.advance(8000))===undefined);if(p)return p}throw Error('no way')}
/** In front of a client, who takes the package from there. */
const before=i=>{const c=clients[i];return {x:c.x-Math.sin(c.yaw)*1.7,z:c.z-Math.cos(c.yaw)*1.7}}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const t0=Date.now(),errors=[],log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a),need=(ok,s)=>{if(!ok)throw Error('NOT: '+s);log('ok:',s)}
try{
 const c=await b.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}}),{cityId,version,seed}=data
 if(MODE!=='webgpu')await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await c.addInitScript(([k,v,level])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v);const s=JSON.parse(localStorage.getItem('apu.walk.v1')??'{}');localStorage.setItem('apu.walk.v1',JSON.stringify({...s,difficulty:level}))},
  ['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))}),LEVEL])
 await listen(c);await hear(c);const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(/M04|Campaña/.test(q.text()))log(q.text().slice(0,300))})
 let loads=0;p.on('load',()=>loads++)
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?walkAudit&quality=low`)
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:`${out}${name}-${k}.jpg`,type:'jpeg',quality:80})
 const text=()=>p.locator('.express .brief').innerText().then(t=>t.replace(/\n+/g,' | ')),state=()=>p.getAttribute('.express','data-state')
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=g.walk.feet,m=g.walk.mark(),r=window.__run;return {f:[f.x,f.y,f.z],d:[-e[8],-e[10]],yaw:m.yaw,bike:!!m.bikes.ridden,left:r?.left,running:r?.running,chased:r?.chased(),leg:r?.leg,sure:r?Math.max(...r.serenos.map(s=>s.sure)):0,near:r?Math.min(...r.serenos.map(s=>Math.hypot(s.at.x-f.x,s.at.z-f.z))):99}})
 const held=new Set();let stick=false;const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 let box
 async function keys(w){for(const k of [...held])if(!w.has(k)){await p.keyboard.up(k);held.delete(k)}for(const k of w)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}}
 async function stop(){if(stick){await T('touchEnd');stick=false}await keys(new Set())}
 async function go(x,z){// x to the right, z ahead
  if(phone){const cx=box.x+box.width/2,cy=box.y+box.height/2;if(!stick){await T('touchStart',cx,cy);stick=true}await T('touchMove',cx+x*64,cy-z*64);return}
  const w=new Set(['ShiftLeft']);if(z>.38)w.add('KeyW');if(z<-.38)w.add('KeyS');if(x>.38)w.add('KeyD');if(x<-.38)w.add('KeyA');await keys(w)}
 let was,pace=0,since=0;async function toward(s,x,z,next){const dx=x-s.f[0],dz=z-s.f[2],l=Math.hypot(dx,dz)||1
  if(s.bike){const now=Date.now(),v=was?Math.hypot(s.f[0]-was.x,s.f[2]-was.z)/Math.max(.001,(now-was.t)/1000):0,turn=q=>{const a=Math.atan2(-(q.x-s.f[0]),-(q.z-s.f[2]))-s.yaw;return Math.atan2(Math.sin(a),Math.cos(a))}
   was={x:s.f[0],z:s.f[2],t:now};pace=pace*.7+v*.3
   const e=turn({x,z}),far=next?turn(next):e,top=Math.abs(e)>.7?2:Math.abs(far)>.4?3.5:Math.max(Math.abs(s.f[0]),Math.abs(s.f[2]))<44?6:11,w=new Set()
   if(Math.abs(e)<1&&pace<top)w.add('KeyW');if(pace>top+.5)w.add('KeyS');if(top>8)w.add('ShiftLeft');if(Math.abs(e)>.05)w.add(e>0?'KeyA':'KeyD')
   if(!w.size||pace>.4)since=now;else if(now-since>900){await keys(new Set(['KeyS',e>0?'KeyD':'KeyA']));await wait(1500);since=Date.now();return l}
   await keys(w)
  }else{const h=Math.hypot(...s.d);await go((dx*-s.d[1]+dz*s.d[0])/l/h,(dx*s.d[0]+dz*s.d[1])/l/h)}return l}
 const press=(key,sel)=>phone?p.locator(sel+':visible').tap():p.keyboard.press(key)
 async function follow(path,until=()=>false,r=.7){let k=0,q=0
  const m=[0];for(let i=1;i<path.length;i++)m.push(m[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z))
  const at=q=>{let i=1;while(i<m.length-1&&m[i]<q)i++;const a=path[i-1],b=path[i]??a,t=Math.min(1,Math.max(0,(q-m[i-1])/((m[i]-m[i-1])||1)));return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
  for(;;){const s=await st();if(await until(s))return s
   while(q<m.at(-1)&&Math.hypot(at(q).x-s.f[0],at(q).z-s.f[2])<(s.bike?1.8+.2*pace:1))q+=.2
   const a=at(q),l=await toward(s,a.x,a.z,at(Math.min(m.at(-1),q+pace*.9)));if(q>=m.at(-1)&&l<(s.bike?2.2:r))break
   if(process.env.TRACE&&k%40===0)log(s.f.map(v=>v.toFixed(1)).join(' '),'yaw',s.yaw.toFixed(2),'to',a.x.toFixed(1),a.z.toFixed(1),[...held].join('+'))
   if(++k>4000){await shot('stuck');log('around',JSON.stringify(await p.evaluate(()=>{const {x,z}=window.__game.walk.feet;return {near:window.__game.walk.blocks.filter(b=>Math.hypot(b.x-x,b.z-z)<Math.hypot(b.w,b.d)+1.3).map(b=>[b.x,b.z,b.w,b.d,b.top].map(v=>v&&+v.toFixed(2))),people:window.__game.residents.guests.filter(g=>!g.gone&&Math.hypot(g.x-x,g.z-z)<3).length}})));throw Error('stuck at '+s.f)};await wait(12)}await stop()}
 await p.waitForSelector('.express',{state:'attached'});await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000});await wait(1500);if(phone)box=await p.locator('.pad').boundingBox()
 loads=0;log(await text(),'|',await p.locator('.mission-pin:not([hidden])').allInnerTexts());await shot('0-away')
 const here=await st();await follow(way({x:here.f[0],z:here.f[2]},{x:giver.x+1.3,z:giver.z+.9}));await wait(1800)
 need(await state()==='offer','offer');log(await text());await shot('1-offer')
 await p.evaluate(()=>{window.__gaps=[];let t=performance.now(),leg=0;const f=n=>{const l=window.__run?.leg??0;window.__gaps.push([Math.round(n-t),l!==leg]);leg=l;t=n;requestAnimationFrame(f)};requestAnimationFrame(f)})
 await press('e','.express .accept');await wait(300);need(await state()==='active','accepted');log(await text());await wait(1500);await shot('2-dusk')
 if(process.env.FAIL){const {f}=await st();await follow(way({x:f[0],z:f[2]},{x:-66,z:-64}));const until=Date.now()+60000;let seen=false
  while(await state()==='active'){const s=await st();if(s.chased&&!seen){seen=true;log(await text());await wait(500);await shot('3-chase')}const g=await p.evaluate(()=>{const {x,z}=window.__run.serenos[0].at;return {x,z}});if(!seen&&Math.hypot(g.x-s.f[0],g.z-s.f[2])>7)await toward(s,g.x,g.z);else await stop();if(Date.now()>until)throw Error('never caught');await wait(30)}
  await stop();const end=await st();log(await state(),await text());await shot('4-caught');for(const k of ['a','b']){await p.mouse.move(700,400);await p.mouse.down();await p.mouse.move(980,400,{steps:8});await p.mouse.up();await wait(700);await shot('4-caught-'+k)}await press('e','.express .accept');await wait(700)
  const s=await st();need(await state()==='active'&&s.leg===0&&Math.hypot(s.f[0]-giver.x,s.f[2]-giver.z)>15&&Math.hypot(s.f[0]-end.f[0],s.f[2]-end.f[2])<60&&s.left>end.left,'same delivery, from a safe place on the way '+s.f.map(v=>v.toFixed(1)));await shot('5-again')}
 if(bike){const {f}=await st(),at={x:-25.4,z:-37.9};await follow([at,{x:-25.4,z:-38.9}],async()=>await p.locator('.explore').textContent()==='Subir',.5);await stop();await wait(200);await press('e','.explore');await p.waitForFunction(()=>window.__game.walk.mark().bikes.ridden,null,{timeout:5000});await wait(1600);need(true,'on the bicycle')}
 let caught=0
 for(let leg=0;leg<4;leg++){
  const {f}=await st();let last=0,sure=0,path=way({x:f[0],z:f[2]},before(leg)),begun=(await st()).left,half=false
  for(;;){
   const s=await follow(path,async s=>{sure=Math.max(sure,s.sure);last=s.left;if(!half&&(s.near<13||s.left<begun-20)){half=true;await shot('leg'+(leg+1))}return await state()!=='active'||s.leg!==leg||!s.running})
   const now=await state()
   if(now==='lost'){caught++;log('LOST',await text());await stop();await wait(900);if(caught>4)throw Error('too many');await press('e','.express .accept');await wait(900);const {f,bike:on}=await st();log('again from',f.map(v=>v.toFixed(1)));
    if(bike&&!on){await press('e','.explore');await wait(2200)}const q=await st();path=way({x:q.f[0],z:q.f[2]},before(leg));continue}
   if(!s&&now==='active'){const q=await st();if(q.leg!==leg||!q.running)break;log('waits',JSON.stringify(q));await wait(300);continue}
   break}
  // SL_48. At the client: off the bicycle, a handshake and some words.
  if(await state()==='active'){await stop();await wait(300);const m=await st();log('meets',await text());if(m.bike){await p.waitForFunction(()=>!window.__game.walk.mark().bikes.ridden,null,{timeout:6000});await wait(500)}
   need(/Dar la mano/.test(await p.locator('.explore').textContent()),'may shake hands');await press('e','.explore');await wait(2000);await shot('meet'+(leg+1));log(await text())
   const until=Date.now()+60000;while((await p.evaluate(()=>window.__run.leg))===leg&&await state()==='active'){if(Date.now()>until)throw Error('the talk never ends');if(process.env.SKIP)await press('e','.explore');await wait(200)}
   if(bike&&leg<3){await wait(800);const at=await p.evaluate(()=>{const f=window.__game.walk.feet;return window.__game.walk.mark().bikes.bikes.map(b=>({x:b.x,z:b.z,d:Math.hypot(b.x-f.x,b.z-f.z)})).sort((a,b)=>a.d-b.d)[0]});log('bicycle at',at.d.toFixed(1),'m');await follow([at],async()=>await p.locator('.explore').textContent()==='Subir',.4);await stop();await wait(200);need(await p.locator('.explore').textContent()==='Subir','the bicycle is near');await press('e','.explore');await wait(2000);need((await st()).bike,'on the bicycle again')}}
  log('delivery',leg+1,'left',last?.toFixed(0),'of',begun?.toFixed(0),'| most seen',sure.toFixed(2));if(leg<3){await stop();await wait(bike?100:400);await shot('to'+(leg+2));log(await text())}if(process.env.RECALL&&leg===0){
   // Caught in the second delivery: back beside the first client, with the bicycle there.
   const q=await st();await follow([{x:q.f[0]+3,z:q.f[2]-12}],async s=>!s.bike,2).catch(()=>{});await p.evaluate(()=>{const r=window.__run,f=window.__game.walk.feet,g=r.serenos[1];Object.assign(g.at,{x:f.x+.5,y:f.y,z:f.z});g.mood='chase'})
   await p.waitForFunction(()=>document.querySelector('.express').dataset.state==='lost',null,{timeout:12000});await stop();await wait(1000);await press('e','.express .accept');await wait(900);const r=await st();await shot('recall');const at=await p.evaluate(()=>{const f=window.__game.walk.feet;return window.__game.walk.mark().bikes.bikes.map(b=>({x:b.x,z:b.z,d:Math.hypot(b.x-f.x,b.z-f.z)})).sort((a,b)=>a.d-b.d)[0]});need(at.d<3,'the bicycle is '+at.d.toFixed(1)+' m away');await follow([at],async()=>await p.locator('.explore').textContent()==='Subir',.4);await stop();await wait(200);const w=await p.locator('.explore').textContent()
   log(JSON.stringify({w,q:q.f,r:r.f,rb:r.bike,leg:r.leg,bikes:await p.evaluate(()=>window.__game.walk.mark().bikes.bikes.filter(b=>b.moved))}));need(!r.bike&&Math.hypot(r.f[0]-q.f[0],r.f[2]-q.f[2])<5&&r.leg===1&&w==='Subir','beside the bicycle, where the delivery began '+r.f.map(v=>v.toFixed(1)));await press('e','.explore');await wait(2200);need((await st()).bike,'on it again')}
  if(process.env.ONLY){log('errors',errors.length);throw Error('end of the short check')}}
 await stop();await wait(800);need(await state()==='done','done');log(await text());await shot('8-done');await wait(4000)
 need(await p.evaluate(()=>JSON.parse(localStorage.getItem('sectorlocal.campaign.v1.arequipa')).completed.length)===4,'saved')
 await press('e','.express .accept');await wait(700);need(!await p.locator('.express:not([hidden])').count()&&/^\S+ Repartidor/.test((await p.locator('.mission-pin:not([hidden])').allInnerTexts()).join())&&/Misión 5|Territorio ajeno/i.test(await p.locator('.ambush .brief').innerText()),'the mark leads to mission 5');await shot('9-free')
 log('frames',JSON.stringify(await p.evaluate(()=>{const g=window.__gaps.map(g=>g[0]),s=[...g].sort((a,b)=>a-b);return {all:g.length,over50:g.filter(x=>x>50).length,middle:s[s.length>>1],most:s.at(-1)}})))
 need(loads===0,'never loaded again');log('caught',caught,'errors',errors.length);if(errors.length)code=1
}catch(e){code=1;log(e.message);try{const p=b.contexts()[0].pages()[0];await p.screenshot({path:out+name+'-fail.jpg',type:'jpeg'})}catch{}}
finally{try{log('spoken',await speech(b.contexts()[0].pages()[0]));log('tune of victory',JSON.stringify(await tunes(b.contexts()[0].pages()[0])))}catch{}await b.close();await server.close();process.exit(code)}
