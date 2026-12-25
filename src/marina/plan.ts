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
/** ENV_88. Moral and San Agustín are steep from Villalba on and run out gently to La Marina, as in Rodrigo's pictures:
    metres along the street where that changes, and the share of the whole fall above it. */
const knee:Partial<Record<Way,readonly [number,number]>>={moral:[96,.82],agustin:[140,.8]}
/** From 0 at the top to 1 on La Marina. */
function fallen(way:typeof steep[number],s:number){
  const [a,b]=run[way],k=knee[way]
  return k?k[1]*fall(s,a,k[0])+(1-k[1])*fall(s,k[0]-7,b):fall(s,a,b)
}
export const gradients=Object.fromEntries(steep.map(w=>{const [a,b,y]=run[w],top=base(...ways[w][0]!);return [w,(top-y)/(b-a-7)]})) as Record<typeof steep[number],number>
/** Level of one street's road. */
export function wayLevel(way:Way,x:number,z:number,s=along(way,x,z).s){
  if(way==='bridge')return bridgeLevel+deckHeight(toBridge(x,z).s)
  const y=run[way][2],top=base(...ways[way][0]!),t=fallen(way,s)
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

// ---- ENV_88. Sidewalks with steps, after Rodrigo's pictures of the three climbs
export type Climb='ugarte'|'moral'|'agustin'
/** South or north of the road. */
export type Flank='south'|'north'
/** Where the sidewalks climb in steps. ESTIMATED from the pictures, in metres from Villalba. */
export const stepped:Record<Climb,Record<Flank,readonly (readonly [number,number])[]>>={
  ugarte:{south:[[11,62]],north:[[11,70]]},moral:{south:[[11,88]],north:[[11,84]]},agustin:{south:[[26,126]],north:[[26,122]]},
}
/** Height of one step, its depth, steps in one flight and the slope between flights. */
export const stair={rise:.15,going:.3,steps:3,slope:.045} as const
/** Highest and lowest stand of a stepped sidewalk above its usual height over the road. */
const high=.34
/** One level piece or ramp of a sidewalk: from, to, and its height over the usual sidewalk at both ends. */
export type Tread={from:number,to:number,/** Levels, from the level of the road at the top of the street. */a:number,b:number}
const levelAt=(way:Climb,s:number)=>base(...ways[way][0]!)+(run[way][2]-base(...ways[way][0]!))*fallen(way,s)
export const treads=Object.fromEntries((['ugarte','moral','agustin'] as const).map(way=>[way,Object.fromEntries((['south','north'] as const).map(side=>{
  const out:Tread[]=[]
  for(const [from,to] of stepped[way][side]){
    let s=from,y=levelAt(way,s)
    for(;;){
      // A gentle ramp until the road has fallen far enough below it, then one flight.
      let e=s,h=y
      while(h-levelAt(way,e)<high&&e<to){e+=.05;h=Math.max(levelAt(way,e),h-stair.slope*.05)}
      out.push({from:s,to:e,a:y,b:h});s=e;y=h
      if(e>=to)break
      for(let i=0;i<stair.steps;i++){y-=stair.rise;out.push({from:s,to:s+stair.going,a:y,b:y});s+=stair.going}
    }
    // The last metres come back to the usual height.
    out.push({from:s,to:s+4,a:y,b:levelAt(way,s+4)})
  }
  return [side,out]
}))])) as unknown as Record<Climb,Record<Flank,readonly Tread[]>>
/** Level a stepped sidewalk has in place of the road's beside it, without the kerb. */
export function treadLevel(way:Climb,side:Flank,s:number){
  const list=treads[way][side]
  if(!list.length||s<=list[0]!.from||s>=list.at(-1)!.to)return
  let lo=0,hi=list.length-1
  while(lo<hi){const m=(lo+hi+1)>>1;if(list[m]!.from<=s)lo=m;else hi=m-1}
  const t=list[lo]!
  return t.a+(t.b-t.a)*clamp01((s-t.from)/(t.to-t.from))
}
/** A line beside the middle of a street, `u` metres south of it, by metres along the middle. */
export function lane(way:Way,u:number){
  const p=ways[way],at=p.map(([x,z],i)=>{
    const f=pieces[way][Math.max(0,i-1)]!,g=pieces[way][Math.min(p.length-2,i)]!,a=[f.dx/f.l,f.dz/f.l] as const,b=[g.dx/g.l,g.dz/g.l] as const,k=u/(1+a[0]*b[0]+a[1]*b[1])
    return [x+(a[1]+b[1])*k,z-(a[0]+b[0])*k] as const
  })
  return (s:number)=>{
    const found=pieces[way].findIndex(q=>s<=q.s+q.l),i=found<0?pieces[way].length-1:found,q=pieces[way][i]!,t=(s-q.s)/q.l,a=at[i]!,b=at[i+1]!
    return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,tx:q.dx/q.l,tz:q.dz/q.l}
  }
}
/** The other way round: metres along the middle and to the south of it, as lane() lays them out. Steps stay square to the street and whole through its bends. */
export function placed(way:Way,x:number,z:number){
  const p=pieces[way],lean=(q:Piece,r:Piece)=>{const a=(q.dx*r.dx+q.dz*r.dz)/q.l/r.l;return (q.dx*r.dz-q.dz*r.dx)/q.l/r.l/(1+a)}
  let best={s:0,u:0},miss=Infinity
  for(const [i,q] of p.entries()){
    const f=((x-q.ax)*q.dx+(z-q.az)*q.dz)/q.l,u=((x-q.ax)*q.dz-(z-q.az)*q.dx)/q.l,from=i?-lean(p[i-1]!,q)*u:0,to=q.l+(i<p.length-1?lean(q,p[i+1]!)*u:0)
    const t=(f-from)/(to-from),off=Math.max(0,-t,t-1)*q.l+(Math.abs(u)>9?99:0)
    if(off<miss){miss=off;best={s:q.s+clamp01(t)*q.l,u}}
  }
  return best
}
/** Metres along a street at its bends. */
export const bends=(way:Way)=>pieces[way].slice(1).map(q=>q.s)

/** The forecourt of the service station on the corner of San Agustín and La Marina, a wide opening south of the street. ESTIMATED from the pictures. */
export const station={from:[-424,-74],to:[-429.5,-43],half:12.5} as const
/** Metres along a climb where its new road begins, past the corners of Villalba and Cruz Verde. */
export const first=8
