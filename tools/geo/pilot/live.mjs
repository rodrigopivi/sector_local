// Rain with residents, what the default game downloads, and what is saved.
//   node tools/geo/pilot/live.mjs DIST OUT
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const [dist,out]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  for(const query of ['','&north=control','&north=study','&campaign&north=study','&pilot=hybrid&north=study']){
    const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage(),files=[],errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',async r=>{if(/\.js$/.test(new URL(r.url()).pathname))files.push(r.text().then(t=>/geo\.north/.test(t),()=>false))})
    const start=Date.now()
    await page.goto(`http://127.0.0.1:${port}/?play&quality=high${query}`)
    await page.waitForFunction(()=>window.__game,null,{timeout:80000,polling:50})
    const ready=Date.now()-start
    await page.waitForTimeout(1500)
    const state=await page.evaluate(()=>{let bytes=0,seen=new Set();__game.scene.traverse(m=>{if(m.geometry&&!seen.has(m.geometry)){seen.add(m.geometry);for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)])bytes+=a?.array?.byteLength??0}})
      return {north:document.body.dataset.north??null,saved:Object.keys(localStorage).sort(),geometryMB:+(bytes/1e6).toFixed(1),feet:__game.walk.feet&&[__game.walk.feet.x,__game.walk.feet.z]}})
    console.log((query||'default').padEnd(26),'pilot code loaded',(await Promise.all(files)).some(Boolean),'ready',ready,'ms',JSON.stringify(state),errors.length?errors:'')
    if(query==='&north=study'){
      await page.getByText('Tarde',{exact:true}).first().click();await page.waitForTimeout(1500)
      await page.getByText('Lluvia',{exact:true}).first().click();await page.waitForTimeout(9000)
      await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
      for(const [name,v] of Object.entries({rain:[34,-186.5,2,-190],follow:null})){
        await page.evaluate(v=>{window.__frame=v?c=>{c.position.set(v[0],1.95,v[1]);c.lookAt(v[2],2.4,v[3]);c.updateMatrixWorld();return true}:undefined},v)
        await page.waitForTimeout(2000);await page.screenshot({path:`${out}/${name}.png`})
      }
    }
    await context.close()
  }
}finally{await browser.close();server.kill()}
