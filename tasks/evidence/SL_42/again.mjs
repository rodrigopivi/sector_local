// M04 left, failed, won and played again in one page. The player is put beside each client; the rest is real input. [MODE=webgl] node tasks/evidence/SL_42/again.mjs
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
 const key=async k=>{await p.keyboard.press(k);await p.waitForTimeout(500)}
 const save=()=>p.evaluate(()=>localStorage.getItem('sectorlocal.campaign.v1.arequipa'))
 const legs=()=>p.evaluate(()=>{const out=[];window.__game.scene.traverse(o=>{if(/^Runner sereno/.test(o.name)&&o.visible)o.traverse(b=>{if(b.isBone)out.push(b.quaternion.x)})});return out})
 const moving=async()=>{let most=0,a=await legs();for(let i=0;i<8;i++){await p.waitForTimeout(90);const b=await legs();if(b.length===a.length)b.forEach((v,k)=>most=Math.max(most,Math.abs(v-a[k])));a=b}return [a.length,most]}
 const deliver=async(i,done)=>{const c=clients[i];await put(c.x-Math.sin(c.yaw)*1.8,c.z-Math.cos(c.yaw)*1.8);/* SL_48 */await p.waitForFunction(()=>/Dar la mano/.test(document.querySelector('.explore').textContent),null,{timeout:5000});await p.keyboard.press('e');await p.waitForFunction(([n,d])=>d?document.querySelector('.express').dataset.state==='done':window.__run.leg===n+1,[i,done],{timeout:18000});await p.waitForTimeout(500)}
 const catchMe=()=>p.evaluate(()=>{const f=window.__game.walk.feet,s=window.__run.serenos[0];Object.assign(s.at,{x:f.x+.5,y:f.y,z:f.z});s.mood='chase'})
 await key('e');assert.equal(await state(),'active')
 // The tour in the middle, and back.
 await p.locator('button',{hasText:'Volver al recorrido'}).click();await p.waitForTimeout(700);assert.equal(await p.locator('.express:not([hidden])').count(),0);assert.equal(await p.evaluate(()=>document.body.classList.contains('opening-active')),false)
 await p.locator('button',{hasText:/^Caminar$/}).click();await p.waitForTimeout(900);assert.equal(await state(),'offer');ok('the tour ends the attempt, and the offer waits again')
 await key('e');assert.equal(await state(),'active');await catchMe();await p.waitForFunction(()=>document.querySelector('.express').dataset.state==='lost');await p.waitForTimeout(1500)
 const [bones,most]=await moving();await p.screenshot({path:'qa-output/play/lost.jpg',type:'jpeg'});assert.ok(bones>0);if(most>.02){code=1;console.log('FAIL the serenos run on the spot, bones turn',most.toFixed(3))}else ok('the serenos stand still after a failure, '+most.toFixed(4))
 await key('e');assert.equal(await state(),'active')
 for(let i=0;i<4;i++)await deliver(i,i===3)
 const first=await save();assert.equal(JSON.parse(first).completed.length,4);await key('q')
 // Again to the end in the same page.
 await put(giver.x+1.1,giver.z+.6);await p.waitForTimeout(900);assert.equal(await state(),'offer');assert.match(await p.locator('.express').innerText(),/Repetición sin premios/)
 await key('e');assert.equal(await state(),'active');assert.ok(await p.evaluate(()=>document.querySelectorAll('.minimap .patrol').length)>0);ok('played again in the same page, with the radar')
 await deliver(0);await deliver(1);await deliver(2)
 await catchMe();await p.waitForFunction(()=>document.querySelector('.express').dataset.state==='lost');await p.waitForTimeout(900);await key('e');assert.equal(await state(),'active');assert.equal(await p.evaluate(()=>window.__run.leg),3)
 await deliver(3,true);assert.match(await p.locator('.express').innerText(),/sin premios adicionales/);assert.equal(await save(),first);ok('to the end, and the save is the same');await key('e');assert.equal(await marked(),0)
 assert.equal(await p.evaluate(()=>document.querySelectorAll('.minimap .patrol').length),0);assert.deepEqual(errors,[]);ok('nothing left on the map, no errors')
}catch(e){code=1;console.log('FAIL',e.message.slice(0,600),e.stack.split('\n').find(l=>/again.mjs:/.test(l)))}finally{await b.close();await server.close();process.exit(code)}
