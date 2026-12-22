import definition from '../../../content/districts/mercaderes/block-01.json'
import {market,runs} from '../../mercaderes/route'

const styles=['house','peach','gallery','display','shutters'] as const
export type OpeningPlan={
  id:string
  floors:number
  bays:number
  entry:number
  gallery:boolean
  lampInset:number
  shop:{door:number,pier:number}
}
function range(value:number,min:number,max:number,label:string){
  if(!Number.isFinite(value)||value<min||value>max)throw new Error('Invalid '+label)
}

// The mapped wall path owns the corners, sidewalk grade and collision.
// Split only within a straight run. Never span a bend with a flat façade.
export function compileBlock(data:typeof definition, walls=runs, crossing=market.crossings[0]!.x0){
  if(data.version!==1||data.block!==1)throw new Error('Unexpected Mercaderes block or version')
  range(data.shelter,0,2,'shelter')
  range(data.lampInset,.4,1.5,'lamp inset')
  range(data.shop.door,1.85,2.56,'shop doorway')
  range(data.shop.pier,.55,1,'shop pier')
  const ids=new Set<string>()
  // Keep metadata off the public parcel records used by the pilot.
  const plans=new Map<object,OpeningPlan>()
  const parcels=(['north','south'] as const).flatMap(side=>{
    // Original plaza returns extend past the route origin by different amounts.
    let start=side==='north'?86.6:89.7
    const face=data[side].map(({id,end:limit,height:h,seed,wash,style,floors,bays,entry})=>{
      if(typeof id!=='string'||!/^[a-z][a-z0-9-]*$/.test(id)||ids.has(id))throw new Error('Invalid lot id '+id)
      ids.add(id)
      const family=styles.find(s=>s===style)
      if(!family||typeof wash!=='string'||!/^([a-f0-9]{6})$/i.test(wash))throw new Error('Invalid finish '+id)
      const end=limit==='crossing'?crossing:limit
      if(typeof end!=='number'||!(end>start&&end<=crossing))throw new Error('Invalid extent '+id)
      const run=walls.find(r=>r.block===data.block&&r.side===side&&start>=r.a.x&&end<=r.b.x)
      if(!run)throw new Error('Lot crosses wall bend '+id)
      const {a,nx,nz,block}=run
      const x=(start+end)/2,z=a.z-(x-a.x)*nx/nz,width=(end-start)/Math.abs(nz)
      const shop=family==='display'||family==='shutters'
      if(![seed,floors,bays,entry].every(Number.isInteger)||seed<0||seed>0xffffffff||
        floors<1||floors>3||bays<2||entry<0||entry>=bays||shop&&floors!==1||
        family==='gallery'&&floors<2||family==='peach'&&(floors!==3||h!==13.2||width<12))
        throw new Error('Invalid opening plan or seed '+id)
      range(h,3.7*floors,(shop?6.5:5.5)*floors,'height '+id)
      range(width/bays,shop?Math.max(3.2,data.shop.door+data.shop.pier):3.15,5,'bay width '+id)
      const lot={block,side,start,end,x,z,nx,nz,width,h,seed,color:parseInt(wash,16),style:family}
      plans.set(lot,{id,floors,bays,entry,gallery:family==='gallery',lampInset:data.lampInset,shop:{...data.shop}})
      start=end
      return lot
    })
    if(start!==crossing)throw new Error('Incomplete '+side+' frontage')
    return face
  })
  return {parcels,plans,shelter:data.shelter,crossing}
}

export const blockOne=compileBlock(definition)
