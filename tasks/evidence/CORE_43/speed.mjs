// Frames per second of the game loop without a limit, Retina size, high quality. Versions take turns.
//   node tasks/evidence/CORE_43/speed.mjs ROUNDS NAME=DIST[?query] ...
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process'
const [rounds,...list]=process.argv.slice(2),spots=[[-120,54,-70,52],[20,-20,6,-72],[187,-110,188,-160]],got={}
for(let r=0;r<+rounds;r++)for(const item of list){const [,name,dist,q='']=item.match(/^([^=]+)=([^?]+)\??(.*)$/),port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_43/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--disable-frame-rate-limit','--disable-gpu-vsync']})
 try{const p=await (await b.newContext({viewport:{width:+(process.env.W??1440),height:+(process.env.H??900)},deviceScaleFactor:2})).newPage();await p.goto(`http://127.0.0.1:${port}/?play&quality=high&${q}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(2500)
  const v=await p.evaluate(async spots=>{const g=__game,out=[];for(const [x,z,X,Z] of spots){let n=0;window.__frame=k=>{n++;Object.assign(g.walk.feet,{x,z});k.position.set(x,2.1,z);k.lookAt(X,3.4,Z);k.updateMatrixWorld();return true};await new Promise(r=>setTimeout(r,1500));await g.renderer.backend.device.queue.onSubmittedWorkDone();n=0;const a=performance.now();await new Promise(r=>setTimeout(r,2000));await g.renderer.backend.device.queue.onSubmittedWorkDone();out.push(1000*n/(performance.now()-a))}return out},spots)
  ;(got[name]??=[]).push(v)}finally{await b.close();server.kill()}}
for(const [n,v] of Object.entries(got))console.log(n.padEnd(14),['Bolognesi','plaza','Jerusalén'].map((s,i)=>s+' '+v.map(k=>k[i].toFixed(0)).join(', ')+' fps').join(' | '))
