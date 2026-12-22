// Start of play and frame times of two production builds, in turn, nothing else running.
//   node tasks/evidence/GEN_53/measure.mjs build DIST [one]
//   node tasks/evidence/GEN_53/measure.mjs run ONE_DIST ALL_DIST gpu|gl [low|high]
// "one" is the same code with only the first resident. A fixed camera sees the middle of the plaza.
import {chromium} from 'playwright-core';import {createServer} from 'node:http';import {existsSync,readFileSync} from 'node:fs';import {join,extname} from 'node:path';import {loadavg} from 'node:os'
const [command,a,c,mode='gpu',tier='low']=process.argv.slice(2)
if(command==='build'){
  const {build}=await import('vite'),swap=(code,x,y)=>{if(!code.includes(x))throw Error('missing '+x);return code.replace(x,y)}
  await build({plugins:[{name:'hooks',enforce:'pre',transform(code,id){if(c==='one'&&/arequipa\/visitor\.ts$/.test(id))return swap(code,'cast:readonly Member[]=members)','cast:readonly Member[]=members.slice(0,1))')
    if(/arequipa\/start\.ts$/.test(id)){code=swap(code,'if(import.meta.env.DEV)Object.assign(window,{__visitor:','Object.assign(window,{__visitor:');return swap(code,'lighting.render(moved||framing)',';(window as any).__walk=walk;(window as any).__frame?.(camera);lighting.render(true)')}}}],build:{outDir:a,emptyOutDir:false},logLevel:'error'});process.exit()
}
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'},b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
async function one(kind){const dist=kind==='one'?a:c,want=kind==='one'?1:4
  const site=createServer((q,s)=>{const f=join(dist,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(dist)||!existsSync(f)){s.writeHead(404).end();return}s.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'}).end(readFileSync(f))})
  await new Promise(r=>site.listen(0,'127.0.0.1',r));const p=await b.newPage({viewport:{width:960,height:600}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(([gl,want])=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});const raf=requestAnimationFrame.bind(window),t=window.__t={},now=()=>performance.now();window.__log=[];let last=0
    window.requestAnimationFrame=f=>raf(x=>{const s=now();f(x);const ms=now()-s,l=window.__log;if(x===last){if(l.length)l.at(-1)[1]+=ms}else{l.push([x-last,ms]);last=x}
      if(window.__walk?.feet&&!t.playing){t.playing=now();l.length=0}if(document.querySelector('canvas')?.dataset.residents==='ready')t.crowd??=now();if((window.__visitors?.length??0)>=want&&window.__visitors.every(v=>v.shown))t.everyone??=now()})},[mode==='gl',want])
  await p.goto(`http://127.0.0.1:${site.address().port}/?play&quality=${tier}`);await p.waitForFunction(()=>window.__t.crowd&&window.__t.everyone&&performance.now()-window.__t.playing>6500,null,{timeout:60000})
  const early=await p.evaluate(()=>{let t=0;const l=window.__log.filter(e=>(t+=e[0])<6000);return {slow:l.filter(e=>e[0]>25).length,longest:Math.round(Math.max(...l.map(e=>e[0])))}})
  await p.evaluate(()=>{window.__frame=c=>{c.position.set(0,4,30);c.lookAt(0,1,0);c.updateMatrixWorld()}});await p.waitForTimeout(2500);await p.evaluate(()=>{window.__log.length=0});await p.waitForTimeout(6000)
  const r=await p.evaluate(()=>{const l=window.__log.slice(1),q=(k,x)=>{const v=l.map(e=>e[k]).sort((a,b)=>a-b);return +v[Math.floor((v.length-1)*x)].toFixed(1)};return {...Object.fromEntries(Object.entries(window.__t).map(([k,v])=>[k,Math.round(v)])),frames:l.length,missed:l.filter(e=>e[0]>25).length,script50:q(1,.5),script95:q(1,.95)}})
  await p.close();site.close();console.log(JSON.stringify({mode,tier,kind,load:+loadavg()[0].toFixed(1),...early,...r,errors}))}
for(const k of ['one','all','all','one'])await one(k);await b.close()
