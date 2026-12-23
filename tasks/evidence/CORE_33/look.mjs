import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync} from 'node:fs'
const out='qa-output/CORE_33/v',port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve','qa-output/CORE_33/dist',out,String(port)]);mkdirSync(out,{recursive:true});await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
const V={cafe:[10.5,-120,10.5,-125],cafein:[10.5,-126.6,10.4,-131],jeru:[186,-86,187.5,-150],moral:[180,-184.8,100,-185],north:[-20,-186.5,16,-191],zela:[-10,-430,-32,-425]}
const open=async(name,q,gl)=>{const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log(name,'PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(name,m.text().slice(0,160)));if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));await p.goto(`http://127.0.0.1:${port}/${q}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:120000});await p.waitForTimeout(2500);console.log(name,await p.evaluate(()=>JSON.stringify([document.querySelector('canvas').dataset.backend,window.__game.residents.people.length,window.__game.walk.feet??null,document.body.dataset.north,document.body.dataset.interiors])));return p}
try{
 const a=await open('play','?play&quality=high');await a.screenshot({path:out+'/start.jpg',type:'jpeg',quality:80})
 await a.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
 for(const [k,v] of Object.entries(V)){await a.evaluate(v=>{window.__frame=c=>{c.position.set(v[0],1.9,v[1]);c.lookAt(v[2],2.4,v[3]);c.updateMatrixWorld();return true}},v);await a.waitForTimeout(1200);await a.screenshot({path:`${out}/${k}.jpg`,type:'jpeg',quality:80})}
 await a.close()
 const c=await open('campaign','?campaign=opening&quality=high');await c.screenshot({path:out+'/story.jpg',type:'jpeg',quality:80});await c.close()
 const t=await open('tour','?quality=high',true);await t.screenshot({path:out+'/tour.jpg',type:'jpeg',quality:80});await t.close()
}finally{await b.close();server.kill()}
