// ENV_53 • REF_08, way 110815337 © OpenStreetMap contributors, ODbL 1.0.
// https://www.openstreetmap.org/copyright • game metres, +X east, +Z south.
// Keep this module independent of scene construction and player state.
import {cornerWrap,streetLevel} from '../passageLayout'

const controls=[
  [61.4,-65.2,'San Francisco'],[185.1,-64.5,'Jerusalén'],
  [186.8,-64.5,'ciclo'],[238.6,-64.6,'galería 1'],[260.1,-64.2,'galería 2'],
  [308.4,-63.3,'Rivero'],[432,-63.1,'Peral'],[481.1,-62.9,'galería 3'],
  [554.3,-62.3,'Colón']
] as const

function route(){
  let m=0
  return controls.map(([x,z,name],i)=>{
    const prev=controls[i-1]
    if(prev)m+=Math.hypot(x-prev[0],z-prev[1])
    return {x,z,name,m}
  })
}
export const stations:readonly Readonly<ReturnType<typeof route>[number]>[]=route()
export const length=stations[stations.length-1]!.m

// Offsets run along world Z so a section meets an X-normal rail exactly.
// At a bend use the outgoing tangent, except at the terminal station.
function locate(key:'m'|'x',value:number){
  if(!Number.isFinite(value)||value<stations[0]![key]||value>stations[stations.length-1]![key])
    throw new RangeError('Mercaderes station outside mapped route')
  let i=1
  while(i<stations.length-1 && stations[i]![key]<=value)i++
  const a=stations[i-1]!,b=stations[i]!,t=(value-a[key])/(b[key]-a[key])
  const dx=b.x-a.x,dz=b.z-a.z,span=b.m-a.m
  return {m:key==='m'?value:a.m+t*span,x:key==='x'?value:a.x+t*dx,z:a.z+t*dz,
    tangent:{x:dx/span,z:dz/span}}
}
export const atStation=(m:number)=>locate('m',m)
export const atX=(x:number)=>locate('x',x)
export const seam={...atX(74),north:-72,south:-56.2} as const

type Block={north:number,south:number,rise:number}
type Four<T>=readonly [T,T,T,T]
export interface MercaderesOptions{
  // Each half-width is measured from the axis. Rise is relative to the
  // previous junction (the rail for block one), positive uphill to the east.
  blocks?:Four<Partial<Block>>
  blendRun?:number
  returnDepth?:number
  railDepth?:number
  /** World X of Jerusalén's north-east corner once the street is open (ENV_69). */
  northEast?:number
}
const sides=['north','south'] as const
export const clearWidth=2.2
const roads=[
  [1,'San Juan de Dios',-1],[5,'Nicolás de Piérola',-1],
  [6,'Perú',1],[8,'Pizarro',-1]
] as const
const cycle={x:stations[2]!.x,width:1.5}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const clamp=(v:number)=>Math.min(1,Math.max(0,v))

export function mercaderes(options:MercaderesOptions={}){
  const {blendRun=3,returnDepth=12,railDepth=.72,northEast}=options
  // The corner return ends at 116.6. Taper after the existing façades.
  const taperStart=116.6,taperEnd=146.6,taperZ=atX(taperEnd).z
  if(!(blendRun>0 && blendRun<=taperStart-seam.x && returnDepth>=4 && Number.isFinite(returnDepth)
    && railDepth>0 && railDepth<=2))throw new RangeError('Invalid transition or closure')
  const blocks=roads.map((_,i)=>{
    const b={north:4,south:4,rise:0,...options.blocks?.[i]}
    if(![b.north,b.south,b.rise].every(Number.isFinite)||b.north<4||b.south<4)
      throw new RangeError('Preserve the centre and both walking strips')
    return b
  })
  // Half road widths and returns are estimates. The cycle band shares
  // the first junction. The walking returns start outside the entire band.
  const crossings=roads.map(([index,south,direction],i)=>{
    const p=stations[index]!,roadHalf=i===0?2.5:3
    const x0=p.x-roadHalf-clearWidth,x1=p.x+roadHalf+clearWidth
    const left=blocks[i]!,right=blocks[i+1]??left
    const z0=p.z-Math.max(left.north,right.north)-returnDepth
    const z1=p.z+Math.max(left.south,right.south)+returnDepth
    const north1=i===0?northEast??x1:x1
    return {north:p.name,south,direction,x:p.x,z:p.z,m:p.m,x0,x1,north1,z0,z1,
      cycle:i===0?cycle:undefined,terminal:i===3,
      returns:[{axis:'z',at:z0,lo:x0,hi:north1},{axis:'z',at:z1,lo:x0,hi:x1}] as const}
  })
  function section(x:number){
    const axis=atX(x)
    let i=0
    while(i<3 && x>crossings[i]!.x1)i++
    const j=crossings[i]!,b=blocks[i]!,next=blocks[i+1]??b
    const start=i===0?seam.m:crossings[i-1]!.m
    let y=streetLevel
    for(let k=0;k<i;k++)y+=blocks[k]!.rise
    y+=b.rise*clamp((axis.m-start)/(j.m-start))
    if(i<3 && axis.m>j.m)y+=next.rise*(axis.m-j.m)/(crossings[i+1]!.m-j.m)
    const t=clamp((x-j.x0)/(j.x1-j.x0))
    const taper=clamp((x-taperStart)/(taperEnd-taperStart))
    const axisZ=x<taperEnd?taperZ:axis.z
    const north=mix(seam.north,axisZ-mix(b.north,next.north,t),taper)
    const south=mix(seam.south,axisZ+mix(b.south,next.south,t),taper)
    const junction=x>=j.x0 && x<=j.x1?j:undefined
    return {...axis,y,north,south,junction,
      strips:[[north,north+clearWidth],[south-clearWidth,south]] as const}
  }
  function floor(x:number,z:number){
    if(!Number.isFinite(x)||!Number.isFinite(z)||x<=seam.x||x>stations[8]!.x)return undefined
    const s=section(x),j=s.junction
    const mouth=x>crossings[0]!.x1&&x<=crossings[0]!.north1?crossings[0]:j
    if(z<(mouth?.z0??s.north)||z>(j?.z1??s.south))return undefined
    const t=clamp((x-seam.x)/blendRun)
    return s.y+((cornerWrap(seam.x,z)??streetLevel)-streetLevel)*(1-t*t*(3-2*t))
  }

  // Split the wall polylines at bends and taper limits. Both the collider
  // and the renderer can consume these same edges without bridging a turn.
  const lots=crossings.flatMap((j,i)=>{
    const x0=i===0?seam.x:crossings[i-1]!.x1,x1=j.x0
    const cuts=[taperStart,taperEnd,...stations.map(p=>p.x)].filter(x=>x>x0&&x<x1).sort((a,b)=>a-b)
    return sides.map(side=>{
      const from=i&&side==='north'?crossings[i-1]!.north1:x0
      return {block:i+1,side,x0:from,x1,wall:[from,...cuts.filter(x=>x>from),x1].map(x=>({x,z:section(x)[side]}))}
    })
  })
  const returnWalls=crossings.slice(0,3).flatMap(j=>
    [j.x0,j.x1].flatMap(edge=>sides.map(side=>{
      const x=edge===j.x1&&side==='north'?j.north1:edge
      return {x,side,from:section(x)[side],to:side==='north'?j.z0:j.z1}
    })))
  const corridors=[3,4,7].map(index=>{
    const {x,m,name}=stations[index]!
    return {x,m,name,z:section(x).south,side:'south',layer:index===3?-1:undefined,open:false} as const
  })
  function stage(phase:'first'|'full',radius:number){
    if(!Number.isFinite(radius)||radius<0)throw new RangeError('Invalid collision radius')
    const count=phase==='first'?1:4,end=crossings[count-1]!
    const s=section(end.x0)
    const stop={axis:'x',at:end.x0,lo:s.north,hi:s.south} as const
    const face=stop.at-railDepth/2,lastX=face-radius
    if(lastX<=seam.x)throw new RangeError('No reachable route')
    const last=atX(lastX)
    const closures=[...crossings.slice(0,count-1).flatMap(j=>j.returns),stop]
    const poses=[15,65,115,135,235,259,359,383,480].filter(m=>m<=last.m).flatMap(m=>{
      const p=atStation(m)
      return [1,-1].map(sign=>({...p,y:section(p.x).y+1.6,dx:p.tangent.x*sign,dz:p.tangent.z*sign}))
    })
    // The feet and camera may query beyond the capsule centre.
    // The stop collider owns the limit. Paving continues to its face.
    return {last,face,stop,closures,poses,lots:lots.slice(0,count*2),
      returnWalls:returnWalls.slice(0,(count-1)*4),
      floor:(x:number,z:number)=>x<=face?floor(x,z):undefined}
  }
  return {section,floor,stage,crossings,lots,returnWalls,corridors,railDepth,blendRun,taperStart,taperEnd}
}
