// ENV_77 • Puente Grau from Santa Catalina over the Chili, the way down and La Marina.
//
// Plaza metres, +X east, −Z north. Centre lines of the streets and the river
// follow REF_11 (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). The bridge follows REF_17.
// Widths, kerbs, closures, slopes and ALL HEIGHTS ARE ESTIMATES. This file is
// plain data: no rendering, collision objects or player state.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'

export type Pair=readonly [number,number]
/** x, z and height of the road there. */
type Knot=readonly [number,number,number]
/** Height of the road on the bridge, level with the corner of Santa Catalina. */
export const road=base(-82,-555)

// ---- The upper street, from the old rail over the bridge
/** Where the ground of this file begins and ends on the upper street. */
export const deck={east:-82,west:-452,z:-555.5}
/** Half the open width of the upper street, wall to wall or parapet to parapet. */
const upper:readonly (readonly [number,number,number])[]=[ // x, north, south
  [-456,-562.45,-549.95],[-441.4,-562.4,-549.9],[-439.8,-560.9,-551.3],[-376.8,-560.05,-550.95],[-374.7,-563.4,-547.4],[-310.4,-563.1,-547.1],
  [-305,-561.2,-549.4],[-256,-561,-549.6],[-240,-560.9,-549.4],[-190,-561,-549.6],[-82,-560.45,-550.9]]
export function between(x:number,rows:readonly (readonly number[])[],k:number){
  let i=1
  while(i<rows.length-1&&rows[i]![0]!<x)i++
  const a=rows[i-1]!,b=rows[i]!
  return a[k]!+(b[k]!-a[k]!)*clamp01((x-a[0]!)/(b[0]!-a[0]!))
}
export const northEdge=(x:number)=>between(x,upper,1),southEdge=(x:number)=>between(x,upper,2)
export const onDeck=(x:number,z:number)=>x>deck.west&&x<=deck.east&&z>northEdge(x)&&z<southEdge(x)

// ---- Lines with a height at each knot
const V=road
export const lines={
  /** From the corner of Villalba north to the two roads of La Marina. */
  connector:[[-248.2,-555,V],[-247,-561.3,V],[-246,-569.3,V-.12],[-245.6,-580.1,V-.55],[-245.9,-590.5,V-.97],[-246.8,-599.4,V-1.33],[-250.2,-623.3,V-2.2],[-250.6,-630.2,V-2.2],[-250.1,-637.2,V-2.2],[-246.8,-650.6,V-2.2]],
  /** Road under the newer arch. */
  east:[[-250.2,-623.3,V-2.2],[-261.5,-624.8,V-2.3],[-272.7,-626.2,V-3.05],[-297.5,-627.1,V-4.5],[-305.1,-624.8,V-4.95],[-316.1,-621.7,V-5.6],[-328.4,-616.4,V-6.4],[-341.8,-606.2,V-7.4],[-351.1,-594.5,V-8.35],[-358.2,-579.4,V-9.35],[-365.9,-555.5,V-10.7],[-370,-537,V-11.4],[-378,-510.5,V-12.45],[-378.9,-503,V-12.7],[-378.6,-498.8,V-12.8],[-377.2,-489.3,V-13.05],[-366.1,-402.5,V-14.8]],
  /** Road under the third stone arch, beside the river. */
  west:[[-246.8,-650.6,V-2.2],[-259.8,-650,V-2.35],[-272.9,-649.4,V-3.2],[-289.4,-646.4,V-4.1],[-326.6,-637.5,V-6.2],[-341.1,-633.1,V-7],[-354.5,-627,V-7.8],[-367.3,-618,V-8.65],[-378.7,-606,V-9.55],[-387.2,-592.2,V-10.4],[-391.6,-581.2,V-11],[-394.7,-566.6,V-11.7],[-394.2,-555.5,V-12.1],[-394.6,-547,V-12.25],[-393.4,-532.1,V-12.45],[-386.9,-480.5,V-13.2],[-376.7,-400,V-14.8]],
} as const satisfies Record<string,readonly Knot[]>
export type Line=keyof typeof lines
/** Nearest point of a line: distance, height, metres along it and the side (+1 on the left of its direction). */
export function near(line:Line,x:number,z:number){
  let best={d:Infinity,y:0,s:0,side:1},s=0
  const points:readonly Knot[]=lines[line]
  for(let i=1;i<points.length;i++){
    const [ax,az,ay]=points[i-1]!,[bx,bz,by]=points[i]!,dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)
    const t=clamp01(((x-ax)*dx+(z-az)*dz)/l/l),d=Math.hypot(x-ax-t*dx,z-az-t*dz)
    if(d<best.d)best={d,y:ay+(by-ay)*t,s:s+t*l,side:(x-ax)*dz-(z-az)*dx>=0?1:-1}
    s+=l
  }
  return best
}

// ---- The river
/** x, z and half width of the water. It runs south. */
export const river:readonly Knot[]=[[-300,-830,11],[-338.6,-771.3,11],[-393.2,-693.3,12],[-419,-649.2,12.5],[-419.5,-588.9,12.5],[-415.5,-555.7,12.4],[-411.8,-521.6,11],[-412.2,-462.9,11],[-410.6,-400.5,11],[-404,-330,11]]
/** Surface of the water, falling 1 in 100 to the south. */
export const waterLevel=(z:number)=>road-16.9-(z+555.7)*.01
export function toRiver(x:number,z:number){
  let d=Infinity,half=12,west=false
  for(let i=1;i<river.length;i++){
    const [ax,az,aw]=river[i-1]!,[bx,bz,bw]=river[i]!,dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)
    const t=clamp01(((x-ax)*dx+(z-az)*dz)/l/l),e=Math.hypot(x-ax-t*dx,z-az-t*dz)
    if(e<d){d=e;half=aw+(bw-aw)*t;west=(x-ax)*dz-(z-az)*dx<0}
  }
  return {/** Metres from the edge of the water, negative in it. */bank:d-half,west}
}

// ---- La Marina: both roads, the grass between them and the way down
/** Half the width of the road, and the open width beyond the centre line on each side. */
export const widths={road:3.5,river:4.8,park:5.6,connector:6.3}
/** South rail of La Marina. */
export const southEnd=-482
function offset(line:Line,by:number):Pair[]{
  const p=lines[line] as readonly Knot[]
  return p.map(([x,z],i)=>{
    const dir=(a:Knot,b:Knot)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l] as const}
    const a=dir(p[Math.max(0,i-1)]!,p[Math.max(1,i)]!),b=dir(p[Math.min(p.length-2,i)]!,p[Math.min(p.length-1,i+1)]!)
    // Positive is left of the direction, as in near().
    const k=by/(1+a[0]*b[0]+a[1]*b[1])
    return [x+(a[1]+b[1])*k,z-(a[0]+b[0])*k]
  })
}
/** Cut a line of points at one Z. */
function until(points:Pair[],z:number):Pair[]{
  const out:Pair[]=[]
  for(const p of points){
    const last=out.at(-1)
    if(p[1]>z&&last){const t=(z-last[1])/(p[1]-last[1]);out.push([last[0]+(p[0]-last[0])*t,z]);break}
    out.push(p)
  }
  return out
}
const northWall=-656.2,mouthEast=-241.9,mouthWest=-254.5
export type Side='houses'|'north'|'river'|'south'|'park'
/** Open ground of La Marina, in one sense, each piece with what stands along it. */
export const banks:{side:Side,line:Pair[]}[]=[
  {side:'houses',line:[[mouthEast,northEdge(mouthEast)],...offset('connector',-widths.connector).slice(2,-1),[-240.4,northWall]]},
  {side:'north',line:[[-240.4,northWall],[-249,northWall]]},
  {side:'river',line:until([[-249,northWall],...offset('west',-widths.river).slice(1)],southEnd)},
  {side:'south',line:[until(offset('west',-widths.river),southEnd).at(-1)!,until(offset('east',widths.park),southEnd).at(-1)!]},
  {side:'park',line:[...until(offset('east',widths.park).slice(1),southEnd).reverse(),[-256.4,-617.2],...offset('connector',widths.connector).slice(2,6).reverse(),[mouthWest,northEdge(mouthWest)]]},
]
export const outline:readonly Pair[]=banks.flatMap(b=>b.line.slice(0,-1)).concat([[mouthWest,northEdge(mouthWest)]])
export function within(x:number,z:number,ring:readonly Pair[]){
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[i]!,[bx,bz]=ring[j]!
    if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))hit=!hit
  }
  return hit
}
const box=[Math.min(...outline.map(p=>p[0])),Math.max(...outline.map(p=>p[0])),Math.min(...outline.map(p=>p[1])),Math.max(...outline.map(p=>p[1]))] as const
export const onAvenue=(x:number,z:number)=>x>box[0]&&x<box[1]&&z>box[2]&&z<=box[3]&&within(x,z,outline)
/** Under the bridge only the two arches are open. Solid from X to X, for the whole width of the bridge. */
export const pillars=[[-388.05,-372.4]] as const
/** Depth of the bridge at an X, wall to wall. */
export const bridgeDepth=(x:number):Pair=>x>-374.7?[-563.6,-547.2]:[-560.6,-550.4]
/** Lowest stone overhead on La Marina, or undefined in the open. */
export function soffit(x:number,z:number){
  const [n,s]=bridgeDepth(x)
  if(z<n||z>s||x<-400||x>-358)return
  const arch=x<-380?[-393.6,5.55,-1.2,-6.3]:[-365.9,6.5,-1,-6.6],u=clamp01(1-((x-arch[0]!)/arch[1]!)**2)
  return road+arch[3]!+(arch[2]!-arch[3]!)*Math.sqrt(u)
}

// ---- Heights to walk on
const kerb=.13,kerbRun=.14
/** Side streets that open on the upper street. Closed at the wall. */
export const mouths=[{x:-175.9,side:-1,half:2.8,name:'Calle Simón Bolívar'},{x:-176,side:1,half:2.8,name:'Calle Simón Bolívar'},{x:-247.2,side:1,half:2.8,name:'Calle Villalba'}] as const
/** Kerbs of the upper street: X, north, south. The first row meets the old rail. */
const kerbs:readonly (readonly [number,number,number])[]=[[-456,-559.6,-552.6],[-394,-559.4,-552.4],[-310,-558.7,-551.7],[-248,-558.5,-551.5],[-110,-558.2,-551.8],[-82,-558.2,-552.6]]
export const northKerb=(x:number)=>between(x,kerbs,1),southKerb=(x:number)=>between(x,kerbs,2)
/** Metres from the roads onto the sidewalk. Zero or less on a road. */
export function deckFromRoad(x:number,z:number){
  let d=Math.max(northKerb(x)-z,z-southKerb(x))
  for(const m of mouths)if((z+555)*m.side>0)d=Math.min(d,Math.abs(x-m.x)-m.half)
  return z< -555?Math.min(d,near('connector',x,z).d-widths.road):d
}
export const deckHeight=(x:number,z:number)=>road+kerb*clamp01(deckFromRoad(x,z)/kerbRun)
const three:readonly Line[]=['connector','east','west']
/** Road level of La Marina, without kerbs. Level across each road, blended between them. */
export function avenueStreet(x:number,z:number){
  let sum=0,all=0
  for(const line of three){
    const {d,y}=near(line,x,z),w=1/Math.max(d-widths.road-.3,.03)**2
    sum+=w*y;all+=w
  }
  return sum/all
}
export const avenueFromRoad=(x:number,z:number)=>Math.min(...three.map(l=>near(l,x,z).d))-widths.road
export const avenueHeight=(x:number,z:number)=>avenueStreet(x,z)+kerb*clamp01(avenueFromRoad(x,z)/kerbRun)
/** Both levels under and on the bridge. */
export const overlap=(x:number,z:number)=>onDeck(x,z)&&onAvenue(x,z)

// ---- Ground that nobody walks on
const smooth=(t:number)=>{t=clamp01(t);return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const westBank=[[0,-.3],[5,2.6],[12,10.6],[24,16.6]] as const
/** Banks, park and slopes: an estimate that meets the streets at their edges. Not for walking. */
export function land(x:number,z:number){
  const water=waterLevel(z),{bank,west}=toRiver(x,z)
  if(bank<=0)return water-.3-.6*clamp01(-bank/4)
  if(west)return Math.min(road-.05,water+between(bank,westBank,1))
  if(x>mouthEast+.5)return road-.02
  const W=near('west',x,z),E=near('east',x,z),C=near('connector',x,z)
  // North of both roads, or between the river and the road beside it.
  if(W.side<0&&x<-246&&z<-482||z>=-482&&W.side<0){
    const out=Math.max(0,W.d-widths.river),foot=water-.3+2.8*clamp01(bank/4)
    const y=mix(foot,W.y-.25,clamp01((bank-4)/(Math.max(bank-4,0)+out+1)))
    return y+7*smooth(out/45)*smooth((bank-25)/50)
  }
  if(E.side<0&&W.side>0)return avenueStreet(x,z)+.1
  // The park, and the hillside south of the bridge: from the upper streets down to La Marina.
  const low=Math.max(.01,E.d-widths.park),north=z<-555
  const flat=x<-376?Infinity:Math.max(.01,north?northEdge(x)-z:z-southEdge(x)),side=Math.max(.01,north?C.d-widths.connector:-252-x)
  let sum=(E.y+.1)/low,all=1/low
  sum+=(road-.05)/flat+(north?C.y-.05:road-.05)/side;all+=1/flat+1/side
  return sum/all
}
