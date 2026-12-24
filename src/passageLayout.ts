import {openedAgustin} from './bolivar/mode'
import {laneOffset,westGrade} from './elevations'
import {rounded} from './paving/corner'
// REF_05, X/Z metres. Straightened building lines and a provisional gate axis.
// The lane runs between the Cathedral block and the restaurant frontage.
export const lane={west:-50,east:58,rear:-116.5,shops:-125,gate:6,level:.035}
// Both ends blend into street cobbles over 60 cm, including beyond the turn.
export const laneRamp=.6
export const streetLevel=-.01
/** The slab before the Cathedral, 4 mm over the sidewalks it meets, so its rim is no kerb across them (ENV_89). */
export const forecourtLevel=.089
export function laneHeight(z:number){
  const edge=Math.min(z-lane.shops,lane.rear-z)
  if(edge>=0)return lane.level
  return lane.level+(lane.level-streetLevel)*Math.max(-1,edge/laneRamp)
}
export const approaches=[
  {x:-61.9,z:-74,outer:-63.6,inner:lane.west,street:'Calle Santa Catalina'},
  {x:71.6,z:-72,outer:73.3,inner:lane.east,street:'Calle San Francisco'},
] as const
export const setback=-101
export const naveRear=-24.6
export function insideNave(x:number,z:number){
  return Math.abs(x)<45 && z<0 && z>=naveRear
}
export function passageName(x:number,z:number){
  if(z> -72)return
  if(z<lane.rear)return 'Pasaje de la Catedral'
  return approaches.find(a=>x>=Math.min(a.outer,a.inner) && x<=Math.max(a.outer,a.inner))?.street
}

// Rectangles [left, right, far, near]. Leave the existing church interior
// untouched. The two narrow shoulders overlap the thickness of its side walls.
export const rearBlock=[
  [lane.west,-40.1,lane.rear,-74],
  [52.8,lane.east,lane.rear,-72],
  [-40.1,52.8,lane.rear,-96.9],
] as const

// Keep a straight curb while the shop walls step back. Each strip runs from
// the corner crossing to the first full row of slabs in the passage.
// Sidewalk returns extend under the higher forecourt and portico slabs.
export const corners=approaches.map(({inner,z},i)=>({
  inner,start:z,end:i===0?-53.3:-53.2,join:i===0?-39:48
}))
export const curb=.22
export function cornerHeight(end:number,z:number){
  return streetLevel+.095*Math.min(1,Math.max(0,(end-z)/curb))
}
// Calle San Francisco keeps its street and both sidewalks through the
// passage mouth (ENV_41). Its far sidewalk stays raised and drops flush at
// the district's first section. The near one carries the passage threshold
// to a low curb. Calle Santa Catalina does the same, but its sidewalks go on
// without coming down (ENV_89).
export const mouthEnd=-127
export const sidewalks=approaches.flatMap(({x,z,outer,inner},i)=>{
  const side=Math.sign(x),on=i===0
  return [
    {wall:outer,edge:x-side*2.1,end:z,start:mouthEnd,through:true,mouth:false,wrap:true,on},
    {wall:inner,edge:inner+side*2.1,end:corners[i]!.end,start:mouthEnd,through:false,mouth:true,wrap:false,on},
  ]
})
export type Sidewalk=typeof sidewalks[number]
export function sidewalkHeight({wall,edge,end,through,mouth,wrap,on}:Sidewalk,x:number,z:number){
  const across=Math.min(1,Math.max(0,(x-edge)*Math.sign(wall-edge)/curb))
  // Outer walks turn the plaza corner (cornerWrap) instead of ramping down.
  const toEnd=wrap?1:(end-z)/1.25
  if(through){
    const rise=on?1:Math.min(1,toEnd,(z-mouthEnd)/1.25)
    return streetLevel+westGrade(x,z)+across*Math.max(0,rise)*.095
  }
  // By the Cathedral the kerb turns the corner in a curve (ENV_89).
  const rise=Math.min(1,(z-lane.rear)/1.2),turn=Math.min(1,Math.max(0,rounded((x-edge)*Math.sign(wall-edge),end-z,1.6)/curb))
  // The threshold side meets the cobbles at a curb instead of across them.
  // South of the shops it eases from lane level to the district's flush
  // start over two metres, never lying flat on the cobbles.
  const threshold=z<lane.shops?streetLevel+(lane.level-streetLevel)*Math.max(0,(z-mouthEnd)/(lane.shops-mouthEnd)):laneHeight(z)
  const low=threshold-streetLevel
  if(on&&z<lane.shops)return streetLevel+westGrade(x,z)+across*(low+(.095-low)*Math.min(1,(lane.shops-z)/(lane.shops-mouthEnd)))
  if(mouth)return streetLevel+westGrade(x,z)+across*low+turn*Math.max(0,rise)*.095
  return laneHeight(z)+westGrade(x,z)+turn*Math.max(0,rise)*.095
}
/**
 * Plaza corners (ENV_43). Each outer sidewalk turns the corner building
 * with a rounded curb and runs along its plaza face to the closed side
 * street. corner: the building's street and plaza faces meet at (x, z);
 * side points from the building toward the street; exit is the barrier.
 */
export const cornerWraps=approaches.map(({x,z,outer},i)=>{
  const side=-Math.sign(x)
  // East: the corner building's street face stands at X 71.4. West: −61.7.
  const face=i===1?71.4:-61.7
  const edge=x-Math.sign(x)*2.1
  // San Agustín's sidewalk is wider. The kerb moves out to it along the face (ENV_89).
  return {x:face,z,side,width:Math.abs(edge-face),exit:i===1?74:openedAgustin?-66:-65,grow:i===0&&openedAgustin?1.34:0,outer}
})
export function cornerWrap(x:number,z:number){
  for(const w of cornerWraps){
    const u=(x-w.x)*w.side,v=z-w.z,back=Math.abs(w.exit-w.x)
    const t=Math.min(1,Math.max(0,-u/back)),width=w.width+w.grow*t*t*(3-2*t)
    if(v<0 || u<-back || u>width || v>width)continue
    const d=u<0?v:Math.hypot(u,v)
    if(d>width)continue
    return streetLevel+westGrade(x,z)+.095*Math.min(1,Math.max(0,(width-d)/curb))
  }
  return undefined
}
/** Cobbles of both streets between their curbs in the passage mouths. */
export function mouthCobbles(x:number,z:number){
  if(z<mouthEnd || z>lane.rear+laneRamp)return undefined
  for(const i of [0,2]){
    const a=sidewalks[i]!.edge,b=sidewalks[i+1]!.edge
    if(x>Math.min(a,b) && x<Math.max(a,b))return streetLevel+westGrade(x,z)
  }
  return undefined
}

// Pairs of chairs face along the lane. Shop-side groups align with the
// masonry between doors. The two long gaps leave the gate and turns open.
const shopTables=[-46,-42,-38,-30.2,-18.8,-11.6,-8.2,-1.4,5.4,8.8,15.6,23,27,31,38.25,44.75,51.33,54.67]
const wallTables=[-39,-35.5,-32,-19,-15.5,-5,-1.5,15,18.5,22,34,37.5,48,51.5]
export const tables=[shopTables,wallTables].flatMap((row,side)=>row.map((x,i)=>({
  x,z:side?-118.04:-123.15,shade:(i+(!side&&x> -29?1:0))%4!==2,angle:Math.sin(x*5)*.085,
})))
// The dining furniture, crockery and resident skeletons share one frame.
export const chair={offset:.701,top:.4875}
export const diningSeats=tables.flatMap(t=>{
  if(!t.shade || ![-46,-19,5.4,27,48].includes(t.x))return []
  const solo=t.x===27
  return (solo?[1]:[-1,1]).map(side=>({
    x:t.x+side*chair.offset*Math.cos(t.angle),
    z:t.z-side*chair.offset*Math.sin(t.angle),
    yaw:t.angle+side*Math.PI/2,
    seat:lane.level+laneOffset(t.x)+chair.top,floor:lane.level+laneOffset(t.x),
    side,solo,table:t,
  }))
})
export type DiningSeat=typeof diningSeats[number]
export const plantBeds=[
  ...[-46,-30.5,-10,10,28,43,55].map(x=>({x,z:-117.86})),
  ...[-34,-15,2,19,35,48].map(x=>({x,z:-123.35})),
]
export const terraceBlocks=[
  ...tables.map(t=>({...t,width:2.08,depth:1.16,top:t.shade?3.32:1.1})),
  ...plantBeds.map(p=>({...p,width:1.18,depth:1.18,angle:0,top:4.6})),
]

// The shop-side piers leave the doors clear. On the side streets the same
// lantern pairs hang from brackets so the entire sidewalk stays walkable.
export const postZ=-122.52
export const postXs=[-49,-33.24,-14.24,2.76,19.76,35.76,48.76,57]
export const posts=postXs.map(x=>({x,z:postZ,angle:0}))
export const sideStations=[-80,-95,-110]
export const brackets=approaches.flatMap(({inner})=>sideStations.map(z=>({
  x:inner+Math.sign(inner)*.86,z,angle:inner<0?0:Math.PI,
})))
export const shades=tables.filter(t=>t.shade)

// Fixed grilles bridge the masonry to each hinge. The open leaves fold
// into the passage beside the lanterns, leaving the middle unobstructed.
export const wing=.78
const offset=.53
export const panelWidth=Math.hypot(wing,offset)
export const gates=approaches.flatMap(({inner})=>[-1,1].map(end=>{
  const side=Math.sign(inner),span=(lane.rear-lane.shops)/2-wing,width=span/2
  const hinge={x:inner+side*offset,z:(lane.rear+lane.shops)/2+end*span}
  const angle=Math.atan2(end*.085,-side*Math.sqrt(1-.085**2))
  // Two hinged sections fold against one another clear of the first shop door.
  const panel={x:(hinge.x+inner)/2,z:hinge.z+end*wing/2,angle:Math.atan2(-end*wing,-side*offset)}
  const x=hinge.x+Math.cos(angle)*width/2,z=hinge.z-Math.sin(angle)*width/2
  const fold={x:x+Math.sin(angle)*side*end*.12,z:z-Math.cos(angle)*side*end*.12,angle:angle+Math.PI}
  return {hinge,panel,fold,width,angle,x,z}
}))
