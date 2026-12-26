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
  /** For a row on open land: how the streets at its two ends go on from there. A corner lot can then run along them. */
  readonly beside?:readonly [XYZ|undefined,XYZ|undefined]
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
  /** A front that strays less than this many metres from a straight line, also in height, becomes one straight wall. */
  readonly flat?:number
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
/** A piece of front that got no lot, in metres along its side. */
export interface Gap {readonly side:string,readonly from:number,readonly to:number,readonly why:string}
export interface Lots {readonly lots:readonly CutLot[],readonly conflicts:readonly Conflict[],readonly gaps:readonly Gap[]}

/** Less open front than this is not worth a word. */
const FREE=1e-3,BESIDE=.1,NARROW=.5
interface Track {readonly points:readonly XYZ[],readonly stations:readonly number[],readonly length:number,/** Directions into the block along the sides before and after. */ readonly ends:readonly [XZ|undefined,XZ|undefined]}
/** A strip that begins at `a` towards `b`, as long as it takes to be one metre deep to the left of `from` and `to`. Not where the corner is very sharp or flat. */
export function lean(a:XYZ|undefined,b:XYZ|undefined,from:XYZ,to:XYZ):XZ|undefined {
  if (!a || !b) return undefined
  const l=Math.hypot(to[0]-from[0],to[2]-from[2]),n=[(to[2]-from[2])/l,-(to[0]-from[0])/l] as const,d=[b[0]-a[0],b[2]-a[2]] as const,deep=(d[0]*n[0]+d[1]*n[1])/Math.hypot(...d)
  return deep<.5 ? undefined : [d[0]/Math.hypot(...d)/deep,d[1]/Math.hypot(...d)/deep]
}
function track(points:readonly XYZ[],before?:readonly XYZ[],after?:readonly XYZ[]):Track {
  const stations=points.reduce<number[]>((all,p,i)=>[...all,i?all[i-1]!+Math.hypot(p[0]-points[i-1]![0],p[2]-points[i-1]![2]):0],[])
  return {points,stations,length:stations.at(-1)!,ends:[lean(before?.at(-1),before?.at(-2),points[0]!,points[1]!),lean(after?.[0],after?.[1],points.at(-2)!,points.at(-1)!)]}
}
const stationsOf=(t:Track,from:number,to:number)=>[from,...t.stations.filter(s=>s>from+SAME && s<to-SAME),to]
/** A sum of widths may end a rounding error past the last station. That is still the last piece. */
const segment=(t:Track,s:number)=>{ const k=t.stations.findIndex((v,k)=>k>0 && s<=v);return k<0?t.points.length-2:k-1 }
function front(t:Track,from:number,to:number):XYZ[] {
  return stationsOf(t,from,to).map(s=>{
    const i=segment(t,s),a=t.points[i]!,b=t.points[i+1]!,u=(s-t.stations[i]!)/(t.stations[i+1]!-t.stations[i]!)
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u] as const
  })
}
/** Direction into the block at a station, long enough that a strip keeps its depth in a bend. Two neighbours share it, so their lots never overlap behind a bend. */
function inward(t:Track,s:number):XZ {
  const way=(i:number):XZ=>{ const a=t.points[i]!,b=t.points[i+1]!,l=t.stations[i+1]!-t.stations[i]!;return [(b[2]-a[2])/l,-(b[0]-a[0])/l] },i=segment(t,s),u=way(i)
  if (i+2>=t.points.length || t.stations[i+1]!-s>SAME) return u
  const v=way(i+1),x=u[0]+v[0],z=u[1]+v[1],k=2/(x*x+z*z)
  return [x*k,z*k]
}
/** Points of a front where a new wall begins. Points in one straight line belong to one wall, whatever their heights. */
export function bends(front:readonly XYZ[]):number[] {
  const out=[0]
  for (let i=2;i<front.length;i++) {
    const a=front[out.at(-1)!]!,b=front[i]!,l=Math.hypot(b[0]-a[0],b[2]-a[2])
    if (front.slice(out.at(-1)!+1,i).some(p=>Math.abs((p[0]-a[0])*(b[2]-a[2])-(p[2]-a[2])*(b[0]-a[0]))/l>.005)) out.push(i-1)
  }
  return [...out,front.length-1]
}
/** The front and the line `depth` metres further in. With `follow` a lot at a corner runs along the other street. */
function outline(t:Track,from:number,to:number,depth:number,follow=false):XZ[] {
  const line=front(t,from,to),at=stationsOf(t,from,to),turns=bends(line),deep=turns.map(k=>{
    const s=at[k]!,n=(follow && (s<SAME?t.ends[0]:t.length-s<SAME?t.ends[1]:undefined)) || inward(t,s),p=line[k]!
    return [p[0]+n[0]*depth,p[2]+n[1]*depth] as XZ
  })
  // Points between two bends keep their share of the way, so the back is as straight as the front.
  const back=line.map((_,k):XZ=>{
    const i=Math.max(1,turns.findIndex(b=>b>=k)),a=turns[i-1]!,b=turns[i]!,u=(at[k]!-at[a]!)/(at[b]!-at[a]!),p=deep[i-1]!,q=deep[i]!
    return [p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]
  })
  return [...line.map(p=>[p[0],p[2]] as XZ),...back.reverse()]
}

/** A front in a gentle bend as one straight wall. The ends of the lot stay, so it still touches its neighbours. */
function straighten(front:readonly XYZ[],ring:readonly XZ[],flat:number) {
  const n=front.length,a=front[0]!,b=front[n-1]!,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
  if (n<3 || front.some(p=>{const u=((p[0]-a[0])*dx+(p[2]-a[2])*dz)/l/l;return Math.abs((p[0]-a[0])*dz-(p[2]-a[2])*dx)/l>=flat || Math.abs(p[1]-a[1]-(b[1]-a[1])*u)>=flat})) return {front,ring}
  return {front:[a,b],ring:[ring[0]!,ring[n-1]!,ring[n]!,ring[2*n-1]!]}
}

/** Lots along the sides of a block, in the order of the sides. A corner belongs to the side that comes first. */
export function cutLots(block:Block,{width=10,least=6,depths=[14,11,8,5],flat=0,reserved=[],set=[]}:CutOptions={}):Lots {
  if (!(width>=least && least>0) || !depths.length || depths.some((d,i)=>!(d>0) || (i>0 && d>=depths[i-1]!))) fail('lots','','Expected a width of at least the least one, and falling depths')
  const land:Area={ring:block.ring},tracks=new Map(block.sides.map((s,i,all)=>[s.id,all.length>1?track(s.points,all.at(i-1)!.points,all[(i+1)%all.length]!.points):track(s.points,s.beside?.[0]&&[s.beside[0],s.points[0]!],s.beside?.[1]&&[s.points.at(-1)!,s.beside[1]])])),lots:CutLot[]=[],conflicts:Conflict[]=[],gaps:Gap[]=[],taken:Area[]=[]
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
    const end=Math.min(l.to,t.length),line=front(t,l.from,end),fits=(r:readonly XZ[])=>simple(r) && areaOfArea({ring:r})-overlap({ring:r},land)<=FREE,along=outline(t,l.from,end,l.depth,true),ring=fits(along)?along:outline(t,l.from,end,l.depth),lot:Area={ring}
    if (!fits(ring)) say('leaves the block')
    reserved.forEach(r=>{ const both=overlap(lot,r);if (both>FREE) say(`takes ${both.toFixed(1)} m² of ${r.id} (${r.source})`) })
    lots.forEach(o=>{ const both=overlap(lot,o);if (both>FREE) say(`takes ${both.toFixed(1)} m² of ${o.id} (${o.source})`) })
    lots.push({id:l.id,side:l.side,from:l.from,to:l.to,depth:l.depth,...straighten(line,ring,flat),source:l.source});taken.push(lot)
  })
  const shallow=depths.at(-1)!
  for (const {id} of block.sides) {
    const t=tracks.get(id)!,shut:[number,number][]=[]
    t.points.slice(1).forEach((b,i)=>{
      const a=t.points[i]!,l=t.stations[i+1]!-t.stations[i]!,ux=(b[0]-a[0])/l,uz=(b[2]-a[2])/l,band:XZ[]=[[a[0],a[2]],[b[0],b[2]],[b[0]+uz*shallow,b[2]-ux*shallow],[a[0]+uz*shallow,a[2]-ux*shallow]]
      for (const area of [...taken]) {
        const hit=clip(area.ring,band)
        if (hit.length<3 || Math.abs(ringArea(hit))<1e-6) continue
        const s=hit.map(p=>t.stations[i]!+(p[0]-a[0])*ux+(p[1]-a[2])*uz)
        shut.push([Math.min(...s)-BESIDE,Math.max(...s)+BESIDE])
      }
    })
    const open:[number,number][]=[]
    let cursor=0
    for (const [a,b] of [...shut.sort((a,b)=>a[0]-b[0]),[t.length,t.length]] as const) { if (a-cursor>=least) open.push([cursor,a]);else if (a-cursor>NARROW) gaps.push({side:id,from:cursor,to:a,why:`${(a-cursor).toFixed(2)} m are left, and a front needs ${least}`});cursor=Math.max(cursor,b) }
    for (const [lo,hi] of open) {
      const count=Math.max(1,Math.floor((hi-lo)/width+.5)),step=(hi-lo)/count
      for (let i=0;i<count;i++) {
        const from=lo+i*step,to=from+step,line=front(t,from,to)
        let done=false
        for (const [depth,follow] of depths.flatMap(d=>from<SAME || t.length-to<SAME ? [[d,true],[d,false]] as const : [[d,false]] as const)) {
          const ring=outline(t,from,to,depth,follow),lot:Area={ring}
          if (!simple(ring) || areaOfArea(lot)-overlap(lot,land)>FREE || taken.some(o=>overlap(lot,o)>FREE)) continue
          lots.push({id:`${id}/${Math.round(from*1000)}`,side:id,from,to,depth,...straighten(line,ring,flat)});taken.push(lot);done=true
          break
        }
        if (done) continue
        const lot:Area={ring:outline(t,from,to,shallow)},rival=[...lots,...reserved].find(o=>overlap(lot,o)>FREE)
        gaps.push({side:id,from,to,why:`Even a lot ${shallow} m deep ${rival?`takes ground of ${rival.id}`:'leaves the land or crosses itself'}. A smaller last depth may fit`})
      }
    }
  }
  return {lots,conflicts,gaps}
}
