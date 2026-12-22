// Offline only. Keep source node identity even when coordinates coincide.
import {frame,toGround} from '../coordinates/frame.mjs'

export const boundary=[-205,-555,205,90] // min X,Z, max X,Z
const protectedWays=new Set([23782991,405340982,405340991,405340992,402523841,402179849,328276997,97799651,23811932])
const attribution='© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright'
const sort=(a,b)=>a.id-b.id
function role(w){
  const t=w.tags??{}
  if(w.id===432939230) return 'wall'
  if(t.building && t.building!=='no') return 'building'
  if(t.place==='square'||t.leisure==='park'||t.amenity==='fountain'||t.highway==='pedestrian'&&t.area==='yes') return 'public'
  if(protectedWays.has(w.id)||t.landuse==='religious'||t.landuse==='churchyard') return 'reserve'
  if(t.highway&&t.area!=='yes') return 'street'
}
function clean({id,version,tags={},nodes,members,lat,lon}){
  const keep=/^(name$|building|highway|area$|type$|place$|leisure$|landuse$|amenity$|historic|access|foot|bicycle|vehicle|motor|oneway|service|barrier|entrance|layer|bridge|tunnel|width|surface|sidewalk|wheelchair|cycleway|horse|bus|psv|goods|hgv|taxi|restriction|locked|opening_hours)/
  return {id,version,lat,lon,nodes,members,tags:Object.fromEntries(Object.entries(tags).filter(([k])=>keep.test(k)).sort())}
}
export function pin({elements,bounds}){
  const group=type=>elements.filter(e=>e.type===type).sort(sort)
  const points=new Map(group('node').map(n=>[n.id,n]))
  const ways=new Map(group('way').map(w=>[w.id,w]))
  const [left,top,right,bottom]=boundary
  function overlaps(w){
    const xy=w.nodes.map(id=>{
      const n=points.get(id)
      return toGround([n.lat,n.lon],'WGS84')
    })
    return ![p=>p[0]<left,p=>p[0]>right,p=>p[1]<top,p=>p[1]>bottom].some(test=>xy.every(test))
  }
  const ids=new Set([...ways.values()].filter(w=>role(w)&&overlaps(w)).map(w=>w.id))
  const relations=group('relation').filter(r=>r.tags?.type==='multipolygon'&&role(r)&&
    r.members.some(m=>m.type==='way'&&ways.has(m.ref)&&overlaps(ways.get(m.ref))))
  for(const r of relations) for(const m of r.members){
    if(m.type!=='way'||!ways.has(m.ref)) throw Error('Incomplete relation '+r.id)
    ids.add(m.ref)
  }
  const selected=[...ways.values()].filter(w=>ids.has(w.id))
  const used=new Set(selected.flatMap(w=>w.nodes))
  return {attribution,bounds,boundary,nodes:[...points.values()].filter(n=>used.has(n.id)).map(clean),
    ways:selected.map(clean),relations:relations.map(clean)}
}
function side([x,y],[u,v],[a,b]){
  return Math.sign((u-x)*(b-y)-(v-y)*(a-x))
}
function intersects(a,b,c,d){
  for(const i of [0,1]) if(Math.max(a[i],b[i])<Math.min(c[i],d[i])||Math.max(c[i],d[i])<Math.min(a[i],b[i])) return false
  return side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0
}
export function inside([x,z],ring){
  let hit=false
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[u,v]=ring[i]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b)) hit=!hit
  }
  return hit
}
function crosses(a,b){
  return a.slice(1).some((p,i)=>b.slice(1).some((q,j)=>intersects(a[i],p,b[j],q)))
}
export function valid(r){
  if(r.length<4||r[0].join()!==r.at(-1).join()||new Set(r.slice(1).map(p=>p.join())).size!==r.length-1) return false
  let area=0
  for(let i=1;i<r.length;i++){
    area+=r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1]
    for(let j=i+2;j<r.length;j++){
      if(i===1&&j===r.length-1) continue
      if(intersects(r[i-1],r[i],r[j-1],r[j])) return false
    }
  }
  return Math.abs(area)>1e-6
}
export function extract(source){
  const nodes=new Map(source.nodes.map(n=>[n.id,toGround([n.lat,n.lon],'WGS84')]))
  const ways=new Map(source.ways.map(w=>[w.id,w]))
  if(nodes.size!==source.nodes.length||ways.size!==source.ways.length) throw Error('Duplicate source ID')
  const ring=w=>w.nodes.map(id=>{
    if(!nodes.has(id)) throw Error('Missing node '+id)
    return nodes.get(id)
  })
  const issues=[],areas=[],walls=[],streets=[],seen=new Map(),edges=new Map(),degree=new Map()
  function area(id,feature,outer,inner){
    if(!outer||!valid(outer)||inner.some((h,i)=>!valid(h)||!inside(h[0],outer)||crosses(h,outer)||
      inner.slice(0,i).some(k=>crosses(h,k)||inside(h[0],k)||inside(k[0],h)))){
      issues.push(['invalid polygon',id])
      return
    }
    const key=outer.slice(1).map(p=>p.join()).sort().join('|')
    if(seen.has(key)) issues.push(['shared outline',id,seen.get(key)])
    seen.set(key,id)
    areas.push({id,role:role(feature),protected:protectedWays.has(feature.id)||role(feature)!=='building'||!!feature.tags.historic,outer,inner})
  }
  for(const r of source.relations){
    const get=role=>r.members.filter(m=>m.role===role).map(m=>ring(ways.get(m.ref)))
    const exterior=get('outer'),holes=get('inner')
    if(exterior.length!==1||r.members.length!==1+holes.length) issues.push(['unsupported relation',r.id])
    else area('r'+r.id,r,exterior[0],holes)
  }
  for(const w of source.ways){
    if(!role(w)) continue
    if(role(w)==='wall'){walls.push({id:w.id,line:ring(w)});continue}
    if(role(w)!=='street'){area('w'+w.id,w,ring(w),[]);continue}
    const line=ring(w)
    streets.push({id:w.id,nodes:w.nodes,tags:w.tags,line})
    for(let i=1;i<w.nodes.length;i++){
      const a=w.nodes[i-1],b=w.nodes[i],key=[a,b].sort().join('/')
      if(line[i].join()===line[i-1].join()) issues.push(['zero edge',w.id,a,b])
      if(edges.has(key)) issues.push(['duplicate edge',w.id,edges.get(key),a,b])
      edges.set(key,w.id)
      for(const n of [a,b]) degree.set(n,(degree.get(n)??0)+1)
    }
  }
  const ends=[...degree].filter(([,count])=>count===1).map(([id])=>id)
  return {frame,attribution,boundary,streets,walls,areas,ends,issues}
}
