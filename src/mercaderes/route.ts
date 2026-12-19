import {mercaderes,seam} from './layout'

export const market=mercaderes()
// End the floor at the physical face. The traversal capsule supplies its
// own radius when it hits this rail, including during a sprint jump.
export const firstBlock=market.stage('first',0)
export function marketFloor(x:number,z:number){
  if(x<=seam.x||z<seam.north||z>seam.south)return undefined
  return firstBlock.floor(x,z)
}

// Inward normals on the two street faces. Back the joinery with the
// very same line used to constrain the player and follow camera.
export const runs=firstBlock.lots.flatMap(({side,wall})=>wall.slice(1).map((b,i)=>{
  const a=wall[i]!,dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  const sign=side==='north'?1:-1
  const nx=-sign*dz/length,nz=sign*dx/length
  return {side,a,b,nx,nz,length,yaw:-Math.atan2(dz,dx)}
}))
