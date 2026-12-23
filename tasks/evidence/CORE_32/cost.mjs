// CORE_32: what a frame costs riding and on foot, in alternation.
// node tasks/evidence/CORE_32/cost.mjs [webgl|default] [rounds] [extra ms added to each ride frame] [pages] [ms of pedalling before the measured 1.2 s]
import { createServer as listen } from 'node:net'
import { loadavg } from 'node:os'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const [kind='webgl',rounds='5',slow='0',pages='1',lead='0']=process.argv.slice(2)
const root=new URL('../../../',import.meta.url).pathname
const port=await new Promise(done=>{const s=listen().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>done(port))})})
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2}
try{
  for(let n=0;n<+pages;n++){
    const page=await (await browser.newContext({viewport:{width:960,height:540}})).newPage()
    page.on('pageerror',e=>console.log('# error',e.message))
    if(kind==='webgl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    // Busy time inside the measured part of a ride frame: the ride reads the reduced motion setting there.
    await page.addInitScript(extra=>{
      const own=Object.getOwnPropertyDescriptor(MediaQueryList.prototype,'matches').get
      let last
      Object.defineProperty(MediaQueryList.prototype,'matches',{get(){
        const now=document.timeline.currentTime
        if(extra && last!==now && this.media.includes('reduced-motion') && window.__aqpDebug?.bikeState()){
          last=now
          const end=performance.now()+extra;while(performance.now()<end);
        }
        return own.call(this)
      }})
    },+slow)
    await page.goto(`http://127.0.0.1:${port}/?play&walkAudit`)
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
    const api=(fn,arg)=>page.evaluate(([fn,arg])=>window.__aqpDebug[fn](arg),[fn,arg])
    const at=async()=>{const p=(await api('state')).player;return p.x.toFixed(1)+','+p.z.toFixed(1)}
    const measured=async move=>{
      await api('setPerf',false);await api('setPerf',true)
      await move()
      const p=await api('perf');return {cpu:p.cpuMeanMs,p95:p.cpuP95Ms,ms:p.meanMs,draws:p.drawCalls,frames:p.frames,load:loadavg()[0]}
    }
    const hold=async(key,ms)=>{await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key)}
    const foot=()=>measured(async()=>{await hold('KeyW',600);await hold('KeyS',600)})
    await api('go','bici');await api('mount')
    const riding=()=>page.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:8000})
    const heading=(above,limit)=>page.waitForFunction(([above,limit])=>{const y=window.__aqpDebug.bikeState().yaw;return above?y>limit:y<limit},[above,limit],{timeout:8000,polling:'raf'})
    const stop=async()=>{
      await page.keyboard.down('KeyS')
      await page.waitForFunction(()=>window.__aqpDebug.dismount()==='ok',null,{timeout:8000,polling:'raf'})
      await page.keyboard.up('KeyS')
      await page.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:8000})
    }
    await riding();await page.keyboard.down('KeyW')
    await page.keyboard.down('KeyA');await heading(true,2.6);await page.keyboard.up('KeyA')
    await page.keyboard.down('KeyD');await heading(false,1.85);await page.keyboard.up('KeyD')
    await page.keyboard.up('KeyW');await stop()
    console.log('# page',n,kind,(await api('state')).renderer.backend,'extra',slow,'load',loadavg().map(v=>v.toFixed(1)).join(' '))
    const legs=[await foot()],rides=[]
    for(let i=0;i<+rounds;i++){
      const from=await at()
      if(!await api('mount')){console.log('# out of reach',from);break}
      await riding()
      await page.keyboard.down('KeyW');await page.waitForTimeout(+lead)
      const r=await measured(()=>page.waitForTimeout(1200));rides.push(r)
      const speed=(await api('bikeState')).speed
      await page.keyboard.up('KeyW')
      await stop()
      const f=await foot();legs.push(f)
      const base=(legs.at(-2).cpu+f.cpu)/2
      console.log(`round ${i} ${from} ${speed.toFixed(1)} m/s foot ${legs.at(-2).cpu.toFixed(2)} ride ${r.cpu.toFixed(2)} foot ${f.cpu.toFixed(2)} | ratio ${(r.cpu/base).toFixed(3)} extra ${(r.cpu-base).toFixed(2)} | interval ${r.ms.toFixed(1)} ${f.ms.toFixed(1)} draws ${r.draws} ${f.draws} frames ${r.frames} ${f.frames} load ${r.load.toFixed(1)}`)
    }
    const pairs=rides.map((r,i)=>[r.cpu,(legs[i].cpu+legs[i+1].cpu)/2])
    console.log(`RESULT ${kind} extra ${slow} median ratio ${median(pairs.map(([r,f])=>r/f)).toFixed(3)} median extra ${median(pairs.map(([r,f])=>r-f)).toFixed(2)} foot ${median(legs.map(l=>l.cpu)).toFixed(2)} ride ${median(rides.map(l=>l.cpu)).toFixed(2)}`)
    await page.context().close()
  }
}finally{await browser.close();await server.close()}
