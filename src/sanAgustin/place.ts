// DCC_21. Where the church of San Agustín stands. Plain data in plaza metres, no rendering.
// Outline: OpenStreetMap way 247762432, © OpenStreetMap contributors, ODbL. It holds the
// church and its forecourt. The line between the two comes from photographs.
export type Solid={x:number,z:number,width:number,depth:number,yaw:number,top:number}
/** Ground height in plaza metres. */
export type Height=(x:number,z:number)=>number
/** Axis of the main door on the face of the front. The front looks north, so the model's x runs west. */
export const stand={x:-162,z:-47.3,yaw:Math.PI} as const
/** The mapped ring, closed. */
export const outline:readonly (readonly [number,number])[]=[[-174.2,-61.6],[-173.9,-2.5],[-168.1,-2.8],[-167.7,10.9],[-155.7,11.2],[-155.5,-2.6],[-150.5,-2.9],[-150.6,-61.8],[-174.2,-61.6]]
/** From the model's own metres (x west, z to the street) to a solid with sides along the plaza's axes. */
const solid=(x0:number,x1:number,z0:number,z1:number,top:number):Solid=>({x:stand.x-(x0+x1)/2,z:stand.z-(z0+z1)/2,width:x1-x0,depth:z1-z0,yaw:0,top})
/** Walls that stop a walker. `top` is measured from the forecourt. */
export const footprints:readonly Solid[]=[
  // The tower block with its plinth, and the rest of the front.
  solid(4.9,12.21,-8.9,0,12.5),solid(-11.45,4.9,-3,0,12.5),
  // Nave and side rooms up to the end of the long wall, then the narrower end.
  solid(-10.8,11.65,-44.65,-3,8.35),solid(-6.4,6,-58.2,-44.65,12.8),
  // Pedestals of the carved front, on both sides of the main door.
  solid(2.1,5.38,0,1.05,6.2),solid(-5.38,-2.1,0,1.05,6.2),
  // Pedestals of the side doorway on Calle Sucre.
  solid(11.65,12.35,-19.65,-18.25,5.7),solid(11.65,12.35,-14.95,-13.55,5.7),
]
/** Pillars, low wall and railing round the forecourt. The way in is between the two pillars on the axis of the main door. */
export const railings:readonly Solid[]=[
  ...[11.75,2.25,-2.25].map(x=>solid(x-.8,x+.8,13.65,15.25,3.7)),
  solid(2.95,11.15,14.15,14.75,2.4),solid(11.45,12.05,0,13.85,2.4),
]
/** Lines a street card can meet: from, to, and the way the front looks. */
export const fronts={
  /** Edge of the forecourt on Calle San Agustín. */
  sanAgustin:{from:[-150.6,-61.75],to:[-174.05,-61.75],out:[0,-1]},
  /** Face of the church behind the forecourt. */
  church:{from:[-151.2,-47.3],to:[-174.05,-47.3],out:[0,-1]},
  /** West side on Calle Sucre: forecourt railing, tower and long wall. */
  sucre:{from:[-174.05,-61.75],to:[-173.65,-2.65],out:[-1,0]},
} as const
/** Middles of the doorways, on the wall. Both doors are closed. */
export const doors={main:{x:stand.x,z:stand.z},side:{x:-173.65,z:-30.7}} as const
