import type {Block} from '../../traversal'

type Position={x:number,y:number,z:number}

// Intersect the horizontal camera boom with each expanded, oriented footprint.
// Low props need clearance only when looking up from near ground level.
export function clearance(p:Position,dx:number,dz:number,distance:number,low:number,blocks:Block[]){
  let limit=distance
  for(const b of blocks){
    if(low>b.top+.18)continue
    const x=p.x-b.x,z=p.z-b.z
    const u=x*b.c-z*b.s,v=x*b.s+z*b.c
    const w=b.w+.15,d=b.d+.15
    if(Math.abs(u)>w+limit || Math.abs(v)>d+limit)continue
    const du=dx*b.c-dz*b.s,dv=dx*b.s+dz*b.c
    if(Math.abs(du)<1e-8 && Math.abs(u)>w)continue
    if(Math.abs(dv)<1e-8 && Math.abs(v)>d)continue
    const l=Math.abs(du)<1e-8?-Infinity:(-w-u)/du
    const r=Math.abs(du)<1e-8?Infinity:(w-u)/du
    const f=Math.abs(dv)<1e-8?-Infinity:(-d-v)/dv
    const k=Math.abs(dv)<1e-8?Infinity:(d-v)/dv
    const enter=Math.max(0,Math.min(l,r),Math.min(f,k))
    const leave=Math.min(limit,Math.max(l,r),Math.max(f,k))
    if(enter<=leave)limit=enter
  }
  return limit
}
