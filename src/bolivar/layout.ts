// ENV_81 • From Santa Catalina by Zela and Simón Bolívar to Villalba.
// ENV_82 • Bolívar and Villalba on to Ugarte, and Ugarte from Santa Catalina.
// ENV_83 • Both on to Moral, and Moral from Santa Catalina past Casa del Moral.
//
// Plaza metres, +X east, −Z north. Middle lines and fronts follow
// OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). Where the map draws no house at
// the street the width is taken over from the nearest one. Kerbs, sidewalks,
// closures and all heights are provisional. No rendering here.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'
import {villalbaEnd} from '../villalba/plan'
import {footprints,passage,patio,stand,toHouse} from '../casaMoral/site'
import {openedMoralWest,openedUgarteWest} from './mode'
import {net,type Knot,type Line,type Wall as Front} from './net'

export type Street='bolivar'|'zela-convento'|'zela-villalba'|'villalba-2'|'bolivar-2'|'villalba-3'|'ugarte-convento'|'ugarte-villalba'|'bolivar-3'|'villalba-4'|'moral-casa'|'moral-villalba'
/** Where the new ground begins, at Santa Catalina and Puente Grau. */
export const start={catalina:-77.6,grau:-549.95}
const zela=-419
/** Where Bolívar and Villalba stop. */
const end=openedMoralWest?{bolivar:-150,villalba:-174}:openedUgarteWest?{bolivar:-272,villalba:-297}:{bolivar:zela,villalba:zela}
const bolivarOn:readonly Knot[]=openedUgarteWest?[{x:-176.6,z:-400,half:5.4,road:2.9},{x:-176.4,z:-355,half:5.2,road:2.9},{x:-176.3,z:-318,half:5.6,road:2.9},{x:-176,z:-300,half:6.3,road:3},...(openedMoralWest?[{x:-176,z:-250,half:6.6,road:3},{x:-176.2,z:-225,half:6.4,road:3},{x:-176.7,z:-196,half:5.8,road:2.9},{x:-177.9,z:-180,half:5.1,road:2.8},{x:-178.1,z:end.bolivar,half:5.2,road:2.8}]:[{x:-176,z:end.bolivar,half:6.5,road:3}])]:[]
const villalbaOn:readonly Knot[]=openedUgarteWest?[{x:-242.4,z:-316,half:4.6,road:2.6},...(openedMoralWest?[{x:-243,z:-190,half:4.6,road:2.6}]:[]),{x:openedMoralWest?-243:-242.5,z:end.villalba,half:4.6,road:2.6}]:[]
/** South is to the left. North of Casa del Moral the fronts step back. The last piece ends 9 m past the corner with Villalba. */
const moral:readonly (readonly Knot[])[]=[
  [{x:start.catalina+.6,z:-185.2,half:5.5,road:2.9},{x:-90,z:-185.2,half:6.6,other:4.4,road:2.7},{x:-118,z:-185.6,half:6.6,other:4.1,road:2.6},{x:-136.6,z:-186,half:5.95,other:3.8,road:2.6},{x:-139,z:-186.1,half:6.05,other:5.7,road:2.6},
    {x:-141.5,z:-186.2,half:6.15,other:7.5,road:2.6},{x:-173,z:-187.4,half:7.35,other:6.3,road:2.7},{x:-177,z:-187.5,half:7.4,other:6.3,road:2.7}],
  [{x:-176.5,z:-187.6,half:5.8,other:6.2,road:2.7},{x:-210,z:-189.2,half:5.6,other:5.8,road:2.7},{x:-243,z:-190.4,half:5,road:2.6},{x:-252,z:-190.7,half:5,road:2.6}],
]
export const moralEnd=-252
/** The middle of Moral, for the car. */
export function moralLine(x:number){
  const p=moral.flat().filter((_,i)=>i!==moral[0]!.length-1&&i!==moral[0]!.length),i=Math.max(1,Math.min(p.length-1,p.findIndex(k=>k.x<=x)))
  const a=p[i-1]!,b=p[i]!
  return a.z+(b.z-a.z)*clamp01((x-a.x)/(b.x-a.x))
}
const lines:readonly Line<Street>[]=[
  {id:'bolivar',name:'Calle Simón Bolívar',knots:[{x:-176,z:start.grau,half:4.9,road:2.8},{x:-174.6,z:-511,half:4.5,road:2.7},{x:-175.7,z:-498,half:5,road:2.8},{x:-176.6,z:-487,half:5.2,road:2.9},
    {x:-176.6,z:-463,half:5.3,road:2.9},{x:-176.3,z:-436,half:5.2,road:2.9},{x:-175.6,z:zela,half:5.2,road:2.9},...bolivarOn]},
  {id:'zela-convento',name:'Calle Zela',knots:[{x:start.catalina+.6,z:-489.6,half:5.5,road:2.9},{x:-90,z:-489,half:5.2,road:2.9},{x:-118,z:-488.4,half:5.1,road:2.9},{x:-176.6,z:-487,half:5.1,road:2.9}]},
  {id:'zela-villalba',name:'Calle Zela',knots:[{x:-176.2,z:-430.9,half:5.1,road:2.9},{x:-206,z:-430.8,half:5.1,road:2.9},{x:-243.1,z:-432,half:4.8,road:2.8}]},
  {id:'villalba-2',name:'Calle Villalba',knots:[{x:-243.1,z:villalbaEnd,half:4.6,road:2.55,off:-.15},{x:-243.1,z:-431,half:4.6,road:2.6},{x:-243,z:zela,half:4.6,road:2.6},...villalbaOn]},
  ...(openedUgarteWest?[
    {id:'ugarte-convento',name:'Calle Ugarte',knots:[{x:start.catalina+.6,z:-288.4,half:5.5,road:2.9},{x:-110,z:-288.6,half:5.6,road:2.9},{x:-150,z:-289,half:5.9,road:3},{x:-176,z:-289.4,half:5.9,road:3}]},
    {id:'ugarte-villalba',name:'Calle Ugarte',knots:[{x:-176.2,z:-310.6,half:4.7,road:2.7},{x:-242.4,z:-311.4,half:4.7,road:2.7}]},
  ] as const:[]),
  ...(openedMoralWest?[{id:'moral-casa',name:'Calle Moral',knots:moral[0]!},{id:'moral-villalba',name:'Calle Moral',knots:moral[1]!}] as const:[]),
]
const grid=net(lines)
/** South of Zela each street has buffers of its own, so the view can leave them out. */
export const walls:readonly Wall[]=grid.walls.map(w=>{
  const z=(w.a.z+w.b.z)/2,on=w.street==='bolivar'
  if(!openedUgarteWest||z<-428||!(on||w.street==='villalba-2'))return w
  return {...w,street:openedMoralWest&&z>(on?-284:-307)?on?'bolivar-3':'villalba-4':on?'bolivar-2':'villalba-3'}
})
/** Casa del Moral stands on these two lines with walls of its own. */
export const casa=(w:Wall)=>openedMoralWest&&(w.street==='moral-casa'&&w.nz<0&&(w.a.x+w.b.x)/2<-137||w.street==='bolivar-3'&&w.nx<0&&(w.a.z+w.b.z)/2>-181)
export const {fromRoad,behind,sidewalk}=grid
export type Wall=Front<Street>
const far=(x:number,z:number)=>x>-76||x<(openedMoralWest&&z>-200?moralEnd:-250)||z< -551||z>(x< -210?openedMoralWest&&x< -238&&x> -248?end.villalba:openedMoralWest?-180:end.villalba:x< -168?end.bolivar:openedMoralWest?-178:-280)
export const inside=(x:number,z:number)=>!far(x,z)&&grid.inside(x,z)
/** Rails where the streets go on. */
export const closures=[
  {id:openedMoralWest?'bolivar-agustin':openedUgarteWest?'bolivar-moral':'bolivar-ugarte',side:-1,flush:false,axis:'z',at:end.bolivar,...(openedMoralWest?{lo:-183.3,hi:-172.9}:openedUgarteWest?{lo:-182.5,hi:-169.5}:{lo:-180.8,hi:-170.4})},
  {id:openedMoralWest?'villalba-agustin':openedUgarteWest?'villalba-moral':'villalba-ugarte',side:-1,flush:false,axis:'z',at:end.villalba,...(openedMoralWest?{lo:-247.6,hi:-238.4}:openedUgarteWest?{lo:-247.1,hi:-237.9}:{lo:-247.6,hi:-238.4})},
  // The car leaves between its panels.
  ...(openedMoralWest?[{id:'moral-marina',side:1,flush:false,axis:'x',at:moralEnd,lo:-195.7,hi:-185.7,lane:[-193.3,-190.8]}] as const:[]),
] as const
/** Metres from the middle of the streets past their rails, for the invented city behind. */
export const beyond=(x:number,z:number)=>Math.min(z>end.bolivar?Math.abs(x+(openedMoralWest?178.1:175.8)):99,z>end.villalba?Math.abs(x+242.8):99,openedMoralWest&&x<moralEnd?Math.abs(z+190.7):99)
/** The wall round the convent stands on Zela, Bolívar and Ugarte. */
export const convent=(w:Wall)=>w.street==='zela-convento'&&w.nz<0||w.street==='ugarte-convento'&&w.nz>0||(w.street==='bolivar'||w.street==='bolivar-2')&&w.nx<0&&(w.a.z+w.b.z)/2>-484&&(w.a.z+w.b.z)/2<-292
/** The map has no heights. The ground keeps the level the game has west of Santa Catalina: 5 cm lower past Zela than on Puente Grau, and 60 cm lower at Ugarte. */
export const street=base
export const curb=.13,curbRun=.14
export const height=(x:number,z:number)=>base(x,z)+curb*clamp01(fromRoad(x,z)/curbRun)*(x>-90?clamp01((start.catalina-x)/1.6):1)
/** ENV_83. Passage and patio of Casa del Moral, open to visitors. */
export function inCasa(x:number,z:number):'passage'|'patio'|undefined{
  if(!openedMoralWest||x>-140||x< -170||z< -180.6||z> -150)return
  const [u,v]=toHouse(x,z)
  if(v>patio.near)return v<.6&&u>=passage.east&&u<=passage.west?'passage':undefined
  return v>=patio.far&&u>=patio.east&&u<=patio.west?'patio':undefined
}
export const casaLevel=height(stand.x,stand.z)
export const casaSolids=openedMoralWest?footprints:[]
export const bolivarFloor=(x:number,z:number)=>inside(x,z)?height(x,z):inCasa(x,z)?casaLevel:undefined
export const bolivarName=(x:number,z:number)=>inside(x,z)?grid.street(x,z).name:inCasa(x,z)?'Casa del Moral':undefined
/** For rain, also over the last metres of Zela at Santa Catalina, where no wall crosses it. */
export function clearance(x:number,z:number){
  if(x>-84&&x< -64&&Math.abs(z+489.6)<5.4)return 5.4-Math.abs(z+489.6)
  if(openedUgarteWest&&x>-84&&x< -64&&Math.abs(z+288.4)<5.4)return 5.4-Math.abs(z+288.4)
  if(openedMoralWest&&x>-84&&x< -64&&Math.abs(z+185.2)<5.4)return 5.4-Math.abs(z+185.2)
  if(inside(x,z))return grid.clearance(x,z)
  const room=inCasa(x,z)
  if(!room)return
  const [u,v]=toHouse(x,z)
  return room==='passage'?-1:Math.min(u-patio.east,patio.west-u,v-patio.far,patio.near-v)
}
