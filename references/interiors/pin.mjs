// Cut a raw OpenStreetMap download down to the outlines and points used here.
// node references/interiors/pin.mjs RAW.json "DATE" OUT.json
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const ways={532796440:'cafe',611318381:'shop',611318382:'shop',534115321:'courtyard',404859083:'courtyard',584470987:'courtyard',
  405340987:'hotel',405340988:'hotel',610260890:'hotel',405340982:'convent',74103828:'convent',432927923:'convent',403163808:'convent'}
const points={2346187785:'cafe',4755314534:'cafe',5180608240:'courtyard',5169776024:'courtyard',1064725973:'hotel',4075463027:'convent'}
const keep=/^(name|alt_name|amenity|shop|tourism|building|building:levels|height|addr:housenumber|addr:street|entrance|fee|start_date|check_date|highway|surface|opening_hours)$/
const tidy=t=>Object.fromEntries(Object.entries(t??{}).filter(([k])=>keep.test(k)).sort())
const [file,date,out]=process.argv.slice(2),raw=readFileSync(file),{elements,bounds}=JSON.parse(raw)
const nodes=new Map(elements.filter(e=>e.type==='node').map(n=>[n.id,n])),edited=e=>e.timestamp.slice(0,10)
const w=elements.filter(e=>e.type==='way'&&ways[e.id]).sort((a,b)=>a.id-b.id)
  .map(e=>({id:e.id,version:e.version,edited:edited(e),site:ways[e.id],nodes:e.nodes,tags:tidy(e.tags)}))
if(w.length!==Object.keys(ways).length)throw Error('An outline is missing')
const p=elements.filter(e=>e.type==='node'&&points[e.id]).sort((a,b)=>a.id-b.id)
  .map(e=>({id:e.id,version:e.version,edited:edited(e),site:points[e.id],lat:e.lat,lon:e.lon,tags:tidy(e.tags)}))
if(p.length!==Object.keys(points).length)throw Error('A point is missing')
const used=[...new Set(w.flatMap(e=>e.nodes))].sort((a,b)=>a-b).filter(id=>nodes.has(id)).map(id=>[id,nodes.get(id).lat,nodes.get(id).lon])
const rows=a=>a.map(v=>JSON.stringify(v)).join(',\n')
writeFileSync(out,`{"attribution":"© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright",
"retrieved":${JSON.stringify(date)},"rawSha256":"${createHash('sha256').update(raw).digest('hex')}",
"bounds":${JSON.stringify(bounds)},
"points":[\n${rows(p)}\n],
"ways":[\n${rows(w)}\n],
"nodes":[\n${rows(used)}\n]}\n`)
