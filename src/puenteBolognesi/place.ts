// DCC_24. Where the Puente Bolognesi stands and how high, without its model.
// facts.json repeats the facts of bridge.json, so the city's plan stays small (ENV_87).
import facts from './facts.json'

type Point=readonly [number,number]
const [ox,oz]=facts.axis.origin as [number,number],[tx,tz]=facts.axis.to as [number,number]
/** Middle of arch 4 and heading of the bridge, in plaza metres. */
export const stand={x:ox,z:oz,yaw:-Math.atan2(tz-oz,tx-ox)}
const cos=Math.cos(stand.yaw),sin=Math.sin(stand.yaw)
/** From bridge metres to plaza metres, and back. */
export const toPlaza=(s:number,t:number)=>({x:stand.x+s*cos+t*sin,z:stand.z-s*sin+t*cos})
export const toBridge=(x:number,z:number)=>({s:(x-stand.x)*cos-(z-stand.z)*sin,t:(x-stand.x)*sin+(z-stand.z)*cos})
/** Clear width between the railings, and the roadway between the sidewalks. */
export const innerWidth=facts.inner,roadway=facts.roadway,sidewalkHeight=facts.sidewalkHeight
/** Both ends of the bridge along s, and the plaza X they fall on. */
export const range={s:facts.ends as [number,number],x:(facts.ends as [number,number]).map(s=>toPlaza(s,0).x) as [number,number]}
/** Estimated levels of La Marina, the water and the riverbed. */
export const levels=facts.levels
/** Height of the bridge at s: the road, or the sidewalk when t lies beyond the roadway. It climbs 1.75 m towards the west. */
export function deckHeight(s:number,t=0){
  return roadHeight(s)+(Math.abs(t)>roadway/2?sidewalkHeight:0)
}
function roadHeight(s:number){
  const d=facts.deck as unknown as Point[],i=Math.max(1,d.findIndex(p=>s<=p[0])),[a,b]=s>=d[d.length-1]![0]?[d[d.length-1]!,d[d.length-1]!]:[d[i-1]!,d[i]!]
  return a===b?a[1]:a[1]+(b[1]-a[1])*Math.max(0,s-a[0])/(b[0]-a[0])
}
/** The two round towers on the south side, where the sidewalk widens by up to `reach`. */
export const bays=(facts.towers as [number,number,number,number][]).map(([west,east,,reach])=>({west,east,reach}))
/** Where the railing stands: distance from the middle line at s, on the south (1) or north (−1) side. */
export function railing(s:number,side:1|-1){
  const bay=side===1?bays.find(b=>s>b.west&&s<b.east):undefined
  if(!bay)return innerWidth/2
  const w=(bay.east-bay.west)/2,r=(w*w+bay.reach**2)/2/bay.reach,u=s-(bay.west+bay.east)/2
  return innerWidth/2+bay.reach-r+Math.sqrt(r*r-u*u)
}
/** Half circles from west to east. Upright sides below `spring`, along the whole width `depth`. */
export const openings=(facts.arches as [number,number,number,number][]).map(([west,east,crown,spring],i)=>
  ({over:(['river','river','river','western road','eastern road','walkers'] as const)[i]!,west,east,crown,spring}))
/** Half the width of the stone part, so the openings run from t −depth to +depth. */
export const depth=facts.masonry/2
/** Height of the stone overhead at a place in plaza metres, or undefined when it is open sky or solid. */
export function soffit(x:number,z:number){
  const {s,t}=toBridge(x,z)
  if(Math.abs(t)>depth)return
  const o=openings.find(o=>s>=o.west&&s<=o.east)
  if(!o)return
  const r=(o.east-o.west)/2,u=(s-(o.west+o.east)/2)/r
  return o.spring+(o.crown-o.spring)*Math.sqrt(Math.max(0,1-u*u))
}
const outline=(line:number[][])=>line.map(([s,t])=>toPlaza(s!,t!))
/** Solid outlines in plaza metres: at the height of La Marina, and of the wider feet at the water. `bottom` is how far down they go. */
export const piers=Object.entries(facts.piers as Record<string,number[][]>).map(([name,line])=>
  ({name,bottom:(facts.bottoms as Record<string,number>)[name]!,outline:outline(line),foot:outline((facts.feet as Record<string,number[][]>)[name]??line)}))
