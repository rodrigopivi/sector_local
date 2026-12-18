// ANIM_06 • Read-only ground heights for placing the protagonist's feet.
//
// The movement capsule keeps using traversal.ts. This sampler repeats the
// ground-level part of its height rules from the same exported layout data,
// without the floor-selection state or collision side effects, so each shoe
// can rest on the step or curb under it rather than on the capsule's height.
// tests/footPlant.test.mjs checks it against createTraversal on a grid.
//
// Portal stair flights and the upper arcade floors are left to the existing
// stair solver: the sampler returns undefined there.
import plan from '../tasks/evidence/REF_01/plan.json'
import { frontage as shopFront } from './arcadeBuilding'
import { bayLayout } from './bays'
import { frontage, portalDimensions, stairPlan } from './portalStairs'
import { cathedral, passageFloor } from './traversal'
import { cornerHeight, corners, naveRear } from './passageLayout'

type Point={x:number,z:number}
// Metres before a flight where traversal starts braking (STAIR_BRAKE there).
const STAIR_BRAKE=1.6
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
function inside(p:Point,ring:number[][]){
  let hit=false
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1]! as [number,number]
    const [u,v]=ring[i]! as [number,number]
    if((z>p.z)!==(v>p.z) && p.x<x+(p.z-z)*(u-x)/(v-z))hit=!hit
  }
  return hit
}

export function groundSampler({bays,floor}=portalDimensions){
  const galleries=Object.entries(bays).map(([name,count])=>{
    const edge=frontage(name as keyof typeof bays)
    const {centers,pitch}=bayLayout(edge.length,count,floor)
    return {...edge,stair:stairPlan(centers,pitch,floor)}
  })
  const lawns=Object.values(plan.lawns)
  const forecourt=plan.forecourt[391465238]
  const plaza=plan.plaza[23811932]
  /** Ground height at street level, or undefined on a portal flight. */
  return function ground(p:Point):number|undefined{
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
    const {x,z}=cathedral.local(p)
    const street=passageFloor(p)
    if(street!==undefined)return street
    if(Math.abs(x)<=46.2 && z>=naveRear && z<15.4){
      if(z<=0)return .43
      if(Math.min(Math.abs(x),Math.abs(Math.abs(x)-38))<3.2){
        if(z<=1.355)return .428
        if(z<=1.835)return .313
        if(z<=2.315)return .198
      }
      return .11
    }
    for(const edge of galleries){
      const q=edge.local(p)
      if(Math.abs(q.x)<=edge.length/2+.4 && q.z>=-5.8 && q.z<1.82)return .101
    }
    if(inside(p,forecourt))return .12
    for(const {inner,join,start,end} of corners){
      if(p.z>=start && p.z<=end && (p.x-inner)*(p.x-join)<=0)return cornerHeight(end,p.z)
    }
    if(!inside(p,plaza))return -.01
    for(const ring of lawns)if(inside(p,ring))return .23
    return .055
  }
}
export type GroundSampler=ReturnType<typeof groundSampler>

/** Sole sample points along the foot in its own frame, metres. −Z is the toe. */
export const sole={heel:.07,ball:-.1,toe:-.17,ankle:.099}

/**
 * Height of one shoe's sole relative to the movement root. Samples heel,
 * ball and toe at world XZ. On a single continuous surface the shoe follows
 * its slope. Across a step edge it rests on the highest support so it never
 * sinks into a riser. Samples that are undefined, or more than one riser
 * away from the root, are ignored so upper floors and flights stay flat.
 */
export function footSupport(ground:GroundSampler,x:number,z:number,dirX:number,dirZ:number,rootY:number){
  let h:number[]=[],any=false
  for(const along of [sole.heel,sole.ball,sole.toe]){
    const y=ground({x:x-dirX*along,z:z-dirZ*along})
    if(y!==undefined && Math.abs(y-rootY)<=.3){h.push(y);any=true}
    else h.push(NaN)
  }
  if(!any)return {offset:0,pitch:0}
  const [heel,ball,toe]=h as [number,number,number]
  if([heel,ball,toe].some(Number.isNaN)){
    const top=Math.max(...h.filter(v=>!Number.isNaN(v)))
    return {offset:top-rootY,pitch:0}
  }
  // A straight line through all three samples means one sloped surface.
  const span=sole.heel-sole.toe,expected=heel+(toe-heel)*(sole.heel-sole.ball)/span
  if(Math.abs(ball-expected)<.004){
    const pitch=clamp(Math.atan2(toe-heel,span),-.35,.35)
    // Height under the ankle on that line.
    return {offset:heel+(toe-heel)*sole.heel/span-rootY,pitch}
  }
  return {offset:Math.max(heel,ball,toe)-rootY,pitch:0}
}
