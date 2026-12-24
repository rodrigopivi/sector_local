// ENV_89. The sidewalks round the corners of the main plaza, between those the
// streets bring and the ends of the arcades. Plain data and one height, so the
// feet, the residents and the paving agree. Widths are guesses that follow the
// kerbs of the neighbouring streets.
import {openedAgustin,openedBolognesi} from '../bolivar/mode'
import {openedMoran} from '../moran/mode'
import {clamp01,westGrade} from '../elevations'
import {streetLevel} from '../passageLayout'
import {rounded} from './corner'

type Side='n'|'e'|'s'|'w'
type Patch={x0:number,x1:number,z0:number,z1:number,/** Sides with a kerb. */open:readonly Side[],/** The kerb comes down to the street towards this X. */to?:number}
/** How far the ground of a side street stays in view past its rail. */
const past=88
export const patches:readonly Patch[]=[
  // San Agustín, along the north end of the west arcade.
  ...(openedAgustin?[{x0:-66,x1:-54.6,z0:-61.63,z1:-55.8,open:['n','e']}] as const:[]),
  // Puente Bolognesi, along the south end of the same arcade, and round the corner of La Merced.
  ...(openedBolognesi?[{x0:-66,x1:-53,z0:43.4,z1:49.95,open:['s','e']},
    {x0:-66,x1:-54.4,z0:58.29,z1:59.95,open:['n','e']},{x0:-56.05,x1:-54.4,z0:58.29,z1:past,open:['n','e']}] as const:[]),
  // Both ends of the south arcade.
  {x0:-46.1,x1:-44.4,z0:53.9,z1:past,open:['w','n']},
  {x0:58.9,x1:60.6,z0:55.9,z1:past,open:['e','n']},
  // General Morán, along the south end of the east arcade, and the corner of the church.
  ...(openedMoran?[{x0:64,x1:74,z0:48.6,z1:51.3,open:['s','w']},{x0:76.05,x1:77.8,z0:57.7,z1:past,open:['n','w']}] as const:[]),
  // Mercaderes has no kerbs. The north end of the east arcade comes down to it.
  {x0:64,x1:74,z0:-58.3,z1:-56.4,open:['n','w'],to:74},
]
/** The kerbs are as steep as those of the newer streets. */
export const top=.095,kerb=.14
/** Metres from the kerbs of one piece, as if it had no other sides. */
export function fromKerb(p:Patch,x:number,z:number){
  const all={n:z-p.z0,s:p.z1-z,w:x-p.x0,e:p.x1-x},[a,b]=p.open.map(s=>all[s]) as [number,number]
  return rounded(a,b,1.6)
}
export const outside=(p:Patch,x:number,z:number)=>Math.max(p.x0-x,x-p.x1,p.z0-z,z-p.z1)
export function cornerFloor(x:number,z:number){
  let best=-1
  for(const p of patches){
    const d=outside(p,x,z)>1e-6?-1:fromKerb(p,x,z)
    if(d>0)best=Math.max(best,clamp01(d/kerb)*(p.to===undefined?1:clamp01((p.to-x)/1.5)))
  }
  return best<0?undefined:streetLevel+westGrade(x,z)+top*best
}
