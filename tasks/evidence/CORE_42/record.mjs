// Walks as soon as the player can, and records what held up every long frame.
//   node tasks/evidence/CORE_42/record.mjs DIST RUNS OUT [webgl] [software] [fresh] [cold=OTHERDIST]
// fresh: every shader gets an addition far too small to see, different in each start, so that the driver knows none of them, as on a first visit.
// software: the browser and view of the test "player moves" (tests/debug.test.mjs) and its 500 ms walk after two presses of Backquote.
import {mkdirSync,writeFileSync} from 'node:fs';import {basename} from 'node:path';import {serve,launch,open,origin,forget} from '../../../tools/engine/profile/open.mjs'
const [dist,runs,out,...f]=process.argv.slice(2),soft=f.includes('software'),webgl=f.includes('webgl'),cold=f.find(x=>x.startsWith('cold='))?.slice(5)
const site=await serve(dist),name=[basename(dist),webgl?'webgl':'webgpu',soft?'software':'',f.includes('fresh')?'fresh':'',cold?'cold':''].filter(Boolean).join('-');mkdirSync(out,{recursive:true})
const view=soft?{viewport:{width:960,height:540}}:undefined
for(let i=0;i<+runs;i++){
  if(cold)await forget(cold,{webgl,...(view?{context:view}:{})})
  const b=await launch({software:soft})
  try{
    const {page,cdp,errors}=await open(b,'about:blank',{webgl,ready:false,...(view?{context:view}:{})})
    if(f.includes('fresh'))await page.addInitScript(k=>{
      const D=self.GPUDevice?.prototype,G=self.WebGL2RenderingContext?.prototype,seen=window.__changed=[0,0]
      const turn=(s,...rules)=>{let t=s;for(const [a,b] of rules)t=t.replace(a,b);seen[t===s?1:0]++;return t}
      if(D){const was=D.createShaderModule;D.createShaderModule=function(d){const m=d.code.match(/struct OutputStruct \{\s*(?:@\S+(?: @\S+)* )?(\w+)\s*:\s*vec4<f32>/)?.[1]
        return was.call(this,{...d,code:turn(d.code,[/return varyings;/,`varyings.Vertex.x += varyings.Vertex.x * ${k};\nreturn varyings;`],...(m?[[/return output;(?![\s\S]*return output;)/,`output.${m} += output.${m} * ${k};\nreturn output;`]]:[]))})}}
      if(G){const was=G.shaderSource;G.shaderSource=function(o,s){return was.call(this,o,turn(s,[/(gl_Position = [^;]+;)(?![\s\S]*gl_Position = )/,`$1\ngl_Position.x += gl_Position.x * ${k};`],[/(fragColor = [^;]+;)(?![\s\S]*fragColor = )/,`$1\nfragColor += fragColor * ${k};`]))}}
    },((1+Math.random())*1e-20).toExponential(6))
    await page.addInitScript(()=>{
      const W=window.__calls=[],now=()=>performance.now(),D=self.GPUDevice?.prototype,G=self.WebGL2RenderingContext?.prototype
      for(const n of ['createRenderPipeline','createRenderPipelineAsync','createComputePipeline','createTexture','createShaderModule']){const was=D?.[n];if(was)D[n]=function(d){const s=now(),r=was.call(this,d);if(n!=='createTexture'||(d.size.width??d.size[0])>1000)W.push([s,now()-s,n,(d.label??'')+(n==='createTexture'?JSON.stringify(d.size):'')]);if(n.endsWith('Async')){const e=W.at(-1);r.then(()=>{e.push(Math.round(now()-s))},()=>{})}return r}}
      for(const n of ['getProgramParameter','linkProgram','getProgramInfoLog','getUniformBlockIndex','texSubImage2D','drawElements','clientWaitSync']){const was=G?.[n];if(was)G[n]=function(...a){const s=now(),r=was.apply(this,a);if(now()-s>4)W.push([s,now()-s,n,window.__object??'']);return r}}
      window.__feet=[];const go=()=>{const e=document.querySelector('.walk-toggle')?.dataset.feet;__feet.push([now(),e?JSON.parse(e):null]);requestAnimationFrame(go)};requestAnimationFrame(go)
      for(const t of ['keydown','keyup','blur','visibilitychange'])addEventListener(t,e=>W.push([now(),0,t,e.code??'']),true)
      let g;Object.defineProperty(window,'__game',{configurable:true,get:()=>g,set(v){g=v;const N=v.renderer._nodes,was=N.getForRender;N.getForRender=function(o){window.__object=[o.object.name||o.object.type,o.object.parent?.name,o.material.name||o.material.type].join(' / ');const s=now(),q=was.call(this,o);if(now()-s>4)W.push([s,now()-s,'shader text',window.__object]);return q}}})
    })
    await b.startTracing(page,{categories:['gpu','devtools.timeline','v8.gc','disabled-by-default-gpu.service','disabled-by-default-gpu.dawn','toplevel']})
    await page.goto(site.url+(soft?'?play&walkAudit':'?play&walkAudit&quality=high'),{waitUntil:'commit'})
    await page.waitForFunction(()=>document.querySelector('.walking .walk-toggle')?.dataset.feet,null,{timeout:120000,...(soft?{}:{polling:'raf'})})
    const at=()=>page.evaluate(()=>[performance.now(),...JSON.parse(document.querySelector('.walk-toggle').dataset.feet)])
    if(soft)for(let k=0;k<2;k++)await page.keyboard.press('Backquote')
    const a=await at();await page.keyboard.down('KeyW');await page.waitForTimeout(soft?500:700);await page.keyboard.up('KeyW');const z=await at();await page.waitForTimeout(2000)
    // A frame still held up here must end, or it would not be counted. Two frames later the record is whole.
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const seen=await page.evaluate(()=>({frames:__probe.frames.map(x=>[x.at,x.work]),calls:__calls,feet:__feet,marks:__probe.marks,backend:document.querySelector('canvas').dataset.backend,changed:window.__changed})),zero=await origin(cdp),events=JSON.parse((await b.stopTracing()).toString()).traceEvents
    const r=(x,n=0)=>+x.toFixed(n),moved=Math.hypot(z[1]-a[1],z[3]-a[3]),stood=soft&&moved<=.2
    const long=seen.frames.slice(1).map(([t],k)=>({from:seen.frames[k][0],to:t,work:seen.frames[k][1]})).filter(x=>x.to>a[0]-300&&x.from<a[0]+2000&&(x.to-x.from>200||stood&&x.to-x.from>60)).map(x=>({after:r(x.from-a[0]),gap:r(x.to-x.from),work:r(x.work),
      calls:seen.calls.filter(c=>c[0]+c[1]>x.from-60&&c[0]<x.to).map(([t,d,...n])=>[r(t-a[0]),r(d),...n]),
      trace:events.filter(e=>e.ph==='X'&&e.dur>15000&&e.ts<zero+x.to*1000&&e.ts+e.dur>zero+x.from*1000).map(e=>[r((e.ts-zero)/1000-a[0]),r(e.dur/1000),e.name,e.pid+':'+e.tid,JSON.stringify(e.args).slice(0,160)]).sort((p,q)=>q[1]-p[1]).slice(0,40)}))
    const longest=Math.max(...seen.frames.slice(1).map(([t],k)=>[seen.frames[k][0],t]).filter(([x,y])=>y>a[0]&&x<a[0]+2000).map(([x,y])=>y-x))
    console.log(name,i+1,seen.backend,'walked',moved.toFixed(2),'in',r(z[0]-a[0]),'ms, longest',r(longest),stood?'STANDS':'',seen.changed?'shaders changed/not '+seen.changed.join('/'):'',errors.length?errors:'')
    const sync=seen.calls.filter(c=>c[0]>a[0]-100&&c[2]==='createRenderPipeline');console.log('  pipelines made in a draw:',sync.map(c=>r(c[0]-a[0])+' '+c[3]).join(', ').slice(0,500))
    if(long.length||stood){const file=`${out}/${name}-${Date.now()%1e7}.json`;writeFileSync(file,JSON.stringify({a,z,moved,marks:seen.marks,feet:seen.feet.filter(x=>x[0]>a[0]-300&&x[0]<z[0]+300).map(([t,p])=>[r(t-a[0]),p&&p.map(v=>r(v,2))]),keys:seen.calls.filter(c=>/key|blur|visib/.test(c[2])).map(c=>[r(c[0]-a[0]),c[2],c[3]]),long},null,1));console.log('  recorded',file,JSON.stringify(long.map(x=>[x.after,x.gap,x.work])))}
  }finally{await b.close()}
}
await site.close()
