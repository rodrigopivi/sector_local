// Memory in the page and on the card, and time to be ready. Phone settings.
//   node tasks/evidence/CORE_40/mem.mjs DIST [webgl]
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_40/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--js-flags=--expose-gc']})
try{for(const q of ['&parts=baked','','&parts=baked',''])
{const p=await (await b.newContext(devices['iPhone 14 landscape'])).newPage(),c=await p.context().newCDPSession(p);p.on('pageerror',e=>console.log('PAGE',e.message));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
const t0=Date.now();await p.goto(`http://127.0.0.1:${port}/?play&quality=low${q}`);await p.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:80000});const ready=(Date.now()-t0)/1000;await p.waitForTimeout(4000)
await c.send('HeapProfiler.collectGarbage');const h=await c.send('Runtime.getHeapUsage')
const r=await p.evaluate(()=>{const g=window.__game,at=g.renderer._attributes,seen=new Set(),streets={},all=[0,0]
 const visit=(o,street)=>{if(/^Calle (Jerusalén|General Morán|Puente Grau|Puente Grau oeste|Simón Bolívar)$/.test(o.name))street=o.name
  if(o.geometry)for(let a of [o.geometry.index,...Object.values(o.geometry.attributes)]){a=a?.data??a;if(!a?.array||seen.has(a))continue;seen.add(a);const m=a.array.byteLength/1e6,on=at.has(a)?m:0;all[0]+=m;all[1]+=on;if(street){streets[street]??=[0,0];streets[street][0]+=m;streets[street][1]+=on}}
  for(const x of o.children)visit(x,street)}
 visit(g.scene,'');const f=v=>v.map(x=>x.toFixed(1)).join(' / ');return {all:f(all),streets:Object.entries(streets).map(([k,v])=>k+' '+f(v)).join(' | '),gpu:!!g.renderer.backend.isWebGPUBackend}})
console.log(q||'shared',r.gpu?'WebGPU':'WebGL 2','ready',ready.toFixed(1)+' s | page: heap',(h.usedSize/1e6).toFixed(0),'arrays',((h.backingStorageSize??0)/1e6).toFixed(0),'MB | geometry in page / on card',r.all,'|',r.streets);await p.close()}
}finally{await b.close();server.kill()}
