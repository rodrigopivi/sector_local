// Streets that meet: road, kerbs, sidewalks, corners, ramps and stairs.
//
// Streets meet where they share a point of their lines, at the same height.
// A bridge crosses a street without meeting it, because its height differs.
// All pieces share their end points exactly, so there are no gaps.
import {fail,pointer} from 'gen-core'
import {areaOf} from './sectors.ts'
import type {Floor} from './floors.ts'
import {line,type Line,type LinePoint} from './line.ts'
import {SAME,snapPoint,type XYZ,type XZ} from './units.ts'

export interface Street {
  readonly id:string
  readonly line:readonly LinePoint[]
  /** Width of the road in metres. */
  readonly road:number
  /** Widths of the left and right sidewalk. 0 for none. */
  readonly walks:readonly [left:number,right:number]
  /** Other widths further on, in metres along the line. `road` and `walks` hold at its start. Between two places the widths change evenly, and after the last one they stay. */
  readonly widths?:readonly {readonly at:number,readonly road:number,readonly walks:readonly [left:number,right:number]}[]
  /** Height of the sidewalk above the road. */
  readonly kerb?:number
  readonly surface:string
  readonly walkSurface?:string
  /** Parts made of steps over the whole width, in metres along the line. Each must lie on a straight part. */
  readonly stairs?:readonly {readonly from:number,readonly to:number}[]
}
/** An upright piece: a kerb or the front of a step. */
export type Face=Floor
export interface PathNode {readonly id:string,readonly at:XYZ}
export interface Path {
  readonly from:string,readonly to:string
  /** road: people share the road, because there is no sidewalk. crossing: over a road. */
  readonly kind:'walk'|'road'|'corner'|'crossing'|'stairs'
  readonly width:number
  readonly length:number
  /** Metres up from `from` to `to`. */
  readonly rise:number
}
/** The line where the public ground ends and lots begin. */
export interface Edge {readonly id:string,readonly street:string,readonly side:'left'|'right',readonly points:readonly XYZ[]}
export interface Crossing {readonly id:string,readonly at:XYZ,readonly streets:readonly string[]
  /** Where the edges of two neighbours meet: the outer corners, turning left. An edge begins (0) or ends (1) there. */
  readonly corners:readonly Corner[]}
export interface Corner {readonly at:XYZ,readonly leaves:EdgeEnd,readonly arrives:EdgeEnd}
export interface EdgeEnd {readonly edge:string,readonly end:0|1}
export interface StreetPlan {
  readonly floors:readonly Floor[]
  readonly faces:readonly Face[]
  readonly nodes:readonly PathNode[]
  readonly paths:readonly Path[]
  readonly edges:readonly Edge[]
  readonly crossings:readonly Crossing[]
}

const KERB=.14,STEP=.16,RAMP=1.2,CLEAR=.3
/** Streets that meet must differ at least this much in direction: 15 degrees. */
const SHARP=Math.PI/12
/** One end of a street at a crossing, looking away from it. */
interface Arm {part:Part,end:0|1,along:XZ,left:number,right:number,road:number,back:number}
interface Part {id:string,street:Street,line:Line,/** Metres of the street before this part. */first:number,arms:[Arm|undefined,Arm|undefined]}
const key=(p:LinePoint)=>p.map(v=>Math.round(v/SAME/4)).join()

export interface Widths {/** From the middle of the road to its kerbs. */readonly half:number,readonly walks:readonly [left:number,right:number]}
/** The widths of a street, `s` metres along its line. */
export function widthsAt(street:Street,s:number):Widths {
  let a={at:0,road:street.road,walks:street.walks}
  for (const b of street.widths??[]) {
    if (s<b.at) { const u=(s-a.at)/(b.at-a.at),mix=(p:number,q:number)=>p+(q-p)*u;return {half:mix(a.road,b.road)/2,walks:[mix(a.walks[0],b.walks[0]),mix(a.walks[1],b.walks[1])]} }
    a=b
  }
  return {half:a.road/2,walks:a.walks}
}

function split(streets:readonly Street[]) {
  const uses=new Map<string,number>(),parts:Part[]=[],nodes=new Map<string,{at:LinePoint,arms:Arm[]}>()
  streets.forEach((s,i)=>{
    const at=pointer(i)
    const {length}=line(s.line,at+'/line')
    if (!(s.road>0) || !s.walks.every(w=>w>=0)) fail('street',at,'Expected a road and sidewalks of 0 or more metres')
    s.widths?.forEach((w,k)=>{
      const where=at+pointer('widths',k)
      if (!(w.at>(k?s.widths![k-1]!.at:0)+SAME && w.at<=length+SAME)) fail('street',where,`Must lie after the one before it and within the ${length.toFixed(2)} m of the street`)
      if (!(w.road>0) || w.walks.some((v,n)=>!(v>=0) || v>0!==s.walks[n]!>0)) fail('street',where,'Expected a road, and a sidewalk on the same sides as at the start')
    })
    for (const k of new Set(s.line.map(key))) uses.set(k,(uses.get(k)??0)+1)
  })
  for (const street of streets) {
    let from=0,n=0
    const whole=line(street.line)
    street.line.forEach((p,i)=>{
      const last=i===street.line.length-1
      if (i===0 || !(last || uses.get(key(p))!>1)) return
      const part:Part={id:`${street.id}/${n++}`,street,line:line(street.line.slice(from,i+1)),first:whole.stations[from]!,arms:[undefined,undefined]}
      for (const end of [0,1] as const) {
        const q=end?p:street.line[from]!
        if (!(uses.get(key(q))!>1)) continue
        const {half,walks:[l,r]}=widthsAt(street,whole.stations[end?i:from]!),d=part.line.at(end?part.line.length:0).along,arm:Arm={part,end,along:end?[-d[0],-d[1]]:d,left:half+(end?r:l),right:half+(end?l:r),road:half,back:CLEAR}
        part.arms[end]=arm
        const k=key(q),node=nodes.get(k)??{at:q,arms:[]}
        node.arms.push(arm);nodes.set(k,node)
      }
      parts.push(part);from=i
    })
  }
  return {parts,nodes:[...nodes.values()]}
}

/** Where the left side of one arm meets the right side of the next one to its left. Distances from the crossing along both. */
function meet(a:Arm,b:Arm,left:number,right:number) {
  const [ax,az]=a.along,[bx,bz]=b.along,turn=ax*bz-az*bx
  // Left of a direction is (z, −x).
  const px=az*left,pz=-ax*left,qx=-bz*right,qz=bx*right
  if (Math.abs(turn)<.09) return {x:(px+qx)/2,z:(pz+qz)/2,t:0,u:0}
  const t=((qx-px)*bz-(qz-pz)*bx)/turn,u=((qx-px)*az-(qz-pz)*ax)/turn
  return {x:px+ax*t,z:pz+az*t,t,u}
}

/** Heights and floors of every street, corner and crossing. */
export function buildStreets(streets:readonly Street[]):StreetPlan {
  const floors:Floor[]=[],faces:Face[]=[],nodes:PathNode[]=[],ways:Omit<Path,'rise'>[]=[],edges:Edge[]=[],crossings:Crossing[]=[]
  const {parts,nodes:meets}=split(streets),index=new Map(streets.map((s,i)=>[s.id,i]))
  if (index.size!==streets.length) fail('duplicate','','Two streets have the same ID')
  const heading=(a:Arm)=>Math.atan2(-a.along[1],a.along[0])
  for (const n of meets) {
    n.arms.sort((a,b)=>heading(a)-heading(b))
    n.arms.forEach((a,i)=>{
      const b=n.arms[(i+1)%n.arms.length]!
      if (a!==b && a.along[0]*b.along[0]+a.along[1]*b.along[1]>Math.cos(SHARP)) fail('crossing',pointer(Math.max(index.get(a.part.street.id)!,index.get(b.part.street.id)!)),`${a.part.street.id} and ${b.part.street.id} meet too sharply`)
      for (const m of [meet(a,b,a.road,b.road),meet(a,b,a.left,b.right)]) { a.back=Math.max(a.back,m.t+CLEAR);b.back=Math.max(b.back,m.u+CLEAR) }
    })
  }
  const tri=(to:Floor[],feature:string,surface:string,...list:readonly XYZ[])=>{
    const corners=list.map(snapPoint)
    if (new Set(corners.map(String)).size===3) to.push({feature,surface,corners})
  }
  const quad=(to:Floor[],feature:string,surface:string,a:XYZ,b:XYZ,c:XYZ,d:XYZ)=>{ tri(to,feature,surface,a,b,c);tri(to,feature,surface,a,c,d) }
  const node=(id:string,at:XYZ)=>{ nodes.push({id,at:snapPoint(at)});return id }
  const flat=(a:XYZ,b:XYZ)=>Math.hypot(a[0]-b[0],a[2]-b[2])
  const raise=([x,y,z]:XYZ,by:number):XYZ=>[x,y+by,z]
  const middle=(a:XYZ,b:XYZ):XYZ=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]
  /** What a crossing needs to know of an arm: its square end, from the outer left to the outer right, looking away. */
  const ends=new Map<Arm,{outerLeft:XYZ,kerbLeft:XYZ,kerbRight:XYZ,outerRight:XYZ,left:string,right:string}>()

  for (const part of parts) {
    const {street,line:l,id,first}=part,wide=(s:number)=>widthsAt(street,first+s),kerb=street.kerb??KERB,at=pointer(index.get(street.id)!),walk=street.walkSurface??street.surface
    const start=part.arms[0]?.back??0,stop=l.length-(part.arms[1]?.back??0)
    const breaks=(street.widths??[]).map(w=>w.at-first)
    if (stop-start<CLEAR) fail('crossing',at,`${id} is too short for the crossings at its ends, or meets them too sharply`)
    const flights=(street.stairs??[]).map((f,k)=>({from:f.from-first,to:f.to-first,k})).filter(f=>f.to>0 && f.from<l.length).sort((a,b)=>a.from-b.from)
    flights.forEach((f,i)=>{
      const where=at+pointer('stairs',f.k),turn=[...l.stations,...breaks].some(s=>s>f.from+SAME && s<f.to-SAME)
      if (!(f.to-f.from>SAME) || turn || f.from<start || f.to>stop || (i>0 && f.from<flights[i-1]!.to)) fail('stairs',where,'Must lie on one straight part, apart from crossings, changes of width and other stairs')
    })
    // Stretches of ordinary street between crossings and stairs. The sidewalk comes down to the road at both kinds of ends.
    const stretches=[start,...flights.flatMap(f=>[f.from,f.to]),stop].reduce<[number,number][]>((all,v,i,list)=>i%2?[...all,[list[i-1]!,v]]:all,[])
    const side=(s:number,out:number):XYZ=>{
      const i=l.stations.findIndex(v=>Math.abs(v-s)<SAME)
      if (i>=0) return l.corner(i,out)
      const p=l.at(s)
      return [p.x+p.left[0]*out,p.y,p.z+p.left[1]*out]
    }
    const [wl,wr]=street.walks.map(w=>w>0),outer:[XYZ[],XYZ[]]=[[],[]]
    let before:[string,string]|undefined
    stretches.forEach(([a,b],n)=>{
      const low=[n>0?2:part.arms[0]?1:0,n<stretches.length-1?2:part.arms[1]?1:0] as const,ramp=Math.min(RAMP,(b-a)/2)
      const stations=[...new Set([a,...low[0]?[a+ramp]:[],...[...l.stations,...breaks].filter(s=>s>a+SAME && s<b-SAME),...low[1]?[b-ramp]:[],b])].sort((p,q)=>p-q).filter((s,i,all)=>i===0 || s-all[i-1]!>SAME)
      // Sidewalk height above the road at its kerb and at its outer edge.
      const lift=(s:number)=>{
        const near=(end:number,how:number)=>how?Math.min(1,Math.abs(s-end)/ramp):1,u=near(a,low[0]),v=near(b,low[1])
        return {kerb:kerb*Math.min(u,v),outer:kerb*Math.min(low[0]===2?u:1,low[1]===2?v:1)}
      }
      const rows=stations.map(s=>{const h=lift(s),{half,walks:[l,r]}=wide(s);return {s,kl:side(s,half),kr:side(s,-half),ol:raise(side(s,half+l),h.outer),or:raise(side(s,-half-r),h.outer),up:h.kerb,half,walks:[l,r] as const}})
      rows.slice(1).forEach((q,i)=>{
        const p=rows[i]!
        quad(floors,street.id+'/road',street.surface,p.kr,q.kr,q.kl,p.kl)
        if (wl) { quad(floors,street.id+'/left',walk,raise(p.kl,p.up),raise(q.kl,q.up),q.ol,p.ol);quad(faces,street.id+'/kerb',walk,p.kl,q.kl,raise(q.kl,q.up),raise(p.kl,p.up)) }
        if (wr) { quad(floors,street.id+'/right',walk,p.or,q.or,raise(q.kr,q.up),raise(p.kr,p.up));quad(faces,street.id+'/kerb',walk,q.kr,p.kr,raise(p.kr,p.up),raise(q.kr,q.up)) }
      })
      const lane=(r:typeof rows[number],s:0|1):XYZ=>s ? wr?middle(raise(r.kr,r.up),r.or):middle(r.kr,middle(r.kl,r.kr)) : wl?middle(raise(r.kl,r.up),r.ol):middle(r.kl,middle(r.kl,r.kr))
      const made=([0,1] as const).map(s=>{
        const width=Math.min(...rows.map(r=>r.walks[s])),half=Math.min(...rows.map(r=>r.half)),name=s?'right':'left',from=node(`${id}/${name}/${n}a`,lane(rows[0]!,s)),to=node(`${id}/${name}/${n}b`,lane(rows.at(-1)!,s))
        ways.push({from,to,kind:width?'walk':'road',width:width||half,length:rows.slice(1).reduce((sum,q,i)=>sum+flat(lane(rows[i]!,s),lane(q,s)),0)})
        return [from,to] as const
      })
      outer[0].push(...rows.map(r=>wl?r.ol:r.kl));outer[1].push(...rows.map(r=>wr?r.or:r.kr))
      if (before) {
        const f=flights[n-1]!
        for (const s of [0,1] as const) ways.push({from:before[s],to:made[s]![0],kind:'stairs',width:Math.min(...[f.from,f.to].map(v=>{const w=wide(v);return w.half+w.walks[s]})),length:f.to-f.from})
      }
      before=[made[0]![1],made[1]![1]]
      for (const [arm,r,k] of [[n===0?part.arms[0]:undefined,rows[0]!,0],[n===stretches.length-1?part.arms[1]:undefined,rows.at(-1)!,1]] as const) if (arm)
        ends.set(arm,k ? {outerLeft:wr?r.or:r.kr,kerbLeft:r.kr,kerbRight:r.kl,outerRight:wl?r.ol:r.kl,left:made[1]![1],right:made[0]![1]}
          : {outerLeft:wl?r.ol:r.kl,kerbLeft:r.kl,kerbRight:r.kr,outerRight:wr?r.or:r.kr,left:made[0]![0],right:made[1]![0]})
    })
    for (const f of flights) {
      const y0=l.at(f.from).y,rise=l.at(f.to).y-y0,count=Math.max(1,Math.round(Math.abs(rise)/STEP)),name=`${street.id}/stairs/${f.k}`
      const level=(s:number,out:number,y:number):XYZ=>{const p=side(s,out);return [p[0],y,p[2]]},L=(s:number)=>{const w=wide(s);return w.half+w.walks[0]},R=(s:number)=>{const w=wide(s);return -w.half-w.walks[1]}
      // Rising steps begin with a front, falling ones end with it, so both directions give the same stairs.
      for (let k=0;k<count;k++) {
        const s=f.from+(f.to-f.from)*k/count,e=f.from+(f.to-f.from)*(k+1)/count,y=y0+rise*(k+(rise>0?1:0))/count,front=rise>0?s:e
        quad(floors,name,street.surface,level(s,R(s),y),level(e,R(e),y),level(e,L(e),y),level(s,L(s),y))
        const low=y-Math.abs(rise)/count
        if (rise>0) quad(faces,name,street.surface,level(front,L(front),low),level(front,R(front),low),level(front,R(front),y),level(front,L(front),y))
        else quad(faces,name,street.surface,level(front,R(front),low),level(front,L(front),low),level(front,L(front),y),level(front,R(front),y))
      }
      for (const s of [0,1] as const) outer[s].push(level(f.from,(s?R:L)(f.from),y0),level(f.to,(s?R:L)(f.to),y0+rise))
    }
    const order=(list:readonly XYZ[])=>[...new Map(list.map(p=>[String(snapPoint(p)),snapPoint(p)])).values()].map(p=>({p,s:l.nearest(p[0],p[2]).s})).sort((a,b)=>a.s-b.s).map(e=>e.p)
    edges.push({id:id+'/left',street:street.id,side:'left',points:order(outer[0])},{id:id+'/right',street:street.id,side:'right',points:order(outer[1])})
  }

  const names=new Map<string,number>()
  for (const {at:[cx,cz,cy],arms} of meets) {
    const streets_=[...new Set(arms.map(a=>a.part.street.id))].sort(),base=streets_.join('+'),again=names.get(base)??0,id=again?`${base}@${again}`:base
    names.set(base,again+1)
    const centre:XYZ=[cx,cy,cz],ring:XYZ[]=[],corners:Corner[]=[],{surface}=arms.reduce((a,b)=>b.road>a.road?b:a).part.street
    const level=(a:Arm,t:number)=>a.part.line.at(a.end?a.part.line.length-Math.max(0,t):Math.max(0,t)).y
    arms.forEach((a,i)=>{
      const b=arms[(i+1)%arms.length]!,p=ends.get(a)!,q=ends.get(b)!,k=meet(a,b,a.road,b.road),o=meet(a,b,a.left,b.right)
      const inner:XYZ=[cx+k.x,(level(a,k.t)+level(b,k.u))/2,cz+k.z],wa=a.left-a.road,wb=b.right-b.road,up=wa&&wb?Math.max(a.part.street.kerb??KERB,b.part.street.kerb??KERB):0
      const outside:XYZ=[cx+o.x,(level(a,o.t)+level(b,o.u))/2+up,cz+o.z]
      // Beside a lane without a sidewalk the corner comes down to the road and ends on its rim.
      ring.push(p.kerbRight,p.kerbLeft,...!wa && o.t>k.t?[outside]:[],inner,...!wb && o.u>k.u?[outside]:[])
      corners.push({at:snapPoint(outside),leaves:{edge:a.part.id+(a.end?'/right':'/left'),end:a.end},arrives:{edge:b.part.id+(b.end?'/left':'/right'),end:b.end}})
      if (wa || wb) {
        const paving=(wa?a:b).part.street,name=`${id}/corner/${i}`,surface=paving.walkSurface??paving.surface
        if (wa) quad(floors,name,surface,inner,p.kerbLeft,p.outerLeft,outside)
        if (wb) quad(floors,name,surface,inner,outside,q.outerRight,q.kerbRight)
      }
      const from=nodes.find(n=>n.id===p.left)!.at,to=nodes.find(n=>n.id===q.right)!.at
      ways.push({from:p.left,to:q.right,kind:'corner',width:Math.min(wa||a.road,wb||b.road),length:flat(from,to)},
        {from:p.right,to:p.left,kind:'crossing',width:2,length:flat(nodes.find(n=>n.id===p.right)!.at,from)})
    })
    ring.forEach((p,i)=>tri(floors,id+'/road',surface,centre,p,ring[(i+1)%ring.length]!))
    crossings.push({id,at:snapPoint(centre),streets:streets_,corners})
  }
  const wrong=floors.find(f=>areaOf(f.corners)<=0)
  if (wrong) fail('crossing','',`${wrong.feature} folds over itself. Its streets meet too sharply or bend too close to each other`)
  const height=new Map(nodes.map(n=>[n.id,n.at[1]])),paths=ways.map(w=>({...w,rise:height.get(w.to)!-height.get(w.from)!}))
  return {floors,faces,nodes,paths,edges,crossings}
}

/** Every node somebody can get to. `steps:false` leaves out stairs, `width` everything narrower and `slope` everything steeper. */
export function reachable(plan:Pick<StreetPlan,'paths'>,from:string,{steps=true,width=0,slope=Infinity}:{readonly steps?:boolean,readonly width?:number,readonly slope?:number}={}):Set<string> {
  const next=new Map<string,string[]>(),seen=new Set([from]),open=[from]
  for (const p of plan.paths) if ((steps || p.kind!=='stairs') && p.width>=width && Math.abs(p.rise)<=slope*p.length) for (const [a,b] of [[p.from,p.to],[p.to,p.from]] as const) next.set(a,[...next.get(a)??[],b])
  while (open.length) for (const n of next.get(open.pop()!)??[]) if (!seen.has(n)) { seen.add(n);open.push(n) }
  return seen
}
