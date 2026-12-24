// Same order of visits as gen_34, both renderers at once, with LOAD busy processes. Prints distance and the longest frame of each visit.
import {chromium} from 'playwright-core';import {preview} from 'vite';import {spawn} from 'node:child_process'
const load=Array.from({length:+process.argv[3]||0},()=>spawn('node',['-e','for(;;);']))
const site=await preview({root:process.argv[2],preview:{host:'127.0.0.1',port:0},logLevel:'error'}),base='http://127.0.0.1:'+site.httpServer.address().port+'/'
const one=async mode=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),out=[]
try{for(const q of ['play','','pilot=mercaderes','bad','bad&play']){const c=await b.newContext({viewport:{width:960,height:600}}),p=await c.newPage()
await p.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});window.__t=[];const f=t=>{__t.push(t);requestAnimationFrame(f)};requestAnimationFrame(f)},mode==='gl')
if(q.startsWith('bad'))await p.route('**/pilot/mercaderes/pack.json',r=>r.fulfill({contentType:'application/json',body:'{"schema":99}'}))
await p.goto(base+'?quality=low&walkAudit&'+q.replace('bad','pilot=mercaderes'));await p.waitForFunction(()=>document.querySelector('.walking .walk-toggle')?.dataset.feet||document.querySelector('canvas')?.dataset.residents==='ready'&&!document.body.classList.contains('walking'),null,{timeout:120000})
if(q.startsWith('bad'))await p.locator('.encounter-failure p').first().waitFor({timeout:5000})
if(q){const at=async()=>JSON.parse(await p.locator('.walk-toggle').getAttribute('data-feet'))
const a=await at(),t0=await p.evaluate(()=>performance.now());await p.keyboard.down('w');await p.waitForTimeout(700);await p.keyboard.up('w');const z=await at(),t1=await p.evaluate(()=>performance.now())
out.push(q+' '+Math.hypot(z[0]-a[0],z[2]-a[2]).toFixed(2)+'m/'+await p.evaluate(([a,b])=>{const t=__t;return Math.round(Math.max(0,...t.slice(1).map((v,i)=>[v,v-t[i]]).filter(([v,d])=>v>a&&v-d<b).map(x=>x[1])))},[t0,t1])+'ms')}
await c.close()}}finally{await b.close()}
return mode+': '+out.join(', ')}
try{for(const l of await Promise.all(['gl','gpu'].map(one)))console.log(l)}finally{load.forEach(p=>p.kill());await site.close()}
