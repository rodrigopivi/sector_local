// Triangles, draws and vertex bytes of Calle Santa Catalina, with the old boxes and with the model.
//   node tasks/evidence/DCC_19/count.mjs qa-output/DCC_19/dist
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
const dist=process.argv[2],port=9700+Math.floor(Math.random()*200),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/DCC_19/count',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  for(const gl of [false,true])for(const old of [true,false]){
    const page=await browser.newPage({viewport:{width:960,height:540}}),bad=[]
    page.on('pageerror',e=>bad.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/404/.test(m.text()))bad.push(m.text().slice(0,160))})
    if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.goto(`http://127.0.0.1:${port}/?play&quality=high${old?'&convent=old':''}`)
    await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
    const all=await page.evaluate(()=>{
      const rows=[];window.__game.scene.traverse(o=>{if(o.name==='Calle Santa Catalina'&&o.isGroup)o.traverse(m=>{if(!m.isMesh)return
        const g=m.geometry,arrays=[...Object.values(g.attributes),...(g.index?[g.index]:[])]
        rows.push([m.name,(g.index?.count??g.attributes.position.count)/3*(m.count??1),arrays.reduce((s,a)=>s+(a.array?.byteLength??a.data.array.byteLength),0)])})})
      return rows
    })
    console.log(gl?'WebGL 2':'WebGPU',old?'old':'new',{draws:all.length,triangles:all.reduce((s,r)=>s+r[1],0),bytes:all.reduce((s,r)=>s+r[2],0)},JSON.stringify(all.filter(r=>/Monasterio/.test(r[0]))),bad)
    await page.close()
  }
}finally{await browser.close();server.kill()}
