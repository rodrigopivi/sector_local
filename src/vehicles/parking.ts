import type {Block} from '../traversal'

// ART_20: parked bicycles. Pure data, shared by the renderer, the colliders
// and the riding code. Positions are on the furniture lines: the kerbside
// row of benches and lamps round the main plaza, the central aisle benches
// and lamps of Plaza San Francisco, and its north edge by the Zela entry.
// Yaw follows the game convention (forward is −sin yaw, −cos yaw).

export type Stand='kickstand'|'lamp'
export type Frame='diamond'|'step'
export type Basket='wicker'|'wire'|null
export interface ParkedBicycle{
  id:string
  plaza:'main'|'sanFrancisco'
  x:number,z:number,yaw:number
  stand:Stand
  /** Roll about the ground line, radians, positive to the rider's right. */
  lean:number
  /** Handlebar turn, radians, positive to the right. */
  steer:number
  /** Crank and wheel angles, radians. */
  crank:number,wheel:number
  frame:Frame,paint:number,basket:Basket
}

/**
 * The bicycle's size, as BICYCLE in bicycle.ts (tests hold them equal).
 * Kept here, free of imports, because the colliders and the plaza builders
 * load this module while the physics module is still loading.
 */
export const BIKE={wheelbase:1.05,wheelRadius:.34,halfWidth:.3} as const

/** Frame paints seen on Arequipa city bikes: oxblood, bottle green, navy, cream and black. */
export const PAINTS=[0x6e1f1c,0x1f4a3a,0x1d2c4f,0xd9cdb0,0x1c1d1f] as const
/** Kickstand roll, to the left, as a side stand holds a city bike. */
export const KICKSTAND_LEAN=-.12
/** Roll of a bicycle propped on a lamp post: the saddle rests on the shaft. */
export const LAMP_LEAN=.19
/** Lateral distance from a lamp's axis to the bicycle's ground line when leaning on it. */
export const LAMP_OFFSET=.38
/** The saddle sits this far behind the bicycle's midpoint; it touches the post. */
export const SADDLE_BACK=.29

const k=(id:string,plaza:ParkedBicycle['plaza'],x:number,z:number,yaw:number,o:Partial<ParkedBicycle>):ParkedBicycle=>({
  id,plaza,x,z,yaw,stand:'kickstand',lean:KICKSTAND_LEAN,steer:-.35,crank:.9,wheel:0,frame:'diamond',paint:PAINTS[0],basket:null,...o
})
/**
 * A bicycle leaning on a lamp post, parallel to its furniture line.
 * side: +1 when the post is on the bicycle's right.
 */
function onLamp(id:string,plaza:ParkedBicycle['plaza'],lamp:{x:number,z:number},yaw:number,side:1|-1,o:Partial<ParkedBicycle>):ParkedBicycle{
  const f={x:-Math.sin(yaw),z:-Math.cos(yaw)},r={x:Math.cos(yaw),z:-Math.sin(yaw)}
  // The post is beside the saddle: the midpoint is a saddle setback ahead of it.
  return k(id,plaza,lamp.x-r.x*LAMP_OFFSET*side+f.x*SADDLE_BACK,lamp.z-r.z*LAMP_OFFSET*side+f.z*SADDLE_BACK,yaw,
    {stand:'lamp',lean:LAMP_LEAN*side,steer:.12*side,crank:side>0?Math.PI:0,...o})
}

const half=Math.PI/2
export const parkedBicycles:readonly ParkedBicycle[]=[
  // Main plaza: the north kerbside row, between the bench at x −30 and the lamp at x −16.4.
  k('plaza-north-a','main',-27.5,-39.05,half,{paint:PAINTS[0],basket:'wicker',frame:'step',steer:-.42,wheel:.4}),
  k('plaza-north-b','main',-25.4,-38.95,half,{paint:PAINTS[4],steer:-.3,crank:2.1,wheel:1.7}),
  onLamp('plaza-north-lamp','main',{x:16.4,z:-38.9},-half,1,{paint:PAINTS[1],basket:'wire',frame:'step',wheel:2.2}),
  // East and west rows of benches and lamps.
  k('plaza-east','main',40.7,11,0,{paint:PAINTS[2],steer:-.38,crank:3.6,wheel:.9}),
  onLamp('plaza-west-lamp','main',{x:-40.65,z:15.3},0,1,{paint:PAINTS[3],basket:'wicker',frame:'step',wheel:4}),
  k('plaza-west','main',-40.7,-25,Math.PI,{paint:PAINTS[1],steer:-.25,crank:5.1,wheel:2.9}),
  // South kerbside row, toward Portal de Flores.
  k('plaza-south','main',11.6,39,-half,{paint:PAINTS[3],basket:'wire',frame:'step',steer:-.4,crank:1.4,wheel:5.3}),
  onLamp('plaza-south-lamp','main',{x:-16.4,z:38.9},half,1,{paint:PAINTS[4],wheel:3.3}),
  // Plaza San Francisco: by the aisle benches, against an aisle lamp, and
  // a pair at the north edge, west of the Zela entry walk.
  k('sf-aisle-west','sanFrancisco',18.75,-451.95,0,{paint:PAINTS[1],basket:'wicker',frame:'step',steer:-.36,wheel:1.1}),
  onLamp('sf-aisle-lamp','sanFrancisco',{x:30.35,z:-459.16},0,1,{paint:PAINTS[0],wheel:2.6}),
  k('sf-aisle-east','sanFrancisco',30.25,-464.95,Math.PI,{paint:PAINTS[2],steer:-.3,crank:4.2,wheel:.2}),
  k('sf-zela-a','sanFrancisco',31.6,-437.15,-half,{paint:PAINTS[3],basket:'wire',frame:'step',steer:-.4,crank:2.6,wheel:3.9}),
  k('sf-zela-b','sanFrancisco',33.7,-437.25,-half,{paint:PAINTS[4],steer:-.28,crank:.4,wheel:5.6}),
]

/** Collision footprint of a parked bicycle, the same box VEH_01 uses while riding. */
export function parkedBlock(b:ParkedBicycle):Block{
  return {x:b.x,z:b.z,top:Infinity,c:Math.cos(b.yaw),s:Math.sin(b.yaw),
    w:BIKE.halfWidth,d:BIKE.wheelbase/2+BIKE.wheelRadius}
}
