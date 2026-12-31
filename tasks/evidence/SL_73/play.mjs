// SL_73. Plays M07 in a build with a handle on the scene (tasks/evidence/SL_26/hook.mjs qa-output/dist-h). Keys and touches are real; the sight turns as the mouse would.
// SL_76 moved the mission to the Portal de San Agustín. The numbers are places of the first roof, and `J` puts them on the new one.
//   MODE=desktop|phone LEVEL=easy|normal|hard LOSE=shot|marks WANT=en FROM=6 node tasks/evidence/SL_73/play.mjs
import {hear,speech} from '../SL_65/speech.mjs'
import {listen,tunes} from '../SL_63/tunes.mjs'
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const {MODE='desktop',LEVEL='normal',LOSE='',WANT='es'}=process.env,touch=MODE==='phone',name=['m07',MODE,LEVEL,LOSE,WANT==='en'?'en':''].filter(Boolean).join('-');fs.mkdirSync('qa-output/play',{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const fronts=JSON.parse(fs.readFileSync('tasks/evidence/REF_01/plan.json')).fronts,front=n=>{const [[x,z],[u,v]]=fronts[n],yaw=Math.atan2(z-v,u-x);return {c:Math.cos(yaw),s:Math.sin(yaw),x:(x+u)/2,z:(z+v)/2}},was=front('Municipal'),is=front('San Agustín')
const J=([x,z])=>{const u=was.c*(x-was.x)-was.s*(z-was.z),v=was.s*(x-was.x)+was.c*(z-was.z);return [is.x+is.c*u+is.s*v,is.z-is.s*u+is.c*v]}
const {cityId,version,seed}=data,save=JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,6).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}),errors=[],t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a)
try{
 const c=await b.newContext(touch?{viewport:{width:750,height:326},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});await listen(c);await hear(c);const p=await c.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>{errors.push(e.message);log('ERR',e.message)});p.on('console',q=>{if(/M07|rror/.test(q.text()))log(q.text().slice(0,300))})
 if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await c.addInitScript(([v,level,language])=>{if(!localStorage.getItem('sectorlocal.campaign.v1.arequipa'))localStorage.setItem('sectorlocal.campaign.v1.arequipa',v);localStorage.setItem('apu.walk.v1',JSON.stringify({difficulty:level,language}))},[save,LEVEL,WANT])
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=${touch?'low':'high'}`);await p.waitForFunction(()=>window.__game?.walk.feet&&document.querySelector('.siege'),null,{timeout:60000})
 const cdp=await c.newCDPSession(p),wait=ms=>p.waitForTimeout(ms),shot=k=>p.screenshot({path:`qa-output/play/${name}-${k}.jpg`,type:'jpeg',quality:85})
 const text=()=>p.locator('.siege .brief').innerText().then(t=>t.replace(/\n+/g,' | ')),pins=()=>p.locator('.mission-pin:not([hidden])').allInnerTexts(),press=(k,sel)=>touch?p.locator(sel).tap():p.keyboard.press(k)
 const st=()=>p.evaluate(()=>{const g=window.__game,e=g.camera.matrixWorld.elements,f=g.walk.feet;return {f:[f.x,f.y,f.z],d:[-e[8],-e[10]]}})
 const box=touch&&await p.locator('.pad').boundingBox();let held=new Set(),stick=false
 const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 async function move(x,z){if(touch){const cx=box.x+box.width/2,cy=box.y+box.height/2;if(!stick){await T('touchStart',cx,cy);stick=true}await T('touchMove',cx+x*42,cy-z*42);return}
  const w=new Set();if(z>.38)w.add('w');if(z<-.38)w.add('s');if(x>.38)w.add('d');if(x<-.38)w.add('a')
  for(const k of held)if(!w.has(k))await p.keyboard.up(k);for(const k of w)if(!held.has(k))await p.keyboard.down(k);held=w}
 async function stop(){if(stick){await T('touchEnd');stick=false}for(const k of held)await p.keyboard.up(k);held=new Set()}
 async function to(...way){for(const old of way)for(let [x,z]=J(old),k=0;;k++){const {f,d}=await st(),dx=x-f[0],dz=z-f[2],l=Math.hypot(dx,dz)||1,h=Math.hypot(...d)||1;if(l<.4)break
  if(k>(old[1]===57.2?45:700)){await stop();if(await p.evaluate(()=>!!document.querySelector('.mission-lost:not([hidden])')))return;await shot('stuck');throw Error('stuck before '+[x,z]+' at '+f)}await move((dx*-d[1]+dz*d[0])/l/h,(dx*d[0]+dz*d[1])/l/h);await wait(12)}await stop()}
 const step=()=>p.evaluate(()=>document.querySelector('.mission-lost:not([hidden])')?'lost':document.querySelector('.siege').dataset.state),title=()=>p.locator('.siege strong').innerText()
 log(await pins(),await text())
 await p.evaluate(([x,z])=>Object.assign(window.__game.walk.feet,{x,z}),J([3,51.6]));await p.waitForSelector('.siege[data-state=offer] .accept:enabled',{timeout:15000});await wait(900);log(await text());await shot('1-offer')
 await press('e','.siege .accept');await wait(700);log(await text(),await pins())
 await to([2.4,57],[2.45,61.4],[2.25,68],[2.1,75.4]);await to([-2.3,75.3],[-2.2,68],[-2.05,61.8]);await wait(400);await shot('2-roof');log(await text(),await pins())
 /** Everybody of the mission who is on the scene and stands. Those from 10 on are on the balconies. */
 const foes=()=>p.evaluate(()=>{const g=window.__game,c=g.camera.position,out=[];for(let i=0;i<13;i++){const r=g.scene.getObjectByName(i>9?'Runner balcony.'+(i-10):'Runner siege.'+i);if(!r?.visible)continue;const b=r.children[0].children[0];if(b.rotation.x>.05)continue;out.push({i,far:i>9,x:b.position.x,y:b.position.y,z:b.position.z,d:Math.hypot(b.position.x-c.x,b.position.z-c.z)})}
  return {out:out.sort((a,b)=>a.d-b.d),health:Number(document.querySelector('.siege .life b').style.transform.match(/[\d.]+/)?.[0]??1),ammo:document.querySelector('.siege .state output').textContent,rifle:document.querySelector('.siege').classList.contains('rifle')}})
 const look=(o,up)=>p.evaluate(([o,up])=>{const g=window.__game,c=g.camera,e=c.matrixWorld.elements,yaw=Math.atan2(e[8],e[10]),pitch=Math.asin(-e[9]),dx=o.x-c.position.x,dz=o.z-c.position.z,l=Math.hypot(dx,dz)
  let a=Math.atan2(-dx,-dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));const q=Math.atan2(o.y+up-c.position.y,l)-pitch,k=.005*.95*Math.min(1,Math.tan(c.fov*Math.PI/360)/Math.tan(65*Math.PI/360));g.walk.orbit(-a/k*.6,-q/k*.6);return Math.hypot(a,q)*l},[o,up])
 const fire=()=>touch?p.evaluate(()=>document.querySelector('.siege .shoot').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))):p.keyboard.press('z')
 const pics=new Set(),pic=async k=>{if(!pics.has(k)){pics.add(k);await shot(k)}},/* In the last part away from the edge, as Toño says. */back=[[.5,58.8],[.5,61.6],[1.8,61.9]],peek=[.7,58.7],hide=[2.1,58.9],edge=[2.2,57.75];let last='',scoped=false,least=1,part='',before=Date.now(),since=0
 if(!LOSE)await to(peek)
 for(const end=Date.now()+(LOSE?80000:Number(process.env.MOST??150)*1000);await step()==='active';){
  if(Date.now()>end)throw Error('too long '+await text())
  const q=await foes(),t=await title();least=Math.min(least,q.health);if(t!==last){last=t;log(t,'health',q.health.toFixed(2),(await text()).split(' | ')[2]?.slice(0,150),await pins());if(t.slice(0,8)!==part){part=t.slice(0,8);await wait(300);await pic('part-'+part[6]);before=Date.now()}}
  const near=q.out.filter(o=>!o.far),far=q.out.filter(o=>o.far);if(LOSE==='marks'&&/Tirador|Marksm/.test(t)&&!pics.has('edge')){pics.add('edge');await to(edge)}if(LOSE){if(LOSE==='shot'||near.length===0&&!/Tirador|Marksm/.test(t)){await wait(200);continue}if(far.length||!near.length){if(far.length){await look(far[0],1.3);if(await p.evaluate(()=>{let on=false;window.__game.scene.traverse(o=>{on||=o.name==='Brillo'&&o.visible});return on})){await wait(600);await pic('glint')}}await wait(60);continue}}
  const want=far.length&&!near.length&&!/Escalera|Stairs/.test(t)||/^Part[^·]*· (Tirad|Marks)/.test(t)?'rifle':'pistol'
  if((q.rifle?'rifle':'pistol')!==want){if(scoped){scoped=false}await press('t','.siege .swap');await wait(500);log('takes',want);await pic(want);if(want==='rifle'&&!LOSE){await to(...(/3\/3/.test(t)?[[.5,61.6],[.5,58.8]]:[]),edge)}else if(!LOSE)await to(...(/3\/3|2\/3 · (Desp|Clear)/.test(t)?back:[peek]));continue}
  if(want==='pistol'){
   if(!near.length){await wait(80);continue}
   const o=near[0];if(o.y<12.6){await look(near[0],1.1);await wait(40);continue}
   const off=await look(o,1.1);if(off<.35&&Date.now()-since>420){since=Date.now();await fire();await pic('pistol-shot')}
   if(!LOSE&&q.health<.45&&await step()==='active'){if(!/3\/3/.test(t)){await to(hide);await wait(2600);await to(peek)}}
   await wait(30)
  }else{
   if(!far.length){await wait(60);continue}
   if(!scoped){if(touch)await p.locator('.view-aim').tap();else await p.keyboard.press('g');scoped=true;await wait(450);continue}
   const off=await look(far[0],1.1);await wait(30);if(process.env.SLOW&&!await p.evaluate(()=>{let on=0;window.__game.scene.traverse(o=>{if(o.name==='Brillo'&&o.visible)on=Math.max(on,o.children[2].material.opacity)});return on>.9}))continue;if(off<.25&&Date.now()-since>1500){since=Date.now();await pic('scope');await fire();await wait(200)}
  }
 }
 await wait(900);const lost=await step()==='lost';await shot('9-end');log('least health',least.toFixed(2))
 if(lost){log('LOST',(await p.locator('.mission-lost').innerText()).replace(/\n+/g,' | '));await press('e','.mission-lost button');await wait(1200);log('again',(await st()).f.map(v=>v.toFixed(1)).join(),await text());assert.equal(await p.getAttribute('.siege','data-state'),'offer')}
 else{await wait(3500);log(await text());assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sectorlocal.campaign.v1.arequipa')).completed.length),7);await press('e','.siege .accept');await wait(800);assert.equal((await pins()).length,0);assert.equal(await p.locator('.siege:not([hidden])').count(),0);await shot('10-free')}
 assert.equal(lost,!!LOSE);assert.deepEqual(errors,[]);log('ok, errors 0')
}catch(e){log('FAIL',e.message.slice(0,500));code=1;try{log(await b.contexts()[0].pages()[0].evaluate(()=>{const g=window.__game,n=[];g.scene.traverse(o=>{if(/siege|tono|Tanques|Brillo/.test(o.name))n.push(o.name)});return n.join()+' '+g.residents.ready+' '+JSON.stringify(g.walk.feet)}))}catch{}try{await b.contexts()[0].pages()[0].screenshot({path:`qa-output/play/${name}-fail.jpg`,type:'jpeg'})}catch{}}finally{try{log('spoken',await speech(b.contexts()[0].pages()[0]));log('tune',JSON.stringify(await tunes(b.contexts()[0].pages()[0])))}catch{}await b.close();await s.close();process.exit(code)}
