// SL_74. The debug menu of the development server uses the same key: the list of missions must show and answer there too.
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {createServer} from 'vite';import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const {cityId,version,seed}=data,s=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5391,hmr:false,watch:null}});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
try{const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(60000)
 await p.addInitScript(v=>localStorage.setItem('sectorlocal.campaign.v1.arequipa',v),JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,7).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}))}))
 await p.goto('http://127.0.0.1:5391/');await p.waitForFunction(()=>document.querySelector('.purse')&&document.body.classList.contains('walking')&&!document.querySelector('.city-load'),null,{timeout:90000});await p.waitForTimeout(3000)
 await p.keyboard.press('Backquote');await p.waitForTimeout(800);await p.screenshot({path:'qa-output/play/dev-menu.jpg',type:'jpeg',quality:82})
 assert.equal(await p.locator('.replays.side button').count(),7)
 await Promise.all([p.waitForURL(/replay=M05/),p.locator('.replays.side button').nth(4).click()]);console.log('dev ok',p.url())
}catch(e){code=1;console.log('FAIL',e.message.slice(0,400))}finally{await b.close();await s.close();process.exit(code)}
