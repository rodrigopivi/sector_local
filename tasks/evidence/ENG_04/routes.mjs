// One walk from the pavement of San Francisco over Zela to a bench in the park, asked four ways, and the same for harder questions.
//   node tasks/evidence/ENG_04/routes.mjs OUT
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';import {brotliCompressSync,gzipSync} from 'node:zlib';import {city,judge,graph,bake,grid} from './city.mjs';import * as nav from './recast.mjs'
const out=process.argv[2];mkdirSync(out,{recursive:true});const C=await city(),ms=f=>{const t=performance.now(),v=f();return [v,+(performance.now()-t).toFixed(1)]},result={};await nav.start(new WebAssembly.Module(readFileSync('node_modules/@recast-navigation/wasm/dist/recast-navigation.wasm.wasm')))
const [G,bakeGrid]=ms(()=>bake(C)),[shape,sampling]=ms(()=>nav.shape(C)),[mesh,bakeMesh]=ms(()=>nav.build(shape,C)),plain=grid(G),recast=nav.open(mesh.bytes),paths=graph(C),size=b=>({raw:b.length,gzip:gzipSync(b,{level:9}).length,brotli:brotliCompressSync(b).length})
// Neighbouring heights are nearly equal: store the differences.
const packed=Buffer.alloc(G.data.length*2);for(let i=0,last=0;i<G.data.length;i++){packed.writeInt16LE((G.data[i]-last)<<16>>16,2*i);last=G.data[i]}
result.files={grid:{...size(packed),squares:G.data.length,bakeMs:bakeGrid},recast:{...size(Buffer.from(mesh.bytes)),polygons:mesh.polys,triangles:shape.tris.length/3,sampleMs:sampling,bakeMs:bakeMesh},graph:{points:paths.nodes.length,links:paths.links}}
writeFileSync(out+'/mesh.bin',mesh.bytes);writeFileSync(out+'/grid.bin',packed)
const today=(from,to,avoid)=>{const s=C.N.createNavigation({ground:C.ground,clear:C.clear,bounds:C.bounds}).search(from,to,avoid);let p;while((p=s.advance(4000))===undefined);return p&&[from,...p]}
const seat=C.W.BENCH_SPOTS[0],P=(x,z)=>({x,z,y:C.ground({x,z})}),at=(id,s)=>{const r=C.P.measure(C.W.DISTRICT_ROUTES[id]);const q=r.at(s*r.total);return P(q.x,q.z)},bench=P(...seat.approach)
const questions={'street to bench':[at('sf-left-3',.35),bench],'other pavement to bench':[at('sf-right-3',.35),bench],'street to church door':[at('sf-left-3',.8),at('sf-door',.95)],'atrium to bench':[at('sf-atrium',.5),bench],'across the park':[at('park-west-1',.2),at('park-east-3',.8)],'into a flower bed':[at('sf-left-3',.8),P(15,-449)],'inside a house':[at('sf-left-3',.8),P(88,-380)]}
result.questions={}
for(const [name,[from,to]] of Object.entries(questions)){const row=result.questions[name]={};for(const [who,f] of Object.entries({authored:()=>paths.ask(from,to),today:()=>today(from,to),grid:()=>plain.ask(from,to),recast:()=>recast.ask(from,to)})){const [p,t]=ms(f);row[who]=p?{...judge(C,p),points:p.length,ms:t}:{none:true,ms:t};if(p)row[who].path=p.map(q=>[+q.x.toFixed(2),+q.z.toFixed(2)])}}
for(const [n,row] of Object.entries(result.questions)){console.log('\n'+n);console.table(Object.fromEntries(Object.entries(row).map(([k,{path,...v}])=>[k,v])))}
console.log(JSON.stringify(result.files,null,1),JSON.stringify(seat),C.clear(15,-449),C.clear(88,-380),C.ground(P(15,-449)),C.ground(P(88,-380)))
writeFileSync(out+'/routes.json',JSON.stringify(result));await C.close();process.exit()
