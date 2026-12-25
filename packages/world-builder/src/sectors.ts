// Square sectors, and cutting flat pieces at their borders without a gap.
import {snapPoint,type XYZ} from './units.ts'

export interface Sector {readonly i:number,readonly j:number,readonly size:number}
/** Stable name of a sector. It depends only on its place and size. */
export const sectorId=({i,j,size}:Sector):string=>`s${size}.${i<0?'w'+-i:'e'+i}.${j<0?'n'+-j:'s'+j}`
/** A border belongs to the sector east or south of it. */
export const sectorAt=(x:number,z:number,size:number):Sector=>({i:Math.floor(x/size)||0,j:Math.floor(z/size)||0,size})
/** The middle of a sector, a good origin for its shapes. */
export const sectorOrigin=({i,j,size}:Sector):XYZ=>[(i+.5)*size,0,(j+.5)*size]

const before=(a:XYZ,b:XYZ)=>a[0]!==b[0]?a[0]<b[0]:a[2]!==b[2]?a[2]<b[2]:a[1]<b[1]
/** Where an edge meets a border. Both sectors get the same point, because the ends are always taken in the same order. */
function cut(p:XYZ,q:XYZ,axis:0|2,at:number):XYZ {
  const [a,b]=before(p,q)?[p,q]:[q,p],t=(at-a[axis])/(b[axis]-a[axis])
  const mix=(k:0|1|2)=>k===axis?at:a[k]+(b[k]-a[k])*t
  return snapPoint([mix(0),mix(1),mix(2)])
}
/** Slices between borders. Each edge gets all its border points at once, from its own two ends, so that every neighbour finds the same ones. */
function slices(ring:readonly XYZ[],axis:0|2,size:number):{cell:number,corners:XYZ[]}[] {
  const all:XYZ[]=[],add=(p:XYZ)=>{const l=all.at(-1);if (!l || l.some((v,k)=>v!==p[k])) all.push(p)}
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length]!,up=q[axis]>p[axis],lo=Math.floor(Math.min(p[axis],q[axis])/size)+1,hi=Math.ceil(Math.max(p[axis],q[axis])/size)-1
    add(p)
    for (let n=0;n<=hi-lo;n++) add(cut(p,q,axis,(up?lo+n:hi-n)*size))
  })
  while (all.length>1 && all[0]!.every((v,k)=>v===all.at(-1)![k])) all.pop()
  const at=all.map(p=>p[axis]),out:{cell:number,corners:XYZ[]}[]=[]
  for (let cell=Math.floor(Math.min(...at)/size);cell*size<Math.max(...at);cell++)
    out.push({cell,corners:all.filter(p=>p[axis]>=cell*size && p[axis]<=(cell+1)*size)})
  return out
}
/** Area seen from above, positive for a ring that turns counter-clockwise. */
export const areaOf=(corners:readonly XYZ[]):number=>corners.reduce((sum,a,i)=>{const b=corners[(i+1)%corners.length]!;return sum+(a[2]*b[0]-a[0]*b[2])/2},0)

/** The part of a flat, convex piece inside each sector it touches. Size must be a whole number of metres. */
export function split(corners:readonly XYZ[],size:number):{readonly sector:Sector,readonly corners:readonly XYZ[]}[] {
  return slices(corners.map(snapPoint),0,size).flatMap(({cell:i,corners})=>slices(corners,2,size).map(({cell:j,corners})=>({sector:{i,j,size},corners})))
    .filter(({corners})=>corners.length>2 && Math.abs(areaOf(corners))>1e-9)
}
