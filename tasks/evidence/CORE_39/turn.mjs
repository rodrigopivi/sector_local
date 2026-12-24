// Stands in five places, lets pieces go, turns round and back. Longest frames, kept against released.
//   node tasks/evidence/CORE_39/turn.mjs DIST off|MB [webgl]
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,budget,gl]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_39/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await (await b.newContext(devices['iPhone 14 landscape'])).newPage(),bad=new Set();p.on('pageerror',e=>bad.add(e.message));p.on('console',m=>['error','warning'].includes(m.type())&&bad.add(m.text().slice(0,160)))
if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=low&sectors=${budget}`);await p.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:80000});await p.waitForTimeout(2000)
const r=await p.evaluate(async()=>{const g=window.__game,wait=n=>new Promise(q=>setTimeout(q,n)),out={}
 const spots={square:[0,-10],bolivar:[-176.6,-400],sanFrancisco:[67,-250],sanAgustin:[-178,-68],jerusalen:[187,-184]}
 let a=0,x=0,z=0,last=0,F=[];window.__frame=c=>{const n=performance.now();F.push(n-last);last=n;Object.assign(g.walk.feet,{x,z});c.position.set(x,1.9,z);c.lookAt(x+Math.sin(a)*9,2.6,z+Math.cos(a)*9);c.updateMatrixWorld();return true}
 for(const [k,[X,Z]] of Object.entries(spots)){x=X;z=Z
  for(a=0;a<6.3;a+=.7)await wait(150)
  a=0;await wait(9500);F=[]
  // Half a turn in half a second, a look, and back.
  for(const side of [1,-1])for(let i=0;i<15;i++){a+=side*Math.PI/15;await wait(33);if(i===14)await wait(700)}
  out[k]=F.map(Math.round).sort((p,q)=>q-p).slice(0,4)}
 const s=Object.values(document.querySelectorAll('[data-sectors]')).map(e=>e.dataset.sectors)[0];return {gpu:!!g.renderer.backend.isWebGPUBackend,out,s:s?.slice(0,100)}})
console.log(budget,r.gpu?'WebGPU':'WebGL 2',JSON.stringify(r.out),r.s??'',[...bad])
}finally{await b.close();server.kill()}
