// Counts what the study fronts cost, shared and copied. node tasks/evidence/DCC_06/cost.mjs
import {createServer} from 'vite';import {gzipSync} from 'node:zlib';import {readFileSync} from 'node:fs'
const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {names,parts,partGeometry,triangles}=await v.ssrLoadModule('/src/houseKit/index.ts'),{streetBatch}=await v.ssrLoadModule('/src/streetFacade.ts'),{front,today,widths}=await v.ssrLoadModule('/tasks/evidence/DCC_06/fronts.mjs'),{filling}=await v.ssrLoadModule('/tasks/evidence/DCC_06/kit.mjs')
const kb=b=>+(b/1e3).toFixed(1),mb=b=>+(b/1e6).toFixed(1)
const size=g=>[...Object.values(g.attributes),g.index].reduce((a,x)=>a+x.array.byteLength,0)+4*g.attributes.position.count // + stoneFinish
const own=n=>['near','far'].map(l=>size(partGeometry(n,l)))
console.log('part|near|far|KB near|KB far');for(const n of names)console.log([n,triangles(n),triangles(n,'far'),...own(n).map(kb)].join('|'))
const file=readFileSync('src/houseKit/parts.json');console.log('file KB',kb(file.length),'gzip',kb(gzipSync(file).length))
const once=names.reduce((a,n)=>a+own(n)[0]+own(n)[1],0);console.log('all geometry once, KB',kb(once))
const all={near:0,far:0,copied:0,copiedFar:0,copies:0,wall:0,today:0,todayT:0,wallT:0},styles=Object.keys(widths)
console.log('type|copies|kinds|near|far|MB copied|wall triangles|today triangles|today MB')
for(const s of styles){
  const mesh=draw=>{const m=streetBatch(true),g=streetBatch(false,true),list=[];draw({m,g,parts,put:filling(n=>list.push(n))});const geo=m.mesh(undefined).geometry;return {list,t:geo.index.count/3,b:[...Object.values(geo.attributes),geo.index].reduce((a,x)=>a+x.array.byteLength,0)}}
  const n=mesh(k=>front(k,s,0)),o=mesh(k=>today(k,s,0)),sum=f=>n.list.reduce((a,p)=>a+f(p),0)
  const r={near:sum(p=>triangles(p)),far:sum(p=>triangles(p,'far')),copied:sum(p=>own(p)[0]),copiedFar:sum(p=>own(p)[1]),copies:n.list.length,wall:n.b,wallT:n.t,today:o.b,todayT:o.t}
  for(const k in r)all[k]+=r[k]/styles.length*650
  console.log([s,r.copies,new Set(n.list).size,r.near,r.far,mb(r.copied),n.t,o.t,mb(r.today)].join('|'))
}
console.log('650 houses, equal shares of the seven types:',JSON.stringify({copies:Math.round(all.copies),nearTriangles:Math.round(all.near),farTriangles:Math.round(all.far),sharedMB:mb(once+all.copies*80),copiedMB:mb(all.copied),copiedWithFarMB:mb(all.copied+all.copiedFar),wallMB:mb(all.wall),wallTriangles:Math.round(all.wallT),todayMB:mb(all.today),todayTriangles:Math.round(all.todayT)}))
await v.close()
