// GEN_59 • Streets that exist only as data. world-builder reads content/streets and plans them.
//
// This file turns the plan into what the city asks of a street: open ground, fronts, heights, names, rails and
// sidewalks. A new street that touches these, or the end of an older one, needs records and no code. No rendering here.
import {readPack,type Kind,type Rule} from 'gen-core'
import {buildWorld,line,widthsAt,worldKinds,type Street,type World} from 'world-builder'
import {curb,curbRun} from '../bolivar/layout'
import {net,type Knot} from '../bolivar/net'
import {clamp01} from '../elevations'
import {rails} from '../rails'

/** GEN_55. What the game itself wants to know of a district, beside the records of world-builder. */
const place=(rule:Rule)=>({need:true,rule}),num:Rule={type:'number',minimum:-10000,maximum:10000},text=(maxLength:number):Rule=>({type:'string',minLength:1,maxLength})
const kinds:readonly Kind[]=[...worldKinds,
  // Ground from which some street of the district can be seen, as x and z of two corners. From elsewhere it is not drawn.
  {kind:'view',fields:{box:place({type:'array',items:num,minItems:4,maxItems:4})}},
  // A button in the debug menu of the development build. Yaw 0 looks to −z, and a quarter turn (1.57) to −x.
  {kind:'place',fields:{label:place(text(40)),x:place(num),z:place(num),yaw:place(num),note:{rule:text(120)}}},
]
type View={readonly box:readonly [number,number,number,number]}
export type Place={readonly id:string,readonly label:string,readonly x:number,readonly z:number,readonly yaw:number,readonly note?:string}
export type Files={readonly [file:string]:unknown}
/** One folder of content/streets. */
export type District={readonly id:string,readonly world:World,readonly streets:readonly (Street&{name:string})[],readonly views:readonly View[],readonly places:readonly Place[]}
/** Every folder of content/streets. A new one needs no line of code. */
const folders=():{[district:string]:Files}=>{
  const out:{[district:string]:{[file:string]:unknown}}={}
  for(const [path,content] of Object.entries(import.meta.glob('../../content/streets/*/*.json',{eager:true,import:'default'})).sort(([a],[b])=>a<b?-1:1)){
    const [file,district]=path.split('/').reverse() as [string,string]
    ;(out[district]??={})[file]=content
  }
  return out
}
/** The districts of the data files, or every mistake with its file and place. */
export function read(from:{readonly [district:string]:Files}=folders()):readonly District[]{
  const wrong:string[]=[],taken=new Map<string,string>(),points=new Map<string,string>()
  const out=Object.entries(from).flatMap(([id,{'pack.json':h,...files}])=>{
    const {pack,diagnostics}=readPack(h,files,kinds),built=pack?buildWorld(pack):{world:undefined,diagnostics}
    wrong.push(...built.diagnostics.map(d=>`${id}/${d.file}${d.at} ${d.message}`))
    if(!pack||!built.world)return []
    const of=(kind:string)=>pack.entries.filter(e=>e.record.kind===kind),streets=of('street').map(e=>({name:e.record.id,...e.record as unknown as Street}))
    for(const e of [...of('street'),...of('place')]){
      const at=`${id}/${e.file}${e.at}`,other=taken.get(e.record.id)
      if(other)wrong.push(`${at}/id ${e.record.id} exists already in ${other}`)
      else taken.set(e.record.id,at)
    }
    for(const e of of('street'))(e.record as unknown as Street).line.forEach((p,i)=>{
      const at=`${id}/${e.file}${e.at}/line/${i}`,other=points.get(p.join())
      if(other&&!other.startsWith(id+'/'))wrong.push(`${at} meets ${other}. Streets that meet belong in one folder`)
      else points.set(p.join(),at)
    })
    // The game needs a house on every front, or the player looks into the open.
    wrong.push(...built.world.empty.map(l=>`${id} has no house on the lot ${l.id}. ${l.why}`),...built.world.gaps.map(g=>`${id} has no lot on ${g.side} from ${g.from.toFixed(1)} to ${g.to.toFixed(1)} m. ${g.why}`))
    if(!of('view').length)wrong.push(`${id} needs a view, or nothing of it is drawn`)
    return [{id,world:built.world,streets,views:of('view').map(e=>e.record as unknown as View),places:of('place').map(e=>e.record as unknown as Place)}]
  })
  if(wrong.length)throw Error(wrong.join('\n'))
  return out
}
export const districts=read()
export const streets=districts.flatMap(d=>d.streets),places=districts.flatMap(d=>d.places)
/** Whether the streets of a district can show from here. */
export const seenFrom=({views}:District)=>(x:number,z:number)=>views.some(({box:[a,b,c,d]})=>x>Math.min(a,c)&&x<Math.max(a,c)&&z>Math.min(b,d)&&z<Math.max(b,d))

type XZ={x:number,z:number}
const lines=streets.map(s=>line(s.line)),key=(p:readonly number[])=>p.join()
const met=new Map<string,number>()
for(const s of streets)for(const p of s.line)met.set(key(p),(met.get(key(p))??0)+1)
/** The rail of an older street in which a point lies. */
const railAt=(x:number,z:number)=>rails.find(({axis,at,lo,hi})=>{const [a,c]=axis==='z'?[z,x]:[x,z];return Math.abs(a-at)<2&&c>lo&&c<hi})
/** Both ends of every street. One that touches no other street here either opens the rail of an older street or gets one. */
export const ends=streets.flatMap((s,i)=>([0,1] as const).flatMap(end=>{
  const l=lines[i]!,p=l.at(end?l.length:0),out=end?1:-1,to={x:p.along[0]*out,z:p.along[1]*out}
  if(met.get(key(s.line.at(end?-1:0)!))!>1)return []
  const {half,walks}=widthsAt(s,end?l.length:0)
  const rail=railAt(p.x,p.z)
  return [{street:s.id,end,x:p.x,z:p.z,y:p.y,to,left:half+walks[0],right:half+walks[1],joins:!!rail,paved:rail?.paved??.345,road:rail?.road,kerb:rail?.kerb}]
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
const onward=ends.filter(e=>e.road)
/** An older street may lean to one side at its end, or have a lower kerb. Go on from there and come to the own measure within 8 m. */
function eased(x:number,z:number,own:number,older:(e:typeof ends[number])=>number){
  for(const e of onward){
    const past=-(x-e.x)*e.to.x-(z-e.z)*e.to.z,across=Math.abs((x-e.x)*e.to.z-(z-e.z)*e.to.x)
    if(past>-2&&past<8&&across<Math.max(e.left,e.right)+1){const t=1-clamp01(past/8);own+=(older(e)-own)*t*t*(3-2*t)}
  }
  return own
}
/** Height of the road. In a bend and at a corner two pieces are about equally near. Their heights are blended, so a slope has no crease there. */
export function level(x:number,z:number){
  const at=pieces.map(p=>{const t=clamp01(((x-p.x)*p.dx+(z-p.z)*p.dz)/(p.dx*p.dx+p.dz*p.dz));return [Math.hypot(x-p.x-t*p.dx,z-p.z-t*p.dz),p.y+t*p.rise] as const})
  const near=Math.min(...at.map(a=>a[0]))+2
  let sum=0,all=0
  for(const [d,y] of at)if(d<near){const w=(near-d)**2;sum+=w*y;all+=w}
  return eased(x,z,sum/all,e=>e.road!(e.x+(x-e.x)*Math.abs(e.to.z),e.z+(z-e.z)*Math.abs(e.to.x)))
}
/** Height of the kerb. */
const kerb=(x:number,z:number)=>eased(x,z,curb,e=>e.kerb??curb)
export const height=(x:number,z:number)=>{const up=clamp01(fromRoad(x,z)/curbRun);return level(x,z)+(up&&up*kerb(x,z))}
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
