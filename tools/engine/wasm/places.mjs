// The same questions on the page and in a worker, in JavaScript and in WASM. Also calls, first use, faults and memory.
//   node tools/engine/wasm/places.mjs OUT.json
import {writeFileSync} from 'node:fs';import {machine,about} from '../profile/open.mjs';import {make,serve,launch,open,sum} from './open.mjs'
const [out]=process.argv.slice(2),dist='qa-output/ENG_03/dist';await make(dist)
const site=await serve(dist),map=(o,f)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,f(v)]));let b=await launch()
const result={about:await about(b)}
try{
  let p=await open(await b.newContext(),site.url)
  const r=await p.evaluate(()=>__wasm.places([1,16,271,4096,65536],15));result.places={...r,result:map(r.result,row=>map(row,o=>map(o,sum)))}
  result.calls=map((await p.evaluate(()=>__wasm.calls())).out,sum)
  const v=await p.evaluate(()=>new URL(__wasm.files.vector,document.querySelector('script[src]').src).href);result.faults={}
  for(const [n,q] of Object.entries({right:'',text:'?type=text/plain',octet:'?type=application/octet-stream',cut:'?bytes=700',page:'?page'}))result.faults[n]=await p.evaluate(u=>__wasm.fault(u),v+q)
  result.faults.missing=await p.evaluate(u=>__wasm.fault(u),site.url+'nothing.wasm')
  await b.close()
  // With this switch the browser counts its memory at once and not some day.
  result.memory=[];for(let i=0;i<3;i++){b=await launch(['--enable-blink-features=ForceEagerMeasureMemory']);p=await open(await b.newContext(),site.url);result.memory.push(await Promise.race([p.evaluate(()=>__wasm.memory()).catch(e=>e.message),new Promise(r=>setTimeout(r,8000,'no answer'))]));await b.close()}
  // A new browser each time, then the same browser again.
  const cold=[],warm=[];for(let i=0;i<7;i++){b=await launch();const c=await b.newContext();cold.push(await (await open(c,site.url)).evaluate(()=>__wasm.first()));warm.push(await (await open(c,site.url)).evaluate(()=>__wasm.first()));await b.close()}
  const col=a=>Object.fromEntries(Object.keys(a[0]).map(k=>[k,sum(a.map(x=>x[k]))]));result.first={cold:col(cold),warm:col(warm)}
  result.after=machine();writeFileSync(out,JSON.stringify(result,null,1))
  for(const [m,row] of Object.entries(result.places.result)){console.log('\n'+m+' points, equal '+result.places.equal);console.table(map(row,o=>({ms:o.ms.median,p95:o.ms.p95,worst:o.ms.worst,page:o.page?.median})))}
  console.log(JSON.stringify([result.places.walls,result.places.squares,result.places.perSquare,result.calls,result.faults,result.memory],null,1));console.table(map(result.first.cold,o=>o));console.table(map(result.first.warm,o=>o))
}finally{await b.close();await site.close()}
