import type {Navigation} from '../../../residents/navigation'
import type {Block} from '../../../traversal'
import {enters,type Person,type Point} from '../pellets'

// SL_66. M06 without a picture. Somebody belongs to the cartel who has a tattoo on the left of the neck AND a firearm at the right hip.
// A person shows one side at a time, so whoever watches has to wait until both have been seen. One sign alone proves nothing.
// The owner's rule: everybody of the cartel has to be found before the first shot. Toño says so aloud (SL_67).
export type Flat={x:number,z:number}
export type Level='easy'|'normal'|'hard'
export type Sign='tattoo'|'gun'
export const signs=['tattoo','gun'] as const
export const levels={
  easy:{cartel:3,tattooed:1,armed:1,time:300,misses:8,look:.25,run:1.5},
  normal:{cartel:4,tattooed:2,armed:2,time:260,misses:5,look:.35,run:1.9},
  hard:{cartel:5,tattooed:3,armed:3,time:225,misses:3,look:.5,run:2.3},
} as const
export const RELOAD=1.25
/** Where Toño waits, beside the stairs of the portal. */
export const tono={x:3.4,z:53.2,yaw:.35}
/** Each person goes between two places on the paving that the trees leave open to the roof. */
export const spots:readonly (readonly [Flat,Flat])[]=[
  [{x:-4,z:20},{x:2,z:20}],[{x:-36,z:16},{x:-30,z:16}],[{x:-26,z:16},{x:-20,z:16}],[{x:-34,z:8},{x:-28,z:8}],
  [{x:-16,z:34},{x:-16,z:29.5}],[{x:-35,z:-16},{x:-29,z:-16}],[{x:-22,z:28},{x:-17,z:28}],
  [{x:2,z:31},{x:2,z:25}],[{x:0,z:-14},{x:6,z:-14}],[{x:12,z:-18},{x:18,z:-18}],[{x:-4,z:-20},{x:2,z:-20}],
  
]
/** Where those who run leave the plaza. */
export const exits:readonly Flat[]=[{x:-42,z:-36},{x:40,z:-36},{x:-42,z:44},{x:42,z:44}]
/** Metres that somebody has to run before they are gone, if the plaza allows it. */
const RUN=80
/** Metres beside somebody at which the cross still points at them, and the widest view, in degrees, in which a sign can be told. */
export const CLOSE=1.1,FIELD=9
/** Reach of a hit around the middle of a body, in metres. */
const BODY=.27

export interface Suspect{
  readonly id:number
  readonly has:Readonly<Record<Sign,boolean>>
  readonly at:{x:number,z:number}
  yaw:number,speed:number
  /** Seconds that each side has been watched. */
  readonly watched:Record<Sign,number>
  marked:boolean
  mood:'calm'|'run'|'down'|'gone'
  /** Seconds since they were hit. */
  fallen:number
}
export type Shot={kind:'wait'}|{kind:'loading'}|{kind:'down',at:Point,left:number,who:Suspect}|{kind:'innocent'|'stone',at:Point}
const turn=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
/** How much of the side that carries a sign is turned to a point: 1 is straight at it. */
export function facing(yaw:number,at:Flat,to:Flat,sign:Sign){
  const x=to.x-at.x,z=to.z-at.z,l=Math.hypot(x,z)||1,side=(x*Math.cos(yaw)-z*Math.sin(yaw))/l
  return sign==='gun'?side:-side
}
/** Both signs show from the front and from behind too, so only the far side hides the tattoo. SL_77: the gun stands out from the hip, and is
 * seen from the side of the tattoo as well, except that straight from there only its grip shows. */
const SHOWN={tattoo:-.3,gun:-.8}
/** Seconds that somebody has to be watched when only the grip shows. */
export const GRIP=5
/** How well a sign, or the place where it would be, is seen from a point: 1 is well, and 0 not at all. `look` is the time for a good view. */
export const clear=(yaw:number,at:Flat,to:Flat,sign:Sign,look:number)=>facing(yaw,at,to,sign)>SHOWN[sign]?1:sign==='gun'?look/GRIP:0

/** Nearest approach of a line of sight to a body, or undefined if it is behind or hidden. */
export function aimed(eye:Point,dir:Point,p:{x:number,y:number,z:number,height:number},walls:readonly Block[],seen:readonly number[]=[.65]){
  let miss=Infinity,far=0
  for(const up of [.15,.35,.55,.75,.92]){
    const x=p.x-eye.x,y=p.y+p.height*up-eye.y,z=p.z-eye.z,t=x*dir.x+y*dir.y+z*dir.z
    if(t<=0)continue
    const m=Math.hypot(x-dir.x*t,y-dir.y*t,z-dir.z*t)
    if(m<miss){miss=m;far=t}
  }
  if(!far)return
  return seen.every(up=>walls.some(b=>enters(eye,{x:p.x,y:p.y+p.height*up,z:p.z},b)!==undefined))?undefined:{miss,far}
}

export function lookout(level:Level,post:Flat,walls:readonly Block[],nav:Pick<Navigation,'search'>,floor:(p:Flat)=>number,random:()=>number=Math.random){
  const rule=levels[level],count=rule.cartel+rule.tattooed+rule.armed
  const mix=<T>(list:readonly T[])=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!]}return a}
  const roles=mix(Array.from({length:count},(_,i)=>({tattoo:i<rule.cartel+rule.tattooed,gun:i<rule.cartel||i>=rule.cartel+rule.tattooed})))
  const places=mix(spots).slice(0,count)
  type Own={ends:readonly [Flat,Flat],end:0|1,wait:number,want:number,path:Flat[]}
  const own=new Map<Suspect,Own>()
  /** Stands so that the side with this sign is seen from the roof. */
  const show=(at:Flat,sign:Sign)=>{
    const x=post.x-at.x,z=post.z-at.z,l=Math.hypot(x,z)
    return (sign==='gun'?Math.atan2(-z/l,x/l):Math.atan2(z/l,-x/l))+(random()-.5)*.9
  }
  const people=roles.map((has,id)=>{
    const ends=places[id]!,end=random()<.5?0:1,at={...ends[end]},first:Sign=random()<.5?'gun':'tattoo',want=show(at,first)
    const s:Suspect={id,has,at,yaw:want,speed:0,watched:{tattoo:0,gun:0},marked:false,mood:'calm',fallen:0}
    own.set(s,{ends,end,wait:3+random()*4,want,path:[]})
    return s
  })
  /** The sign whose side was shown last, so that the other one follows. */
  const last=new Map(people.map(s=>[s,facing(s.yaw,s.at,post,'gun')>0?'gun':'tattoo'] as [Suspect,Sign]))
  let phase:'find'|'stop'='find',left=rule.time as number,misses=0,loading=0,running=false
  const cartel=people.filter(s=>s.has.gun&&s.has.tattoo)
  const alive=()=>cartel.filter(s=>s.mood!=='down').length
  const knows=(s:Suspect,k:Sign)=>s.watched[k]>=rule.look
  function walk(s:Suspect,to:Flat,pace:number,dt:number){
    const x=to.x-s.at.x,z=to.z-s.at.z,l=Math.hypot(x,z),step=Math.min(l,pace*dt)
    if(l>1e-6){s.at.x+=x/l*step;s.at.z+=z/l*step;s.yaw+=turn(s.yaw,Math.atan2(-x,-z))*(1-Math.exp(-dt*7))}
    s.speed=pace
    return l-step<.05
  }
  /** Everybody of the cartel who still stands looks for a way out. */
  function flee(){
    running=true
    for(const s of cartel)if(s.mood==='calm'){
      const ways=exits.map(e=>{
        const q=nav.search(s.at,e)
        let p:readonly Flat[]|null|undefined
        while((p=q.advance(4000))===undefined);
        if(!p)return
        let l=0,a:Flat=s.at
        for(const b of p){l+=Math.hypot(b.x-a.x,b.z-a.z);a=b}
        return {p,l}
      }).filter(w=>!!w).sort((a,b)=>Math.abs(a.l-RUN)-Math.abs(b.l-RUN))
      s.mood='run'
      // Who finds no way out runs to and fro for as long, and is never gone at once.
      const o=own.get(s)!,[a,b]=o.ends,legs=Math.ceil(RUN/Math.hypot(b.x-a.x,b.z-a.z))
      o.path=ways[0]?[...ways[0].p]:Array.from({length:legs},(_,k)=>k%2?a:b)
    }
  }
  function step(dt:number):'time'|'escaped'|undefined{
    loading=Math.max(0,loading-dt)
    left=Math.max(0,left-dt)
    for(const s of people){
      const o=own.get(s)!
      if(s.mood==='down'){s.fallen+=dt;s.speed=0;continue}
      if(s.mood==='gone')continue
      if(s.mood==='run'){
        const to=o.path[0]
        if(!to){s.mood='gone';return 'escaped'}
        if(walk(s,to,rule.run,dt))o.path.shift()
        continue
      }
      if(o.wait>0){
        o.wait-=dt;s.speed=0
        s.yaw+=turn(s.yaw,o.want)*(1-Math.exp(-dt*4))
        if(o.wait<=0)o.end=o.end?0:1
      }else if(walk(s,o.ends[o.end],1.15,dt)){
        const next:Sign=last.get(s)==='gun'?'tattoo':'gun'
        last.set(s,next)
        o.want=show(s.at,next);o.wait=5+random()*3
      }
    }
    return left<=0&&alive()?'time':undefined
  }
  const body=(s:Suspect)=>({x:s.at.x,y:floor(s.at),z:s.at.z,height:1.68})
  /** Whom the cross points at, and what is learnt about them. `field` is the height of the view in degrees. */
  function look(eye:Point,dir:Point,field:number,dt:number):{who:Suspect,near:boolean,found:boolean}|undefined{
    let best=CLOSE,who:Suspect|undefined
    for(const s of people)if(s.mood==='calm'||s.mood==='run'){
      // Whoever shows the neck or the waist can be watched.
      const a=aimed(eye,dir,body(s),walls,[.88,.6])
      if(a&&a.miss<best){best=a.miss;who=s}
    }
    if(!who)return
    const near=field<=FIELD
    if(near&&phase==='find')for(const k of signs)who.watched[k]+=dt*clear(who.yaw,who.at,eye,k,rule.look)
    const found=!who.marked&&signs.every(k=>who!.has[k]&&knows(who!,k))
    if(found){
      who.marked=true
      if(cartel.every(s=>s.marked))phase='stop'
    }
    return {who,near,found}
  }
  /** One bullet, which arrives at once. `others` are the people of the plaza. `assist` widens the hit a little. */
  function shoot(eye:Point,dir:Point,others:readonly Person[],assist=0):Shot{
    if(phase==='find')return {kind:'wait'}
    if(loading>0)return {kind:'loading'}
    loading=RELOAD
    let far=Infinity,hit:Suspect|'other'|undefined
    const test=(p:{x:number,y:number,z:number,height:number},who:Suspect|'other',reach:number)=>{
      const a=aimed(eye,dir,p,walls)
      if(a&&a.miss<reach&&a.far<far){far=a.far;hit=who}
    }
    // Whoever is hit without help comes first. Help never finds an innocent.
    for(const s of people)if(s.mood==='calm'||s.mood==='run')test(body(s),s,BODY)
    for(const p of others)test(p,'other',BODY)
    if(!hit&&assist)for(const s of cartel)if(s.mood!=='down')test(body(s),s,BODY+assist)
    if(hit){
      const at={x:eye.x+dir.x*far,y:eye.y+dir.y*far,z:eye.z+dir.z*far}
      if(hit==='other'||!hit.has.gun||!hit.has.tattoo)return {kind:'innocent',at}
      hit.mood='down';hit.speed=0
      if(!running)flee()
      return {kind:'down',at,left:alive(),who:hit}
    }
    misses++
    let t=dir.y<0?(.06-eye.y)/dir.y:140
    const end={x:eye.x+dir.x*t,y:eye.y+dir.y*t,z:eye.z+dir.z*t}
    for(const b of walls){const k=enters(eye,end,b);if(k!==undefined)t=Math.min(t,k*Math.hypot(end.x-eye.x,end.y-eye.y,end.z-eye.z))}
    return {kind:'stone',at:{x:eye.x+dir.x*t,y:eye.y+dir.y*t,z:eye.z+dir.z*t}}
  }
  return {people,step,look,shoot,knows,rule,
    get phase(){return phase},get time(){return left},get misses(){return misses},get loading(){return loading/RELOAD},
    get discovered(){return misses>rule.misses},get marked(){return cartel.filter(s=>s.marked).length},get total(){return cartel.length},get left(){return alive()},
    /** One who has not been marked, for a hint. */
    get hidden(){return cartel.find(s=>!s.marked)}}
}
export type Lookout=ReturnType<typeof lookout>
