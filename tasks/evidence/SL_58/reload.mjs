// SL_58. The page is loaded again with so many missions won: no empty card may stay on the screen. Needs qa-output/dist-h (tasks/evidence/SL_26/hook.mjs).
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite';import fs from 'node:fs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
fs.mkdirSync('qa-output/play',{recursive:true})
const s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
const {cityId,version,seed}=data
try{for(const [n,query] of [[5,''],[4,''],[5,'&replay=M04'],[5,'&replay=M05']]){
 const p=await b.newPage({viewport:{width:1216,height:764}});await p.addInitScript(v=>localStorage.setItem('sectorlocal.campaign.v1.arequipa',v),JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,n).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}))
 await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?quality=low${query}`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:40000});await p.waitForTimeout(2500)
 const seen=await p.evaluate(()=>({cards:[...document.querySelectorAll('.clean-plaza .brief')].filter(e=>e.checkVisibility()).map(e=>e.innerText.replace(/\n+/g,' | ')),hud:['.minimap','.walk-hud .pause','.walk-toggle','.walk-hud>span'].map(q=>q+':'+!!document.querySelector(q)?.checkVisibility()).join(' ')}))
 console.log(n,query,JSON.stringify(seen).slice(0,400));await p.screenshot({path:`qa-output/play/reload-${n}${query.slice(-3)}.jpg`,type:'jpeg'});await p.close()
 if(seen.cards.some(t=>!/Misi[oó]n/i.test(t))){code=1;console.log('EMPTY CARD')}
}}catch(e){console.log('FAIL',e.message);code=1}finally{await b.close();await s.close();process.exit(code)}
