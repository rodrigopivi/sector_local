// ENV_81 • From Santa Catalina by Zela and Simón Bolívar to Villalba.
// ENV_82 • Bolívar and Villalba on to Ugarte, and Ugarte from Santa Catalina.
//
// Plaza metres, +X east, −Z north. Middle lines and fronts follow
// OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). Where the map draws no house at
// the street the width is taken over from the nearest one. Kerbs, sidewalks,
// closures and all heights are provisional. No rendering here.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'
import {villalbaEnd} from '../villalba/plan'
import {openedUgarteWest} from './mode'
import {net,type Knot,type Line,type Wall as Front} from './net'

export type Street='bolivar'|'zela-convento'|'zela-villalba'|'villalba-2'|'bolivar-2'|'villalba-3'|'ugarte-convento'|'ugarte-villalba'
/** Where the new ground begins, at Santa Catalina and Puente Grau. */
export const start={catalina:-77.6,grau:-549.95}
const zela=-419
/** Where Bolívar and Villalba stop. */
const end=openedUgarteWest?{bolivar:-272,villalba:-297}:{bolivar:zela,villalba:zela}
const bolivarOn:readonly Knot[]=openedUgarteWest?[{x:-176.6,z:-400,half:5.4,road:2.9},{x:-176.4,z:-355,half:5.2,road:2.9},{x:-176.3,z:-318,half:5.6,road:2.9},{x:-176,z:-300,half:6.3,road:3},{x:-176,z:end.bolivar,half:6.5,road:3}]:[]
const villalbaOn:readonly Knot[]=openedUgarteWest?[{x:-242.4,z:-316,half:4.6,road:2.6},{x:-242.5,z:end.villalba,half:4.6,road:2.6}]:[]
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
]
const grid=net(lines)
/** South of Zela each street has buffers of its own, so the view can leave them out. */
export const walls:readonly Wall[]=grid.walls.map(w=>openedUgarteWest&&(w.a.z+w.b.z)/2>-428&&(w.street==='bolivar'||w.street==='villalba-2')?{...w,street:w.street==='bolivar'?'bolivar-2':'villalba-3'}:w)
export const {fromRoad,behind,sidewalk}=grid
export type Wall=Front<Street>
const far=(x:number,z:number)=>x>-76||x< -250||z< -551||z>(x< -210?end.villalba:x< -168?end.bolivar:-280)
export const inside=(x:number,z:number)=>!far(x,z)&&grid.inside(x,z)
/** Rails where the streets go on. */
export const closures=[
  {id:openedUgarteWest?'bolivar-moral':'bolivar-ugarte',side:-1,flush:false,axis:'z',at:end.bolivar,...(openedUgarteWest?{lo:-182.5,hi:-169.5}:{lo:-180.8,hi:-170.4})},
  {id:openedUgarteWest?'villalba-moral':'villalba-ugarte',side:-1,flush:false,axis:'z',at:end.villalba,...(openedUgarteWest?{lo:-247.1,hi:-237.9}:{lo:-247.6,hi:-238.4})},
] as const
/** Metres from the middle of the streets past their rails, for the invented city behind. */
export const beyond=(x:number,z:number)=>Math.min(z>end.bolivar?Math.abs(x+175.8):99,z>end.villalba?Math.abs(x+242.8):99)
/** The wall round the convent stands on Zela, Bolívar and Ugarte. */
export const convent=(w:Wall)=>w.street==='zela-convento'&&w.nz<0||w.street==='ugarte-convento'&&w.nz>0||(w.street==='bolivar'||w.street==='bolivar-2')&&w.nx<0&&(w.a.z+w.b.z)/2>-484&&(w.a.z+w.b.z)/2<-292
/** The map has no heights. The ground keeps the level the game has west of Santa Catalina: 5 cm lower past Zela than on Puente Grau, and 60 cm lower at Ugarte. */
export const street=base
export const curb=.13,curbRun=.14
export const height=(x:number,z:number)=>base(x,z)+curb*clamp01(fromRoad(x,z)/curbRun)*(x>-90?clamp01((start.catalina-x)/1.6):1)
export const bolivarFloor=(x:number,z:number)=>inside(x,z)?height(x,z):undefined
export const bolivarName=(x:number,z:number)=>inside(x,z)?grid.street(x,z).name:undefined
/** For rain, also over the last metres of Zela at Santa Catalina, where no wall crosses it. */
export function clearance(x:number,z:number){
  if(x>-84&&x< -64&&Math.abs(z+489.6)<5.4)return 5.4-Math.abs(z+489.6)
  if(openedUgarteWest&&x>-84&&x< -64&&Math.abs(z+288.4)<5.4)return 5.4-Math.abs(z+288.4)
  return inside(x,z)?grid.clearance(x,z):undefined
}
