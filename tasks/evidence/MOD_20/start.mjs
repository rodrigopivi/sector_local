// Start-up of two builds, five alternating cold starts each.  node start.mjs BASE NEW [gl]
import {chromium} from 'playwright-core';import {preview} from 'vite'
const [a,n,mode='gpu']=process.argv.slice(2),site=async d=>(await preview({configFile:false,build:{outDir:d},preview:{host:'127.0.0.1',port:0},logLevel:'error'}))
const S={base:await site(a),new:await site(n)},rows={base:[],new:[]}
for(let i=0;i<6;i++)for(const k of i%2?['new','base']:['base','new']){const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']});try{const p=await b.newPage({viewport:{width:1280,height:720}});
 if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.addInitScript(()=>{const f=()=>{if(document.querySelector('canvas')?.dataset.residents==='ready'){window.__crowd=performance.now();return}requestAnimationFrame(f)};requestAnimationFrame(f)})
 await p.goto(`http://127.0.0.1:${S[k].httpServer.address().port}/?play&quality=high`);await p.waitForFunction(()=>window.__crowd&&performance.getEntriesByName('city-ready').length,null,{timeout:90000})
 const r=await p.evaluate(()=>({ready:performance.getEntriesByName('city-ready')[0].startTime,crowd:window.__crowd,backend:document.querySelector('canvas').dataset.backend}));if(i)rows[k].push(r)}finally{await b.close()}}
const med=l=>l.sort((a,b)=>a-b)[2];for(const k of ['base','new'])console.log(mode,k,rows[k][0].backend,'ready',Math.round(med(rows[k].map(r=>r.ready))),'crowd',Math.round(med(rows[k].map(r=>r.crowd))),'all',rows[k].map(r=>Math.round(r.ready)).join(' '))
await S.base.close();await S.new.close();process.exit()
