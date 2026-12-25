// What the main thread of the graphics process does while the player enters Mercaderes for the first time. Uses macOS `sample`.
//   node tools/engine/profile/driver.mjs DIST [webgpu] [step]     step: the first two seconds of play instead
import {spawn} from 'node:child_process';import {mkdirSync,readFileSync} from 'node:fs';import {devices} from 'playwright-core'
import {calmly,serve,launch,open,save,about} from './open.mjs'
const [dist='qa-output/ENG_01/dist',...f]=process.argv.slice(2),webgl=!f.includes('webgpu'),step=f.includes('step'),file='qa-output/ENG_01/sample.txt';mkdirSync('qa-output/ENG_01',{recursive:true})
const out=await calmly(async()=>{
  const site=await serve(dist),b=await launch()
  try{
    const s=await b.newBrowserCDPSession(),pid=async()=>(await s.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type==='GPU').id
    const {page}=await open(b,step?'about:blank':site.url+'?play&quality=low',{webgl,ready:!step,...(step?{}:{context:devices['iPhone 14 landscape']})})
    const id=String(await pid()),sample=ms=>new Promise(r=>spawn('/usr/bin/sample',[id,String(ms/1000),'1','-mayDie','-file',file],{stdio:'ignore'}).on('close',r))
    if(step){await page.goto(site.url+'?play&quality=high',{waitUntil:'commit'});await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000,polling:'raf'});await page.keyboard.down('w');await sample(2500);await page.keyboard.up('w')}
    else{
      // The first legs of the lap of CORE_39 at 22 m/s.
      await page.evaluate(()=>{const way=[[20,-20],[56,-48],[72,-65],[186,-66]];let leg=0,d=0,last,begin=performance.now()+2000;__probe.frames.length=0;window.__frame=c=>{const now=performance.now();d+=last&&now>begin?Math.min(.1,(now-last)/1000)*22:0;last=now;let a=way[leg],z=way[leg+1];const l=()=>Math.hypot(z[0]-a[0],z[1]-a[1]);while(d>l()&&leg<2){d-=l();leg++;a=way[leg];z=way[leg+1]}
        const k=Math.min(1,d/l()),x=a[0]+(z[0]-a[0])*k,y=a[1]+(z[1]-a[1])*k;Object.assign(__game.walk.feet,{x,z:y,y:0});c.position.set(x,1.9,y);c.lookAt(x+(z[0]-a[0])/l()*10,2.4,y+(z[1]-a[1])/l()*10+.001);c.updateMatrixWorld();return true}})
      await sample(9000)}
    const gaps=await page.evaluate(()=>{const f=__probe.frames;return f.slice(1).map((x,i)=>Math.round(x.t-f[i].t)).filter(g=>g>100)})
    const text=readFileSync(file,'utf8'),main=text.split(/\n {4}(?=\d+ Thread_)/).find(t=>/main-thread|CrGpuMain/.test(t.split('\n')[0]))??''
    const total=+(main.match(/^\d+/)??[0])[0],by={}
    // Milliseconds under the outermost frame of each kind. One sample is about 1 ms.
    let skip=Infinity;const path=[];for(const line of main.split('\n').slice(1)){const m=line.match(/^([\s+!:|]*)(\d+) (.*?)  \(in ([^)]+)\)/);if(!m)continue;const depth=m[1].length;while(path.length&&path.at(-1)[0]>=depth)path.pop();path.push([depth,m[3]]);if(depth<=skip)skip=Infinity;if(skip!==Infinity)continue
      const kind=/PipelineState|MTLCompil|newLibrary|newFunction|CompilerS/i.test(m[3])?m[3].slice(0,90):/mach_msg|kevent|__psynch|semaphore/.test(m[3])?'waiting: '+m[3].slice(0,30)+' for '+(path.filter(p=>p[0]<depth&&!/ChromeMain|std::|pthread|_dispatch|DYLD|<dedup/.test(p[1])).at(-1)?.[1].slice(0,90)??''):null;if(kind){by[kind]=(by[kind]??0)+ +m[2];skip=depth}}
    return {gaps,info:await about(b),samples:total,kinds:Object.entries(by).sort((a,z)=>z[1]-a[1]).slice(0,14)}
  }finally{await b.close();await site.close()}
})
console.log(JSON.stringify(out,null,1),save('driver-'+(webgl?'webgl':'webgpu')+(step?'-step':''),{what:'graphics process, samples of about 1 ms',...out}))
