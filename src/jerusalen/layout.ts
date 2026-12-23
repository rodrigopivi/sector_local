// ENV_69 • Jerusalén from Mercaderes to Moral, and the east end of Moral.
//
// Plaza metres, +X east, −Z away from the plaza. The walls follow the building
// outlines catalogued in REF_15 (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). They are mapped, not surveyed.
// Kerbs, sidewalk widths, closures and all heights are provisional. This file
// is plain data: no rendering, collision objects or player state.
import {district} from '../sanFrancisco/contracts'
import {clamp01} from '../elevations'
import {streetLevel} from '../passageLayout'
import {sunatCorner} from './mode'

type Pair=readonly [number,number]
export type XZ={x:number,z:number}
export type Street='jerusalen'|'moral'|'jerusalen-2'|'san-jose'
const moral=district.crossings[0]!
/** The rails of the closed map, where the new ground begins. */
export const start={z:-82.1,x:moral.closures[1]!.at}
const {z0:far,z1:near}=moral.zone
export const closures=[
  {id:'jerusalen-2',axis:'z',at:-202,lo:184.57,hi:189.99},
  {id:'san-jose',axis:'x',at:208,lo:-188.07,hi:-177.59},
] as const

// The outline of the open ground, block by block, always in the same sense.
// Each wall below runs from a to b with its normal pointing into the street.
const runs:{street:Street,side:string,line:Pair[]}[]=[
  {street:'jerusalen',side:'west',line:[[183.61,-176.84],[182,-148.37],[181.76,-146.13],[181.38,-123.38],[181.38,-121.63],
    [181.42,-112.05],[181.19,-110.05],[180.96,-104.55],[181.08,-103.05],[180.91,-94.8],[180.76,-92.8],[180.4,start.z]]},
  {street:'jerusalen',side:'east',line:[[sunatCorner,start.z],[193.87,-99.44],[191.48,-101.21],[192.45,-121.82],[192.92,-123.06],
    [193.23,-131.31],[193.45,-132.8],[194.15,-149.04],[195.1,-152.51],[196.27,-178.08]]},
  {street:'san-jose',side:'plaza',line:[[196.27,-178.08],[208,-177.59]]},
  {street:'san-jose',side:'far',line:[[208,-188.07],[189.93,-188.08]]},
  {street:'jerusalen-2',side:'east',line:[[189.93,-188.08],[189.99,-202]]},
  {street:'jerusalen-2',side:'west',line:[[184.57,-202],[184.29,-193.94]]},
  {street:'moral',side:'far',line:[[184.29,-193.94],[154.48,-194.48],[153.99,-189.7],[140.99,-189.59],[140.73,-192.58],
    [128.73,-193.14],[117.48,-193.28],[116.99,-189.4],[92.49,-189.39],[start.x,far]]},
  {street:'moral',side:'plaza',line:[[start.x,near],[97.76,-179.27],[103.26,-176.17],[128.26,-177.11],[130.01,-176.75],
    [146.26,-176.31],[149.76,-178.05],[183.61,-176.84]]},
]
export const walls=runs.flatMap(({street,side,line})=>line.slice(1).map(([ax,az],i)=>{
  const [bx,bz]=line[i]!,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  return {street,side,a:{x:ax,z:az},b:{x:bx,z:bz},length,nx:-dz/length,nz:dx/length,yaw:-Math.atan2(dz,dx)}
}))
export const outline:readonly Pair[]=[...runs[0]!.line,...runs.slice(1).flatMap(r=>r.line)]

export function inside(x:number,z:number){
  if(x<start.x||x>208||z< -202||z>start.z)return false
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

/** Wall position across a straight run, read from the outline. */
export function wallAt(side:'west'|'east'|'far'|'plaza',t:number){
  const along=side==='west'||side==='east'
  const row=walls.filter(w=>w.side===side&&w.street===(along?'jerusalen':'moral'))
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
// Kerbs. The west sidewalk of Jerusalén keeps 1.8 m, wider than a centred road
// would leave. The road is 5.2 m, with the cycle lane on its east side.
const west=table([[-202,185.35],[-190,185.2],[-177,185.45],[-148,183.85],[-112,183.2],[start.z,182.6]])
const east=table([[-202,189.25],[-188.5,189.2],[-177,190.65],[-148,189.05],[-112,188.4],[start.z,187.8]])
const {z0:roadFar,z1:roadNear}=moral.road
const north=table([[start.x,roadFar],[start.x+2.4,-187.9],[start.x+10,-187.8],[188,-187.8],[198,-187.35],[208,-187.35]])
const south=table([[start.x,roadNear],[start.x+10,-181.8],[208,-181.8]])
export const kerbs={west,east,north,south}
const radius=2.5
/** Distance from the road's edge onto the sidewalk. Zero or less on the road. */
export function fromRoad(x:number,z:number){
  const a=Math.max(west(z)-x,x-east(z)),b=Math.max(north(x)-z,z-south(x))
  if(a<=0||b<=0)return Math.min(a,b)
  return a<radius&&b<radius?radius-Math.hypot(radius-a,radius-b):Math.min(a,b)
}

// The map gives no heights. Join the game's own two levels: all of the rise on
// Jerusalén, Moral level from San Francisco.
const join=-177,top=district.section(join).street
export function street(z:number){
  return z<=join?district.section(z).street:streetLevel+(top-streetLevel)*clamp01((start.z-z)/(start.z-join))
}
const {curbHeight,curbRun}=district.profile
export function height(x:number,z:number){
  const d=fromRoad(x,z)
  // Mercaderes has no raised sidewalk. Ease up from it.
  const ramp=clamp01((start.z-z)/2)
  return street(z)+curbHeight*clamp01(d/curbRun)*ramp
}
export function jerusalenFloor(x:number,z:number){
  return inside(x,z)?height(x,z):undefined
}
export function jerusalenName(x:number,z:number){
  if(!inside(x,z))return
  if(x>196.3)return 'Calle San José'
  return x>183.6||z>-176?'Calle Jerusalén':'Calle Moral'
}
/** Westbound cars on Moral come from San José. */
export const trafficStart=208
/** The mapped cycle lane, 1.5 m wide. */
export const cycle={x:(z:number)=>Math.min(186.81+(-64.52-z)*2.62/121,east(z)-.75),width:1.5}
