// ENV_87 • La Marina from its old rail to Puente Bolognesi, and the four
// streets that come down to the river from Villalba and Cruz Verde.
//
// Plaza metres, +X east, −Z north. Middle lines and the river follow
// OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). The bridge is DCC_24. ALL HEIGHTS
// ARE ESTIMATES: the map only says that San Agustín climbs 10 %, and the bridge
// says how high it stands over La Marina. Widths are taken over from the open
// parts of the streets. Plain data, no rendering.
import {clamp01} from '../elevations'
import {base} from '../crossStreets/layout'
import {deckHeight,levels,range,toBridge,toPlaza} from '../puenteBolognesi/place'

type Pair=readonly [number,number]
type Knot=readonly [number,number,number]
/** Level of Puente Grau, from which the levels of La Marina are counted. */
const V=base(-82,-555)
/** La Marina falls from here to the bridge. */
const from={z:-402.5,y:V-14.8},low=V-20.2
/** Road of the bridge at its east end. */
export const bridgeLevel=low-levels.laMarinaEast
/** An even fall along a line, the bridge being at z 54. */
function falling(points:readonly Pair[]):readonly Knot[]{
  const s=[0];points.forEach((p,i)=>{if(i)s.push(s[i-1]!+Math.hypot(p[0]-points[i-1]![0],p[1]-points[i-1]![1]))})
  const i=points.findIndex(p=>p[1]>54),a=points[i-1]!,b=points[i]!,at=s[i-1]!+(s[i]!-s[i-1]!)*(54-a[1])/(b[1]-a[1])
  return points.map(([x,z],k)=>[x,z,from.y+(low-from.y)*s[k]!/at])
}
/** Northbound and southbound road, from the last points of ENV_77 on. */
export const east=falling([[-366.1,-402.5],[-364.4,-393.2],[-360.7,-358.9],[-358.3,-339.3],[-356.9,-318.3],[-357.8,-295.5],[-362.5,-274.9],[-366.6,-257.9],[-375.3,-235.4],[-382.9,-220.5],[-392.4,-205.2],[-397.9,-197.4],
  [-419.6,-162.6],[-433.9,-136.5],[-448.3,-100.7],[-452.9,-87.4],[-460.9,-59.9],[-473.5,-18.6],[-482.3,10.7],[-487.2,28.5],[-489.1,41.4],[-489,67],[-487.5,91.7],[-486.5,140]])
export const west=falling([[-379.6,-400.2],[-378.8,-391.3],[-373.5,-337.7],[-372.9,-319.1],[-374.3,-297.7],[-378.8,-278],[-384.9,-259.6],[-393.1,-240.9],[-400,-229],[-414.7,-203.7],[-435.5,-172.2],[-452.8,-142.2],[-468.8,-107.2],[-478.1,-76.1],
  [-490.8,-31.4],[-501.9,19.7],[-504.4,39.8],[-504.9,61.1],[-503.7,80.3],[-502.4,132.5]])
/** South rail, past the bridge. */
export const southEnd=88
/** The river as far as the map goes, x, z and half the width of the water. */
export const river=[[-410.6,-400.5,11],[-411.1,-340,11],[-416,-280.7,11],[-432.2,-224.1,11.5],[-487.4,-134.4,12.5],[-513,-84.3,13],[-527.2,-37.5,14.5],[-530.6,20,16.8],[-531.7,53,17.2],[-535,80,17],[-537.7,107,16.5],[-541,175,16]] as const

// ---- The streets down
export type Way='ugarte'|'moral'|'agustin'|'bolognesi'|'bridge'
const ends={bridge:toPlaza(range.s[1],0),far:toPlaza(-45.2,0)}
/** X of the last rail, on the bridge. */
export const farRail=ends.far.x
/** Middle of the street from where it leaves the level city. The last point lies on La Marina. */
export const ways:Record<Way,readonly Pair[]>={
  ugarte:[[-243,-311.4],[-258.1,-311.4],[-275.4,-310.3],[-297.7,-308.5],[-334.6,-303.9],[-341.2,-302.2],[-357.8,-295.5]],
  moral:[[-243,-190.4],[-299.8,-191.4],[-310.7,-192],[-320,-193.2],[-328.6,-194.4],[-371.5,-202.9],[-384.5,-204.7],[-392.4,-205.2]],
  agustin:[[-243,-68.4],[-308.6,-69.8],[-397.4,-71.8],[-413.3,-73.3],[-425.2,-75.6],[-443.7,-81.6],[-452.9,-87.4]],
  bolognesi:[[-284,53.5],[-390.1,53],[-473.9,54.9],[ends.bridge.x-.02,ends.bridge.z]],
  bridge:[[ends.bridge.x,ends.bridge.z],[ends.far.x-1,toPlaza(-46.2,0).z]],
}
/** Half the street, wall to wall, and half its road. */
export const half:Record<Way,number>={ugarte:4.7,moral:5,agustin:4.95,bolognesi:4.4,bridge:4.5},carriage:Record<Way,number>={ugarte:2.7,moral:2.7,agustin:2.7,bolognesi:2.7,bridge:2.75}
const steep=['ugarte','moral','agustin','bolognesi'] as const
type Piece={ax:number,az:number,dx:number,dz:number,l:number,s:number}
const pieces=Object.fromEntries(Object.entries(ways).map(([id,p])=>{
  let s=0
  return [id,p.slice(1).map(([x,z],i):Piece=>{const [ax,az]=p[i]!,dx=x-ax,dz=z-az,l=Math.hypot(dx,dz),q={ax,az,dx,dz,l,s};s+=l;return q})]
})) as unknown as Record<Way,Piece[]>
const long=(w:Way)=>{const p=pieces[w].at(-1)!;return p.s+p.l}
/** Distance from the middle of a street and metres along it. */
export function along(way:Way,x:number,z:number){
  let d=Infinity,s=0
  const at=pieces[way].map(q=>{
    const t=clamp01(((x-q.ax)*q.dx+(z-q.az)*q.dz)/q.l/q.l),e=Math.hypot(x-q.ax-t*q.dx,z-q.az-t*q.dz),m=q.s+t*q.l
    if(e<d){d=e;s=m}
    return [e,m] as const
  })
  // Inside a bend two pieces are equally near. Blend their metres, so the sidewalk has no step there.
  let sum=0,all=0
  for(const [e,m] of at)if(e<d+2){const w=(1-(e-d)/2)**2;sum+=w*m;all+=w}
  if(d<9)s=sum/all
  return {d,s}
}
/** Even slope between two distances, with a parabola of `ease` metres at each end. From 0 to 1. */
function fall(t:number,a:number,b:number,ease=7){
  const L=b-a,u=clamp01((t-a)/L)*L,top=1/(L-ease)
  return u<ease?top*u*u/2/ease:u>L-ease?1-top*(L-u)**2/2/ease:top*(u-ease/2)
}
/** Level of a road of La Marina at a Z, for the ends of the streets. */
function marinaAt(z:number){
  const i=Math.max(1,east.findIndex(p=>p[1]>=z)),a=east[i-1]!,b=east[i]!
  return a[2]+(b[2]-a[2])*(z-a[1])/(b[1]-a[1])
}
/** Where each street begins to fall and where it reaches its lower level: metres along it. */
const run=Object.fromEntries(steep.map(w=>[w,[w==='bolognesi'?8:w==='agustin'?24:9,long(w)-(w==='bolognesi'?1:7.5),w==='bolognesi'?bridgeLevel:marinaAt(ways[w].at(-1)![1])]])) as unknown as Record<typeof steep[number],readonly [number,number,number]>
export const gradients=Object.fromEntries(steep.map(w=>{const [a,b,y]=run[w],top=base(...ways[w][0]!);return [w,(top-y)/(b-a-7)]})) as Record<typeof steep[number],number>
/** Level of one street's road. */
export function wayLevel(way:Way,x:number,z:number,s=along(way,x,z).s){
  if(way==='bridge')return bridgeLevel+deckHeight(toBridge(x,z).s)
  const [a,b,y]=run[way],top=base(...ways[way][0]!),t=fall(s,a,b)
  return base(x,z)+(top-base(x,z))*clamp01(s/4)+(y-top)*t
}
/** The nearest of these streets. */
export function nearest(x:number,z:number,list:readonly Way[]=['ugarte','moral','agustin','bolognesi','bridge']){
  let best={way:list[0]!,d:Infinity,s:0}
  for(const way of list){
    const p=ways[way]
    if(best.d<Infinity&&(z<Math.min(p[0]![1],p.at(-1)![1])-best.d-8||z>Math.max(p[0]![1],p.at(-1)![1])+best.d+8))continue
    const q=along(way,x,z)
    if(q.d<best.d)best={way,...q}
  }
  return best
}
/** From the road of a street that ends on La Marina onto a sidewalk. */
export const fromMouth=(x:number,z:number)=>{
  let d=Infinity
  for(const w of ['ugarte','moral','agustin'] as const){
    const e=ways[w].at(-1)!
    if(Math.abs(x-e[0])<30&&Math.abs(z-e[1])<20)d=Math.min(d,along(w,x,z).d-carriage[w])
  }
  return d
}
/** Edge of the level city, north to south, past the houses of Villalba and Cruz Verde. */
export const brink:readonly Pair[]=[[-252,-420],[-252,-402],[-258,-388],[-258,-86],[-262,-60],[-284,0],[-288,30],[-290,190]]
