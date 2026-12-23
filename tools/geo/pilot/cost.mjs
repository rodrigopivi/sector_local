// Time to draw one finished frame with each version in one session. The
// control runs twice, as A and B, to show how far two equal measurements
// differ. Run alone:  node tools/geo/pilot/cost.mjs DIST phone|desktop
import {chromium,devices} from 'playwright-core'
import {spawn} from 'node:child_process'
const [dist,kind]=process.argv.slice(2),phone=kind==='phone'
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/GEO_08/reports',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const places={moral:[-14,-186.5,16,-191],zela:[-10,-430,-32,-425],catalina:[-57,-374,-49,-388]}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']}),rows={}
try{
  for(const gl of [false,true]){
    const context=await browser.newContext(phone?devices['iPhone 14 landscape']:{viewport:{width:1440,height:900}}),page=await context.newPage()
    page.on('pageerror',e=>console.log('PAGE',e.message))
    if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.goto(`http://127.0.0.1:${port}/?play&north=control&quality=${phone?'low':'high'}`)
    await page.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:80000,polling:50})
    await page.waitForTimeout(2500)
    for(const [name,v] of Object.entries(places)){
      const r=await page.evaluate(async v=>{
        const g=window.__game,B=g.renderer.backend,gl=B.gl,px=new Uint8Array(4)
        window.__frame=c=>{c.position.set(v[0],1.95,v[1]);c.lookAt(v[2],3.1,v[3]);c.updateMatrixWorld();return true}
        const swap=to=>{if(document.body.dataset.north!==to)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN'}))}
        for(const to of ['study','control']){swap(to);await new Promise(q=>setTimeout(q,700))}
        const real=g.lighting.render,t={A:[],S:[],B:[]},draws={}
        g.lighting.render=()=>{};await new Promise(q=>setTimeout(q,100))
        for(let round=0;round<6;round++)for(const k of 'ASBBSA'){
          swap(k==='S'?'study':'control')
          for(let i=0;i<20;i++){
            await new Promise(requestAnimationFrame)
            const s=performance.now();real(true)
            if(i===19)draws[k]=[g.renderer.info.render.drawCalls,g.renderer.info.render.triangles]
            if(gl)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);else await B.device.queue.onSubmittedWorkDone()
            if(i>3)t[k].push(performance.now()-s)
          }
        }
        g.lighting.render=real;swap('control')
        const q=(a,p)=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*p)],mean=p=>(q(t.A,p)+q(t.B,p))/2,pc=(a,b)=>+(100*(a/b-1)).toFixed(1)
        return {'today p50 ms':+mean(.5).toFixed(2),'pilot p50 %':pc(q(t.S,.5),mean(.5)),'noise p50 %':pc(q(t.B,.5),q(t.A,.5)),
          'today p95 ms':+mean(.95).toFixed(2),'pilot p95 %':pc(q(t.S,.95),mean(.95)),'noise p95 %':pc(q(t.B,.95),q(t.A,.95)),
          'draws today, pilot':draws.A[0]+', '+draws.S[0],'triangles today, pilot':draws.A[1]+', '+draws.S[1],webgpu:!!B.isWebGPUBackend}
      },v)
      rows[`${kind} ${gl?'WebGL 2':'WebGPU'} ${name}`]=r
    }
    await context.close()
  }
  console.table(rows)
}finally{await browser.close();server.kill()}
