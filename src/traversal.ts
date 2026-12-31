import {furnishings,marketFloor,runs,marketRoute,market} from './mercaderes/route'
import {links,linkFloor} from './crossStreets/layout'
import {mercedCorner} from './corners'
import {walls as jerusalenWalls} from './jerusalen/layout'
import {walls as grauWalls} from './grau/layout'
import {below,belowArch,soffit,solid} from './chili/layout'
import {cornerFloor} from './paving/plazaCorners'
import {walls as bolivarWalls,agustinSolids,casa,casaLevel,casaSolids,church as templo,courtLevel,railed,parapets,stationSolids} from './bolivar/layout'
import {walls as dataWalls} from './dataStreets/layout'
import {planters as moranPlanters,walls as moranWalls} from './moran/layout'
import {court,flowerbed,seats,portal,chamfer,catalinaFloor,sides,lamps as westLamps,planters as westPlanters} from './santaCatalina/layout'
import {cathedralLift, cornerPedestal, outsideCathedral, passageOffset, westGrade} from './elevations'
import { walkingSurface as eastFloor, districtNavigation } from './sanFrancisco/route'
import { stairPlan, frontage, portalDimensions } from './portalStairs'
import { buildingDepth, frontage as shopFront } from './arcadeBuilding'
import plan from '../tasks/evidence/REF_01/plan.json'
import { bayLayout } from './bays'
import { cornerHeight, corners, forecourtLevel, panelWidth, gates, posts, sidewalks, sidewalkHeight, terraceBlocks, approaches, lane, laneHeight, laneRamp, cornerWrap, mouthCobbles, mouthEnd, naveRear, rearBlock, setback } from './passageLayout'
import { exits } from './barriers'
import { parkedBicycles, parkedBlock } from './vehicles/parking'
import { benches, lamps, palms, planters, trees } from './gardenLayout'
import { createGrid } from './engine/spatial/grid'

export const spawn={x:0,z:35}
export const radius=.32
// Metres per second squared, tuned independently of the top speeds.
const walkAcceleration=14,sprintAcceleration=18,brake=32
// Horizontal cruise in metres per second (CORE_09). Holding full input for
// RUN_DELAY seconds turns the walk into a run. Shift or the outer joystick
// ring sprints. Portal flights use slower speeds with two treads per stride
// from the run upwards (CORE_08).
export type Pace='walk'|'run'|'sprint'
export const RUN_DELAY=2
export const groundSpeed={walk:2.2,run:6.4,sprint:8}
export const stairSpeed={walk:.9,run:2.2,sprint:2.75}
// Input below this deflection keeps walking, for example a partly pushed joystick.
const FULL_INPUT=.9
// Metres before a flight where the cruise starts easing to the stair speed.
const STAIR_BRAKE=1.6
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
type Point={x:number,z:number,/** Height of the feet, where two floors lie one over the other (ENV_77). */y?:number|undefined}
export type Block=Point & {top:number,c:number,s:number,w:number,d:number,/** SL_50. Low enough to jump over. */hop?:true,/** SL_73. The floor of a portal on which it stands, for what a mission adds. Without it, the ground. */level?:number}
type Counts=Record<'Municipal'|'Flores'|'San Agustín',number>

export const cathedral=frontage('Cathedral')

/**
 * ENV_60. One building part behind a door that opens. plaza.ts sets them
 * before anything asks for collision or floor heights.
 */
export interface Threshold{
  /** Shown as the name of the place, and said to someone who arrives by bicycle. */
  readonly name:string
  readonly onFoot:string
  /** What is left of an older wall block around this building part. */
  cut(wall:Block):Block[]
  /** Walls and door leaves. The leaves move in place. */
  readonly blocks:readonly Block[]
  /** Floor and lowest thing overhead, or undefined outside. */
  ground(p:Point):number|undefined
  overhead(p:Point):number|undefined
  /** Strip outside the door that bicycles stay out of. */
  readonly landing:Block
  /** What the interact action does from here, if anything. */
  offer(feet:Point):{label:string,hint?:string}|undefined
  toggle():void
  /** Move the leaves clear of everyone. Returns whether they moved. */
  step(dt:number,people:readonly (Point&{radius:number})[]):boolean
  readonly moving:boolean
  /** What was last asked of the door (SL_53). */
  readonly open?:boolean
  /** For the ear: 0 in the street to 1 inside, how far the door is open, and where it is. */
  acoustics?(p:Point):{shelter:number,door:number,x:number,z:number}
  /** A shop window that can be looked through from inside, as a strip on the ground. */
  readonly window?:Block
}
let places:readonly (Threshold|undefined)[]=[]
/** ENV_62. Any number of places. Their ground must not overlap. */
export function openThreshold(...next:(Threshold|undefined)[]){places=next.filter(p=>p)}
export function allThresholds(){return places as readonly Threshold[]}
/** The place whose door is nearest. Without a point, the first one. */
export function currentThreshold(p?:Point):Threshold|undefined{
  let best=places[0]
  if(p && places.length>1){
    let distance=Infinity
    for(const place of places){
      const d=(place!.landing.x-p.x)**2+(place!.landing.z-p.z)**2
      if(d<distance){distance=d;best=place}
    }
  }
  return best
}

function groundIndoors(p:Point){
  for(const place of places){
    const y=place!.ground(p)
    if(y!==undefined)return y
  }
  return undefined
}

// Most points lie far from most rings. Residents ask for thousands of heights
// when they choose a way, so rule those out by the ring's box first.
const boxes=new WeakMap<number[][],readonly [number,number,number,number]>()
function box(ring:number[][]){
  let b=boxes.get(ring)
  if(!b){
    const x=ring.map(q=>q[0]!),z=ring.map(q=>q[1]!)
    boxes.set(ring,b=[Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)])
  }
  return b
}
function inside(p:Point,ring:number[][]){
  const b=box(ring)
  if(p.x<b[0] || p.x>b[1] || p.z<b[2] || p.z>b[3])return false
  let hit=false
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1]! as [number,number]
    const [u,v]=ring[i]! as [number,number]
    if((z>p.z)!==(v>p.z) && p.x<x+(p.z-z)*(u-x)/(v-z))hit=!hit
  }
  return hit
}

const districtFloor=(x:number,z:number,feet?:number)=>marketFloor(x,z,feet)??linkFloor(x,z)??catalinaFloor(x,z)??eastFloor(x,z)

export function collisionLayout(bays:Counts,floor:number){
  const blocks:Block[]=[]
  function block({x,z}:Point,width:number,depth:number,yaw=0,top=Infinity){
    blocks.push({x,z,top,c:Math.cos(yaw),s:Math.sin(yaw),w:width/2,d:depth/2})
  }
  // Open the last wall where a place that can be entered stands in it.
  function carveOut(){
    for(const place of allThresholds())blocks.push(...place.cut(blocks.pop()!))
  }
  const galleries=Object.keys(bays).map(key=>{
    const name=key as keyof Counts
    const edge=frontage(name)
    const {columns,centers,pier,pitch}=bayLayout(edge.length,bays[name],floor)
    const stair=stairPlan(centers,pitch,floor)
    const {lane,back,end,front,x}=stair
    const half=edge.length/2,rear=shopFront-buildingDepth[name]
    function wall(left:number,right:number,far:number,near:number){
      block(edge.world((left+right)/2,(far+near)/2),right-left,near-far,edge.yaw)
    }
    const left=x-lane*1.5,right=x+lane*1.5
    for(const axis of columns)block(edge.world(axis,0),pier*1.34,1.48,edge.yaw)
    // The left lane enters the stairwell. All other shop doors stay shut.
    wall(-half-.4,left+.16,rear,-4.75)
    wall(x-lane/2-.16,half+.4,rear,-4.75)
    wall(left,right,end-.2,end+.12)
    function gallery(){
      wall(-half,half,-.67,.2)
      for(const sign of [-1,1])wall(sign*half-.1,sign*half+.1,-6,0)
      wall(-half,left+.16,end,-4.75)
      wall(right-.16,half,end,-4.75)
      wall(left,right,end-.2,end+.12)
      for(const offset of [-lane/2,lane/2]){
        wall(x+offset-.16,x+offset+.16,back-.12,-4.75)
      }
      wall(left,x-lane/2,-6.13,-4.75)
      wall(x+lane/2,right,-6.13,-4.75)
      for(const axis of centers){
        wall(axis-1,axis+1,-1.34,-.54)
        if(axis!==x)wall(axis-1,axis+1,-4.5,-3.63)
      }
    }
    function roof(){
      wall(-half,half,-.55,.15)
      wall(-half,half,rear,rear+.44)
      for(const sign of [-1,1]){
        wall(sign*half-.35,sign*half+.35,rear,0)
        const center=sign*edge.length*.28,w=edge.length*.12+.18
        const mid=(rear+shopFront)/2,d=buildingDepth[name]*.255+.18
        wall(center-w,center+w,mid-d,mid+d)
      }
      for(const axis of [x+lane/2,right])wall(axis-.16,axis+.16,back,front+.07)
      wall(x+lane/2,right,back-.12,back+.12)
    }
    return {...edge,stair,gallery,roof}
  })
  const church=(x:number,z:number,w:number,d:number)=>block(cathedral.world(x,z),w,d,cathedral.yaw)
  for(const sign of [-1,1]){
    block(cathedral.world(sign*(cathedral.length/2-.6),7.65),.15,8.7,cathedral.yaw,2.75)
    church(sign*45.7,-12,1.6,25)
    church(sign*45.6,1.6,4.2,4.2)
    // ENV_46: the corner pedestal reaches the plaza past the lowest treads.
    const p=cornerPedestal(cathedral.length,sign)
    church(p.x,p.z,p.w,p.d)
    church(sign*19.1,15,31.4,.78)
    church(sign*43.45,15,4.5,.78)
    church(sign*19.2,0,33.8,2.9)
    church(sign*42.85,0,5.7,2.9)
    for(const door of [-38,0,38]){
      const r=door===0?2.41:2.02
      church(door+sign*(r-.04),-r/2,.7,r+.3)
    }
    for(let x=-44;x<=44;x+=8)church(x,-12+sign*5,2.06,2.06)
    // Treat each pew bank as a solid zone. The center aisle and crossing stay open.
    for(const side of [-1,1])church(side*14.8,-12+sign*2.8,25.9,3.08)
  }
  church(0,-23.5,92,1.85)
  church(-42.3,-12,6.4,10)
  church(38,-12,15.4,10.2)
  for(const [x,z,yaw] of benches)block({x,z},2.14,.88,yaw,1.18)
  for(const [x,z] of [...lamps,...palms,...trees])block({x,z},.98,.98)
  for(const [x,z] of planters)block({x,z},1.16,1.16,0,1.05)
  // Parked bicycles (ART_20), by id so the riding code can take one away.
  const bicycles=new Map<string,Block>()
  for(const bike of parkedBicycles){
    const b=parkedBlock(bike)
    bicycles.set(bike.id,b)
    blocks.push(b)
  }
  // The chains enclose the basin and flower beds.
  block({x:0,z:0},19.66,19.66,0,1.04)
  for(const {axis,at,lo,hi} of exits){
    const mid=(lo+hi)/2
    if(axis==='x')block({x:at,z:mid},.72,hi-lo)
    else block({x:mid,z:at},hi-lo,.72)
  }
  for(const p of furnishings)block(p,p.width,p.depth,p.yaw,p.top)
  for(const {a,b,nx,nz,length,yaw} of runs){
    // Allow 20 cm for projecting stone and ironwork. Overlap ends inside
    // the backing to seal each change of angle.
    block({x:(a.x+b.x)/2-.8*nx,z:(a.z+b.z)/2-.8*nz},length+.12,2,yaw)
    carveOut()
  }
  for(const {x,from,to} of marketRoute.returnWalls){
    const inward=market.crossings.some(j=>j.x0===x)?1:-1
    block({x:x-.8*inward,z:(from+to)/2},2,Math.abs(to-from)+.12)
  }
  for(const {a,b,nx,nz,length,yaw} of jerusalenWalls)
    block({x:(a.x+b.x)/2-nx,z:(a.z+b.z)/2-nz},length+.04,2,yaw)
  for(const {a,b,nx,nz,length,yaw} of grauWalls)
    block({x:(a.x+b.x)/2-nx,z:(a.z+b.z)/2-nz},length+.04,2,yaw)
  for(const p of [...solid.always,...solid.upper])block(p,p.width,p.depth,p.yaw,p.top)
  for(const p of stationSolids)block(p,p.width,p.depth,p.yaw,p.top)
  for(const p of casaSolids)block(p,p.width,p.depth,p.yaw,p.top+casaLevel)
  for(const p of agustinSolids)block(p,p.width,p.depth,p.yaw,p.top+courtLevel)
  for(const {a,b,nx,nz,length,yaw} of [...bolivarWalls.filter(w=>!casa(w)&&!templo(w)&&!railed(w)),...dataWalls])
    block({x:(a.x+b.x)/2-nx,z:(a.z+b.z)/2-nz},length+.04,2,yaw)
  for(const p of parapets)block(p,p.width,p.depth,p.yaw,p.top)
  for(const {a,b,nx,nz,length,yaw} of moranWalls)
    block({x:(a.x+b.x)/2-nx,z:(a.z+b.z)/2-nz},length+.04,2,yaw)
  for(const p of moranPlanters)block(p,p.width,p.depth,0,1.1)
  // Side street walls return at the two new northern junctions.
  const rect=(l:number,r:number,f:number,n:number)=>block({x:(l+r)/2,z:(f+n)/2},r-l,n-f)
  for(const g of gates){
    block(g,g.width,.135,g.angle,3.5)
    block(g.fold,g.width,.135,g.fold.angle,3.5)
    block(g.panel,panelWidth,.11,g.panel.angle,3.4)
    block(g.hinge,.39,.39,0,4.1)
  }
  for(const spot of posts)block(spot,.44,.44)
  for(const spot of terraceBlocks)block(spot,spot.width,spot.depth,spot.angle,spot.top+westGrade(spot.x,spot.z))
  for(const [l,r,f,n] of rearBlock)rect(l,r,f,n)
  rect(lane.west,lane.east,-130,lane.shops+.23)
  carveOut()
  for(const place of allThresholds())blocks.push(...place.blocks)
  for(const {x,z,outer} of approaches){
    const west=x<0
    rect(west?-77:x-.2,west?x+.2:86,z-15,z+.2)
    rect(west?-77:x+.6,west?x-.6:86,setback,z-15)
    rect(west?-77:outer-.2,west?outer+.2:86,-130,setback+.2)
  }
  // La Compañía takes the place of the second invented corner (ENV_74).
  block({x:-66,z:mercedCorner+10},20.4,20.4)

  // Keep the same array for the follow camera and collider overlays.
  for(const b of districtNavigation().solids)block(b,b.width,b.depth,b.yaw,b.top)
  for(const s of sides)for(const r of s.runs){
    const {x,z,cut}=chamfer
    if(s.x===x && r.south===z){
      rect(x,s.limit,r.north,z-cut)
      rect(x+cut,s.limit,z-cut,z)
      const offset=cut/2+.5*Math.SQRT1_2
      block({x:x+offset,z:z-offset},cut*Math.SQRT2+.03,1,-Math.PI/4)
    }else if(s.sign<0 && r.north<portal && r.south>portal){
      const {far,near,half,throat}=court
      rect(far-1,far,portal-half,portal+half)
      rect(far-1,s.x,r.north,portal-half)
      rect(far-1,s.x,portal+half,r.south)
      rect(near,s.x,portal-half,portal-throat)
      rect(near,s.x,portal+throat,portal+half)
      block(flowerbed,flowerbed.width,flowerbed.depth,0,catalinaFloor(flowerbed.x,flowerbed.z)!+.53)
    }else rect(Math.min(s.limit,s.x),Math.max(s.limit,s.x),r.north,r.south)
  }
  for(const p of seats)block(p,.6,1.94,0,catalinaFloor(p.x,p.z)!+.92)
  for(const p of westPlanters)block(p,1.1,1.55,0,catalinaFloor(p.x,p.z)!+.68)
  for(const p of westLamps)block(p,.22,.22,0,catalinaFloor(p.x,p.z)!+5)
  for(const link of links)for(const f of link.faces)
    block({x:f.x-f.nx,z:f.z-f.nz},f.length+.04,2,f.yaw)
  const groundBlocks=blocks.slice()
  function select(edge:typeof galleries[number],level:number){
    blocks.length=0
    if(level===0)blocks.push(...groundBlocks)
    else if(level===1)edge.gallery()
    else edge.roof()
  }
  return {blocks,galleries,select,bicycles}
}

// The same curb and crossing heights support the player and residents.
export function passageFloor(p:Point){
  if(p.z>mouthEnd && p.z< -53){
    for(const walk of sidewalks){
      if(p.z<=walk.end && p.z>walk.start && (p.x-walk.wall)*(p.x-walk.edge)<=.00002)return sidewalkHeight(walk,p.x,p.z)
    }
  }
  const cobbles=mouthCobbles(p.x,p.z)
  if(cobbles!==undefined)return cobbles
  const corner=cornerWrap(p.x,p.z)
  if(corner!==undefined)return corner
  const plazaCorner=cornerFloor(p.x,p.z)
  if(plazaCorner!==undefined)return plazaCorner
  if(p.z<=lane.rear+laneRamp && p.z>=lane.shops-laneRamp)return laneHeight(p.z)+passageOffset(p.x,p.z)
  if(p.z<=-74 && p.z>=-127 && p.x<-49)return -.01+westGrade(p.x,p.z)
  return undefined
}

const lawns=Object.values(plan.lawns)

// Ground outside the district and stacked stair flights. Both the capsule
// and the shoes use these same thresholds, lawns and Cathedral treads.
function plazaHeight(p:Point,galleries:ReturnType<typeof frontage>[]){
  const {x,z}=cathedral.local(p)
  const street=passageFloor(p)
  if(street!==undefined)return street
  if(Math.abs(x)<=46.2 && z>=naveRear && z<15.4){
    if(z<=0)return .43+cathedralLift
    if(Math.min(Math.abs(x),Math.abs(Math.abs(x)-38))<3.2){
      if(z<=1.355)return .428+cathedralLift
      if(z<=1.835)return .313+cathedralLift
      if(z<=2.315)return .198+cathedralLift
    }
    return .11+cathedralLift
  }
  const apron=outsideCathedral(x,z)
  if(apron!==undefined)return apron
  for(const edge of galleries){
    const q=edge.local(p)
    if(Math.abs(q.x)<=edge.length/2+.4 && q.z>=-5.8 && q.z<1.82)return .101
  }
  if(inside(p,plan.forecourt[391465238]))return forecourtLevel
  for(const {inner,join,start,end} of corners){
    if(p.z>=start && p.z<=end && (p.x-inner)*(p.x-join)<=0)
      return cornerHeight(end,p.z)
  }
  if(!inside(p,plan.plaza[23811932]))return -.01
  for(const ring of lawns)if(inside(p,ring))return .23
  return .055
}

// A shoe query cannot select a gallery floor or change stair braking.
export function groundSampler({bays,floor}=portalDimensions){
  const galleries=Object.entries(bays).map(([name,count])=>{
    const edge=frontage(name as keyof typeof bays)
    const {centers,pitch}=bayLayout(edge.length,count,floor)
    return {...edge,stair:stairPlan(centers,pitch,floor)}
  })
  return function ground(p:Point):number|undefined{
    const indoors=groundIndoors(p)
    if(indoors!==undefined)return indoors
    const routeY=districtFloor(p.x,p.z,p.y)
    if(routeY!==undefined)return routeY
    for(const edge of galleries){
      const q=edge.local(p),s=edge.stair,offset=q.x-s.x
      const lower=Math.abs(offset+s.lane)<s.lane/2
      const upper=Math.abs(offset-s.lane)<s.lane/2
      if((lower || upper) && q.z<=s.front+STAIR_BRAKE && q.z>=s.back-STAIR_BRAKE){
        const depth=upper?q.z-s.back:s.front-q.z
        if(Math.min(depth,s.front-s.back-depth)>=-.5*s.going)return undefined
      }
      if(lower && q.z<shopFront+.4)return .08+clamp((q.z-shopFront+.4)/.8,0,1)*.021
    }
    return plazaHeight(p,galleries)
  }
}

export function createTraversal(bays:Counts,floor:number,start:Point=spawn){
  const {blocks,galleries,select}=collisionLayout(bays,floor),grid=createGrid<Block>()
  // Gallery transitions rebuild blocks in place. Reinsert session obstacles
  // only on returning to ground level, preserving the array held by the rig.
  let obstacles:readonly Block[]=[]
  function setObstacles(next:readonly Block[]){
    for(const b of obstacles){
      const i=blocks.indexOf(b)
      if(i>=0)blocks.splice(i,1)
    }
    obstacles=next
    blocks.push(...standing())
  }
  const standing=()=>obstacles.filter(b=>(b.level??0)===level)
  // ENV_77. The parapets of the bridge do not reach down to La Marina, nor its
  // walls up to the bridge. Change them in place, as the galleries do.
  let under=false,held77:Block[]=[],deep=false
  const away:Block[]=[],arches:Block[]=solid.arch.map(p=>({x:p.x,z:p.z,top:p.top,c:Math.cos(p.yaw),s:Math.sin(p.yaw),w:p.width/2,d:p.depth/2}))
  function arrange(y:number){
    if(parapets.length&&belowArch(y)!==deep){
      // ENV_87. The railing of Puente Bolognesi above, its pillars below, the same way.
      deep=!deep
      if(deep)for(const p of parapets){const i=blocks.findIndex(b=>b.x===p.x&&b.z===p.z&&b.top===p.top);if(i>=0)away.push(...blocks.splice(i,1))}
      else blocks.push(...away.splice(0))
      if(deep)blocks.push(...arches)
      else for(const b of arches){const i=blocks.indexOf(b);if(i>=0)blocks.splice(i,1)}
      grid.update(blocks)
    }
    if(below(y)===under)return
    under=!under
    const take=(under?solid.upper:solid.lower)
    if(!held77.length)held77=solid.lower.map(p=>({x:p.x,z:p.z,top:p.top,c:Math.cos(p.yaw),s:Math.sin(p.yaw),w:p.width/2,d:p.depth/2}))
    const out=take.map(p=>blocks.findIndex(b=>b.x===p.x&&b.z===p.z&&b.w===p.width/2)).filter(i=>i>=0).sort((a,b)=>b-a)
    const removed=out.map(i=>blocks.splice(i,1)[0]!)
    blocks.push(...held77)
    held77=removed
    grid.update(blocks)
  }
  let stairPace=0
  let level=0,building:typeof galleries[number]|undefined
  function height(p:Point){
    stairPace=0
    const indoors=groundIndoors(p)
    if(indoors!==undefined)return indoors
    const routeY=districtFloor(p.x,p.z,p.y)
    if(routeY!==undefined)return routeY
    // Switch the horizontal collision set halfway up each enclosed run.
    // The two sets have identical side clearances there. Airborne height
    // never selects a floor, so jumping cannot bypass a wall or railing.
    for(const edge of galleries){
      if(building && building!==edge)continue
      const q=edge.local(p),s=edge.stair
      const offset=q.x-s.x
      const lower=Math.abs(offset+s.lane)<s.lane/2 && level!==2
      const upper=Math.abs(offset-s.lane)<s.lane/2 && level!==0
      if((lower || upper) && q.z<=s.front+STAIR_BRAKE && q.z>=s.back-STAIR_BRAKE){
        const depth=upper?q.z-s.back:s.front-q.z
        const margin=Math.min(depth,s.front-s.back-depth)
        // Brake before the first riser, without slowing the level passage.
        // The zone fits the 8 m/s sprint braking to 2.75 m/s at 32 m/s².
        stairPace=clamp((margin+STAIR_BRAKE)/(STAIR_BRAKE-.2),0,1)
        if(margin>=-.5*s.going){
          const next=q.z<s.middle?1:upper?2:0
          if(next!==level){
            level=next
            building=level?edge:undefined
            select(edge,level)
            blocks.push(...standing())
            grid.update(blocks)
          }
          return .08+(upper?floor:0)+s.ramp(depth)
        }
      }
      // Ease over the small lip between interior and arcade slabs.
      if(level || lower && q.z<shopFront+.4){
        const threshold=clamp((q.z-shopFront+.4)/.8,0,1)
        return level*floor+.08+threshold*(level===2?-.07:.021)
      }
    }
    return plazaHeight(p,galleries)
  }

  // Upright capsule against vertical prisms. Horizontal contact is a
  // circle against the nearest point of each oriented footprint. Props
  // remain solid during a jump so the player cannot land inside furniture.
  const feet={...start,y:height(start)}
  let velocity=0,grounded=true
  // Planar velocity in world metres per second. Vertical motion remains
  // independent so an input reset cannot cancel gravity or a jump.
  let vx=0,vz=0
  // Seconds of continuous full input, the last input direction and the pace used.
  let held=0,lastX=0,lastZ=0,pace:Pace='walk'
  function stop(){vx=vz=0;held=0;pace='walk'}
  function within(b:Block,px:number,pz:number){
    const x=px-b.x,z=pz-b.z,u=b.c*x-b.s*z,v=b.s*x+b.c*z
    return Math.hypot(u-clamp(u,-b.w,b.w),v-clamp(v,-b.d,b.d))<radius-.02
  }
  function slide(dx:number,dz:number){
    const oldX=feet.x,oldZ=feet.z
    feet.x+=dx;feet.z+=dz
    for(let pass=0;pass<5;pass++){
      let contact=false,near=grid.near(feet.x,feet.z)
      for(let i=0;i<near.length;i++){
        const b=near[i]!
        if(b.hop&&!grounded&&feet.y>b.top-.12)continue
        const x=feet.x-b.x,z=feet.z-b.z
        const u=b.c*x-b.s*z,v=b.s*x+b.c*z
        if(Math.abs(u)>=b.w+radius || Math.abs(v)>=b.d+radius)continue
        const a=u-clamp(u,-b.w,b.w),h=v-clamp(v,-b.d,b.d)
        const distance=Math.hypot(a,h)
        if(distance>=radius-1e-8)continue
        // SL_50. Whoever came down on it walks off it: it holds nobody who is already in it.
        if(b.hop&&within(b,oldX,oldZ))continue
        if(!distance){feet.x=oldX;feet.z=oldZ;stop();return}
        const k=(radius-distance)/distance
        feet.x+=(b.c*a+b.s*h)*k
        feet.z+=(b.c*h-b.s*a)*k
        // Remove only the velocity into the wall. Retain motion along it
        // and never store a blocked sprint for the next change of heading.
        const nx=(b.c*a+b.s*h)/distance,nz=(b.c*h-b.s*a)/distance
        const inward=Math.min(0,nx*vx+nz*vz)
        vx-=nx*inward
        vz-=nz*inward
        // Numerical residue at a head-on corner must not build into drift.
        if(vx*vx+vz*vz<1e-16)stop()
        contact=true
        // Pushed into another cell: go on there, behind the same block.
        const next=grid.near(feet.x,feet.z)
        if(next!==near){near=next;i=near.indexOf(b)}
      }
      if(!contact)return
    }
    feet.x=oldX;feet.z=oldZ;stop()
  }
  // Integrate a change in velocity, including any time left at cruise
  // speed. The whole vector shares one rate, including diagonal input.
  function ramp(h:number,tx:number,tz:number,rate:number){
    const dx=tx-vx,dz=tz-vz
    const duration=Math.hypot(dx,dz)/rate
    const accelerating=Math.min(duration,h)
    const nextX=duration<=h ? tx : vx+dx*h/duration
    const nextZ=duration<=h ? tz : vz+dz*h/duration
    const moveX=nextX*h+(vx-nextX)*accelerating*.5
    const moveZ=nextZ*h+(vz-nextZ)*accelerating*.5
    vx=nextX
    vz=nextZ
    if(moveX || moveZ)slide(moveX,moveZ)
  }
  // Move toward the cruise velocity of one pace for h seconds.
  function drive(h:number,x:number,z:number,input:number,mode:Pace){
    const cruise=groundSpeed[mode]
    const speed=(cruise+(stairSpeed[mode]-cruise)*stairPace)/input
    const tx=x*speed,tz=z*speed
    // Split the velocity segment at its slowest point. A full reversal
    // brakes to zero first. A glancing turn keeps tangential momentum.
    const dx=tx-vx,dz=tz-vz
    const lengthSq=dx*dx+dz*dz
    const fraction=lengthSq ? clamp(-(vx*dx+vz*dz)/lengthSq,0,1) : 0
    const braking=Math.min(h,fraction*Math.sqrt(lengthSq)/brake)
    if(braking>0)ramp(braking,vx+fraction*dx,vz+fraction*dz,brake)
    if(h>braking)ramp(h-braking,tx,tz,mode==='walk'?walkAcceleration:sprintAcceleration)
  }
  function step(dt:number,x:number,z:number,sprint=false,jump=false){
    if(jump && grounded){velocity=4.6;grounded=false}
    // Integrate at most 6.7 cm per step, even on slow frames.
    const time=clamp(dt,0,.15),steps=Math.ceil(time*120)
    // Doors, vehicles and missions change the blocks between two steps.
    if(steps)grid.update(blocks)
    const amount=Math.hypot(x,z),input=Math.max(1,amount)
    // Releasing, easing off or reversing the input starts the walk again.
    const full=amount>=FULL_INPUT
    if(!full || x*lastX+z*lastZ<0)held=0
    lastX=x;lastZ=z
    for(let i=0;i<steps;i++){
      // Split the substep exactly where the run begins, so every frame
      // rate reaches the same position.
      const h=time/steps
      let left=h
      while(left>0){
        const mode:Pace=sprint?'sprint':held>=RUN_DELAY?'run':'walk'
        const span=mode==='walk' && full && held<RUN_DELAY?Math.min(left,RUN_DELAY-held):left
        // A head-on collision during drive must clear this interval too.
        if(full)held+=span
        pace=mode
        drive(span,x,z,input,mode)
        left-=span
      }
      const ground=height(feet)
      arrange(feet.y)
      if(grounded && Math.abs(ground-feet.y)<=.25)feet.y=ground
      else{
        feet.y+=velocity*h-6*h*h
        velocity-=12*h
        grounded=feet.y<=ground
        if(grounded){feet.y=ground;velocity=0}
      }
    }
    if(!full)pace=sprint?'sprint':'walk'
  }
  // The camera may be several metres uphill behind a descending player.
  // Sample the continuous incline above the noses to avoid camera bob.
  function stairClearance(x:number,z:number){
    const market=marketFloor(x,z,feet.y)
    if(market!==undefined)return market
    if(z< -127)return districtFloor(x,z,feet.y)??-Infinity
    if(z< -49){
      const local=cathedral.local({x,z})
      const stair=outsideCathedral(local.x,local.z)??passageFloor({x,z})
      if(stair!==undefined)return stair
    }
    for(const edge of galleries){
      if(building && building!==edge)continue
      const q=edge.local({x,z}),s=edge.stair
      const upper=q.x>s.x
      if(upper && level===0 || !upper && level===2)continue
      if(upper && level===1 && edge.local(feet).z>s.front)continue
      if(Math.abs(q.x-s.x-(upper?s.lane:-s.lane))>s.lane/2)continue
      if(q.z<s.back-2 || q.z>s.front+6)continue
      const depth=upper?q.z-s.back:s.front-q.z
      return .08+(upper?floor:0)+clamp(depth/s.going,0,s.steps)*s.rise+s.rise
    }
    return -Infinity
  }
  // Keep collider snapshots serializable for debug tooling.
  // The active collision floor can differ from the character's height on stairs.
  if(import.meta.env.DEV)Object.defineProperty(blocks,'debugFloor',{get:()=>level*floor})
  Object.defineProperty(blocks,'stairClearance',{value:stairClearance})
  Object.defineProperty(blocks,'arrange',{value:arrange})
  Object.defineProperty(blocks,'overhead',{value(p:Point){
    // On the deck of Puente Bolognesi its arches are under the feet, though it lies lower than Puente Grau.
    if(below(feet.y))return p.z>0&&!belowArch(feet.y)?undefined:soffit(p.x,p.z)
    for(const place of allThresholds()){
      const y=place.overhead(p)
      if(y!==undefined)return y
    }
    return undefined
  }})
  return {feet,step,stop,blocks,setObstacles,get airborne(){return !grounded},get pace(){return pace},get held(){return held}}
}
