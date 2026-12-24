// ENV_75 • From the park of San Francisco to Puente Grau, and down to Santa Catalina.
// ENV_76 • Puente Grau on to Jerusalén, and Jerusalén on from Zela.
//
// Plaza metres, +X east, −Z north. The walls follow the building outlines of
// REF_11 (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). They are mapped, not surveyed.
// Kerbs, sidewalk widths, closures and all heights are provisional. This file
// is plain data: no rendering, collision objects or player state.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'
import {district,precinct} from '../sanFrancisco/contracts'
import {sides as catalina,end as catalinaEnd} from '../santaCatalina/layout'
import {mouthEast,openedEast} from './mode'

type Pair=readonly [number,number]
export type XZ={x:number,z:number}
export type Street='lane'|'convent'|'grau'|'catalina'|'catalina-2'|'grau-2'|'tejada'|'jerusalen'|'jerusalen-2'|'ayacucho'
/** Where the new ground meets the park and the old end of Santa Catalina. */
export const start={park:precinct.north,catalina:catalinaEnd,jerusalen:-445}
const end={west:-82,east:openedEast?212:24,north:-574,tejada:-566,jerusalen:-572}
export const closures=[
  {id:'puente-grau-west',axis:'x',at:end.west,lo:-560.45,hi:-550.9},
  ...(openedEast?[{id:'tejada',axis:'z',at:end.tejada,lo:55.32,hi:62.51},{id:'jerusalen-5',axis:'z',at:end.jerusalen,lo:192.84,hi:203.9},
    {id:'ayacucho',axis:'x',at:end.east,lo:-563,hi:-551.82}] as const:[{id:'puente-grau-east',axis:'x',at:end.east,lo:-559.16,hi:-550.8}] as const),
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
  {street:'grau',side:'north',line:[[-51.66,-560.98],[-32.44,-559.17],[-17.83,-558.79],[-.6,-558.96],[15.99,-558.69],openedEast?[28.21,-559.39]:[end.east,-559.16]]},
  {street:'grau',side:'south',line:[openedEast?[26.53,-550.9]:[end.east,-550.8],[10,-550.24]]},
  {street:'lane',side:'east',line:[[10,-550.24],[11.15,-518.01]]},
  // The boundary of the church's grounds, a wall and not a row of houses.
  {street:'convent',side:'east',line:[[11.15,-518.01],[10.9,-516],[mouthEast,-487.8],[mouthEast,start.park]]},
]
// ENV_76. Kept after the first runs, so the houses there keep their numbers.
const more:typeof runs=openedEast?[
  {street:'grau-2',side:'north',line:[[28.21,-559.39],[55.73,-559.73]]},
  {street:'tejada',side:'west',line:[[55.73,-559.73],[55.32,end.tejada]]},
  {street:'tejada',side:'east',line:[[62.51,end.tejada],[62.55,-560.37]]},
  {street:'grau-2',side:'north',line:[[62.55,-560.37],[73.85,-560.61],[84.75,-559.98],[100.78,-560.25],[113.02,-560.44],[127.47,-560.9],[140.25,-560.85],
    [146.47,-560.91],[162.85,-561.53],[167.92,-561.4],[177.78,-561.58],[183.34,-561.93],[192.8,-561.76]]},
  {street:'jerusalen-2',side:'west',line:[[192.8,-561.76],[192.84,end.jerusalen]]},
  {street:'jerusalen-2',side:'east',line:[[203.9,end.jerusalen],[203.83,-563.07]]},
  {street:'ayacucho',side:'north',line:[[203.83,-563.07],[end.east,-563]]},
  {street:'ayacucho',side:'south',line:[[end.east,-551.82],[206.31,-551.84]]},
  {street:'jerusalen',side:'east',line:[[206.31,-551.84],[206.23,-539.67],[201.88,-534],[202.89,-521.85],[200.9,-516.54],[200.62,-504.77],
    [201.12,-501.63],[200.63,-494.5],[200.44,-492.16],[200.2,-465.57],[198.32,-462.96],[198.12,start.jerusalen]]},
  // X 180.3 to 189.6 on Puente Grau and most of the west side of Jerusalén are gaps on the map.
  {street:'jerusalen',side:'west',line:[[188.5,start.jerusalen],[188.67,-461.98],[189.8,-514.15],[189.54,-524.11],[189.59,-533.46],[189.6,-551.3]]},
  {street:'grau-2',side:'south',line:[[189.6,-551.3],[180.34,-551.76],[169.22,-550.83],[167.38,-549.71],[151.94,-550.14],[150.12,-550.81],[130.56,-550.83],
    [125.62,-550.85],[115.82,-550.83],[61.98,-550.7],[48.27,-550.71],[28.1,-550.28],[26.53,-550.9]]},
]:[]
// The new ground goes in between the two sides of Puente Grau.
const cut=runs.findIndex(r=>r.street==='grau'&&r.side==='north'&&r.line[0]![0]>-60)+1
export const outline:readonly Pair[]=[...runs.slice(0,cut),...more,...runs.slice(cut)].flatMap(r=>r.line)
runs.push(...more)
export const walls=runs.flatMap(({street,side,line})=>line.slice(1).map(([bx,bz],i)=>{
  const [ax,az]=line[i]!,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  return {street,side,a:{x:ax,z:az},b:{x:bx,z:bz},length,nx:-dz/length,nz:dx/length,yaw:-Math.atan2(dz,dx)}
}))

export function inside(x:number,z:number){
  if(x<end.west||x>end.east||z<end.north||z>=(x>150?start.jerusalen:start.park))return false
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
/** Wall position across Puente Grau (north, south), Santa Catalina (west, east), the lane or Jerusalén. */
export function wallAt(side:'north'|'south'|'west'|'east',t:number,lane:boolean|'jerusalen'=false){
  const along=side==='west'||side==='east'
  const streets:readonly Street[]=!along?['grau','grau-2']:lane==='jerusalen'?['jerusalen']:lane?['lane','convent']:['catalina','catalina-2']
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
const north=table([[end.west,-558.2],[-66,-558.4],[-52,-558.6],[-32,-557.4],[-18,-557.05],[24,-556.95],[60,-557.9],[120,-558.3],[167,-558.9],[190,-559.4],[212,-560.3]])
const south=table([[end.west,-552.6],[-66,-552.4],[-54.9,-552.4],[-13.4,-551.8],[10,-552],[24,-552.5],[60,-553],[120,-553.3],[167,-553.4],[190,-553.9],[212,-555.2]])
const left=table([[end.north,-61.9],[-561,-61.9],[-550,-62.6],[-540,-62.2],[-524,-62.4],[-510,-62.7],[-505,-62.4],[start.catalina,old[0]+2.65]])
const right=table([[end.north,-54.4],[-561,-54.6],[-550,-57],[-540,-57.2],[-524,-57.4],[-510,-56.4],[-505,-55.9],[start.catalina,old[1]-2.65]])
const left2=table([[-572,195.1],[-563,194.6],[-551,192.7],[-534,192.3],[-514,192.3],[-490,191.6],[-462,191.2],[-446,190.8]])
const right2=table([[-572,200.3],[-563,199.8],[-551,198],[-534,197.3],[-514,197.1],[-490,196.4],[-462,196],[-446,195.6]])
export const kerbs={north,south,west:left,east:right,west2:left2,east2:right2}
const radius=2
/** Distance from the road's edge onto the sidewalk. Zero or less on the road. */
export function fromRoad(x:number,z:number){
  const a=x>100?Math.max(left2(z)-x,x-right2(z)):Math.max(left(z)-x,x-right(z)),b=Math.max(north(x)-z,z-south(x))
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
/** Tejada opens on the far side of Puente Grau in the same way. */
export const tejada={x:59,low:2,high:3.2,from:-564.5,to:-561.5,line:-560.4}
const flank=(x:number,m=mouth)=>clamp01((Math.abs(x-m.x)-m.low)/(m.high-m.low))
export function height(x:number,z:number){
  const y=base(x,z)
  if(x>-1&&x<20&&z>mouth.line)return y+.004+(curbHeight-.004)*clamp01((mouth.from-z)/(mouth.from-mouth.to))*flank(x)
  if(x>55&&x<63&&z< -556.5){
    const low=.004+(curbHeight-.004)*flank(x,tejada)*clamp01((z-tejada.from)/(tejada.to-tejada.from))
    return y+low*(z<tejada.line?1:clamp01(fromRoad(x,z)/curbRun))
  }
  // The kerbs of Jerusalén are lower. Rise from them over three metres.
  if(x>100&&z> -460){
    const old=district.profile,t=clamp01((start.jerusalen-z)/3),d=fromRoad(x,z)
    return y+old.curbHeight*clamp01(d/old.curbRun)*(1-t)+curbHeight*clamp01(d/curbRun)*t
  }
  // The old kerbs of Santa Catalina are 2.5 cm lower.
  const rise=x>-1&&x<20&&z>-555?.004+(curbHeight-.004)*flank(x):curbHeight
  return y+rise*clamp01(fromRoad(x,z)/curbRun)*(x>100?1:1-.19*(1-clamp01((start.catalina-z)/1.6)))
}
export function grauFloor(x:number,z:number){
  return inside(x,z)?height(x,z):undefined
}
export function grauName(x:number,z:number){
  if(!inside(x,z))return
  if(x>150)return z>-550.5||z< -563?'Calle Jerusalén':x>203?'Calle Ayacucho':'Calle Puente Grau'
  if(x>50&&z< -560.4)return 'Calle Tejada'
  if(x>0&&x<20&&z>mouth.line)return 'Calle San Francisco'
  return x<-51.7&&x>-64.4&&(z>-550.6||z<-560.7)?'Calle Santa Catalina':x<-51.7&&z>-550?'Calle Santa Catalina':'Calle Puente Grau'
}
