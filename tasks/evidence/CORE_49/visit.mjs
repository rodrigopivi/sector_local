// A first visit: walks 2 s as soon as the player can, turns once on the spot in 4 s, and lists the frames held up.
//   node tasks/evidence/CORE_49/visit.mjs OUT RUNS DIST... [webgpu|webgl] [known]      (builds in turns, from tools/engine/profile/build.mjs)
// Every shader gets an addition far too small to see, different in each start, so that the driver knows none of them. known: leaves them as they are.
import {writeFileSync} from 'node:fs';import {basename} from 'node:path';import {serve,launch,open,calmly,machine,about} from '../../../tools/engine/profile/open.mjs'
const f=process.argv.slice(2),webgl=f.includes('webgl'),known=f.includes('known'),[out,runs,...dists]=f.filter(x=>!['webgpu','webgl','known'].includes(x))
const change=k=>{
  const D=self.GPUDevice?.prototype,G=self.WebGL2RenderingContext?.prototype,seen=window.__changed=[0,0]
  const turn=(s,...rules)=>{let t=s;for(const [a,b] of rules)t=t.replace(a,b);seen[t===s?1:0]++;return t}
  if(D){const was=D.createShaderModule;D.createShaderModule=function(d){const m=d.code.match(/struct OutputStruct \{\s*(?:@\S+(?: @\S+)* )?(\w+)\s*:\s*vec4<f32>/)?.[1]
    return was.call(this,{...d,code:turn(d.code,[/return varyings;/,`varyings.Vertex.x += varyings.Vertex.x * ${k};\nreturn varyings;`],...(m?[[/return output;(?![\s\S]*return output;)/,`output.${m} += output.${m} * ${k};\nreturn output;`]]:[]))})}}
  if(G){const was=G.shaderSource;G.shaderSource=function(o,s){return was.call(this,o,turn(s,[/(gl_Position = [^;]+;)(?![\s\S]*gl_Position = )/,`$1\ngl_Position.x += gl_Position.x * ${k};`],[/(fragColor = [^;]+;)(?![\s\S]*fragColor = )/,`$1\nfragColor += fragColor * ${k};`]))}}
}
const count=()=>{
  const C=window.__made={};for(const n of ['createRenderPipeline','createRenderPipelineAsync']){const D=self.GPUDevice?.prototype,was=D?.[n];if(was)D[n]=function(d){const key=window.__part??'loading',o=(C[key]??={});const q=(d.fragment?.targets?.length?'':'shadow ')+n.slice(20);o[q||'at once']=(o[q||'at once']??0)+1;if(!q||q==='shadow ')(o.names??=[]).push([Math.round(performance.now()),q,d.label,d.vertex.buffers?.length??0,d.multisample?.count??1].join(' '));return was.call(this,d)}}
}
const sites=[];for(const d of dists)sites.push([basename(d),await serve(d)]);const all={};let info
const once=async(name,site)=>{
  const b=await launch()
  try{
    info??=await about(b);const {page,errors}=await open(b,'about:blank',{webgl,ready:false})
    if(!known)await page.addInitScript(change,((1+Math.random())*1e-20).toExponential(6));await page.addInitScript(count)
    await page.goto(site.url+'?play&quality=high',{waitUntil:'commit'})
    await page.waitForFunction(()=>performance.getEntriesByType('mark').some(e=>e.name==='city-ready')&&window.__game?.walk.feet,null,{timeout:120000,polling:'raf'})
    await page.evaluate(()=>{window.__part='walking'});const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(performance.now())))))
    await page.keyboard.down('KeyW');await page.waitForTimeout(2000);await page.keyboard.up('KeyW');const walked=await settle()
    await page.evaluate(()=>{window.__part='turning'})
    await page.evaluate(()=>new Promise(done=>{const start=performance.now();let last=start;const go=()=>{const n=performance.now();window.__game.walk.orbit((Math.min(n,start+4000)-last)*.75,0);last=n;if(n<start+4000)requestAnimationFrame(go);else done()};go()}))
    const turned=await settle()
    const r=await page.evaluate(([walked,turned])=>{
      const F=__probe.frames,ready=performance.getEntriesByType('mark').find(e=>e.name==='city-ready').startTime,first=F.find(x=>x.at>ready&&x.work>1),gaps=(a,b)=>F.slice(1).map((x,i)=>[F[i].at,x.at-F[i].at]).filter(([t,d])=>t+d>a&&t<b)
      const w=gaps(first.at,walked),t=gaps(walked,turned),long=l=>l.filter(x=>x[1]>200).map(x=>x.map(Math.round)),last=w.filter(x=>x[1]>200).at(-1)
      return {control:Math.round(first.at+first.work),steady:Math.round(last?last[0]+last[1]:first.at+first.work),walk:Math.round(Math.max(...w.map(x=>x[1]))),turn:Math.round(Math.max(...t.map(x=>x[1]))),long:[long(w),long(t)],made:__made,changed:window.__changed}
    },[walked,turned])
    return {...r,errors,power:machine().power}
  }finally{await b.close()}
}
for(let i=0;i<+runs;i++)for(const [name,site] of i%2?[...sites].reverse():sites){const r=await calmly(()=>once(name,site));(all[name]??=[]).push(r);console.log(name,JSON.stringify(r))}
const mid=(l,k)=>l.map(r=>r[k]).sort((a,b)=>a-b)[l.length>>1],sum=Object.fromEntries(Object.entries(all).map(([n,l])=>[n,Object.fromEntries(['control','steady','walk','turn'].map(k=>[k,mid(l,k)]))]))
writeFileSync(out,JSON.stringify({what:'medians in ms',webgl,known,info,sum,runs:all},null,1));console.log(JSON.stringify(sum));for(const [,s] of sites)await s.close()
