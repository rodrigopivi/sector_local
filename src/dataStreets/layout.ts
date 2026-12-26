// GEN_59 • Streets that exist only as data. world-builder reads content/streets and plans them.
//
// This file turns the plan into what the city asks of a street: open ground, fronts, heights, names, rails and
// sidewalks. A new street that touches these, or the end of an older one, needs records and no code. No rendering here.
import {readPack} from 'gen-core'
import {buildWorld,line,widthsAt,worldKinds,type Street,type World} from 'world-builder'
import {curb,curbRun,inside as older} from '../bolivar/layout'
import {net,type Knot} from '../bolivar/net'
import {clamp01} from '../elevations'
import head from '../../content/streets/palacio-viejo/pack.json'
import streetFile from '../../content/streets/palacio-viejo/streets.json'
import houseFile from '../../content/streets/palacio-viejo/houses.json'

export type Files={head:unknown,streets:unknown,houses:unknown}
/** The streets of the data files, or every mistake with its file and place. */
export function read({head:h,streets,houses}:Files={head,streets:streetFile,houses:houseFile}):{world:World,streets:readonly (Street&{name:string})[]}{
  const {pack,diagnostics}=readPack(h,{'streets.json':streets,'houses.json':houses},worldKinds),built=pack?buildWorld(pack):{world:undefined,diagnostics}
  if(!pack||!built.world)throw Error(built.diagnostics.map(d=>`${d.file}${d.at} ${d.message}`).join('\n'))
  return {world:built.world,streets:pack.entries.filter(e=>e.record.kind==='street').map(e=>({name:e.record.id,...e.record as unknown as Street}))}
}
export const {world,streets}=read()

type XZ={x:number,z:number}
const lines=streets.map(s=>line(s.line)),key=(p:readonly number[])=>p.join()
const met=new Map<string,number>()
for(const s of streets)for(const p of s.line)met.set(key(p),(met.get(key(p))??0)+1)
/** Both ends of every street. One that touches no other street here either joins an older street or gets a rail. */
export const ends=streets.flatMap((s,i)=>([0,1] as const).flatMap(end=>{
  const l=lines[i]!,p=l.at(end?l.length:0),out=end?1:-1,to={x:p.along[0]*out,z:p.along[1]*out}
  if(met.get(key(s.line.at(end?-1:0)!))!>1)return []
  const {half,walks}=widthsAt(s,end?l.length:0)
  return [{street:s.id,end,x:p.x,z:p.z,y:p.y,to,left:half+walks[0],right:half+walks[1],joins:older(p.x+to.x,p.z+to.z)}]
}))
/** At a joint the ground goes on a little under the older street, so no strip stays open where the ends are not parallel. */
const under=1.2
const grid=net(streets.map((s,i)=>{
  const l=lines[i]!,mine=ends.filter(e=>e.street===s.id&&e.joins)
  const knot=(at:number,push?:{x:number,z:number}):Knot=>{
    const {x,z}=l.at(at),{half,walks}=widthsAt(s,at)
    return {x:x+(push?.x??0)*under,z:z+(push?.z??0)*under,half:half+walks[0],other:half+walks[1],road:half}
  }
  const at=[...new Set([...l.stations,...(s.widths??[]).map(w=>w.at)])].sort((a,b)=>a-b)
  return {id:s.id,name:s.name,knots:at.map((v,k)=>knot(v,mine.find(e=>e.end===(k===0?0:k===at.length-1?1:-1))?.to))}
}))
export const {walls,inside,fromRoad,behind,clearance:room}=grid
const pieces=lines.flatMap(l=>l.points.slice(1).map((q,k)=>{const p=l.points[k]!,y=l.at(l.stations[k]!).y;return {x:p[0],z:p[1],dx:q[0]-p[0],dz:q[1]-p[1],y,rise:l.at(l.stations[k+1]!).y-y}}))
/** Height of the road. In a bend and at a corner two pieces are about equally near. Their heights are blended, so a slope has no crease there. */
export function level(x:number,z:number){
  const at=pieces.map(p=>{const t=clamp01(((x-p.x)*p.dx+(z-p.z)*p.dz)/(p.dx*p.dx+p.dz*p.dz));return [Math.hypot(x-p.x-t*p.dx,z-p.z-t*p.dz),p.y+t*p.rise] as const})
  const near=Math.min(...at.map(a=>a[0]))+2
  let sum=0,all=0
  for(const [d,y] of at)if(d<near){const w=(near-d)**2;sum+=w*y;all+=w}
  return sum/all
}
export const height=(x:number,z:number)=>level(x,z)+curb*clamp01(fromRoad(x,z)/curbRun)
export const dataFloor=(x:number,z:number)=>inside(x,z)?height(x,z):undefined
export const dataName=(x:number,z:number)=>inside(x,z)?grid.street(x,z).name:undefined
export const clearance=(x:number,z:number)=>inside(x,z)?room(x,z):undefined

/** Whether a street of the data goes on where an older one had its rail. That rail and the fronts behind it then go. */
export const opened=({axis,at,lo,hi}:{axis:'x'|'z',at:number,lo:number,hi:number})=>
  ends.some(e=>{const [a,c]=axis==='z'?[e.z,e.x]:[e.x,e.z];return e.joins&&Math.abs(a-at)<2&&c>lo&&c<hi})
/** Rails where the streets go on. */
export const closures=ends.filter(e=>!e.joins).map(({street,end,x,z,to,left,right})=>{
  const axis:'x'|'z'=Math.abs(to.z)>Math.abs(to.x)?'z':'x',k=axis==='z'?'x':'z',turn=end?1:-1
  // Left of the line is (z, −x) of its direction.
  const l=(axis==='z'?to.z:-to.x)*turn*left,r=-(axis==='z'?to.z:-to.x)*turn*right,mid=k==='x'?x:z
  // `side` is where the player stands.
  return {id:`${street}-${end?'end':'start'}`,side:-Math.sign(to[axis]),flush:false,axis,at:axis==='z'?z:x,lo:mid+Math.min(l,r)-.1,hi:mid+Math.max(l,r)+.1,level:(x:number,z:number)=>level(x,z)}
})
/** Boxes that hold every street, for rain. The nearest street owns a drop, so crossings are not wetter. */
export const boxes=streets.flatMap((s,i)=>lines[i]!.points.slice(1).map((b,k)=>{
  const a=lines[i]!.points[k]!,m=7
  return {x0:Math.min(a[0],b[0])-m,x1:Math.max(a[0],b[0])+m,z0:Math.min(a[1],b[1])-m,z1:Math.max(a[1],b[1])+m,owns:(x:number,z:number)=>{
    let best=Infinity,mine=false
    lines.forEach((l,j)=>l.points.slice(1).forEach((q,n)=>{
      const p=l.points[n]!,dx=q[0]-p[0],dz=q[1]-p[1],t=clamp01(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz)),d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t)
      if(d<best-1e-9){best=d;mine=j===i&&n===k}
    }))
    return mine
  }}
}))

/** Sidewalks between two corners or ends, for people. */
export const strolls=streets.flatMap((s,i)=>{
  const l=lines[i]!,stops=l.stations.filter((_,k)=>k===0||k===l.stations.length-1||met.get(key(s.line[k]!))!>1)
  return stops.slice(1).flatMap((b,k)=>{
    const free=(at:number)=>{const e=ends.find(e=>e.street===s.id&&(e.end?l.length:0)===at);return e?e.joins?2:3:9},from=stops[k]!+free(stops[k]!),to=b-free(b)
    return to-from<12?[]:(['left','right'] as const).map((side):{id:string,points:(readonly [number,number])[]}=>({id:`${s.id}-${k}-${side}`,points:grid.sidewalk(s.id,side,from,to)}))
  })
})
export type {XZ}
