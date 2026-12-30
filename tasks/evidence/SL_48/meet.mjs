// The meetings of M04, from several sides, in the running game. [EN=1] [TURNS=0,1.1,-1.1,1.6, from which side to come to each client] [TAG=a] node tasks/evidence/SL_48/meet.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;const r0=()=>walk.character.position.y;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}const o=w.__at;if(o){camera.position.set(o[2],r0()+1.35,o[3]);camera.lookAt(o[0],r0()+1,o[1]);camera.updateMatrixWorld()}};{const v=(window as any).__cam;if(v){camera.position.set(v[0],v[1],v[2]);camera.lookAt(v[3],v[4],v[5]);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
  if(/express\/index\.ts$/.test(id))return swap(swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run;(window as any).__person=person;(window as any).__deliver=deliver'),"speed=run!.running||step==='meet'?s.speed:0",'speed=0')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:800,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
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
 for(const [i,c] of clients.entries()){
  {const k=process.env.TAG??0,t=turns[i]??0;
   const a=c.yaw+t,q={x:c.x-Math.sin(a)*2.2,z:c.z-Math.cos(a)*2.2}
   await p.evaluate(([x,z,i])=>{const f=window.__game.walk.feet;Object.assign(f,{x:x+(x>0?-6:6),z});window.__cam=undefined},[c.x,c.z,i]);await p.waitForTimeout(60)
   await p.evaluate(i=>{window.__deliver(i);window.__run.begin(i,true,9999)},i);await p.waitForTimeout(250)
   await p.evaluate(([x,z])=>Object.assign(window.__game.walk.feet,{x,z}),[q.x,q.z]);await p.waitForTimeout(900)
   const label=await p.locator('.explore').textContent()
   await p.evaluate(i=>{const l=window.__log=[];const f=t=>{if(window.__log!==l)return;l.push({t,...window.__hands(i)});requestAnimationFrame(f)};requestAnimationFrame(f)},i+1)
   await p.keyboard.press('e');let shots=0,free=false;const t0=Date.now(),words=[]
   for(;;){const s=await p.evaluate(()=>{const l=window.__log.at(-1)??{gap:9},e=document.querySelector('.express');return {gap:l.gap,leg:window.__run.leg,state:e.dataset.state,text:e.classList.contains('talking')?e.querySelector('strong').textContent+': '+e.querySelector('span').textContent:''}})
    if(s.text&&words.at(-1)!==s.text)words.push(s.text)
    if(s.gap<.14&&!shots){shots=1;await p.waitForTimeout(350);await p.screenshot({path:`qa-output/play/meet-${i+1}-${k}-game.jpg`,type:'jpeg',quality:88})
     {await p.evaluate(()=>{const h=window.__log.at(-1),o=window.__game.walk.character,e=o.getObjectByName('elbowR'),V=o.position.constructor,m=e.localToWorld(new V(0,-.335,0)),side=k=>{const y=h.a+k;return [m.x+Math.sin(y)*.8,m.y+.25,m.z+Math.cos(y)*.8,m.x,m.y,m.z]};window.__cam=side(1.57)});await p.waitForTimeout(120);await p.screenshot({path:`qa-output/play/meet-${i+1}-${k}-close.jpg`,type:'jpeg',quality:88});await p.evaluate(()=>{window.__cam=undefined})}}
    if(s.leg!==i||s.state==='done'||!s.text&&words.length)break
    if(Date.now()-t0>18000){free=true;break}
    await p.waitForTimeout(40)}
   const l=await p.evaluate(()=>{const l=window.__log;window.__log=undefined;return l}),jump=Math.max(...l.slice(1).map((v,n)=>Math.hypot(v.x-l[n].x,v.z-l[n].z)))
   const last=l.findLast(v=>v.gap<.12)??l.at(-1),near=Math.min(...l.map(v=>v.gap))
   console.log(`client ${i+1} side ${t}: "${label}" smallest gap ${near.toFixed(3)} m, held ${(l.filter(v=>v.gap<near+.02).length/60).toFixed(1)} s, hand height ${last.y.map(v=>v.toFixed(2))}, apart ${Math.hypot(last.x-c.x,last.z-c.z).toFixed(2)}, jump ${jump.toFixed(3)}, ${((l.at(-1).t-l[0].t)/1000).toFixed(1)} s${free?' STUCK':''}`)
   if(process.env.EN)console.log(words.join('\n'))
  }}
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
