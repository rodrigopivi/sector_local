// Registration point for development hooks. Callers guard every call with
// import.meta.env.DEV, so production builds drop both the calls and this module.
import type { createTraversal } from '../traversal'

export interface WalkHook{
  /** The live traversal while walking, otherwise undefined. */
  readonly player:ReturnType<typeof createTraversal>|undefined
  readonly yaw:number
  /** Release every held action, the joystick and pending clicks. */
  release():void
  /** Start walking if needed and restart traversal at a validated point. */
  place(x:number,z:number,yaw:number):{x:number,y:number,z:number}
}

let walk:WalkHook|undefined
export function registerWalk(hook:WalkHook){walk=hook}
export function walkHook(){return walk}
