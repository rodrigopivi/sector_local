// Takes the places of places.mjs from one build with the test hook.
//   node tasks/evidence/ENV_89/shots.mjs DIST OUT [only=01,02] [night] [webgl]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync} from 'node:fs'
import {places} from './places.mjs'
const [dist,out,...flags]=process.argv.slice(2),only=flags.find(f=>f.startsWith('only='))?.slice(5).split(',')
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ENV_89/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('PAGE',e.message))
if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=high&sectors=off`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
if(flags.includes('night')){await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(9000)}
console.log(out,await p.evaluate(()=>'gpu' in navigator&&navigator.gpu?'WebGPU offered':'WebGL 2 only'))
await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await p.waitForTimeout(4000)
await p.evaluate(()=>__game.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas/.test(o.name))o.layers.mask=0}))
for(const [k,[x,y,z,a,c,d]] of Object.entries(places)){if(only&&!only.some(o=>k.startsWith(o)))continue
 await p.evaluate(([x,y,z,a,c,d])=>{window.__frame=q=>{q.position.set(x,y,z);q.lookAt(a,c,d);q.updateMatrixWorld();return true}},[x,y,z,a,c,d]);await p.waitForTimeout(450)
 await p.screenshot({path:`${out}/${k}.jpg`,type:'jpeg',quality:82})}
}finally{await b.close();server.kill()}
