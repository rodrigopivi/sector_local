// The pause at the first step (CORE_42). Presses W as soon as the player can walk and names what ran in the longest frames.
//   node tools/engine/profile/step.mjs DIST [webgl] [starts=10] [like=gen_34] [plain] [query=cathedral=old] [cold=OTHERDIST]
import {calmly,forget,serve,launch,open,quiet,origin,cpu,sources,save,about} from './open.mjs';import {events,spread,sumProfile,largest,round} from './sum.mjs'
const [dist='qa-output/ENG_01/dist',...f]=process.argv.slice(2),flag=(n,d)=>f.find(x=>x.startsWith(n+'='))?.slice(n.length+1)??d
const webgl=f.includes('webgl'),plain=f.includes('plain'),test=flag('like')==='gen_34',tag=flag('query'),cold=flag('cold')
const name='step-'+(webgl?'webgl':'webgpu')+(test?'-gen34':'')+(plain?'-plain':'')+(cold?'-cold':'')+(tag?'-'+tag.replace(/\W+/g,'-'):'')
await quiet();const site=await serve(dist),resolve=sources(dist),starts=[];let info
for(let i=0;i<+flag('starts',10);i++){
  const start=await calmly(async()=>{if(cold)await forget(cold,{webgl,...(test?{query:'play&quality=low',context:{viewport:{width:960,height:600}}}:{})});const b=await launch({software:test})
  try{
    info??=await about(b)
    const {page,cdp,errors}=await open(b,'about:blank',{webgl,ready:false,...(test?{context:{viewport:{width:960,height:600}}}:{})})
    if(!plain)await b.startTracing(page,{categories:['gpu','devtools.timeline','v8.gc','disabled-by-default-gpu.service']})
    const stop=plain?null:await cpu(cdp,500)
    await page.goto(site.url+'?play&walkAudit&quality='+(test?'low':'high')+(tag?'&'+tag:''),{waitUntil:'commit'})
    await page.waitForFunction(()=>document.querySelector('.walking .walk-toggle')?.dataset.feet,null,{timeout:120000,polling:'raf'})
    const at=()=>page.evaluate(()=>[performance.now(),...JSON.parse(document.querySelector('.walk-toggle').dataset.feet)])
    const a=await at();await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w');const z=await at()
    await page.waitForTimeout(Math.max(0,2500-(z[0]-a[0])))
    const seen=await page.evaluate(t=>{const f=__probe.frames.map(x=>[x.at,x.work,x.t]);return {frames:f.slice(1).map((x,i)=>({from:f[i][0],to:x[0],gap:x[0]-f[i][0],work:f[i][1]})).filter(x=>x.to>t-50),ready:performance.getEntriesByName('city-ready')[0].startTime,residents:__probe.marks['residents=ready'],pictures:__probe.pictures.filter(x=>x[0]>t-50).map(([a,...r])=>[Math.round(a-t),...r]),long:__probe.long.filter(l=>l[0]+l[1]>t-50)}},a[0])
    const two=seen.frames.filter(x=>x.from>a[0]-20&&x.from<a[0]+2000),long=two.filter(x=>x.gap>50).sort((x,y)=>y.gap-x.gap)
    const start={from:round(a[0]-seen.ready,0),walked:round(Math.hypot(z[1]-a[1],z[3]-a[3])),longest:round(Math.max(...two.map(x=>x.gap)),0),over100:two.filter(x=>x.gap>100).length,over200:two.filter(x=>x.gap>200).length,pictures:seen.pictures,errors}
    if(stop){
      const p=await stop(),zero=await origin(cdp),trace=JSON.parse((await b.stopTracing()).toString()).traceEvents,us=t=>zero+t*1000
      start.frames=long.slice(0,4).map(x=>{const s=sumProfile(p,resolve,{from:us(x.from),to:us(x.to)})
        return {after:round(x.from-a[0],0),gap:round(x.gap,0),work:round(x.work,0),busy:round(s.busy,0),idle:round(s.idle,0),collecting:round(s.collecting,0),kinds:largest(s.work,6,s.busy),functions:largest(s.functions,8,s.busy),calls:largest(s.calls,14,s.busy),elsewhere:events(trace,us(x.from),us(x.to))}})
    }
    return start
  }finally{await b.close()}})
  starts.push(start);console.log(i+1,JSON.stringify({...start,frames:start.frames?.map(x=>[x.after,x.gap,x.work,x.kinds.slice(0,3)])}))
}
console.log(save(name,{what:'first step',info,starts:starts.length,longest:spread(starts.map(s=>s.longest),[200,480]),walked:spread(starts.map(s=>s.walked)),list:starts}));await site.close()
