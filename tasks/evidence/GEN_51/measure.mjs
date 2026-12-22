// Frame times before, with and after the resident, in one load of a production build.
//   node tasks/evidence/GEN_51/measure.mjs build DIST
//   node tasks/evidence/GEN_51/measure.mjs run DIST OUT [gpu|gl] [low|high]     one at a time, nothing else running
// The clip pack is held back until "before" has been measured. The camera is fixed.
import {writeFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs';import {join,extname} from 'node:path';import {createServer} from 'node:http';import {loadavg} from 'node:os'
const [command,dist,out,mode='gpu',tier='low']=process.argv.slice(2)
if(command==='build'){
  const {build}=await import('vite'),swap=(code,a,b)=>{if(!code.includes(a))throw Error('missing '+a);return code.replace(a,b)}
  const hooks={name:'review-hooks',enforce:'pre',transform(code,id){if(/arequipa\/start\.ts$/.test(id)){
    code=swap(code,'if(import.meta.env.DEV)Object.assign(window,{__visitor:visitor})','Object.assign(window,{__visitor:visitor})')
    return swap(code,'lighting.render(moved||framing)',';(window as any).__walk=walk;(window as any).__frame?.(camera);lighting.render(true)')}}}
  await build({plugins:[hooks],build:{outDir:dist,emptyOutDir:false},logLevel:'error'});process.exit()
}
const {chromium}=await import('playwright-core'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'}
const site=createServer((q,s)=>{const f=join(dist,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(dist)||!existsSync(f)){s.writeHead(404).end();return}s.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'}).end(readFileSync(f))})
await new Promise(r=>site.listen(0,'127.0.0.1',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),p=await b.newPage({viewport:{width:960,height:600}}),errors=[];let release;const gate=new Promise(r=>release=r)
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,200))})
await p.route('**/clips-*.bin',async r=>{await gate;await r.continue()})
await p.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
  const raf=requestAnimationFrame.bind(window);let log=null,last=0
  window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);const ms=performance.now()-a;if(log){if(t===last){if(log.length)log.at(-1)[1]+=ms}else{if(last)log.push([t-last,ms]);last=t}}})
  window.__sample=async ms=>{log=[];last=0;await new Promise(r=>setTimeout(r,ms));const l=log;log=null;const q=(k,x)=>{const v=l.map(e=>e[k]).sort((a,b)=>a-b);return +v[Math.min(v.length-1,Math.floor(v.length*x))].toFixed(2)};return {frames:l.length,p50:q(0,.5),p95:q(0,.95),worst:q(0,1),cpu50:q(1,.5),cpu95:q(1,.95),cpuWorst:q(1,1)}}},mode==='gl')
const r={mode,tier,load:loadavg()[0].toFixed(1)}
try{
  await p.goto(`http://127.0.0.1:${site.address().port}/?play&quality=${tier}`);await p.waitForFunction(()=>window.__walk?.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:60000})
  await p.evaluate(()=>{window.__frame=c=>{c.position.set(17,2.2,22);c.lookAt(13.5,.9,14);c.updateMatrixWorld()}});await p.waitForTimeout(6000)
  r.before=await p.evaluate(()=>window.__sample(7000));const loading=p.evaluate(()=>window.__sample(4000));release();r.loading=await loading
  await p.waitForFunction(()=>window.__visitor?.shown,null,{timeout:20000})
  await p.evaluate(()=>window.__visitor.visitor.reset({x:14.2,z:16.5}));await p.waitForTimeout(1500)
  r.with=await p.evaluate(()=>window.__sample(7000));r.doing=await p.evaluate(()=>window.__visitor.visitor.state.doing);await p.evaluate(()=>window.__visitor.dispose());await p.waitForTimeout(1000)
  r.after=await p.evaluate(()=>window.__sample(7000));r.renderer=await p.evaluate(()=>document.querySelector('canvas').dataset.renderer??null)
}catch(e){errors.push(e.message)}
r.errors=errors;mkdirSync(out,{recursive:true});writeFileSync(join(out,`measure-${mode}-${tier}.json`),JSON.stringify(r,null,1)+'\n');console.log(JSON.stringify(r));await b.close();site.close()
