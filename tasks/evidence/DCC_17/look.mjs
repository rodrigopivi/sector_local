import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
// node tasks/evidence/GEO_12/look.mjs DIST OUT [night] [rain] [webgl]   (rain needs night)
const [dist,out,...flags]=process.argv.slice(2),gl=flags.includes('webgl')
const V=JSON.parse(readFileSync(new URL("views.json",import.meta.url)))
mkdirSync(out,{recursive:true});const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('PAGE',e.message));const seen={};p.on('console',m=>{if(['error','warning'].includes(m.type())){const t=m.text().slice(0,200);if(!seen[t]){seen[t]=1;console.log('LOG',t)}}})
if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=high`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
if(flags.includes('sunset'))await p.getByText('Ocaso',{exact:true}).first().click()
if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click()
if(flags.includes('rain')){await p.getByText('Lluvia',{exact:true}).first().click({timeout:90000});await p.waitForTimeout(8000)}
console.log('backend',await p.evaluate(()=>window.__game.renderer?.backend?.constructor?.name??document.querySelector('canvas').dataset.backend??'?'))
await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await p.waitForTimeout(5000)
for(const [k,v] of Object.entries(V)){await p.evaluate(v=>{window.__frame=c=>{c.position.set(v[0],v[4],v[1]);c.lookAt(v[2],v[4]>9?0:v[4]+.9,v[3]);c.updateMatrixWorld();return true}},v);await p.waitForTimeout(1300);await p.screenshot({path:`${out}/${k}.jpg`,quality:80,type:'jpeg'})}
}finally{await b.close();server.kill()}
