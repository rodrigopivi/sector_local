// Does loading him early slow the start?  node tasks/evidence/GEN_52/startup.mjs DIST [gpu|gl]
// DIST is measure.mjs's review build. Starts alternate with his module blocked and not.
import {chromium} from 'playwright-core';import {createServer} from 'node:http';import {existsSync,readFileSync} from 'node:fs';import {join,extname} from 'node:path'
const [dist,mode='gpu']=process.argv.slice(2),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}
const site=createServer((q,s)=>{const f=join(dist,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html'));if(!f.startsWith(dist)||!existsSync(f)){s.writeHead(404).end();return}s.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'}).end(readFileSync(f))})
await new Promise(r=>site.listen(0,'127.0.0.1',r));const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),rows={with:[],without:[]}
for(let i=0;i<3;i++)for(const kind of ['without','with']){
  const p=await b.newPage({viewport:{width:960,height:600}});if(kind==='without')await p.route('**/visitor-*.js',r=>r.abort())
  await p.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});const t=window.__t={slow:0,worst:0};let last=0;const now=()=>performance.now()
    const f=a=>{if(window.__walk?.feet){t.playing??=now();if(last&&a-t.playing<6000){const d=a-last;if(d>25)t.slow++;t.worst=Math.max(t.worst,d)}last=a}if(document.querySelector('canvas')?.dataset.residents==='ready')t.crowd??=now();if(window.__visitor?.shown)t.he??=now();requestAnimationFrame(f)};requestAnimationFrame(f)},mode==='gl')
  await p.goto(`http://127.0.0.1:${site.address().port}/?play&quality=low`);await p.waitForFunction(()=>window.__t.crowd&&performance.now()-window.__t.playing>6500,null,{timeout:40000})
  rows[kind].push(await p.evaluate(()=>Object.fromEntries(Object.entries(window.__t).map(([k,v])=>[k,Math.round(v)]))));await p.close()
}
for(const k of ['without','with'])console.log(JSON.stringify({mode,kind:k,starts:rows[k]}));await b.close();site.close()
