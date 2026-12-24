// ENV_81 • From Santa Catalina by Zela and Simón Bolívar to Villalba.
// ENV_82 • Bolívar and Villalba on to Ugarte, and Ugarte from Santa Catalina.
// ENV_83 • Both on to Moral, and Moral from Santa Catalina past Casa del Moral.
// ENV_84 • Both on to San Agustín, San Agustín from the plaza, and Sucre along the church.
// ENV_85 • Cruz Verde, which is Villalba south of San Agustín.
// ENV_86 • Calle Puente Bolognesi from the plaza, with Sucre and Cruz Verde down to it.
// ENV_87 • Ugarte, Moral and San Agustín down to La Marina, and Bolognesi over its bridge.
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
import {footprints as churchSolids,railings,stand as churchDoor,type Solid} from '../sanAgustin/place'
import {mercedCorner,openedAgustin,openedBolognesi,openedCruzVerde,openedMarina,openedMoralWest,openedUgarteWest} from './mode'
import {avenueStreet,near,onAvenue,widths} from '../chili/layout'
import {along,carriage,farRail,half as wide,nearest,placed,station,treadLevel,wayLevel,ways,type Way} from '../marina/plan'
import {bays,range,toBridge,toPlaza} from '../puenteBolognesi/place'
import {net,type Knot,type Line,type Wall as Front} from './net'

export type Street='bolivar'|'zela-convento'|'zela-villalba'|'villalba-2'|'bolivar-2'|'villalba-3'|'ugarte-convento'|'ugarte-villalba'|'bolivar-3'|'villalba-4'|'moral-casa'|'moral-villalba'|'bolivar-4'|'villalba-5'|'agustin'|'agustin-villalba'|'sucre'|'cruzverde'|'sucre-2'|'cruzverde-2'|'bolognesi'|'bolognesi-2'|'ugarte-marina'|'moral-marina'|'agustin-marina'|'bolognesi-3'|'puente'|'estacion'
/** Where the new ground begins, at Santa Catalina and Puente Grau. */
export const start={catalina:-77.6,plaza:-66,grau:-549.95}
const zela=-419
/** Where Bolívar and Villalba stop. */
const end=openedBolognesi?{bolivar:65,villalba:65}:openedCruzVerde?{bolivar:-3,villalba:46}:openedAgustin?{bolivar:-3,villalba:-57}:openedMoralWest?{bolivar:-150,villalba:-174}:openedUgarteWest?{bolivar:-272,villalba:-297}:{bolivar:zela,villalba:zela}
const bolivarOn:readonly Knot[]=openedUgarteWest?[{x:-176.6,z:-400,half:5.4,road:2.9},{x:-176.4,z:-355,half:5.2,road:2.9},{x:-176.3,z:-318,half:5.6,road:2.9},{x:-176,z:-300,half:6.3,road:3},...(openedMoralWest?[{x:-176,z:-250,half:6.6,road:3},{x:-176.2,z:-225,half:6.4,road:3},{x:-176.7,z:-196,half:5.8,road:2.9},{x:-177.9,z:-180,half:5.1,road:2.8},{x:-178.1,z:-150,half:5.2,road:2.8},...(openedAgustin?[{x:-178.4,z:-139,half:5.1,road:2.8},{x:-178.2,z:-85,half:5.3,road:2.8},{x:-178.2,z:-66.5,half:5.3,road:2.8}]:[])]:[{x:-176,z:end.bolivar,half:6.5,road:3}])]:[]
const villalbaOn:readonly Knot[]=openedUgarteWest?[{x:-242.4,z:-316,half:4.6,road:2.6},...(openedMoralWest?[{x:-243,z:-190,half:4.6,road:2.6}]:[]),...(openedAgustin?[{x:-243,z:-174,half:4.6,road:2.6}]:[]),{x:openedMoralWest?-243:-242.5,z:openedCruzVerde?-67:end.villalba,half:4.6,road:2.6}]:[]
/** South is to the left. North of Casa del Moral the fronts step back. The last piece ends 9 m past the corner with Villalba. */
const moral:readonly (readonly Knot[])[]=[
  [{x:start.catalina+.6,z:-185.2,half:5.5,road:2.9},{x:-90,z:-185.2,half:6.6,other:4.4,road:2.7},{x:-118,z:-185.6,half:6.6,other:4.1,road:2.6},{x:-136.6,z:-186,half:5.95,other:3.8,road:2.6},{x:-139,z:-186.1,half:6.05,other:5.7,road:2.6},
    {x:-141.5,z:-186.2,half:6.15,other:7.5,road:2.6},{x:-173,z:-187.4,half:7.35,other:6.3,road:2.7},{x:-177,z:-187.5,half:7.4,other:6.3,road:2.7}],
  [{x:-176.5,z:-187.6,half:5.8,other:6.2,road:2.7},{x:-210,z:-189.2,half:5.6,other:5.8,road:2.7},{x:-243,z:-190.4,half:5,road:2.6},...(openedMarina?[]:[{x:-252,z:-190.7,half:5,road:2.6}])],
]
export const moralEnd=-252
/** San Agustín ends past its corner with Cruz Verde. */
const agustinEnd=openedCruzVerde?-262:moralEnd
/** South is to the left. It leaves the plaza as wide as the plaza's own corner, past the side of the arcades. */
const agustin:readonly (readonly Knot[])[]=[
  [{x:start.plaza+.6,z:-66.2,half:10.3,other:7.8,road:4.6},{x:-73.3,z:-66.2,half:10.3,other:7.8,road:4.2},{x:-73.7,z:-66.2,half:6.3,other:7.8,road:4.2},{x:-77,z:-66.3,half:6.29,other:7.7,road:3.7},{x:-77.4,z:-66.3,half:6.28,other:7,road:3.7},
    {x:-88.8,z:-66.6,half:7.2,other:6.26,road:3},{x:-135,z:-66.8,half:6.2,other:4.3,road:2.6},{x:-149,z:-66.9,half:5.9,other:5.3,road:2.7},{x:-150.6,z:-66.9,half:5.15,other:5.3,road:2.7},{x:-174.05,z:-67,half:5.25,other:5.2,road:2.8},{x:-178,z:-67,half:5.25,other:5.2,road:2.8}],
  [{x:-177.5,z:-67.2,half:4.9,other:5.2,road:2.7},{x:-243,z:-68.4,half:4.9,other:5,road:2.7},...(openedMarina?[]:[{x:agustinEnd,z:openedCruzVerde?-68.8:-68.6,half:4.9,other:5,road:2.7}])],
  [{x:-180.6,z:-67,half:6.55,other:7.2,road:3},{x:-180.8,z:-37,half:6.95,other:7,road:3},{x:-180.8,z:-34.4,half:6.95,other:4.6,road:3},{x:openedBolognesi?-179.6:-179.7,z:openedBolognesi?-2.75:end.bolivar,half:openedBolognesi?5.95:6.05,other:5.6,road:2.9},
    // Past the church the mapped houses stand 7 m apart, and further back at the corner of Bolognesi.
    ...(openedBolognesi?[{x:-179.6,z:-2.05,half:3.7,other:5.6,road:2.3},{x:-179.6,z:8.4,half:3.6,other:5.5,road:2.2},{x:-179.6,z:8.9,half:3.6,road:2.2},{x:-179.8,z:35,half:3.7,road:2.2},{x:-179.9,z:37.2,half:3.7,other:6.2,road:2.3},{x:-179.5,z:50,half:3.4,other:6.4,road:2.3},{x:-178,z:58,half:4.6,other:3.7,road:2.4},{x:-177.9,z:end.bolivar,half:4.6,other:3.8,road:2.4}]:[])],
]
/** The map's middle line runs into the mapped house on the east corner. Its front gives the direction, and from there the line goes straight to the map's next bend. */
const cruzVerde:readonly Knot[]=[{x:-246,z:-68.2,half:4.6,road:2.6},{x:-268.5,z:2.4,half:4.6,road:2.6},{x:-270.9,z:16.3,half:4.6,road:2.6},{x:-272.8,z:46,half:4.6,road:2.6},
  ...(openedBolognesi?[{x:-273.3,z:53.6,half:4.6,road:2.6},{x:-274.7,z:end.villalba,half:4.6,road:2.6}]:[])]
/** West end of Bolognesi. */
// The two pieces overlap a little, or a hairline of open ground stays between them.
const bolognesiEnd=openedMarina?-284.3:-287
/** South is to the left. It leaves the plaza between the arcades and the house on the corner of La Merced. */
const bolognesi:readonly (readonly Knot[])[]=[
  [{x:start.plaza+.6,z:55.3,half:4.6,other:11.9,road:4.2,off:-1.2},{x:-71,z:55.2,half:4.7,other:11.8,road:4,off:-1},{x:-73.3,z:55.2,half:5.1,other:11.8,road:3.8,off:-.9},{x:-73.7,z:55.2,half:5.2,other:6.4,road:3.7,off:-.8},
    {x:-82,z:55.1,half:5.4,other:6.3,road:3.4,off:-.4},{x:-82.5,z:55.1,half:5.4,other:5,road:3.3,off:-.4},{x:-115,z:54.5,half:5.9,other:4.1,road:2.9},{x:-149,z:54,half:4.8,other:4,road:2.8},{x:-172,z:53.7,half:4.8,other:3.4,road:2.4},{x:-178.6,z:53.6,half:4.8,other:3.4,road:2.4}],
  [{x:-178.2,z:53.6,half:4.1,other:4.9,road:2.6},{x:-205,z:53.6,half:4.4,other:4.2,road:2.7},{x:-273.3,z:53.6,half:4.4,road:2.7},{x:bolognesiEnd,z:53.5,half:4.4,road:2.7}],
]
/** ENV_87. The streets down to the river, with the two round towers of the bridge on its left. */
const towards=(way:Way):readonly Knot[]=>ways[way].map(([x,z])=>({x,z,half:wide[way],road:carriage[way]}))
const bridgeKnots:readonly Knot[]=(()=>{
  const e=wide.bridge,at=(s:number,half:number):Knot=>{const p=toPlaza(s,0);return {x:p.x,z:p.z,half,other:e,road:carriage.bridge}}
  const out=[at(range.s[1],e)]
  for(const b of [...bays].reverse()){
    const w=(b.east-b.west)/2,m=(b.east+b.west)/2,r=(w*w+b.reach**2)/2/b.reach
    for(const k of [1,.8,.4,0,-.4,-.8,-1])out.push(at(m+k*w,e+b.reach-r+Math.sqrt(r*r-(k*w)**2)))
  }
  const last=ways.bridge[1]!
  return [...out,{x:last[0],z:last[1],half:e,road:carriage.bridge}]
})()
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
  ...(openedAgustin?[{id:'agustin',name:'Calle San Agustín',knots:agustin[0]!},{id:'agustin-villalba',name:'Calle San Agustín',knots:agustin[1]!},{id:'sucre',name:'Calle Sucre',knots:agustin[2]!}] as const:[]),
  ...(openedCruzVerde?[{id:'cruzverde',name:'Calle Cruz Verde',knots:cruzVerde}] as const:[]),
  ...(openedBolognesi?[{id:'bolognesi',name:'Calle Puente Bolognesi',knots:bolognesi[0]!},{id:'bolognesi-2',name:'Calle Puente Bolognesi',knots:bolognesi[1]!}] as const:[]),
  ...(openedMarina?[{id:'ugarte-marina',name:'Calle Ugarte',knots:towards('ugarte')},{id:'moral-marina',name:'Calle Moral',knots:towards('moral')},{id:'agustin-marina',name:'Calle San Agustín',knots:towards('agustin')},
    {id:'bolognesi-3',name:'Calle Puente Bolognesi',knots:towards('bolognesi')},{id:'puente',name:'Puente Bolognesi',knots:bridgeKnots},
    // ENV_88. The forecourt is one short, wide street without sidewalks.
    {id:'estacion',name:'Estación de servicio',knots:[station.from,station.to].map(([x,z])=>({x,z,half:station.half,road:station.half}))}] as const:[]),
]
const grid=net(lines)
/** South of Zela each street has buffers of its own, so the view can leave them out. */
/** Pieces of one straight front, so that a house is not cut where only the other side of the street changes. */
const joined=(list:readonly Wall[]):Wall[]=>list.reduce<Wall[]>((out,w)=>{
  const o=out.at(-1),left=w.side==='left'
  if(!o||w.street!=='agustin'||o.street!==w.street||o.side!==w.side||(w.a.x+w.b.x)/2>-73.7||o.nx*w.nx+o.nz*w.nz<.9995||(o.a.x+o.b.x)/2>(left?-73.4:-77.1))return [...out,w]
  const a=left?w.a:o.a,b=left?o.b:w.b,dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  return [...out.slice(0,-1),{...w,a,b,length,nx:dz/length,nz:-dx/length,yaw:-Math.atan2(dz,dx)}]
},[])
/** ENV_87. The fronts of the streets that come down end where La Marina begins. */
const above=(w:Wall):Wall[]=>{
  if(!openedMarina||!/-marina$/.test(w.street))return [w]
  const at=(t:number)=>({x:w.a.x+(w.b.x-w.a.x)*t,z:w.a.z+(w.b.z-w.a.z)*t}),out=(t:number)=>{const p=at(t);return !onAvenue(p.x,p.z)}
  if(out(0)&&out(1))return [w]
  if(!out(0)&&!out(1))return []
  let lo=out(0)?0:1,hi=1-lo
  for(let i=0;i<24;i++){const m=(lo+hi)/2;if(out(m))lo=m;else hi=m}
  const [a,b]=out(0)?[w.a,at(lo)]:[at(lo),w.b],length=Math.hypot(b.x-a.x,b.z-a.z)
  return length<.05?[]:[{...w,a,b,length}]
}
/** ENV_87. La Marina passes the streets at an angle. On these sides a square corner house would stand on its
    sidewalk, so the last metres are a garden wall. */
const garden=[['ugarte-marina','right'],['moral-marina','right'],['agustin-marina','left']] as const
const gardens=(w:Wall):Wall[]=>{
  if(!openedMarina||!garden.some(([s,side])=>w.street===s&&w.side===side))return [w]
  const low=w.a.x<w.b.x,e=low?w.a:w.b,o=low?w.b:w.a,cut=w.length<5?w.length:3.8
  if(near('east',e.x,e.z).d>widths.park+.3||cut===w.length)return [w]
  const p={x:e.x+(o.x-e.x)*cut/w.length,z:e.z+(o.z-e.z)*cut/w.length}
  const house={...w,a:low?p:w.a,b:low?w.b:p,length:w.length-cut},wall={...w,a:low?w.a:p,b:low?p:w.b,length:cut}
  return low?[wall,house]:[house,wall]
}
/** The garden walls themselves. */
export const gardenWall=(w:Wall)=>{
  if(!openedMarina||w.length>5||!garden.some(([s,side])=>w.street===s&&w.side===side))return false
  return Math.min(near('east',w.a.x,w.a.z).d,near('east',w.b.x,w.b.z).d)<widths.park+.3
}
export const walls:readonly Wall[]=(openedAgustin?joined(grid.walls):grid.walls).flatMap(above).flatMap(gardens).map(w=>{
  const z=(w.a.z+w.b.z)/2,on=w.street==='bolivar'
  // Each half of the way down to Bolognesi is drawn with the street it belongs to.
  if(openedBolognesi&&w.street==='sucre'&&z>-3.2)return {...w,street:'sucre-2'}
  if(openedBolognesi&&w.street==='cruzverde'&&z>58)return {...w,street:'cruzverde-2'}
  if(!openedUgarteWest||z<-428||!(on||w.street==='villalba-2'))return w
  if(openedAgustin&&z>(on?-150:-180))return {...w,street:on?'bolivar-4':'villalba-5'}
  return {...w,street:openedMoralWest&&z>(on?-284:-307)?on?'bolivar-3':'villalba-4':on?'bolivar-2':'villalba-3'}
})
/** Casa del Moral stands on these two lines with walls of its own. */
export const casa=(w:Wall)=>openedMoralWest&&(w.street==='moral-casa'&&w.nz<0&&(w.a.x+w.b.x)/2<-137||w.street==='bolivar-3'&&w.nx<0&&(w.a.z+w.b.z)/2>-181)
export const {fromRoad,behind,sidewalk}=grid
export type Wall=Front<Street>
/** ENV_84. The plaza's corner house and the arcades already stand at the mouth, and the church has walls and a railing of its own. */
export const mouth=(w:Wall)=>w.street==='bolognesi'&&(w.a.x+w.b.x)/2>(w.side==='left'?-71:-73.4)||w.street==='agustin'&&(w.a.x+w.b.x)/2>(w.side==='left'?-73.4:-77.1)
export const church=(w:Wall)=>w.street==='sucre'&&w.side==='left'||w.street==='agustin'&&w.side==='left'&&(w.a.x+w.b.x)/2< -150.6
/** The map draws a large empty lot west of Villalba between Moral and San Agustín. */
/** ENV_88. The three climbs have fronts of their own, drawn after pictures. */
export const climbing=(w:Wall)=>openedMarina&&/-marina$|^estacion$/.test(w.street)
export const lot=(w:Wall)=>climbing(w)||w.street==='villalba-5'&&w.side==='right'&&(w.a.z+w.b.z)/2<-70
/** The railing of the bridge. It does not stand on La Marina. */
export const railed=(w:Wall)=>w.street==='puente'
const far=(x:number,z:number)=>openedMarina&&x<-244?z>65||z<-551||x<farRail:openedBolognesi&&z>-45?z>65||x<bolognesiEnd||x>(z>40?start.plaza:-172):x>(openedAgustin&&z>-100?start.plaza:-76)||x<(openedCruzVerde&&z>-100?z>-63?-290:agustinEnd:openedMoralWest&&z>-200?moralEnd:-250)||z< -551||z>(openedCruzVerde&&x< -238?end.villalba:openedAgustin?x< -210?x< -248.2||x> -237?-60:end.villalba:x< -172?end.bolivar:-52:x< -210?openedMoralWest&&x< -238&&x> -248?end.villalba:openedMoralWest?-180:end.villalba:x< -168?end.bolivar:openedMoralWest?-178:-280)
export const inside=(x:number,z:number)=>!far(x,z)&&grid.inside(x,z)
/** Rails where the streets go on. */
export const closures=[
  {id:openedBolognesi?'sucre-palacio':openedAgustin?'sucre-bolognesi':openedMoralWest?'bolivar-agustin':openedUgarteWest?'bolivar-moral':'bolivar-ugarte',side:-1,flush:false,axis:'z',at:end.bolivar,...(openedBolognesi?{lo:-181.8,hi:-173.2}:openedAgustin?{lo:-185.3,hi:-173.65}:openedMoralWest?{lo:-183.3,hi:-172.9}:openedUgarteWest?{lo:-182.5,hi:-169.5}:{lo:-180.8,hi:-170.4})},
  {id:openedBolognesi?'cruz-verde-palacio':openedCruzVerde?'cruz-verde-bolognesi':openedAgustin?'cruz-verde':openedMoralWest?'villalba-agustin':openedUgarteWest?'villalba-moral':'villalba-ugarte',side:-1,flush:false,axis:'z',at:end.villalba,...(openedBolognesi?{lo:-279.4,hi:-270}:openedCruzVerde?{lo:-277.5,hi:-268.1}:openedMoralWest?{lo:-247.6,hi:-238.4}:openedUgarteWest?{lo:-247.1,hi:-237.9}:{lo:-247.6,hi:-238.4})},
  // The car leaves between its panels.
  ...(openedMarina?[{id:'puente-pardo',side:1,flush:false,axis:'x',at:farRail,lo:45.7,hi:54.9,level:(x:number,z:number)=>street(x,z)}] as const:[]),
  ...(openedMoralWest&&!openedMarina?[{id:'moral-marina',side:1,flush:false,axis:'x',at:moralEnd,lo:-195.7,hi:-185.7,lane:[-193.3,-190.8]}] as const:[]),
  ...(openedAgustin&&!openedMarina?[{id:'agustin-marina',side:1,flush:false,axis:'x',at:agustinEnd,lo:openedCruzVerde?-73.8:-73.6,hi:-63.7}] as const:[]),
  ...(openedBolognesi&&!openedMarina?[{id:'bolognesi-puente',side:1,flush:false,axis:'x',at:bolognesiEnd,lo:49,hi:58}] as const:[]),
] as const
/** Metres from the middle of the streets past their rails, for the invented city behind. */
export const beyond=(x:number,z:number)=>Math.min(z>end.bolivar?Math.abs(x+(openedBolognesi?177.8:openedAgustin?179.7:openedMoralWest?178.1:175.8)):99,z>end.villalba?Math.abs(x+(openedBolognesi?274.8:openedCruzVerde?272.8:242.8)):99,openedBolognesi&&!openedMarina&&x<bolognesiEnd&&z>0?Math.abs(z-53.5):99,openedMoralWest&&!openedMarina&&x<moralEnd?Math.abs(z+190.7):99,openedAgustin&&z>-130&&x<agustinEnd?Math.abs(z+68.6):99)
/** The wall round the convent stands on Zela, Bolívar and Ugarte. */
export const convent=(w:Wall)=>w.street==='zela-convento'&&w.nz<0||w.street==='ugarte-convento'&&w.nz>0||(w.street==='bolivar'||w.street==='bolivar-2')&&w.nx<0&&(w.a.z+w.b.z)/2>-484&&(w.a.z+w.b.z)/2<-292
/** The map has no heights. The ground keeps the level the game has west of Santa Catalina: 5 cm lower past Zela than on Puente Grau, and 60 cm lower at Ugarte. */
const level=(x:number,z:number)=>openedAgustin&&x>-172&&z>-85?base(x,z)+(-.01-base(x,z))*clamp01((x+172)/(start.plaza+172)):base(x,z)
const court={long:Math.hypot(station.to[0]-station.from[0],station.to[1]-station.from[1])}
/** Metres to the west of the middle of the forecourt, and south from the middle of San Agustín. */
export function toForecourt(x:number,z:number){
  const tx=(station.to[0]-station.from[0])/court.long,tz=(station.to[1]-station.from[1])/court.long,dx=x-station.from[0],dz=z-station.from[1]
  return {side:-dx*tz+dz*tx,out:dx*tx+dz*tz}
}
const onForecourt=(x:number,z:number)=>{
  if(x>-405||x<-450||z>-38||z<-80)return false
  const {side,out}=toForecourt(x,z)
  return Math.abs(side)<station.half+2&&out>-2&&out<court.long+2
}
const downTo=['ugarte','moral','agustin','bolognesi','bridge'] as const
/** ENV_87. West of Villalba and Cruz Verde each street falls evenly to La Marina and meets its level across the whole mouth. Between two streets the nearest one counts. */
export const street=(x:number,z:number)=>{
  if(!openedMarina||x>-252)return level(x,z)
  const {way,d,s}=onForecourt(x,z)?{way:'agustin' as const,...along('agustin',x,z)}:nearest(x,z,downTo)
  // Cruz Verde and its corners stay level.
  if(way!=='bridge'&&(d>(onForecourt(x,z)?45:30)||s<1))return level(x,z)
  const y=wayLevel(way,x,z,s)
  if(way==='bolognesi'||way==='bridge')return y
  const end=ways[way].at(-1)!,near=Math.hypot(x-end[0],z-end[1])
  if(near>22)return y
  const t=1-clamp01((near-9)/9)
  return y+(avenueStreet(x,z)-y)*t*t*(3-2*t)
}
export const curb=.13,curbRun=.14
const climbs=['ugarte','moral','agustin'] as const
/** ENV_88. Level on the three climbs, where some sidewalks rise in steps. Undefined elsewhere. */
function climb(x:number,z:number){
  if(!openedMarina||x>-250||z>-40||z<-330)return
  const way=climbs.find(w=>z>climbBox[w][0]&&z<climbBox[w][1])
  if(!way)return
  const {d,s}=along(way,x,z)
  if(s<8||d>wide[way]+.6)return
  const road=street(x,z)
  if(d<=carriage[way])return road
  const {s:row,u}=placed(way,x,z),up=clamp01((d-carriage[way])/curbRun)
  // The kerb drops along the forecourt, so cars get in.
  const open=way==='agustin'&&u>0?clamp01((Math.abs(toForecourt(x,z).side)-station.half)/1.5):1
  return road+up*open*((treadLevel(way,u>0?'south':'north',row)??road)-road+curb)
}
const climbBox=Object.fromEntries(climbs.map(w=>{const z=ways[w].map(p=>p[1]);return [w,[Math.min(...z)-6,Math.max(...z)+6]]})) as unknown as Record<typeof climbs[number],readonly [number,number]>
export const height=(x:number,z:number)=>climb(x,z)??street(x,z)+curb*clamp01(fromRoad(x,z)/curbRun)*(openedAgustin&&z>-100?clamp01((start.plaza-x)/1.6):x>-90?clamp01((start.catalina-x)/1.6):1)
/** ENV_84. The church's forecourt is level with the sidewalk before its gate. */
export const inCourt=(x:number,z:number)=>openedAgustin&&x> -173.8&&x< -150.6&&z> -61.9&&z< -47.2
export const courtLevel=height(churchDoor.x,-62.3)
/** The wing of the convent east of the forecourt, its outer stair, and the wall from there to the gate. Placed after photographs, sizes are guesses. */
export const wing={x:-150.6,near:-61.3,far:-47.3,top:7,stair:{width:1.75,from:-57.6,landing:-50.6,rise:3.1},wall:{from:-158.95,z:-61.35,top:2.2}} as const
const courtSolids:readonly Solid[]=[
  {x:wing.x+.6,z:(wing.near+wing.far)/2,width:1.2,depth:wing.far-wing.near+1,yaw:0,top:wing.top},
  {x:wing.x-wing.stair.width/2,z:(wing.stair.from+wing.far)/2,width:wing.stair.width,depth:wing.far-wing.stair.from,yaw:0,top:wing.stair.rise},
  {x:(wing.wall.from+wing.x)/2,z:wing.wall.z,width:wing.x-wing.wall.from,depth:.5,yaw:0,top:wing.wall.top},
]
export const agustinSolids=openedAgustin?[...churchSolids,...railings,...courtSolids]:[]
/** ENV_83. Passage and patio of Casa del Moral, open to visitors. */
export function inCasa(x:number,z:number):'passage'|'patio'|undefined{
  if(!openedMoralWest||x>-140||x< -170||z< -180.6||z> -150)return
  const [u,v]=toHouse(x,z)
  if(v>patio.near)return v<.6&&u>=passage.east&&u<=passage.west?'passage':undefined
  return v>=patio.far&&u>=patio.east&&u<=patio.west?'patio':undefined
}
export const casaLevel=height(stand.x,stand.z)
export const casaSolids=openedMoralWest?footprints:[]
/** ENV_87. Low walls in the place of the railing: from above they stop feet, from below they are out of reach. */
export const parapets:readonly Solid[]=walls.filter(railed).map(({a,b,nx,nz,length,yaw})=>{
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2
  return {x:x-.25*nx,z:z-.25*nz,width:length+.04,depth:.5,yaw,top:height(x+nx*.2,z+nz*.2)+1.3}
})
/** ENV_88. What stands in the forecourt: middle by metres west and south of its line, width and depth along it, and height. The canopy hangs clear of heads. */
export const forecourt={end:court.long,canopy:{side:-3,out:19,width:9,deep:13,low:4.6,high:5.4},
  things:[{id:'post',side:-3,out:14.6,width:.42,deep:.42,top:4.7},{id:'post',side:-3,out:23.4,width:.42,deep:.42,top:4.7},
    ...[[-3,16.6],[-3,21.4]].map(([side,out])=>({id:'pump',side:side!,out:out!,width:.62,deep:1.05,top:1.95})),{id:'planter',side:-2.6,out:6.6,width:8.5,deep:1.5,top:.55}]} as const
export const fromForecourt=(side:number,out:number)=>{
  const tx=(station.to[0]-station.from[0])/court.long,tz=(station.to[1]-station.from[1])/court.long
  return {x:station.from[0]+out*tx-side*tz,z:station.from[1]+out*tz+side*tx,nx:tx,nz:tz}
}
export const stationSolids:readonly Solid[]=openedMarina?[...forecourt.things.map(t=>({...fromForecourt(t.side,t.out),width:t.width,depth:t.deep,top:t.top})),{...fromForecourt(0,court.long+.2),width:station.half*2+1,depth:.6,top:3}]
  .map(({x,z,nx,nz,width,depth,top})=>({x,z,width,depth,yaw:Math.atan2(nx,nz),top:top+street(x,z)})):[]
/** Under the canopy no rain falls. */
export const roofed=(x:number,z:number)=>{
  if(!openedMarina||x>-405||x<-450||z>-38||z<-80)return false
  const {side,out}=toForecourt(x,z),c=forecourt.canopy
  return Math.abs(side-c.side)<c.width/2+.2&&Math.abs(out-c.out)<c.deep/2+.2
}
export const bolivarFloor=(x:number,z:number)=>inside(x,z)?height(x,z):inCasa(x,z)?casaLevel:inCourt(x,z)?courtLevel:undefined
/** Places on the bridge, over the bank and La Marina. */
export const onBridge=(x:number,z:number)=>openedMarina&&x<-476.4&&z>40&&z<62&&inside(x,z)
export const bolivarName=(x:number,z:number)=>inside(x,z)?grid.street(x,z).name:inCasa(x,z)?'Casa del Moral':inCourt(x,z)?'San Agustín':undefined
/** For rain, also over the last metres of Zela at Santa Catalina, where no wall crosses it. */
export function clearance(x:number,z:number){
  if(x>-84&&x< -64&&Math.abs(z+489.6)<5.4)return 5.4-Math.abs(z+489.6)
  if(openedUgarteWest&&x>-84&&x< -64&&Math.abs(z+288.4)<5.4)return 5.4-Math.abs(z+288.4)
  if(openedMoralWest&&x>-84&&x< -64&&Math.abs(z+185.2)<5.4)return 5.4-Math.abs(z+185.2)
  if(openedAgustin&&x>-74&&x< -60&&z> -74&&z< -56)return Math.min(z+74,-56-z)
  if(openedBolognesi&&x>-74&&x< -60&&z>43.3&&z<mercedCorner)return Math.min(z-43.3,mercedCorner-z)
  if(inside(x,z))return grid.clearance(x,z)
  if(inCourt(x,z))return Math.min(x+173.6,-152.4-x,z+61.7,-47.3-z)
  const room=inCasa(x,z)
  if(!room)return
  const [u,v]=toHouse(x,z)
  return room==='passage'?-1:Math.min(u-patio.east,patio.west-u,v-patio.far,patio.near-v)
}
