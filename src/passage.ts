import { lane, rearBlock } from './passageLayout'
import type { StreetBatch } from './streets'

// The chapel block is lower than the nave behind it. The gate is closed until
// ENV_25 aligns the interior threshold. All pieces share the street stone batch.
export function cathedralBlock(batch:StreetBatch){
  const {west,east,gate,rear,shops}=lane
  const stone=0xe4dccc,trim=0xf5eddd,grey=0xb5aa9b,iron=0x292929
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color=stone)=>
    batch.box(x,y,z,0,1,w,h,d,color,'ashlar')
  // Split actual mass at the gate. The leaves sit inside a deep reveal.
  const height=10.65,half=1.55
  for(const [l,r,far,near] of rearBlock){
    const mid=(l+r)/2,span=r-l
    if(l<gate && r>gate){
      for(const [a,b] of [[l,gate-half],[gate+half,r]] as const)
        box((a+b)/2,height/2-.02,(far+near)/2,b-a,height+.04,near-far)
      // Span the actual opening only. The full-height flanks already
      // cover the rest of this course on both sides of the block.
      box(gate,(height+4.5)/2,(far+near)/2,2*half,height-4.5,near-far)
      box(gate,2.24,rear+.55,2*half,4.52,.21,0x30231f)
      box(gate,2.24,rear+1.3,2*half,4.52,1,0x403432)
    }else{
      box(mid,height/2-.02,(far+near)/2,span,height+.04,near-far)
      // Return the base and projecting crown along the side streets.
      const wall=l===west?l:r
      for(const [y,w,h] of [[.32,.32,.69],[9.85,.37,.27],[10.63,.7,.24]] as const)
        // Stop the side courses at the masonry instead of casting
        // a second cap across its front and rear faces.
        box(wall+(l===west?-1:1)*w/4,y,(far+near)/2,w/2,h,near-far,y<1?grey:trim)
      for(let i=0;i<6;i++){
        const z=near-2.4-i*7.1
        box(wall,4.86,z,.45,9.77,1.08)
        box(wall,1,z,.59,.23,1.32,grey)
        box(wall,9.58,z,.63,.33,1.36,trim)
        if(i===5)continue
        const sign=l===west?-1:1
        box(wall+sign*.04,5.9,z-3.5,.1,2.5,1.22,0x34312d)
        box(wall,4.6,z-3.5,.55,.16,1.65,trim)
        for(let j=-2;j<=2;j++)box(wall+sign*.15,5.9,z-3.5+j*.24,.05,2.5,.038,iron)
      }
    }
  }
  const mid=(west+east)/2
  for(const [y,h,d] of [[9.84,.18,.27],[10.12,.26,.41],[10.56,.22,.65]] as const)
    box(mid,y,rear,east-west+.4,h,d,trim)
  for(const [a,b] of [[west,gate-half],[gate+half,east]] as const)
    box((a+b)/2,.33,rear,b-a,.72,.24,grey)
  // High grilled openings alternate with piers on the long sillar elevation.
  for(let i=-6;i<=6;i++){
    if(!i)continue
    const x=gate+i*7.65
    box(x,6.26,rear-.035,1.54,3.1,.09,0x393832)
    for(const sign of [-1,1]){
      box(x+sign*.85,6.27,rear,.18,3.26,.28,trim)
      box(x,6.27+sign*1.65,rear,2.03,.21,.45,trim)
      box(x,6.27+sign*.72,rear-.14,1.54,.045,.044,iron)
    }
    for(let j=-3;j<=3;j++)box(x+j*.21,6.26,rear-.12,.035,3.1,.04,iron)
  }
  // Paired leaves, iron straps, stone jambs, mouldings and a simple cross.
  for(const sign of [-1,1]){
    const x=gate+sign*1.84
    // The wall itself forms the inner reveal behind this facing.
    box(x,2.25,rear-.1125,.58,4.5,.225,trim)
    box(x,.47,rear,.76,.94,.61,grey)
    for(const y of [1,4.22,4.43])box(x,y,rear,.83,.14,.65,trim)
    for(const y of [.75,2.15,3.57]){
      batch.raised(gate+sign*.78,y,rear+.422,0,-1,1.32,1.18,0x563e30,0)
      box(gate+sign*.78,y+.56,rear+.38,1.49,.065,.035,iron)
    }
    box(gate+sign*.18,1.46,rear+.34,.1,.32,.105,0xb58d54)
  }
  for(const [y,w,h,d] of [[4.7,4.4,.4,.52],[5.05,4.85,.23,.74],[5.26,5.05,.15,.83]] as const)
    box(gate,y,rear,w,h,d,trim)
  box(gate,5.5,rear-.13,.8,.34,.46,grey)
  box(gate,6.48,rear-.23,.19,1.75,.22,trim)
  box(gate,6.82,rear-.21,1.08,.18,.19,trim)
  // Solid end returns between the new shop row and the background terrace.
  // Begin behind the 1.364 m shop backing, keeping the same far edge.
  const end=shops-6.8,start=shops-1.364
  for(const [x,h] of [[west+.34,6.1],[east-.34,7.4]] as const)
    box(x,(h-.05)/2,(start+end)/2,.68,h+.05,start-end)
}
