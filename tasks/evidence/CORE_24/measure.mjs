// The city with Three's own glow (before) and with src/bloom.ts (after).
//   node tasks/evidence/CORE_24/measure.mjs OUT build          two builds from this tree
//   node tasks/evidence/CORE_24/measure.mjs OUT heap [SECONDS] memory and listeners, the four combinations together
//   node tasks/evidence/CORE_24/measure.mjs OUT frames         frame times, one at a time, with no other GPU work
//   node tasks/evidence/CORE_24/measure.mjs OUT views          the same view from both
import {createServer} from 'node:http'
import {existsSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {join,resolve,extname,sep} from 'node:path'
import {build} from 'vite'
import {chromium} from 'playwright-core'
const [out,what,seconds='40']=process.argv.slice(2);if(!what)throw Error('usage: measure.mjs OUT build|heap|frames|views')
const KINDS=['before','after'],MODES=['gpu','gl'],types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml'}
if(what==='build'){
  process.env.NODE_ENV='development'
  for(const kind of KINDS)await build({mode:'development',logLevel:'error',build:{outDir:resolve(out,kind),emptyOutDir:true,minify:'esbuild'},
    plugins:kind==='before'?[{name:'stock-glow',enforce:'pre',resolveId(id,from){if(id==='./bloom'&&from?.endsWith('/src/lighting.ts'))return this.resolve('three/addons/tsl/display/BloomNode.js',from)}}]:[]})
  process.exit(0)
}
const serve=dir=>new Promise(done=>{const root=resolve(dir),s=createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname),f=join(root,p==='/'?'index.html':p);if(!f.startsWith(root+sep)||!existsSync(f)||!statSync(f).isFile()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});s.listen(0,'127.0.0.1',()=>done(s))})
async function city(kind,mode,use){
  const s=await serve(join(out,kind)),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-precise-memory-info','--js-flags=--expose-gc']})
  try{
    const p=await b.newPage({viewport:{width:960,height:600}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await p.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)},mode==='gl')
    await p.goto(`http://127.0.0.1:${s.address().port}/?quality=low`);await p.waitForFunction(()=>window.__residents?.ready&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:120000});await p.waitForTimeout(8000)
    return {kind,mode,...await use(p,b),errors}
  }finally{await b.close();s.close()}
}
const result=[]
if(what==='heap'){
  result.push(...await Promise.all(KINDS.flatMap(k=>MODES.map(m=>city(k,m,async p=>{
    const heap=()=>p.evaluate(()=>{gc();gc();return +(performance.memory.usedJSHeapSize/1048576).toFixed(2)}),mb=[await heap()]
    for(let i=0;i<4;i++){await p.waitForTimeout(+seconds*250);mb.push(await heap())}
    return {seconds:+seconds,mb,mbPerMinute:+((mb.at(-1)-mb[0])*60/seconds).toFixed(2)}
  })))))
}else if(what==='frames'){
  for(const m of MODES)for(const k of [...KINDS,...KINDS])result.push(await city(k,m,async p=>p.evaluate(()=>new Promise(done=>{const t=[];let last;const f=now=>{if(last)t.push(now-last);last=now;if(t.length<600)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);const at=q=>+t[Math.min(t.length-1,Math.floor(t.length*q))].toFixed(1);done({frames:t.length,medianMs:at(.5),p95Ms:at(.95),worstMs:at(1)})}};requestAnimationFrame(f)}))))
}else if(what==='views'){
  await Promise.all(KINDS.flatMap(k=>MODES.map(m=>city(k,m,async p=>{await p.screenshot({path:join(out,`${k}-${m}.png`)});return {}}))))
}
for(const r of result)console.log(JSON.stringify(r))
if(result.length)writeFileSync(join(out,what+'.json'),JSON.stringify(result,null,1)+'\n')
