import {mercaderes,seam} from './layout'

export const market=mercaderes()
// End the floor at the physical face. The traversal capsule supplies its
// own radius when it hits this rail, including during a sprint jump.
export const marketRoute=market.stage('full',0)
export function marketFloor(x:number,z:number){
  if(x<=seam.x||x>marketRoute.face)return undefined
  return marketRoute.floor(x,z)
}

export function marketName(x:number,z:number){
  if(marketFloor(x,z)===undefined)return undefined
  const {junction:j,north,south}=market.section(x)
  if(j && z<north)return 'Calle '+j.north
  if(j && z>south)return 'Calle '+j.south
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
