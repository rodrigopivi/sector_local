// A finished campaign: nothing is marked. ?replay=M04 plays it again with the radar, once, and leaves nothing behind.
import {createServer} from 'vite';import fs from 'node:fs';import assert from 'node:assert/strict'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0;fs.mkdirSync('qa-output/play',{recursive:true})
try{
 const {cityId,version,seed}=data,p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v);localStorage.setItem('apu.walk.v1',JSON.stringify({language:'en'}))},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,4).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 const url=`http://127.0.0.1:${server.httpServer.address().port}/`,seen=()=>p.evaluate(()=>[...document.querySelectorAll('.express:not([hidden]),.mission-pin:not([hidden]),.minimap .goal,.minimap .patrol')].map(e=>e.className))
 const open=async q=>{await p.goto(url+q);await p.waitForFunction(()=>document.querySelector('.minimap')&&!document.querySelector('.minimap').hidden,null,{timeout:60000});await p.waitForTimeout(2500)}
 await open('?quality=low');assert.deepEqual(await seen(),[]);console.log('ok: a finished campaign marks nothing')
 await open('?quality=low&replay=M04');await p.waitForSelector('.express .accept:enabled');await p.screenshot({path:'qa-output/play/replay-offer.jpg',type:'jpeg'});await p.keyboard.press('e');await p.waitForTimeout(5500)
 const dots=(await seen()).filter(c=>/patrol/.test(c)).length;assert.equal(dots,7);await p.screenshot({path:'qa-output/play/replay-radar.jpg',type:'jpeg'});console.log('ok: radar with',dots,'serenos')
 await p.keyboard.press('p');await p.waitForTimeout(400);const text=()=>p.locator('.express strong').textContent(),t=await text();await p.waitForTimeout(2500);assert.equal(await text(),t);await p.keyboard.press('p');console.log('ok: the pause stops the clock at',t)
 await p.waitForTimeout(500);await p.keyboard.press('q');await p.waitForTimeout(900);assert.deepEqual(await seen(),[]);assert.ok(!p.url().includes('replay'));console.log('ok: left, and nothing is marked');assert.deepEqual(errors,[])
}catch(e){code=1;console.log(e.message)}finally{await b.close();await server.close();process.exit(code)}
