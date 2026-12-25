// The centre line of a street, with its height, and everything beside it.
import {fail,pointer} from 'gen-core'
import {SAME,leftOf,snapPoint,type XYZ,type XZ} from './units.ts'

export type LinePoint=readonly [x:number,z:number,height:number]
export interface Station {
  readonly x:number,readonly y:number,readonly z:number
  /** Unit direction of the line, seen from above. */
  readonly along:XZ
  readonly left:XZ
  /** Metres up for each metre forward. */
  readonly slope:number
}
export interface Line {
  readonly points:readonly LinePoint[]
  /** Metres from the start to each point, seen from above. */
  readonly stations:readonly number[]
  readonly length:number
  at(s:number):Station
  /** The nearest place of the line. `out` is positive to its left. */
  nearest(x:number,z:number):{readonly s:number,readonly out:number,readonly distance:number}
  /** The corner of a strip `out` metres to the left of point `i`. Both sides keep their width in a bend. */
  corner(i:number,out:number):XYZ
}
/** A bend may turn at most this far. A sharper one is two streets. */
export const MAX_TURN=Math.PI*.75

export function line(points:readonly LinePoint[],at=''):Line {
  if (points.length<2) fail('line',at,'Expected at least two points')
  const parts=points.slice(1).map((b,i)=>{
    const a=points[i]!,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
    if (!(length>SAME)) fail('line',at+pointer(i+1),'Lies on the point before it')
    return {a,b,length,along:[dx/length,dz/length] as XZ,slope:(b[2]-a[2])/length}
  })
  parts.slice(1).forEach((p,i)=>{
    const q=parts[i]!.along
    if (p.along[0]*q[0]+p.along[1]*q[1]<Math.cos(MAX_TURN)) fail('line',at+pointer(i+1),'Turns too sharply')
  })
  const stations=parts.reduce<number[]>((all,p)=>[...all,all.at(-1)!+p.length],[0]),length=stations.at(-1)!
  const place=(i:number,d:number):Station=>{
    const {a,along,slope}=parts[i]!
    return {x:a[0]+along[0]*d,y:a[2]+slope*d,z:a[1]+along[1]*d,along,left:leftOf(along),slope}
  }
  return {
    points,stations,length,
    at(s) {
      const inside=Math.min(length,Math.max(0,s))
      let i=0
      while (i<parts.length-1 && inside>=stations[i+1]!) i++
      return place(i,inside-stations[i]!)
    },
    nearest(x,z) {
      let best={s:0,out:0,distance:Infinity}
      parts.forEach((p,i)=>{
        const dx=x-p.a[0],dz=z-p.a[1],d=Math.min(p.length,Math.max(0,dx*p.along[0]+dz*p.along[1]))
        const distance=Math.hypot(dx-p.along[0]*d,dz-p.along[1]*d)
        if (distance<best.distance) best={s:stations[i]!+d,out:dx*p.along[1]-dz*p.along[0]<0?-distance:distance,distance}
      })
      return best
    },
    corner(i,out) {
      const p=points[i]!,u=leftOf(parts[Math.max(0,i-1)]!.along),v=leftOf(parts[Math.min(parts.length-1,i)]!.along)
      const x=u[0]+v[0],z=u[1]+v[1],k=2/(x*x+z*z)*out
      return [p[0]+x*k,p[2],p[1]+z*k]
    },
  }
}

/**
 * The strip between two distances to the left of a line, as flat triangles.
 * On a slope the four corners of a part beside a bend do not lie in one
 * plane. Triangles are always flat, so what is drawn is what one walks on.
 */
export function ribbon(l:Line,right:number,left:number,lift=0):XYZ[][] {
  const up=([x,y,z]:XYZ):XYZ=>snapPoint([x,y+lift,z])
  return l.points.slice(1).flatMap((_,i)=>{
    const a=up(l.corner(i,right)),b=up(l.corner(i+1,right)),c=up(l.corner(i+1,left)),d=up(l.corner(i,left))
    return [[a,b,c],[a,c,d]]
  })
}
