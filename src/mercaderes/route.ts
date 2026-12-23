import {mercaderes,seam} from './layout'
import {opened,sunatCorner} from '../jerusalen/mode'
import {jerusalenFloor,jerusalenName} from '../jerusalen/layout'
import {openedMoran} from '../moran/mode'
import {moranFloor,moranName} from '../moran/layout'
import {openedGrau} from '../grau/mode'
import {grauFloor,grauName} from '../grau/layout'
import {openedChili} from '../chili/mode'
import {chiliFloor,chiliName} from '../chili/layout'
import {openedBolivar} from '../bolivar/mode'
import {bolivarFloor,bolivarName} from '../bolivar/layout'

// Allow an extra north-side furniture band beyond the wide plaza return.
const bay={north:5.6}
export const market=mercaderes({blocks:[bay,bay,bay,bay],...(opened?{northEast:sunatCorner}:{})})
// End the floor at the physical face. The traversal capsule supplies its
// own radius when it hits this rail, including during a sprint jump.
export const marketRoute=market.stage('full',0)
/** The height of the feet tells the bridge from the road under it (ENV_77). */
export function marketFloor(x:number,z:number,feet?:number){
  if(opened){
    const y=jerusalenFloor(x,z)
    if(y!==undefined)return y
  }
  if(openedMoran){
    const y=moranFloor(x,z)
    if(y!==undefined)return y
  }
  if(openedGrau){
    const y=grauFloor(x,z)
    if(y!==undefined)return y
  }
  if(openedChili){
    const y=chiliFloor(x,z,feet)
    if(y!==undefined)return y
  }
  if(openedBolivar){
    const y=bolivarFloor(x,z)
    if(y!==undefined)return y
  }
  if(x<=seam.x||x>marketRoute.face)return undefined
  return marketRoute.floor(x,z)
}

export function marketName(x:number,z:number,feet?:number){
  const open=opened?jerusalenName(x,z):undefined
  if(open)return open
  const south=openedMoran?moranName(x,z):undefined
  if(south)return south
  const far=openedGrau?grauName(x,z):undefined
  if(far)return far
  const river=openedChili?chiliName(x,z,feet):undefined
  if(river)return river
  const west=openedBolivar?bolivarName(x,z):undefined
  if(west)return west
  if(marketFloor(x,z)===undefined)return undefined
  const {junction:j,north,south:near}=market.section(x)
  if(j && z<north)return 'Calle '+j.north
  if(j && z>near)return 'Calle '+j.south
  return 'Calle Mercaderes'
}

// Inward normals on the two street faces. Back the joinery with the
// very same line used to constrain the player and follow camera.
export const runs=marketRoute.lots.flatMap(({side,wall,block})=>wall.slice(1).map((b,i)=>{
  const a=wall[i]!,dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  const sign=side==='north'?1:-1
  const nx=-sign*dz/length,nz=sign*dx/length
  return {block,side,a,b,nx,nz,length,yaw:-Math.atan2(dz,dx)}
}))

// Keep the shop walk, the centre and the sightline at the bank open.
// These are design locations in metres, not surveyed furniture.
function row(xs:number[],width:number,depth:number,height:number){
  return xs.map(x=>{
    const s=market.section(x),z=s.north+2.99
    return {x,z,width,depth,yaw:0,y:s.y,top:s.y+height}
  })
}
export const seats=row([104,164,242,282,349,392,460,501],2.1,.72,1.12)
export const lamps=row([109,152,236,271,336,399,469,520],.7,.7,5.3)
export const tubs=row([101.7,106.3,133,161.6,197,239.7,244.3,265,284.3,
  324,346.7,351.3,372,389.7,413,457.7,462.3,486,503.3,528],1.34,.98,.62)
export const furnishings=[...seats,...lamps,...tubs]
