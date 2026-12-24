// How much memory each kind of part takes across the generated houses. No browser: it draws every house again and
// books each vertex to the function that asked for it.
//   node tasks/evidence/CORE_40/kinds.mjs
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>vite.ssrLoadModule('/src/'+p)
const {drawDesign}=await load('northPilot/build.ts'),{streetBatch}=await load('streetFacade.ts'),{shopSigns}=await load('santaCatalina/shops.ts')
const kits=Object.fromEntries((await Promise.all(['balcony','doorway'].map(async f=>Object.entries((await load(`northPilot/${f}.json`)).default).map(([n,p])=>[n,p,f])))).flat().map(([n,p,f])=>[n,{p,f}]))
const named=new Map(Object.entries(kits).map(([n,{p,f}])=>[p,f+' '+n]))
Error.stackTraceLimit=30
// The innermost of these names wins.
const known=['blossom','windowBox','rail','fitting','course','stock','doors','pilaster','parapet','balusters','gallery','timberBalcony','doorway','lantern','board','grille','balcony','opening','elevation','plinth','base','cornice','band','drawHouse','front']
/** Vertices as they lie on the card after CORE_35: 36 bytes, and a triangle corner takes 4. */
const V=36,I=4,rows=new Map(),per=new Map(),lists={}
const book=(kind,v,i)=>{const r=rows.get(kind)??{n:0,v:0,i:0,houses:new Set()};r.n++;r.v+=v;r.i+=i;r.houses.add(at);rows.set(kind,r)}
let at='',total=0
for(const street of ['jerusalen','moran','grau','chili','bolivar']){
  const {houses}=await load(street+'/build.ts');lists[street]=houses.length
  for(const h of houses){
    at=h.id;total++
    const m=streetBatch(true),g=streetBatch(false,true)
    const wrap=(b,glass)=>{for(const f of ['box','raised','petal','form','windowPane']){const real=b[f];b[f]=(...a)=>{
      // Count what this call adds from its arguments: a flat box is one face.
      const names=new Error().stack.split('\n').map(l=>/at (?:Object\.|Module\.)?(\w+)/.exec(l)?.[1]),who=names.find(n=>known.includes(n))??'mass and lamps'
      let v,i
      if(f==='form'){v=a[0].position.length/3;i=a[0].index.length;real(...a);return book('form: '+named.get(a[0]),v,i)}
      if(f==='box'){const d=a[7],infill=a[9];v=d?24:4;i=d?36:6
        if(infill&&infill!=='ashlar')v-=infill==='pier'||infill==='surround'&&a[6]>a[5]?12:infill==='head'||infill==='sill'?16:infill==='plinth'?8:4,i=v*1.5
        const tint=a[8],flat=d?'box':'flat',what=infill?'stone':tint===0x292929?'iron':'plain'
        real(...a);return book(`${who}: ${what} ${flat}`,v,i)}
      v={raised:8,petal:5,windowPane:4}[f];i={raised:30,petal:12,windowPane:6}[f];real(...a);book(`${who}: ${f}`,v,i)}}}
    wrap(m);wrap(g,true)
    drawDesign(m,g,shopSigns(),h.wall,h)
    const size=[m,g].reduce((s,b)=>{const q=b.mesh(undefined).geometry;return s+q.getAttribute('position').count*V+(q.index?.count??0)*I},0)
    const s=per.get(h.style??'first look')??[0,0];s[0]++;s[1]+=size;per.set(h.style??'first look',s)
  }
}
const mb=b=>(b/1e6).toFixed(2),all=[...rows.values()].reduce((s,r)=>s+r.v*V+r.i*I,0)
console.log(total,'houses',JSON.stringify(lists),mb(all),'MB booked')
console.log([...per].sort((a,b)=>b[1][1]-a[1][1]).map(([k,[n,b]])=>`${k} x${n} ${mb(b)} MB, ${mb(b/n)} each`).join('\n'))
console.log('kind | copies | houses | vertices | MB baked | MB as 40-byte copies')
for(const [k,r] of [...rows].sort((a,b)=>b[1].v*V+b[1].i*I-a[1].v*V-a[1].i*I))console.log(k,'|',r.n,'|',r.houses.size,'|',r.v,'|',mb(r.v*V+r.i*I),'|',mb(r.n*40))
await vite.close()
