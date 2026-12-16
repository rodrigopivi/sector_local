import {
  CanvasTexture, CircleGeometry, Color, Frustum, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Vector3, type BufferGeometry, type PerspectiveCamera,
} from 'three/webgpu'
import * as L from './residentLooks'
import { createGait } from './gait'
import { lane, tables } from './passageLayout'
import { benches } from './gardenLayout'
import { cathedral, collisionLayout, passageFloor, type Block } from './traversal'

// Residents of the plaza (ART_10). Distances in metres, Y up, REF_01 frame.
// Every resident shares one set of instanced body parts, so the draw count
// stays fixed. Walkers reuse the protagonist's gait with their own phase.
// The simulation is seeded and driven only by the paced frame time.

type XZ=readonly [number,number]
export type Role='walk'|'sit'|'pray'|'browse'
export interface Look{
  readonly height:number,readonly build:number
  readonly skin:number,readonly hair:number,readonly top:number,readonly bottom:number,readonly shoes:number,readonly hat:number
  readonly hairStyle:'short'|'long'|'bun'|'hat'
  readonly sleeves:'long'|'short'
  readonly legs:'pants'|'shorts'|'skirt'
  /** Accessories and features (ART_13). */
  readonly glasses:boolean,readonly moustache:boolean,readonly bag:boolean,readonly bagColor:number
}
export interface Route{readonly points:readonly XZ[],readonly loop:boolean,readonly y:number,readonly maxSide?:number,readonly ground?:(x:number,z:number)=>number}

// Paths from tasks/evidence/REF_01/plan.json. Routes avoid the stair bays,
// the vendor bay and pass clear of every pigeon home (tests/pedestrians.test.mjs).
const flores=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8).galleries[0]!
const arcade=(x:number):XZ=>{const p=flores.world(x,-2.6);return [p.x,p.z]}
export const ROUTES:Readonly<Record<string,Route>>=Object.freeze({
  east:{points:[[13.8,-6],[13.8,14.5],[25.6,13.8],[39.4,.2],[25,-13.6]],loop:false,y:.055},
  southEast:{points:[[39.4,.2],[25.6,13.8],[13.8,14.5],[17.6,23.1],[21.4,38]],loop:false,y:.055},
  westSpoke:{points:[[-13.7,14.6],[-25,13.9],[-39.5,19.55]],loop:false,y:.055},
  west:{points:[[-13.7,14.6],[-25,13.9],[-38.6,-1.3],[-24.2,-12.9],[-13.4,-13.6]],loop:false,y:.055},
  northWest:{points:[[10,-13.6],[.2,-13.7],[-13.4,-13.6],[-17.1,-22.3],[-21,-38.4]],loop:false,y:.055},
  north:{points:[[-38.6,-1.3],[-24.2,-12.9],[-13.4,-13.6],[.2,-13.7],[10,-13.6]],loop:false,y:.055},
  // From the shopfronts on Santa Catalina, round both corners of the
  // dining lane and continue to the San Francisco shops on the far side.
  passage:{points:[[-60.75,-76],[-60.75,-116],[-60.5,-118.3],[-59.6,-119.8],
    [-57.8,-120.7],[67.6,-120.7],[69.4,-119.8],[70.25,-118.3],[70.45,-116],[70.45,-74]],
    loop:false,y:.035,maxSide:.52,ground:(x,z)=>passageFloor({x,z})??-.01},
  arcade:{points:[arcade(-36),arcade(-12)],loop:false,y:.101},
})

// Seats: a few garden benches (seat top 0.565 m) and three pews in the nave
// (seat top 0.98 m, facing the altar). Shop fronts in each gallery at local z −4.
const benchSeat=(i:number,offset:number)=>{
  const [x,z,yaw=0]=benches[i]!
  // A sitter faces the bench's local +Z. Object yaw maps local (u,0,v) to world.
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return {x:x+c*offset+s*.02,z:z-s*offset+c*.02,yaw:yaw+Math.PI,floor:.055,seat:.565}
}
const pew=(row:number,z:number,role:Role)=>{
  const p=cathedral.world(row*1.14+.05,z-12)
  return {x:p.x,z:p.z,yaw:cathedral.yaw-Math.PI/2,floor:.43,seat:.98,role}
}
const shop=(gallery:number,x:number)=>{
  const g=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8).galleries[gallery]!
  const p=g.world(x,-4.05),q=g.world(x,-5)
  return {x:p.x,z:p.z,yaw:Math.atan2(-(q.x-p.x),-(q.z-p.z)),y:.101}
}
export const SEATS=Object.freeze([
  {...benchSeat(0,-.45),role:'sit' as Role},{...benchSeat(0,.5),role:'sit' as Role},
  {...benchSeat(6,.3),role:'sit' as Role},{...benchSeat(9,-.4),role:'sit' as Role},{...benchSeat(13,.2),role:'sit' as Role},
  pew(-9,2.4,'pray'),pew(5,-3.1,'sit'),pew(12,3.2,'sit'),
])
export const SHOPS=Object.freeze([shop(0,-25.3),shop(1,-28.9),shop(2,-21.1)])
export const WALKERS=Object.freeze([
  {route:'east',at:.1,dir:1},{route:'east',at:.6,dir:-1},{route:'southEast',at:.4,dir:-1},{route:'westSpoke',at:.2,dir:1},
  {route:'west',at:.6,dir:-1},{route:'northWest',at:.3,dir:1},{route:'north',at:.7,dir:-1},{route:'arcade',at:.5,dir:1},
] as const)

const customers=[
  {route:'passage',at:.087,dir:1},{route:'passage',at:.32,dir:-1},
  {route:'passage',at:.628,dir:1},{route:'passage',at:.91,dir:-1},
] as const

export function seeded(seed:number){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6D2B79F5)>>>0
    let t=a
    t=Math.imul(t^t>>>15,t|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
}

// Muted everyday clothing with a few brighter pieces; Arequipa sun hats.
const SKIN=[0x8d5a3c,0xa56d48,0xb97b52,0x7a4a30,0xc48a62,0x9b6443]
const HAIR=[0x1b1512,0x2a1d17,0x3b2a20,0x151213,0x5b4a3e,0x8a8580]
const TOPS=[0x2f4a6d,0x7d2f2f,0xd8d2c4,0x3f5f3a,0x5a5560,0xc79a3c,0x2a2a2e,0x9a6b8f,0x4f7c8c,0xb4573a,0xe3dccb,0x6b4a35]
const BOTTOMS=[0x2c3446,0x3d3b38,0x1f2227,0x6a5d4d,0x4a5568,0x7a6a58,0x2b2f3a]
const SHOES=[0x1d1d1f,0x3a2c22,0xe8e6e0,0x4a3b2e,0x2a2f3a]
const HATS=[0xd9cba6,0xb59b6d,0x2e2b28,0x8a6f4c]
const BAGS=[0x5a3a26,0x2b2b2e,0x7d5a3c,0x40506a,0x8c3b2f]
/** Euclidean distance between two colours in 0–255 RGB. */
export function contrast(a:number,b:number){
  return Math.hypot((a>>16&255)-(b>>16&255),(a>>8&255)-(b>>8&255),(a&255)-(b&255))
}
export function looks(count:number,seed=10):Look[]{
  const r=seeded(seed),pick=<T,>(a:readonly T[])=>a[Math.floor(r()*a.length)]!
  const out:Look[]=[],seen=new Set<string>()
  while(out.length<count){
    const hairStyle=r()<.28?'hat':r()<.4?'long':r()<.3?'bun':'short'
    const legs=r()<.18?'skirt':r()<.2?'shorts':'pants'
    const look:Look={height:1.55+r()*.3,build:.9+r()*.22,skin:pick(SKIN),hair:pick(HAIR),top:pick(TOPS),bottom:pick(BOTTOMS),
      shoes:pick(SHOES),hat:pick(HATS),hairStyle,sleeves:r()<.65?'long':'short',legs,
      glasses:r()<.22,moustache:hairStyle!=='long' && hairStyle!=='bun' && legs!=='skirt' && r()<.3,bag:r()<.32,bagColor:pick(BAGS)}
    // No two residents share the same outfit.
    const key=[look.top,look.bottom,look.hairStyle,look.legs].join()
    // Neighbours in the list share benches and routes: never the same top.
    // A top close to the skin tone reads as bare skin at a distance.
    if(seen.has(key) || out.at(-1)?.top===look.top || contrast(look.top,look.skin)<60)continue
    seen.add(key)
    out.push(look)
  }
  return out
}

const TAU=Math.PI*2
const facing=(dx:number,dz:number)=>Math.atan2(-dx,-dz)
const turnToward=(from:number,to:number,rate:number)=>{
  const d=Math.atan2(Math.sin(to-from),Math.cos(to-from))
  return from+Math.max(-rate,Math.min(rate,d))
}
export function clearance(x:number,z:number,blocks:readonly Block[]){
  let best=Infinity
  for(const b of blocks){
    const dx=x-b.x,dz=z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz
    best=Math.min(best,Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d)))
  }
  return best
}
/** Polyline helpers: total length and the point and tangent at a distance. */
export function measure(route:Route){
  const pts=route.loop?[...route.points,route.points[0]!]:route.points
  const lengths:number[]=[0]
  for(let i=1;i<pts.length;i++)lengths.push(lengths[i-1]!+Math.hypot(pts[i]![0]-pts[i-1]![0],pts[i]![1]-pts[i-1]![1]))
  const total=lengths.at(-1)!
  function at(d:number){
    let s=route.loop?((d%total)+total)%total:Math.max(0,Math.min(total,d))
    let i=1
    while(i<lengths.length-1 && lengths[i]!<s)i++
    const a=pts[i-1]!,b=pts[i]!,t=(s-lengths[i-1]!)/Math.max(1e-9,lengths[i]!-lengths[i-1]!)
    const tx=b[0]-a[0],tz=b[1]-a[1],n=Math.hypot(tx,tz)||1
    return {x:a[0]+tx*t,z:a[1]+tz*t,tx:tx/n,tz:tz/n}
  }
  return {total,at,lengths}
}

export interface Person{
  role:Role
  look:Look
  /** y is the floor under the feet; seat is the seat top for sitters, else 0. */
  x:number,y:number,z:number,yaw:number,seat:number
  /** Route state for walkers. */
  travel:number,route?:string,distance:number,dir:number,side:number,speed:number,cruise:number,wait:number,blocked:number,pause:number,gap:number
  /** Idle animation phases and the head target. */
  phase:number,sway:number,head:number,headTarget:number,headTimer:number
  leaving:boolean,gone:boolean,leave:number,stand:number
  gait:ReturnType<typeof createGait>
}
export interface Player{readonly x:number,readonly y?:number,readonly z:number}

/** Minimum distance kept from the player, and the walker look-ahead. */
export const PERSONAL=.62,AHEAD=2.2

export function crowdSimulation({seed=11,reduced=()=>false}:{seed?:number,reduced?:()=>boolean}={}){
  const random=seeded(seed)
  const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
  const routes=Object.fromEntries(Object.entries(ROUTES).map(([k,r])=>[k,{...r,...measure(r)}]))
  // Continue through a shared junction onto another path when possible.
  // Exclude immediate backtracking on an overlapping section.
  function nextRoute(p:Person){
    const current=routes[p.route!]!,end=current.at(p.distance)
    const options=[]
    for(const [key,route] of Object.entries(routes)){
      if(key===p.route)continue
      for(const distance of route.lengths){
        const start=route.at(distance)
        if(Math.hypot(start.x-end.x,start.z-end.z)>.05)continue
        for(const dir of [1,-1]){
          if(dir<0?distance===0:distance===route.total)continue
          const branch=route.at(distance+dir*.1)
          if((end.tx*branch.tx+end.tz*branch.tz)*dir*p.dir<-.85)continue
          options.push({route:key,distance,dir})
        }
      }
    }
    if(options.length)Object.assign(p,options[Math.floor(random()*options.length)])
    else p.dir*=-1
    return options.length>0
  }
  const all=looks(WALKERS.length+SEATS.length+SHOPS.length+customers.length)
  const people:Person[]=[]
  const base=(role:Role,look:Look,x:number,y:number,z:number,yaw:number,seat=0):Person=>({role,look,x,y,z,yaw,seat,travel:0,distance:0,dir:1,side:0,
    speed:0,cruise:0,wait:0,blocked:0,pause:0,gap:10+random()*20,phase:random()*TAU,sway:.13+random()*.12,head:0,headTarget:0,headTimer:random()*4,
    leaving:false,gone:false,leave:0,stand:0,gait:createGait()})
  let k=0
  function addWalker(w:{route:string,at:number,dir:number}){
    const r=routes[w.route]!
    const p=base('walk',all[k++]!,0,r.y,0,0)
    p.route=w.route;p.distance=w.at*r.total;p.dir=w.dir;p.cruise=1.05+random()*.4;p.side=(random()<.5?-1:1)*(.25+random()*.35)
    const q=place(p)
    p.yaw=facing(q.tx*p.dir,q.tz*p.dir)
    people.push(p)
  }
  WALKERS.forEach(addWalker)
  for(const s of SEATS){
    // Visitors in the nave are bareheaded.
    const look=all[k++]!
    people.push(base(s.role,s.floor>.3 && look.hairStyle==='hat'?{...look,hairStyle:'short'}:look,s.x,s.floor,s.z,s.yaw,s.seat))
  }
  for(const s of SHOPS)people.push(base('browse',all[k++]!,s.x,s.y,s.z,s.yaw))
  customers.forEach(addWalker)
  const start=people.map(p=>({...p,gait:p.gait}))

  // Walkers keep to the right of their direction of travel, so people heading
  // opposite ways on one path pass on different sides.
  function place(p:Person,limit?:number){
    const r=routes[p.route!]!,q=r.at(p.distance)
    // Blend the two sides of a corner over 1.2 m instead of flipping
    // the offset vector in one frame.
    const a=r.at(p.distance-.6),b=r.at(p.distance+.6)
    const norm=Math.hypot(b.x-a.x,b.z-a.z)||1
    const tx=(b.x-a.x)/norm,tz=(b.z-a.z)/norm
    const side=p.dir*Math.min(r.maxSide??.9,Math.abs(p.side))
    const goalX=q.x-tz*side,goalZ=q.z+tx*side
    if(limit===undefined){p.x=goalX;p.z=goalZ;p.y=r.ground?.(p.x,p.z)??r.y;return q}
    const dx=goalX-p.x,dz=goalZ-p.z
    const scale=limit/Math.max(limit,Math.hypot(dx,dz))
    let x=p.x+dx*scale,z=p.z+dz*scale
    // Crossing paths can share a corner. Slide around the other walker
    // while keeping the same per-frame travel limit.
    for(const o of people){
      if(o===p || o.gone || o.role!=='walk')continue
      const ax=x-o.x,az=z-o.z,d2=ax*ax+az*az
      if(d2>=.5*.5 || d2===0)continue
      const k=.5/Math.sqrt(d2)
      x=o.x+ax*k;z=o.z+az*k
    }
    if(Math.hypot(x-p.x,z-p.z)<=limit+1e-9){p.x=x;p.z=z}
    return q
  }
  function walk(p:Person,dt:number,player:Player|null,still=false){
    const r=routes[p.route!]!
    const q=r.at(p.distance)
    const fx=q.tx*p.dir,fz=q.tz*p.dir
    // Look ahead along the path. Ease into bends and allow a slower
    // stride before stopping at a destination.
    const ahead=r.at(p.distance+p.dir*1.2)
    const turn=1-Math.max(0,q.tx*ahead.tx+q.tz*ahead.tz)
    const remaining=p.dir>0?r.total-p.distance:p.distance
    const variation=.046*Math.sin(p.phase*1.39)+.028*Math.sin(p.phase*.65)
    let target=p.leaving?1.7:p.cruise*(1+variation)*(1-.32*turn)
    if(!r.loop && !p.leaving)target*=Math.min(1,.18+remaining*.66)
    p.wait=Math.max(0,p.wait-dt)
    if(p.wait && !p.leaving)target=0
    // Wait for the player ahead, then turn back if they stay.
    let blocking=false
    if(player){
      const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz)
      if(d<AHEAD && (dx*fx+dz*fz)/Math.max(d,1e-6)>.3){target=0;blocking=true}
    }
    // Other walkers: follow someone going our way, step right for someone
    // coming the other way, and wait for anyone crossing in front.
    for(const o of people){
      if(o===p || o.gone || o.role!=='walk')continue
      const dx=o.x-p.x,dz=o.z-p.z,ahead=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx)
      if(ahead<=0 || ahead>1.6 || across>.75)continue
      const ox=-Math.sin(o.yaw),oz=-Math.cos(o.yaw),same=fx*ox+fz*oz
      if(same>.5)target=Math.min(target,Math.max(0,o.speed-.1))
      else if(same<-.5){p.side=Math.sign(p.side||1)*Math.min(.9,Math.abs(p.side)+dt*.8);if(ahead<.9)target=Math.min(target,.3)}
      else if(o.speed>.05 || ahead<1){target=0;blocking=true}
    }
    p.blocked=blocking?p.blocked+dt:Math.max(0,p.blocked-dt)
    if(p.blocked>2.5){p.dir*=-1;p.blocked=0}
    // A customer stops near a cafe, never in a gate or on a crossing.
    // Elsewhere pause by the fountain or shop windows, not in mid-turn.
    if(!p.leaving){
      p.pause-=dt
      if(p.pause< -p.gap && turn<.05 && !blocking){
        const cafe=p.route==='passage' && p.z<lane.rear
          ?tables.find(t=>Math.abs(t.x-p.x)<.68 && Math.abs(t.z-p.z)<3.4):undefined
        if(cafe || p.route==='arcade' || Math.hypot(p.x,p.z)<16){
          const aim=cafe?facing(cafe.x-p.x,cafe.z-p.z):facing(-p.x,-p.z)
          const glance=reduced()?.18:.92
          p.headTarget=Math.max(-glance,Math.min(glance,Math.atan2(Math.sin(aim-p.yaw),Math.cos(aim-p.yaw))))
          p.pause=1.7+random()*2.6
          p.headTimer=p.pause
          p.gap=19+random()*26
        }
      }
      if(p.pause>0)target=0
    }
    if(still)target=0
    p.speed+=(target-p.speed)*(1-Math.exp(-dt*(target<p.speed?5:2.2)))
    if(p.speed<.02 && target===0)p.speed=0
    p.distance+=p.speed*p.dir*dt
    if(!r.loop && (p.dir<0?p.distance<=0:p.distance>=r.total)){
      if(p.leaving && (p.dir>0?p.distance>=r.total:p.distance<=0))p.gone=true
      p.distance=Math.max(0,Math.min(r.total,p.distance))
      if(!p.leaving){
        p.wait=nextRoute(p) ? .45+random()*.4 : 1.8+random()*2.4
        p.speed=p.travel=0
        return
      }
    }
    // Align the torso with actual travel, including side steps. Do not
    // shuffle across the path while waiting or looking at a shop.
    const x=p.x,z=p.z
    if(p.speed>0)place(p,Math.min(2,p.speed*1.23)*dt)
    const dx=p.x-x,dz=p.z-z
    p.travel=Math.hypot(dx,dz)/dt
    const look=r.at(p.distance+p.dir*.88)
    const heading=p.travel>.05?facing(dx/dt+.52*(look.x-p.x),dz/dt+.52*(look.z-p.z)):
      facing(q.tx*p.dir,q.tz*p.dir)
    if(p.wait<1.3){
      const delta=Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw))
      p.yaw=turnToward(p.yaw,heading,Math.min(dt*(p.travel>.05?2.55:2.85),Math.abs(delta)*(1-Math.exp(-dt*9))))
    }
  }
  function idle(p:Person,dt:number,player:Player|null){
    const low=reduced()
    p.headTimer-=dt
    if(p.headTimer<=0){
      p.headTimer=3+random()*5
      p.headTarget=(random()-.5)*(low?.4:1.1)
    }
    // Glance at a player who comes close.
    if(player && Math.hypot(player.x-p.x,player.z-p.z)<3){
      const want=Math.atan2(Math.sin(facing(player.x-p.x,player.z-p.z)-p.yaw),Math.cos(facing(player.x-p.x,player.z-p.z)-p.yaw))
      p.headTarget=Math.max(-1,Math.min(1,want))
    }
    p.head+=(p.headTarget-p.head)*(1-Math.exp(-dt*(low?1.2:2.5)))
  }
  // Keep a personal distance by stepping away, only onto clear ground.
  function yieldTo(p:Person,player:Player){
    if(p.role!=='walk' && p.role!=='browse')return
    const dx=p.x-player.x,dz=p.z-player.z,d=Math.hypot(dx,dz)
    if(d>=PERSONAL)return
    // Straight back if clear, otherwise sideways along a wall or shop front.
    const ux=d>1e-6?dx/d:Math.cos(p.yaw),uz=d>1e-6?dz/d:-Math.sin(p.yaw)
    const push=d>1e-6?PERSONAL-d:PERSONAL+.01
    const sideways=Math.sqrt(PERSONAL*PERSONAL-d*d)+.01
    for(const [ax,az,k] of [[ux,uz,push],[-uz,ux,sideways],[uz,-ux,sideways]] as const){
      const nx=p.x+ax*k,nz=p.z+az*k
      if(clearance(nx,nz,blocks)<.3)continue
      p.x=nx;p.z=nz
      break
    }
    if(p.route)p.side=Math.max(-.9,Math.min(.9,p.side))
  }
  /**
   * Advance by dt. With still set (the guided tour, where views must repeat
   * exactly), walkers ease to a stop and nobody glances or shifts weight.
   */
  function update(dt:number,player:Player|null,visible?:(p:Person)=>boolean,still=false){
    const step=Math.min(Math.max(dt,0),.1)
    if(!step)return false
    for(const p of people){
      if(p.gone)continue
      // An upstairs player can share a footprint with an arcade visitor.
      const nearby=player?.y!==undefined && Math.abs(player.y-p.y)>2?null:player
      p.phase+=step
      if(p.role==='walk')walk(p,step,nearby,still)
      else if(p.leaving){
        // Stand, turn away from the seat or shop, then step off and slip out of view.
        p.stand=Math.min(1,p.stand+step/.9)
        if(p.stand>=1){
          p.speed+=(1.3-p.speed)*(1-Math.exp(-step*3))
          const nx=p.x-Math.sin(p.yaw)*p.speed*step,nz=p.z-Math.cos(p.yaw)*p.speed*step
          // Nave visitors stay put and slip away once unseen; outdoors only clear ground.
          if(p.y<.2 && clearance(nx,nz,blocks)>=.3){p.x=nx;p.z=nz}
          else p.speed=0
        }
      }
      if(!still)idle(p,step,nearby)
      if(nearby)yieldTo(p,nearby)
      if(p.route)p.y=routes[p.route]!.ground?.(p.x,p.z)??p.y
      if(p.leaving){
        p.leave+=step
        if(p.leave>12 || (p.leave>1.5 && visible && !visible(p)))p.gone=true
      }
    }
    return true
  }
  /** Send everyone away. Walkers head out along their route, others stand and leave. */
  function evacuate(){
    let n=0
    for(const p of people){
      if(p.gone || p.leaving)continue
      p.leaving=true;p.leave=0;n++
      if(p.role==='walk'){
        // Head for the route end farther from the fountain.
        const r=routes[p.route!]!,a=r.at(0),b=r.at(r.total)
        p.dir=Math.hypot(b.x,b.z)>Math.hypot(a.x,a.z)?1:-1
        p.pause=0
      }else if(p.role==='browse')p.yaw+=Math.PI
    }
    return n
  }
  /** Return every resident to their starting place, as for a new game. */
  function restore(){
    people.forEach((p,i)=>{
      const s=start[i]!
      Object.assign(p,{...s,gait:createGait()})
    })
  }
  return {people,update,evacuate,restore,get cleared(){return people.every(p=>p.gone)},routes,blocks}
}

// ---------- Rendering ----------

// Unit body for a 1.75 m adult; each resident scales it uniformly.
const LEG={thigh:.438,shin:.432,ankle:.099}
function parts(){
  return {
    pelvis:L.pelvisGeometry(),torso:L.torsoGeometry(),belt:L.beltGeometry(),head:L.headGeometry(),eyes:L.eyesGeometry(),
    short:L.shortHairGeometry(),long:L.longHairGeometry(),bun:L.bunHairGeometry(),hat:L.hatGeometry(),
    moustache:L.moustacheGeometry(),glasses:L.glassesGeometry(),
    upper:L.upperArmGeometry(),fore:L.forearmGeometry(),hand:L.handGeometry(),thigh:L.thighGeometry(),shin:L.shinGeometry(),
    shoe:L.shoeGeometry(),skirt:L.skirtGeometry(),bag:L.bagGeometry(),
  }
}
function shadowTexture(){
  if(typeof document==='undefined')return undefined
  const canvas=document.createElement('canvas'),size=32
  canvas.width=canvas.height=size
  const g=canvas.getContext('2d')!
  const gradient=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2)
  gradient.addColorStop(0,'rgba(0,0,0,0.5)')
  gradient.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=gradient
  g.fillRect(0,0,size,size)
  return new CanvasTexture(canvas)
}
type Skeleton={root:Object3D,hips:Object3D,chest:Object3D,head:Object3D,limbs:{s:number,thigh:Object3D,shin:Object3D,foot:Object3D,arm:Object3D,elbow:Object3D}[]}
function skeleton():Skeleton{
  const root=new Object3D(),hips=new Object3D(),chest=new Object3D(),head=new Object3D()
  // Joint offsets follow the protagonist rig (src/protagonist.ts).
  root.add(hips);hips.add(chest);chest.position.y=.035;chest.add(head);head.position.set(0,.507,-.018)
  const limbs=[-1,1].map(s=>{
    const thigh=new Object3D(),shin=new Object3D(),foot=new Object3D(),arm=new Object3D(),elbow=new Object3D()
    hips.add(thigh);thigh.position.set(s*.081,0,0)
    thigh.add(shin);shin.position.y=-LEG.thigh
    shin.add(foot);foot.position.y=-LEG.shin
    chest.add(arm);arm.position.set(s*.17,.408,0)
    arm.add(elbow);elbow.position.y=-.303
    return {s,thigh,shin,foot,arm,elbow}
  })
  return {root,hips,chest,head,limbs}
}

/**
 * Instanced residents: twenty draw calls in total whatever the head count.
 * None cast into the static shadow maps; soft blob shadows ground them.
 */
export function pedestrians(options:Parameters<typeof crowdSimulation>[0]={}){
  const sim=crowdSimulation(options)
  const n=sim.people.length
  const root=new Group()
  root.name='Residentes'
  const g=parts()
  // Clothing, skin with the face atlas, hair strands, eyes and spectacle frames.
  const fabric=L.fabricTexture(),skinMap=L.skinTexture(),strands=L.hairTexture()
  const materials={
    cloth:new MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,vertexColors:true,...(fabric?{map:fabric}:{})}),
    skin:new MeshStandardMaterial({color:0xffffff,roughness:.76,metalness:0,vertexColors:true,...(skinMap?{map:skinMap}:{})}),
    hair:new MeshStandardMaterial({color:0xffffff,roughness:.58,metalness:0,vertexColors:true,...(strands?{map:strands}:{})}),
    eyes:new MeshStandardMaterial({color:0xffffff,roughness:.25,metalness:0,vertexColors:true}),
    frames:new MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.45,vertexColors:true}),
  }
  const make=(geometry:BufferGeometry,count:number,name:string,material:MeshStandardMaterial=materials.cloth)=>{
    const mesh=new InstancedMesh(L.withColor(geometry),material,count)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.castShadow=false
    mesh.receiveShadow=true
    root.add(mesh)
    return mesh
  }
  const meshes={
    pelvis:make(g.pelvis,n,'pelvis'),torso:make(g.torso,n,'torso'),belt:make(g.belt,n,'belt'),
    head:make(g.head,n,'head',materials.skin),eyes:make(g.eyes,n,'eyes',materials.eyes),
    short:make(g.short,n,'short',materials.hair),long:make(g.long,n,'long',materials.hair),bun:make(g.bun,n,'bun',materials.hair),
    hat:make(g.hat,n,'hat'),moustache:make(g.moustache,n,'moustache',materials.hair),glasses:make(g.glasses,n,'glasses',materials.frames),
    upper:make(g.upper,2*n,'upper'),fore:make(g.fore,2*n,'fore'),hand:make(g.hand,2*n,'hand',materials.skin),
    thigh:make(g.thigh,2*n,'thigh'),shin:make(g.shin,2*n,'shin'),shoe:make(g.shoe,2*n,'shoe'),
    skirt:make(g.skirt,n,'skirt'),bag:make(g.bag,n,'bag'),
  }
  const map=shadowTexture()
  const shadow=new InstancedMesh(new CircleGeometry(.42,16).rotateX(-Math.PI/2),
    new MeshBasicMaterial({color:0x000000,transparent:true,opacity:map?1:.22,depthWrite:false,...(map?{map}:{})}),n)
  shadow.frustumCulled=false
  shadow.renderOrder=1
  root.add(shadow)
  const color=new Color()
  sim.people.forEach((p,i)=>{
    const l=p.look
    const set=(mesh:InstancedMesh,index:number,hex:number)=>mesh.setColorAt(index,color.setHex(hex))
    set(meshes.pelvis,i,l.bottom);set(meshes.belt,i,l.legs==='skirt'?l.bottom:0x2a211c)
    set(meshes.torso,i,l.top);set(meshes.head,i,l.skin);set(meshes.eyes,i,0xffffff)
    for(const hair of [meshes.short,meshes.long,meshes.bun,meshes.moustache])set(hair,i,l.hair)
    set(meshes.hat,i,l.hat);set(meshes.skirt,i,l.bottom);set(meshes.glasses,i,0x2a2624);set(meshes.bag,i,l.bagColor)
    for(const j of [2*i,2*i+1]){
      set(meshes.upper,j,l.top);set(meshes.fore,j,l.sleeves==='long'?l.top:l.skin);set(meshes.hand,j,l.skin)
      set(meshes.thigh,j,l.legs==='skirt'?l.skin:l.bottom)
      set(meshes.shin,j,l.legs==='pants'?l.bottom:l.skin);set(meshes.shoe,j,l.shoes)
    }
  })
  for(const mesh of Object.values(meshes))if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  const rigs=sim.people.map(()=>skeleton())
  // Start every walker at a different point of the stride.
  const warm=seeded(31)
  for(const p of sim.people)if(p.role==='walk'){
    const k=p.look.height/1.75,steps=Math.floor(warm()*90)
    for(let i=0;i<steps;i++)p.gait.update(1/60,p.cruise/k,false,false,0)
  }
  const hidden=new Matrix4().makeScale(0,0,0),m=new Matrix4(),o=new Object3D()
  const mix=(a:number,b:number,t:number)=>a+(b-a)*t
  let still=false,settled=0
  function pose(p:typeof sim.people[number],rig:Skeleton,dt:number){
    const l=p.look,k=l.height/1.75,low=options.reduced?.()??false
    rig.root.position.set(p.x,p.y,p.z)
    rig.root.rotation.set(0,p.yaw,0)
    rig.root.scale.set(k*l.build,k,k*l.build)
    const breath=still?0:Math.sin(p.phase*TAU*.23)*(low?.004:.009)
    const seated=(p.role==='sit' || p.role==='pray')?1-p.stand:0
    const walking=p.role==='walk' || (p.leaving && p.stand>=1)
    const speed=p.role==='walk'?p.travel:p.speed
    const body=p.gait.update(dt,walking?speed/(k*l.build):0,false,low,0)
    const stride=body.feet[0]!.z-body.feet[1]!.z
    const transfer=body.feet[0]!.lift-body.feet[1]!.lift
    const weight=walking && !still?Math.min(1,speed)*(low?.32:1):0
    const sway=weight*transfer*.27
    rig.hips.rotation.y=-stride*.083*weight
    const shift=walking || still?0:Math.sin(p.phase*p.sway*TAU)*(low?.008:.02)
    // Standing or walking: the gait drives hips, chest and legs as for the protagonist.
    // Seated hips rest just above the seat top, measured from the floor.
    // A relaxed walk uses a straighter support leg. Limit the lift by
    // the reach of both legs so the planted sole stays on the pavement.
    let standY=body.height+.033*Math.min(1,speed)
    for(const foot of body.feet){
      const reach=Math.sqrt(Math.max(0,.869**2-foot.z**2))
      standY=Math.min(standY,LEG.ankle+foot.lift+reach)
    }
    const sitY=(p.seat-p.y+.05)/k
    rig.hips.position.set(shift*(1-seated)+sway,mix(standY,sitY,seated),0)
    const bow=p.role==='pray'?.35:0
    rig.chest.rotation.set(mix(body.lean,-.08-bow*.4,seated)+breath,body.twist*(1-seated)-rig.hips.rotation.y,body.roll*(1-seated)+shift*.6-sway*.68)
    rig.chest.scale.set(1,1+breath*.6,1+breath)
    // Keep head size independent of shoulder build. Vary jaw width and face length.
    rig.head.scale.set((1+.065*Math.sin(l.height*113))/l.build,1+.042*Math.cos(l.height*81),1/l.build)
    rig.head.rotation.set(-body.lean*.78+bow*.9*seated,-body.twist*.8+p.head,0)
    for(const [i,{s,thigh,shin,foot,arm,elbow}] of rig.limbs.entries()){
      const f=body.feet[i]!
      const down=rig.hips.position.y-LEG.ankle-f.lift,z=f.z
      const bend=Math.acos(Math.max(-1,Math.min(1,(down*down+z*z-LEG.thigh**2-LEG.shin**2)/(2*LEG.thigh*LEG.shin))))
      const hip=Math.atan2(-z,down)+Math.atan2(LEG.shin*Math.sin(bend),LEG.thigh+LEG.shin*Math.cos(bend))
      // Seated: thighs forward, shins down, feet a little apart.
      thigh.rotation.set(mix(hip,Math.PI/2-.05,seated),0,mix(0,s*-.06,seated))
      shin.rotation.set(mix(-bend,-Math.PI/2+.12,seated),0,0)
      foot.rotation.set(mix(-hip+bend+f.pitch,-.07,seated),0,0)
      const pray=p.role==='pray'
      // Positive X swings a limb forward. Seated hands rest on the thighs; prayer joins them in front.
      arm.rotation.set(mix(f.arm*(.85+.14*Math.sin(l.height*41)),pray?.75:.42,seated),0,s*mix(body.spread+.027,pray?-.12:.06,seated))
      elbow.rotation.set(mix(f.elbow,pray?1.45:.95,seated),0,mix(-s*.12,pray?s*.5:0,seated))
    }
    rig.root.updateMatrixWorld(true)
  }
  function write(i:number,rig:Skeleton,p:typeof sim.people[number]){
    const l=p.look
    const put=(mesh:InstancedMesh,index:number,node:Object3D,show=true)=>mesh.setMatrixAt(index,show && !p.gone?node.matrixWorld:hidden)
    put(meshes.pelvis,i,rig.hips)
    put(meshes.belt,i,rig.hips,l.legs!=='skirt')
    put(meshes.torso,i,rig.chest)
    put(meshes.bag,i,rig.chest,l.bag)
    put(meshes.head,i,rig.head)
    put(meshes.eyes,i,rig.head)
    // Hat wearers keep short hair under the brim.
    put(meshes.short,i,rig.head,l.hairStyle==='short' || l.hairStyle==='hat')
    put(meshes.long,i,rig.head,l.hairStyle==='long')
    put(meshes.bun,i,rig.head,l.hairStyle==='bun')
    put(meshes.hat,i,rig.head,l.hairStyle==='hat')
    put(meshes.moustache,i,rig.head,l.moustache)
    put(meshes.glasses,i,rig.head,l.glasses)
    // Follow the mean angle of the thighs. Open the hem as they separate.
    const skirt=l.legs==='skirt'
    if(skirt && !p.gone){
      const a=rig.limbs[0]!.thigh.rotation.x,b=rig.limbs[1]!.thigh.rotation.x
      m.makeRotationX((a+b)/2)
      m.scale(o.scale.set(1,1,1+.78*Math.abs(a-b)))
      meshes.skirt.setMatrixAt(i,m.premultiply(rig.hips.matrixWorld))
    }else meshes.skirt.setMatrixAt(i,hidden)
    for(const [j,{thigh,shin,foot,arm,elbow}] of rig.limbs.entries()){
      const index=2*i+j
      put(meshes.upper,index,arm);put(meshes.fore,index,elbow);put(meshes.hand,index,elbow)
      if(skirt && !p.gone){
        // Draw only the knee under the cloth, keeping its joint fixed.
        m.makeScale(.78,.21,.78).setPosition(0,-LEG.thigh*.79,0)
        meshes.thigh.setMatrixAt(index,m.premultiply(thigh.matrixWorld))
      }else put(meshes.thigh,index,thigh)
      put(meshes.shin,index,shin);put(meshes.shoe,index,foot)
    }
    o.position.set(p.x,p.y+.004,p.z)
    o.rotation.set(0,0,0)
    o.scale.setScalar(p.gone?0:l.height/1.75)
    o.updateMatrix()
    m.copy(o.matrix)
    shadow.setMatrixAt(i,m)
  }
  function draw(dt:number){
    sim.people.forEach((p,i)=>{pose(p,rigs[i]!,dt);write(i,rigs[i]!,p)})
    for(const mesh of [...Object.values(meshes),shadow])mesh.instanceMatrix.needsUpdate=true
  }
  draw(0)
  const frustum=new Frustum(),projection=new Matrix4(),point=new Vector3()
  return {
    root,
    people:sim.people,
    evacuate:sim.evacuate,
    restore(){sim.restore();draw(0)},
    get cleared(){return sim.cleared},
    /** Advance and redraw. The camera hides leaving residents only once out of view. */
    update(dt:number,player:Player|null,camera?:PerspectiveCamera){
      let visible
      if(camera){
        projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        frustum.setFromProjectionMatrix(projection)
        visible=(p:Person)=>frustum.containsPoint(point.set(p.x,p.y+1,p.z)) && camera.position.distanceTo(point)<70
      }
      // Without a walking player (the guided tour) residents settle into a
      // standing or seated pose within 1.5 s and then hold it, so tour views
      // repeat exactly. Evacuation always runs to completion.
      still=!player && !sim.people.some(p=>p.leaving && !p.gone)
      settled=still?settled+Math.max(dt,0):0
      if(still && settled>1.5)return false
      const moving=sim.update(dt,player,visible,still)
      if(moving)draw(Math.min(Math.max(dt,0),.1))
      return moving
    },
    dispose(){
      root.removeFromParent()
      for(const mesh of [...Object.values(meshes),shadow])mesh.geometry.dispose()
      for(const m of Object.values(materials))m.dispose()
      for(const t of [fabric,skinMap,strands,map])t?.dispose()
      ;(shadow.material as MeshBasicMaterial).dispose()
      for(const mesh of [...Object.values(meshes),shadow])mesh.dispose()
    },
  }
}
