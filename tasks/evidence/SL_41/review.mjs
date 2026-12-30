// The corners of M04 that a straight run does not reach. The player is put beside each client; the rest is real input. [MODE=webgl] node tasks/evidence/SL_41/review.mjs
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
 assert.deepEqual(await solid(),[1,0,0,0,0]);ok('only the courier stands in the way at first')
 await p.keyboard.press('e');await p.waitForTimeout(500);assert.equal(await state(),'active');assert.equal(await p.evaluate(()=>window.__run.serenos.length),8)
 // Caught, and an easier level in the real pause menu.
 await p.evaluate(()=>{const f=window.__game.walk.feet,s=window.__run.serenos[0];Object.assign(s.at,{x:f.x+.5,y:f.y,z:f.z});s.mood='chase'})
 await p.waitForFunction(()=>document.querySelector('.express').dataset.state==='lost');await p.waitForTimeout(900);await p.keyboard.press('p');await p.waitForTimeout(300)
 await p.locator('.walk-pause select').evaluateAll(l=>{const s=l.find(s=>[...s.options].some(o=>o.value==='easy'));s.value='easy';s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))})
 await p.keyboard.press('p');await p.waitForTimeout(400);await p.keyboard.press('e');await p.waitForTimeout(600)
 assert.equal(await state(),'active');assert.deepEqual(await p.evaluate(()=>[window.__run.serenos.length,Math.ceil(window.__run.left)>60,window.__run.leg]),[4,true,0]);ok('Easy applies to the repeated delivery')
 await p.evaluate(()=>{window.__gaps=[];let t=performance.now();const f=n=>{window.__gaps.push(n-t);t=n;requestAnimationFrame(f)};requestAnimationFrame(f)})
 for(const [i,c] of clients.entries()){await put(c.x-Math.sin(c.yaw)*1.8,c.z-Math.cos(c.yaw)*1.8);await p.waitForFunction(()=>/Dar la mano/.test(document.querySelector('.explore').textContent),null,{timeout:5000});await p.keyboard.press('e');await p.waitForFunction(n=>n===3?document.querySelector('.express').dataset.state==='done':window.__run.leg===n+1,i,{timeout:18000});await p.waitForTimeout(700)}
 ok('four deliveries, longest frame '+Math.round(await p.evaluate(()=>Math.max(...window.__gaps.slice(2))))+' ms with the jumps between places, making a client '+await p.evaluate(()=>window.__made.join(', '))+' ms')
 assert.deepEqual(await solid(),[1,1,1,1,1]);await p.keyboard.press('q');await p.waitForTimeout(700);assert.ok(await marked()>0);assert.match(await p.locator('.express .decline').innerText(),/Ahora no/);await p.screenshot({path:'qa-output/play/again.jpg',type:'jpeg'})
 await p.keyboard.press('q');await p.waitForTimeout(700);assert.equal(await marked(),0);assert.equal(await p.locator('.express:not([hidden])').count(),0);ok('changed their mind: no mark and no card')
 assert.deepEqual(await present(),[false,false,false,false,true]);await put(-20,30);await p.waitForTimeout(900);assert.deepEqual(await present(),[false,false,false,false,false]);assert.deepEqual(await solid(),[0,0,0,0,0]);ok('its people left, and nothing invisible stays')
 await p.keyboard.press('e');await p.waitForTimeout(300);assert.equal(await marked(),0)
 await p.reload();await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000});await p.waitForTimeout(2000);assert.equal(await marked(),0);assert.deepEqual(await solid(),[0,0,0,0,0]);ok('the same after loading again');assert.deepEqual(errors,[])
}catch(e){code=1;console.log('FAIL',e.message.slice(0,600),e.stack.split('\n').find(l=>/review.mjs:/.test(l)))}finally{await b.close();await server.close();process.exit(code)}
