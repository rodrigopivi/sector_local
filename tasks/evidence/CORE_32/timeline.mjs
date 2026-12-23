// CORE_32: frame cost every quarter second from the moment play starts.
// node tasks/evidence/CORE_32/timeline.mjs [webgl|default] [ride|late|foot] [pages] [timed|still] [root]
// AQP_SLOW=1.8 makes the main thread that many times slower, like a busy machine.
//   timed  also times what the residents decide, path searches included
//   still  the residents decide nothing, so they never look for a path
//   Several, such as ride,foot, take turns page by page.
//   ride  the order of the old test: ride at once, get off, walk
//   late  the same after 12 s on foot
//   foot  never rides: runs along the same walk at the same moments
import { createServer as listen } from 'node:net'
import { loadavg } from 'node:os'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const [kind='webgl',orders='ride',pages='1',residents='timed',other]=process.argv.slice(2)
const root=(other?pathToFileURL(other+'/'):new URL('../../../',import.meta.url)).pathname
const port=await new Promise(done=>{const s=listen().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>done(port))})})
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(let n=0;n<+pages;n++){
    const list=orders.split(','),order=list[n%list.length]
    const page=await (await browser.newContext({viewport:{width:960,height:540}})).newPage()
    page.on('pageerror',e=>console.log('# error',e.message))
    if(kind==='webgl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.route('**/src/residents/visitor.ts*',async route=>{
      const response=await route.fetch(),body=await response.text(),call=/^(\s*)decide\(dt, ?player, ?others\);?$/m
      if(!call.test(body))throw Error('The call to decide() has changed')
      await route.fulfill({response,body:body.replace(call,residents==='still'?'':
        ';{const t=performance.now();decide(dt,player,others);const v=performance.now()-t;window.__decide=(window.__decide??0)+v;window.__worst=Math.max(window.__worst??0,v)}')})
    })
    await page.goto(`http://127.0.0.1:${port}/?play&walkAudit`)
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
    await page.evaluate(()=>{
      const d=window.__aqpDebug,t0=performance.now();window.__rows=[];window.__phase='start';let k=0
      d.setPerf(true)
      // Frames that redraw the sun's shadow maps draw more than twice the calls of one that keeps them.
      window.__frames={}
      const tick=()=>{
        const now=d.perf(),f=window.__frames[window.__phase]??={frames:0,redrawn:0,triangles:0}
        f.frames++;f.triangles+=now.triangles;if(now.drawCalls>250)f.redrawn++
        if(++k%15===0){const p=d.perf(),b=d.bikeState(),f=d.state().player
          window.__rows.push([(performance.now()-t0)/1000,window.__phase,p.cpuMeanMs,p.drawCalls,b?.speed??0,f?.x??0,(window.__decide??0)/15,window.__worst??0]);window.__decide=window.__worst=0;d.setPerf(false);d.setPerf(true)}
        requestAnimationFrame(tick)}
      requestAnimationFrame(tick)
    })
    const api=(fn,arg)=>page.evaluate(([fn,arg])=>window.__aqpDebug[fn](arg),[fn,arg])
    const phase=p=>page.evaluate(p=>{window.__phase=p},p)
    const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
    const wait=ms=>page.waitForTimeout(ms)
    const heading=(above,limit)=>page.waitForFunction(([above,limit])=>{const y=window.__aqpDebug.bikeState().yaw;return above?y>limit:y<limit},[above,limit],{timeout:8000,polling:'raf'})
    if(process.env.AQP_SLOW)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:+process.env.AQP_SLOW})
    await api('go','bici')
    if(order==='late'){
      await phase('foot first')
      for(let i=0;i<6;i++){await down('KeyA');await wait(1000);await up('KeyA');await down('KeyD');await wait(1000);await up('KeyD')}
      await api('go','bici')
    }
    if(order==='foot'){
      await phase('foot, ride time');await down('ShiftLeft')
      for(let i=0;i<4;i++){await down('KeyA');await wait(1000);await up('KeyA');await down('KeyD');await wait(1000);await up('KeyD')}
      await up('ShiftLeft')
    }else{
      await phase('mount');await api('mount')
      await page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:8000})
      await phase('swerve');await down('KeyW')
      await down('KeyA');await heading(true,2.6);await up('KeyA')
      await down('KeyD');await heading(false,1.85);await up('KeyD')
      await phase('RIDE');await wait(2200)
      await phase('brake');await up('KeyW');await down('KeyS')
      await page.waitForFunction(()=>{const b=window.__aqpDebug.bikeState();if(b&&Math.abs(b.speed)<.5)window.__aqpDebug.dismount();return !b},null,{timeout:9000,polling:'raf'})
      await up('KeyS')
    }
    await down('KeyW');await wait(300);await phase('WALK');await wait(2200);await up('KeyW')
    await phase('stand');await wait(3000)
    const rows=await page.evaluate(()=>window.__rows)
    console.log(`# page ${n} ${kind} ${order} load ${loadavg().map(v=>v.toFixed(1)).join(' ')}`)
    let last
    for(const r of rows){
      if(r[1]!==last){process.stdout.write((last?'\n':'')+`${r[0].toFixed(1).padStart(5)}s ${r[1].padEnd(15)} x ${r[5].toFixed(0)} draws ${r[3]} cpu`);last=r[1]}
      process.stdout.write(' '+r[2].toFixed(1)+(r[6]>.15?`(${r[6].toFixed(1)})`:''))
    }
    console.log('')
    const mean=(p,k=2)=>{const a=rows.filter(r=>r[1]===p).map(r=>r[k]);return a.length?a.reduce((x,y)=>x+y)/a.length:NaN}
    const between=(a,b,k=2)=>{const r=order==='foot'?rows.filter(r=>r[0]>=a && r[0]<b).map(r=>r[k]):[];return r.reduce((x,y)=>x+y,0)/r.length}
    for(const [k,f] of Object.entries(await page.evaluate(()=>window.__frames)))
      if(/RIDE|WALK|foot|stand/.test(k))console.log(`shadows ${k}: redrawn in ${f.redrawn} of ${f.frames} frames, ${(f.triangles/f.frames/1e6).toFixed(2)} million triangles a frame`)
    console.log(`RESULT ${kind} ${order} RIDE ${mean('RIDE').toFixed(2)} foot-at-ride-time ${between(2.6,4.8).toFixed(2)} WALK ${mean('WALK').toFixed(2)} | residents deciding: RIDE ${(order==='foot'?between(2.6,4.8,6):mean('RIDE',6)).toFixed(2)} WALK ${mean('WALK',6).toFixed(2)} worst frame ${Math.max(...rows.map(r=>r[7])).toFixed(1)} | ${residents}`)
    await page.context().close()
  }
}finally{await browser.close();await server.close()}
