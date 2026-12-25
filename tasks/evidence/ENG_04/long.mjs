// The question of the roadmap: from the Plaza to the park of San Francisco and onto a bench. Also what the larger surface costs.
//   node tasks/evidence/ENG_04/long.mjs OUT.json
import {readFileSync,writeFileSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {city,judge,graph,bake,grid} from './city.mjs';import * as nav from './recast.mjs'
await nav.start(new WebAssembly.Module(readFileSync('node_modules/@recast-navigation/wasm/dist/recast-navigation.wasm.wasm')))
const C=await city({x0:-75,x1:92,z0:-486,z1:41}),P=(x,z)=>({x,z,y:C.ground({x,z})}),from=P(14.2,13.9),to=P(...C.W.BENCH_SPOTS[0].approach),out={},ms=f=>{const t=performance.now(),v=f();return [v,+(performance.now()-t).toFixed(1)]}
const put=(n,f)=>{let p;const t=[];for(let i=0;i<6;i++){const [v,m]=ms(f);p=v;t.push(m)}out[n]=p?{...judge(C,p),first:t[0],again:t[3]}:{none:true,first:t[0],again:t[3]};if(p)out[n].path=p.map(q=>[+q.x.toFixed(2),+q.z.toFixed(2)])}
const paths=graph(C),own=C.N.createNavigation({ground:C.ground,clear:C.clear,bounds:C.bounds}),[G,bakeMs]=ms(()=>bake(C)),plain=grid(G)
put('authored',()=>paths.ask(from,to));put('today',()=>{const s=own.search(from,to);let p;while((p=s.advance(4000))===undefined);return p&&[from,...p]});put('grid',()=>plain.ask(from,to))
const [S,sampleMs]=ms(()=>nav.shape(C)),[mesh,buildMs]=ms(()=>nav.build(S,C)),m=nav.open(mesh.bytes);put('recast',()=>m.ask(from,to))
const d=Buffer.alloc(2*G.data.length);for(let i=0,l=0;i<G.data.length;i++){d.writeInt16LE((G.data[i]-l)<<16>>16,2*i);l=G.data[i]}
out.files={gridRaw:d.length,gridGzip:gzipSync(d,{level:9}).length,bakeMs,meshRaw:mesh.bytes.length,meshGzip:gzipSync(mesh.bytes,{level:9}).length,polygons:mesh.polys,sampleMs,buildMs}
console.table(Object.fromEntries(['authored','today','grid','recast'].map(k=>[k,(({path,...v})=>v)(out[k])])));console.log(out.files,plain.seen);writeFileSync(process.argv[2],JSON.stringify(out));await C.close();process.exit()
