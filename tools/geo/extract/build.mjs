import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {extract,inside,pin} from './map.mjs'
import {toGround} from '../coordinates/frame.mjs'

const read=file=>JSON.parse(readFileSync(file))
const evidence=new URL('../../../tasks/evidence/',import.meta.url)
const source=process.argv[2]&&process.argv[2]!=='-'?pin(read(process.argv[2])):read(new URL('GEO_03/source.json',evidence))
const map=extract(source)
const out=process.argv[3]??'qa-output/GEO_03'
mkdirSync(out,{recursive:true})
function save(file,value){
  if(process.argv[2]&&resolve(process.argv[2])===resolve(out,file)) throw Error('Choose a separate output folder')
  const data=JSON.stringify(value)+'\n'
  writeFileSync(out+'/'+file,data)
  return createHash('sha256').update(data).digest('hex')
}
const points=new Map(source.nodes.map(n=>[n.id,toGround([n.lat,n.lon],'WGS84')]))
const ref6=read(new URL('REF_06/layout.json',evidence)).ways
const ref7=read(new URL('REF_07/route.json',evidence)).ways
const osm=id=>source.ways.find(w=>w.id===id).nodes
const path=ids=>ids.map(n=>points.get(n))
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const length=line=>line.slice(1).reduce((s,p,i)=>s+distance(p,line[i]),0)
const round=n=>Number(n.toFixed(3))
const routes={
  santa:[419739135,23994452,1487430464,1487430465,354948232],
  francisco:[532762161,557992128,1186024101,391465236]
}
function compare(ids,ref){
  // Each reference way must retain vertex order before comparing lengths.
  const lines=ids.map(id=>{
    const old=ref[id].xz??ref[id],line=path(osm(id))
    if(line.length!==old.length) throw Error('Review changed vertex count '+id)
    return {id,length:round(length(line)),reference:round(length(old)),
      maxDelta:round(Math.max(...line.map((p,i)=>distance(p,old[i]))))}
  })
  return lines
}
function profile(ids,crossings){
  const route=[]
  for(const id of ids){
    const nodes=[...osm(id)]
    if(points.get(nodes[0])[1]<points.get(nodes.at(-1))[1])nodes.reverse()
    if(route.length&&route.pop()!==nodes[0]) throw Error('Disconnected '+id)
    route.push(...nodes)
  }
  let last=-1
  return crossings.map(id=>{
    const shared=route.filter(n=>osm(id).includes(n))
    const i=route.indexOf(shared[0])
    if(shared.length!==1||i<=last) throw Error('Unexpected junction '+id)
    const leg=last<0?0:length(path(route.slice(last,i+1)))
    last=i
    return {id,node:route[i],xz:points.get(route[i]).map(round),leg:round(leg)}
  })
}
// Union on a 1 m sample grid. Only footprint coverage, never land availability.
function coverage(left,top,width,height){
  const cells=new Uint8Array(width*height)
  for(const {role,outer,inner} of map.areas){
    if(role!=='building')continue
    const xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1])
    const x0=Math.max(left,Math.floor(Math.min(...xs))),x1=Math.min(left+width,Math.ceil(Math.max(...xs)))
    const z0=Math.max(top,Math.floor(Math.min(...zs))),z1=Math.min(top+height,Math.ceil(Math.max(...zs)))
    for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){
      const p=[x+.5,z+.5]
      if(inside(p,outer)&&!inner.some(r=>inside(p,r)))cells[(z-top)*width+x-left]=1
    }
  }
  return cells.reduce((s,n)=>s+n,0)
}
const report={
  sourceHash:save('source.json',source),mapHash:save('pilot.json',map),
  nodes:source.nodes.length,ways:source.ways.length,relations:source.relations.length,
  streetWays:map.streets.length,buildings:map.areas.filter(a=>a.role==='building').length,
  protected:map.areas.filter(a=>a.protected).map(a=>a.id),holes:map.areas.reduce((s,a)=>s+a.inner.length,0),
  issues:map.issues,degreeOne:map.ends.map(id=>[id,...points.get(id).map(round)]),
  santa:profile(routes.santa,[127637373,23994451,23552136,23798530,110829876,23552137]),
  francisco:profile(routes.francisco,[127637373,23994451,23798530,110829876]),
  ref6:compare([...routes.francisco,402179849],ref6),
  ref7:compare([...routes.santa,405340982,405340991,405340992,432939230],ref7),
  footprintSamples:{west:coverage(-90,-432,60,311),east:coverage(37,-432,60,311)}
}
writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n')

// Drawing uses game axes, two pixels per metre. Clip only the illustration.
const geometry=line=>line.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')
const blocks=map.areas.map(a=>{
  const fill=a.role==='public'?'#abceb1':a.protected?'#d29860':'#d2c8b7'
  return '<path fill="'+fill+'" d="'+[a.outer,...a.inner].map(r=>'M'+geometry(r)+'Z').join(' ')+'"/>'
})
const roads=map.streets.map(w=>{
  const color=routes.santa.includes(w.id)?'#007872':routes.francisco.includes(w.id)?'#b63829':'#788593'
  return '<polyline stroke="'+color+'" stroke-width="'+(color==='#788593'?1.15:3.2)+'" points="'+geometry(w.line)+'"/>'
})
const notes=[[-116,-385,'Santa Catalina'],[103,-461,'San Francisco'],[0,-99,'Catedral'],[0,3,'Plaza de Armas'],
  [4,-433,'Zela'],[4,-309,'Ugarte'],[4,-185,'Moral'],[4,-121,'Pasaje']]
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 458 766" width="916" height="1532" font-family="Arial,sans-serif" fill="#253342">
<rect width="458" height="766" fill="#fbf7ef"/>
<text x="24" y="27" font-size="16" font-weight="bold">Arequipa · Centro Histórico</text>
<text x="24" y="44" font-size="8">GEO_03   /   Planta de referencia   ·   Ejes del juego   ·   Diciembre 2026</text>
<defs><clipPath id="frame"><rect x="-205" y="-555" width="410" height="645"/></clipPath></defs>
<g transform="translate(229 612)" clip-path="url(#frame)">
<g stroke="#fbf7ef" stroke-width=".45" fill-rule="evenodd">${blocks.join('\n')}</g>
<g fill="none" stroke-linejoin="round">${roads.join('\n')}</g>
${[...report.santa,...report.francisco].map(({xz:[x,z]})=>`<circle cx="${x}" cy="${z}" r="2.6" fill="#fff" stroke="#233849"/>`).join('')}
<g text-anchor="middle" font-size="8" font-weight="bold" paint-order="stroke" stroke="#fbf7ef" stroke-width="2.6">
${notes.map(([x,z,label])=>`<text x="${x}" y="${z+3}">${label}</text>`).join('')}
</g></g>
<g font-size="8" font-weight="bold">
<text x="24" y="720" fill="#007872">Santa Catalina</text>
<text x="103" y="720" fill="#b63829">San Francisco</text>
<text x="186" y="720" fill="#905520">Áreas protegidas</text>
<text x="285" y="720" fill="#40734a">Espacio público</text>
<path stroke="#253342" fill="none" d="M384 715v5h50v-5"/><text x="398" y="714">50 m</text>
</g>
<text x="24" y="745" font-size="7.5">${map.attribution}</text></svg>\n`
writeFileSync(out+'/plan.svg',svg)
