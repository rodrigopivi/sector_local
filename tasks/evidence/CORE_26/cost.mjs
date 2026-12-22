// Frame times of two review builds (GEN_51's measure.mjs build DIST), in turn, nothing else running.
//   node tasks/evidence/CORE_26/cost.mjs BEFORE AFTER
import {chromium} from 'playwright-core';import {createServer} from 'node:http';import {existsSync,readFileSync} from 'node:fs';import {join,extname} from 'node:path'
const dists=process.argv.slice(2,4),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'},b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
async function one(mode,i){const dist=dists[i]
  const site=createServer((q,s)=>{const f=join(dist,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(dist)||!existsSync(f)){s.writeHead(404).end();return}s.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'}).end(readFileSync(f))})
  await new Promise(r=>site.listen(0,'127.0.0.1',r));const p=await b.newPage({viewport:{width:960,height:600}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});const raf=requestAnimationFrame.bind(window);window.__log=[];let last=0
    window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);const ms=performance.now()-a,l=window.__log;if(t===last){if(l.length)l.at(-1)[1]+=ms}else{l.push([t-last,ms]);last=t}})},mode==='gl')
  await p.goto(`http://127.0.0.1:${site.address().port}/?play&quality=low`);await p.waitForFunction(()=>window.__walk?.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:60000})
  await p.evaluate(()=>{window.__frame=c=>{c.position.set(17,2.2,22);c.lookAt(13.5,.9,14);c.updateMatrixWorld()}});await p.waitForTimeout(6000);await p.evaluate(()=>{window.__log.length=0});await p.waitForTimeout(6000)
  const r=await p.evaluate(()=>{const l=window.__log.slice(1),q=(k,x)=>{const v=l.map(e=>e[k]).sort((a,b)=>a-b);return +v[Math.floor((v.length-1)*x)].toFixed(2)};return {frames:l.length,missed:l.filter(e=>e[0]>25).length,p95:q(0,.95),script50:q(1,.5),script95:q(1,.95)}})
  await p.close();site.close();console.log(JSON.stringify({mode,build:['before','after'][i],...r,errors}))}
for(const mode of ['gpu','gl'])for(const i of [0,1,1,0])await one(mode,i);await b.close()
