// What any WASM file costs before its first call: bytes, and time to load it on the page, again on a second visit, in a worker, or by handing it over.
//   node tools/engine/wasm/modules.mjs OUT.json FILE.wasm...
import {readFileSync,writeFileSync} from 'node:fs';import {basename} from 'node:path';import {gzipSync,brotliCompressSync} from 'node:zlib';import {about} from '../profile/open.mjs';import {make,serve,launch,open,sum} from './open.mjs'
const [out,...files]=process.argv.slice(2),dist='qa-output/ENG_03/dist';await make(dist);const site=await serve(dist,files),result={modules:{}}
try{
  const runs={};for(const f of files)runs[f]=[]
  for(let i=0;i<7;i++)for(const f of i%2?[...files].reverse():files){
    const b=await launch();result.about??=await about(b)
    try{const c=await b.newContext(),url=site.url+'extra/'+basename(f),go=async u=>(await open(c,site.url)).evaluate(u=>__wasm.load(u),u),first=await go(url),wrong=await go(url+'?type=text/plain');await new Promise(r=>setTimeout(r,500));const second=await go(url)
      runs[f].push({first:first.compile,wrongType:wrong.compile,secondVisit:second.compile,handOver:first.hand,inWorker:first.compileInWorker})}finally{await b.close()}
  }
  for(const f of files){const a=readFileSync(f);result.modules[basename(f)]={raw:a.length,gzip:gzipSync(a,{level:9}).length,brotli:brotliCompressSync(a).length,...Object.fromEntries(Object.keys(runs[f][0]).map(k=>[k,sum(runs[f].map(r=>r[k]))]))}}
  writeFileSync(out,JSON.stringify(result,null,1));console.table(Object.fromEntries(Object.entries(result.modules).map(([n,m])=>[n,Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v.median??v]))])))
}finally{await site.close()}
