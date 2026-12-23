// The carving with its picture, and with the picture blocked. Prints errors, material and picture size.
//   node tasks/evidence/DCC_17/load.mjs DIST [webgl]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,gl]=process.argv.slice(2)
for(const block of [false,true]){
  const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/DCC_17/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
  const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
  try{
    const p=await b.newPage({viewport:{width:844,height:390}}),said=[]
    p.on('pageerror',e=>said.push('PAGE '+e.message));p.on('console',m=>['error','warning'].includes(m.type())&&said.push(m.text().slice(0,120)))
    if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    if(block)await p.route('**/relief*',r=>r.abort())
    await p.goto(`http://127.0.0.1:${port}/?play&quality=low`);await p.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:80000});await p.waitForTimeout(3000)
    console.log(gl??'webgpu',block?'blocked':'loaded',await p.evaluate(()=>{
      const all=[];window.__game.scene.traverse(m=>m.name==='Talla de La Compañía'&&all.push(m))
      return JSON.stringify({pieces:all.length,carved:all[0].material!==all[0].parent.material,triangles:all[0].geometry.getAttribute('position').count/3})
    }),said.length?said.join(' | '):'no errors')
  }finally{await b.close();server.kill()}
}
