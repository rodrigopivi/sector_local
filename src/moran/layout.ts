// ENV_74 • General Morán from the plaza, San Juan de Dios back to Mercaderes, and the yard of La Compañía.
//
// Plaza metres, +X east, +Z south, away from the Cathedral. The walls follow the
// building outlines catalogued in REF_16 (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). They are mapped, not surveyed.
// Kerbs, sidewalk widths, closures and all heights are provisional. This file
// is plain data: no rendering, collision objects or player state.
import {cornerFloor} from '../paving/plazaCorners'
import {clamp01} from '../elevations'
import {streetLevel} from '../passageLayout'
import {stand} from '../compania/stand'

type Pair=readonly [number,number]
export type XZ={x:number,z:number}
export type Street='moran'|'yard'|'san-juan'|'santo-domingo'|'san-juan-2'|'portal'
/** The old rail on General Morán, where the new ground begins, and the one on Mercaderes. */
export const start={x:74,z:-48.5}
const end={x:208,z:76}
/** From the church's metres to the plaza's. */
export const fromChurch=(x:number,z:number):Pair=>
  [stand.x+x*Math.cos(stand.yaw)+z*Math.sin(stand.yaw),stand.z-x*Math.sin(stand.yaw)+z*Math.cos(stand.yaw)]
// The railing stands on a low wall. Keep the feet clear of its piers.
const corner=fromChurch(10.15,13.45),west=fromChurch(10.15,11.5)
export const yard={x:+west[0].toFixed(2),z:+corner[1].toFixed(2)}
/** Álvarez Thomas is wider than its old rail once the invented house is gone. */
export const thomas={id:'alvarez-thomas',axis:'z',at:64,lo:58.4,hi:yard.x} as const
export const closures=[
  {id:'santo-domingo',axis:'x',at:end.x,lo:58.1,hi:64.35},
  {id:'san-juan-2',axis:'z',at:end.z,lo:178.87,hi:186.37},
] as const

// The outline of the open ground, always in the same sense. Each wall runs
// from a to b with its normal pointing into the street.
const runs:{street:Street,side:string,line:Pair[]}[]=[
  // The side of the arcade building, drawn with the plaza.
  {street:'portal',side:'north',line:[[start.x,48.7],[89.6,48.7]]},
  // Up to X 117.6 the map has no building at the street, only one 8 m behind
  // it. The photograph shows houses at the sidewalk, so this line is a guess.
  {street:'moran',side:'north',line:[[89.6,48.7],[117.57,48.05],[123.27,48.1],[123.9,50.92],[139.54,51.73],[141.13,52.25],[152.19,52.97],[153.47,53.4],[177.18,53.96]]},
  {street:'san-juan',side:'west',line:[[177.18,53.96],[178.49,3.21],[178.84,-10],[177.71,-20.97],[178.56,-36.88],[179.96,-38.94],[180.4,start.z]]},
  {street:'san-juan',side:'east',line:[[189.8,start.z],[188.63,-44.82],[187.9,-43.26],[187.55,-23.82],[190.21,-20.9],[190.24,-.86],[186.66,3.24],[185.39,57.46]]},
  {street:'santo-domingo',side:'north',line:[[185.39,57.46],[end.x,58.1]]},
  {street:'santo-domingo',side:'south',line:[[end.x,64.35],[194.91,64.55],[186.35,64.21]]},
  {street:'san-juan-2',side:'east',line:[[186.35,64.21],[186.37,end.z]]},
  {street:'san-juan-2',side:'west',line:[[178.87,end.z],[178.4,63.98]]},
  {street:'moran',side:'south',line:[[178.4,63.98],[164.34,63.02],[163.55,63.76],[157.9,63.44],[155.2,64.24],[142.45,64.83],[140.14,63.68]]},
  // The cloister wall and the railing of the yard have their own models.
  {street:'yard',side:'south',line:[[140.14,63.68],[97.05,62.65],[yard.x,yard.z]]},
  {street:'yard',side:'west',line:[[yard.x,yard.z],[yard.x,thomas.at]]},
]
export const walls=runs.flatMap(({street,side,line})=>line.slice(1).map(([bx,bz],i)=>{
  const [ax,az]=line[i]!,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  return {street,side,a:{x:ax,z:az},b:{x:bx,z:bz},length,nx:-dz/length,nz:dx/length,yaw:-Math.atan2(dz,dx)}
}))
/** Open ground only: these edges meet the plaza and have no wall. */
const plaza:Pair[]=[[66,thomas.at],[66,58],[start.x,58]]
export const outline:readonly Pair[]=[...runs.flatMap(r=>r.line),...plaza]

export function inside(x:number,z:number){
  if(x<66||x>end.x||z<start.z||z>end.z)return false
  let hit=false
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [ax,az]=outline[i]!,[bx,bz]=outline[j]!
    if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))hit=!hit
  }
  return hit
}
/** Metres from a point to the nearest wall, for rain and furniture. */
export function clearance(x:number,z:number){
  let best=Infinity
  for(const {a,length,nx,nz} of walls){
    // Along the wall is (nz, −nx).
    const u=Math.min(length,Math.max(0,(x-a.x)*nz-(z-a.z)*nx))
    best=Math.min(best,Math.hypot(x-a.x-u*nz,z-a.z+u*nx))
  }
  return best
}
/** Wall position across General Morán (north, south) or San Juan de Dios (west, east). */
export function wallAt(side:'north'|'south'|'west'|'east',t:number){
  const along=side==='west'||side==='east'
  const row=walls.filter(w=>w.side===side&&(along?w.street==='san-juan':w.street==='moran'||w.street==='portal'||w.street==='yard'))
  const get=(p:XZ)=>along?p.z:p.x,other=(p:XZ)=>along?p.x:p.z
  const w=row.find(({a,b})=>t>=Math.min(get(a),get(b))-1e-6&&t<=Math.max(get(a),get(b))+1e-6)!
  return other(w.a)+(other(w.b)-other(w.a))*(t-get(w.a))/(get(w.b)-get(w.a))
}

function table(points:readonly Pair[]){
  return (t:number)=>{
    let i=1
    while(i<points.length-1&&points[i]![0]<t)i++
    const [a,u]=points[i-1]!,[b,v]=points[i]!
    return u+(v-u)*clamp01((t-a)/(b-a))
  }
}
// Kerbs. The photograph shows a wide sidewalk with trees beside the cloister
// wall and a narrow one across. The road is about 5.6 m, then 4.2 m on San Juan de Dios.
const north=table([[start.x,51.3],[90,51.5],[117,52.6],[124,53.4],[140,54.4],[153,55.6],[177,56.4],[186,59.2],[end.x,59.6]])
const south=table([[start.x,57.6],[90,57.9],[117,58.5],[140,60.1],[153,61.1],[177,61.5],[186,62.6],[end.x,62.8]])
const left=table([[start.z,182.6],[-39,182.2],[-21,180.7],[-10,181],[3,180.5],[54,179.2],[64,180.4],[end.z,180.7]])
const right=table([[start.z,186.8],[-39,186.1],[-21,185.4],[-10,185.4],[3,184.7],[54,183.4],[64,184.4],[end.z,184.5]])
export const kerbs={north,south,west:left,east:right}
/** Orange trees in wooden boxes beside the cloister wall, as in the photograph. Their number is a guess. */
export const planters=Array.from({length:8},(_,i)=>{
  const x=101+5.3*i
  return {x,z:+(south(x)+.62).toFixed(2),width:1.5,depth:.72}
})
const radius=2
/** Distance from the road's edge onto the sidewalk. Zero or less on the road. */
export function fromRoad(x:number,z:number){
  const a=Math.max(left(z)-x,x-right(z)),b=Math.max(north(x)-z,z-south(x))
  if(a<=0||b<=0)return Math.min(a,b)
  return a<radius&&b<radius?radius-Math.hypot(radius-a,radius-b):Math.min(a,b)
}
// The map gives no heights. Both ends of the loop lie at the plaza's street
// level, so the new streets stay level too.
const curbHeight=.13
export const curbRun=.14
export const street=()=>streetLevel
export function height(x:number,z:number){
  // Mercaderes has no raised sidewalk. Ease up from it. The kerbs of the plaza are 3.5 cm lower.
  const low=(from:number)=>.731+.269*clamp01((x-from)/3),ramp=Math.min(clamp01((z-start.z)/2),low(z>57?yard.x:start.x))
  if(x<yard.x&&z>57)return cornerFloor(x,z)??streetLevel
  return streetLevel+curbHeight*clamp01(fromRoad(x,z)/curbRun)*ramp
}
export function moranFloor(x:number,z:number){
  return inside(x,z)?height(x,z):undefined
}
export function moranName(x:number,z:number){
  if(!inside(x,z))return
  if(x>185.6&&z>57)return 'Calle Santo Domingo'
  if(x>177.4&&(z<54||z>64.1))return 'Calle San Juan de Dios'
  return x<78&&z>58.5?'Calle Álvarez Thomas':'Calle General Morán'
}
