// Start-up, split into stages. Times come from runs without the profiler, shares from runs with it.
//   node tools/engine/profile/start.mjs DIST [webgl] [times=7] [profiles=3] [quality=high] [dev] [cold=OTHERDIST]
import {calmly,forget,serve,develop,launch,open,quiet,origin,cpu,sources,save,about} from './open.mjs';import {spread,phases,sumProfile,largest,round} from './sum.mjs'
const [dist='qa-output/ENG_01/dist',...f]=process.argv.slice(2),flag=(n,d)=>f.find(x=>x.startsWith(n+'='))?.split('=')[1]??d
const webgl=f.includes('webgl'),quality=flag('quality','high'),name='start-'+(webgl?'webgl':'webgpu')+(quality==='high'?'':'-'+quality)+(f.includes('dev')?'-dev':'')+(flag('cold')?'-cold':'')
await quiet();const site=f.includes('dev')?await develop():await serve(dist),resolve=sources(dist),runs=[],shares=[]
const labels=['page and code','graphics device','stone and skyline','gardens','streets','fountain','fronts and lights','first draw and walk set-up','first control','residents ready','fine paving']
let info
const cold=flag('cold')
const once=async profile=>{
  if(cold)await forget(cold,{webgl})
  const b=await launch()
  try{
    info??=await about(b)
    const {page,cdp,errors}=await open(b,'about:blank',{webgl,ready:false}),stop=profile?await cpu(cdp):null
    await page.goto(site.url+'?play&quality='+quality,{waitUntil:'commit'})
    await page.waitForFunction(()=>window.__game?.residents.ready&&Object.keys(__probe.marks).some(k=>k==='paving=high'||k==='paving=low'||k==='paving=fallback')&&__probe.marks['residents=ready'],null,{timeout:120000})
    await page.waitForTimeout(500)
    const m=await page.evaluate(()=>{const s=performance.getEntriesByType('mark'),at=n=>s.find(e=>e.name===n)?.startTime,first=__probe.frames.find(x=>x.at>at('city-ready')&&x.work>1)
      return {marks:[1,2,3,4,5,6,7].map(n=>at('city-stage-'+n)),begin:at('city-stage-0'),ready:at('city-ready'),control:first.at+first.work,residents:__probe.marks['residents=ready'],paving:__probe.marks['paving=high'],backend:document.querySelector('canvas').dataset.backend,
        long:__probe.long,workers:__probe.workers,bytes:__probe.bytes}})
    const names=[[labels[0],m.begin],...m.marks.map((t,i)=>[labels[i+1]==='graphics device'?'city data':labels[i],t]),[labels[7],m.ready],[labels[8],m.control]]
    const run={backend:m.backend,phases:phases(names),control:m.control,residents:m.residents,paving:m.paving,longest:Math.max(...m.long.map(l=>l[1])),blocked:m.long.reduce((s,l)=>s+Math.max(0,l[1]-50),0),workers:m.workers.map(w=>({at:w.at,life:w.end?w.end-w.at:null,busy:round(w.spans.reduce((s,[a,c])=>s+c-a,0),0),asked:w.asked})),errors}
    if(stop){
      const p=await stop(),zero=await origin(cdp),to=t=>zero+t*1000,part=(a,z)=>{const s=sumProfile(p,resolve,{from:to(a),to:to(z)});return {busy:round(s.busy,0),idle:round(s.idle,0),collecting:round(s.collecting,0),kinds:largest(s.work,12,s.busy),systems:largest(s.systems,9,s.busy),files:largest(s.inclusive,30,s.busy),own:largest(s.own,14,s.busy),functions:largest(s.functions,18,s.busy),calls:largest(s.calls,30,s.busy)}}
      const at=[m.begin,...m.marks,m.ready,m.control,m.residents].map(Number)
      run.profile={all:part(0,m.residents),streets:part(at[4],at[5]),fronts:part(at[6],at[7]),draw:part(at[7],m.control),after:part(m.control,m.residents)}
    }
    console.log(name,profile?'profile':'time',Math.round(m.control),Math.round(m.residents),JSON.stringify(run.phases),errors.length?errors:'')
    return run
  }finally{await b.close()}
}
for(let i=0;i<+flag('times',7);i++)runs.push(await calmly(()=>once(false)))
for(let i=0;i<+flag('profiles',3);i++)shares.push(await calmly(()=>once(true)))
const names=Object.keys(runs[0]?.phases??{})
console.log(save(name,{what:'start-up',quality,info,runs:runs.length,phases:Object.fromEntries(names.map(n=>[n,spread(runs.map(r=>r.phases[n]))])),control:spread(runs.map(r=>r.control)),residents:spread(runs.map(r=>r.residents)),paving:spread(runs.map(r=>r.paving)),longestTask:spread(runs.map(r=>r.longest)),blocked:spread(runs.map(r=>r.blocked)),workers:runs[0]?.workers,errors:runs.flatMap(r=>r.errors),profiles:shares.map(s=>s.profile)}))
await site.close()
