// Streets as a graph of shared OpenStreetMap nodes. Shared by the three scripts.
import {readFileSync} from 'node:fs'
import {toGround} from '../../tools/geo/coordinates/frame.mjs'
import * as plan from './plan.mjs'

export const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
export const length=line=>line.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-line[i][0],p[1]-line[i][1]),0)
const cache=new WeakMap()
function index(map){
  if(!cache.has(map))cache.set(map,{
    at:new Map(map.nodes.flatMap(n=>{
      try{return [[n.id,toGround([n.lat,n.lon],'WGS84')]]}catch{return []}
    })),
    named:Map.groupBy(map.ways.filter(w=>w.tags.highway&&w.tags.name),w=>w.tags.name),
  })
  return cache.get(map)
}
export const points=map=>index(map).at
export function junction(map,id){
  const [x,z,...names]=plan.junctions[id],{at,named}=index(map)
  const sets=names.map(n=>new Set((named.get(n)??[]).flatMap(w=>w.nodes)))
  const [best]=[...sets[0]].filter(n=>at.has(n)&&sets.every(s=>s.has(n)))
    .map(n=>({n,d:Math.hypot(at.get(n)[0]-x,at.get(n)[1]-z)})).sort((a,b)=>a.d-b.d)
  if(!best||best.d>3)throw Error('No shared node for junction '+id+' '+JSON.stringify(best))
  return best.n
}
// Shortest way along the named streets only. Refuses to invent a join.
export function route(map,names,from,to){
  const {at,named}=index(map),a=junction(map,from),b=junction(map,to),links=new Map()
  for(const name of names)for(const w of named.get(name)??[])for(let i=1;i<w.nodes.length;i++){
    const [p,q]=[w.nodes[i-1],w.nodes[i]]
    if(!at.has(p)||!at.has(q))continue
    const d=length([at.get(p),at.get(q)])
    for(const [u,v,forward] of [[p,q,true],[q,p,false]]){
      if(!links.has(u))links.set(u,[])
      links.get(u).push({to:v,d,way:w,forward})
    }
  }
  const best=new Map([[a,{d:0}]]),open=new Set([a])
  while(open.size){
    const n=[...open].reduce((p,q)=>best.get(q).d<best.get(p).d?q:p)
    open.delete(n)
    if(n===b)break
    for(const e of links.get(n)??[]){
      const d=best.get(n).d+e.d
      if(d<(best.get(e.to)?.d??Infinity)){best.set(e.to,{d,from:n,way:e.way,forward:e.forward});open.add(e.to)}
    }
  }
  if(!best.has(b))throw Error('No connected route '+names+' '+from+' '+to)
  const nodes=[b],used=[]
  for(let n=b;n!==a;){const s=best.get(n);used.unshift({way:s.way,forward:s.forward,d:s.d-best.get(s.from).d});n=s.from;nodes.unshift(n)}
  return {line:nodes.map(n=>at.get(n)),used}
}
// Split an axis at the first closure it meets.
function cut(line,stops){
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]]
    const [hit]=stops.flatMap(({axis,at,lo,hi})=>{
      const k=axis==='x'?0:1,t=(at-a[k])/(b[k]-a[k])
      const p=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
      p[k]=at
      return t>0&&t<=1&&p[1-k]>lo-1&&p[1-k]<hi+1?[{t,p}]:[]
    }).sort((p,q)=>p.t-q.t)
    if(hit)return [[...line.slice(0,i),hit.p],[hit.p,...line.slice(i)]]
  }
  throw Error('The axis meets no closure')
}
export function load(closures,park,map=read('osm.json')){
  const wall=[{axis:'z',at:park.north,lo:park.west,hi:park.east}]
  // The park wall starts at the walk's axis, so allow the whole corner.
  wall[0].lo-=2
  const playable=plan.playable.map(([id,name,names,a,b,mode])=>{
    const {line}=route(map,names,a,b)
    return {id,name,a,b,line:mode?cut(line,closures)[0]:line}
  })
  const candidates=plan.candidates.map(([id,name,between,group,names,a,b,mode])=>{
    const {line,used}=route(map,names,a,b)
    const [old,fresh]=mode?cut(line,mode==='park'?wall:closures):[[],line]
    return {id,name,between,group,a,b,line,used,old,fresh}
  })
  return {map,playable,candidates}
}
