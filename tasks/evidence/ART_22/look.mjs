// Close views of people talking, on a build with test hooks
// (node tasks/evidence/CORE_25/phone.mjs build DIST). Run from the project root:
//   node tasks/evidence/ART_22/look.mjs DIST OUT [webgl] [night] [rain] [reduced] [people=42,43,54]
//     [until=80:goodbye] [views=front,side,quarter,person0,person0q,person0s] [n=4] [gap=900] [lead=500]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync} from 'node:fs'
const [dist,out,...fl]=process.argv.slice(2),arg=n=>fl.find(f=>f.startsWith(n+'='))?.slice(n.length+1)
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
 const p=await b.newPage({viewport:{width:900,height:640}});const err=new Set();p.on('pageerror',e=>err.add('PAGE '+e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))err.add(m.text().slice(0,200))})
 if(fl.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 if(fl.includes('reduced'))await p.emulateMedia({reducedMotion:'reduce'})
 await p.goto(`http://127.0.0.1:${port}/?play&quality=high${fl.includes('jerusalen')?'&jerusalen':''}`);await p.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:90000})
 if(fl.includes('night'))await p.getByText('Noche',{exact:true}).first().click()
 if(fl.includes('rain')){await p.getByText('Lluvia',{exact:true}).first().click({timeout:90000})}
 if(arg('until'))await p.waitForFunction(u=>{const [id,phase]=u.split(':');return __game.residents.people[+id].talk?.phase===phase},arg('until'),{timeout:110000,polling:100})
 await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await p.waitForTimeout(3000)
 console.log(await p.evaluate(()=>JSON.stringify({backend:__game.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',talking:__game.residents.talking.map(g=>[g.spot,g.members.join()])})))
 const ids=(arg('people')??'42,43,54').split(',').map(Number),views=(arg('views')??'front,side').split(','),n=+(arg('n')??4),gap=+(arg('gap')??900)
 for(const v of views){
  await p.evaluate(([ids,v])=>{window.__frame=c=>{const R=__game.residents,P=ids.map(i=>R.people[i]);let x=0,z=0,y=0;for(const q of P){x+=q.x/P.length;z+=q.z/P.length;y+=q.y/P.length}
   const q=P[0],yaw=(()=>{if(v.startsWith('person')){const k=P[+v[6]];x=k.x;z=k.z;y=k.y;return k.yaw+(v.endsWith('s')?1.45:v.endsWith('q')?.55:0)}
     const m=window.__base??=q.yaw;return m+({front:Math.PI/2,back:-Math.PI/2,side:Math.PI,other:0,quarter:2.4})[v]})()
   const d=v.startsWith('person')?2.1:3.1;c.position.set(x-Math.sin(yaw)*d,y+1.35,z-Math.cos(yaw)*d);c.lookAt(x,y+(v.startsWith('person')?.95:.95),z);c.updateMatrixWorld();R.update(1e-4,__game.walk.feet,c);return true}},[ids,v])
  await p.waitForTimeout(+(arg('lead')??500))
  for(let k=0;k<n;k++){await p.waitForTimeout(gap);await p.screenshot({path:`${out}/${v}-${k}.jpg`,type:'jpeg',quality:88});}
 }
 console.log([...err].join('\n')||'no console errors')
}finally{await b.close();server.kill()}
