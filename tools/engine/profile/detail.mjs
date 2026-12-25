// The cells of CORE_44: distance of the house detail, with and without smoothing, standing and riding from Puente Bolognesi to the plaza.
//   node tools/engine/profile/detail.mjs DIST [rounds=2] [webgl] [only=12,50,120,full] [W=1440 H=900] [whatif [cases=6]]
import {execFileSync} from 'node:child_process';import {calmly,serve,launch,open,quiet,save,about} from './open.mjs';import {spread,covered,round} from './sum.mjs'
const [dist='qa-output/ENG_01/dist',...f]=process.argv.slice(2),flag=(n,d)=>f.find(x=>x.startsWith(n+'='))?.split('=')[1]??d,webgl=f.includes('webgl')
// whatif: the same places with one kind of work left out, for an upper limit of what it can give.
const settings=f.includes('whatif')?['as it is','no new shadows','people stand still','one pixel per point','afternoon','afternoon with rain'].slice(0,+flag('cases',6)).map(n=>[n,'']):flag('only','12,50,120,full').split(',').flatMap(d=>['on','off'].map(e=>[d+' '+e,`detail=${d}${e==='off'?'&edges=off':''}`])),context={viewport:{width:+flag('W',1440),height:+flag('H',900)},deviceScaleFactor:2}
// 424 m at 8 m/s, the cruising speed of the bicycle. Heights as in the lap of CORE_39.
const ride=[[-476,54.8,-11.8],[-374,53.1,-5.6],[-280,53.6,-.6],[-180,53.6,-.6],[-52,50,0]],spots=[[-120,54,-.6,-70,52],[20,-20,0,6,-72],[187,-110,0,188,-160]]
const got=Object.fromEntries(settings.map(([n])=>[n,{ride:{interval:[],work:[],gpu:[],free:[]},stand:spots.map(()=>({interval:[],work:[],gpu:[],free:[]})),memory:[]}]))
/** Memory the system counts for the process of the graphics chip, in MB. */
async function chip(b){try{const s=await b.newBrowserCDPSession(),{processInfo}=await s.send('SystemInfo.getProcessInfo'),pid=processInfo.find(p=>p.type==='GPU').id
  const t=execFileSync('/usr/bin/footprint',['-p',String(pid)],{encoding:'utf8',stdio:['ignore','pipe','ignore']}),m=t.match(/[Ff]ootprint:\s*([\d.]+)\s*(KB|MB|GB)/);return m?round(+m[1]*{KB:.001,MB:1,GB:1000}[m[2]],0):null}catch{return null}}
await quiet();const site=await serve(dist);let info
for(let i=0;i<+flag('rounds',2);i++)for(const [name,query] of i%2?[...settings].reverse():settings)for(const uncapped of [false,true])await calmly(async()=>{
  const b=await launch({uncapped})
  try{
    info??=await about(b)
    const {page,errors}=await open(b,site.url+'?play&quality=high&'+query+(uncapped?'&cap=off':'&measure'),{webgl,context}),o=got[name]
    if(!uncapped)o.memory.push({chip:await chip(b),...await page.evaluate(()=>({textures:Math.round(__probe.bytes.texture/1e6),smoothed:Math.round(__probe.bytes.smoothed/1e6),buffers:Math.round(__probe.bytes.buffer/1e6),canvas:[__game.renderer.domElement.width,__game.renderer.domElement.height]}))})
    // Rain needs the afternoon, so it has a control of its own.
    if(name.startsWith('afternoon')){await page.locator('.lighting button').nth(1).click();await page.waitForTimeout(2500);if(name.endsWith('rain')){await page.locator('.weather').click();await page.waitForFunction(()=>document.querySelector('.weather').getAttribute('aria-pressed')==='true',null,{timeout:30000});await page.waitForTimeout(4000)}}
    await page.evaluate(n=>{const g=__game
      if(n==='no new shadows')for(const l of g.lighting.cascades.lights)Object.defineProperty(l.shadow,'needsUpdate',{get:()=>false,set(){}})
      if(n==='people stand still'){const e={__timed:true};g.residents.update=Object.assign(()=>{},e)}
      if(n==='one pixel per point')g.renderer.setDrawingBufferSize(innerWidth,innerHeight,1)},name)
    const measure=(ride,spots,free)=>page.evaluate(async({ride,spots,free})=>{
      const g=__game,out=[],done=()=>g.renderer.backend.device?.queue.onSubmittedWorkDone(),P=__probe
      const record=async run=>{await done();P.frames.length=0;P.gpu.length=0;const a=performance.now();let n=0;window.__after=()=>{n++;if(!free)P.read?.()};await run();await done();const ms=performance.now()-a;window.__after=undefined
        const drawn=P.frames.filter(x=>x.parts['drawing calls']!==undefined);out.push({n,ms,interval:drawn.slice(1).map((x,i)=>x.t-drawn[i].t),work:drawn.map(x=>x.work),gpu:P.gpu.map(x=>x.passes)})}
      const wait=ms=>new Promise(r=>setTimeout(r,ms))
      for(const [x,z,y,X,Z] of spots){let set=0;window.__frame=c=>{Object.assign(g.walk.feet,{x,z,y});if(set>60)return false;set++;c.position.set(x,y+1.9,z);c.lookAt(X,y+3,Z);c.updateMatrixWorld();return true};await wait(2500);await record(()=>wait(3000))}
      let d=0,leg=0,last,end,go=false;const over=new Promise(r=>end=r)
      window.__frame=c=>{const now=performance.now();if(go&&last)d+=Math.min(.1,(now-last)/1000)*8;last=now
        let [a,z]=[ride[leg],ride[leg+1]];while(z&&d>Math.hypot(z[0]-a[0],z[1]-a[1])){d-=Math.hypot(z[0]-a[0],z[1]-a[1]);leg++;[a,z]=[ride[leg],ride[leg+1]]}
        if(!z){end();a=ride.at(-2);z=ride.at(-1);d=Math.hypot(z[0]-a[0],z[1]-a[1])}
        const l=Math.hypot(z[0]-a[0],z[1]-a[1]),x=a[0]+(z[0]-a[0])*d/l,y=a[1]+(z[1]-a[1])*d/l,h=a[2]+(z[2]-a[2])*d/l;if(!z)return true
        Object.assign(g.walk.feet,{x,z:y,y:h});c.position.set(x,h+1.9,y);c.lookAt(x+(z[0]-a[0])/l*10,h+2.4,y+(z[1]-a[1])/l*10);c.updateMatrixWorld();return true}
      await wait(3500);await record(()=>{go=true;return over})
      window.__frame=undefined
      return out},{ride,spots,free})
    const r=await measure(ride,spots,uncapped)
    r.forEach((x,k)=>{const t=k<spots.length?o.stand[k]:o.ride
      if(uncapped)t.free.push(round(1000*x.n/x.ms,1))
      else{t.interval.push(...x.interval);t.work.push(...x.work);t.gpu.push(...x.gpu.map(p=>covered(p.map(q=>[q[1],q[2]]))))}})
    if(errors.length)console.log(errors)
    console.log(i+1,name,uncapped?'free fps '+r.map(x=>round(1000*x.n/x.ms,0)).join(' '):'work '+r.map(x=>spread(x.work).median).join(' ')+' gpu '+r.map(x=>spread(x.gpu.map(p=>covered(p.map(q=>[q[1],q[2]])))).median).join(' ')+' '+JSON.stringify(o.memory.at(-1)))
  }finally{await b.close()}
},got)
const cell=t=>({interval:spread(t.interval,[20,34,50,100]),work:spread(t.work,[8.3,16.7]),gpu:t.gpu.length?spread(t.gpu):null,freeFps:t.free,msPerFreeFrame:round(1000/spread(t.free).median)})
console.log(save((f.includes('whatif')?'whatif-':'detail-')+(webgl?'webgl':'webgpu'),{what:f.includes('whatif')?'one kind of work left out':'detail and smoothing',window:context,info,settings:Object.fromEntries(Object.entries(got).map(([n,o])=>[n,{riding:cell(o.ride),'standing, Bolognesi':cell(o.stand[0]),'standing, plaza':cell(o.stand[1]),'standing, Jerusalén':cell(o.stand[2]),memory:o.memory}]))}));await site.close()
