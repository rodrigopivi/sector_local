// What one can stand on. Several floors may lie over one place, such as a
// bridge above a river bank, so a place alone has no single height.
import type {XYZ} from './units.ts'

/** A flat, convex piece, usually a triangle of `ribbon`. Its corners turn counter-clockwise seen from above. */
export interface Floor {readonly feature:string,readonly surface:string,readonly corners:readonly XYZ[]}
export interface Standing {readonly floor:Floor,readonly y:number}

/** Height of the plane of a piece. Uses the widest triangle of its corners. */
function plane(corners:readonly XYZ[],x:number,z:number):number {
  const a=corners[0]!
  let best=0,y=a[1]
  for (let i=1;i<corners.length-1;i++) {
    const b=corners[i]!,c=corners[i+1]!,ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],area=ux*vz-uz*vx
    if (Math.abs(area)<=Math.abs(best)) continue
    best=area
    y=a[1]+((x-a[0])*vz-(z-a[2])*vx)/area*(b[1]-a[1])+(ux*(z-a[2])-uz*(x-a[0]))/area*(c[1]-a[1])
  }
  return y
}
/** Inside or on the edge, seen from above. */
export function covers(corners:readonly XYZ[],x:number,z:number,slack=1e-6):boolean {
  return corners.every((a,i)=>{
    const b=corners[(i+1)%corners.length]!,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
    return l===0 || (dz*(x-a[0])-dx*(z-a[2]))/l>=-slack
  })
}
/** All floors over a place, the lowest first. */
export const floorsAt=(floors:readonly Floor[],x:number,z:number):Standing[]=>
  floors.filter(f=>covers(f.corners,x,z)).map(floor=>({floor,y:plane(floor.corners,x,z)})).sort((a,b)=>a.y-b.y)
/** The highest floor somebody at height `y` reaches, or undefined. `up` is the highest step, `down` the deepest drop that still counts as standing. */
export const standAt=(floors:readonly Floor[],x:number,z:number,y:number,up=.35,down=Infinity):Standing|undefined=>
  floorsAt(floors,x,z).filter(s=>s.y<=y+up && s.y>=y-down).at(-1)
