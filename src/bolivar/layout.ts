// ENV_81 • From Santa Catalina by Zela and Simón Bolívar to Villalba.
//
// Plaza metres, +X east, −Z north. Middle lines and fronts follow
// OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). Where the map draws no house at
// the street the width is taken over from the nearest one. Kerbs, sidewalks,
// closures and all heights are provisional. No rendering here.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'
import {villalbaEnd} from '../villalba/plan'
import {net,type Line,type Wall as Front} from './net'

export type Street='bolivar'|'zela-convento'|'zela-villalba'|'villalba-2'
/** Where the new ground begins, at Santa Catalina and Puente Grau. */
export const start={catalina:-77.6,grau:-549.95}
const end=-419
const lines:readonly Line<Street>[]=[
  {id:'bolivar',name:'Calle Simón Bolívar',knots:[{x:-176,z:start.grau,half:4.9,road:2.8},{x:-174.6,z:-511,half:4.5,road:2.7},{x:-175.7,z:-498,half:5,road:2.8},{x:-176.6,z:-487,half:5.2,road:2.9},
    {x:-176.6,z:-463,half:5.3,road:2.9},{x:-176.3,z:-436,half:5.2,road:2.9},{x:-175.6,z:end,half:5.2,road:2.9}]},
  {id:'zela-convento',name:'Calle Zela',knots:[{x:start.catalina+.6,z:-489.6,half:5.5,road:2.9},{x:-90,z:-489,half:5.2,road:2.9},{x:-118,z:-488.4,half:5.1,road:2.9},{x:-176.6,z:-487,half:5.1,road:2.9}]},
  {id:'zela-villalba',name:'Calle Zela',knots:[{x:-176.2,z:-430.9,half:5.1,road:2.9},{x:-206,z:-430.8,half:5.1,road:2.9},{x:-243.1,z:-432,half:4.8,road:2.8}]},
  {id:'villalba-2',name:'Calle Villalba',knots:[{x:-243.1,z:villalbaEnd,half:4.6,road:2.55,off:-.15},{x:-243.1,z:-431,half:4.6,road:2.6},{x:-243,z:end,half:4.6,road:2.6}]},
]
const grid=net(lines)
export const {walls,fromRoad,behind,sidewalk}=grid
export type Wall=Front<Street>
const far=(x:number,z:number)=>x>-76||x< -250||z< -551||z>end
export const inside=(x:number,z:number)=>!far(x,z)&&grid.inside(x,z)
/** Rails where the streets go on. */
export const closures=[
  {id:'bolivar-ugarte',side:-1,flush:false,axis:'z',at:end,lo:-180.8,hi:-170.4},
  {id:'villalba-ugarte',side:-1,flush:false,axis:'z',at:end,lo:-247.6,hi:-238.4},
] as const
/** The wall round the convent stands on Zela and Bolívar. */
export const convent=(w:Wall)=>w.street==='zela-convento'&&w.nz<0||w.street==='bolivar'&&w.nx<0&&(w.a.z+w.b.z)/2>-484
/** The map has no heights. The ground keeps the level the game has west of Santa Catalina: 5 cm lower at the rails than on Puente Grau. */
export const street=base
export const curb=.13,curbRun=.14
export const height=(x:number,z:number)=>base(x,z)+curb*clamp01(fromRoad(x,z)/curbRun)*(x>-90?clamp01((start.catalina-x)/1.6):1)
export const bolivarFloor=(x:number,z:number)=>inside(x,z)?height(x,z):undefined
export const bolivarName=(x:number,z:number)=>inside(x,z)?grid.street(x,z).name:undefined
/** For rain, also over the last metres of Zela at Santa Catalina, where no wall crosses it. */
export function clearance(x:number,z:number){
  if(x>-84&&x< -64&&Math.abs(z+489.6)<5.4)return 5.4-Math.abs(z+489.6)
  return inside(x,z)?grid.clearance(x,z):undefined
}
