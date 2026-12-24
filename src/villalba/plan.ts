// ENV_80 • The road around Parque Héroes Navales, the corner of Villalba and
// Calle Villalba down to Zela.
//
// Plaza metres, +X east, −Z north. Streets, the wall beside the park road and
// the fronts of Villalba follow OpenStreetMap (© OpenStreetMap contributors,
// ODbL 1.0, https://www.openstreetmap.org/copyright), read on 23 December 2026.
// Widths, kerbs and ALL HEIGHTS ARE ESTIMATES. Plain data, no rendering.
import {clamp01} from '../elevations'
import {rounded} from '../paving/corner'

type Pair=readonly [number,number]
/** From the northbound road of La Marina round the park to Puente Grau. The first two points square it to La Marina. */
const mapped:readonly Pair[]=[[-378.7,-500.6],[-371.4,-500.9],[-363.9,-500.8],[-356.9,-499],[-353.5,-496.1],[-349.1,-492.3],[-345.9,-490],[-342,-488],[-337.9,-486.4],[-331.7,-484.9],[-326.9,-484],
  [-309,-482.1],[-291.4,-480.4],[-284.9,-480.3],[-280.2,-481.1],[-275.8,-482.5],[-272.4,-484.5],[-269.1,-487.2],[-266.1,-490.5],[-263,-494.6],[-261.2,-498.5],[-259.7,-502.2],[-258.6,-506.9],[-258.3,-511.1],
  [-258.7,-525],[-259.2,-537.1],[-260.4,-540.2],[-262.6,-543.8],[-264.8,-546.6],[-267.6,-549.2],[-271.9,-552.2],[-276.7,-555]]
/** Half the road, then the open width to the wall of the park and to the outer wall. The road sits 80 cm inside the mapped line, clear of the mapped wall. */
export const loopWidth={road:3,park:4.9,outer:3.5}
/** Move a line to its left (+), as seen from above. */
export function shift(points:readonly Pair[],by:number):Pair[]{
  return points.map(([x,z],i)=>{
    const dir=(a:Pair,b:Pair)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l] as const}
    const a=dir(points[Math.max(0,i-1)]!,points[Math.max(1,i)]!),b=dir(points[Math.min(points.length-2,i)]!,points[Math.min(points.length-1,i+1)]!)
    const k=by/(1+a[0]*b[0]+a[1]*b[1])
    return [x+(a[1]+b[1])*k,z-(a[0]+b[0])*k]
  })
}
/** Cut the corners twice, so the height never jumps where the road bends. */
function round(points:readonly Pair[]):readonly Pair[]{
  const part=(a:Pair,b:Pair,t:number):Pair=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  return [points[0]!,...points.slice(1).flatMap((b,i)=>{const a=points[i]!;return [part(a,b,.25),part(a,b,.75)]}),points.at(-1)!]
}
const middle=round(round(shift(mapped,.8)))
/** Leave out points that lie within `off` metres of a straight piece. */
export function thin(points:readonly Pair[],off=.03):Pair[]{
  const a=points[0]!,b=points.at(-1)!,l=Math.hypot(b[0]-a[0],b[1]-a[1])
  let far=0,at=0
  points.forEach((p,i)=>{const d=Math.abs((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))/l;if(d>far){far=d;at=i}})
  return far>off?[...thin(points.slice(0,at+1),off).slice(0,-1),...thin(points.slice(at),off)]:[a,b]
}
/** The climb is over here. From this Z north, everything is level with Puente Grau. */
export const levelFrom=-529
/** The road with a height at each point: an even climb from La Marina, eased at both ends. */
export function climb(low:number,high:number):readonly (readonly [number,number,number])[]{
  const s=[0];middle.forEach((p,i)=>{if(i)s.push(s[i-1]!+Math.hypot(p[0]-middle[i-1]![0],p[1]-middle[i-1]![1]))})
  const from=2,to=s[middle.findIndex(p=>p[1]<levelFrom)-1]!,ease=6
  const rise=(t:number)=>{
    // Constant slope with a parabola of `ease` metres at each end.
    const L=to-from,u=clamp01((t-from)/L)*L,top=1/(L-ease)
    return u<ease?top*u*u/2/ease:u>L-ease?1-top*(L-u)**2/2/ease:top*(u-ease/2)
  }
  const out:[number,number,number][]=[]
  for(let i=1;i<middle.length;i++){
    const [a,b]=[middle[i-1]!,middle[i]!],n=Math.max(1,Math.ceil((s[i]!-s[i-1]!)/6))
    for(let k=0;k<n;k++){const t=k/n;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,low+(high-low)*rise(s[i-1]!+(s[i]!-s[i-1]!)*t)])}
  }
  const end=middle.at(-1)!
  return simple([...out,[end[0],end[1],high]])
}
/** Leave out points that a straight, even piece already passes within a centimetre or two. */
function simple(points:readonly (readonly [number,number,number])[]):readonly (readonly [number,number,number])[]{
  const a=points[0]!,b=points.at(-1)!,dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  let far=1,at=0
  points.forEach((p,i)=>{
    const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l/l,off=Math.max(Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)/.02,Math.abs(p[2]-a[2]-t*(b[2]-a[2]))/.008)
    if(off>far){far=off;at=i}
  })
  return at?[...simple(points.slice(0,at+1)).slice(0,-1),...simple(points.slice(at))]:[a,b]
}

/** Where Villalba stops, a few metres before Zela. */
export const villalbaEnd=-437
/** Kerbs of Villalba: Z, west, east. */
const kerbs:readonly (readonly [number,number,number])[]=[[-552,-250.2,-238.2],[-523,-250.2,-239.7],[-505,-250.5,-239.3],[-470,-251.7,-238.9],[-463.6,-248.6,-239.8],[-456,-246,-240.6],[villalbaEnd,-245.8,-240.7]]
export function villalbaKerbs(z:number){
  let i=1
  while(i<kerbs.length-1&&kerbs[i]![0]<z)i++
  const a=kerbs[i-1]!,b=kerbs[i]!,t=clamp01((z-a[0])/(b[0]-a[0]))
  return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t] as const
}
/** The wide corner itself is all road. */
const corner={x:-254.6,z:-549.4,r:11.8},islandEnd=-538
/** Metres from Villalba and the corner onto a sidewalk. Zero or less on the road. */
export function fromVillalba(x:number,z:number){
  const [w,e]=villalbaKerbs(z)
  // The walk under the arches ends in a rounded head at the wide corner (ENV_89).
  if(x<w&&x> -258)return rounded(w-x,rounded(z-islandEnd,x+256.7,1.6),1.6)
  return Math.min(Math.max(w-x,x-e),Math.hypot(x-corner.x,z-corner.z)-corner.r)
}
/** Fronts on the east side, from Puente Grau to the rail. */
export const east:readonly Pair[]=[[-235.1,-549.4],[-237.4,-523.5],[-237.1,-505],[-236.6,-470],[-238.5,-450.5],[-238.5,villalbaEnd]]
/** West side: along the wall over the park road, the small garden, then the fronts. */
export const west:readonly Pair[]=[[-254.95,-531],[-254.95,-505],[-255.6,-500],[-258.6,-492.8],[-261.2,-488],[-261.2,-465.2]]
export const westFronts:readonly Pair[]=[[-261.2,-465.2],[-251.4,-463],[-250.2,-460.5],[-247.8,-449.5],[-247.7,villalbaEnd]]
/** The double row of arches: middle of the walk under it, north and south end. */
export const arcade={from:[-252.4,-522.5] as Pair,to:[-254.4,-472.5] as Pair,apart:3.3}
