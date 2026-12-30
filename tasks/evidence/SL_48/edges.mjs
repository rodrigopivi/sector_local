// Leaving, pausing and walking away while meeting a client of M04, in the running game. [EN=1] [TURNS=0,1.1,-1.1,1.6, from which side to come to each client] [TAG=a] node tasks/evidence/SL_48/edges.mjs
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
 const c=clients[0],need=(ok,w)=>{if(!ok)throw Error('NOT '+w);console.log('ok:',w)},see=()=>p.evaluate(()=>{const f=window.__game.walk.feet,e=document.querySelector('.express');return {x:f.x,z:f.z,talk:e.classList.contains('talking'),state:e.dataset.state,words:e.querySelector('span').textContent,left:window.__run?.left,label:document.querySelector('.explore').textContent}})
 const put=(x,z)=>p.evaluate(([x,z])=>Object.assign(window.__game.walk.feet,{x,z}),[x,z]),wait=ms=>p.waitForTimeout(ms),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 await p.evaluate(()=>{window.__run.begin(0,true,9999)});await put(c.x-Math.sin(c.yaw)*2.2,c.z-Math.cos(c.yaw)*2.2);await wait(900)
 let s=await see();need(s.label==='Dar la mano','arrived: '+s.words);const left=s.left
 await put(c.x-Math.sin(c.yaw)*5,c.z-Math.cos(c.yaw)*5);await wait(300);s=await see();need(/Vuelve/.test(s.words)&&s.label!=='Dar la mano'&&s.left===left,'walked away: '+s.words)
 await put(c.x-Math.sin(c.yaw)*9,c.z-Math.cos(c.yaw)*9);await wait(700);need((await see()).left<left,'further away the clock goes on');await put(c.x-Math.sin(c.yaw)*2.2,c.z-Math.cos(c.yaw)*2.2);await wait(500);await p.keyboard.press('e');await wait(300)
 // The keys do not pull the player away from the talk, and jumping does nothing.
 await p.keyboard.down('s');await p.keyboard.press('Space');await wait(1400);await p.keyboard.up('s');s=await see();need(s.talk&&far(s,c)<.9,'stays with the client')
 await p.keyboard.press('p');await wait(400);const a=await see();await wait(2500);const b2=await see();need(a.words===b2.words&&b2.talk,'pause stops the words');await p.keyboard.press('p');await wait(500)
 await p.keyboard.press('q');await wait(400);s=await see();need(!s.talk&&s.state==='away','left in the middle: '+s.state)
 await p.keyboard.down('s');await wait(1200);await p.keyboard.up('s');need(far(await see(),s)>1,'and walks freely')
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
