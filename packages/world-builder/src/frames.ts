// Places inside places: a house in a street, a door in a house.
import {wrapYaw,type XYZ} from './units.ts'

/** Position and turn in the frame around it. Frames never lean or grow. */
export interface Frame {readonly x:number,readonly y:number,readonly z:number,readonly yaw:number}
export const WORLD:Frame=Object.freeze({x:0,y:0,z:0,yaw:0})

/** From a frame to the one around it. */
export function outward(f:Frame,[x,y,z]:XYZ):XYZ {
  const c=Math.cos(f.yaw),s=Math.sin(f.yaw)
  return [f.x+c*x+s*z,f.y+y,f.z-s*x+c*z]
}
/** Into a frame from the one around it. */
export function inward(f:Frame,[x,y,z]:XYZ):XYZ {
  const c=Math.cos(f.yaw),s=Math.sin(f.yaw),dx=x-f.x,dz=z-f.z
  return [c*dx-s*dz,y-f.y,s*dx+c*dz]
}
/** A frame that stands in `parent`, seen from outside `parent`. */
export function within(parent:Frame,child:Frame):Frame {
  const [x,y,z]=outward(parent,[child.x,child.y,child.z])
  return {x,y,z,yaw:wrapYaw(parent.yaw+child.yaw)}
}
