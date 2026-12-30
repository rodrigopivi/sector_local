// Seen by a sereno of M04 on Normal, on foot, and the time there is to get away. [MODE=webgl] node tasks/evidence/SL_43/warned.mjs
import {createServer} from 'vite';import fs from 'node:fs';import assert from 'node:assert/strict'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const gl=process.env.MODE==='webgl',swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'see',enforce:'pre',transform(c,id){
  if(/arequipa\/start\.ts$/.test(id))return swap(c,"lighting.render(moved?'moving':false)",";(window as any).__game??={scene,camera,residents,walk};lighting.render(moved?'moving':false)")
  if(/express\/index\.ts$/.test(id))return swap(swap(c,'run=round(level,ground)','run=round(level,ground);(window as any).__run=run'),'    person(leg+1)\n','    {const t=performance.now();person(leg+1);((window as any).__made??=[]).push(Math.round(performance.now()-t))}\n')}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const {clients,giver}=await server.ssrLoadModule('/src/cities/arequipa/express/rules.ts')
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
const ok=s=>console.log(gl?'webgl':'webgpu','ok:',s)
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/M04/.test(m.text()))errors.push(m.text())})
 if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.addInitScript(([k,v])=>{if(!localStorage.getItem(k)){localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:'es',difficulty:'normal'}))}},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,3).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?quality=low`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000})
 await p.waitForSelector('.express .accept:enabled',{timeout:30000});await p.waitForTimeout(500)
 const stops=[giver,...clients].map(({x,z})=>({x,z})),state=()=>p.getAttribute('.express','data-state')
 const solid=()=>p.evaluate(s=>s.map(q=>window.__game.walk.blocks.filter(b=>Math.abs(b.x-q.x)<.01&&Math.abs(b.z-q.z)<.01).length),stops)
 const put=(x,z)=>p.evaluate(([x,z])=>{Object.assign(window.__game.walk.feet,{x,z})},[x,z]),marked=()=>p.evaluate(()=>document.querySelectorAll('.mission-pin:not([hidden]),.minimap .goal').length)
 const present=()=>p.evaluate(()=>['courier.giver','client.1','client.2','client.3','client.4'].map(n=>!!window.__game.scene.getObjectByName('Resident '+n)))
 // The player stands before a sereno of the real mission, and reacts one second after the whistle. Real keys.
 const card=()=>p.locator('.express').innerText().then(t=>t.replace(/\s+/g,' '))
 await p.keyboard.press('e');await p.waitForTimeout(500)
 for(const metres of [3,6])for(const flees of [true,false]){
  await p.evaluate(d=>{const g=window.__game.walk.feet,s=window.__run.serenos[2];window.__run.begin(0,true);Object.assign(g,{x:50,z:10});s.at.x=50;s.at.z=10-d;s.yaw=Math.PI;window.__t0=performance.now();window.__log={};
   window.__way=[];const f=()=>{const n=(performance.now()-window.__t0)/1000,l=window.__log,m=s.mood;if(n>(window.__way.at(-1)?.[0]??-1)+.7)window.__way.push([n,g.x,g.z,s.at.x,s.at.z,...window.__run.serenos.flatMap(o=>o!==s&&o.mood==='chase'?[o.beat]:[])].map(v=>+v.toFixed(1)));if(m==='chase')l.seen??=n;if(l.seen!==undefined&&m==='search')l.lost??=n;if(document.querySelector('.express').dataset.state==='lost')l.caught??=n;if(l.lost===undefined&&l.caught===undefined)requestAnimationFrame(f)};f()},metres)
  await p.waitForFunction(()=>window.__log.seen!==undefined,null,{timeout:9000});await p.waitForTimeout(200);const words=await card();if(metres===6&&flees)await p.screenshot({path:'qa-output/play/halt.jpg',type:'jpeg'})
  assert.match(words,/¡Alto/);await p.waitForTimeout(800)
  if(flees){const k=await p.evaluate(()=>{const d=window.__game.camera.getWorldDirection(window.__game.camera.position.clone());return d.z>.5?'w':d.z<-.5?'s':d.x>0?'d':'a'});console.log('key',k);await p.keyboard.down('Shift');await p.keyboard.down(k)
   await p.waitForFunction(()=>window.__log.lost??window.__log.caught,null,{timeout:30000});await p.keyboard.up(k);await p.keyboard.up('Shift')}
  else await p.waitForFunction(()=>window.__log.lost??window.__log.caught,null,{timeout:30000})
  const l=await p.evaluate(()=>window.__log);console.log(gl?'webgl':'webgpu',metres+' m',flees?'flees':'stands',JSON.stringify(l))
  if((l.caught===undefined)!==flees)console.log(JSON.stringify(await p.evaluate(()=>window.__way)))
  assert.equal(l.caught===undefined,flees)
  if(!flees){await p.keyboard.press('e');await p.waitForTimeout(150);assert.equal(await state(),'lost');await p.waitForTimeout(900);await p.keyboard.press('e');await p.waitForTimeout(400);assert.equal(await state(),'active')}
 }
 ok('warned, escapes when reacting, and an early E does not close the card');assert.deepEqual(errors,[])
}catch(e){code=1;console.log('FAIL',e.message.slice(0,600),e.stack.split('\n').find(l=>/warned.mjs:/.test(l)))}finally{await b.close();await server.close();process.exit(code)}
