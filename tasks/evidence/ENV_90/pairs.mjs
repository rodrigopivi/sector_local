//   node tasks/evidence/ENV_90/pairs.mjs DIST OUT [night] [webgl] name=x,y,z,a,b,c ...   two pictures 3 cm apart for each place
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync} from 'node:fs'
const [dist,out,...rest]=process.argv.slice(2),places=rest.filter(a=>a.includes('=')),night=rest.includes('night'),webgl=rest.includes('webgl');mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ENV_90/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:960,height:540}});if(webgl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));await p.goto(`http://127.0.0.1:${port}/?play&quality=high&sectors=off`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
if(night){await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(9000)}
await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await p.waitForTimeout(4000)
await p.evaluate(()=>__game.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas/.test(o.name))o.layers.mask=0}))
for(const q of places){const [n,v]=q.split('='),c=v.split(',').map(Number);for(const [i,d] of [['a',0],['b',.03]]){await p.evaluate(([c,d])=>{window.__frame=q=>{q.position.set(c[0]+d,c[1]+d/3,c[2]+d);q.lookAt(c[3],c[4],c[5]);q.updateMatrixWorld();return true}},[c,d]);await p.waitForTimeout(400);await p.screenshot({path:`${out}/${n}-${i}.jpg`,type:'jpeg',quality:85})}}
}finally{await b.close();server.kill()}
