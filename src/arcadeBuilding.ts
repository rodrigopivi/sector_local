import type { StairPlan } from './portalStairs'
// Depth beyond the covered walk in metres. These are design estimates, not
// parcel measurements. The plaza edge and the two cross streets stay fixed.
export const buildingDepth={'San Agustín':16,Flores:18,Municipal:15}
export const frontage=-5.75
type Box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>void
const trim=0xf3ede0, base=0x999085, iron=0x302f2b
const sides=[-1,1]

// Two storeys enclosing the commercial bays. Side elevations have openings
// cut through the masonry, with shutters and joinery behind the street plane.
export function arcadeBuilding(name:keyof typeof buildingDepth,length:number,floor:number,
                               stair:StairPlan,stone:Box,joinery:Box){
  const depth=buildingDepth[name],rear=frontage-depth,mid=(rear+frontage)/2
  const half=length/2,roof=2*floor
  const tint=name==='Flores'?0xebe2d1:name==='Municipal'?0xe1dcd1:0xd4c9b7
  const frame=name==='Flores'?0x734739:name==='Municipal'?0x4d493f:0x355052
  const count=Math.round(depth/4),pitch=depth/count
  // Cut only the rising flight from each plate. The other side
  // of the well remains solid at that elevation.
  // The plates end 2 cm inside the outer walls. Ending in their plane, the edge
  // of each plate flickered as a dark band round the building (ENV_90).
  const inner=half-.02,edge0=rear+.02
  stone(0,-.12,(edge0+frontage)/2,2*inner,.4,frontage-edge0,0xb7ae9f)
  const {front,back,lane}=stair
  for(const y of [floor,roof]){
    const x=stair.x+(y===floor?-lane:lane)
    const plate=(a:number,b:number,c:number,d:number)=>
      stone((a+b)/2,y-.12,(c+d)/2,b-a,.4,d-c,0xb7ae9f)
    plate(-inner,x-lane/2,edge0,frontage)
    plate(x+lane/2,inner,edge0,frontage)
    plate(x-lane/2,x+lane/2,edge0,back)
    plate(x-lane/2,x+lane/2,front,frontage)
  }
  // The rear wall runs between the side walls, which show their own ends (ENV_90).
  stone(0,floor,rear+.18,length-1.16,roof,.36,tint)
  stone(0,roof+.38,rear+.16,length-.68,.62,.32,tint)
  stone(0,roof+.73,rear+.16,length+.14,.12,.46,trim)
  for(const sign of sides){
    const edge=sign*half
    // Build from the street face inward, with positive offsets toward the street.
    function wall(z:number,y:number,v:number,w:number,h:number,d:number,c:number,wood=false){
      const box=wood?joinery:stone
      box(edge+sign*v,y,z,d,h,w,c)
    }
    // Continue the gallery rail around the open end, above the street passage.
    for(const y of [.24,1.19])wall(-2.78,floor+y,.14,4.7,.085,.09,iron,true)
    for(let k=-11;k<=11;k++)wall(-2.78+k*.206,floor+.67,.14,.038,1.1,.038,iron,true)
    wall(mid,.045,.35,depth+.9,.115,1.46,base)
    wall(mid,roof+.38,-.17,depth,.62,.34,tint)
    for(const y of [floor,roof]){
      wall(mid,y-.38,.01,depth,.14,.22,base)
      wall(mid,y-.19,.06,depth+.12,.23,.39,trim)
      wall(mid,y,.12,depth+.25,.13,.53,trim)
    }
    wall(mid,roof+.73,0,depth,.12,.52,trim)
    for(let i=0;i<=count;i++){
      const z=frontage-i*pitch
      const end=i===0||i===count
      const axis=z+(i===0?-.36:i===count ? .36:0)
      // Project the leading pilaster past the storefront. Its end cap
      // previously occupied the same plane as the front of the last bay.
      // The last one stands out behind the rear wall in the same way.
      wall(axis+(i===0?.035:i===count?-.035:0),floor,.04,end?.79:.38,roof,.18,trim)
      wall(axis,.53,.11,end ? .85:.57,.88,.28,base)
      for(const y of [floor,roof]){
        wall(axis,y-.61,.12,end ? .86:.58,.24,.32,trim)
        wall(axis,y+.37,.05,.52,.61,.45,tint)
        wall(axis,y+.69,.07,.67,.12,.55,trim)
      }
    }
    for(let i=0;i<count;i++){
      const z=frontage-(i+.5)*pitch
      for(const y of [0,floor]){
        const entry=!y && i===(sign===1?1:count-2)
        const sill=entry ? .14:y?1.05:1.24, top=y?4.28:4.43
        const width=entry?2.19:y?1.61:1.42
        const h=top-sill,center=y+(sill+top)/2
        const side=(pitch-width)/2
        // The shop wall already fills the first 42 cm. Shorten only
        // the leading return so the window centres stay on their axes.
        const inset=i===0?.42:0
        wall(z-inset/2,y+sill/2,-.29,pitch-inset,sill,.58,tint)
        wall(z-inset/2,y+(floor+top)/2,-.29,pitch-inset,floor-top,.58,tint)
        for(const a of sides){
          const span=side-(a>0?inset:0)
          wall(z+a*(width+span)/2,center,-.29,span,h,.58,tint)
          // Start at the masonry face. Avoid a second inner jamb in the reveal.
          wall(z+a*(width+.2)/2,center,.0625,.20,h,.125,trim)
        }
        if(!entry && !y)wall(z,.46,.02,pitch,.75,.13,base)
        else if(entry)for(const a of sides)wall(z+a*(width+side+.2)/2,.46,.0425,side-.2,.75,.085,base)
        const balcony=y && i>0 && i<count-1 && (name!=='Flores'||i%2===1)
        if(!balcony)wall(z,y+sill,.09,width+.52,.17,.37,trim)
        wall(z,y+top+.12,.09,width+.49,.24,.18,trim)
        wall(z,y+top+.28,.11,width+.73,.11,.41,trim)
        wall(z,center,-.62,width+.06,h+.11,.13,entry?frame:0x243035,true)
        for(const a of sides)wall(z+a*width*.461,center,-.51,.12,h,.14,frame,true)
        wall(z,center,-.51,.09,h,.14,frame,true)
        wall(z,y+top-.67,-.47,width,.105,.13,frame,true)
        if(entry){
          for(const a of sides)for(let j=0;j<3;j++)
            wall(z+a*width*.25,.79+j*1.07,-.51,width*.39,.92,.08,0x50392b,true)
        }else{
          for(let k=-3;k<=3;k++)wall(z+k*width*.132,center,-.09,.034,h,.034,iron,true)
          for(const offset of [.42,h-.42])wall(z,y+sill+offset,-.09,width,.043,.05,iron,true)
        }
        if(y && name==='Municipal'){
          wall(z,y+top+.49,.05,.32,.42,.32,trim)
          wall(z,y+top+.72,.11,.44,.09,.4,trim)
        }
        if(balcony){
          wall(z,y+sill,.37,width+.76,.2,.97,trim)
          for(const a of sides){
            wall(z+a*.78,y+sill-.24,.23,.22,.33,.55,tint)
            wall(z+a*(width+.5)/2,y+sill+.97,.41,.054,.07,.84,iron,true)
          }
          for(let j=-6;j<=6;j++)wall(z+j*(width+.5)/12,y+sill+.53,.82,.043,.92,.043,iron,true)
          for(const offset of [.22,.97])wall(z,y+sill+offset,.82,width+.59,.074,.084,iron,true)
        }
      }
    }
  }
  // Raised roof sections behind the parapet break up the long flat span.
  for(const s of sides){
    const x=s*length*.28,w=length*.24
    stone(x,roof+.63,mid,w,1.16,depth*.51,tint)
    stone(x,roof+1.25,mid,w+.36,.16,depth*.51+.36,trim)
    for(let j=-3;j<=3;j++)
      joinery(x+j*w/8,roof+.81,mid+depth*.255,1.7,.53,.09,0x414447)
  }
}
