// Plays as the owner did: the real player walks from the plaza through Mercaderes and back, on a pretend iPhone 14
// with the processor slowed four times. Says what each long frame did.   node play.mjs DIST [profile]
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process';import {writeFileSync} from 'node:fs'
const [dist,mode]=process.argv.slice(2),port=9100+Math.floor(Math.random()*90),s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_29/reports',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),c=await b.newContext({...devices['iPhone 14 landscape']}),p=await c.newPage(),cdp=await c.newCDPSession(p);p.on('pageerror',e=>console.log('PAGE',e.message))
try{
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
  await p.goto(`http://127.0.0.1:${port}/?play&quality=low&t=play`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:80000,polling:50});await p.waitForTimeout(6000)
  if(mode==='profile'){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start')}
  await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft')
  const out=await p.evaluate(async()=>{
    const g=window.__game,r=g.renderer,B=r.backend,rows=[],route=[[-10,10],[-24,-36],[5,-45],[20,-50],[58,-54],[100,-62],[60,-54],[20,-49]]
    let built=[],stack=[],prep=false
    const bR=B.beginRender,fR=B.finishRender;B.beginRender=function(x){stack.push(x.camera===g.camera?'view':x.camera.isOrthographicCamera?'shadow':'other');return bR.call(this,x)};B.finishRender=function(x){stack.pop();return fR.call(this,x)}
    const comp=r.compileAsync;let prepMs=0;r.compileAsync=function(...a){const t=performance.now();prep=true;try{return comp.apply(this,a)}finally{prep=false;prepMs+=performance.now()-t}}
    const P=r._pipelines,get=P.getForRender;P.getForRender=function(o,q){const n=this.programs.fragment.size+this.programs.vertex.size,pc=this.caches.size,t=performance.now(),x=get.call(this,o,q);if(this.caches.size>pc||this.programs.fragment.size+this.programs.vertex.size>n){let u=o.object,name=[];while(u&&u!==g.scene){if(u.name)name.push(u.name);u=u.parent}built.push({name:(name.slice(0,2).join(' < ')||o.object.type)+' ['+o.material.type.replace('Mesh','').replace('Material','')+(o.material.name?' '+o.material.name:'')+']',where:prep?'prepared':stack.at(-1),ms:performance.now()-t})}return x}
    let f0=performance.now(),script=0,seg=0;const render=g.lighting.render;g.lighting.render=v=>{const t=performance.now();render(v);script=performance.now()-t}
    const V=g.camera.position.clone()
    window.__after=()=>{const n=performance.now(),f=g.walk.feet;rows.push({t:n,ms:n-f0,script,prep:prepMs,built,at:[Math.round(f.x),Math.round(f.z)]});f0=n;built=[];prepMs=0
      const t=route[seg];if(!t)return;const dx=t[0]-f.x,dz=t[1]-f.z;if(Math.hypot(dx,dz)<3)seg++
      g.camera.getWorldDirection(V);let e=Math.atan2(dx,-dz)-Math.atan2(V.x,-V.z);e-=2*Math.PI*Math.round(e/2/Math.PI);g.walk.orbit(Math.max(-25,Math.min(25,e*70)),0)}
    const start=performance.now();while(route[seg]&&performance.now()-start<65000)await new Promise(q=>setTimeout(q,200));return {rows:rows.slice(2),seg}})
  if(mode==='profile'){const {profile}=await cdp.send('Profiler.stop');writeFileSync('qa-output/CORE_29/play.cpuprofile',JSON.stringify(profile))}
  const r=out.rows,d=r.map(x=>x.ms).sort((a,b)=>a-b),sc=r.map(x=>x.script).sort((a,b)=>a-b),q=(d,v)=>Math.round(d[Math.floor(d.length*v)])
  console.log(`${r.length} frames in ${Math.round((r.at(-1).t-r[0].t)/1000)} s, stage ${out.seg} of 8, ${(r.length/(r.at(-1).t-r[0].t)*1000).toFixed(1)} fps, median ${q(d,.5)}, p95 ${q(d,.95)}, p99 ${q(d,.99)}, worst ${Math.round(d.at(-1))} ms | drawing median ${q(sc,.5)}, p95 ${q(sc,.95)} | over 50 ms ${d.filter(x=>x>50).length}, over 100 ms ${d.filter(x=>x>100).length}, over 250 ms ${d.filter(x=>x>250).length}`)
  if(mode!=='profile')for(const x of [...r].sort((a,b)=>b.ms-a.ms).slice(0,12)){console.log(`\n${Math.round(x.ms)} ms at ${x.at}, ${((x.t-r[0].t)/1000).toFixed(1)} s | draw ${Math.round(x.script)}, preparation ${Math.round(x.prep)} | ${x.built.length} built`);const m={};for(const y of x.built){const k=y.where+': '+y.name;m[k]=(m[k]??0)+1}console.log('   '+Object.entries(m).slice(0,24).map(([k,v])=>k+(v>1?' x'+v:'')).join('\n   '))}
}finally{await b.close();s.kill()}
