// A house on its lot: level floors on a street that may fall, doors one can reach, and what blocks the way.
import {fail,pointer} from 'gen-core'
import {ringArea,simple} from './areas.ts'
import {bends,type CutLot} from './blocks.ts'
import type {HouseDesign,Opening} from './houses.ts'
import {snap,snapPoint,yawOf,type XYZ,type XZ} from './units.ts'

export interface Wall {
  /** Left and right end as seen from the street, at the ground. */
  readonly left:XYZ,readonly right:XYZ
  readonly width:number
  /** Unit direction out to the street. */
  readonly out:XZ
  readonly openings:readonly Opening[]
}
export interface Doorway {
  readonly id:string,readonly name?:string
  /** Middle of the sill. */
  readonly at:XYZ
  /** Direction of somebody who walks in. */
  readonly yaw:number
  readonly width:number
  /** A place on the sidewalk to walk in from, and how high the step is from there. */
  readonly approach:XYZ,readonly step:number
}
export interface PlacedHouse {
  readonly id:string,readonly design:HouseDesign
  /** Height of the ground floor. It is level. */
  readonly floor:number
  readonly walls:readonly Wall[]
  readonly doors:readonly Doorway[]
  /** What blocks the way: the whole lot, from below the lowest ground to the top. Counter-clockwise from above, and closed. */
  readonly solid:{readonly ring:readonly XZ[],readonly from:number,readonly to:number}
  /** Openings left out because the ground covers them or their door would hang in the air. */
  readonly dropped:readonly string[]
}
export interface PlaceOptions {
  /** Height of a doorstep above the sidewalk. */
  readonly step?:number
  /** Highest step a door may have. Other doors become walls where the street falls more. */
  readonly highest?:number
  /** How far from the wall somebody stands before walking in. */
  readonly reach?:number
  /** Depth of the wall below the lowest ground. */
  readonly foundation?:number
}
const flat=(a:XYZ,b:XYZ)=>Math.hypot(b[0]-a[0],b[2]-a[2])
/** Walls of a lot as seen from the street, for `designHouse`. The lot lies to the left of its front, so somebody in the street sees the front run from left to right. */
export const wallsOf=(lot:Pick<CutLot,'front'>):number[]=>{ const b=bends(lot.front);return b.slice(1).map((k,i)=>flat(lot.front[b[i]!]!,lot.front[k]!)) }

export function placeHouse(lot:Pick<CutLot,'id'|'front'|'ring'>,design:HouseDesign,{step=.06,highest=.2,reach=.8,foundation=.5}:PlaceOptions={}):PlacedHouse {
  const say=(at:string,message:string):never=>fail('house',at,`${design.id} on ${lot.id} ${message}`)
  const {front}=lot,turns=bends(front),walls=turns.slice(1).map((k,i)=>{
    const points=front.slice(turns[i]!,k+1),left=points[0]!,right=points.at(-1)!,width=flat(left,right),dx=(right[0]-left[0])/width,dz=(right[2]-left[2])/width
    return {points,left,right,width,along:[dx,dz] as XZ,out:[-dz||0,dx||0] as XZ}
  })
  if (walls.length!==design.walls.length || walls.some((w,i)=>Math.abs(w.width-design.walls[i]!.width)>.01)) say('/walls','was designed for other walls')
  const ground=(w:typeof walls[number],u:number)=>{
    const i=Math.max(1,w.points.findIndex((p,k)=>k>0 && flat(w.left,p)>=u-1e-9)),a=w.points[i-1]!,b=w.points[i]!,from=flat(w.left,a)
    return a[1]+(b[1]-a[1])*(u-from)/(flat(w.left,b)-from)
  }
  /** Highest ground between two places. */
  const highestOf=(w:typeof walls[number],from:number,to:number)=>Math.max(ground(w,from),ground(w,to),...w.points.filter(p=>flat(w.left,p)>from && flat(w.left,p)<to).map(p=>p[1]))
  const entry=design.openings.find(o=>o.id===design.entry)!,middle=(o:Opening)=>(o.left+o.right)/2
  const floor=snap(ground(walls[entry.wall]!,middle(entry))+step),dropped:string[]=[],doors:Doorway[]=[]
  const kept=design.openings.filter(o=>{
    const w=walls[o.wall]!,high=highestOf(w,o.left,o.right),bottom=floor+o.bottom
    let why=''
    if (o.kind==='door' && o.floor===0) {
      const rise=floor-ground(w,middle(o))
      if (Math.abs(rise)>highest+1e-9) why=`would have a step of ${rise.toFixed(2)} m`
    } else if (bottom<high) why=`would lie ${(high-bottom).toFixed(2)} m in the ground`
    if (!why) return true
    // Something a mission or a person needs must not vanish silently.
    if (o.name || design.set.includes('openings/'+o.id)) say('/openings'+pointer(o.id),why)
    dropped.push(o.id)
    return false
  })
  for (const o of kept) if (o.kind==='door' && o.floor===0) {
    const w=walls[o.wall]!,u=middle(o),x=w.left[0]+w.along[0]*u,z=w.left[2]+w.along[1]*u,y=ground(w,u)
    doors.push({id:`${lot.id}/${o.id}`,...o.name?{name:o.name}:{},at:snapPoint([x,floor,z]),yaw:yawOf(-w.out[0],-w.out[1]),width:o.right-o.left,approach:snapPoint([x+w.out[0]*reach,y,z+w.out[1]*reach]),step:floor-y})
  }
  // The back of a lot repeats the points of its front.
  const ring=[...turns,...turns.map(k=>2*front.length-1-k).reverse()].map(k=>lot.ring[k]!).map(([x,z])=>[snap(x),snap(z)] as XZ)
  if (!simple(ring) || ringArea(ring)<=0) say('/ring','has a ring that is not closed counter-clockwise')
  return {id:lot.id,design,floor,doors,dropped,
    walls:walls.map((w,i)=>({left:snapPoint(w.left),right:snapPoint(w.right),width:w.width,out:w.out,openings:kept.filter(o=>o.wall===i)})),
    solid:{ring,from:snap(Math.min(floor,...front.map(p=>p[1]))-foundation),to:snap(floor+design.height)}}
}
