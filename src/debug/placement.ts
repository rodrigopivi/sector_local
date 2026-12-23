import {catalinaFloor} from '../santaCatalina/layout'
import {marketFloor} from '../mercaderes/route'
import { createTraversal, radius, type Block } from '../traversal'

/** Bay counts and floor height passed to traversal, normally plaza.ts estimates. */
export interface Layout{readonly bays:Record<'Municipal'|'Flores'|'San Agustín',number>,readonly floor:number}

export type Placement=
  |{readonly ok:true,readonly clearance:number,readonly y:number}
  |{readonly ok:false,readonly reason:'below-ground'|'blocked'|'off-floor'|'invalid',readonly detail:string}

/** Smallest distance from a point to any collider footprint, in metres. */
export function clearance(x:number,z:number,blocks:readonly Block[]){
  let best=Infinity
  for(const b of blocks){
    const dx=x-b.x,dz=z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz
    const gap=Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d))
    if(gap<best)best=gap
  }
  return best
}

/**
 * Check a spawn against the live traversal rules before teleporting. The
 * point must be on built ground (not the fictional tunnels), clear of every
 * collider by the capsule radius and at the floor height traversal computes.
 */
export function checkPlacement(spawn:{x:number,y:number,z:number},layout:Layout):Placement{
  const {x,y,z}=spawn
  if(![x,y,z].every(Number.isFinite))return {ok:false,reason:'invalid',detail:'non-finite coordinates'}
  // The west approach lies below the plaza datum. Still reject tunnel spawns.
  if(y< -.02 && y<(catalinaFloor(x,z)??marketFloor(x,z,y)??0)-.02)return {ok:false,reason:'below-ground',detail:'y '+y+' m is below the built pavement'}
  const probe=createTraversal(layout.bays,layout.floor,{x,z})
  const gap=clearance(x,z,probe.blocks)
  if(gap<radius)return {ok:false,reason:'blocked',detail:'clearance '+gap.toFixed(3)+' m < radius '+radius+' m'}
  if(Math.abs(probe.feet.y-y)>.05)return {ok:false,reason:'off-floor',detail:'floor '+probe.feet.y+' m vs spawn '+y+' m'}
  return {ok:true,clearance:gap,y:probe.feet.y}
}
