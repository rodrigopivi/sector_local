import type {Route} from '../pedestrians'
import {groundSampler} from '../traversal'
import {atriumEdge,district,gardenLevel} from './contracts'
import type {CrossName,Rect} from './layout'
import {districtNavigation} from './route'

// Residents of Calle San Francisco, the church forecourt and the park (ART_18).
// Metres in the plaza frame, Y up. Each route ends at a junction shared with
// other routes, so the crowd's existing junction choice strings them into
// walks of any length in both directions. Nothing spawns: everyone exists
// from the first frame and the plaza crowd keeps its own random stream.

type XZ=readonly [number,number]
export type Lane='left'|'centre'|'right'
const {crossings,section,church}=district
const [moral,ugarte,zela]=crossings as [typeof crossings[number],typeof crossings[number],typeof crossings[number]]
const sample=groundSampler()
/** The surface the player stands on, shared with traversal and the shoes. */
export const ground=(x:number,z:number)=>sample({x,z})??gardenLevel
const facing=(dx:number,dz:number)=>Math.atan2(-dx,-dz)

/**
 * Lane centres facing the church: both sidewalks and the pedestrian cobbles
 * between the planters. The left lane centres on the walk inside the lamp
 * poles, whose outer face stands 0.57 m from the curb.
 */
export function laneX(lane:Lane,z:number){
  const [a,b,c,d]=section(z).edges
  return lane==='left'?(a+b-.57)/2:lane==='right'?(c+d)/2:(b+c)/2
}
const lanes=['left','centre','right'] as const
const north=-128.5
// Waiting spots sit 0.6 m short of each cross-street curb.
const near=(c:typeof moral)=>c.road.z1+.6
const far=(c:typeof moral)=>c.road.z0-.6
const at=(lane:Lane,z:number):XZ=>[laneX(lane,z),z]
const zone=(z:number)=>crossings.some(c=>z<=c.zone.z1+6 && z>=c.zone.z0-6)

// Look into an open shop window on a sidewalk, never at a closed door or a
// blank wall (ENV_46), and never at a corner. Stop only abreast of the glass.
const displays=districtNavigation().displays??[]
const windows=(lane:Lane)=>lane==='centre'?undefined:(x:number,z:number)=>{
  if(zone(z) || z>north-4)return
  const side=lane==='left'?-1:1
  const shop=displays.find(d=>Math.sign(d.x-x)===side && Math.abs(d.nz)<.3 &&
    Math.abs(d.z-z)<d.w/2-.1 && Math.abs(d.x-x)<4)
  return shop?facing(-shop.nx,-shop.nz):undefined
}
const portal=church.portal
const toPortal=(x:number,z:number)=>facing(portal.x-x,portal.z-z)
const beds=[15,34].flatMap(x=>[-449,-462,-475].map(z=>[x,z] as const))
const toBed=(x:number,z:number)=>{
  let best=beds[0]!,d=Infinity
  for(const b of beds){const e=Math.hypot(b[0]-x,b[1]-z);if(e<d){d=e;best=b}}
  return d<9?facing(best[0]-x,best[1]-z):undefined
}

/** Seat positions on the six park benches, two per bench, as for the plaza benches. */
export const BENCH_SPOTS=Object.freeze(districtNavigation().seats!.flatMap((s,bench)=>[-.5,.5].map(u=>{
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw)
  // A sitter faces the bench's local +Z: (sin yaw, cos yaw).
  return {bench,x:s.x+c*u+n*.02,z:s.z-n*u+c*.02,yaw:s.yaw+Math.PI,floor:ground(s.x+n*.75,s.z+c*.75),seat:s.y,
    approach:[s.x+c*u+n*.75,s.z-n*u+c*.75] as XZ}
})))
// Walkers may sit on these spots. The middle eastern bench faces the basin
// with too little room for an approach, so it and one western bench keep
// their resident sitters.
const VISITS=[0,3,7,11]
export const BENCH_SITTERS=Object.freeze([8,4,5])

export interface DistrictRoute extends Route{
  /** No stair riser or raised kerb anywhere on the route: strollers may use it. */
  readonly stepFree:boolean
  /** False where a stroller has no room to turn at a dead end. */
  readonly pram?:boolean
  /** Crossing id when the route runs across a cross-street carriageway. */
  readonly crossing?:string
  /** Bench spot reached at the end of the route. */
  readonly seat?:number
  readonly weight?:number
  /** Where to face during a pause at a point, if anywhere. */
  readonly look?:(x:number,z:number)=>number|undefined
}
const routes:Record<string,DistrictRoute>={}
function add(id:string,points:XZ[],{stepFree=false,maxSide=.9,...rest}:Partial<DistrictRoute>={}){
  routes[id]={points,loop:false,y:gardenLevel,ground,district:true,stepFree,maxSide,...rest}
}
function run(lane:Lane,from:number,to:number){
  const pts:XZ[]=[at(lane,from)]
  for(let z=Math.ceil(from/2.5)*2.5-2.5;z>to+.5;z-=2.5)pts.push(at(lane,z))
  pts.push(at(lane,to))
  return pts
}
// Sidewalks are narrower than the cobbles. Planters lie outside the
// published centre path, so the cobble lane can swing a stroller.
const side={left:.4,centre:.9,right:.7}
const rows:{id:string,z:number}[]=[{id:'north',z:north}]
const blocks=[[north,near(moral)],[far(moral),near(ugarte)],[far(ugarte),near(zela)]] as const
blocks.forEach(([from,to],i)=>{
  for(const lane of lanes){
    const look=windows(lane)
    add(`sf-${lane}-${i+1}`,run(lane,from,to),{stepFree:lane==='centre',maxSide:side[lane],...look?{look}:{}})
  }
})
for(const c of [moral,ugarte]){
  rows.push({id:c.id+'-near',z:near(c)},{id:c.id+'-far',z:far(c)})
  // The cobbles meet the cross street flush. Sidewalks drop at kerb ramps.
  for(const lane of lanes)add(`sf-${lane}-${c.id}`,[at(lane,near(c)),at(lane,far(c))],
    {stepFree:lane==='centre',maxSide:side[lane],crossing:c.id})
}
rows.push({id:'zela-near',z:near(zela)})
// Change sides at each corner, between the planter rows.
// Keep the side offset on the sidewalk, short of the carriageway.
for(const r of rows)add(`sf-across-${r.id}`,lanes.map(l=>at(l,r.z)),{maxSide:.4,weight:.7})

// Out of the Cathedral passage, past the open gate and onto the left sidewalk.
// Pass east of the folded leaf and its hinge post.
add('sf-passage',[[40,-120.7],[57.4,-120.7],[59.6,-122],[59.6,-126.2],at('left',north)],{maxSide:.4})

// Across Zela: the centre lane climbs the fence steps into the forecourt.
// The left sidewalk crosses toward the garden over the low Zela kerb.
// ENV_42: seven courses climb from the Zela sidewalk to the atrium edge.
const gate:XZ=[church.fence.x,atriumEdge-1.5],apron:XZ=[church.fence.x,-444.6],park:XZ=[40,-440]
add('sf-fence',[at('centre',near(zela)),[church.fence.x,-433.4],[church.fence.x,-435.3],gate],{maxSide:.5,crossing:zela.id})
add('sf-zela-park',[at('left',near(zela)),[55,-433.6],[49,-435.3],[44,-438.2],park],{maxSide:.5,crossing:zela.id})
add('sf-atrium',[gate,apron],{maxSide:.6,look:toPortal})
// The door flight is for pedestrians. Stop on the landing outside the closed doors.
add('sf-door',[apron,[portal.x,-452.2]],{maxSide:.5,look:toPortal})
// Step-free: the ramp at X 75 to the landing, and the west ramp at Z −449 down to the garden.
// The landing is too shallow to turn a stroller around, so strollers stay on the apron.
add('sf-ramp',[apron,[73.4,-443.7],[75.2,-443.9],[75.2,-452.2],[72.5,-452.2]],{stepFree:true,pram:false,maxSide:.35,look:toPortal})
// No ramp onto the atrium (ENV_42). The park link takes the garden flight
// through the rail's opening at the Zela corner.
add('sf-park-link',[gate,[56.6,gate[1]],[52.4,gate[1]],[46,-439],park],{maxSide:.45})

// Park: the perimeter, a central aisle and two cross walks between the beds.
const parkPaths:[string,XZ[]][]=[]
const chain=(id:string,pts:XZ[])=>{for(let i=1;i<pts.length;i++)parkPaths.push([`${id}-${i}`,[pts[i-1]!,pts[i]!]])}
chain('park-north',[[9,-440],[24,-440],park])
chain('park-east',[park,[40,-449],[40,-455.5],[40,-468.5],[40,-481]])
chain('park-south',[[40,-481],[24,-481],[9,-481]])
chain('park-west',[[9,-481],[9,-468.5],[9,-455.5],[9,-440]])
chain('park-aisle',[[24,-440],[24,-449],[24,-455.5],[24,-462],[24,-468.5],[24,-475],[24,-481]])
for(const z of [-455.5,-468.5])chain('park-cross'+z,[[9,z],[24,z],[40,z]])
for(const [id,pts] of parkPaths)add(id,pts,{stepFree:true,look:toBed})
// A short spur from the aisle to a free bench. Sitters face the aisle.
for(const i of VISITS){
  const s=BENCH_SPOTS[i]!,bench=districtNavigation().seats![s.bench]!
  add(`park-bench-${i}`,[[24,bench.z],s.approach],{stepFree:true,maxSide:.12,seat:i,weight:3})
}
export const DISTRICT_ROUTES:Readonly<Record<string,DistrictRoute>>=Object.freeze(routes)

/**
 * Starting walkers. Sidewalk and cobble lanes in both directions, a stroller
 * on the step-free cobbles and another in the park, two adults with
 * schoolchildren and one couple. Fractions are of each route's length.
 */
export interface DistrictWalker{readonly route:string,readonly at:number,readonly dir:1|-1,
  readonly pushchair?:number,readonly child?:boolean,readonly partner?:boolean}
export const DISTRICT_WALKERS:readonly DistrictWalker[]=Object.freeze([
  {route:'sf-left-1',at:.18,dir:1},{route:'sf-right-1',at:.57,dir:-1},
  {route:'sf-centre-1',at:.36,dir:1,pushchair:0x5b4a6e},{route:'sf-centre-2',at:.62,dir:-1,child:true},
  {route:'sf-right-2',at:.13,dir:1},{route:'sf-centre-2',at:.71,dir:-1},
  {route:'sf-right-2',at:.83,dir:-1},{route:'sf-left-3',at:.29,dir:1},
  {route:'sf-right-3',at:.52,dir:-1,child:true},{route:'sf-centre-3',at:.44,dir:1},
  {route:'sf-passage',at:.3,dir:1},{route:'sf-right-1',at:.08,dir:1,partner:true},
  {route:'sf-centre-1',at:.86,dir:-1},{route:'sf-left-3',at:.88,dir:-1},
  {route:'sf-atrium',at:.5,dir:-1},{route:'sf-right-3',at:.21,dir:1},
  {route:'park-aisle-3',at:.5,dir:1},{route:'park-east-3',at:.4,dir:-1,pushchair:0x3d5f4c},
  {route:'park-west-2',at:.5,dir:1},{route:'park-south-1',at:.3,dir:-1},
])
// Window shoppers against the wide right-hand walls, a conversation on the
// second block and one visitor looking up at the church from the atrium.
const wall=(z:number,inset=.45)=>section(z).edges[3]-inset
export const DISTRICT_STANDING=Object.freeze([
  {x:wall(-151),z:-151,yaw:facing(1,0)},
  {x:wall(-238.6,.6),z:-238.6,yaw:facing(.35,-1)},{x:wall(-239.6,.6),z:-239.6,yaw:facing(.35,1)},
  {x:wall(-366),z:-366,yaw:facing(1,0)},
  {x:64.6,z:-441.2,yaw:toPortal(64.6,-441.2)},
])

/** A waiting spot on a curb, facing across the carriageway. */
export interface Approach{readonly lane:Lane|'fence'|'park',readonly edge:'near'|'far',readonly x:number,readonly z:number,readonly yaw:number}
export interface CrossingInfo{
  readonly id:string,readonly cross:CrossName,readonly name:string
  /** The cross-street carriageway between its curbs, along the whole playable arm. */
  readonly road:Rect
  /** Where pedestrians cross: the carriageway between San Francisco's building lines. */
  readonly conflict:Rect
  readonly traffic:{readonly oneway:true,readonly direction:{readonly x:number,readonly z:number}}|null
  readonly approaches:readonly Approach[]
}
export const CROSSINGS:readonly CrossingInfo[]=Object.freeze(crossings.map(c=>{
  const approaches:Approach[]=lanes.map(lane=>({lane,edge:'near' as const,x:laneX(lane,near(c)),z:near(c),yaw:0}))
  if(c===zela)approaches.push({lane:'fence',edge:'far',x:church.fence.x,z:c.road.z0-.3,yaw:Math.PI},{lane:'park',edge:'far',x:52.4,z:c.road.z0-.3,yaw:Math.PI})
  else approaches.push(...lanes.map(lane=>({lane,edge:'far' as const,x:laneX(lane,far(c)),z:far(c),yaw:Math.PI})))
  return {id:c.id,cross:c.cross,name:c.name,road:c.road,conflict:{x0:c.zone.x0,x1:c.zone.x1,z0:c.road.z0,z1:c.road.z1},
    traffic:c.traffic,approaches}
}))
export const inside=(r:Rect,p:{x:number,z:number})=>p.x>=r.x0 && p.x<=r.x1 && p.z>=r.z0 && p.z<=r.z1

export interface Crosser{readonly x:number,readonly z:number,readonly speed:number,readonly gone:boolean,readonly route?:string|undefined}
/**
 * Occupancy for ART_19. inRoad counts residents on the carriageway inside
 * the conflict area. waiting counts residents stopped within 1.2 m of an
 * approach on a route that crosses here.
 */
export function crossingState(c:CrossingInfo,people:readonly Crosser[],held:boolean){
  let inRoad=0,waiting=0
  for(const p of people){
    if(p.gone)continue
    if(inside(c.conflict,p)){inRoad++;continue}
    if(p.speed<.05 && p.route && routes[p.route]?.crossing===c.id &&
      c.approaches.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.2))waiting++
  }
  return {id:c.id,held,occupied:inRoad>0,inRoad,waiting}
}
