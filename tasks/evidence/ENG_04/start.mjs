// What a browser pays before the first answer, and the map of the ways. Run routes.mjs first.
//   node tasks/evidence/ENG_04/start.mjs ROUTES_DIR OUT
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';import {brotliCompressSync,gzipSync} from 'node:zlib';import {join,resolve} from 'node:path';import {fileURLToPath} from 'node:url'
import {build} from 'vite';import {serve,launch,sum} from '../../../tools/engine/wasm/open.mjs';import {about} from '../../../tools/engine/profile/open.mjs';import {city,bake} from './city.mjs'
const [from,out]=process.argv.slice(2),root=fileURLToPath(new URL('.',import.meta.url)),dist='qa-output/ENG_04/dist';mkdirSync(out,{recursive:true})
await build({configFile:false,root,base:'./',build:{outDir:resolve(dist),emptyOutDir:true,assetsInlineLimit:0,target:'es2022',rollupOptions:{input:join(root,'page.html'),external:['vite']}},logLevel:'error'})
const C=await city(),G=bake(C),routes=JSON.parse(readFileSync(from+'/routes.json','utf8')).questions,row=routes['street to bench'],ends=row.grid.path,p=([x,z])=>({x,z,y:C.ground({x,z})}),{data,dear,...surface}=G
const q={surface,road:C.zela,from:p(ends[0]),to:p(ends.at(-1))},site=await serve(dist,[from+'/grid.bin',from+'/mesh.bin']),result={files:{}},runs={plain:[],recast:[]},page=async b=>{const g=await (await b.newContext()).newPage();g.on('pageerror',e=>console.log('PAGE',e.message));await g.goto(site.url+'page.html');await g.waitForFunction(()=>window.__nav);return g}
for(const f of readdirSync(dist+'/assets')){const b=readFileSync(join(dist,'assets',f));result.files[f.replace(/-[\w-]{8}\./,'.')]={raw:b.length,gzip:gzipSync(b,{level:9}).length,brotli:brotliCompressSync(b).length}}
try{
  for(let i=0;i<7;i++)for(const w of i%2?['recast','plain']:['plain','recast']){const b=await launch();result.about??=await about(b);try{runs[w].push(await (await page(b)).evaluate(([w,q])=>__nav(w,q,false),[w,q]))}finally{await b.close()}}
  for(const w in runs)result[w]=Object.fromEntries(['load','open','first'].map(k=>[k,sum(runs[w].map(r=>r[k]))]));result.recast.heap=runs.recast[0].heap
  for(const w in runs){const l=[];for(let i=0;i<3;i++){const b=await launch(['--enable-blink-features=ForceEagerMeasureMemory']);try{l.push((await (await page(b)).evaluate(([w,q])=>__nav(w,q,true),[w,q])).memory)}finally{await b.close()}}result[w].memory=l}
  const b=await launch(),box={x0:10,x1:80,z0:-455,z1:-395},squares=[];for(let k=0;k<G.nz;k++)for(let i=0;i<G.nx;i++){const x=G.x0+i*G.cell,z=G.z0+k*G.cell;if(data[k*G.nx+i]!==-32768&&x>=box.x0&&x<box.x1&&z>=box.z0&&z<box.z1)squares.push([x,z,G.cell])}
  try{const u=await (await page(b)).evaluate(o=>__map(o),{box,road:C.zela,squares,ways:[['authored','#1f6f3a',row.authored.path],['today','#b0620a',row.today.path],['plain grid','#1c4fa8',row.grid.path],['Recast','#b3152b',row.recast.path]]});writeFileSync(out+'/map.jpg',Buffer.from(u.split(',')[1],'base64'))}finally{await b.close()}
  writeFileSync(out+'/start.json',JSON.stringify(result,null,1));console.log(JSON.stringify(result,null,1))
}finally{await site.close();await C.close()}
process.exit()
