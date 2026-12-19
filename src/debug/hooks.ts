// Registration point for development hooks. Callers guard every call with
// import.meta.env.DEV, so production builds drop both the calls and this module.
import type { createTraversal } from '../traversal'

export interface WalkHook{
  /** The live traversal while walking, otherwise undefined. */
  readonly player:ReturnType<typeof createTraversal>|undefined
  readonly yaw:number
  /** Release every held action, the joystick and pending clicks. */
  release():void
  /** Start walking if needed and restart traversal at a validated point. Gets off any bicycle first. */
  place(x:number,z:number,yaw:number):{x:number,y:number,z:number}
  /** Bicycle riding (CORE_13). */
  readonly ride:RideHook
}

/** Live riding state, JSON-serialisable. */
export interface BikeState{
  bike:string,phase:'off'|'mounting'|'riding'|'dismounting',
  x:number,y:number,z:number,yaw:number,speed:number,steer:number,bars:number,lean:number,cadence:number,
  standing:boolean,footDown:boolean,surface:string,stopped:string|null
}
export interface RideHook{
  /** Get on the parked bicycle within reach, as the E key does. */
  mount():boolean
  /** Ask to get off: 'ok', 'moving' (stop first) or 'none'. */
  dismount():'ok'|'moving'|'none'
  readonly state:BikeState|null
  /** The parked bicycle within reach, if any. */
  readonly near:string|null
  readonly moved:{id:string,x:number,z:number,yaw:number}[]
}

let walk:WalkHook|undefined
export function registerWalk(hook:WalkHook){walk=hook}
export function walkHook(){return walk}
