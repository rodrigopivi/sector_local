// Frame times around the start of the rain, and pictures. PHONE=1
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const touch=!!process.env.PHONE,n=touch?'phone':'desktop',s=await preview({logLevel:'error',build:{outDir:'qa-output/dist-h'},preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']}),errors=[]
const c=await b.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});if(touch)await c.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
const {cityId,version,seed}=data,m=data.missions[0]
await c.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:[{id:m.id,clean:true,pressure:0,evidence:m.stages.map(q=>q.events[0])}]})])
const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>errors.push(e.message));p.on('console',q=>{if(q.type()==='error'||q.type()==='warning')console.log(q.text().slice(0,200))})
const asked=[];p.on('request',r=>{if(/rain/i.test(r.url()))asked.push(r.url().split('/').pop())})
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?campaign=opening&walkAudit&quality=${touch?'low':'high'}`)
await p.waitForSelector('.takedown[data-state=offer] .accept:enabled');await p.waitForTimeout(2500)
const seen=()=>p.evaluate(()=>['.lighting','.weather'].map(q=>{const r=document.querySelector(q);return q+' '+getComputedStyle(r).display+(r.hidden?' hidden':'')}).join(', '))
console.log(n,'rain files before',asked.length,'| menu',await seen())
await p.keyboard.press('Backquote');console.log('after key:',await seen());await p.screenshot({path:`qa-output/play/${n}-menu.jpg`,type:'jpeg'});await p.keyboard.press('Backquote');console.log('again:',await seen())
await p.evaluate(()=>{const f=window.__f=[];let l=performance.now();const t=n=>{f.push([n,n-l]);l=n;requestAnimationFrame(t)};requestAnimationFrame(t)})
const span=(a,z)=>p.evaluate(([a,z])=>{const f=window.__f.filter(q=>q[0]>=a&&q[0]<z).map(q=>q[1]).sort((x,y)=>x-y);return 'median '+f[f.length>>1].toFixed(1)+' p95 '+f[Math.floor(f.length*.95)].toFixed(1)+' worst '+f.slice(-3).map(v=>v.toFixed(0)).join()},[a,z])
const now=()=>p.evaluate(()=>performance.now()),t0=await now();await p.waitForTimeout(3000);const t1=await now()
if(touch)await p.locator('.takedown .accept').tap();else await p.keyboard.press('e')
const drops=()=>p.evaluate(()=>!!window.__game.scene.getObjectByName('Lluvia')?.visible)
let began;for(let k=0;k<40&&!began;k++){if(await drops())began=await now()-t1;else await p.waitForTimeout(100)}
console.log('rain visible after',began?.toFixed(0),'ms')
for(const k of [1,2,3,4]){await p.waitForTimeout(1500);await p.screenshot({path:`qa-output/play/${n}-rain${k}.jpg`,type:'jpeg',quality:85})}
const t2=await now();await p.waitForTimeout(4000);const t3=await now()
console.log('dry  ',await span(t0,t1));console.log('start',await span(t1,t2));console.log('rain ',await span(t2,t3))
if(touch)await p.locator('.takedown .decline').tap();else await p.keyboard.press('q')
await p.waitForTimeout(6500);console.log('after leaving, rain:',await drops());await p.screenshot({path:`qa-output/play/${n}-after.jpg`,type:'jpeg',quality:85})
console.log('errors',errors);await b.close();await s.close();process.exit()
