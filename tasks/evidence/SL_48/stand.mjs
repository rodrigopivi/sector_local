// The meetings of M04, from several sides, in the running game. [EN=1] [TURNS=0,1.1,-1.1,1.6, from which side to come to each client] [TAG=a] node tasks/evidence/SL_48/meet.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;const r0=()=>walk.character.position.y;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}const o=w.__at;if(o){camera.position.set(o[2],r0()+1.35,o[3]);camera.lookAt(o[0],r0()+1,o[1]);camera.updateMatrixWorld()}};{const v=(window as any).__cam;if(v){camera.position.set(v[0],v[1],v[2]);camera.lookAt(v[3],v[4],v[5]);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
  if(/express\/index\.ts$/.test(id))return swap(swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run;(window as any).__person=person;(window as any).__deliver=deliver'),"speed=run!.running||step==='meet'?s.speed:0","speed=run!.running||step==='meet'?s.speed:0")}}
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
 for(const [n,k,d] of [['front',0,3],['far',1,8],['touch',4,1.2]]){
  if(await p.getAttribute('.express','data-state')==='lost'){await p.waitForTimeout(900);await p.keyboard.press('e');await p.waitForTimeout(600)}
  await p.evaluate(([k,d])=>{window.__run.begin(0,true,300);const s=window.__run.serenos[k],f=window.__game.walk.feet;Object.assign(f,{x:s.at.x-Math.sin(s.yaw)*d,z:s.at.z-Math.cos(s.yaw)*d})},[k,d])
  let last='';const t0=Date.now();while(Date.now()-t0<9000){const v=await p.evaluate(k=>{const s=window.__run.serenos[k],f=window.__game.walk.feet,e=document.querySelector('.express');return {m:s.mood+(s.halting?' halting':''),d:Math.hypot(s.at.x-f.x,s.at.z-f.z),v:s.speed,sure:s.sure,st:e.dataset.state,w:e.querySelector('strong').textContent+' | '+e.querySelector('span').textContent}},k)
   const key=v.m+v.st+v.w.slice(0,40).replace(/\d+:\d+/,'');if(key!==last){last=key;console.log(n,((Date.now()-t0)/1000).toFixed(1),v.m,'d',v.d.toFixed(1),'speed',v.v,'sure',v.sure.toFixed(2),v.st,v.w);if(/chase/.test(v.m)||v.st==='lost')await p.screenshot({path:`qa-output/play/stand-${n}-${v.st==='lost'?'z':v.m.length}.jpg`,type:'jpeg'})}
   if(v.st==='lost')break;await p.waitForTimeout(60)}}
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
