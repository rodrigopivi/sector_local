// The lap of CORE_39 with phone settings, by turns for two or more builds, and what runs in the frames over 100 ms.
//   node tools/engine/profile/lap.mjs PAIRS NAME=DIST ... [webgpu] [explain] [trace] [legs=FROM-TO,FROM-TO]
import {readFileSync} from 'node:fs';import {devices} from 'playwright-core'
import {calmly,serve,launch,open,quiet,origin,cpu,sources,save,about} from './open.mjs';import {events,spread,sumProfile,largest,paired,round} from './sum.mjs'
const [pairs,...f]=process.argv.slice(2),webgl=!f.includes('webgpu'),explain=f.includes('explain'),tracing=f.includes('trace'),only=f.find(x=>x.startsWith('legs='))?.slice(5)
const builds=f.filter(x=>/^\w+=.*\/|^\w+=qa/.test(x)&&!x.startsWith('legs=')).map(x=>x.split(/=(.*)/).slice(0,2))
// The route is taken from the script of CORE_39, so that it cannot differ.
const text=readFileSync(new URL('../../../tasks/evidence/CORE_39/lap.mjs',import.meta.url),'utf8'),flags=['bolivar','moral','agustin','cruz','bolognesi','marina']
const whole=new Function('flags',text.slice(text.indexOf('const B='),text.indexOf('const b=await'))+';return way')(flags)
// A shorter lap: only some legs. Between two pieces the player is moved and waits four seconds.
const pieces=only?only.split(',').map(r=>{const [a,z]=r.split('-').map(Number);return whole.slice(a,z+2)}):[whole]
await quiet();const runs=Object.fromEntries(builds.map(([n])=>[n,[]]));let info
for(let i=0;i<+pairs;i++)for(const [name,dist] of i%2?[...builds].reverse():builds){
  const run=await calmly(async()=>{const site=await serve(dist),b=await launch(),resolve=sources(dist)
  try{
    info??=await about(b)
    const {page,cdp,errors}=await open(b,site.url+'?play&quality=low',{webgl,context:devices['iPhone 14 landscape']})
    if(tracing)await b.startTracing(page,{categories:['gpu','disabled-by-default-gpu.service','devtools.timeline','v8.gc','gpu.angle','disabled-by-default-gpu.angle','gpu.decoder','disabled-by-default-gpu.decoder']})
    const stop=explain?await cpu(cdp,500):null
    const r=await page.evaluate(async pieces=>{
      const g=window.__game,out=[],R=g.renderer.info.render,tri=[]
      for(const [k,way] of pieces.entries()){
        let leg=0,d=0,last,done,wait=pieces.length>1?4000:0;const end=new Promise(q=>done=q)
        window.__frame=c=>{const now=performance.now(),gap=last===undefined?0:now-last;last=now
          if(wait>0)wait-=gap||33;else d+=Math.min(.1,gap/1000)*22
          let [a,z]=[way[leg],way[leg+1]];while(z&&d>Math.hypot(z[0]-a[0],z[1]-a[1])){d-=Math.hypot(z[0]-a[0],z[1]-a[1]);leg++;[a,z]=[way[leg],way[leg+1]]}
          if(!z){done();z=a=way.at(-1);d=0}
          const l=Math.hypot(z[0]-a[0],z[1]-a[1])||1,x=a[0]+(z[0]-a[0])*d/l,y=a[1]+(z[1]-a[1])*d/l,h=a[2]+(z[2]-a[2])*d/l
          if(gap&&wait<=0)out.push([now-gap,gap,Math.round(x),Math.round(y),k,leg])
          Object.assign(g.walk.feet,{x,z:y,y:h});c.position.set(x,h+1.9,y);c.lookAt(x+(z[0]-a[0])/l*10,h+2.4,y+(z[1]-a[1])/l*10+.001);c.updateMatrixWorld();return true}
        window.__after=()=>tri.push(R.triangles)
        await end
      }
      return {out,tri,links:__probe.links??[],gpu:!!g.renderer.backend.isWebGPUBackend}},pieces)
    const p=stop&&await stop(),trace=tracing?JSON.parse((await b.stopTracing()).toString()).traceEvents:null,zero=await origin(cdp),long=r.out.filter(x=>x[1]>100)
    return {backend:r.gpu?'WebGPU':'WebGL 2',...spread(r.out.map(x=>x[1]),[50,100,200]),triangles:round(spread(r.tri).median/1e6),errors,long:long.map(([t,gap,x,z,piece,leg])=>{
      const o={gap:round(gap,0),x,z,leg:leg+(only?+only.split(',')[piece].split('-')[0]:0),
        // Programs handed over, and drawn with for the first time, in the frame or up to half a second before it.
        linked:r.links.filter(l=>l[0]>t-500&&l[0]<t+gap).length,firstDrawn:r.links.filter(l=>l[1]>t-500&&l[1]<t+gap).length}
      if(p){const s=sumProfile(p,resolve,{from:zero+t*1000,to:zero+(t+gap)*1000});Object.assign(o,{busy:round(s.busy,0),kinds:largest(s.work,4,s.busy),functions:largest(s.functions,4,s.busy)})}
      if(trace)o.elsewhere=events(trace,zero+t*1000,zero+(t+gap)*1000)
      return o})}
  }finally{await b.close();await site.close()}})
  runs[name].push(run);console.log(name,JSON.stringify({...run,long:run.long.map(x=>[x.leg,x.x,x.z,x.gap,...(x.kinds?.slice(0,2).map(k=>k.slice(0,2).join(' '))??[])])}))
}
const [a,z]=builds.map(([n])=>runs[n])
console.log(save('lap-'+(webgl?'webgl':'webgpu')+(explain?'-explain':'')+(tracing?'-trace':'')+(only?'-short':''),{what:'lap',legs:only??'all',info,runs,...(z&&z.length===a.length?{compare:{over100:paired(a.map(r=>r.over100),z.map(r=>r.over100)),worst:paired(a.map(r=>r.worst),z.map(r=>r.worst)),p99:paired(a.map(r=>r.p99),z.map(r=>r.p99))}}:{})}))
