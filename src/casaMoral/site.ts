// DCC_22. Where Casa del Moral stands, as plain data. Nothing here draws.
// Outline: © OpenStreetMap contributors, ODbL. Relation 6124283, "Calle Moral 318".
/** Axis of the door on the building line. In the house's own metres x runs west along the
 *  front, y up from the threshold and z out to Calle Moral. */
export const stand={x:-156.2,z:-180.105,yaw:Math.PI+.0039}
/** Outline and patio in the house's own metres. */
export const outline={west:16.66,east:-19.14,front:0,back:-30.2}
export const patio={west:8.65,east:-11.7,near:-6.75,far:-23.1}
/** Way in from the street to the patio, 2.18 m wide where the door and the arch overlap.
 *  One half of the barred gate is shut, which leaves 1.4 m. */
export const passage={west:1.02,east:-1.16}
/** Walls reach this far below the threshold, for a street that is not level. */
export const depth=1.5
export const height=6.25
export type Solid={x:number,z:number,width:number,depth:number,yaw:number,top:number}
export type Front={street:string,from:readonly [number,number],to:readonly [number,number],height:number,seen:boolean}

const c=Math.cos(stand.yaw),s=Math.sin(stand.yaw)
/** From the house's own metres to plaza metres. */
export const toPlaza=(x:number,z:number):[number,number]=>[stand.x+c*x+s*z,stand.z-s*x+c*z]
/** From plaza metres to the house's own metres. */
export const toHouse=(x:number,z:number):[number,number]=>[c*(x-stand.x)-s*(z-stand.z),s*(x-stand.x)+c*(z-stand.z)]
const solid=(x0:number,x1:number,z0:number,z1:number,top=height):Solid=>{
  const [x,z]=toPlaza((x0+x1)/2,(z0+z1)/2)
  return {x,z,width:Math.abs(x1-x0),depth:Math.abs(z1-z0),yaw:stand.yaw,top}
}
const o=outline,p=patio
/** Closed blocks round the patio. Tops are above the threshold. The passage stays free. */
export const footprints:readonly Solid[]=[
  solid(o.east,passage.east,p.near,o.front),solid(passage.west,o.west,p.near,o.front),
  solid(o.east,o.west,o.back,p.far),solid(o.east,p.east,p.far,p.near),solid(p.west,o.west,p.far,p.near),
  // Outer pilasters of the doorway.
  solid(-2.34,-1.68,0,.36,4.5),solid(1.68,2.34,0,.36,4.5),
  // The shut half of the barred gate.
  solid(-1.79,-.36,-6.56,-6.44,2.12),
]
/** Building lines on the two streets, from east to west and from north to south. */
export const fronts:readonly Front[]=[
  {street:'Calle Moral',from:toPlaza(o.east,0),to:toPlaza(o.west,0),height,seen:true},
  {street:'Calle Simón Bolívar',from:toPlaza(o.west,0),to:toPlaza(o.west,o.back),height,seen:false},
]
