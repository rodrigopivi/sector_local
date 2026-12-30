import {clearance} from '../../../generative/city/clearance'
import type {Block} from '../../../traversal'

// SL_40. M04 without a picture: four deliveries against the clock and the serenos who watch the way.
export type Point={x:number,y:number,z:number}
type Spot={readonly x:number,readonly z:number}
export type Level='easy'|'normal'|'hard'

/** Who hands over the backpack, beside the bicycles at the north of the plaza. */
export const giver={x:-21.5,z:-36.5,yaw:.5}
/** `way` is the shortest walk from the client before, in metres (tests/sl_40.test.mjs). */
export const clients=[
  {x:-181,z:-158,yaw:-Math.PI/2,way:250},
  {x:-61.3,z:-278,yaw:-Math.PI/2,way:225},
  {x:194.3,z:-278,yaw:Math.PI/2,way:295},
  {x:296,z:-66.6,yaw:Math.PI,way:315},
] as const
/**
 * The beats, straight and level streets that a sereno walks up and down. Easy keeps the first four, one on each way. They
 * lie on the sidewalk of one side, out of the way of the car (SL_45), so the other side is darker. Only Mercaderes has no kerbs. */
export const beats:readonly (readonly [Spot,Spot])[]=[
  [{x:-75,z:-71},{x:-107,z:-71}],
  [{x:-127,z:-181.5},{x:-95,z:-181.5}],
  [{x:95,z:-311.2},{x:127,z:-311.2}],
  [{x:215,z:-63.6},{x:247,z:-63.6}],
  [{x:-174.5,z:-88},{x:-174.5,z:-118}],
  [{x:-62.6,z:-205},{x:-62.6,z:-237}],
  [{x:5,z:-304.2},{x:37,z:-304.2}],
  [{x:190.6,z:-150},{x:190.6,z:-118}],
]
/** Metres from the nearest of the first `count` beats. */
export const apart=(p:Spot,count=beats.length)=>Math.min(...beats.slice(0,count).map(([a,b])=>{
  const x=b.x-a.x,z=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z)))
  return Math.hypot(p.x-a.x-x*t,p.z-a.z-z*t)
}))
/**
 * `range` and `half` are the metres and half the angle of the watched area. `notice` is the seconds in it that start a
 * chase, less when near. For `halt` seconds after the whistle they come at a walk with an arm up, so that whoever is seen can react (SL_43, SL_49). Walks are 2.2 m/s, runs 6.4 m/s, sprints 8 and the bicycle more. After `wind` seconds a sereno runs out of breath.
 * `pace` and `spare` make the clock, for a bicycle that needs about 9 m/s on an empty way (SL_56).
 * `extra` is how many spare packages the backpack holds. Each arrest takes one (SL_49).
 */
export const levels={
  easy:{serenos:4,range:9,half:.42,notice:2,halt:2.5,speed:4.6,wind:3,far:16,hidden:2,pace:5.5,spare:25,extra:3},
  normal:{serenos:8,range:11,half:.47,notice:1.2,halt:1.8,speed:5.6,wind:5,far:21,hidden:3,pace:7,spare:15,extra:2},
  hard:{serenos:8,range:12,half:.45,notice:.8,halt:1,speed:7,wind:10,far:30,hidden:4,pace:8,spare:8,extra:1},
} as const satisfies Record<Level,object>
export const limit=(leg:number,level:Level)=>Math.ceil((clients[leg]!.way/levels[level].pace+levels[level].spare)/5)*5
/** Metres from the client that hand over the package, from which a sereno catches, and the most between two floors. */
export const REACH=2.6,CATCH=1.05,FLOOR=1.6
const STRIDE=1.9,WALK=1.35,BACK=3,TURN=2.4,EYE=1.3,REST=1.6

const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const toward=(dx:number,dz:number)=>Math.atan2(-dx,-dz)

export type Mood='beat'|'alert'|'chase'|'search'|'back'
export type Sereno=ReturnType<typeof sereno>
type Ground=(p:Point)=>number|undefined

/** Metres that can be seen from `p` in a direction, at the height of the eyes. Benches and planters do not hide anybody. */
export const sight=(p:Point,dx:number,dz:number,far:number,blocks:Block[])=>clearance(p,dx,dz,far,p.y+EYE,blocks)

function sereno(beat:number,ground:Ground){
  const [a,b]=beats[beat]!,long=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/long,dz=(b.z-a.z)/long
  const at:Point={x:a.x,y:0,z:a.z}
  const s={/** They whistled and do not run yet. */get halting(){return s.mood==='chase'&&clock<0},beat,at,yaw:0,speed:0,mood:'beat' as Mood,/** From 0 to 1, how sure they are of what they saw. */sure:0,near:[] as Block[]}
  let way=1,rest=0,clock=0,unseen=0,crumb=0,stale=0,steps:Spot[]=[]
  const level=()=>{at.y=ground(at)??at.y}
  function reset(){
    // Each begins in another part of the beat, always the same for the same delivery.
    const gone=long*((beat*.37)%1)
    way=1;rest=clock=unseen=stale=0;steps=[]
    at.x=a.x+dx*gone;at.z=a.z+dz*gone;at.y=0
    level()
    Object.assign(s,{yaw:toward(dx,dz),speed:0,mood:'beat',sure:0,near:[]})
  }
  const turn=(to:number,rate:number,dt:number)=>{const d=wrap(to-s.yaw);s.yaw+=Math.max(-rate*dt,Math.min(rate*dt,d));return Math.abs(d)}
  function go(to:Spot,speed:number,dt:number){
    const x=to.x-at.x,z=to.z-at.z,l=Math.hypot(x,z)
    if(l<.05){s.speed=0;return true}
    turn(toward(x,z),6,dt)
    const step=Math.min(l,speed*dt)
    at.x+=x/l*step;at.z+=z/l*step
    s.speed=speed
    level()
    return step===l
  }
  const free=(p:Spot)=>{
    const x=p.x-at.x,z=p.z-at.z,l=Math.hypot(x,z)
    // Planters and benches too: they do not hide anybody, but nobody runs through them.
    return l<.05||clearance(at,x/l,z/l,l,at.y+.05,s.near)>=l
  }
  /** The way to a place, or a short step beside what stands in between. */
  function aside(to:Spot):Spot{
    if(free(to))return to
    const x=to.x-at.x,z=to.z-at.z,l=Math.hypot(x,z)
    for(const a of [.5,-.5,1,-1,1.5,-1.5,2,-2]){
      const c=Math.cos(a)/l*1.2,n=Math.sin(a)/l*1.2,p={x:at.x+x*c-z*n,z:at.z+x*n+z*c}
      if(free(p))return p
    }
    return to
  }
  function step(dt:number,player:Point,trail:readonly Point[],blocks:readonly Block[],level:Level){
    const rule=levels[level],x=player.x-at.x,z=player.z-at.z,d=Math.hypot(x,z)
    // Only what stands around them can hide somebody. The whole city is too much for every ray.
    if((stale-=dt)<=0){stale=.4;s.near=blocks.filter(b=>Math.hypot(b.x-at.x,b.z-at.z)<rule.far+6+Math.hypot(b.w,b.d))}
    const open=d<rule.far&&Math.abs(player.y-at.y)<FLOOR&&(d<.05||sight(at,x/d,z/d,d,s.near)>=d-.05)
    const seen=open&&d<rule.range&&Math.abs(wrap(toward(x,z)-s.yaw))<rule.half
    s.speed=0
    if(s.mood==='chase'){
      clock+=dt
      unseen=open?0:unseen+dt
      if(d>=rule.far||unseen>=rule.hidden){s.mood='search';clock=0;s.sure=0;return 'lost' as const}
      while(crumb<trail.length-1&&free(trail[crumb+1]!))crumb++
      const last=steps.at(-1)
      if(!last||Math.hypot(last.x-at.x,last.z-at.z)>1)steps.push({x:at.x,z:at.z})
      if(clock<0){
        // Not a statue after the whistle: they come closer, but catch nobody yet.
        if(d>2.8&&open&&free(player))go(player,STRIDE,dt)
        else turn(toward(x,z),TURN*2,dt)
        return
      }
      go(open&&free(player)?player:aside(trail[crumb]??player),rule.speed*(clock<rule.wind?1:.55),dt)
      return Math.hypot(player.x-at.x,player.z-at.z)<CATCH&&Math.abs(player.y-at.y)<FLOOR/2?'caught' as const:undefined
    }
    s.sure=Math.max(0,Math.min(1,s.sure+(seen?dt/rule.notice*(1+Math.max(0,1-d/rule.range)):-dt/1.5)))
    if(s.sure>=1){s.mood='chase';clock=-rule.halt;unseen=0;crumb=Math.max(0,trail.length-1);return 'seen' as const}
    if(seen){
      // They stop, and their torch follows whoever is in its light.
      if(s.mood==='beat'||s.mood==='search')s.mood='alert'
      turn(toward(x,z),TURN,dt)
      return
    }
    switch(s.mood){
      case 'alert':
        if(s.sure===0)s.mood=steps.length?'back':'beat'
        break
      case 'search':
        clock+=dt
        s.yaw+=Math.sin(clock*2.2)*dt*1.1
        if(clock>2.5)s.mood='back'
        break
      case 'back':
        while(steps.length>1&&Math.hypot(steps.at(-1)!.x-at.x,steps.at(-1)!.z-at.z)<.3)steps.pop()
        if(!steps.length)s.mood='beat'
        else if(go(steps.at(-1)!,BACK,dt))steps.pop()
        break
      case 'beat':{
        if(rest>0){
          rest-=dt
          turn(toward(dx*way,dz*way),TURN,dt)
          break
        }
        // Towards the end of the beat, and not a few centimetres ahead: that made them stop in every other step (SL_45).
        if(go(way>0?b:a,WALK,dt)){way=-way;rest=REST}
      }
    }
    return
  }
  /** SL_49. They hold somebody: before them, at arm's length. */
  function hold(p:Spot,dt:number){
    s.speed=0
    if(Math.hypot(p.x-at.x,p.z-at.z)>.98)go(p,WALK,dt)
    else turn(toward(p.x-at.x,p.z-at.z),6,dt)
  }
  reset()
  return Object.assign(s,{step,reset,hold})
}

export type Event='seen'|'lost'|'caught'|'late'|'arrived'
/** One attempt. It stops at each delivery and each failure until somebody calls `begin`. */
export function round(level:Level,ground:Ground){
  const serenos=beats.slice(0,levels[level].serenos).map((_,i)=>sereno(i,ground))
  let leg=0,left=0,running=false,trail:Point[]=[],taker:Sereno|undefined
  const halting=()=>serenos.some(s=>s.halting)&&!serenos.some(s=>s.mood==='chase'&&!s.halting)
  const chased=()=>serenos.some(s=>s.mood==='chase')
  /** Starts a delivery, or goes on with it with `time` left. After a failure the serenos go back to where they were at its beginning. */
  function begin(next:number,again=false,time=limit(next,level)){
    leg=next;left=time;running=true;trail=[]
    if(again)for(const s of serenos)s.reset()
  }
  /** Whoever rides past a client too `fast` has not arrived (SL_48), nor who comes without a bicycle. The clock stands while they `wait` for one (SL_56). */
  function step(dt:number,player:Point,blocks:readonly Block[],fast=false,wait=false):Event|undefined{
    if(!running||!(dt>0))return
    let event:Event|undefined
    // Bound a long frame, so that nobody goes through a corner.
    for(let rest=Math.min(dt,.25);rest>1e-9;){
      const h=Math.min(rest,1/30)
      rest-=h
      if(!wait)left=Math.max(0,left-h)
      const last=trail.at(-1)
      if(!last||Math.hypot(last.x-player.x,last.z-player.z)>.6){
        if(chased())trail.push({x:player.x,y:player.y,z:player.z})
        else trail=[{x:player.x,y:player.y,z:player.z}]
      }
      for(const s of serenos){
        const e=s.step(h,player,trail,blocks,level)
        if(e==='caught'){running=false;taker=s;return e}
        if(e==='seen'||!event)event=e??event
      }
      const c=clients[leg]!
      if(!fast&&!chased()&&Math.hypot(player.x-c.x,player.z-c.z)<=REACH&&Math.abs(player.y-(ground({...c,y:player.y})??0))<FLOOR/2){running=false;return 'arrived'}
      if(left===0){running=false;return 'late'}
    }
    return event
  }
  /** SL_48. While the player talks to a client the clock stands, and the serenos walk their beats and see nobody. */
  const pass=(dt:number,blocks:readonly Block[])=>{for(const s of serenos)s.step(Math.min(dt,.05),{x:1e6,y:0,z:1e6},[],blocks,level)}
  /** SL_49. The one who caught the player holds them. The others stand. */
  const arrest=(dt:number,p:Spot)=>{for(const s of serenos)if(s===taker)s.hold(p,dt);else s.speed=0}
  /** Nobody near, and no beat either: whoever is caught later may go on from here. */
  const calm=(p:Spot)=>running&&!chased()&&apart(p,serenos.length)>levels[level].range+11&&serenos.every(s=>Math.hypot(s.at.x-p.x,s.at.z-p.z)>levels[level].range+11)
  return {serenos,begin,step,pass,arrest,get taker(){return taker},calm,chased,halting,stop(){running=false},/** Who walks away from a client is on the way again. */resume(){running=true},get leg(){return leg},get left(){return left},get running(){return running}}
}
