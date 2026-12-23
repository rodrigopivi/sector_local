// ART_21 • Street conversations. Pairs and trios of walkers stop at a gathering
// spot, talk in turns, say goodbye and rejoin the route they were on.
//
// Pure planning: no three.js, browser, clock or Math.random. World metres, yaw 0
// faces −Z, elapsed simulation seconds. A conversation is planned whole and
// checked before anyone turns off their route, so its choices depend only on the
// seed, the spot, the resident IDs and where they were, never on the frame rate.
// The crowd stays the owner of its residents. This returns poses for the few who
// are talking and gives each one back once, with the route distance to resume at.

interface Point{readonly x:number,readonly z:number}
/** A measured crowd route (measure in src/pedestrians.ts). */
export interface Track{
  readonly total:number,readonly maxSide?:number
  readonly at:(distance:number)=>{x:number,z:number,tx:number,tz:number}
  readonly crossing?:string,readonly seat?:number
}
/** The fields read from a crowd resident. Person fits once it has a stable id. */
export interface Resident extends Point{
  readonly id:string,readonly role:string,readonly yaw:number,readonly speed:number,readonly cruise:number
  readonly route?:string,readonly distance:number,readonly dir:number,readonly side:number
  readonly wait:number,readonly pause:number,readonly gone:boolean,readonly leaving:boolean
  /** Whoever this child or partner walks beside. */
  readonly guardian?:object|undefined
  readonly rest?:object|undefined,readonly pushchair?:number
  readonly look:{readonly age:number,readonly height?:number}
  /** Never asked to stop, but still walked around. */
  readonly quiet?:boolean
}
/** A place to stand beside a route. offset is metres to the right of its direction, to the line nearest the walkers. */
export interface Spot{readonly id:string,readonly route:string,readonly distance:number,readonly offset:number}
export interface Zone{readonly kind:'crossing'|'threshold',readonly x0:number,readonly x1:number,readonly z0:number,readonly z1:number}
export interface Street{
  readonly routes:Readonly<Record<string,Track>>
  readonly spots:readonly Spot[]
  /** Metres from a point to the nearest fixed obstacle. */
  readonly clear:(x:number,z:number)=>number
  readonly ground:(x:number,z:number)=>number|undefined
  /** Carriageways and doorways. Nobody stops there, and no planned step enters a crossing. */
  readonly zones:readonly Zone[]
  readonly seats:readonly (Point & {readonly id:string})[]
  /** Who holds a seat, or null. */
  readonly holder:(seat:string)=>string|null
}
export type Refusal='route'|'crossing'|'threshold'|'narrow'|'obstacle'|'level'|'seat'
export interface Pose extends Point{
  readonly yaw:number,readonly speed:number
  readonly phase:'approach'|'wait'|'talk'|'goodbye'|'leave'
  /** Head turn from the shoulders, the shoulders' own turn from the feet, and head pitch, positive up. Radians. */
  readonly head:number,readonly turn:number,readonly tilt:number
  /** 0 to 1: how much this resident is speaking, and a listener's nod. */
  readonly speaking:number,readonly nod:number
  /** Seconds since the group formed, and since the talk began (negative before). Turn times count from the latter. */
  readonly time:number,readonly clock:number,readonly turns:readonly Turn[]
}
export interface Release extends Point{
  readonly id:string,readonly reason:'finished'|'evacuated'|'player'|'blocked'|'lost'
  readonly yaw:number,readonly speed:number
  /** Where to resume on the original route. Absent for a companion, who follows an adult. */
  readonly distance?:number
}
export interface Turn{readonly speaker:string,readonly start:number,readonly end:number}

/** Distances in metres, times in seconds. */
export const TALK={
  /** From a resident to the outer edge of any walking lane. The crowd stops for anyone within 0.75. */
  pass:.78,
  /** Between two people, and to a fixed obstacle. */
  apart:.5,clear:.32,
  /** How far ahead of a walker a spot may be. */
  near:3,far:12,
  /** Longest wait for the last to arrive. */
  wait:5,
  /** Someone nearer than this to the player gives way. */
  personal:.62,
  cooldown:[60,120],spotCooldown:[25,50],
  /** A staged group talks on until the player has been this near for this long. */
  seen:25,seenFor:20,
} as const
const AHEAD={yaw:0,tilt:0}
const LOOK=.5,SETTLE=.7,GOODBYE=1.6,REJOIN=2.6,FAREWELL=.45

const smooth=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k)}
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const facing=(dx:number,dz:number)=>Math.atan2(-dx,-dz)
const gap=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const reach=(z:Zone,p:Point)=>Math.hypot(Math.max(z.x0-p.x,0,p.x-z.x1),Math.max(z.z0-p.z,0,p.z-z.z1))
/** A private random stream for one conversation. */
function stream(seed:number,key:string){
  let a=seed>>>0
  for(let i=0;i<key.length;i++)a=Math.imul(a^key.charCodeAt(i),0x01000193)>>>0
  return ()=>{
    a=(a+0x6D2B79F5)>>>0
    let t=a
    t=Math.imul(t^t>>>15,t|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
}

/** The point the crowd steers a walker to at this route distance (place in src/pedestrians.ts). */
export function laneAt(r:Track,distance:number,dir:number,side:number):Point{
  const q=r.at(distance),a=r.at(distance-.6),b=r.at(distance+.6),n=Math.hypot(b.x-a.x,b.z-a.z)||1
  const s=dir*Math.min(r.maxSide??.9,Math.abs(side))
  return {x:q.x-(b.z-a.z)/n*s,z:q.z+(b.x-a.x)/n*s}
}

/** A walk along a line, eased at both ends. */
interface Walk{readonly points:readonly Point[],readonly s:readonly number[],readonly h:readonly number[],readonly length:number
  readonly v0:number,readonly v:number,readonly v1:number,readonly t1:number,readonly t2:number,readonly time:number}
const SPEED_UP=.9,SLOW_DOWN=.8
function walk(line:readonly Point[],v0:number,cruise:number,v1:number):Walk|undefined{
  const points=line.filter((p,i)=>!i || gap(p,line[i-1]!)>1e-4),s=[0],legs:number[]=[]
  if(points.length<2)return
  for(let i=1;i<points.length;i++){
    const a=points[i-1]!,b=points[i]!,yaw=facing(b.x-a.x,b.z-a.z)
    s.push(s[i-1]!+gap(a,b))
    legs.push(i>1?legs[i-2]!+wrap(yaw-legs[i-2]!):yaw)
  }
  const h=points.map((_,i)=>i?i<legs.length?(legs[i-1]!+legs[i]!)/2:legs[i-1]!:legs[0]!),length=s.at(-1)!
  // Reach the walking pace only if there is room to stop again.
  const v=Math.min(Math.max(cruise,v0),Math.sqrt((length+v0*v0/2/SPEED_UP+v1*v1/2/SLOW_DOWN)/(.5/SPEED_UP+.5/SLOW_DOWN)))
  if(v<v0-1e-9 || v<v1-1e-9)return
  const t1=(v-v0)/SPEED_UP,t3=(v-v1)/SLOW_DOWN
  const t2=t1+Math.max(0,length-(v+v0)/2*t1-(v+v1)/2*t3)/v
  return {points,s,h,length,v0,v,v1,t1,t2,time:t2+t3}
}
function along(w:Walk,time:number){
  const t=Math.max(0,Math.min(w.time,time)),up=Math.min(t,w.t1),flat=Math.max(0,Math.min(t,w.t2)-w.t1),down=Math.max(0,t-w.t2)
  const d=Math.min(w.length,w.v0*up+SPEED_UP*up*up/2+w.v*flat+w.v*down-SLOW_DOWN*down*down/2)
  let i=1
  while(i<w.s.length-1 && w.s[i]!<d)i++
  const k=(d-w.s[i-1]!)/(w.s[i]!-w.s[i-1]!),a=w.points[i-1]!,b=w.points[i]!
  return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,yaw:w.h[i-1]!+(w.h[i]!-w.h[i-1]!)*k,
    speed:time<0?0:time>=w.time?w.v1:down?w.v-SLOW_DOWN*down:w.v0+SPEED_UP*up}
}
function curve(a:Point,ta:Point,b:Point,tb:Point){
  const k=gap(a,b)*.4,out:Point[]=[]
  for(let i=0;i<=12;i++){
    const t=i/12,u=1-t,p=u*u*u,q=3*u*u*t,r=3*u*t*t,s=t*t*t
    out.push({x:p*a.x+q*(a.x+ta.x*k)+r*(b.x-tb.x*k)+s*b.x,z:p*a.z+q*(a.z+ta.z*k)+r*(b.z-tb.z*k)+s*b.z})
  }
  return out
}

interface Slot extends Point{readonly face:number}
interface Look{readonly at:number,readonly yaw:number,readonly tilt:number}
interface Voice{readonly id:string,readonly looks:readonly Look[],readonly nods:readonly {at:number,long:number}[]}
interface Companion extends Slot{readonly id:string,readonly yaw:number,readonly r0:number,readonly a0:number,readonly r1:number,readonly a1:number}
/** One walker, with the child or partner beside them. */
interface Party{
  readonly id:string,readonly route:string,readonly dir:number,readonly yaw:number,readonly slot:Slot,readonly companion?:Companion|undefined
  readonly come:Walk,readonly go:Walk
  /** Route distances where the walk began and where it resumes. */
  readonly from:number,readonly resume:number
  /** Seconds after the goodbye before setting off. */
  readonly after:number
  /** Seconds lost to people in the way, before and after talking, and the current pace. */
  late:number,held:number,pace:number,stuck:number,done:boolean
}
interface Group{
  readonly id:string,readonly spot:Spot,readonly start:number,readonly parties:readonly Party[]
  turns:readonly Turn[],voices:ReadonlyMap<string,Voice>
  /** Length of the talk, and when it starts, in seconds since the group formed. */
  length:number,begin:number
  /** Seconds the player has been near a staged group. Undefined when it ends by itself. */
  seen?:number|undefined
  /** Another round of turns. */
  readonly more:(round:number)=>Talk
  round:number
}
interface Talk{readonly turns:readonly Turn[],readonly voices:ReadonlyMap<string,Voice>,readonly length:number}
const turnTime=(angle:number)=>Math.max(.6,.63*Math.abs(angle))
const goTurn=(p:Party,face:number)=>wrap(face-p.go.h[0]!)
const setOff=(p:Party)=>.45*turnTime(goTurn(p,p.slot.face))
const goTime=(g:Group,p:Party,t:number)=>t-g.begin-g.length-p.after-p.held

/** Place one party at a time since the group formed. */
function stand(g:Group,p:Party,t:number){
  const leaving=goTime(g,p,t),off=setOff(p),went=leaving>0
  const at=went?along(p.go,leaving-off):along(p.come,t-p.late)
  const yaw=(face:number,first:number)=>{
    if(went){const turn=goTurn(p,face);return at.yaw+turn*(1-smooth(leaving/turnTime(turn)))}
    const turn=wrap(face-p.come.h.at(-1)!),u=t-p.late
    return at.yaw+turn*smooth((u-p.come.time+.55)/turnTime(turn))+first*(1-smooth(u/.6))
  }
  const lead={x:at.x,z:at.z,yaw:yaw(p.slot.face,wrap(p.yaw-p.come.h[0]!)),speed:at.speed}
  const c=p.companion
  if(!c)return {lead,at}
  // Swing round the adult, never through them. The same side comes back on leaving.
  const k=went?1-smooth((leaving-off)/p.go.time):smooth((t-p.late)/p.come.time)
  const r=c.r0+(c.r1-c.r0)*k,a=c.a0+wrap(c.a1-c.a0)*k
  return {lead,at,beside:{x:at.x+r*Math.cos(a),z:at.z+r*Math.sin(a),yaw:yaw(c.face,wrap(c.yaw-p.come.h[0]!))}}
}

export function createConversations(street:Street,{seed=21,limit=2,staged}:{
  seed?:number,
  /** Meet here at the start and talk until the player has seen it. Each spot is tried in turn. */
  staged?:{readonly spots:readonly string[],readonly members:readonly string[]}|undefined
  /** Most conversations at one time. */
  limit?:number}={}){
  const byId=new Map(street.spots.map(s=>[s.id,s]))
  if(byId.size!==street.spots.length)throw Error('Spot IDs must be unique')
  let groups:Group[]=[],elapsed=0,looked=0,formed=0,stopped=false,waiting=staged
  /** Residents and spots, and when each is free again. */
  const rested=new Map<string,number>(),aired=new Map<string,number>()
  let poses=new Map<string,Pose>()

  // ---------- Where people may stand ----------
  function frame(s:Spot){
    const r=street.routes[s.route]!,q=r.at(s.distance),sign=Math.sign(s.offset)||1
    const out={x:-q.tz*sign,z:q.tx*sign},c={x:q.x+out.x*Math.abs(s.offset),z:q.z+out.z*Math.abs(s.offset)}
    return {t:{x:q.tx,z:q.tz},out,c,point:(u:number,v:number):Point=>({x:c.x+q.tx*u+out.x*v,z:c.z+q.tz*u+out.z*v})}
  }
  const lanes=new Map<string,{x:number,z:number,edge:number}[]>()
  /** Lane centres near a spot, from every route. */
  function lanesNear(s:Spot){
    let near=lanes.get(s.id)
    if(!near){
      near=[]
      const {c}=frame(s)
      for(const r of Object.values(street.routes))for(let d=0;d<r.total+.25;d+=.25){
        const q=r.at(Math.min(d,r.total)),far=gap(q,c)
        if(far<5)near.push({x:q.x,z:q.z,edge:r.maxSide??.9})
        // Nothing until the route could be back within reach.
        else d+=far-5
      }
      lanes.set(s.id,near)
    }
    return near
  }
  /** Why nobody should ever stand at a point beside this spot. */
  function unfit(s:Spot,p:Point):Refusal|null{
    for(const z of street.zones)if(reach(z,p)<.6)return z.kind
    if(street.clear(p.x,p.z)<TALK.clear)return 'obstacle'
    const q=street.routes[s.route]!.at(s.distance),y=street.ground(p.x,p.z),floor=street.ground(q.x,q.z)
    if(y===undefined || floor===undefined || Math.abs(y-floor)>.08)return 'level'
    return lanesNear(s).some(l=>gap(l,p)<l.edge+TALK.pass)?'narrow':null
  }
  const taken=(p:Point)=>street.seats.some(b=>gap(b,p)<1.2 && street.holder(b.id)!==null)
  const refuse=(s:Spot,p:Point)=>unfit(s,p) ?? (taken(p)?'seat':null)
  const PLACES=[-LOOK-.08,0,LOOK+.08]
  function survey(s:Spot):Refusal|null{
    const r=street.routes[s.route]
    if(!r || r.seat!==undefined || s.distance<4 || s.distance>r.total-4)return 'route'
    if(r.crossing!==undefined)return 'crossing'
    const {point}=frame(s)
    for(const u of PLACES){
      const no=unfit(s,point(u,0))
      if(no)return no
      // The walkers' own lane must stay open beside the group.
      const q=r.at(s.distance+u)
      for(const k of [-1,1])if(street.clear(q.x-q.tz*k*(r.maxSide??.9),q.z+q.tx*k*(r.maxSide??.9))<.3)return 'narrow'
    }
    return null
  }
  /** The street does not move, so survey each spot once. Only its benches change. */
  const surveyed=new Map<Spot,Refusal|null>()
  /** Why this spot cannot host a pair now, or null. */
  function refusal(s:Spot):Refusal|null{
    let no=surveyed.get(s)
    if(no===undefined)surveyed.set(s,no=survey(s))
    if(no)return no
    const {point}=frame(s)
    return PLACES.some(u=>taken(point(u,0)))?'seat':null
  }
  /** Fixed obstacles, carriageways, kerbs and people standing still along a walk. */
  function open(w:Walk,still:readonly Resident[]){
    let last:number|undefined
    for(let t=0;t<w.time+.25;t+=.25){
      const p=along(w,t),y=street.ground(p.x,p.z)
      if(y===undefined || last!==undefined && Math.abs(y-last)>.07 || street.clear(p.x,p.z)<TALK.clear)return false
      if(street.zones.some(z=>z.kind==='crossing' && reach(z,p)<.3) || still.some(o=>gap(o,p)<TALK.apart+.05))return false
      last=y
    }
    return true
  }

  // ---------- Planning ----------
  const companionOf=(p:Resident,people:readonly Resident[])=>people.find(o=>o.guardian===p)
  /** Only someone already walking their route may be asked. Sitters, shoppers and prams are left alone. */
  function free(p:Resident){
    return p.role==='walk' && !p.gone && !p.leaving && !p.guardian && !p.rest && p.pushchair===undefined && p.route!==undefined && !p.quiet && !waiting?.members.includes(p.id) &&
      p.wait<=0 && p.pause<=0 && p.speed>.4 && !poses.has(p.id) && (rested.get(p.id)??0)<=elapsed
  }
  function nearest(r:Track,p:Point,a:number,b:number){
    let best=a,d=Infinity
    for(let i=0,n=Math.ceil(Math.abs(b-a)/.1);i<=n;i++){
      const s=a+(b-a)*i/Math.max(1,n),e=gap(r.at(s),p)
      if(e<d-1e-9){d=e;best=s}
    }
    return best
  }
  function plan(s:Spot,cast:readonly Resident[],people:readonly Resident[]):Group|undefined{
    const id=s.id+'#'+formed,random=stream(seed,[s.id,formed,...cast.map(p=>p.id)].join('|')),{t,out,c,point}=frame(s)
    const r=street.routes[s.route]!,half=LOOK+random()*.06,depth=.94+random()*.08
    const spots:Point[]=[point(-half,0),point(half,random()*.05)]
    if(cast.length===3)spots.push(point((random()-.5)*.1,depth))
    if(spots.some(p=>refuse(s,p)))return
    const centre={x:spots.reduce((n,p)=>n+p.x,0)/spots.length,z:spots.reduce((n,p)=>n+p.z,0)/spots.length}
    // People rarely square up exactly.
    const slots:Slot[]=spots.map(p=>({...p,face:facing(centre.x-p.x,centre.z-p.z)+(random()-.5)*.24}))
    const guests=cast.map(p=>companionOf(p,people)),members=new Set<Resident>([...cast,...guests.filter(g=>g!==undefined)])
    const still=people.filter(o=>!members.has(o) && !o.gone && o.speed<.05 && gap(o,c)<16)
    if(still.some(o=>slots.some(q=>gap(o,q)<.8)))return
    type Draft=Omit<Party,'after'|'go'>&{readonly ways:readonly Walk[]}
    function draft(p:Resident,slot:Slot,guest:Resident|undefined):Draft|undefined{
      const d=nearest(r,slot,s.distance-1.5,s.distance+1.5),bend=d-p.dir*1.9,resume=d+p.dir*REJOIN,ahead={x:t.x*p.dir,z:t.z*p.dir}
      if((bend-p.distance)*p.dir<.4 || resume<.5 || resume>r.total-.5)return
      // Keep to the walker's own lane until near the spot, easing out any sidestep.
      const line:Point[]=[],n=Math.ceil(Math.abs(bend-p.distance)/.3),first=laneAt(r,p.distance,p.dir,p.side)
      for(let i=0;i<=n;i++){
        const q=laneAt(r,p.distance+(bend-p.distance)*i/n,p.dir,p.side),k=1-smooth(Math.abs(bend-p.distance)*i/n/2.5)
        line.push({x:q.x+(p.x-first.x)*k,z:q.z+(p.z-first.z)*k})
      }
      // Walk straight up to the others, or step out of the lane and turn to them.
      const face={x:-Math.sin(slot.face),z:-Math.cos(slot.face)},ends=face.x*ahead.x+face.z*ahead.z>.2?[face,ahead,out]:[ahead,out]
      let come:Walk|undefined
      for(const end of ends){
        const w=walk([...line,...curve(line.at(-1)!,ahead,slot,end)],p.speed,p.cruise,0)
        if(w && open(w,still)){come=w;break}
      }
      const back=laneAt(r,resume,p.dir,p.side),ways:Walk[]=[]
      for(const [a,b] of [[-1,.5],[-1,0],[-.2,1],[-1,-.4]] as const){
        const n=Math.hypot(a,b),w=walk(curve(slot,{x:(out.x*a+ahead.x*b)/n,z:(out.z*a+ahead.z*b)/n},back,ahead),0,p.cruise,Math.min(p.cruise,1)*.9)
        if(w && open(w,still))ways.push(w)
      }
      if(!come || !ways.length)return
      let companion:Companion|undefined
      if(guest){
        const a0=Math.atan2(guest.z-p.z,guest.x-p.x),r0=gap(guest,p)
        if(guest.gone || guest.leaving || guest.rest || r0<TALK.apart || r0>1.16)return
        // Beside the adult, on the side they already walk. A child may also stand
        // behind, but a partner is part of the talk.
        const near=[1.45,-1.45,1.75,-1.75,...guest.look.age<13?[2.3,-2.3,Math.PI]:[]].map(turn=>{
          const a=Math.atan2(-Math.cos(slot.face+turn),-Math.sin(slot.face+turn)),q={x:slot.x+.68*Math.cos(a),z:slot.z+.68*Math.sin(a)}
          return {...q,a1:a,swing:Math.abs(wrap(a-a0))}
        }).filter(q=>slots.every(o=>o===slot || gap(o,q)>.62) && !refuse(s,q) && still.every(o=>gap(o,q)>.7)).sort((a,b)=>a.swing-b.swing)[0]
        if(!near)return
        companion={id:guest.id,yaw:guest.yaw,x:near.x,z:near.z,face:facing(centre.x-near.x,centre.z-near.z),r0,a0,r1:.68,a1:near.a1}
      }
      return {id:p.id,route:s.route,dir:p.dir,yaw:p.yaw,slot,companion,come,ways,from:p.distance,resume,late:0,held:0,pace:1,stuck:0,done:false}
    }
    const orders=cast.length===2?[[0,1],[1,0]]:[[0,1,2],[1,0,2],[0,2,1],[2,0,1],[1,2,0],[2,1,0]]
    // Prefer whoever reaches a place without passing the others.
    const cost=(o:readonly number[])=>o.reduce((n,k,i)=>n+gap(cast[i]!,slots[k]!)**2,0)
    const drafts=new Map<string,Draft|undefined>()
    const drafted=(i:number,k:number)=>{
      const key=i+'>'+k
      if(!drafts.has(key))drafts.set(key,draft(cast[i]!,slots[k]!,guests[i]))
      return drafts.get(key)
    }
    for(const order of orders.sort((a,b)=>cost(a)-cost(b))){
      const chosen=order.map((k,i)=>drafted(i,k))
      if(!chosen.every(d=>d!==undefined))continue
      const times=chosen.map(d=>d.come.time)
      if(Math.max(...times)-Math.min(...times)>TALK.wait)continue
      const talk=script(cast,guests,chosen,random)
      const build=(ways:readonly number[],after:readonly number[]):Group=>({id,spot:s,start:elapsed,begin:Math.max(...times)+SETTLE,...talk,round:0,
        more:round=>script(cast,guests,chosen,stream(seed,id+'|round '+round)),
        parties:chosen.map(({ways:w,...d},i)=>({...d,go:w[ways[i]!%w.length]!,after:after[i]!}))})
      const last=Math.max(...times)
      if(!apart(build([0,0,0],[0,0,0]),0,last+.5))continue
      // Nobody leaves in step. Try who goes first, then longer gaps.
      const first=random()<.5
      for(const wait of [.35+random()*.5,1.5,2.6])for(let k=0;k<12;k++){
        const n=chosen.length,after=chosen.map((_,i)=>wait*((first?i+k:n-1-i+k)%n)),way=Math.floor(k/n)
        const g=build([way,way,way],after)
        if(apart(g,g.begin+g.length,g.begin+g.length+Math.max(...g.parties.map(p=>p.after+setOff(p)+p.go.time))))return g
      }
    }
    return
  }
  /** Keep everyone in the group a body apart, turning no faster than a person would and companions at walking pace. */
  function apart(g:Group,from:number,to:number){
    let last:(Point & {yaw:number}|undefined)[]=[]
    for(let t=from;t<to;t+=.1){
      const all=g.parties.flatMap(p=>{
        // Whoever has gone is the crowd's again.
        if(goTime(g,p,t)>setOff(p)+p.go.time)return [undefined,undefined]
        const {lead,beside}=stand(g,p,t)
        return [lead,beside]
      })
      for(const [i,a] of all.entries())if(a){
        const was=last[i]
        if(was && (Math.abs(wrap(a.yaw-was.yaw))>.1*3 || gap(a,was)>.1*2))return false
        if(i%2 && street.clear(a.x,a.z)<TALK.clear)return false
        for(let j=0;j<i;j++)if(all[j] && gap(a,all[j]!)<TALK.apart+.03)return false
      }
      last=all
    }
    return true
  }
  /** Uneven turns, where each person looks and when listeners nod. Times are from the start of the talk. */
  function script(cast:readonly Resident[],guests:readonly (Resident|undefined)[],parties:readonly {slot:Slot,companion?:Companion|undefined}[],random:()=>number):Talk{
    const eyes=(p:Resident)=>.93*(p.look.height??1.65)
    const people=parties.flatMap((p,i)=>{
      const guest=guests[i]
      return [{id:cast[i]!.id,at:p.slot,child:false,eyes:eyes(cast[i]!)},...p.companion && guest?[{id:guest.id,at:p.companion as Slot,child:guest.look.age<13,eyes:eyes(guest)}]:[]]
    })
    const adults=people.filter(p=>!p.child),count=adults.length*2+Math.floor(random()*4)
    const turns:Turn[]=[],spoken=new Map<string,number>()
    let t=.2+random()*.4,speaker=adults[Math.floor(random()*adults.length)]!
    for(let i=0;i<count;i++){
      const long=.9+random()**2*6
      turns.push({speaker:speaker.id,start:t,end:t+long})
      spoken.set(speaker.id,(spoken.get(speaker.id)??0)+1)
      t+=long+.15+random()*.65
      // Sometimes the same person goes on after a pause. Quiet ones get their turn.
      if(random()<.14 && i<count-adults.length)continue
      const others=adults.filter(p=>p!==speaker),least=Math.min(...others.map(p=>spoken.get(p.id)??0)),quiet=others.filter(p=>(spoken.get(p.id)??0)===least)
      speaker=quiet[Math.floor(random()*quiet.length)]!
    }
    const length=t+GOODBYE,voices=new Map<string,Voice>()
    for(const p of people){
      const looks:Look[]=[{at:0,yaw:0,tilt:0}],nods:{at:number,long:number}[]=[]
      const to=(q:Slot)=>Math.max(-1,Math.min(1,wrap(facing(q.x-p.at.x,q.z-p.at.z)-p.at.face)))
      // Adults look down to a child, and children up.
      const up=(q:typeof p)=>Math.max(-.45,Math.min(.45,Math.atan2(q.eyes-p.eyes,gap(q.at,p.at))))
      const look=(at:number,yaw:number,tilt:number)=>{if(at-looks.at(-1)!.at>.6 && at<t-.6)looks.push({at,yaw,tilt})}
      for(const turn of turns){
        const mine=turn.speaker===p.id,long=turn.end-turn.start
        const target=mine?adults.filter(o=>o.id!==p.id)[Math.floor(random()*(adults.length-1))]!:people.find(o=>o.id===turn.speaker)!
        // Listeners notice a new speaker a moment late.
        const begin=turn.start+(mine?0:.12+random()*.35)
        look(begin,to(target.at),up(target))
        // Look away to think, or because a child is easily distracted.
        if(long>2.4 && random()<(p.child ? .8:mine ? .6:.25)){
          const away=begin+.8+random()*(long-2)
          look(away,Math.max(-1,Math.min(1,to(target.at)+(random()<.5?-1:1)*(.3+random()*.4))),up(target)-.1)
          look(away+.7+random()*.6,to(target.at),up(target))
        }
        if(!mine)for(let n=turn.start+.7+random();n<turn.end-.4;n+=1.3+random()*2.6)if(random()<(p.child ? .3:.75))nods.push({at:n,long:.45+random()*.4})
      }
      looks.push({at:t,yaw:0,tilt:0})
      voices.set(p.id,{id:p.id,looks,nods})
    }
    return {turns,voices,length}
  }

  // ---------- Playing ----------
  function gaze(v:Voice,t:number){
    let i=v.looks.length-1
    while(i>0 && v.looks[i]!.at>t)i--
    const b=v.looks[i]!,a=v.looks[i-1]??b
    const k=smooth((t-b.at)/.5)
    return {yaw:a.yaw+(b.yaw-a.yaw)*k,tilt:a.tilt+(b.tilt-a.tilt)*k}
  }
  function show(g:Group,p:Party){
    const t=elapsed-g.start,{lead,at,beside}=stand(g,p,t),talk=t-g.begin,left=goTime(g,p,t)>0
    const phase=left?'leave':talk>=g.length-GOODBYE?'goodbye':talk>=0?'talk':t-p.late>=p.come.time?'wait':'approach'
    const write=(id:string,q:Point & {yaw:number},speed:number)=>{
      const v=g.voices.get(id)!,look=talk>0 && !left?gaze(v,talk):AHEAD
      let speaking=0,nod=0
      if(talk>0 && !left){
        for(const turn of g.turns)if(turn.speaker===id && talk>turn.start-.1 && talk<turn.end+.2)
          speaking=Math.max(speaking,Math.min(smooth((talk-turn.start+.1)/.3),1-smooth((talk-turn.end+.1)/.3)))
        for(const n of v.nods)if(talk>n.at && talk<n.at+n.long)nod=Math.sin((talk-n.at)/n.long*Math.PI)**2
        // Everyone nods goodbye.
        const bye=(talk-g.length+GOODBYE-.3)/FAREWELL
        if(bye>0 && bye<1)nod=Math.sin(bye*Math.PI)**2
      }
      // The shoulders follow a long look a little. The feet stay where they are.
      poses.set(id,{x:q.x,z:q.z,yaw:q.yaw,speed,phase,head:look.yaw*.75,turn:look.yaw*.25,tilt:look.tilt,speaking,nod,time:t,clock:talk,turns:g.turns})
    }
    write(p.id,lead,at.speed*p.pace)
    if(beside){
      const before=stand(g,p,t-.02).beside!
      write(p.companion!.id,beside,gap(before,beside)/.02*p.pace)
    }
  }
  /** Carry a staged talk on with another round, forgetting what has been said. */
  function linger(g:Group,dt:number,player:Point|null){
    if(g.seen===undefined)return
    const t=elapsed-g.start-g.begin,end=g.length-GOODBYE
    if(player && gap(player,frame(g.spot).c)<TALK.seen)g.seen+=dt
    if(g.seen>=TALK.seenFor){g.seen=undefined;return}
    if(t<end-1)return
    const next=g.more(++g.round),later=<T extends {at:number}>(v:T)=>({...v,at:v.at+end})
    g.turns=[...g.turns.filter(q=>q.end>t-3),...next.turns.map(q=>({...q,start:q.start+end,end:q.end+end}))]
    g.voices=new Map([...g.voices].map(([id,v])=>{
      const w=next.voices.get(id)!,old=v.looks.slice(0,-1)
      return [id,{id,looks:[...old.slice(-3),...w.looks.slice(1).map(later)],nods:[...v.nods.filter(n=>n.at+n.long>t),...w.nods.map(later)]}]
    }))
    g.length=end+next.length
  }
  const idsOf=(p:Party)=>p.companion?[p.id,p.companion.id]:[p.id]
  function release(g:Group,p:Party,reason:Release['reason'],out:Release[]){
    const random=stream(seed,g.id+p.id),r=street.routes[p.route]!
    p.done=true
    for(const id of idsOf(p)){
      const q=poses.get(id)!
      poses.delete(id)
      rested.set(id,elapsed+TALK.cooldown[0]+random()*(TALK.cooldown[1]-TALK.cooldown[0]))
      out.push({id,reason,x:q.x,z:q.z,yaw:q.yaw,speed:q.speed,
        ...id===p.id?{distance:reason==='finished'?p.resume:nearest(r,q,p.from,p.resume)}:{}})
    }
  }
  function close(g:Group,reason:Release['reason'],out:Release[]){
    for(const p of g.parties)if(!p.done)release(g,p,reason,out)
    aired.set(g.spot.id,elapsed+TALK.spotCooldown[0]+stream(seed,g.id)()*(TALK.spotCooldown[1]-TALK.spotCooldown[0]))
    groups=groups.filter(o=>o!==g)
  }
  /** Ease to a stop behind anyone in the way instead of walking through them. */
  function delay(g:Group,p:Party,dt:number,others:readonly Resident[],player:Point|null){
    const t=elapsed-g.start,left=goTime(g,p,t)>0,moving=left || t-p.late<p.come.time
    if(!moving){p.pace=1;p.stuck=0;return}
    const own=idsOf(p),{at}=stand(g,p,t),fx=-Math.sin(at.yaw),fz=-Math.cos(at.yaw)
    const ahead=(o:Point,far:number,pace:number)=>own.some(id=>{
      const q=poses.get(id)!,dx=o.x-q.x,dz=o.z-q.z,d=dx*fx+dz*fz
      return d>0 && d<far && Math.abs(dx*fz-dz*fx)<.48 && (d<.6 || pace<at.speed-.05)
    })
    // The plan already keeps its own people apart, unless someone was held up.
    const onTime=g.parties.every(o=>o.late===0 && o.held===0)
    const blocked=player!==null && ahead(player,1.3,0) || others.some(o=>!own.includes(o.id) && !(onTime && g.voices.has(o.id)) &&
      ahead(poses.get(o.id)??o,g.voices.has(o.id)?.7:.95,-o.speed*(Math.sin(o.yaw)*fx+Math.cos(o.yaw)*fz)))
    const before=p.pace
    p.pace+=((blocked?0:1)-p.pace)*(1-Math.exp(-dt*7))
    if(p.pace>.999)p.pace=1
    const lost=dt*(1-(before+p.pace)/2)
    if(left)p.held+=lost
    else p.late+=lost
    p.stuck=blocked?p.stuck+dt:0
  }
  function seek(people:readonly Resident[]){
    if(waiting){
      const cast=waiting.members.map(id=>people.find(p=>p.id===id))
      // Everyone is on the move after a second or so. Later the chance has gone.
      if(cast.every(p=>p!==undefined && p.speed>.4 && !p.leaving && !p.gone))for(const id of waiting.spots){
        const s=byId.get(id),g=s && !refusal(s) && plan(s,cast as Resident[],people)
        if(g){g.seen=0;groups.push(g);formed++;waiting=undefined;for(const p of g.parties)show(g,p);return}
      }
      if(elapsed>4)waiting=undefined
    }
    if(groups.length>=limit || !street.spots.length)return
    const walkers=people.filter(free).sort((a,b)=>a.id<b.id?-1:1)
    if(walkers.length<2)return
    const first=Math.floor(stream(seed,'look|'+looked)()*street.spots.length),found:{s:Spot,near:Resident[]}[]=[]
    for(let i=0;i<street.spots.length;i++){
      const s=street.spots[(first+i)%street.spots.length]!
      if((aired.get(s.id)??0)>elapsed)continue
      const near=walkers.filter(p=>p.route===s.route).map(p=>({p,d:(s.distance-p.distance)*p.dir})).filter(({d})=>d>TALK.near && d<TALK.far)
        .sort((a,b)=>a.d-b.d).map(({p})=>p)
      if(near.length>1)found.push({s,near})
    }
    // Three people nearing one spot is rare, so take that chance first. A few
    // attempts a look keep a busy street about as cheap as a quiet one.
    found.sort((a,b)=>Math.min(3,b.near.length)-Math.min(3,a.near.length))
    let tries=0
    for(const {s,near} of found){
      if(refusal(s) || groups.some(g=>gap(frame(g.spot).c,frame(s).c)<4))continue
      const g=near.length>2 && plan(s,near.slice(0,3),people) || plan(s,near.slice(0,2),people)
      if(g){groups.push(g);formed++;for(const p of g.parties)show(g,p);return}
      if(++tries>1)return
    }
  }

  /**
   * Advance by dt after the crowd has moved. Apply the poses to their residents
   * and hand each release back to the crowd. Do not call while the tour holds the
   * street still. player is null when on another floor. Without join, nobody new stops.
   */
  function update(dt:number,people:readonly Resident[],player:Point|null=null,join=true):{readonly poses:ReadonlyMap<string,Pose>,readonly released:readonly Release[]}{
    const step=Math.min(Math.max(dt,0),.1),released:Release[]=[]
    if(!step || stopped)return {poses,released}
    elapsed+=step
    const now=new Map(people.map(p=>[p.id,p]))
    for(const g of [...groups]){
      const current=g.parties.filter(p=>!p.done),ids=current.flatMap(idsOf)
      if(ids.some(id=>{const p=now.get(id);return !p || p.gone || p.leaving})){close(g,'lost',released);continue}
      if(player && ids.some(id=>gap(poses.get(id)!,player)<TALK.personal)){close(g,'player',released);continue}
      for(const p of current)delay(g,p,step,people,player)
      linger(g,step,player)
      // Everyone must arrive before the first word.
      if(elapsed-g.start<g.begin)g.begin=Math.max(...g.parties.map(p=>p.come.time+p.late))+SETTLE
      for(const p of current)show(g,p)
      if(current.some(p=>p.stuck>3 && goTime(g,p,elapsed-g.start)<=0)){close(g,'blocked',released);continue}
      for(const p of current){
        const t=goTime(g,p,elapsed-g.start)-setOff(p)
        if(t>=p.go.time-1e-9)release(g,p,'finished',released)
        else if(p.stuck>3)release(g,p,'blocked',released)
      }
      if(g.parties.every(p=>p.done))close(g,'finished',released)
    }
    // Look for company twice a second, on frames that 30 and 60 Hz share.
    const look=Math.floor(elapsed*2+1e-6)
    if(look>looked){looked=look;if(join)seek(people)}
    return {poses,released}
  }
  /** Break up every conversation. Call before the crowd evacuates. Nobody stops again until restore. */
  function evacuate():readonly Release[]{
    const released:Release[]=[]
    for(const g of [...groups])close(g,'evacuated',released)
    stopped=true
    return released
  }
  /** Start again as for a new game, with nothing reserved. Call with the crowd's restore. */
  function restore(){
    groups=[];poses=new Map();rested.clear();aired.clear()
    elapsed=looked=formed=0
    stopped=false;waiting=staged
  }
  return {update,evacuate,restore,refusal,
    /** Conversations under way. Turn times count from begin, in seconds since start. */
    get active(){return groups.map(g=>({id:g.id,spot:g.spot.id,start:g.start,begin:g.begin,length:g.length,turns:g.turns,members:g.parties.filter(p=>!p.done).flatMap(idsOf)}))},
  }
}
