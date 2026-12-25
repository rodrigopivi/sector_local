// Units, axes and tolerances of everything in this package.
//
// Metres. +X east, +Y up, −Z north. Yaw in radians around +Y, 0 looks to −Z,
// growing yaw turns to the left. Heights are metres above the datum of the
// world, whatever the author takes as zero. Triangles turn counter-clockwise
// seen from outside.

export type XZ=readonly [x:number,z:number]
export type XYZ=readonly [x:number,y:number,z:number]

/**
 * The grid all finished points lie on: 1/1024 m, about a millimetre. Up to
 * 8 km from its origin such a number is exact in 32 bits, and sums of them are
 * exact in 64. Two sectors with different origins therefore meet in the very
 * same point.
 */
export const GRID=1/1024
/** Farthest a point of a shape may lie from the origin of the shape. */
export const REACH=8192
/** Points nearer than this are one point. */
export const SAME=GRID*2
export const snap=(v:number):number=>Math.round(v*1024)/1024||0
export const snapPoint=([x,y,z]:XYZ):XYZ=>[snap(x),snap(y),snap(z)]

/** Yaw in (−π, π]. */
export function wrapYaw(yaw:number):number {
  const a=yaw%(2*Math.PI)
  return a<=-Math.PI ? a+2*Math.PI : a>Math.PI ? a-2*Math.PI : a
}
/** Yaw that looks along a direction. */
export const yawOf=(dx:number,dz:number):number=>wrapYaw(Math.atan2(-dx,-dz))
/** The direction a yaw looks to, and the one to its left. */
export const facing=(yaw:number):XZ=>[-Math.sin(yaw)||0,-Math.cos(yaw)||0]
export const leftOf=([dx,dz]:XZ):XZ=>[dz,-dx]
