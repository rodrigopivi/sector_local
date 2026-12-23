// CORE_32: where the frame time goes in the opening seconds and later, on foot (CPU profile).
// node tasks/evidence/CORE_32/profile.mjs [webgl|default] [foot|ride|late] [root]   (late rides after 12 s on foot)
import { createServer as listen } from 'node:net'
import { loadavg } from 'node:os'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const [kind='webgl',order='foot',other]=process.argv.slice(2)
const root=(other?pathToFileURL(other+'/'):new URL('../../../',import.meta.url)).pathname
const port=await new Promise(done=>{const s=listen().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>done(port))})})
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  {
    const page=await (await browser.newContext({viewport:{width:960,height:540}})).newPage()
    page.on('pageerror',e=>console.log('# error',e.message))
    if(kind==='webgl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.goto(`http://127.0.0.1:${port}/?play&walkAudit`)
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:250})
    const api=(fn,arg)=>page.evaluate(([fn,arg])=>window.__aqpDebug[fn](arg),[fn,arg])
    await api('go','bici');await cdp.send('Profiler.start')
    const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k),wait=ms=>page.waitForTimeout(ms)
    const foot=async()=>{for(let i=0;i<6;i++){await down('KeyA');await wait(1000);await up('KeyA');await down('KeyD');await wait(1000);await up('KeyD')}}
    if(order!=='ride')await foot()
    if(order!=='foot'){
      await api('go','bici')
      await api('mount');await wait(1500);await down('KeyW')
      await down('KeyA');await page.waitForFunction(()=>window.__aqpDebug.bikeState().yaw>2.6,null,{polling:'raf'});await up('KeyA')
      await down('KeyD');await page.waitForFunction(()=>window.__aqpDebug.bikeState().yaw<1.85,null,{polling:'raf'});await up('KeyD')
      await wait(2200);await up('KeyW')
    }
    const {profile}=await cdp.send('Profiler.stop')
    // Time per function, itself and with everything it calls, in second-long bins from the start.
    const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map()
    for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id)
    const name=n=>n.callFrame.functionName+' '+n.callFrame.url.split('/').slice(-2).join('/').split('?')[0]+':'+n.callFrame.lineNumber
    const own=new Map(),all=new Map()
    const seconds=Math.floor((profile.endTime-profile.startTime)/1e6)
    const add=(map,key,bin,v)=>{if(!map.has(key))map.set(key,new Array(seconds+1).fill(0));map.get(key)[bin]+=v}
    let t=profile.startTime
    profile.samples.forEach((id,i)=>{
      t+=profile.timeDeltas[i]
      const bin=Math.max(0,Math.min(seconds,Math.floor((t-profile.startTime)/1e6))),v=(profile.timeDeltas[i+1]??0)/1000
      add(own,name(nodes.get(id)),bin,v)
      const seen=new Set()
      for(let k=id;k!==undefined;k=parent.get(k)){const w=name(nodes.get(k));if(!seen.has(w)){seen.add(w);add(all,w,bin,v)}}
    })
    console.log(`# ${kind} ${order} load ${loadavg()[0].toFixed(1)}; milliseconds in each second`)
    for(const [title,map] of [['itself',own],['with callees',all]]){
      console.log('## '+title)
      for(const [k,v] of [...map].sort((a,b)=>Math.max(...b[1])-Math.max(...a[1])).slice(0,title==='itself'?40:260))console.log(v.map(x=>x.toFixed(0).padStart(5)).join('')+'  '+k)
    }
  }
}finally{await browser.close();await server.close()}
