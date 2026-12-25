// Ordinary memory, shapes and pictures on the card, at the start and after a walk through six streets.
//   node tools/engine/profile/memory.mjs DIST [webgl] [rounds=3] [quality=high]
import {execFileSync} from 'node:child_process';import {calmly,serve,launch,open,quiet,save,about} from './open.mjs';import {round,spread} from './sum.mjs'
const [dist='qa-output/ENG_01/dist',...f]=process.argv.slice(2),flag=(n,d)=>f.find(x=>x.startsWith(n+'='))?.split('=')[1]??d,webgl=f.includes('webgl'),quality=flag('quality','high')
const places=[[20,-20],[187,-110],[66,-420],[-57,-431],[-176,-300],[-243,-190],[-180,53],[-52,50],[20,-20]]
await quiet();const site=await serve(dist),held={list:[]};let info
for(let i=0;i<+flag('rounds',3);i++)await calmly(async()=>{
  const b=await launch()
  try{
    info??=await about(b);const {page,cdp,errors}=await open(b,site.url+'?play&quality='+quality,{webgl}),s=await b.newBrowserCDPSession()
    const read=async()=>{
      await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.collectGarbage');await cdp.send('HeapProfiler.collectGarbage')
      const {metrics}=await cdp.send('Performance.getMetrics'),heap=await cdp.send('Runtime.getHeapUsage'),{processInfo}=await s.send('SystemInfo.getProcessInfo')
      const foot=type=>{let best=null;for(const p of processInfo.filter(p=>p.type===type))try{const t=execFileSync('/usr/bin/footprint',['-p',String(p.id)],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).match(/[Ff]ootprint:\s*([\d.]+)\s*(KB|MB|GB)/);if(t)best=Math.max(best??0,round(+t[1]*{KB:.001,MB:1,GB:1000}[t[2]],0))}catch{}return best}
      return {heapMB:round(heap.usedSize/1e6,0),arraysMB:round((heap.backingStorageSize??0)/1e6,0),nodes:metrics.find(m=>m.name==='Nodes')?.value,pageProcessMB:foot('renderer'),chipProcessMB:foot('GPU'),
        ...await page.evaluate(()=>{const g=__game,i=g.renderer.info.memory,at=g.renderer._attributes,seen=new Set();let held=0,all=0;g.scene.traverse(m=>{if(m.geometry)for(let a of [m.geometry.index,...Object.values(m.geometry.attributes)]){a=a?.data??a;if(a?.array&&!seen.has(a)){seen.add(a);all+=a.array.byteLength;if(at.has(a))held+=a.array.byteLength}}})
          return {texturesMB:Math.round(__probe.bytes.texture/1e6),smoothingMB:Math.round(__probe.bytes.smoothed/1e6),buffersMB:Math.round(__probe.bytes.buffer/1e6),peakMB:Math.round(__probe.peak/1e6),sceneShapesMB:Math.round(all/1e6),shapesOnCardMB:Math.round(held/1e6),textures:i.textures,geometries:i.geometries}})}
    }
    const start=await read()
    for(const [x,z] of places)await page.evaluate(async([x,z])=>{for(let k=0;k<180;k++){Object.assign(__game.walk.feet,{x,z});if(k%12===0)__game.walk.orbit(120,0);await new Promise(requestAnimationFrame)}},[x,z])
    const after=await read();held.list.push({start,after});console.log(JSON.stringify({start,after}),errors.length?errors:'')
  }finally{await b.close()}
},held)
const {list}=held,middle=k=>Object.fromEntries(Object.keys(list[0][k]).map(n=>[n,spread(list.map(r=>r[k][n]??NaN)).median]))
console.log(save('memory-'+(webgl?'webgl':'webgpu')+(quality==='high'?'':'-'+quality),{what:'memory',quality,info,rounds:list.length,start:middle('start'),after:middle('after'),list}));await site.close()
