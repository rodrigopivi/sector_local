// What a browser pays before the first stone flies, the size of the files, and the map. Run try.mjs first.
//   node tasks/evidence/ENG_05/start.mjs TRY_DIR OUT
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';import {brotliCompressSync,gzipSync} from 'node:zlib';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url'
import {build} from 'vite';import {serve,launch,sum} from '../../../tools/engine/wasm/open.mjs';import {about} from '../../../tools/engine/profile/open.mjs'
const [from,out]=process.argv.slice(2),root=fileURLToPath(new URL('.',import.meta.url)),dist='qa-output/ENG_05/dist';mkdirSync(out,{recursive:true})
await build({configFile:false,root,base:'./',build:{outDir:resolve(dist),emptyOutDir:true,assetsInlineLimit:0,target:'es2022',rollupOptions:{input:join(root,'page.html')}},logLevel:'error'})
const site=await serve(dist,[]),names=['plain','rapier','jolt'],runs={plain:[],rapier:[],jolt:[]},result={files:{}}
for(const f of readdirSync(dist+'/assets')){const b=readFileSync(join(dist,'assets',f));result.files[f.replace(/-[\w-]{8}\./,'.')]={raw:b.length,gzip:gzipSync(b,{level:9}).length,brotli:brotliCompressSync(b).length}}
const page=async b=>{const g=await (await b.newContext()).newPage();g.on('pageerror',e=>console.log('PAGE',e.message));await g.goto(site.url+'page.html');await g.waitForFunction(()=>window.__first);return g}
try{
  for(let i=0;i<7;i++)for(let k=0;k<3;k++){const n=names[(i+k)%3],b=await launch();result.about??=await about(b);try{runs[n].push(await (await page(b)).evaluate(n=>__first(n),n))}finally{await b.close()}}
  for(const n of names)result[n]=Object.fromEntries(['load','open','first','worst','z'].map(k=>[k,sum(runs[n].map(r=>r[k]))]))
  const b=await launch();try{const u=await (await page(b)).evaluate(o=>__map(o),{names:['stairs','wall, 30 deg','inside corner','gap 0.70','gap 0.60','thin post'],paths:JSON.parse(readFileSync(from+'/paths.json','utf8'))});writeFileSync(out+'/map.jpg',Buffer.from(u.split(',')[1],'base64'))}finally{await b.close()}
  writeFileSync(out+'/start.json',JSON.stringify(result,(k,v)=>typeof v==='number'?+v.toFixed(3):v,1));for(const n of names)console.log(n,['load','open','first','worst','z'].map(k=>k+' '+result[n][k].median.toFixed(2)).join(' '));console.log(result.files,result.about)
}finally{await site.close()}
process.exit()
