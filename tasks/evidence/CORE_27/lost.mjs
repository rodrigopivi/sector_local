// What does the player see after the graphics device is lost?
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve','qa-output/CORE_27/dist','qa-output/CORE_27/x','8597']);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),c=await b.newContext({...devices['iPhone 14 landscape']}),p=await c.newPage();p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.type(),m.text().slice(0,200)))
await p.addInitScript(()=>{const a=GPUAdapter.prototype.requestDevice;window.__n=0;GPUAdapter.prototype.requestDevice=async function(...x){window.__n++;return window.__d=await a.apply(this,x)}})
await p.goto('http://127.0.0.1:8597/?play&quality=low&t=play');await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(4000)
const turn=()=>p.evaluate(()=>{window.__a??=0;window.__a+=1.5;const a=window.__a;window.__frame=c=>{c.position.set(0,2,30);c.lookAt(Math.sin(a)*20,1.6,30-Math.cos(a)*20);c.updateMatrixWorld();return true}})
await turn();await p.waitForTimeout(1500);await p.screenshot({path:'qa-output/CORE_27/lost0.png'})
console.log('devices requested',await p.evaluate(()=>{window.__d.destroy();return window.__n}));await p.waitForTimeout(1500);const from=await p.evaluate(()=>window.__drew);await turn();await p.waitForTimeout(3000);await p.screenshot({path:'qa-output/CORE_27/lost1.png'})
console.log('frames asked for in 3 s after the loss',await p.evaluate(()=>window.__drew)-from,'| status:',await p.evaluate(()=>document.querySelector('footer')?.textContent+' / '+[...document.querySelectorAll('[role=alert],.fallback,dialog[open]')].map(e=>e.textContent).join(' ; ')));await b.close();s.kill()
