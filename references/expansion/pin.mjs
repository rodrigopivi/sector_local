// Cuts a raw OpenStreetMap download down to what the comparison needs.
// node references/expansion/pin.mjs RAW.json YYYY-MM-DD OUT.json
import {readFileSync,writeFileSync} from 'node:fs'
import {toGround} from '../../tools/geo/coordinates/frame.mjs'
import {route} from './network.mjs'
import {candidates,landmarks,playable} from './plan.mjs'

const [file,date,out]=process.argv.slice(2)
const {elements,bounds}=JSON.parse(readFileSync(file))
const byId=type=>new Map(elements.filter(e=>e.type===type).map(e=>[e.id,e]))
const nodes=byId('node'),ways=byId('way')
const place=id=>{
  const n=nodes.get(id)
  try{return n&&toGround([n.lat,n.lon],'WGS84')}catch{return undefined}
}
const window=([x,z])=>x>-600&&x<570&&z>-660&&z<460
// Named streets, the few unnamed main roads by the river, and the river itself.
const street=t=>t.highway&&t.area!=='yes'&&t.name&&!/^(service|corridor|construction|proposed)$/.test(t.highway)||t.highway==='primary'
const keep=/^(highway|name|oneway|width|bridge|incline|layer|surface|building|building:levels|waterway)$/
const tidy=(w,tags=w.tags)=>({id:w.id,version:w.version,nodes:w.nodes,
  tags:Object.fromEntries(Object.entries(tags).filter(([k,v])=>v&&keep.test(k)).sort())})
const near=w=>w.nodes.some(id=>{const p=place(id);return p&&window(p)})
const lines=[...ways.values()].filter(w=>w.tags&&(street(w.tags)||w.id===23815328)&&near(w)).map(w=>tidy(w))
const draft={nodes:[...nodes.values()],ways:lines}
const axes=[...playable,...candidates].map(s=>{
  const c=s.length>6||/^[A-Z0-9]{3}$/.test(s[0])
  return route(draft,...(c?[s[4],s[5],s[6]]:[s[2],s[3],s[4]])).line
})
function gap([x,z],[a,b],[c,d]){
  const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return Math.hypot(x-a-t*u,z-b-t*v)
}
const beside=w=>w.nodes.some(id=>{
  const p=place(id)
  return p&&axes.some(line=>line.some((q,i)=>i&&gap(p,line[i-1],q)<26))
})
const shapes=new Map()
for(const w of ways.values())if(w.tags?.building&&w.tags.building!=='no'&&beside(w))shapes.set(w.id,tidy(w,{building:w.tags.building,'building:levels':w.tags['building:levels']}))
for(const r of elements)if(r.type==='relation'&&r.tags?.building)for(const m of r.members){
  const w=m.role==='outer'&&ways.get(m.ref)
  if(w&&w.nodes[0]===w.nodes.at(-1)&&beside(w))shapes.set(w.id,tidy(w,{building:r.tags.building,'building:levels':r.tags['building:levels']}))
}
// Two churches are mapped as places of worship without a building tag.
for(const id of Object.keys(landmarks))if(!shapes.has(+id))shapes.set(+id,tidy(ways.get(+id),{building:undefined}))
const selected=[...lines,...shapes.values()].sort((a,b)=>a.id-b.id)
const used=new Set(selected.flatMap(w=>w.nodes))
const lost=[...used].filter(id=>!nodes.has(id))
for(const w of selected)w.nodes=w.nodes.filter(id=>nodes.has(id))
const row=o=>JSON.stringify(o)
writeFileSync(out,'{"attribution":"© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright",\n"retrieved":'+row(date)+
  ',\n"bounds":'+row(bounds)+',\n"nodes":[\n'+[...nodes.values()].filter(n=>used.has(n.id)).sort((a,b)=>a.id-b.id)
  .map(n=>row({id:n.id,lat:n.lat,lon:n.lon})).join(',\n')+'\n],\n"ways":[\n'+selected.map(row).join(',\n')+'\n]}\n')
console.log(used.size-lost.length,'nodes',lines.length,'lines',shapes.size,'buildings',lost.length,'nodes outside the download')
