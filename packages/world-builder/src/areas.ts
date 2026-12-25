// Areas of flat rings, also with inner corners and holes.
import type {XZ} from './units.ts'

export interface Area {readonly ring:readonly XZ[],readonly holes?:readonly (readonly XZ[])[]}
/** Positive for a ring that turns counter-clockwise seen from above. */
export const ringArea=(ring:readonly XZ[]):number=>ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length]!;return sum+(a[1]*b[0]-a[0]*b[1])/2},0)

const side=(a:XZ,b:XZ,p:XZ)=>(b[1]-a[1])*(p[0]-a[0])-(b[0]-a[0])*(p[1]-a[1])
/** The part of a ring inside a convex ring that turns counter-clockwise. */
export function clip(ring:readonly XZ[],convex:readonly XZ[]):XZ[] {
  let out=[...ring]
  convex.forEach((a,i)=>{
    const b=convex[(i+1)%convex.length]!,from=out
    out=[]
    from.forEach((p,k)=>{
      const q=from[(k+1)%from.length]!,u=side(a,b,p),v=side(a,b,q)
      if (u>=0) out.push(p)
      if ((u>0 && v<0) || (u<0 && v>0)) { const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]) }
    })
  })
  return out
}
/** Square metres two rings share. The second is taken as triangles around its first corner, added and subtracted, so both may have inner corners. */
function shared(a:readonly XZ[],b:readonly XZ[]):number {
  let sum=0
  for (let i=1;i<b.length-1;i++) {
    const t=[b[0]!,b[i]!,b[i+1]!],area=ringArea(t)
    if (area) sum+=Math.sign(area)*Math.abs(ringArea(clip(a,area>0?t:t.reverse())))
  }
  return Math.abs(sum)
}
export const areaOfArea=(a:Area):number=>Math.abs(ringArea(a.ring))-(a.holes??[]).reduce((sum,h)=>sum+Math.abs(ringArea(h)),0)
/** Square metres two areas share. */
export function overlap(a:Area,b:Area):number {
  if (apart(a.ring,b.ring)) return 0
  let sum=0
  for (const [p,u] of [[a.ring,1],...(a.holes??[]).map(h=>[h,-1] as const)] as const) for (const [q,v] of [[b.ring,1],...(b.holes??[]).map(h=>[h,-1] as const)] as const) sum+=u*v*shared(p,q)
  return sum
}
const apart=(a:readonly XZ[],b:readonly XZ[])=>([0,1] as const).some(k=>{
  const u=a.map(p=>p[k]),v=b.map(p=>p[k])
  return Math.max(...u)<=Math.min(...v) || Math.max(...v)<=Math.min(...u)
})
/** Whether a ring crosses or touches itself. */
export function simple(ring:readonly XZ[]):boolean {
  if (ring.length<3) return false
  return ring.every((a,i)=>{
    const b=ring[(i+1)%ring.length]!
    return ring.every((c,j)=>{
      if (j<=i+1 || (i===0 && j===ring.length-1)) return true
      const d=ring[(j+1)%ring.length]!,p=side(a,b,c),q=side(a,b,d),r=side(c,d,a),s=side(c,d,b)
      return !(p*q<=0 && r*s<=0 && Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0])) && Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1])))
    })
  })
}
