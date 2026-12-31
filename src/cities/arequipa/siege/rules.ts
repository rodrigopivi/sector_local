import {bayLayout} from '../../../bays'
import {frontage,portalDimensions} from '../../../portalStairs'
import type {Block} from '../../../traversal'
import type {Arena,Side} from '../ambush/rules'
import {roofOf} from '../gallery'
import {tono as before} from '../lookout/rules'
import {enters,type Point} from '../pellets'

// SL_73. M07 without a picture: the roof of the Portal de San Agustín (SL_76), the stairs from which the cartel comes up,
// and the marksmen on the balconies of the other two portals.
export type Flat={x:number,z:number}
export type Level='easy'|'normal'|'hard'
const {floor,bays}=portalDimensions
export const {edge,stair,roofWay,nextToRoof,parapet}=roofOf('San Agustín')
/** SL_76. Toño waits beside the stairs of this portal, as he does at the other one in M06, and the player beside him. */
const other=roofOf('Municipal').edge,moved=(p:Flat)=>{const q=other.local(p);return edge.world(q.x,q.z)}
export const tono={...moved(before),yaw:before.yaw+edge.yaw-other.yaw}
export const beside=moved({x:before.x-.35,z:before.z-1.15})
/** Height of the feet on the roof. */
export const TOP=2*floor+.01
const lane=stair.x+stair.lane

const block=(x:number,z:number,w:number,d:number,high:number):Block=>({...edge.world(x,z),w,d,c:Math.cos(edge.yaw),s:Math.sin(edge.yaw),top:TOP+high,level:2})
/** What stands on the roof, higher than a person: tanks of water and chimneys of sillar. Local x and z of the portal. */
export const HIGH=1.96
export const tanks:readonly (readonly [number,number])[]=[[5.2,-3.7],[13,-3.5],[.1,-6],[15.2,-8.6],[3.6,-11],[-6,-4]]
export const chimneys:readonly (readonly [number,number])[]=[[13.4,-13.4],[-2.6,-12.4],[-9.4,-8.4],[20.2,-5]]
export const props:readonly Block[]=[...tanks.map(([x,z])=>block(x,z,.6,.6,HIGH)),...chimneys.map(([x,z])=>block(x,z,.62,.45,HIGH))]
/** Closes the stairs behind the player while the attackers come up. */
export const gate:Block=block(lane,-7.9,stair.lane/2,.08,1.2)
/** The walls of the roof as they are, for bullets and sight. In the walk they have no top. */
const walls:readonly Block[]=[
  {...parapet},block(0,-20.5,edge.length/2,.22,.8),
  ...[-1,1].map(s=>block(s*edge.length*.28,-13.3,edge.length*.12+.09,4,1.3)),
  ...[stair.x+stair.lane/2,stair.x+stair.lane*1.5].map(x=>block(x,(stair.back+stair.front)/2,.16,(stair.front-stair.back)/2,1)),
  block(lane,stair.back,stair.lane/2,.12,1),
]
/** The floor of the roof and the last flight, which the attackers climb. */
export function ground(p:Flat){
  const q=edge.local(p)
  return Math.abs(q.x-lane)<stair.lane/2&&q.z<stair.front?.08+floor+stair.ramp(q.z-stair.back):TOP
}
/** Where somebody may look for a way: everywhere but in the stairs. */
export function paving(p:Flat){
  const q=edge.local(p)
  return Math.abs(q.x-lane)<stair.lane/2+.2&&q.z<stair.front+.2||q.z>-.6||q.z< -20.2?undefined:TOP
}
const corners=[edge.world(-17,-20.2),edge.world(25,-.6)]
export const bounds={x0:Math.min(...corners.map(c=>c.x)),x1:Math.max(...corners.map(c=>c.x)),z0:Math.min(...corners.map(c=>c.z)),z1:Math.max(...corners.map(c=>c.z))}
/** Walls and things that somebody on the roof goes round. */
export const solid=():Block[]=>[...walls,...props]

/** Where the attackers appear, and the middle of the fight. Who goes farther than this gives up the roof. */
export const head={...edge.world(lane,-6.9),y:TOP}
export const middle=edge.world(5,-7),FAR=21
/** Is somebody on the roof, out of the stairs? */
export const arrived=(p:Point)=>Math.abs(p.y-TOP)<.4&&edge.local(p).z>-5.6
export const above=(p:Point)=>Math.abs(p.y-TOP)<.6

/** `stairs` are the waves of the first and of the last part. A marksman shines for `warn` seconds before the shot; `hurt` is what it takes from 100. */
export const levels={
  easy:{stairs:[[1,2],[2]],marks:[2,1],at:1,warn:3.6,rest:2.6,hit:.75,hurt:22},
  normal:{stairs:[[2,2],[2,2]],marks:[2,1],at:1,warn:2.8,rest:1.9,hit:.9,hurt:30},
  hard:{stairs:[[2,2],[2,2]],marks:[3,2],at:1,warn:2.1,rest:1.5,hit:.95,hurt:30},
} as const satisfies Record<Level,object>
export const most={gunners:Math.max(...Object.values(levels).map(l=>l.stairs.flat().reduce((n:number,w)=>n+w,0))),marks:Math.max(...Object.values(levels).flatMap(l=>[...l.marks]))}
export const arena=(level:Level):Arena=>({
  center:middle,radius:FAR,waves:levels[level].stairs.flat().map(n=>Array.from({length:n},():Side=>'north')),
  covers:b=>props.includes(b),
  // Up the stairs, one behind the other, and then to one side each.
  enter:i=>[edge.world(lane,-14.6),edge.world(lane,-6.7),edge.world(lane+(i%2?1.5:-1.5),-5.9)],
})

/** SL_73. A balcony: where its marksman shows, and the pillar behind which they hide. */
export type Balcony={id:number,at:Point,pillar:Flat}
const UP=floor+.1
/** SL_76. The bays that no tree of the plaza hides from this roof (tasks/evidence/SL_76/trees.mjs). */
const seen={Municipal:[13,12,11,7],Flores:[5,6,7,10]}
export const balconies:readonly Balcony[]=(['Municipal','Flores'] as const).flatMap((name,side)=>{
  const e=frontage(name),l=bayLayout(e.length,bays[name],floor)
  const far=(x:number)=>{const p=e.world(x,0);return Math.hypot(p.x-middle.x,p.z-middle.z)}
  return seen[name].map((bay,i)=>{
    const x=l.centers[bay]!
    // Beside the bench of the bay, on the side of the pillar that is farther from the roof.
    const s=far(x+1)>far(x-1)?1:-1
    return {id:side*10+i,at:{...e.world(x+s*1.75,-1),y:UP},pillar:e.world(x+s*l.pitch/2,0)}
  })
})
/** Pillars of those balconies, which stop a bullet. */
const pillars:readonly Block[]=(['Municipal','Flores'] as const).flatMap(name=>{
  const e=frontage(name),l=bayLayout(e.length,bays[name],floor)
  return l.columns.map(x=>({...e.world(x,0),w:.42,d:.42,c:Math.cos(e.yaw),s:Math.sin(e.yaw),top:TOP}))
})
/** Everything that stops a bullet between the roof and the balconies. */
export const screens=():Block[]=>[...walls,...props,...pillars]
export const clear=(a:Point,b:Point,blocks:readonly Block[])=>blocks.every(o=>enters(a,b,o)===undefined)

export type Marksman={readonly id:number,at:Point,yaw:number,speed:number,mood:'hide'|'step'|'aim'|'after'|'back'|'down',/** How much of the glint shows: it grows softly and stays. */glint:number,fallen:number,/** Whether they see the player now. */sees:boolean}
export type Alarm={kind:'aim',who:Marksman}|{kind:'shot',from:Point,to:Point,hit:boolean}
const GUN=1.42,CHEST=1.2,BODY=.3
/** SL_76. Across the plaza they are twice as far as on the portal beside: they aim longer and miss more. */
const across=(b:Balcony)=>b.id>=10,SLOWER=1.6,WORSE=.45

/** The marksmen of one part. They show one after the other, shine, fire once and hide again. */
export function marksmen(level:Level,count:number,blocks:readonly Block[],random:()=>number=Math.random){
  const rule=levels[level]
  type Own=Marksman&{clock:number,waited:number,spot:Balcony}
  const people:Own[]=[],warn=(p:Own)=>rule.warn*(across(p.spot)?SLOWER:1)
  const free=(who?:Own)=>balconies.filter(b=>people.every(p=>p===who||p.mood==='down'||p.spot!==b))
  const pick=(who?:Own,side?:number)=>{const l=free(who).filter(b=>side===undefined||Math.floor(b.id/10)===side);return l[Math.floor(random()*l.length)]!}
  /** Behind the pillar, as the player sees it. */
  function hiding(spot:Balcony,player:Flat){
    const x=spot.pillar.x-player.x,z=spot.pillar.z-player.z,l=Math.hypot(x,z)||1
    return {x:spot.pillar.x+x/l*1.35,y:spot.at.y,z:spot.pillar.z+z/l*1.35}
  }
  for(let i=0;i<count;i++){
    // The first ones on different sides.
    const spot=pick(undefined,i<2?(i+Number(random()<.5&&count===1))%2:undefined)
    people.push({id:i,at:{...spot.at},yaw:0,speed:0,mood:'hide',glint:0,fallen:0,sees:false,clock:1.6+i*rule.rest,waited:0,spot})
  }
  let wasX=NaN,wasZ=0,pace=0
  const showing=()=>people.filter(p=>p.mood==='step'||p.mood==='aim').length
  function walk(p:Own,to:Point,speed:number,dt:number){
    const x=to.x-p.at.x,z=to.z-p.at.z,l=Math.hypot(x,z),s=Math.min(l,speed*dt)
    if(l>.02){p.at.x+=x/l*s;p.at.z+=z/l*s;p.speed=speed}
    return l<=s+.02
  }
  function step(dt:number,player:Point):Alarm[]{
    const out:Alarm[]=[],h=Math.min(dt,.1)
    if(!(h>0))return out
    if(!Number.isNaN(wasX))pace+=(Math.hypot(player.x-wasX,player.z-wasZ)/h-pace)*(1-Math.exp(-h*10))
    wasX=player.x;wasZ=player.z
    const chest={x:player.x,y:player.y+CHEST,z:player.z}
    for(const p of people){
      p.speed=0
      if(p.mood==='down'){p.fallen=Math.min(1,p.fallen+h/.6);p.glint=0;continue}
      p.clock-=h
      p.yaw=Math.atan2(p.at.x-player.x,p.at.z-player.z)
      const eye={x:p.at.x,y:p.at.y+GUN,z:p.at.z}
      p.sees=clear(eye,chest,blocks)
      switch(p.mood){
        case 'hide':
          Object.assign(p.at,hiding(p.spot,player))
          if(p.clock<=0&&showing()<rule.at){
            // Nobody saw them go from one balcony to the next.
            p.spot=pick(p,random()<.35?undefined:Math.floor(p.spot.id/10))??p.spot
            Object.assign(p.at,hiding(p.spot,player))
            p.mood='step'
          }
          break
        case 'step':
          if(walk(p,p.spot.at,1.5,h)){p.mood='aim';p.clock=warn(p);p.waited=0;out.push({kind:'aim',who:p})}
          break
        case 'aim':
          p.glint=Math.min(1,p.glint+h/.5)
          // Whoever they cannot see gets the full warning again before a shot.
          if(!p.sees){p.clock=Math.min(warn(p),Math.max(p.clock,warn(p)*.6));if((p.waited+=h)>5){p.mood='back';p.clock=0}break}
          if(p.clock<=0){
            const to={...chest},hit=random()<rule.hit*(across(p.spot)?WORSE:1)*(pace>4.5?.35:pace>1.5?.7:1)
            if(!hit){const a=random()*6.28;to.x+=Math.cos(a)*.8;to.z+=Math.sin(a)*.8;to.y+=.3+random()*.5}
            out.push({kind:'shot',from:eye,to,hit})
            p.mood='after';p.clock=1.1
          }
          break
        case 'after':
          p.glint=Math.max(0,p.glint-h/.5)
          if(p.clock<=0)p.mood='back'
          break
        case 'back':
          p.glint=Math.max(0,p.glint-h/.4)
          if(walk(p,hiding(p.spot,player),1.8,h)){p.mood='hide';p.glint=0;p.clock=rule.rest*(.8+random()*.5)}
      }
    }
    return out
  }
  /** Who a shot of the rifle brings down. `assist` widens the hit a little. */
  function shoot(eye:Point,dir:Point,assist=0){
    let best:{who:Marksman,at:Point,far:number}|undefined
    for(const p of people)if(p.mood!=='down')for(const up of [.35,.6,.85,1.1,1.35,1.6]){
      const x=p.at.x-eye.x,y=p.at.y+up-eye.y,z=p.at.z-eye.z,t=x*dir.x+y*dir.y+z*dir.z
      if(t<=0||Math.hypot(x-dir.x*t,y-dir.y*t,z-dir.z*t)>BODY+assist*Math.max(1,t/70)||best&&best.far<=t)continue
      const at={x:p.at.x,y:p.at.y+up,z:p.at.z}
      if(clear(eye,at,blocks))best={who:p,at,far:t}
    }
    if(best){const p=best.who as Own;p.mood='down';p.glint=0}
    return best
  }
  return {people:people as readonly Marksman[],step,shoot,hurt:rule.hurt,get left(){return people.filter(p=>p.mood!=='down').length}}
}
export type Marksmen=ReturnType<typeof marksmen>
/** Where a bullet of the rifle ends that hits nobody. */
export function lands(eye:Point,dir:Point,blocks:readonly Block[]):Point{
  const b={x:eye.x+dir.x*140,y:eye.y+dir.y*140,z:eye.z+dir.z*140}
  let t=dir.y<0?Math.min(1,(eye.y-.06)/(eye.y-b.y)):1
  for(const o of blocks){const q=enters(eye,b,o);if(q!==undefined&&q<t)t=q}
  return {x:eye.x+(b.x-eye.x)*t,y:eye.y+(b.y-eye.y)*t,z:eye.z+(b.z-eye.z)*t}
}
