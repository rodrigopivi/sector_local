// Three arrests in M04 in the running game. node tasks/evidence/SL_49/arrest.mjs
import {hear,speech} from '../SL_65/speech.mjs'
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;const r0=()=>walk.character.position.y;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}const o=w.__at;if(o){camera.position.set(o[2],r0()+1.35,o[3]);camera.lookAt(o[0],r0()+1,o[1]);camera.updateMatrixWorld()}};{const v=(window as any).__cam;if(v){camera.position.set(v[0],v[1],v[2]);camera.lookAt(v[3],v[4],v[5]);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
  if(/express\/index\.ts$/.test(id))return swap((c),'run=round(level,ground)','run=round(level,ground);(window as any).__run=run;(window as any).__person=person;(window as any).__deliver=deliver')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:800,height:800}}),errors=[];await hear(p);p.on('pageerror',e=>errors.push(e.message))
 if(process.env.MODE==='webgl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.addInitScript(([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:'es',difficulty:'normal'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000})
 await p.waitForSelector('.express .accept:enabled',{timeout:30000});await p.waitForTimeout(500);await p.keyboard.press('e');await p.waitForTimeout(5000)
 await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)):not(.express){visibility:hidden!important}'})
 const shot=async(n,v)=>{await p.evaluate(v=>{window.__view=v},v);await p.waitForTimeout(350);await p.screenshot({path:`qa-output/play/look-${n}.jpg`,type:'jpeg',quality:88})}
 // Every client in the order of the mission. Each frame: the gap between the two hands, the turn of each, how far the player jumps.
 const {clients}=await server.ssrLoadModule('/src/cities/arequipa/express/rules.ts'),turns=(process.env.TURNS??'0,1.1,-1.1,1.6').split(',').map(Number),english=!!process.env.EN
 if(english)await p.evaluate(()=>{document.documentElement.lang='en';document.dispatchEvent(new Event('game-language'))})
 await p.evaluate(()=>{window.__hands=i=>{const g=window.__game,own=g.walk.character.getObjectByName('elbowR'),them=g.scene.getObjectByName('client.'+i),e=them.skeleton.bones.find(b=>b.name==='elbowR'),V=own.position.constructor,f=g.walk.feet
   own.updateWorldMatrix(true,false);e.updateWorldMatrix(true,false);const a=own.localToWorld(new V(0,-.335,0)),b=e.localToWorld(new V(0,-window.__fore,0));return {gap:a.distanceTo(b),y:[a.y-f.y,b.y-f.y],x:f.x,z:f.z,a:g.walk.character.rotation.y,cam:g.camera.position.toArray()}}
  window.__fore=.31})
 // Caught until no package is left, and then again from the courier. The last time by bicycle if BIKE is set.
 const wait=ms=>p.waitForTimeout(ms),card=()=>p.evaluate(()=>{const e=document.querySelector('.express');return {state:e.dataset.state,title:e.querySelector('strong').textContent,text:e.querySelector('span').textContent,packs:[...e.querySelectorAll('.packs b')].map(b=>b.className||'full').filter(c=>c!=='none').join(' '),x:window.__game.walk.feet.x,z:window.__game.walk.feet.z}}),need=(ok,w)=>{if(!ok)throw Error('NOT '+w);console.log('ok:',w)}
 const stand=(k,d)=>p.evaluate(([k,d])=>{const s=window.__run.serenos[k],f=window.__game.walk.feet;Object.assign(f,{x:s.at.x-Math.sin(s.yaw)*d,z:s.at.z-Math.cos(s.yaw)*d})},[k,d])
 for(let n=1;n<=3;n++){
  await p.evaluate(()=>window.__run.begin(0,true,300));await stand(n===2?1:0,5)
  await p.waitForFunction(()=>window.__run.serenos.some(s=>s.halting),null,{timeout:8000});await wait(450);if(n===1)await p.screenshot({path:'qa-output/play/a-halt.jpg',type:'jpeg',quality:88})
  await p.waitForFunction(()=>/Te atrapó/.test(document.querySelector('.express strong').textContent),null,{timeout:12000});const a=await card()
  // The keys do nothing.
  await p.keyboard.down('w');await p.keyboard.press('e');await wait(1500);await p.screenshot({path:`qa-output/play/a-arrest${n}.jpg`,type:'jpeg',quality:88});await p.keyboard.up('w');const b=await card()
  need(b.state==='active'&&Math.hypot(a.x-b.x,a.z-b.z)<.2,'held, moved '+Math.hypot(a.x-b.x,a.z-b.z).toFixed(2)+' m: '+b.text)
  await p.waitForFunction(()=>document.querySelector('.express').dataset.state==='lost',null,{timeout:6000});await wait(900);const c=await card();await p.screenshot({path:`qa-output/play/a-card${n}.jpg`,type:'jpeg',quality:88});console.log(n,c.title,'|',c.text,'|',c.packs)
  need(c.packs.split(' ').filter(q=>q==='taken').length===n,n+' taken');await p.keyboard.press('e');await wait(900);const d=await card();need(d.state==='active','goes on: '+d.packs)
  if(n===3)need(!d.packs.includes('taken')&&Math.hypot(d.x+21.5,d.z+36.5)<4,'from the courier, with a full backpack')
  await p.keyboard.down('s');await wait(700);await p.keyboard.up('s');const f=await card();need(Math.hypot(f.x-d.x,f.z-d.z)>.5,'and walks again')
 }
 console.log('spoken',await speech(p));console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
