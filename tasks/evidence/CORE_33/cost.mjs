// Frame time, start time and geometry of the map with the new places off, on, on
// and off again. Two equal runs show the noise. Run alone:
//   node tasks/evidence/CORE_33/cost.mjs DIST phone|desktop [webgl]
import {chromium,devices} from 'playwright-core'
import {spawn} from 'node:child_process'
const [dist,kind,gl]=process.argv.slice(2),phone=kind==='phone'
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_33/reports',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const places={plaza:[20,-20,0,-60],mercaderes:[150,-65,186,-70],'mercaderes corner':[186,-66,188,-120],'moral east':[74,-184.5,150,-186],'in jerusalen':[186.2,-92,187.5,-150],'jerusalen corner':[186,-172,150,-186],'cafe door':[10.5,-120,10.5,-125],'moral west':[-20,-186.5,16,-191],zela:[-10,-430,-32,-425]}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']}),runs=[]
try{
  for(const open of [false,true,true,false]){
    const context=await browser.newContext(phone?devices['iPhone 14 landscape']:{viewport:{width:1440,height:900}}),page=await context.newPage()
    page.on('pageerror',e=>console.log('PAGE',e.message))
    if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    const began=Date.now()
    await page.goto(`http://127.0.0.1:${port}/?play&quality=${phone?'low':'high'}${open?'':'&jerusalen=off&interiors=off&north=off'}`)
    await page.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:80000,polling:50})
    const start=Date.now()-began
    await page.waitForTimeout(2500)
    runs.push({open,start,...await page.evaluate(async places=>{
      const g=window.__game,B=g.renderer.backend,px=new Uint8Array(4),real=g.lighting.render,rows={}
      for(const [name,v] of Object.entries(places)){
        window.__frame=c=>{c.position.set(v[0],1.95,v[1]);c.lookAt(v[2],2.6,v[3]);c.updateMatrixWorld();return true}
        await new Promise(q=>setTimeout(q,700))
        g.lighting.render=()=>{};const t=[];let draws=0,triangles=0
        for(let i=0;i<70;i++){
          await new Promise(requestAnimationFrame)
          const s=performance.now();real(true)
          draws=g.renderer.info.render.drawCalls;triangles=g.renderer.info.render.triangles
          if(B.gl)B.gl.readPixels(0,0,1,1,B.gl.RGBA,B.gl.UNSIGNED_BYTE,px);else await B.device.queue.onSubmittedWorkDone()
          if(i>9)t.push(performance.now()-s)
        }
        g.lighting.render=real;t.sort((a,b)=>a-b)
        rows[name]={p50:t[30],p95:t[56],draws,triangles}
      }
      let bytes=0;const seen=new Set()
      g.scene.traverse(m=>{if(m.geometry)for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)]){const b=a?.data??a;if(b?.array&&!seen.has(b)){seen.add(b);bytes+=b.array.byteLength}}})
      return {rows,mb:bytes/1048576,webgpu:!!B.isWebGPUBackend}
    },places)})
    await context.close()
  }
  const [a,b,c,d]=runs,mean=(x,y)=>(x+y)/2,pc=(x,y)=>+(100*(x/y-1)).toFixed(1),table={}
  for(const n of Object.keys(places)){
    const [A,B,C,D]=[a,b,c,d].map(r=>r.rows[n])
    table[n]={'closed p50 ms':+mean(A.p50,D.p50).toFixed(2),'open p50 ms':+mean(B.p50,C.p50).toFixed(2),'closed noise %':pc(D.p50,A.p50),'open noise %':pc(C.p50,B.p50),
      'closed p95':+mean(A.p95,D.p95).toFixed(2),'open p95':+mean(B.p95,C.p95).toFixed(2),draws:A.draws+' / '+B.draws,triangles:A.triangles+' / '+B.triangles}
  }
  console.log('start ms off/on/on/off',runs.map(r=>r.start).join(' '))
  console.log(kind,a.webgpu?'WebGPU':'WebGL 2','geometry MB closed/open',a.mb.toFixed(1),b.mb.toFixed(1));console.table(table)
}finally{await browser.close();server.kill()}
