// Which lines can be the nearest one to a point? For broken lines that never change.
//
// Plain numbers in metres, in the plane of x and z. Each square of the plane
// keeps the few pieces that can be nearest to some point in it. A square is
// worked out when it is first asked for.

export interface Segment{ax:number,az:number,bx:number,bz:number}

const span=1<<20

/**
 * The pieces that can be nearest to (x, z), in the order of the list. Ties are
 * kept, so the first of the nearest is the same as in the whole list.
 */
export function nearestSegments<T>(list:readonly T[],line:(item:T)=>Segment,cell=8){
  const cells=new Map<number,readonly T[]>(),lines=list.map(line)
  return function near(x:number,z:number):readonly T[]{
    const i=Math.floor(x/cell),j=Math.floor(z/cell),k=i*span+j,have=cells.get(k)
    if(have)return have
    const X=(i+.5)*cell,Z=(j+.5)*cell
    const far=lines.map(({ax,az,bx,bz})=>{
      const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((X-ax)*dx+(Z-az)*dz)/(dx*dx+dz*dz||1)))
      return Math.hypot(X-ax-t*dx,Z-az-t*dz)
    })
    // From the middle to a corner every distance changes by at most half the diagonal.
    const most=Math.min(...far)+cell*Math.SQRT2+1e-6,found=list.filter((_,n)=>far[n]!<=most)
    cells.set(k,found)
    return found
  }
}
