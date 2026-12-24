// Time from the rain button to the first drops and to wet ground.
//   node tasks/evidence/CORE_37/rain.mjs DIST "" [high|low] [gpu|webgl] [x,z,y]
// DIST comes from: node tasks/evidence/CORE_25/phone.mjs build DIST
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,extra='']=process.argv.slice(2),[quality='high',backend='gpu',where='0,35']=process.argv.slice(4),port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_37/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('PAGE',e.message));if(backend==='webgl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=${quality}${extra}`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:40000});await p.waitForTimeout(5000)
await p.evaluate(()=>{const g=window.__game;window.__R={};const add=(n,f)=>{window.__R[n]??=f};let t0,last;document.addEventListener('click',()=>{t0=performance.now()},true)
 let longest=0;const tick=()=>{const now=performance.now();if(t0){if(last)longest=Math.max(longest,now-last);last=now
  g.scene.traverse(o=>{if(o.isLineSegments&&o.geometry.attributes.drop){add('drops exist',now-t0);if(o.visible)add('drops visible',now-t0);const s=g.scene;s.traverse(m=>{if(m.material&&m.material!==o.material&&!window.__D.has(m.material)&&m.material.isMeshStandardNodeMaterial)add('ground wet',now-t0)})}})
  window.__R.longest=longest}requestAnimationFrame(tick)};tick()})
await p.evaluate(([x,z,y=0])=>{const g=window.__game;if(x!==0){let c0;window.__frame=c=>{c.position.set(x,y+1.7,z);c.lookAt(x+10,y+2,z);c.updateMatrixWorld();return true}}},where.split(',').map(Number));await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(2500);await p.evaluate(()=>{window.__R={};window.__D=new Set();window.__game.scene.traverse(o=>o.material&&window.__D.add(o.material))});await p.getByText('Lluvia',{exact:true}).first().click({timeout:20000});await p.waitForFunction(()=>window.__R['drops visible'],null,{timeout:40000});await p.waitForFunction(()=>window.__R['ground wet'],null,{timeout:30000}).catch(()=>{});await p.waitForTimeout(1500);console.log(await p.evaluate(()=>{let n=0;window.__game.scene.traverse(o=>{if(o.isLineSegments&&o.geometry.attributes.drop)n=o.geometry.attributes.position.count/2});return n+' drops in the buffer'}))
console.log(quality,backend,where,JSON.stringify(await p.evaluate(()=>Object.fromEntries(Object.entries(window.__R).map(([k,v])=>[k,Math.round(v)])))))
}finally{await b.close();server.kill()}
