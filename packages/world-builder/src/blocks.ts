// Blocks between streets, and lots along their sides.
import {fail,pointer} from 'gen-core'
import {areaOfArea,clip,overlap,ringArea,simple,type Area} from './areas.ts'
import type {StreetPlan} from './streets.ts'
import {SAME,type XYZ,type XZ} from './units.ts'

export interface BlockSide {
  /** The edge of the street this side lies along. */
  readonly id:string
  /** The block lies to the left of the line. */
  readonly points:readonly XYZ[]
}
export interface Block {readonly id:string,readonly ring:readonly XZ[],readonly sides:readonly BlockSide[]}

/** Every area closed in by streets. Dead ends reach into a block. The open land around the town is not a block. */
export function formBlocks(plan:Pick<StreetPlan,'edges'|'crossings'>):Block[] {
  const edges=new Map(plan.edges.map(e=>[e.id,e])),corners=plan.crossings.flatMap(c=>c.corners),name=(edge:string,end:0|1)=>edge+'|'+end
  const arrives=new Map(corners.map(c=>[name(c.arrives.edge,c.arrives.end),c])),leaves=new Map(corners.map(c=>[name(c.leaves.edge,c.leaves.end),c]))
  const seen=new Set<string>(),blocks:Block[]=[]
  for (const first of corners) {
    if (seen.has(name(first.leaves.edge,first.leaves.end))) continue
    const sides:BlockSide[]=[]
    let at={...first.leaves}
    while (!seen.has(name(at.edge,at.end))) {
      seen.add(name(at.edge,at.end))
      const edge=edges.get(at.edge)!,far=at.end?0:1,next=arrives.get(name(at.edge,far)),points=[...at.end?[...edge.points].reverse():edge.points]
      const before=leaves.get(name(at.edge,at.end))
      sides.push({id:at.edge,points:[...before?[before.at]:[],...points,...next?[next.at]:[]].filter((p,i,all)=>i===0 || Math.hypot(p[0]-all[i-1]![0],p[2]-all[i-1]![2])>SAME)})
      // At a dead end go round it and come back along the other edge.
      at=next?{...next.leaves}:{edge:at.edge.replace(/(left|right)$/,s=>s==='left'?'right':'left'),end:far}
    }
    const ring=sides.flatMap(s=>s.points.map(p=>[p[0],p[2]] as XZ)).filter((p,i,all)=>{const q=all[(i+all.length-1)%all.length]!;return Math.hypot(p[0]-q[0],p[1]-q[1])>SAME})
    if (ringArea(ring)<=0) continue
    const id=sides.map(s=>s.id).sort()[0]!
    if (!simple(ring)) fail('block','',`The block at ${id} crosses itself. Its streets are too close to each other`)
    blocks.push({id:'block:'+id,ring,sides})
  }
  return blocks.sort((a,b)=>a.id<b.id?-1:1)
}

/** Ground no generated lot may touch. */
export interface Reserved extends Area {
  readonly id:string
  /** landmark: stays as it is. access: a way that must stay open. building: known from a map or survey. */
  readonly kind:'landmark'|'access'|'building'
  readonly source:string
}
/** A lot an author has set. It comes before all generated ones. */
export interface SetLot {readonly id:string,readonly side:string,readonly from:number,readonly to:number,readonly depth:number,readonly source:string}
export interface CutOptions {
  /** Wanted width of a front. */
  readonly width?:number
  /** Narrowest front. */
  readonly least?:number
  /** Depths to try, the best first. The last is the least. */
  readonly depths?:readonly number[]
  readonly reserved?:readonly Reserved[]
  readonly set?:readonly SetLot[]
}
export interface CutLot {
  readonly id:string,readonly side:string
  /** Metres along the side. */
  readonly from:number,readonly to:number
  readonly depth:number
  /** Along the street, with its heights. The lot lies to the left. */
  readonly front:readonly XYZ[]
  readonly ring:readonly XZ[]
  /** Who asked for it, for a set lot. */
  readonly source?:string
}
/** Something the author has to settle. Nothing was changed because of it. */
export interface Conflict {readonly id:string,readonly with:string,readonly squareMetres:number,readonly sources:readonly string[]}
export interface Lots {readonly lots:readonly CutLot[],readonly conflicts:readonly Conflict[]}

const FREE=1e-3,BESIDE=.1
interface Track {readonly points:readonly XYZ[],readonly stations:readonly number[],readonly length:number}
function track(points:readonly XYZ[]):Track {
  const stations=points.reduce<number[]>((all,p,i)=>[...all,i?all[i-1]!+Math.hypot(p[0]-points[i-1]![0],p[2]-points[i-1]![2]):0],[])
  return {points,stations,length:stations.at(-1)!}
}
function front(t:Track,from:number,to:number):XYZ[] {
  const at=(s:number):XYZ=>{
    const i=Math.max(0,Math.min(t.points.length-2,t.stations.findIndex((v,k)=>k>0 && s<=v)-1)),a=t.points[i]!,b=t.points[i+1]!,u=(s-t.stations[i]!)/(t.stations[i+1]!-t.stations[i]!)
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]
  }
  return [at(from),...t.points.filter((_,i)=>t.stations[i]!>from+SAME && t.stations[i]!<to-SAME),at(to)]
}
/** The front and the same line `depth` metres further in. */
function outline(line:readonly XYZ[],depth:number):XZ[] {
  const a=line[0]!,b=line.at(-1)!,l=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[2]-a[2])/l*depth,dz=-(b[0]-a[0])/l*depth
  return [...line.map(p=>[p[0],p[2]] as XZ),...line.map(p=>[p[0]+dx,p[2]+dz] as XZ).reverse()]
}

/** Lots along the sides of a block, in the order of the sides. A corner belongs to the side that comes first. */
export function cutLots(block:Block,{width=10,least=6,depths=[14,11,8,5],reserved=[],set=[]}:CutOptions={}):Lots {
  if (!(width>=least && least>0) || !depths.length || depths.some((d,i)=>!(d>0) || (i>0 && d>=depths[i-1]!))) fail('lots','','Expected a width of at least the least one, and falling depths')
  const land:Area={ring:block.ring},tracks=new Map(block.sides.map(s=>[s.id,track(s.points)])),lots:CutLot[]=[],conflicts:Conflict[]=[],taken:Area[]=[]
  reserved.forEach((r,i)=>{
    if (!simple(r.ring) || (r.holes??[]).some(h=>!simple(h))) fail('lots',pointer('reserved',i),`${r.id} (${r.source}) crosses itself`)
    // Known things are never cut to fit. Those that disagree are listed, and both keep their ground.
    const all=areaOfArea(r),inside=overlap(r,land)
    if (inside>FREE && all-inside>.01) conflicts.push({id:r.id,with:block.id,squareMetres:all-inside,sources:[r.source]})
    reserved.slice(0,i).forEach(o=>{ const both=overlap(r,o);if (both>.01) conflicts.push({id:r.id,with:o.id,squareMetres:both,sources:[r.source,o.source]}) })
    taken.push(r)
  })
  const ids=new Set<string>()
  set.forEach((l,i)=>{
    const at=pointer('set',i),t=tracks.get(l.side),say=(message:string):never=>fail('lots',at,`${l.id} (${l.source}) ${message}`)
    if (ids.has(l.id)) say('is there twice')
    ids.add(l.id)
    if (!t) return say(`lies on ${l.side}, which is no side of this block`)
    if (!(l.from>=0 && l.to-l.from>SAME && l.to<=t.length+SAME && l.depth>0)) say(`needs 0 to ${t.length.toFixed(2)} m along the side, and a depth`)
    const line=front(t,l.from,Math.min(l.to,t.length)),ring=outline(line,l.depth),lot:Area={ring}
    if (!simple(ring) || areaOfArea(lot)-overlap(lot,land)>FREE) say('leaves the block')
    reserved.forEach(r=>{ const both=overlap(lot,r);if (both>FREE) say(`takes ${both.toFixed(1)} m² of ${r.id} (${r.source})`) })
    lots.forEach(o=>{ const both=overlap(lot,o);if (both>FREE) say(`takes ${both.toFixed(1)} m² of ${o.id} (${o.source})`) })
    lots.push({id:l.id,side:l.side,from:l.from,to:l.to,depth:l.depth,front:line,ring,source:l.source});taken.push(lot)
  })
  const shallow=depths.at(-1)!
  for (const {id} of block.sides) {
    const t=tracks.get(id)!,shut:[number,number][]=[]
    t.points.slice(1).forEach((b,i)=>{
      const a=t.points[i]!,l=t.stations[i+1]!-t.stations[i]!,ux=(b[0]-a[0])/l,uz=(b[2]-a[2])/l,band=outline([a,b],shallow)
      for (const area of [...taken]) {
        const hit=clip(area.ring,band)
        if (hit.length<3 || Math.abs(ringArea(hit))<1e-6) continue
        const s=hit.map(p=>t.stations[i]!+(p[0]-a[0])*ux+(p[1]-a[2])*uz)
        shut.push([Math.min(...s)-BESIDE,Math.max(...s)+BESIDE])
      }
    })
    const open:[number,number][]=[]
    let cursor=0
    for (const [a,b] of [...shut.sort((a,b)=>a[0]-b[0]),[t.length,t.length]] as const) { if (a-cursor>=least) open.push([cursor,a]);cursor=Math.max(cursor,b) }
    for (const [lo,hi] of open) {
      const count=Math.max(1,Math.floor((hi-lo)/width+.5)),step=(hi-lo)/count
      for (let i=0;i<count;i++) {
        const from=lo+i*step,to=from+step,line=front(t,from,to)
        for (const depth of depths) {
          const ring=outline(line,depth),lot:Area={ring}
          if (!simple(ring) || areaOfArea(lot)-overlap(lot,land)>FREE || taken.some(o=>overlap(lot,o)>FREE)) continue
          lots.push({id:`${id}/${Math.round(from*1000)}`,side:id,from,to,depth,front:line,ring});taken.push(lot)
          break
        }
      }
    }
  }
  return {lots,conflicts}
}
