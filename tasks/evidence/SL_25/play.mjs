// SL_25: as in SL_24, but as a replay, at flying birds too, and every message is compared with the count.
// Plays M01 with real input. MODE=desktop|phone node play.mjs
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
const touch=process.env.MODE==='phone',name=touch?'phone':'desktop',out='qa-output/play/';fs.mkdirSync(out,{recursive:true})
const way=JSON.parse(fs.readFileSync('tasks/evidence/SL_24/way.json'))
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']})
const errors=[],t0=Date.now(),log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1),...a)
let code=0
try{
 const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})
 if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));if(process.env.FAIL)await c.addInitScript(()=>{globalThis.__seconds=4});await c.addInitScript(()=>localStorage.setItem('sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId:'arequipa',version:1,seed:1,completed:[{id:'M01',clean:true,evidence:['accepted','flockCleared'],pressure:0}]})));const p=await c.newPage();p.setDefaultTimeout(40000)
 p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',m=>{if(m.type()==='error'||/M01|Campaña/.test(m.text())){log(m.text().slice(0,200))}})
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?campaign=opening&replay=M01&walkAudit&quality=${touch?'low':'high'}`)
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}${name}-${n}.jpg`,type:'jpeg',quality:80})
 const text=()=>p.locator('.brief').innerText().then(t=>t.replace(/\n+/g,' | '))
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
 for(const [i,[x,z]] of way.entries()){for(let k=0;;k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz);if(l<(i===way.length-1?.3:.55))break
   if(k>600){log('STUCK',i,f);await shot('stuck');throw Error('stuck')}
   const h=Math.hypot(d[0],d[2]),fx=d[0]/h,fz=d[2]/h;await go((dx*-fz+dz*fx)/l,(dx*fx+dz*fz)/l);await wait(15)}
  if(i===1||i===5||i===8){log(i,await text());await shot('3-way'+i)}}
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
 if(process.env.FAIL){await p.waitForSelector('.clean-plaza[data-state=over]',{state:'attached'});await wait(300);log(await text());await shot('fail');const f=(await st()).f;await press('e','.accept');await wait(600);const g=(await st()).f;log('retry',await text(),await p.getAttribute('.clean-plaza','data-state'),'moved',Math.hypot(f[0]-g[0],f[2]-g[2]).toFixed(2));await shot('retry');
  await press('q','.decline');await wait(500);log('left',await text(),(await st()).f.join());log('save',await p.evaluate(()=>JSON.stringify({...localStorage})));throw Error('end of the fail check')}
 await look(0,.1,18,.05);log(await text());await shot('5-view')
 await press('g','.view-aim');await wait(600);await shot('6-scope');log('scope',await text())
 const t1=Date.now(),tally={hit:0,miss:0,nocount:0};let bad=0;let shots=0;const miss={};const max=+(process.env.SHOTS||40)
 if(!touch){await p.mouse.click(640,360);await wait(300);log('locked',await p.evaluate(()=>!!document.pointerLockElement));await p.mouse.wheel(0,-500)}else await p.locator('.view-zoom').tap()
 while(shots<max&&Date.now()-t1<70000){
  const state=await p.getAttribute('.clean-plaza','data-state');if(state!=='active')break
  // Every other shot goes at a bird in the air, ahead of its flight. Flocks take turns.
  const air=shots%2===1,read=()=>p.evaluate(()=>(window.__game.birds??[]).map(b=>[b.x,b.y,b.z,b.home,b.state]))
  const A=await read(),tA=Date.now();await wait(60);const B=await read(),dt=(Date.now()-tA)/1000
  const pick=B.map((q,i)=>({q,v:[0,1,2].map(k=>(q[k]-A[i][k])/dt)})).filter(({q})=>air?['away','flee'].includes(q[4])&&q[1]<12:q[4]==='ground').sort((a,b)=>(a.q[3]+shots)%4-(b.q[3]+shots)%4)
  const target=pick[0]??B.map(q=>({q,v:[0,0,0]})).find(({q})=>q[4]==='ground');if(!target){await wait(200);continue}
  const {c}=await st(),lead=air?.45:0,[x,y,z]=[0,1,2].map(k=>target.q[k]+target.v[k]*lead),R=Math.hypot(x-c[0],c[1]-y,z-c[2])
  if(!touch)await p.keyboard.down('Shift')
  const on=await look(x,y+.14+9.81*R*(R-50)/57800,z,air?.004:.0016,air?3:8)
  if(on||air){const before=+/Palomas (\d+)/.exec(await text())?.[1];if(touch)await p.locator('.shoot').tap();else{await p.mouse.down();await p.mouse.up()}
   shots++;await wait(1150);const T=await text(),after=+(/Palomas (\d+)/.exec(T)?.[1]??12),counts=/Le diste|Al vuelo|despejada/.test(T)
   if(air&&shots<12)await shot('air'+shots);const ok=counts?after===before+1:after===before;if(!ok)bad++;tally[/No cuenta/.test(T)?'nocount':counts?'hit':'miss']++;log(shots,air?'air':'ground',before,'->',after,ok?'':'MISMATCH',T.split('|')[2])}
  if(!touch)await p.keyboard.up('Shift')
  await wait(130)}
 log('tally',JSON.stringify(tally),'mismatches',bad)
 await wait(400);await shot('9-end');log(await text());await wait(2800);log(await text(),(await st()).f.map(n=>n.toFixed(2)).join());await shot('9-result')
 log('save',await p.evaluate(()=>JSON.stringify({...localStorage}).slice(0,500)))
}catch(e){log('FAIL',e.message.slice(0,400));code=1}finally{log('errors',errors.length);await b.close();await s.close();process.exit(code)}
