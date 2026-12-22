// An ordinary start with no input: when does he come into view and wave?
//   node tasks/evidence/GEN_52/arrive.mjs OUT [gpu|gl]
import {chromium} from 'playwright-core';import {createServer} from 'vite';import {mkdirSync} from 'node:fs'
const [out,mode='gpu']=process.argv.slice(2);mkdirSync(out,{recursive:true})
const s=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:'qa-output/GEN_52/cache-'+mode,logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),p=await b.newPage({viewport:{width:1100,height:700}}),r={mode,errors:[]}
p.on('pageerror',e=>r.errors.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))r.errors.push(m.text().slice(0,200))})
if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
try{
  await p.goto(s.resolvedUrls.local[0]+'?play');const t0=Date.now(),t=()=>+((Date.now()-t0)/1000).toFixed(1),shot=n=>p.screenshot({path:`${out}/${n}-${mode}.png`})
  await p.waitForFunction(()=>window.__visitor?.shown,null,{timeout:40000});r.enters=t()
  await p.waitForFunction(()=>window.__visitor.actor.mesh.visible,null,{timeout:40000});r.inView=t();await p.waitForTimeout(1200);await shot('comes')
  await p.waitForFunction(()=>window.__visitor.visitor.state.doing==='greet',null,{timeout:40000});r.greets=t()
  await p.waitForTimeout(4500);await shot("waves")
}catch(e){r.errors.push(e.message)}
console.log(JSON.stringify(r));await b.close();await s.close()
