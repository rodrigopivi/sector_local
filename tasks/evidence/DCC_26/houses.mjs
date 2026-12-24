// Faces in the same place inside single houses, in wall coordinates: u along, y up, v out.
//   node tasks/evidence/DCC_26/houses.mjs QUERY LINES TYPE baked|near|far
import {createServer} from 'vite'
import {baked,overlaps,lookout,placed} from './overlap.mjs'
const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
globalThis.location={search:'?play&parts=baked'+(process.argv[2]??'')}
const {drawDesign}=await v.ssrLoadModule('/src/northPilot/build.ts'),{streetBatch}=await v.ssrLoadModule('/src/streetFacade.ts'),{shopSigns}=await v.ssrLoadModule('/src/santaCatalina/shops.ts')
const hp=await v.ssrLoadModule('/src/houseParts.ts'),mode=process.argv[5]??'baked'
const kinds=new Map();let bad=0,n=0
for(const s of ['jerusalen','moran','grau','chili','bolivar'])for(const h of (await v.ssrLoadModule(`/src/${s}/build.ts`)).houses){
  const kit=mode==='baked'?undefined:hp.houseParts(),m=streetBatch(true,false,kit),g=streetBatch(false,true),sg=shopSigns(),w={x:0,z:0,nx:0,nz:1,width:h.wall.width};drawDesign(m,g,sg,w,h);const q=sg.build(()=>0);let extra=[];if(kit){kit.lift(0);const o=kit.mesh();o.onBeforeRender(null,null,{isPerspectiveCamera:true,matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,2,mode==='near'?5:40,1]}});extra=placed(o,hp)}
  const tri=[...baked(m.mesh().geometry,'stone'),...extra,...baked(g.mesh().geometry,'glass'),...(q?baked(q.geometry,'signs'):[])]
  const r=overlaps(tri,lookout([{...w,y:0}]));n++;if(r.length)bad++
  const box=t=>{const f=k=>[Math.min(...t.p.map(p=>p[k])),Math.max(...t.p.map(p=>p[k]))].map(v=>v.toFixed(2)).join('..');return `${t.from}/${t.finish}/${t.colour.map(v=>Math.round(v/16).toString(16)).join('')} u${f(0)} y${f(1)} v${f(2)}`}
  for(const f of r){const st=h.style??'first',c=t=>`${t.finish}/${t.from}`,k=[st,...[c(f.a),c(f.b)].sort(),'n'+f.n.map(v=>v.toFixed(0)).join(),'v'+(Math.abs(f.n[2])>.5?f.at[2].toFixed(2):'')].join(' '),e=kinds.get(k)??{n:0,area:0,ex:`${box(f.a)}  ||  ${box(f.b)}  gap ${(f.gap*1e3).toFixed(1)} W${w.width.toFixed(1)}`};e.n++;e.area+=f.area;kinds.set(k,e)}}
console.log(n,'houses',bad,'with faults');for(const [k,e] of [...kinds].sort((a,b)=>b[1].area-a[1].area).filter(([k])=>!process.argv[4]||k.startsWith(process.argv[4])).slice(0,+(process.argv[3]??60)))console.log(e.n,e.area.toFixed(2),k,'\n     ',e.ex)
await v.close()
