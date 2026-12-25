import {marketRoutes,marketWalkers,marketSeats,shoppers} from './mercaderes/life'
import {westRoutes,westWalkers} from './santaCatalina/walkers'
import {compactGeometry} from './compact'
import {opened} from './jerusalen/mode'
import {jerusalenRoutes,jerusalenWalkers} from './jerusalen/walkers'
import {openedMoran} from './moran/mode'
import {moranRoutes,moranWalkers} from './moran/walkers'
import {openedGrau} from './grau/mode'
import {grauRoutes,grauWalkers} from './grau/walkers'
import {openedChili} from './chili/mode'
import {chiliRoutes,chiliWalkers} from './chili/walkers'
import {openedBolivar} from './bolivar/mode'
import {bolivarRoutes,bolivarWalkers} from './bolivar/walkers'
import {cathedralLift} from './elevations'
import {
  BufferGeometry,
  Bone, type BufferAttribute, CanvasTexture, CircleGeometry, DoubleSide, Frustum, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Quaternion, Skeleton, SkinnedMesh, Sphere, Vector3, type PerspectiveCamera,
} from 'three/webgpu'
import { stroller, grip } from './residents/stroller'
import { layer } from './residents/layers'
import { castWardrobe, disposeWardrobe, refineMaterials } from './residents/wardrobe'
import { createPlaces, gardenPlaces, placeAt } from './residents/places'
import type { Reservation } from './generative/motion/seating/seat'
import { looks, seeded, type Look } from './residentLooks'
import { loadAtlas as atlas } from './residents/atlas'
import * as M from './residents/model'
import { createGait } from './gait'
import { diningSeats, type DiningSeat, lane, tables } from './passageLayout'
import { benches } from './gardenLayout'
import { cathedral, collisionLayout, passageFloor, type Block } from './traversal'
import {createLane,type Lane} from './engine/navigation/lane'
import { createGrid } from './engine/spatial/grid'
import { footSupport, groundSampler } from './footPlant'
import { createConversations, TALK, type Pose, type Release, type Spot, type Street, type Zone } from './life/conversations'
import { createTalker, hang } from './life/gestures'
import { districtNavigation } from './sanFrancisco/route'
import { district as districtLayout } from './sanFrancisco/contracts'
import * as catalina from './santaCatalina/layout'
import { BENCH_SITTERS, BENCH_SPOTS, CROSSINGS, DISTRICT_ROUTES, DISTRICT_STANDING, DISTRICT_WALKERS, crossingState, ground, inside } from './sanFrancisco/walkers'

// Residents of the plaza (ART_10, realistic bodies from ART_14). Distances in metres, Y up, REF_01 frame.
// Walkers reuse the protagonist's gait with their own phase.
// The simulation is seeded and driven only by the paced frame time.

type XZ=readonly [number,number]
export type Role='walk'|'sit'|'pray'|'browse'
export interface Route{readonly points:readonly XZ[],readonly loop:boolean,readonly y:number,readonly maxSide?:number,readonly ground?:(x:number,z:number)=>number
  /** San Francisco routes (src/sanFrancisco/walkers.ts) join only each other. */
  readonly district?:boolean,readonly stepFree?:boolean,readonly pram?:boolean,readonly crossing?:string,readonly seat?:number,readonly weight?:number
  readonly look?:(x:number,z:number)=>number|undefined}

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
  return {x:p.x,z:p.z,yaw:cathedral.yaw-Math.PI/2,floor:.43+cathedralLift,seat:.98+cathedralLift,role}
}
const shop=(gallery:number,x:number)=>{
  const g=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8).galleries[gallery]!
  const p=g.world(x,-4.05),q=g.world(x,-5)
  return {x:p.x,z:p.z,yaw:Math.atan2(-(q.x-p.x),-(q.z-p.z)),y:.101}
}
export const SEATS=Object.freeze([
  {...benchSeat(0,-.45),role:'sit' as Role},{...benchSeat(0,.5),role:'sit' as Role},
  {...benchSeat(6,.3),role:'sit' as Role},{...benchSeat(9,-.4),role:'sit' as Role},{...benchSeat(13,.2),role:'sit' as Role},
  // ART_14: more residents so that at least 30 different faces are in town.
  {...benchSeat(3,-.3),role:'sit' as Role},{...benchSeat(10,.35),role:'sit' as Role},{...benchSeat(17,0),role:'sit' as Role},
  pew(-9,2.4,'pray'),pew(5,-3.1,'sit'),pew(12,3.2,'sit'),
])
export const SHOPS=Object.freeze([shop(0,-25.3),shop(1,-28.9),shop(2,-21.1)])
export const WALKERS=Object.freeze([
  {route:'east',at:.1,dir:1},{route:'east',at:.6,dir:-1},{route:'southEast',at:.4,dir:-1},{route:'westSpoke',at:.2,dir:1},
  {route:'west',at:.6,dir:-1},{route:'northWest',at:.3,dir:1},{route:'north',at:.7,dir:-1},{route:'arcade',at:.5,dir:1},
  {route:'east',at:.85,dir:1},{route:'west',at:.15,dir:1},{route:'north',at:.2,dir:1},{route:'southEast',at:.65,dir:1},
  {route:'northWest',at:.75,dir:-1},
] as const)

// Looks reserved for San Francisco: 40 adults, then the two schoolchildren.
const DISTRICT_LOOKS=42

const customers=[
  {route:'passage',at:.087,dir:1},{route:'passage',at:.32,dir:-1},
  {route:'passage',at:.628,dir:1},{route:'passage',at:.91,dir:-1},
] as const

export { contrast, looks } from './residentLooks'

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
    // Each axis is a lower bound on distance to the rotated rectangle.
    // Avoid a hypot for every distant planter, wall and bench on every step.
    const du=Math.abs(u)-b.w,dv=Math.abs(v)-b.d
    if(du>=best || dv>=best)continue
    if(du<=0 && dv<=0)return 0
    best=Math.min(best,Math.hypot(Math.max(0,du),Math.max(0,dv)))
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
  readonly id:string
  /** Set while the conversation planner moves this resident (ART_22). */
  talk?:Pose|undefined
  /** Never asked into a conversation. */
  quiet?:boolean
  dining?:DiningSeat
  guardian?:Person
  /** A San Francisco resident, driven by its own random stream. */
  district?:boolean
  market?:boolean
  /** A walker sitting down on, resting on or rising from a park bench. */
  rest?:{spot:number,phase:number,t:number,until:number,x:number,z:number}|undefined
  /** 0 standing, 1 seated, for walkers using a bench. */
  sitting:number
  /** The crossing whose curb wait this walker has already made. */
  curb?:string|undefined
  /** Metres per second at which this person steps out of the player's way, and how far off the path that brought them. */
  dodge:number,offX:number,offZ:number
  /** Seconds without progress on a narrow San Francisco walk. */
  stall:number
  pushchair?:number
  roll:number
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
/** Someone outside the crowd whom it walks round, such as src/residents/visitor.ts. */
export type Guest=Pick<Person,'x'|'z'|'yaw'|'speed'|'role'|'gone'>
export interface Player{readonly x:number,readonly y?:number,readonly z:number}

// Distance to the centre line between the back and front wheels.
export function cartDistance(p:Person,x:number,z:number){
  const dx=x-p.x,dz=z-p.z,s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  const t=Math.min(1.22,Math.max(.6,-s*dx-c*dz))
  return Math.hypot(dx+t*s,dz+t*c)
}

// ---------- Street conversations (ART_22) ----------

/** Carriageways, street doors and entrances. Nobody stops to talk there. */
export function quietZones():Zone[]{
  const {church}=districtLayout,walk=2.65
  const box=(kind:Zone['kind'],x0:number,x1:number,z0:number,z1:number):Zone=>({kind,x0,x1,z0,z1})
  return [
    ...CROSSINGS.map(({road:r})=>box('crossing',r.x0,r.x1,r.z0,r.z1)),
    ...catalina.sides.flatMap(s=>s.gaps.map(g=>{
      const kerb=s.x-s.sign*walk
      return box('crossing',Math.min(kerb,s.limit),Math.max(kerb,s.limit),g.z-catalina.half,g.z+catalina.half)
    })),
    // 1.1 m either side of each door and 1.5 m in front of it.
    ...districtNavigation().doorways.map(d=>box('threshold',d.x-1.1+Math.min(0,d.nx*.4),d.x+1.1+Math.max(0,d.nx*.4),d.z-1.1+Math.min(0,d.nz*.4),d.z+1.1+Math.max(0,d.nz*.4))),
    box('threshold',church.portal.x-3,church.portal.x+3,church.portal.z-1,church.portal.z+4),
    box('threshold',catalina.court.near,catalina.sides[0]!.x+1.5,catalina.portal-2.5,catalina.portal+2.5),
  ]
}
/** Every 4 m along San Francisco, the park and Santa Catalina, just clear of the walking lane. */
export function talkSpots(routes:Readonly<Record<string,Route & {total:number}>>):Spot[]{
  const out:Spot[]=[]
  for(const [route,r] of Object.entries(routes)){
    // Doors on Santa Catalina are not listed anywhere, so offer its kerb side only.
    const kerb=/^catalina-west|^convent-wall/.test(route)?[1]:/^catalina-/.test(route)?[-1]:/^(sf-(left|right|centre)-\d|park-)/.test(route)?[-1,1]:[]
    for(let d=4;d<=r.total-4;d+=4)for(const side of kerb)out.push({id:route+'@'+d+(side<0?'L':'R'),route,distance:d,offset:side*((r.maxSide??.9)+TALK.pass+.06)})
  }
  return out
}
/**
 * One staged trio. Chance never brings three people together where there is room,
 * so three San Francisco walkers start on the first block's cobbles instead of
 * beside it. Keys are places in DISTRICT_WALKERS.
 */
const MEETING:Readonly<Record<number,{route:string,at:number,dir:1|-1}>>={0:{route:'sf-centre-1',at:.52,dir:1},1:{route:'sf-centre-1',at:.79,dir:-1},12:{route:'sf-centre-1',at:.86,dir:-1}}
const MEETING_SPOTS=['sf-centre-1@36R','sf-centre-1@36L','sf-centre-1@40R','sf-centre-1@40L','sf-centre-1@32R','sf-centre-1@32L']

/** Minimum distance kept from the player, and the walker look-ahead. */
export const PERSONAL=.62,AHEAD=2.2

export function crowdSimulation({seed=11,reduced=()=>false,district=true,west=false,market=false,talk=false}:{
  /** Let walkers on San Francisco, Santa Catalina and in the park stop to talk. */
  talk?:boolean,
  market?:boolean,west?:boolean,seed?:number,reduced?:()=>boolean,
  /** Include the San Francisco residents. The plaza crowd behaves identically either way. */
  district?:boolean}={}){
  const random=seeded(seed),local=seeded(seed+101)
  const rnd=(p:Person)=>p.district?local():random()
  const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
  // Nobody asks for more than 40 cm. Beyond the reach of the grid the answer is only "far enough".
  const grid=createGrid<Block>()
  grid.update(blocks)
  const gap=(x:number,z:number)=>clearance(x,z,grid.near(x,z))
  const routes=Object.fromEntries(Object.entries(district?{...ROUTES,...DISTRICT_ROUTES,...(west?westRoutes:{}),...(market?marketRoutes:{}),...(opened?jerusalenRoutes:{}),...(openedMoran?moranRoutes:{}),...(openedChili?chiliRoutes:{}),...(openedBolivar?bolivarRoutes:{}),...(openedGrau?grauRoutes:{})}:ROUTES).map(([k,r])=>[k,{...r,...measure(r)}]))
  type Way=typeof routes[string]
  // ENG_13. Which part of a street path is clear of walls and lamps, found when somebody first takes it.
  const lanes=new Map<Way,Lane>()
  const held=new Set<string>()
  const spots=market?[...BENCH_SPOTS,...marketSeats]:BENCH_SPOTS
  /** On this seat, or on the way to it. */
  const takes=(o:Person,spot:number)=>o.rest?.spot===spot ||
    (o.route!==undefined && routes[o.route]!.seat===spot && o.dir>0) || (o.role==='sit' && o.district===true &&
    Math.hypot(o.x-spots[spot]!.x,o.z-spots[spot]!.z)<.2)
  const seatTaken=(spot:number)=>people.some(o=>!o.gone && takes(o,spot))
  // GEN_51: the crowd holds its seats in the record every resident uses.
  const seatId=(spot:number)=>'street.'+spot
  const places=createPlaces([...gardenPlaces,...SEATS.map((s,i)=>placeAt('crowd.'+i,s)),...spots.map((s,i)=>placeAt(seatId(i),s))])
  const seatIds=spots.map((_,i)=>seatId(i))
  const holds=new Map<string,Reservation>()
  function hold(id:string,taken:boolean){
    const own=holds.get(id)
    if(taken && !own){const r=places.reserve(id,'crowd');if(r)holds.set(id,r)}
    else if(!taken && own){own.release();holds.delete(id)}
  }
  function holdSeats(){
    SEATS.forEach((s,i)=>{const p=people[WALKERS.length+i]!;hold('crowd.'+i,!p.gone && Math.hypot(p.x-s.x,p.z-s.z)<.3)})
    // Most people are on their way and nowhere near a seat.
    const some=people.filter(o=>!o.gone && (o.rest || o.role==='sit' || o.route!==undefined && routes[o.route]!.seat!==undefined))
    spots.forEach((_,i)=>hold(seatIds[i]!,some.some(o=>takes(o,i))))
  }
  const lent=(spot:number)=>{const who=places.holder(seatId(spot));return who!==null && who!=='crowd'}
  // Continue through a shared junction onto another path when possible.
  // Exclude immediate backtracking on an overlapping section.
  function junction(p:Person){
    const current=routes[p.route!]!,end=current.at(p.dir>0?current.total:0)
    const options:{route:string,distance:number,dir:number,weight:number}[]=[]
    for(const [key,route] of Object.entries(routes)){
      if(key===p.route || !route.district!==!p.district)continue
      // Strollers keep to step-free routes. A bench must be free.
      if(p.pushchair && route.district && (!route.stepFree || route.pram===false))continue
      if(route.seat!==undefined && (p.leaving || p.pushchair || companions.has(p) || seatTaken(route.seat) || lent(route.seat)))continue
      // Two abreast need more than a narrow sidewalk.
      if(route.district && companions.has(p) && (route.maxSide??.9)<.45)continue
      for(const distance of route.lengths){
        const start=route.at(distance)
        if(Math.hypot(start.x-end.x,start.z-end.z)>.05)continue
        for(const dir of [1,-1]){
          if(dir<0?distance===0:distance===route.total)continue
          const branch=route.at(distance+dir*.1)
          const ahead=(end.tx*branch.tx+end.tz*branch.tz)*dir*p.dir
          if(ahead<-.85)continue
          // Most San Francisco walkers carry straight on through a junction.
          options.push({route:key,distance,dir,weight:p.district?(route.weight??1)*(1+1.6*Math.max(0,ahead)):1})
        }
      }
    }
    return options
  }
  function nextRoute(p:Person){
    const options=junction(p)
    if(!p.district){
      if(options.length)Object.assign(p,options[Math.floor(random()*options.length)])
      else p.dir*=-1
      return options.length>0
    }
    let pick=local()*options.reduce((s,o)=>s+o.weight,0)
    const choice=options.find(o=>(pick-=o.weight)<0)??options.at(-1)
    if(choice){p.route=choice.route;p.distance=choice.distance;p.dir=choice.dir;p.curb=undefined}
    else p.dir*=-1
    return choice!==undefined
  }
  const all=looks(WALKERS.length+SEATS.length+SHOPS.length+customers.length+diningSeats.length+2)
  const people:Person[]=[]
  const guests:Guest[]=[]
  let everyone:readonly (Person|Guest)[]=people
  // CORE_45. Who is within REACH of whom, once per step, in the order of the list. Nobody looks farther than
  // 2.2 m or moves more than a metre in a step, so asking these few gives the same answer as asking everyone.
  const REACH=5,around:(Person|Guest)[][]=[],index=new Map<Person,number>()
  let xs=new Float64Array(0),zs=xs
  const near=(p:Person)=>around[index.get(p)!]!
  function gather(){
    const n=everyone.length
    if(xs.length<n){xs=new Float64Array(n);zs=new Float64Array(n)}
    for(let i=0;i<n;i++){
      const o=everyone[i]!
      // NaN is near nobody.
      xs[i]=o.gone?NaN:o.x;zs[i]=o.z
      if(around[i])around[i]!.length=0
      else around[i]=[]
    }
    for(let i=1;i<n;i++){
      const x=xs[i]!,z=zs[i]!
      for(let j=0;j<i;j++)if(Math.abs(xs[j]!-x)<REACH && Math.abs(zs[j]!-z)<REACH){
        around[i]!.push(everyone[j]!);around[j]!.push(everyone[i]!)
      }
    }
  }
  const base=(role:Role,look:Look,x:number,y:number,z:number,yaw:number,seat=0,r=random):Person=>({id:'resident.'+people.length,role,look,x,y,z,yaw,seat,roll:0,travel:0,distance:0,dir:1,side:0,
    speed:0,cruise:0,wait:0,blocked:0,pause:0,gap:10+r()*20,phase:r()*TAU,sway:.13+r()*.12,head:0,headTarget:0,headTimer:r()*4,
    leaving:false,gone:false,leave:0,stand:0,sitting:0,dodge:0,offX:0,offZ:0,stall:0,gait:createGait()})
  let k=0
  function addWalker(w:{route:string,at:number,dir:number},look=all[k++]!,r=random){
    const route=routes[w.route]!
    const p=base('walk',look,0,route.y,0,0,0,r)
    if(r===local)p.district=true
    p.route=w.route;p.distance=w.at*route.total;p.dir=w.dir;p.cruise=1.05+r()*.4;p.side=(r()<.5?-1:1)*(.25+r()*.35)
    const q=place(p)
    p.yaw=facing(q.tx*p.dir,q.tz*p.dir)
    people.push(p)
    return p
  }
  WALKERS.forEach(w=>addWalker(w))
  for(const s of SEATS){
    // Visitors in the nave are bareheaded.
    const look=all[k++]!
    people.push(base(s.role,s.floor>.3 && look.hat?{...look,hat:null,hair:look.hair??(look.sex?'short02':'bob01')}:look,s.x,s.floor,s.z,s.yaw,s.seat))
  }
  for(const s of SHOPS)people.push(base('browse',all[k++]!,s.x,s.y,s.z,s.yaw))
  customers.forEach(w=>addWalker(w))
  for(const seat of diningSeats){
    const p=base('sit',all[k++]!,seat.x,seat.floor,seat.z,seat.yaw,seat.seat)
    p.dining=seat
    // A common clock for each pair, with a different offset per table.
    p.phase=Math.abs(seat.table.x)*.71+seat.side*.85
    people.push(p)
  }
  for(const [i,colour] of [[8,0x366978],[9,0x8a3844]] as const){
    const p=people[i]!
    p.pushchair=colour
    p.cruise*=.81
  }
  let meeting:readonly string[]=[]
  // Both companions remain in the simulation for avoidance and evacuation.
  const companions=new Map<Person,Person>()
  // San Francisco residents follow everyone above, so plaza indices and
  // looks are unchanged. Their own looks continue the same sequence.
  function addDistrict(){
    const pool=looks(all.length+DISTRICT_LOOKS).slice(all.length)
    const take=(want:(l:Look)=>boolean)=>{
      const i=pool.findIndex(want)
      return pool.splice(i<0?0:i,1)[0]!
    }
    const adult=(l:Look)=>l.age>=18
    const met:Person[]=[]
    const walkers=DISTRICT_WALKERS.map((usual,i)=>{
      const w=talk && MEETING[i]?{...usual,...MEETING[i]}:usual
      const look=take(w.pushchair?l=>adult(l) && l.sex===0 && l.age<50:w.child?l=>l.age>=25 && l.age<60:adult)
      const p=addWalker(w,look,local)
      if(talk && MEETING[i])met.push(p)
      if(w.pushchair){p.pushchair=w.pushchair;p.cruise*=.81}
      if(w.child || w.partner)p.cruise*=.85
      return p
    })
    for(const s of BENCH_SITTERS.map(i=>spots[i]!)){
      const p=base('sit',take(l=>l.age>=45),s.x,s.floor,s.z,s.yaw,s.seat,local)
      p.district=true
      people.push(p)
    }
    for(const s of DISTRICT_STANDING){
      const p=base('browse',take(adult),s.x,ground(s.x,s.z),s.z,s.yaw,0,local)
      p.district=true
      people.push(p)
    }
    DISTRICT_WALKERS.forEach((w,i)=>{
      if(!w.child && !w.partner)return
      const lead=walkers[i]!,c0=Math.cos(lead.yaw),s0=Math.sin(lead.yaw)
      // Beside the adult on whichever side is clear, else just behind.
      const [u,v]=([[.72,.06],[-.72,.06],[0,.74]] as const).map(([a,b])=>[lead.x+c0*a+s0*b,lead.z-s0*a+c0*b] as const)
        .find(([x,z])=>gap(x,z)>=.4)??[lead.x+s0*.74,lead.z+c0*.74]
      const c=base('walk',take(w.child?l=>l.age<13:adult),u,ground(u,v),v,lead.yaw,0,local)
      c.district=true
      c.guardian=lead
      c.cruise=lead.cruise+.26
      companions.set(lead,c)
      people.push(c)
    })
    meeting=met.map(p=>p.id)
    // Keep every walking pace distinct from the plaza and from each other.
    for(const p of people)if(p.district && p.role==='walk')
      while(people.some(o=>o!==p && o.role==='walk' && Math.abs(o.cruise-p.cruise)<.0012))p.cruise+=.0013
  }
  for(const i of [2,4]){
    const adult=people[i]!
    adult.cruise*=.85
    const child=base('walk',all[k++]!,adult.x+.72*Math.cos(adult.yaw),adult.y,
      adult.z-.72*Math.sin(adult.yaw),adult.yaw)
    child.guardian=adult
    child.cruise=adult.cruise+.26
    companions.set(adult,child)
    people.push(child)
  }
  if(district)addDistrict()
  if(district && west){
    // Append after the original cast so plaza and San Francisco keep their looks.
    const adults=looks(westWalkers.length*2,seed+503).filter(l=>l.age>=18)
    westWalkers.forEach((w,i)=>addWalker(w,adults[i]!,local))
  }
  if(district && market){
    const startIndex=people.length
    const pool=looks(96,seed+907).filter(l=>l.age>=18)
    for(const w of marketWalkers){
      const lead=addWalker(w,pool.pop()!,local)
      if(!w.pair)continue
      lead.cruise*=.85
      const x=lead.x+.72*Math.cos(lead.yaw),z=lead.z-.72*Math.sin(lead.yaw)
      const friend=base('walk',pool.pop()!,x,ground(x,z),z,lead.yaw,0,local)
      friend.district=true
      friend.guardian=lead
      friend.cruise=lead.cruise+.26
      companions.set(lead,friend)
      people.push(friend)
    }
    for(const {x,z,yaw} of shoppers){
      const p=base('browse',pool.pop()!,x,ground(x,z),z,yaw,0,local)
      p.district=true
      people.push(p)
    }
    for(const p of people.slice(startIndex))p.market=true
  }
  if(district && market && opened){
    // Appended last, so everyone in the ordinary map keeps their looks and path.
    const adults=looks(jerusalenWalkers.length*2,seed+1201).filter(l=>l.age>=18)
    jerusalenWalkers.forEach((w,i)=>{addWalker(w,adults[i]!,local).quiet=true})
  }
  if(district && market && openedMoran){
    const adults=looks(moranWalkers.length*2,seed+1301).filter(l=>l.age>=18)
    moranWalkers.forEach((w,i)=>{addWalker(w,adults[i]!,local).quiet=true})
  }
  if(district && market && openedGrau){
    const adults=looks(grauWalkers.length*2,seed+1401).filter(l=>l.age>=18)
    grauWalkers.forEach((w,i)=>{addWalker(w,adults[i]!,local).quiet=true})
  }
  if(district && market && openedChili){
    const adults=looks(chiliWalkers.length*2,seed+1501).filter(l=>l.age>=18)
    chiliWalkers.forEach((w,i)=>{addWalker(w,adults[i]!,local).quiet=true})
  }
  if(district && market && openedBolivar){
    const adults=looks(bolivarWalkers.length*2,seed+1601).filter(l=>l.age>=18)
    bolivarWalkers.forEach((w,i)=>{addWalker(w,adults[i]!,local).quiet=true})
  }
  const carts=people.filter(p=>p.pushchair)
  function freeOfCarts(p:Person,x:number,z:number){
    // A pushchair reaches less than 2 m from who pushes it.
    return carts.every(cart=>cart===p || cart.gone || Math.abs(cart.x-x)>3 || Math.abs(cart.z-z)>3 || cartDistance(cart,x,z)>=.51)
  }
  function spaceAhead(cart:Person){
    for(const d of [.6,.92,1.22]){
      const x=cart.x-Math.sin(cart.yaw)*d,z=cart.z-Math.cos(cart.yaw)*d
      if(gap(x,z)<.36 || !freeOfCarts(cart,x,z))return false
    }
    return !near(cart).some(o=>o!==cart && !o.gone && cartDistance(cart,o.x,o.z)<.51)
  }
  people.forEach((p,i)=>index.set(p,i))
  const start=people.map(p=>({...p,gait:p.gait}))
  const byId=new Map(people.map(p=>[p.id,p]))
  const talks=talk && district?createConversations({
    routes,spots:talkSpots(routes),zones:quietZones(),clear:(x,z)=>gap(x,z),ground,
    seats:[...SEATS.map((s,i)=>({id:'crowd.'+i,x:s.x,z:s.z})),...spots.map((s,i)=>({id:seatId(i),x:s.x,z:s.z}))],
    holder:id=>places.holder(id),
  } satisfies Street,{seed:seed+10,limit:3,staged:{spots:MEETING_SPOTS,members:meeting}}):undefined
  /** How fast conversations run. The tour brings them to rest as it does the walkers. */
  let tempo=1
  function giveBack(q:Release){
    const p=byId.get(q.id)!
    p.talk=undefined
    p.x=q.x;p.z=q.z;p.yaw=q.yaw;p.speed=p.travel=q.speed
    p.headTarget=0;p.headTimer=1.5
    if(q.distance!==undefined){p.distance=q.distance;p.wait=p.blocked=p.stall=0;p.pause=Math.min(0,p.pause)}
  }
  function converse(step:number,player:Player|null,still:boolean){
    if(!talks)return
    tempo+=((still?0:1)-tempo)*(1-Math.exp(-step*(still?5:2.2)))
    if(still && tempo<.004)tempo=0
    // Someone upstairs is not in the street.
    const near=player?.y!==undefined && Math.abs(player.y-ground(player.x,player.z))>2?null:player
    const {poses,released}=talks.update(step*tempo,people,near,!still)
    for(const q of released)giveBack(q)
    for(const [id,q] of poses){
      const p=byId.get(id)!
      p.talk=q
      p.x=q.x;p.z=q.z;p.yaw=q.yaw;p.speed=p.travel=q.speed*tempo
      p.head+=(q.head-p.head)*(1-Math.exp(-step*tempo*9))
    }
  }

  /** The point on a path, and the way to its side there. */
  function across(r:Way,distance:number){
    // Blend the two sides of a corner over 1.2 m instead of flipping
    // the offset vector in one frame.
    const q=r.at(distance),a=r.at(distance-.6),b=r.at(distance+.6)
    const norm=Math.hypot(b.x-a.x,b.z-a.z)||1
    return {q,nx:-(b.z-a.z)/norm,nz:(b.x-a.x)/norm}
  }
  function clearWay(r:Way){
    let own=lanes.get(r)
    if(!own)lanes.set(r,own=createLane(r.total,r.maxSide??.9,d=>{
      const {q,nx,nz}=across(r,d)
      return side=>gap(q.x+nx*side,q.z+nz*side)>=.32
    }))
    return own
  }
  // Walkers keep to the right of their direction of travel, so people heading
  // opposite ways on one path pass on different sides.
  function place(p:Person,limit?:number){
    const r=routes[p.route!]!,{q,nx,nz}=across(r,p.distance)
    let side=p.dir*Math.min(r.maxSide??.9,Math.abs(p.side))
    if(p.district)side=clearWay(r)(p.distance,side)
    const goalX=q.x+nx*side+p.offX,goalZ=q.z+nz*side+p.offZ
    if(limit===undefined){p.x=goalX;p.z=goalZ;p.y=r.ground?.(p.x,p.z)??r.y;return q}
    const dx=goalX-p.x,dz=goalZ-p.z,stepped=p.offX!==0 || p.offZ!==0
    const scale=limit/Math.max(limit,Math.hypot(dx,dz))
    let x=p.x+dx*scale,z=p.z+dz*scale
    // Crossing paths can share a corner. Slide around the other walker
    // while keeping the same per-frame travel limit.
    for(const o of near(p)){
      if(o===p || o.gone || o.role!=='walk')continue
      const ax=x-o.x,az=z-o.z,d2=ax*ax+az*az
      if(d2>=.5*.5 || d2===0)continue
      // Two whom the player pushed together part a little with every step.
      const apart=Math.min(.5,Math.hypot(p.x-o.x,p.z-o.z)+limit*.5),k=Math.max(1,apart/Math.sqrt(d2))
      x=o.x+ax*k;z=o.z+az*k
    }
    if(Math.hypot(x-p.x,z-p.z)<=limit+1e-9 && freeOfCarts(p,x,z) && (!p.district && !stepped || gap(x,z)>=.3) &&
      (!stepped || paved(p,x,z) || !paved(p,p.x,p.z))){p.x=x;p.z=z}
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
    // Leave room to swing the wheels before reversing at a path end.
    if(p.pushchair && !p.leaving && remaining<1.45 && !r.loop && !(p.district && junction(p).length)){
      p.dir*=-1;p.wait=1.35;p.speed=p.travel=0
      return
    }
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
    for(const o of near(p)){
      if(o===p || 'guardian' in o && o.guardian===p || o.gone || o.role!=='walk')continue
      const dx=o.x-p.x,dz=o.z-p.z,ahead=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx)
      if(ahead<=0 || ahead>1.6 || across>.75)continue
      const ox=-Math.sin(o.yaw),oz=-Math.cos(o.yaw),same=fx*ox+fz*oz
      if(same>.5){
        target=Math.min(target,Math.max(0,o.speed-.1))
        // In San Francisco, give up on someone standing still on a narrow
        // walk (a family regrouping, a window shopper) and turn back.
        if(p.district && o.speed<.05 && ahead<1.3)blocking=true
      }
      else if(same<-.5){p.side=Math.sign(p.side||1)*Math.min(.9,Math.abs(p.side)+dt*.8);if(ahead<.9)target=Math.min(target,.3)}
      else if(o.speed>.05 || ahead<1){target=0;blocking=true}
    }
    if(!p.pushchair && !freeOfCarts(p,p.x+fx*.5,p.z+fz*.5)){
      target=0;blocking=true
    }
    // San Francisco crossings: stop at the curb while ART_19 holds the
    // crossing. Residents already on the carriageway keep going.
    const crossing=r.crossing!==undefined?CROSSINGS.find(c=>c.id===r.crossing):undefined
    let holding=false
    if(crossing && !inside(crossing.conflict,p)){
      const into=inside(crossing.conflict,{x:p.x+fx*.75,z:p.z+fz*.75})
      if(into && held.has(crossing.id)){target=0;holding=true}
      // Look along the traffic before stepping off, once per crossing.
      if(into && p.curb!==crossing.id && !p.leaving && !still){
        p.curb=crossing.id
        const from=crossing.traffic?facing(-crossing.traffic.direction.x,-crossing.traffic.direction.z):
          facing(rnd(p)<.5?-1:1,0)
        p.wait=Math.max(p.wait,.6+rnd(p)*1.1)
        const glance=reduced()?.18:.92
        p.headTarget=Math.max(-glance,Math.min(glance,Math.atan2(Math.sin(from-p.yaw),Math.cos(from-p.yaw))))
        p.headTimer=p.wait+.3
        target=0
      }
    }
    const child=companions.get(p)
    if(child && Math.hypot(p.x-child.x,p.z-child.z)>1.16)target=0
    if(p.pushchair){
      // Reserve braking space for the hood and front wheels.
      if(player && Math.hypot(p.x+fx*1.15-player.x,p.z+fz*1.15-player.z)<1.5)target=0
      for(const o of near(p)){
        if(o===p || o.gone || o.role!=='walk')continue
        const dx=o.x-p.x,dz=o.z-p.z,d=dx*fx+dz*fz
        if(d>0 && d<2.05 && Math.abs(dx*fz-dz*fx)<.59){
          target=0;blocking=true
          p.side=Math.sign(p.side||1)*Math.min(.9,Math.abs(p.side)+dt*.7)
        }
      }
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
        const view=p.district?r.look?.(p.x,p.z):undefined
        if(cafe || view!==undefined || p.route==='arcade' || (!p.district && Math.hypot(p.x,p.z)<16)){
          const aim=cafe?facing(cafe.x-p.x,cafe.z-p.z):view??facing(-p.x,-p.z)
          const glance=reduced()?.18:.92
          p.headTarget=Math.max(-glance,Math.min(glance,Math.atan2(Math.sin(aim-p.yaw),Math.cos(aim-p.yaw))))
          p.pause=1.7+rnd(p)*2.6
          p.headTimer=p.pause
          p.gap=19+rnd(p)*26
        }
      }
      if(p.pause>0)target=0
    }
    if(still)target=0
    p.speed+=(target-p.speed)*(1-Math.exp(-dt*(target<p.speed?5:2.2)))
    if(p.speed<.02 && target===0)p.speed=0
    p.distance+=p.speed*p.dir*dt
    if(!r.loop && (p.dir<0?p.distance<=0:p.distance>=r.total)){
      // San Francisco residents keep walking while they leave and slip
      // away once out of view, never at a visible path end.
      if(p.leaving && !p.district && (p.dir>0?p.distance>=r.total:p.distance<=0))p.gone=true
      p.distance=Math.max(0,Math.min(r.total,p.distance))
      if(p.leaving && p.district)nextRoute(p)
      else if(!p.leaving){
        if(r.seat!==undefined && p.dir>0 && !companions.has(p)){
          // The pose interpolates toward this world height from the first bent knee.
          p.seat=spots[r.seat]!.seat
          p.rest={spot:r.seat,phase:0,t:0,until:0,x:p.x,z:p.z}
          p.speed=p.travel=0
          return
        }
        const moved=nextRoute(p)
        p.wait=moved ? .45+rnd(p)*.4 : 1.8+rnd(p)*2.4
        // A dead end on the church landing: look at the doors first.
        const view=!moved && p.district?r.look?.(p.x,p.z):undefined
        if(view!==undefined){
          const glance=reduced()?.18:.92
          p.headTarget=Math.max(-glance,Math.min(glance,Math.atan2(Math.sin(view-p.yaw),Math.cos(view-p.yaw))))
          p.headTimer=p.wait
        }
        p.speed=p.travel=0
        return
      }
    }
    // Align the torso with actual travel, including side steps. Do not
    // shuffle across the path while waiting or looking at a shop.
    const x=p.x,z=p.z,off=Math.hypot(p.offX,p.offZ)
    // Back to the path once the player has passed.
    if(off && !p.dodge){const k=Math.max(0,1-.6*dt/off);p.offX*=k;p.offZ*=k}
    if(p.speed>0)place(p,Math.min(2,p.speed*1.23)*dt)
    const dx=p.x-x,dz=p.z-z
    p.travel=Math.hypot(dx,dz)/dt
    const oldYaw=p.yaw
    const look=r.at(p.distance+p.dir*.88)
    const heading=p.travel>.05?facing(dx/dt+.52*(look.x-p.x),dz/dt+.52*(look.z-p.z)):
      facing(q.tx*p.dir,q.tz*p.dir)
    if(p.wait<1.3){
      const delta=Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw))
      p.yaw=turnToward(p.yaw,heading,Math.min(dt*(p.travel>.05?2.55:2.85),Math.abs(delta)*(1-Math.exp(-dt*9))))
    }
    if(p.pushchair && !spaceAhead(p)){
      p.x=x;p.z=z;p.travel=0
      if(!spaceAhead(p))p.yaw=oldYaw
      p.distance-=p.speed*p.dir*dt
      p.speed=0
    }
    if(p.pushchair)p.roll+=p.travel*dt
    // Two groups meeting head-on on a narrow sidewalk can each wait for
    // the other. Whoever has made no progress for a few seconds turns back.
    if(p.district){
      p.stall=p.travel<.05 && !p.wait && p.pause<=0 && !still && !holding?p.stall+dt:0
      if(p.stall>2.6+p.sway*6){p.dir*=-1;p.stall=0;p.side=Math.sign(p.side||1)*.25}
    }
  }
  // Turn at the bench, sit, rest, then rise and walk back to the aisle.
  // The root slides 0.75 m from the approach to the seat while seating.
  function rest(p:Person,dt:number,still:boolean){
    const s=p.rest!,spot=spots[s.spot]!
    p.speed=p.travel=0
    if(still)return
    const ease=(t:number)=>t*t*(3-2*t)
    if(s.phase===0){
      const turn=Math.atan2(Math.sin(spot.yaw-p.yaw),Math.cos(spot.yaw-p.yaw))
      p.yaw=turnToward(p.yaw,spot.yaw,dt*2.4)
      if(Math.abs(turn)<.02){p.yaw=spot.yaw;s.phase=1;s.t=0}
    }else if(s.phase===1 || s.phase===3){
      s.t=Math.min(1,s.t+dt/(s.phase===1?1.6:1.4))
      const down=s.phase===1?s.t:1-s.t
      p.sitting=ease(Math.max(0,Math.min(1,(down-.2)/.8)))
      const move=ease(Math.min(1,down*1.25))
      p.x=s.x+(spot.x-s.x)*move;p.z=s.z+(spot.z-s.z)*move
      if(s.t>=1){
        if(s.phase===1){s.phase=2;s.t=0;s.until=p.leaving?0:24+rnd(p)*46}
        else{p.rest=undefined;p.sitting=0;p.seat=0;p.dir=-1;p.wait=.4}
      }
    }else{
      s.t+=dt
      if(s.t>=s.until || p.leaving){s.phase=3;s.t=0}
    }
  }
  function accompany(p:Person,dt:number,still:boolean){
    const a=p.guardian!
    p.gone=a.gone
    // Children in San Francisco stand on their own step or curb, easing
    // over each riser like the adults.
    if(p.district){
      const y=ground(p.x,p.z)
      p.y=Math.abs(y-p.y)<.3?p.y+(y-p.y)*(1-Math.exp(-dt/.09)):y
    }else p.y=a.y
    if(still || p.gone){p.speed=p.travel=0;return}
    // Prefer the outside of the path. Fall in behind on tight bends.
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw)
    let best=Infinity,x=p.x,z=p.z
    for(const [side,behind] of [[.72,.06],[.55,.45],[.18,.74],[-.55,.45],[-.72,.06]] as const){
      const u=a.x+c*side+s*behind,v=a.z-s*side+c*behind
      const score=Math.hypot(u-p.x,v-p.z)+(.72-side)*.38
      if(score>=best || gap(u,v)<.32)continue
      if(near(a).some(o=>o!==p && o!==a && !o.gone && Math.hypot(u-o.x,v-o.z)<.54))continue
      best=score;x=u;z=v
    }
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
    const step=Math.min(d,dt*Math.min(2,a.travel+d*3))
    p.travel=p.speed=0
    if(step>.00001){
      const u=p.x+dx*step/d,v=p.z+dz*step/d
      if(gap(u,v)>=.3 && freeOfCarts(p,u,v) && !near(p).some(o=>o!==p && !o.gone && Math.hypot(u-o.x,v-o.z)<.47)){
        p.x=u;p.z=v;p.travel=p.speed=step/dt
      }
    }
    p.yaw=turnToward(p.yaw,p.travel>.1?facing(dx,dz):a.yaw,dt*3.5)
  }
  function idle(p:Person,dt:number,player:Player|null){
    const low=reduced()
    p.headTimer-=dt
    if(p.headTimer<=0){
      if(p.dining){
        p.headTimer=3+1.3*Math.sin(p.phase*.72)
        p.headTarget=Math.sin(p.phase*.81)*(p.dining.solo ? .46 : .16)*(low?.2:1)
      }else{
        p.headTimer=3+rnd(p)*5
        p.headTarget=(rnd(p)-.5)*(low?.4:1.1)
      }
    }
    // Glance at a player who comes close.
    if(player && Math.hypot(player.x-p.x,player.z-p.z)<3){
      const want=Math.atan2(Math.sin(facing(player.x-p.x,player.z-p.z)-p.yaw),Math.cos(facing(player.x-p.x,player.z-p.z)-p.yaw))
      p.headTarget=Math.max(-1,Math.min(1,want))
    }
    p.head+=(p.headTarget-p.head)*(1-Math.exp(-dt*(low?1.2:2.5)))
  }
  // ENG_13. How the player moves, from one step to the next.
  let seen:Player|null=null,going={x:0,z:0,speed:0}
  function follow(player:Player|null,dt:number){
    const x=player && seen?(player.x-seen.x)/dt:0,z=player && seen?(player.z-seen.z)/dt:0,speed=Math.hypot(x,z)
    // Faster than anybody rides is a jump to another place.
    going=speed>.4 && speed<14?{x:x/speed,z:z/speed,speed}:{x:0,z:0,speed:0}
    seen=player && {x:player.x,z:player.z}
  }
  /** As high as the path beside it: not down a kerb, nor up a step. */
  function paved(p:Person,x:number,z:number){
    const q=p.route?routes[p.route]!.at(p.distance):p
    return Math.abs(ground(x,z)-ground(q.x,q.z))<.04
  }
  /** Step out of the way of a player who comes this way, in time and at a walk. */
  function makeRoom(p:Person,player:Player,dt:number){
    // Pairs and pushchairs need more room than there is. They wait, as before.
    if(p.role!=='walk' && p.role!=='browse' || p.rest || p.pushchair || p.guardian || companions.has(p))return
    // Who looks at a window has no other steps than these.
    if(p.role==='browse')p.travel=0
    // Where the two will pass, if both go on as now. Who crosses in front waits instead (walk).
    const hx=-Math.sin(p.yaw)*p.speed,hz=-Math.cos(p.yaw)*p.speed
    const dx=p.x-player.x,dz=p.z-player.z,ahead=dx*going.x+dz*going.z,cross=hz*going.x-hx*going.z
    const closing=going.speed-hx*going.x-hz*going.z,time=closing>.2?ahead/closing:Infinity
    const aside=dz*going.x-dx*going.z,room=PERSONAL+.12-Math.abs(aside)
    let want=0,way=aside<0?-1:1
    if(room>0 && ahead>0 && time<1.1 && Math.abs(cross)<.6){
      // Not onto the road or into a wall: then to the other side, or not quite so far.
      const clear=(side:number,room:number)=>{
        const k=side===way?room:room+2*Math.abs(aside),x=p.x-going.z*side*k,z=p.z+going.x*side*k
        return gap(x,z)>=.3 && paved(p,x,z)
      }
      for(const k of [room,room-.1])if(!want && k>0){
        if(clear(way,k))want=1
        else if(clear(-way,k)){way=-way;want=1}
      }
      want*=Math.min(2.2,1.6*room/Math.max(.1,time))
    }
    p.dodge+=(want-p.dodge)*(1-Math.exp(-dt*9))
    if(p.dodge<.02){p.dodge=0;return}
    const x=p.x-going.z*way*p.dodge*dt,z=p.z+going.x*way*p.dodge*dt
    if(gap(x,z)<.3 || !paved(p,x,z) || !freeOfCarts(p,x,z) || near(p).some(o=>o!==p && !o.gone && Math.hypot(o.x-x,o.z-z)<.5))return
    p.offX+=x-p.x;p.offZ+=z-p.z
    p.x=x;p.z=z;p.travel=Math.max(p.travel,p.dodge)
  }
  // Keep a personal distance by stepping away, only onto clear ground.
  function yieldTo(p:Person,player:Player){
    if(p.role!=='walk' && p.role!=='browse' || p.rest)return
    const dx=p.x-player.x,dz=p.z-player.z,d=Math.hypot(dx,dz)
    if(d>=PERSONAL)return
    // Straight back if clear, otherwise sideways along a wall or shop front.
    const ux=d>1e-6?dx/d:Math.cos(p.yaw),uz=d>1e-6?dz/d:-Math.sin(p.yaw)
    const push=d>1e-6?PERSONAL-d:PERSONAL+.01
    const sideways=Math.sqrt(PERSONAL*PERSONAL-d*d)+.01
    // Down a kerb only where there is no other way.
    away:for(const anywhere of [false,true])for(const [ax,az,k] of [[ux,uz,push],[-uz,ux,sideways],[uz,-ux,sideways]] as const){
      const nx=p.x+ax*k,nz=p.z+az*k
      if(gap(nx,nz)<.3 || !anywhere && !paved(p,nx,nz))continue
      if(!freeOfCarts(p,nx,nz))continue
      const x=p.x,z=p.z
      p.x=nx;p.z=nz
      if(p.pushchair && !spaceAhead(p)){p.x=x;p.z=z;continue}
      if(p.route){
        // Somebody pushed along the path goes on from there, not from where the push began.
        const way=routes[p.route]!,q=way.at(p.distance),far=p.distance+(p.x-x)*q.tx+(p.z-z)*q.tz
        p.distance=way.loop?far:Math.max(0,Math.min(way.total,far))
      }
      break away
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
    // Missions and doors change the blocks between two steps.
    grid.update(blocks)
    everyone=guests.length?[...people,...guests]:people
    gather()
    follow(player,step)
    for(const p of people){
      if(p.gone)continue
      // An upstairs player can share a footprint with an arcade visitor.
      const nearby=player?.y!==undefined && Math.abs(player.y-p.y)>2?null:player
      p.phase+=step
      if(p.talk){
        const y=ground(p.x,p.z)
        p.y=Math.abs(y-p.y)<.3?p.y+(y-p.y)*(1-Math.exp(-step/.09)):y
        continue
      }
      if(p.guardian)accompany(p,step,still)
      else if(p.rest)rest(p,step,still)
      else if(p.role==='walk')walk(p,step,nearby,still)
      else if(p.leaving){
        // Stand, turn away from the seat or shop, then step off and slip out of view.
        p.stand=Math.min(1,p.stand+step/.9)
        if(p.dining && p.leave<.9){
          // Pivot out of the chair toward the aisle, clearing the table's
          // grouped collider before resuming ordinary ground movement.
          const seat=p.dining,sign=Math.sign((lane.shops+lane.rear)/2-seat.z)
          const ease=p.stand*p.stand*(3-2*p.stand)
          p.yaw=seat.yaw+sign*seat.side*Math.PI/2*ease
          p.x=seat.x+Math.sin(seat.table.angle)*sign*.94*ease
          p.z=seat.z+Math.cos(seat.table.angle)*sign*.94*ease
        }
        if(p.stand>=1){
          p.speed+=(1.3-p.speed)*(1-Math.exp(-step*3))
          const nx=p.x-Math.sin(p.yaw)*p.speed*step,nz=p.z-Math.cos(p.yaw)*p.speed*step
          // Nave visitors stay put and slip away once unseen; outdoors only clear ground.
          if(p.y<.2 && gap(nx,nz)>=.3){p.x=nx;p.z=nz}
          else p.speed=0
        }
      }
      if(!still)idle(p,step,nearby)
      if(nearby && Math.abs(nearby.x-p.x)<14 && Math.abs(nearby.z-p.z)<14)makeRoom(p,nearby,step)
      else p.dodge=0
      if(nearby){
        yieldTo(p,nearby)
        if(p.pushchair)for(const d of [.63,.94,1.23])
          yieldTo(p,{x:nearby.x+Math.sin(p.yaw)*d,z:nearby.z+Math.cos(p.yaw)*d})
      }
      if(p.route){
        const y=routes[p.route]!.ground?.(p.x,p.z)??p.y
        // Ease the pelvis over San Francisco steps and kerbs. The shoes take
        // each tread (pose), so the body never jumps a riser in one frame.
        p.y=p.district && Math.abs(y-p.y)<.3?p.y+(y-p.y)*(1-Math.exp(-step/.09)):y
      }
      if(p.leaving && !p.guardian){
        p.leave+=step
        if(p.leave>12 || (p.leave>1.5 && visible && !visible(p)))p.gone=true
      }
    }
    converse(step,player,still)
    holdSeats()
    return true
  }
  /** Send everyone away. Walkers head out along their route, others stand and leave. */
  function evacuate(){
    let n=0
    talks?.evacuate().forEach(giveBack)
    for(const p of people){
      if(p.gone || p.leaving)continue
      p.leaving=true;p.leave=0;n++
      if(p.guardian)continue
      if(p.role==='walk'){
        // Head for the route end farther from the fountain.
        const r=routes[p.route!]!,a=r.at(0),b=r.at(r.total)
        p.dir=Math.hypot(b.x,b.z)>Math.hypot(a.x,a.z)?1:-1
        p.pause=0
      }else if(p.role==='browse')p.yaw+=Math.PI
      if(p.rest && p.rest.phase<3){p.rest.phase=3;p.rest.t=1-p.sitting}
    }
    return n
  }
  /** Return every resident to their starting place, as for a new game. */
  function restore(){
    people.forEach((p,i)=>{
      const s=start[i]!
      Object.assign(p,{...s,gait:createGait()})
      p.rest=undefined;p.curb=undefined;p.talk=undefined
    })
    talks?.restore()
    tempo=1
    holdSeats()
  }
  /**
   * Crossing interface for ART_19 vehicles. crossing(id) reports who is on
   * the carriageway and who waits at a curb. hold(id,true) keeps residents
   * at the curb approaches; anyone already crossing finishes. Approach
   * points and the conflict area are in CROSSINGS (src/sanFrancisco/walkers.ts).
   */
  const crossings={
    list:district?CROSSINGS:[],
    state(id:string){
      const c=CROSSINGS.find(c=>c.id===id)
      if(!c || !district)return undefined
      return crossingState(c,people,held.has(id))
    },
    hold(id:string,on:boolean){
      if(!CROSSINGS.some(c=>c.id===id))return
      if(on)held.add(id)
      else held.delete(id)
    },
  }
  holdSeats()
  return {people,places,guests,update,evacuate,restore,get cleared(){return people.every(p=>p.gone)},routes,blocks,crossings,
    /** Conversations under way. */
    get talking(){return talks?.active??[]}}
}

// ---------- Rendering ----------

// Each resident is one skinned mesh with two draw calls: the face atlas
// (head and eyes) and the clothing atlas (skin, clothes, shoes, hat, hair).
// The skeleton keeps the ART_10 joints, placed at the MakeHuman joints of
// that resident's body, so the shared gait and seated poses still drive it.
// Bodies are built at 1.75 m and scaled to the resident's stature.

type Limb={s:number,thigh:Bone,shin:Bone,foot:Bone,arm:Bone,elbow:Bone,forearm:number}
/**
 * Seated hand contact, measured on one dressed body (ART_33). seat is a point
 * on top of the clothed thigh in thigh space; palm is where the resting hand
 * touches it, in forearm space with the forearm turned palm down.
 */
type Lap={seat:Vector3,palm:Vector3,twist:Quaternion}
interface Rig{lap?:[Lap,Lap],hang?:[number,number],root:Bone,hips:Bone,chest:Bone,head:Bone,bones:Bone[],limbs:Limb[],leg:{thigh:number,shin:number,ankle:number}}
const DOWN=new Vector3(0,-1,0)

/** Bones at the joints of one body, oriented along its rest limbs. */
export function rigFor(body:Float32Array):Rig{
  const J=(name:keyof M.Manifest['joints'])=>M.joint(body,name)
  const byName=Object.fromEntries(M.BONES.map(n=>[n,new Bone()])) as Record<string,Bone>
  for(const [n,b] of Object.entries(byName))b.name=n
  const root=byName.root!,hips=byName.hips!,chest=byName.chest!,head=byName.head!
  const pelvis=J('hipL').add(J('hipR')).multiplyScalar(.5),waist=J('waist'),neck=J('neck')
  root.add(hips);hips.position.copy(pelvis)
  hips.add(chest);chest.position.copy(waist).sub(pelvis)
  chest.add(head);head.position.copy(neck).sub(waist)
  const along=(a:Vector3,b:Vector3)=>new Quaternion().setFromUnitVectors(DOWN,b.clone().sub(a).normalize())
  const limbs=(['L','R'] as const).map(side=>{
    const thigh=byName['thigh'+side]!,shin=byName['shin'+side]!,foot=byName['foot'+side]!,arm=byName['arm'+side]!,elbow=byName['elbow'+side]!
    const hip=J(`hip${side}`),knee=J(`knee${side}`),ankle=J(`ankle${side}`)
    const shoulder=J(`shoulder${side}`),elbowAt=J(`elbow${side}`),wrist=J(`wrist${side}`)
    hips.add(thigh);thigh.position.copy(hip).sub(pelvis)
    thigh.add(shin);shin.position.set(0,-hip.distanceTo(knee),0)
    shin.add(foot);foot.position.set(0,-knee.distanceTo(ankle),0)
    chest.add(arm);arm.position.copy(shoulder).sub(waist)
    arm.add(elbow);elbow.position.set(0,-shoulder.distanceTo(elbowAt),0)
    // Rest orientations: each limb's -Y runs along the body's own limb.
    const qThigh=along(hip,knee),qShin=along(knee,ankle),qArm=along(shoulder,elbowAt),qFore=along(elbowAt,wrist)
    thigh.quaternion.copy(qThigh)
    shin.quaternion.copy(qThigh.clone().invert().multiply(qShin))
    foot.quaternion.copy(qShin.clone().invert())
    arm.quaternion.copy(qArm)
    elbow.quaternion.copy(qArm.clone().invert().multiply(qFore))
    return {s:Math.sign(hip.x-pelvis.x)||(side==='L'?-1:1),thigh,shin,foot,arm,elbow,forearm:elbowAt.distanceTo(wrist)+.064,len:[hip.distanceTo(knee),knee.distanceTo(ankle),ankle.y]}
  })
  root.updateMatrixWorld(true)
  const [thigh,shin,ankle]=limbs[0]!.len.map((v,i)=>(v+limbs[1]!.len[i]!)/2) as [number,number,number]
  // Limbs in the order the gait reports feet: left foot first, at -X.
  limbs.sort((a,b)=>a.s-b.s)
  return {root,hips,chest,head,bones:M.BONES.map(n=>byName[n]!),limbs,leg:{thigh,shin,ankle}}
}

/** Forearm turn that brings an inward palm down, and the elbow's outward swing. */
const PALM_DOWN=1,ELBOW_OUT=.22
/** Forward angles of the bench pose. */
const SEATED={thigh:Math.PI/2-.05,chest:-.08}
const UP_Y=new Vector3(0,1,0)
/**
 * Where each hand rests on the lap, from the dressed rest geometry. Clothes,
 * build and arm length all differ, so the contact is measured, not assumed.
 * Runs once per resident while loading, from the rest pose, so that sitting
 * down costs nothing and the result never depends on the moment.
 */
function lapFor(rig:Rig,geometry:BufferGeometry):[Lap,Lap]{
  const position=geometry.getAttribute('position').array,index=geometry.getAttribute('skinIndex').array,weight=geometry.getAttribute('skinWeight').array
  /** The vertices that mostly follow one bone, by index, in its own space. */
  function part(bone:Bone){
    const b=rig.bones.indexOf(bone),out=new Map<number,Vector3>(),inverse=bone.matrixWorld.clone().invert()
    for(let i=0,k=0;k<index.length;i++,k+=4){
      let w=0,all=0
      for(let c=k;c<k+4;c++){all+=weight[c]!;if(index[c]===b)w+=weight[c]!}
      if(w>.5*all)out.set(i,new Vector3().fromArray(position,i*3).applyMatrix4(inverse))
    }
    return out
  }
  return rig.limbs.map((limb,j)=>{
    const {s,thigh,elbow,forearm}=limb,at=rig.leg.thigh*(s<0 ? .82:.77),CELL=.012
    // The front of a hanging thigh (-Z) is its top when seated. Keep the
    // highest cloth or skin in each cell of a grid along and across it,
    // sampled inside triangles because trousers have few vertices.
    const top=new Map<number,number>(),cell=(x:number,y:number)=>Math.round(x/CELL)*1000+Math.round(y/CELL)
    const leg=part(thigh),tri=geometry.getIndex()!.array,N=5
    for(let f=0;f<tri.length;f+=3){
      const a=leg.get(tri[f]!),b=a && leg.get(tri[f+1]!),c=b && leg.get(tri[f+2]!)
      if(!a || !b || !c || Math.min(a.z,b.z,c.z)>0)continue
      for(let u=0;u<=N;u++)for(let v=0;v<=N-u;v++){
        const i=u/N,k=v/N,l=1-i-k,key=cell(a.x*i+b.x*k+c.x*l,a.y*i+b.y*k+c.y*l)
        top.set(key,Math.max(top.get(key)??-1,-(a.z*i+b.z*k+c.z*l)))
      }
    }
    const twist=new Quaternion().setFromAxisAngle(UP_Y,s*PALM_DOWN)
    const hand=[...part(elbow).values()].filter(p=>p.y<-(forearm-.064)-.03)
    const turned=hand.map(p=>p.clone().applyQuaternion(twist)),tip=Math.min(...turned.map(p=>p.y))
    // With the palm down the forearm's +Z faces the lap. Aim with the fingers.
    const palm=new Vector3(0,tip+.05,Math.max(...turned.filter(p=>p.y<tip+.09).map(p=>p.z)))
    const lap:Lap={seat:new Vector3(s*.012,-at,-.08),palm,twist}
    // Pose this arm over the seated thigh and close the gap that remains.
    const arm=limb.arm.quaternion.clone(),fore=elbow.quaternion.clone(),hang=thigh.quaternion.clone(),chest=rig.chest.rotation.clone()
    thigh.rotation.set(SEATED.thigh,0,s*-.06);rig.chest.rotation.set(SEATED.chest,0,0)
    const m=new Matrix4(),q=new Vector3()
    for(let pass=0;pass<3;pass++){
      restHand(rig,lap,j,1)
      for(const b of [rig.chest,limb.arm,elbow,thigh])b.updateMatrix()
      m.copy(thigh.matrix).invert().multiply(rig.chest.matrix).multiply(limb.arm.matrix).multiply(elbow.matrix)
      let gap=Infinity
      for(const p of hand){
        q.copy(p).applyMatrix4(m)
        const under=top.get(cell(q.x,q.y))
        if(under!==undefined)gap=Math.min(gap,-q.z-under)
      }
      if(gap<Infinity)lap.seat.z+=gap-.001
    }
    limb.arm.quaternion.copy(arm);elbow.quaternion.copy(fore);thigh.quaternion.copy(hang);rig.chest.rotation.copy(chest)
    return lap
  }) as [Lap,Lap]
}
const _seat=new Vector3(),_reach=new Vector3(),_chest=new Matrix4(),_swing=new Quaternion(),_lap=new Quaternion(),_bent=new Quaternion()
const X_AXIS=new Vector3(1,0,0)
/** Turn one arm toward its resting place on the lap, by weight from 0 to 1. */
function restHand(rig:Rig,{seat,palm,twist}:Lap,j:number,amount:number){
  const {s,thigh,arm,elbow}=rig.limbs[j]!
  // Hips space to chest space, then measured from the shoulder.
  rig.chest.updateMatrix()
  _seat.copy(seat).applyQuaternion(thigh.quaternion).add(thigh.position).applyMatrix4(_chest.copy(rig.chest.matrix).invert()).sub(arm.position)
  // The palm sits off the forearm's axis, so bend for the elbow-to-palm line.
  const upper=-elbow.position.y,line=Math.hypot(palm.y,palm.z),offset=Math.atan2(palm.z,-palm.y)
  const far=Math.min(upper+line-1e-4,Math.max(Math.abs(upper-line)+1e-4,_seat.length()))
  const bend=offset+Math.acos(Math.max(-1,Math.min(1,(far*far-upper*upper-line*line)/(2*upper*line))))
  _bent.setFromAxisAngle(X_AXIS,bend)
  _reach.copy(palm).applyQuaternion(_bent);_reach.y-=upper
  _seat.normalize()
  _lap.setFromUnitVectors(_reach.normalize(),_seat)
  // Swing the elbow a little away from the ribs about the shoulder-to-hand line.
  _lap.premultiply(_swing.setFromAxisAngle(_seat,-s*ELBOW_OUT))
  arm.quaternion.slerp(_lap,amount)
  elbow.quaternion.slerp(_bent.multiply(twist),amount)
}

// Hidden pages draw no frames, so do not wait for one there.
const nextFrame=()=>new Promise<void>(resolve=>{
  const timer=setTimeout(resolve,100)
  requestAnimationFrame(()=>{clearTimeout(timer);resolve()})
})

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
const linear=(c:number)=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
const rgb=(hex:number)=>[hex>>16&255,hex>>8&255,hex&255].map(v=>linear(v/255))

/** Vertex tints for a look: colours over the baked mean of each region, in linear light. */
function tints(look:Look):M.Tints{
  const skinMean=M.SKIN_COLOUR.map(linear)
  const skin=rgb(look.skin).map((c,i)=>c/skinMean[i]!)
  return {top:rgb(look.top),bottom:rgb(look.bottom),hair:rgb(look.hairColour),skin}
}

/** Geometry for a look on its own body. */
export function residentMesh(data:M.Data,look:Look){
  const body=M.bodyPositions(data,look.shape)
  M.sculptFace(body,look.features,look.shape.weight)
  const rig=rigFor(body)
  const geometry=M.residentGeometry(data,body,{style:look.style,outfit:look.outfit,shoes:look.shoes,hat:look.hat,hair:look.hair},tints(look),M.faceTile(look.face))
  rig.lap=lapFor(rig,geometry)
  const extra=layer(look)
  if(extra){
    extra.position.copy(rig.head.position)
    rig.chest.add(extra)
    geometry.addEventListener('dispose',()=>{extra.geometry.dispose();extra.material.dispose()})
  }
  return {rig,geometry}
}

export interface Options{
  /** Leave time for the game while people arrive, nearest first. */
  paced?:()=>boolean,
  market?:boolean,west?:boolean,seed?:number,reduced?:()=>boolean,
  /** Street conversations. On unless false. */
  talk?:boolean,
  /** Borrow parsed bodies once the first mesh can lend its atlas materials. */
  onShared?:(data:M.Data|undefined)=>void
  /** Baked body data. Without it the browser fetches residents.bin. */
  data?:M.Data
  onLoad?:(status:'ready'|'failed')=>void
  /** CORE_38. Only people within `make` metres of the camera have a body, and lose it past `drop`. Without it everybody keeps one. */
  keep?:{make:number,drop:number}
  /** Called just before the shapes of a person are given back. */
  onDrop?:(geometry:BufferGeometry)=>void}

/**
 * Residents: two draw calls each (face and clothing atlases), skinned to
 * the ART_10 skeleton. None cast into the static shadow maps; soft blob
 * shadows ground them.
 */
export function pedestrians(options:Options={}){
  const sim=crowdSimulation({...options,talk:options.talk??true})
  const n=sim.people.length
  const root=new Group()
  root.name='Residentes'
  const materials=[
    new MeshStandardMaterial({color:0xffffff,roughness:.77,metalness:0}),
    new MeshStandardMaterial({color:0xffffff,roughness:.86,metalness:0,vertexColors:true,side:DoubleSide,alphaTest:.3}),
  ]
  refineMaterials(materials)
  const wear=castWardrobe(sim.people.map(p=>p.look))
  const map=shadowTexture()
  const shadow=new InstancedMesh(new CircleGeometry(.42,16).rotateX(-Math.PI/2),
    new MeshBasicMaterial({color:0x000000,transparent:true,opacity:map?1:.22,depthWrite:false,...(map?{map}:{})}),n>240?Math.max(n,1001):n)
  // Three r180 puts up to 1000 copies in one uniform block, and WebGL 2 may allow only 256. Room for 1001 makes them attributes (ENV_86).
  shadow.count=n
  shadow.name='shadows'
  shadow.frustumCulled=false
  shadow.renderOrder=1
  root.add(shadow)
  const rigs:(Rig|undefined)[]=new Array(n)
  const carts=new Map<number,ReturnType<typeof stroller>>()
  const meshes:(SkinnedMesh|undefined)[]=new Array(n)
  // Start every walker at a different point of the stride.
  const warm=seeded(31)
  for(const p of sim.people)if(p.role==='walk'){
    const k=p.look.height/1.75,steps=Math.floor(warm()*90)
    for(let i=0;i<steps;i++)p.gait.update(1/60,p.cruise/k,false,false,0)
  }
  const hidden=new Matrix4().makeScale(0,0,0),m=new Matrix4(),o=new Object3D()
  // Off-screen residents keep their stride clock but skip the skeleton.
  // A tour view that reveals one poses it before it is drawn.
  const stale:boolean[]=new Array(n).fill(false)
  // Shoes in San Francisco take each tread, kerb and ramp within 40 m.
  const surface=groundSampler(),eye=new Vector3(),spot=new Vector3(),lifts=[0,0],pitches=[0,0]
  let watched=false
  const mix=(a:number,b:number,t:number)=>a+(b-a)*t
  let still=false,settled=0
  /** Body language of those who are talking or have just stopped. */
  const talkers=new Map<number,ReturnType<typeof createTalker>>()
  const support=(x:number,z:number,dirX:number,dirZ:number,y:number)=>footSupport(surface,x,z,dirX,dirZ,y)
  // Three r180 never lets go of a mesh that was drawn with a shared material.
  // So the meshes and their bone buffers are used again for the next person.
  // CORE_41. Three also keeps the vertex format of the first drawing. Read with the wrong one,
  // the colours of a person shine like a lamp, so a mesh only goes to somebody with the same format.
  const spare=new Map<string,SkinnedMesh[]>()
  const format=(g:BufferGeometry)=>Object.keys(g.attributes).sort().map(name=>{const a=g.getAttribute(name) as BufferAttribute;return name+a.array.constructor.name+a.itemSize+a.normalized}).join()
  function add(i:number,data:M.Data){
    const {rig,geometry}=residentMesh(data,wear.look(i))
    wear.finish(i,geometry)
    compactGeometry(geometry)
    const used=spare.get(format(geometry))?.pop()
    const mesh=used??new SkinnedMesh(geometry,materials)
    mesh.name='resident'
    mesh.frustumCulled=false
    mesh.castShadow=false
    mesh.receiveShadow=true
    mesh.add(rig.root)
    if(used){
      used.geometry=geometry
      used.skeleton.bones=rig.bones
      used.skeleton.boneInverses=[]
      used.skeleton.calculateInverses()
    }else mesh.bind(new Skeleton(rig.bones),new Matrix4())
    const p=sim.people[i]!
    if(p.pushchair){
      const cart=stroller(p.look.height,p.pushchair)
      carts.set(i,cart)
      mesh.add(cart.frame)
    }
    rigs[i]=rig;meshes[i]=mesh
    root.add(mesh)
    pose(sim.people[i]!,i,0)
  }
  function drop(i:number){
    const mesh=meshes[i]!,kind=format(mesh.geometry)
    root.remove(mesh)
    options.onDrop?.(mesh.geometry)
    mesh.geometry.dispose()
    carts.get(i)?.dispose()
    carts.delete(i);talkers.delete(i)
    mesh.clear()
    // Do not hold on to the arrays while the mesh waits.
    mesh.geometry=nobody
    rigs[i]=meshes[i]=undefined
    if(!spare.has(kind))spare.set(kind,[])
    spare.get(kind)!.push(mesh)
  }
  const nobody=new BufferGeometry()
  let stock:M.Data|undefined
  const away=(i:number)=>{const p=sim.people[i]!;return eye.distanceTo(spot.set(p.x,p.y,p.z))}
  /** The nearest person who should have a body and has none. */
  function missing(){
    let best=-1,least=options.keep?.make??Infinity
    for(let i=0;i<n;i++){
      if(meshes[i]||sim.people[i]!.gone)continue
      const d=away(i)
      if(d<least){least=d;best=i}
    }
    return {i:best,d:least}
  }
  let rest=0
  /** One body in a frame, and then as long a pause as it took. After a jump, those in view come faster. */
  function follow(){
    if(!stock||!options.keep)return false
    for(let i=0;i<n;i++)if(meshes[i]&&away(i)>options.keep.drop)drop(i)
    const began=performance.now()
    if(began<rest)return false
    let changed=false
    for(;;){
      const {i,d}=missing()
      if(i<0)break
      add(i,stock)
      write(i,sim.people[i]!,view)
      changed=true
      const now=performance.now()
      if(d>options.keep.make*.8||now-began>10){rest=options.paced?.()?now+now-began:0;break}
    }
    if(changed)shadow.instanceMatrix.needsUpdate=true
    return changed
  }
  function pose(p:typeof sim.people[number],i:number,dt:number,skip=false){
    const rig=rigs[i]
    const l=p.look,k=l.height/1.75,low=options.reduced?.()??false
    const seated=(p.role==='sit' || p.role==='pray')?1-p.stand:p.sitting
    const walking=p.role==='walk' || (p.leaving && p.stand>=1)
    const speed=p.role==='walk'?p.travel:p.speed
    const body=p.gait.update(dt,walking?speed/k:0,false,low,0)
    if(!rig)return
    if(skip){stale[i]=true;talkers.get(i)?.skip();return}
    stale[i]=false
    lifts[0]=lifts[1]=pitches[0]=pitches[1]=0
    if(p.district && seated<1 && !p.pushchair && (!watched || eye.distanceToSquared(spot.set(p.x,p.y,p.z))<1600)){
      const cy=Math.cos(p.yaw),sy=Math.sin(p.yaw)
      rig.limbs.forEach(({s},j)=>{
        const z=body.feet[j]!.z*k
        const here=footSupport(surface,p.x+s*.081*k*cy+z*sy,p.z-s*.081*k*sy+z*cy,-sy,-cy,p.y)
        lifts[j]=here.offset/k*(1-seated);pitches[j]=here.pitch*(1-seated)
      })
    }
    const leg=rig.leg,reachMax=leg.thigh+leg.shin
    rig.root.position.set(p.x,p.y,p.z)
    rig.root.rotation.set(0,p.yaw,0)
    rig.root.scale.setScalar(k)
    const breath=still?0:Math.sin(p.phase*TAU*.23)*(low?.004:.009)
    const stride=body.feet[0]!.z-body.feet[1]!.z
    const transfer=body.feet[0]!.lift-body.feet[1]!.lift
    const weight=walking && !still?Math.min(1,speed)*(low?.32:1):0
    const sway=weight*transfer*.27
    rig.hips.rotation.set(0,-stride*.083*weight,0)
    const shift=walking || still?0:Math.sin(p.phase*p.sway*TAU)*(low?.008:.02)
    // Standing or walking: the gait drives hips, chest and legs as for the protagonist.
    // Seated hips rest just above the seat top, measured from the floor.
    // A relaxed walk uses a straighter support leg. Limit the lift by
    // the reach of both legs so the planted sole stays on the pavement.
    let standY=body.height*reachMax/.87+.033*Math.min(1,speed)
    body.feet.forEach((foot,j)=>{
      const reach=Math.sqrt(Math.max(0,(reachMax*.999)**2-foot.z**2))
      standY=Math.min(standY,leg.ankle+foot.lift+lifts[j]!+reach)
    })
    const sitY=(p.seat-p.y+.05)/k
    rig.hips.position.set(shift*(1-seated)+sway,mix(standY,sitY,seated),0)
    // Alternate a small hand gesture with a listening nod. The solo guest
    // looks down at breakfast and back up the lane. Keep tour poses static.
    const diner=p.dining
    const activity=diner && !still && !p.leaving?(low?.16:1):0
    const beat=diner?(p.phase-diner.side*.85)*(.72+.06*Math.sin(diner.table.x)):0
    const turn=diner?Math.sin(beat)*diner.side:0
    const gesture=activity*Math.max(0,turn)**3
    const nod=activity*Math.max(0,-turn)**2*(diner?.solo ? .29 : .09*(1+Math.sin(4*beat)))
    const bow=p.role==='pray'?.35:0
    rig.chest.rotation.set(mix(body.lean,(diner ? .075 : SEATED.chest)-bow*.4+gesture*.042,seated)+breath,body.twist*(1-seated)-rig.hips.rotation.y,body.roll*(1-seated)+shift*.6-sway*.68)
    rig.chest.scale.set(1,1+breath*.6,1+breath)
    rig.head.rotation.set(-body.lean*.78+bow*.9*seated-nod,-body.twist*.8+p.head,0)
    const cart=carts.get(i)
    if(cart){
      cart.update(p)
      rig.hips.rotation.y=0
      rig.chest.rotation.set(.045,0,0)
      rig.chest.updateWorldMatrix(true,false)
    }
    for(const [j,{s,thigh,shin,foot,arm,elbow,forearm}] of rig.limbs.entries()){
      const f=body.feet[j]!
      const down=rig.hips.position.y-leg.ankle-f.lift-lifts[j]!,z=f.z
      const bend=Math.acos(Math.max(-1,Math.min(1,(down*down+z*z-leg.thigh**2-leg.shin**2)/(2*leg.thigh*leg.shin))))
      const hip=Math.atan2(-z,down)+Math.atan2(leg.shin*Math.sin(bend),leg.thigh+leg.shin*Math.cos(bend))
      // Seated: thighs forward, shins down, feet a little apart.
      thigh.rotation.set(mix(hip,SEATED.thigh,seated),0,mix(0,s*-.06,seated))
      shin.rotation.set(mix(-bend,-Math.PI/2+.12,seated),0,0)
      foot.rotation.set(mix(-hip+bend+f.pitch+pitches[j]!,-.07,seated),0,0)
      const pray=p.role==='pray'
      // Positive X swings a limb forward. Seated hands rest on the thighs; prayer joins them in front.
      // Arms hang clear of the hips: wider for heavier builds.
      const clear=.06+.1*Math.max(0,l.shape.weight-.4)
      if(cart){
        // Two-link reach in chest space so the wrists stay on the handle.
        const hand=new Vector3(arm.position.x,1.75*.635,-grip/k)
        hand.applyMatrix4(rig.root.matrixWorld)
        rig.chest.worldToLocal(hand).sub(arm.position)
        const upper=-elbow.position.y
        const bend=Math.acos(Math.max(-1,Math.min(1,(hand.y**2+hand.z**2-upper**2-forearm**2)/(2*upper*forearm))))
        arm.rotation.set(Math.atan2(-hand.z,-hand.y)-Math.atan2(forearm*Math.sin(bend),upper+forearm*Math.cos(bend)),0,0)
        elbow.rotation.set(bend,0,0)
        continue
      }
      if(diner && s===diner.side){
        // Forearm resting just above the near edge of the table.
        const lift=gesture
        arm.rotation.set(mix(f.arm,.25+.09*lift,seated),0,s*mix(body.spread+clear,.12,seated))
        elbow.rotation.set(mix(f.elbow,1.49+.48*lift,seated),0,-s*(.16+.1*lift))
        continue
      }
      arm.rotation.set(mix(f.arm*(.85+.14*Math.sin(l.height*41)),pray?.75:.42,seated),0,s*mix(body.spread+clear,pray?-.12:.1,seated))
      elbow.rotation.set(mix(f.elbow,pray?1.45:.95,seated),0,mix(-s*.12,pray?s*.5:0,seated))
      // Settle the hand onto the thigh during the last half of sitting down.
      if(rig.lap && !pray && seated>.4){
        const t=Math.min(1,(seated-.4)/.6)
        restHand(rig,rig.lap[j]!,j,t*t*(3-2*t))
      }
    }
    if(p.talk && !talkers.has(i))talkers.set(i,createTalker(p,rig.hang??=hang(rig,rig.bones,meshes[i]!.geometry)))
    const talker=talkers.get(i)
    if(talker && !talker.apply(rig,{dt,low,still,feet:body.feet,support}))talkers.delete(i)
    rig.root.updateMatrixWorld(true)
  }
  function write(i:number,p:typeof sim.people[number],visible:(p:Person)=>boolean){
    const mesh=meshes[i]
    const shown=!p.gone && visible(p)
    if(mesh)mesh.visible=shown
    o.position.set(p.x,p.y+.004,p.z)
    o.rotation.set(0,0,0)
    o.scale.setScalar(p.gone?0:p.look.height/1.75)
    o.updateMatrix()
    shadow.setMatrixAt(i,!mesh || p.gone?hidden:m.copy(o.matrix))
    return shown
  }
  let view:(p:Person)=>boolean=()=>true
  function draw(dt:number){
    sim.people.forEach((p,i)=>pose(p,i,dt,!write(i,p,view)))
    shadow.instanceMatrix.needsUpdate=true
  }
  let ready=false
  const controller=new AbortController()
  const {signal}=controller
  function complete(){
    draw(0)
    ready=true
    options.onLoad?.('ready')
  }
  async function loadAtlas(url:string,material:MeshStandardMaterial){
    const t=await atlas(url,signal)
    if(signal.aborted){t.dispose();return}
    material.map=t
  }
  async function start(){
    try{
      // No mesh should enter a capture with a missing face or clothing map.
      const [data]=await Promise.all([
        fetch(M.DATA_URL,{signal}).then(async response=>{
          if(!response.ok)throw new Error('residents.bin HTTP '+response.status)
          return M.parse(await response.arrayBuffer())
        }),
        loadAtlas(M.FACES_URL,materials[0]!),
        loadAtlas(M.CLOTHES_URL,materials[1]!),
      ])
      // On phones the nearest people come first, and the game gets as much time
      // as each short batch took, or it stutters until the last one stands
      // there. Elsewhere the order is fixed, so that captures repeat exactly.
      const paced=options.paced?.()??false
      const waiting=Array.from({length:n},(_,i)=>i)
      let began=performance.now()
      let shared=false
      if(options.keep){
        // The game may wait for one body before its first frame, and only that
        // frame tells where the player is.
        add(0,data)
        options.onShared?.(data)
        shared=true
        while(!watched&&!signal.aborted)await nextFrame()
      }
      while(waiting.length){
        const spent=performance.now()-began
        if(!paced && waiting.length<n)await new Promise(resolve=>setTimeout(resolve,0))
        if(paced && spent>6){
          const until=performance.now()+spent
          do await nextFrame()
          while(performance.now()<until)
          began=performance.now()
        }
        if(signal.aborted)return
        let next=0
        if(paced && watched && waiting.length<n)for(let k=1;k<waiting.length;k++)if(away(waiting[k]!)<away(waiting[next]!))next=k
        let i=waiting.splice(next,1)[0]!
        if(options.keep){
          i=missing().i
          if(i<0)break
        }
        add(i,data)
        if(!shared)options.onShared?.(data)
        shared=true
        write(i,sim.people[i]!,view)
        shadow.instanceMatrix.needsUpdate=true
      }
      stock=data
      complete()
    }catch(error){
      if(signal.aborted)return
      options.onShared?.(undefined)
      options.onLoad?.('failed')
      console.warn('Residentes:',error)
    }
  }
  if(options.data){
    if(options.keep)stock=options.data
    else for(let i=0;i<n;i++)add(i,options.data)
    options.onShared?.(options.data)
    complete()
  }else if(typeof document!=='undefined'){
    if(document.readyState==='complete')void start()
    else addEventListener('load',start,{once:true,signal})
  }
  draw(0)
  const frustum=new Frustum(),projection=new Matrix4(),point=new Vector3(),sphere=new Sphere()
  return {
    root,
    people:sim.people,
    /** Who sits where, shared by the crowd and any other resident. */
    places:sim.places,
    /** Others the crowd walks round. The owner keeps their position current. */
    guests:sim.guests,
    blocks:sim.blocks,
    rigs,
    meshes,
    /** Face and clothing. They stay while people come and go. */
    materials,
    get ready(){return ready},
    evacuate:sim.evacuate,
    /** San Francisco crossing occupancy and holds for ART_19 (see crowdSimulation). */
    crossings:sim.crossings,
    restore(){sim.restore();talkers.clear();draw(0)},
    /** Conversations under way, for tests and review. */
    get talking(){return sim.talking},
    get cleared(){return sim.cleared},
    /** Advance and redraw. The camera hides leaving residents only once out of view. */
    update(dt:number,player:Player|null,camera?:PerspectiveCamera){
      let visible
      if(camera){
        projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        frustum.setFromProjectionMatrix(projection)
        visible=(p:Person)=>frustum.containsPoint(point.set(p.x,p.y+1,p.z)) && camera.position.distanceTo(point)<70
        // Draw residents whose body is in view, out to 90 m. The straight
        // San Francisco blocks keep people in sight to 110 m.
        view=(p:Person)=>camera.position.distanceTo(point.set(p.x,p.y+1,p.z))<(p.district?110:90) &&
          frustum.intersectsSphere(sphere.set(point,1.2))
        eye.copy(camera.position);watched=true
      }
      const arrived=follow()
      // Without a walking player (the guided tour) residents settle into a
      // standing or seated pose within 1.5 s and then hold it, so tour views
      // repeat exactly. Evacuation always runs to completion.
      still=!player && !sim.people.some(p=>p.leaving && !p.gone)
      settled=still?settled+Math.max(dt,0):0
      if(still && settled>1.5){
        // Views change during the tour; visibility follows the camera.
        sim.people.forEach((p,i)=>{
          const mesh=meshes[i]
          if(!mesh)return
          mesh.visible=!p.gone && view(p)
          if(mesh.visible && stale[i])pose(p,i,0)
        })
        return arrived
      }
      const moving=sim.update(dt,player,visible,still)
      if(moving)draw(Math.min(Math.max(dt,0),.1))
      return moving||arrived
    },
    dispose(){
      controller.abort()
      root.removeFromParent()
      for(const mesh of meshes)mesh?.geometry.dispose()
      for(const cart of carts.values())cart.dispose()
      shadow.geometry.dispose()
      for(const mat of materials){mat.map?.dispose();mat.dispose()}
      disposeWardrobe()
      map?.dispose()
      ;(shadow.material as MeshBasicMaterial).dispose()
      shadow.dispose()
      for(const mesh of [...meshes,...[...spare.values()].flat()])mesh?.skeleton.dispose()
    },
  }
}
