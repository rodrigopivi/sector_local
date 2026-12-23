// ENV_75 • From the park of San Francisco to Puente Grau, and down to Santa Catalina.
//
// Plaza metres, +X east, −Z north. The walls follow the building outlines of
// REF_11 (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). They are mapped, not surveyed.
// Kerbs, sidewalk widths, closures and all heights are provisional. This file
// is plain data: no rendering, collision objects or player state.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'
import {precinct} from '../sanFrancisco/contracts'
import {sides as catalina,end as catalinaEnd} from '../santaCatalina/layout'
import {mouthEast} from './mode'

type Pair=readonly [number,number]
export type XZ={x:number,z:number}
export type Street='lane'|'convent'|'grau'|'catalina'|'catalina-2'
/** Where the new ground meets the park and the old end of Santa Catalina. */
export const start={park:precinct.north,catalina:catalinaEnd}
const end={west:-82,east:24,north:-574}
export const closures=[
  {id:'puente-grau-west',axis:'x',at:end.west,lo:-560.45,hi:-550.9},
  {id:'puente-grau-east',axis:'x',at:end.east,lo:-559.16,hi:-550.8},
  {id:'catalina-3',axis:'z',at:end.north,lo:-64.2,hi:-51.8},
] as const

const park=precinct.west,old=catalina.map(s=>s.x) as [number,number]
// The outline of the open ground, always in the same sense. Each wall runs
// from a to b with its normal pointing into the street.
const runs:{street:Street,side:string,line:Pair[]}[]=[
  // The map has no building at the street up to Z −544, only one 1 to 3 m behind it.
  {street:'lane',side:'west',line:[[park,start.park],[3.12,-544.45],[3.13,-550.22]]},
  // X −13.4 to −6.8 is a gap on the map.
  {street:'grau',side:'south',line:[[3.13,-550.22],[-6.8,-550.21],[-13.39,-550.03],[-54.9,-550.61]]},
  {street:'catalina',side:'east',line:[[-54.9,-550.61],[-55.41,-522.54],[-53.84,-520.15],[-53.91,-510.31],[-53.9,-504.3],[old[1],-504],[old[1],start.catalina]]},
  {street:'catalina',side:'west',line:[[old[0],start.catalina],[-65.25,-502.2],[-65.26,-507.2],[-65.68,-513.63],[-65.25,-521.95],[-64.75,-523.97],[-64.49,-539.19],[-65.73,-539.83],[-65.51,-545.3],[-65.6,-550.1]]},
  // West of Santa Catalina the map draws only parts of the fronts.
  {street:'grau',side:'south',line:[[-65.6,-550.1],[end.west,-550.9]]},
  {street:'grau',side:'north',line:[[end.west,-560.45],[-73.44,-560.1],[-64.38,-560.64]]},
  {street:'catalina-2',side:'west',line:[[-64.38,-560.64],[-64.04,-566.29],[-64.2,end.north]]},
  {street:'catalina-2',side:'east',line:[[-51.8,end.north],[-51.66,-560.98]]},
  {street:'grau',side:'north',line:[[-51.66,-560.98],[-32.44,-559.17],[-17.83,-558.79],[-.6,-558.96],[15.99,-558.69],[end.east,-559.16]]},
  {street:'grau',side:'south',line:[[end.east,-550.8],[10,-550.24]]},
  {street:'lane',side:'east',line:[[10,-550.24],[11.15,-518.01]]},
  // The boundary of the church's grounds, a wall and not a row of houses.
  {street:'convent',side:'east',line:[[11.15,-518.01],[10.9,-516],[mouthEast,-487.8],[mouthEast,start.park]]},
]
export const walls=runs.flatMap(({street,side,line})=>line.slice(1).map(([bx,bz],i)=>{
  const [ax,az]=line[i]!,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  return {street,side,a:{x:ax,z:az},b:{x:bx,z:bz},length,nx:-dz/length,nz:dx/length,yaw:-Math.atan2(dz,dx)}
}))
export const outline:readonly Pair[]=runs.flatMap(r=>r.line)

export function inside(x:number,z:number){
  if(x<end.west||x>end.east||z<end.north||z>=start.park)return false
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
/** Wall position across Puente Grau (north, south), Santa Catalina (west, east) or the lane. */
export function wallAt(side:'north'|'south'|'west'|'east',t:number,lane=false){
  const along=side==='west'||side==='east'
  const streets:readonly Street[]=!along?['grau']:lane?['lane','convent']:['catalina','catalina-2']
  const get=(p:XZ)=>along?p.z:p.x,other=(p:XZ)=>along?p.x:p.z
  const w=walls.find(({side:s,street,a,b})=>s===side&&streets.includes(street)&&Math.abs(get(b)-get(a))>.5&&
    t>=Math.min(get(a),get(b))-1e-6&&t<=Math.max(get(a),get(b))+1e-6)!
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
// Kerbs. The road is 5 to 6 m wide. The sidewalks take what the mapped walls leave.
const north=table([[end.west,-558.2],[-66,-558.4],[-52,-558.6],[-32,-557.4],[-18,-557.05],[end.east,-556.95]])
const south=table([[end.west,-552.6],[-66,-552.4],[-54.9,-552.4],[-13.4,-551.8],[10,-552],[end.east,-552.5]])
const left=table([[end.north,-61.9],[-561,-61.9],[-550,-62.6],[-540,-62.2],[-524,-62.4],[-510,-62.7],[-505,-62.4],[start.catalina,old[0]+2.65]])
const right=table([[end.north,-54.4],[-561,-54.6],[-550,-57],[-540,-57.2],[-524,-57.4],[-510,-56.4],[-505,-55.9],[start.catalina,old[1]-2.65]])
export const kerbs={north,south,west:left,east:right}
const radius=2
/** Distance from the road's edge onto the sidewalk. Zero or less on the road. */
export function fromRoad(x:number,z:number){
  const a=Math.max(left(z)-x,x-right(z)),b=Math.max(north(x)-z,z-south(x))
  if(a<=0||b<=0)return Math.min(a,b)
  return a<radius&&b<radius?radius-Math.hypot(radius-a,radius-b):Math.min(a,b)
}
// The map gives no heights. The road keeps the ground the game already has
// here, level along the lane and falling 60 cm from there to Santa Catalina.
const curbHeight=.13
export const curbRun=.14
export const street=base
/** The lane has no kerb. It lies level with the park, and the kerb of Puente Grau is lowered across its mouth. */
export const mouth={x:6.56,low:2.2,high:3.4,from:-541,to:-545,line:-550.2}
const flank=(x:number)=>clamp01((Math.abs(x-mouth.x)-mouth.low)/(mouth.high-mouth.low))
export function height(x:number,z:number){
  const y=base(x,z)
  if(x>-1&&z>mouth.line)return y+.004+(curbHeight-.004)*clamp01((mouth.from-z)/(mouth.from-mouth.to))*flank(x)
  // The old end of Santa Catalina has lowered kerbs.
  const rise=x>-1&&z>-555?.004+(curbHeight-.004)*flank(x):curbHeight
  return y+rise*clamp01(fromRoad(x,z)/curbRun)*clamp01((start.catalina-z)/1.6)
}
export function grauFloor(x:number,z:number){
  return inside(x,z)?height(x,z):undefined
}
export function grauName(x:number,z:number){
  if(!inside(x,z))return
  if(x>0&&z>mouth.line)return 'Calle San Francisco'
  return x<-51.7&&x>-64.4&&(z>-550.6||z<-560.7)?'Calle Santa Catalina':x<-51.7&&z>-550?'Calle Santa Catalina':'Calle Puente Grau'
}
