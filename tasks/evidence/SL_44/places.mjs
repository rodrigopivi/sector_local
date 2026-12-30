// Every beat and every client of M04 in the running game. [MODE=webgl] node tasks/evidence/SL_44/places.mjs
import {createServer} from 'vite';import fs from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",`;const r0=()=>walk.character.position.y;(window as any).__game??={scene,camera,residents,walk};{const w=window as any,q=w.__view;if(q){const r=walk.character,y=r.rotation.y+q[0],h=q[2]??1.2;camera.position.set(r.position.x+Math.sin(y)*q[1],r.position.y+h+(q[3]??.15),r.position.z+Math.cos(y)*q[1]);camera.lookAt(r.position.x,r.position.y+h,r.position.z);camera.updateMatrixWorld()}const o=w.__at;if(o){camera.position.set(o[2],r0()+2.2,o[3]);camera.lookAt(o[0],r0()+1.1,o[1]);camera.updateMatrixWorld()}};lighting.render(moved?'moving':false)`)
  if(/express\/index\.ts$/.test(id))return swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:640,height:640}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 if(process.env.MODE==='webgl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.addInitScript(([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:'es',difficulty:'normal'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000})
 await p.waitForSelector('.express .accept:enabled',{timeout:30000});await p.waitForTimeout(500);await p.keyboard.press('e');await p.waitForTimeout(5000)
 await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
 const shot=async(n,v)=>{await p.evaluate(v=>{window.__view=v},v);await p.waitForTimeout(350);await p.screenshot({path:`qa-output/play/look-${n}.jpg`,type:'jpeg',quality:88})}
 const {clients,beats}=await server.ssrLoadModule('/src/cities/arequipa/express/rules.ts')
 // The camera of this script looks at the player, so it is moved to look at others.
 const at=(x,z,ex,ez)=>p.evaluate(v=>{window.__at=v},[x,z,ex,ez])
 for(const [i,[a,c]] of beats.entries()){const mx=(a.x+c.x)/2,mz=(a.z+c.z)/2,l=Math.hypot(c.x-a.x,c.z-a.z),ux=(c.x-a.x)/l,uz=(c.z-a.z)/l
  await p.evaluate(([x,z,i])=>{Object.assign(window.__game.walk.feet,{x,z});window.__run.begin(0,true)},[a.x-ux*26,a.z-uz*26,i]);await at(mx,mz,a.x-ux*9,a.z-uz*9);await p.waitForTimeout(700);await p.screenshot({path:`qa-output/play/beat-${i}.jpg`,type:'jpeg',quality:85})}
 for(const [i,c] of clients.entries()){const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw);await p.evaluate(([x,z,i])=>{window.__run.begin(i,true);Object.assign(window.__game.walk.feet,{x,z})},[c.x+fx*1.9,c.z+fz*1.9,i]);await at(c.x,c.z,c.x+fx*4.2+fz*1.6,c.z+fz*4.2+fx*1.6);await p.waitForTimeout(1100);await p.screenshot({path:`qa-output/play/client-${i+1}.jpg`,type:'jpeg',quality:85})}
 console.log('errors',JSON.stringify(errors))
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await server.close();process.exit(code)}
