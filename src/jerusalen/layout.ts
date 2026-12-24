// ENV_69 • Jerusalén from Mercaderes to Moral, and the east end of Moral.
// ENV_72 • Jerusalén on to Ugarte, and the east end of Ugarte.
// ENV_73 • Jerusalén on to Zela, and the east end of Zela.
//
// Plaza metres, +X east, −Z away from the plaza. The walls follow the building
// outlines catalogued in REF_15 (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). They are mapped, not surveyed.
// Kerbs, sidewalk widths, closures and all heights are provisional. This file
// is plain data: no rendering, collision objects or player state.
import {district} from '../sanFrancisco/contracts'
import {clamp01} from '../elevations'
import {streetLevel} from '../passageLayout'
import {openedNorth,openedZela,sunatCorner} from './mode'
import {openedEast} from '../grau/mode'

type Pair=readonly [number,number]
export type XZ={x:number,z:number}
export type Street='jerusalen'|'moral'|'jerusalen-2'|'san-jose'|'ugarte'|'santa-marta'|'jerusalen-3'|'zela'|'melgar'|'jerusalen-4'
const moral=district.crossings[0]!
/** The rails of the closed map, where the new ground begins. */
export const start={z:-82.1,x:moral.closures[1]!.at}
const {z0:far,z1:near}=moral.zone
const ugarte=district.crossings[1]!
/** Where Ugarte begins, at its old rail. */
export const ugarteStart=ugarte.closures[1]!.at
const zela=district.crossings[2]!
/** Where the east end of Zela begins, at its old rail. */
export const zelaStart=zela.closures[1]!.at
const end={x:208,z:openedZela?-445:-324}
const sanJose={id:'san-jose',axis:'x',at:208,lo:-188.07,hi:-177.59} as const
export const closures=openedNorth?[sanJose,
  {id:'santa-marta',axis:'x',at:end.x,lo:-311.59,hi:-300.24},
  ...(openedZela?[{id:'melgar',axis:'x',at:end.x,lo:-435.57,hi:-422.1},
    // Jerusalén goes on to Puente Grau (ENV_76).
    ...(openedEast?[]:[{id:'jerusalen-4',axis:'z',at:end.z,lo:188.5,hi:198.12}] as const)] as const:
    [{id:'jerusalen-3',axis:'z',at:end.z,lo:185.6,hi:194.57}] as const),
] as const:[
  {id:'jerusalen-2',axis:'z',at:-202,lo:184.57,hi:189.99},sanJose,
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
  // The map leaves only 5.4 m here, beside way 534024836. Its neighbours stand
  // 4 m further back, so the drawing is doubtful. No photograph shows it yet.
  {street:'jerusalen-2',side:'east',line:[[189.93,-188.08],openedNorth?[190,-204.04]:[189.99,-202]]},
  {street:'jerusalen-2',side:'west',line:[openedNorth?[184.76,-207.75]:[184.57,-202],[184.29,-193.94]]},
  {street:'moral',side:'far',line:[[184.29,-193.94],[154.48,-194.48],[153.99,-189.7],[140.99,-189.59],[140.73,-192.58],
    [128.73,-193.14],[117.48,-193.28],[116.99,-189.4],[92.49,-189.39],[start.x,far]]},
  {street:'moral',side:'plaza',line:[[start.x,near],[97.76,-179.27],[103.26,-176.17],[128.26,-177.11],[130.01,-176.75],
    [146.26,-176.31],[149.76,-178.05],[183.61,-176.84]]},
]
const closed=[...runs]
// ENV_72. Kept after the first runs, so the houses there keep their numbers.
// Straight lines close the gaps the map leaves between buildings.
const corner:Pair[]=[[187.35,-302.22],[187.2,-280.31],[186.53,-261.28],[185.91,-242.57],[185.35,-225.69],[184.76,-207.75]]
const more:typeof runs=openedNorth?[
  {street:'jerusalen-2',side:'east',line:[[190,-204.04],[194.27,-204.34],[194.29,-206.64],[194.47,-227.92],[193.21,-228.97],[193.42,-235.91],
    [195.65,-243.9],[195.74,-254.58],[196.56,-265.27],[196.64,-269.41],[196.55,-281.11],[197.33,-300.79]]},
  {street:'santa-marta',side:'plaza',line:[[197.33,-300.79],[end.x,-300.24]]},
  {street:'santa-marta',side:'far',line:[[end.x,-311.59],[194.47,-311.42]]},
  {street:'jerusalen-3',side:'east',line:[[194.47,-311.42],openedZela?[194.57,-325.21]:[194.57,end.z]]},
  {street:'jerusalen-3',side:'west',line:[openedZela?[185.61,-325.08]:[185.6,end.z],[185.36,-313.18]]},
  {street:'ugarte',side:'far',line:[[185.36,-313.18],[180.76,-313.25],[180.19,-312.85],[174.9,-313.06],[170.09,-313.83],[167.7,-311.99],
    [143.58,-312.52],[142.78,-313.1],[130.03,-312.61],[118.39,-313.3],[99.08,-314.07],[96.12,-312.97],[ugarteStart,ugarte.zone.z0]]},
  {street:'ugarte',side:'plaza',line:[[ugarteStart,ugarte.zone.z1],[95.24,-303.9],[95.35,-302.5],[109.19,-302.21],[109.28,-303.81],[119.66,-303.59],
    [119.8,-302.19],[137.16,-302.79],[144.83,-303.22],[161.94,-303.69],[187.35,-302.22]]},
  {street:'jerusalen-2',side:'west',line:corner},
]:[]
// ENV_73. North of Ugarte the map draws only some of the buildings. Straight
// lines close the rest. The longest is on the far side of Zela, west of X 129.6.
const last:typeof runs=openedZela?[
  {street:'jerusalen-3',side:'east',line:[[194.57,-325.21],[196.6,-341.23],[196.81,-353.72],[198,-368.14],[199.81,-379.81],[197.2,-381.97],
    [197.97,-397.87],[196.75,-398.41],[196.17,-410.69],[197.71,-411.7],[197.23,-421.53]]},
  {street:'melgar',side:'plaza',line:[[197.23,-421.53],[end.x,-422.1]]},
  {street:'melgar',side:'far',line:[[end.x,-435.57],[198.11,-435.46]]},
  {street:'jerusalen-4',side:'east',line:[[198.11,-435.46],[198.12,end.z]]},
  {street:'jerusalen-4',side:'west',line:[[188.5,end.z],[188.4,-434.5]]},
  {street:'zela',side:'far',line:[[188.4,-434.5],[165.58,-434.34],[129.56,-435.09],[zelaStart,zela.zone.z0]]},
  {street:'zela',side:'plaza',line:[[zelaStart,zela.zone.z1],[98.18,-424.55],[103.12,-423.43],[114.88,-423.97],[122.46,-422.18],[127.59,-422.27],
    [146.87,-422.74],[166.62,-422.36],[176.31,-422.45],[188.3,-422.38]]},
  {street:'jerusalen-3',side:'west',line:[[188.3,-422.38],[187.77,-395.57],[187.22,-382.56],[187.43,-367.84],[185.37,-354.6],[185.34,-349.15],
    [185.38,-347.69],[185.3,-340.02],[185.61,-325.08]]},
]:[]
runs.push(...more,...last)
export const walls=runs.flatMap(({street,side,line})=>line.slice(1).map(([ax,az],i)=>{
  const [bx,bz]=line[i]!,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  return {street,side,a:{x:ax,z:az},b:{x:bx,z:bz},length,nx:-dz/length,nz:dx/length,yaw:-Math.atan2(dz,dx)}
}))
// The new ground goes in between the two sides of Jerusalén past Moral.
const cut=closed.findIndex(r=>r.street==='jerusalen-2')+1
// and the last block between the two sides past Ugarte.
const turn=more.findIndex(r=>r.street==='jerusalen-3')+1
export const outline:readonly Pair[]=[...closed.slice(0,cut),...more.slice(0,turn),...last,...more.slice(turn),...closed.slice(cut)].flatMap(r=>r.line)

export function inside(x:number,z:number){
  if(x<start.x||x>end.x||z<(openedNorth?end.z:-202)||z>start.z)return false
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

/** Wall position across a straight run, read from the outline. Block 0 ends at Moral, 1 at Ugarte and 2 at Zela. */
export type BlockNumber=0|1|2
export function wallAt(side:'west'|'east'|'far'|'plaza',t:number,block:BlockNumber=0){
  const along=side==='west'||side==='east'
  const row=walls.filter(w=>w.side===side&&w.street===(along?(['jerusalen','jerusalen-2','jerusalen-3'] as const)[block]:(['moral','ugarte','zela'] as const)[block]))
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
// Past Moral the road is 3.9 m beside the doubtful corner, then 4.8 m.
const zelaKerb=(shift:number)=>(openedZela?[[-446,190.8],[-436,190.6],[-422,190.2],[-411,189.9],[-396,189.9],[-383,189.5],[-368,189.4],[-354,187.9],[-341,187.7],[-325,187.4]]
  .map(([z,x])=>[z!,+(x!+shift).toFixed(2)]):[]) as unknown as Pair[]
const west=table([...zelaKerb(0),...(openedNorth?[[-313,187.3],[-302,188.95],[-280,188.8],[-261,188.1],[-242.6,187.5],[-232,187.15],[-212,186.5],[-204,185.35]] as Pair[]:[]),[-202,185.35],[-190,185.2],[-177,185.45],[-148,183.85],[-112,183.2],[start.z,182.6]])
const east=table([...zelaKerb(4.8),...(openedNorth?[[-313,192.1],[-302,193.75],[-280,193.6],[-261,192.9],[-242.6,192.3],[-232,191.95],[-212,191.3],[-204,189.25]] as Pair[]:[]),[-202,189.25],[-188.5,189.2],[-177,190.65],[-148,189.05],[-112,188.4],[start.z,187.8]])
const {z0:roadFar,z1:roadNear}=moral.road
const north=table([[start.x,roadFar],[start.x+2.4,-187.9],[start.x+10,-187.8],[184,-187.8],[190,-186.95],[198,-186.5],[208,-186.5]])
const south=table([[start.x,roadNear],[start.x+10,-181.8],[208,-181.8]])
const {z0:ugarteFar,z1:ugarteNear}=ugarte.road
const north2=table([[ugarteStart,ugarteFar],[ugarteStart+10,-310.6],[167,-310.5],[208,-310.1]])
const south2=table([[ugarteStart,ugarteNear],[ugarteStart+2.4,-305.15],[ugarteStart+10,-305.2],[190,-305.2],[198,-304.6],[208,-304.6]])
const {z0:zelaFar,z1:zelaNear}=zela.road
const north3=table([[zelaStart,zelaFar],[zelaStart+12,-432.4],[208,-432.4]])
const south3=table([[zelaStart,zelaNear],[zelaStart+12,-427],[208,-427]])
export const kerbs={west,east,north,south,north2,south2,north3,south3}
const radius=2.5
/** Distance from the road's edge onto the sidewalk. Zero or less on the road. */
export function fromRoad(x:number,z:number){
  const a=Math.max(west(z)-x,x-east(z)),past=openedNorth&&z< -250
  const b=openedZela&&z< -370?Math.max(north3(x)-z,z-south3(x)):past?Math.max(north2(x)-z,z-south2(x)):Math.max(north(x)-z,z-south(x))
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
  if(openedZela&&z< -330){
    if(z> -421||z< -436.2)return 'Calle Jerusalén'
    return x>197.5?'Calle Mariano Melgar':x<188.3?district.crossings[2]!.name:'Calle Jerusalén'
  }
  if(z< -250&&x>196)return 'Calle Santa Marta'
  if(z< -250&&x<186)return 'Calle Ugarte'
  if(z> -200&&x>196.3)return 'Calle San José'
  return x>183.6||z>-176||z< -196?'Calle Jerusalén':'Calle Moral'
}
/** Westbound cars on Moral come from San José. */
export const trafficStart=208
/** The mapped cycle lane, 1.5 m wide. */
export const cycle={x:(z:number)=>Math.min(186.81+(-64.52-z)*2.62/121,east(z)-.75),width:1.5}
