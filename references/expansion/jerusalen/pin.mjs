// Cut a raw OpenStreetMap download down to the two blocks.
// node references/expansion/jerusalen/pin.mjs RAW.json "DATE" OUT.json
import {readFileSync,writeFileSync} from 'node:fs'
import {toGround} from '../../../tools/geo/coordinates/frame.mjs'
const [file,date,out]=process.argv.slice(2)
const {elements,bounds}=JSON.parse(readFileSync(file))
const keep=/^(highway|name|oneway|lanes|width|surface|lit|sidewalk.*|bus|hgv|maxspeed|cycleway.*|building|building:levels|height|man_made|crossing|crossing:.*|kerb|traffic_signals|shop|amenity|office|tourism|entrance|addr:housenumber|addr:street|check_date|disused:shop|access)$/
const tidy=t=>Object.fromEntries(Object.entries(t??{}).filter(([k])=>keep.test(k)).sort())
const nodes=new Map(elements.filter(e=>e.type==='node').map(n=>[n.id,n]))
const inside=id=>{
  const n=nodes.get(id)
  if(!n)return false
  const [x,z]=toGround([n.lat,n.lon],'WGS84')
  return x>50&&x<228&&z>-218&&z<-48
}
const wanted=t=>t&&(t.building&&t.building!=='no'||t.highway||t.man_made==='courtyard')
const ways=elements.filter(e=>e.type==='way'&&wanted(e.tags)&&e.nodes.some(inside))
  .map(w=>({id:w.id,version:w.version,nodes:w.nodes.filter(n=>nodes.has(n)),tags:tidy(w.tags)})).sort((a,b)=>a.id-b.id)
const used=new Set(ways.flatMap(w=>w.nodes))
const points=[...nodes.values()].filter(n=>used.has(n.id)||inside(n.id)&&Object.keys(tidy(n.tags)).length).sort((a,b)=>a.id-b.id)
  .map(n=>({id:n.id,version:n.version,lat:n.lat,lon:n.lon,...(Object.keys(tidy(n.tags)).length?{tags:tidy(n.tags)}:{})}))
const rows=a=>a.map(v=>JSON.stringify(v)).join(',\n')
writeFileSync(out,`{"attribution":"© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright",
"retrieved":${JSON.stringify(date)},
"bounds":${JSON.stringify(bounds)},
"nodes":[\n${rows(points)}\n],
"ways":[\n${rows(ways)}\n]}\n`)
console.log(points.length,'nodes',ways.length,'ways')
