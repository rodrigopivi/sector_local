// GEN_55. Every rail at the end of a street that was written in code. A street of content/streets that begins at one of
// them opens it. Plain data. src/barriers.ts draws those that stay shut and stops the player there.
import {district} from './sanFrancisco/contracts'
import {market,marketRoute} from './mercaderes/plan'
import {closures as jerusalen,street as onJerusalen} from './jerusalen/layout'
import {closures as moran,street as onMoran,thomas} from './moran/layout'
import {closures as grau,street as onGrau} from './grau/layout'
import {closures as chili} from './chili/layout'
import {closures as bolivar} from './bolivar/layout'

/** `paved` tells how far the older paving goes on past the rail, in metres. That of a data street begins there, 4 cm before
    its end. `road` is the height of the older road and `kerb` that of its kerb. A data street goes on from both without a step. */
export type Rail={readonly paved?:number,readonly road?:(x:number,z:number)=>number,readonly kerb?:number,readonly id?:string,readonly axis:'x'|'z',readonly at:number,readonly lo:number,readonly hi:number,readonly side?:number,readonly flush?:boolean,readonly level?:(x:number,z:number)=>number}
/** Level streets that leave the plaza. */
const plaza={kerb:district.profile.curbHeight,road:()=>onMoran()}
export const rails:readonly Rail[]=[
  ...marketRoute.closures.filter(e=>!market.crossings[0]!.returns.some(r=>r===e)),{id:'la-merced',axis:'z',at:64,lo:-56,hi:-44.3,...plaza},
  {...thomas,...plaza},...moran.map(r=>({...r,paved:-.04,kerb:district.profile.curbHeight,road:()=>onMoran()})),
  ...jerusalen.map(r=>({...r,paved:.46,kerb:district.profile.curbHeight,road:(_:number,z:number)=>onJerusalen(z)})),
  ...grau.filter(e=>e.id!=='puente-grau-west').map(r=>({...r,paved:r.id==='jerusalen-5'?.96:-.04,kerb:district.profile.curbHeight,road:onGrau})),...chili.filter(e=>e.id!=='bolivar-south'&&e.id!=='villalba-zela'),...bolivar,
]
