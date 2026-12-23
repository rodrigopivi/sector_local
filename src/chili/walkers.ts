import type {Route} from '../pedestrians'
import {loopWidth,villalbaKerbs} from '../villalba/plan'
import {openedVillalba} from './mode'
import {ground} from '../sanFrancisco/walkers'
import {lines,northEdge,northKerb,southEdge,southKerb,widths,type Line} from './layout'

export const chiliRoutes:Record<string,Route>={}
export const chiliWalkers:{route:string,at:number,dir:number}[]=[]
function add(id:string,points:(readonly [number,number])[],starts:number[]){
  chiliRoutes['chili-'+id]={points,loop:false,y:0,ground,district:true,maxSide:.12}
  starts.forEach((at,i)=>chiliWalkers.push({route:'chili-'+id,at,dir:i%2?-1:1}))
}
const span=(from:number,to:number)=>{
  const n=Math.ceil(Math.abs(to-from)/4)
  return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
}
// One path on each sidewalk between side streets. Nobody crosses, and nobody
// goes under the bridge, where a point on the map has two heights.
const north=(x:number)=>[x,northKerb(x)-Math.min(1.1,(northKerb(x)-northEdge(x))/2)] as const
const south=(x:number)=>[x,southKerb(x)+Math.min(1.1,(southEdge(x)-southKerb(x))/2)] as const
add('north-1',span(-86,-167).map(north),[.2,.7])
add('north-2',span(-185,-238).map(north),[.5])
add('north-3',span(-259,-446).map(north),[.15,.4,.6,.85])
add('south-1',span(-86,-167).map(south),[.4])
add('south-2',span(-185,-238).map(south),[.3])
add('south-3',span(openedVillalba?-282:-256,-446).map(south),[.25,.5,.75])
function beside(id:string,line:Line,offset:number,keep:(x:number,z:number)=>boolean,starts:number[]){
  const p=lines[line],points:(readonly [number,number])[]=[]
  for(let i=1;i<p.length;i++){
    const [ax,az]=p[i-1]!,[bx,bz]=p[i]!,l=Math.hypot(bx-ax,bz-az)
    for(const t of [.25,.75]){
      const x=ax+(bx-ax)*t+(bz-az)/l*offset,z=az+(bz-az)*t-(bx-ax)/l*offset
      if(keep(x,z))points.push([x,z])
    }
  }
  add(id,points,starts)
}
// ENV_80. Under the arches, on the sidewalk opposite, and round the park.
if(openedVillalba){
  add('villalba-arcos',[-528,-515,-502,-489,-476].map((z,i)=>[-252.1-i*.45,z] as const),[.2,.45,.8])
  add('villalba-este',[-546,-530,-515,-500,-485,-470,-456,-442].map(z=>[villalbaKerbs(z)[1]+1.1,z] as const),[.15,.4,.7])
  beside('parque','loop',loopWidth.road+.9,(x,z)=>x>-350&&z>-536,[.3,.7])
}
const outer=(widths.road+widths.park)/2+.1
beside('park','east',outer,(x,z)=>x< -262&&z< -572,[.3,.8])
beside('down','connector',(widths.road+widths.connector)/2,(_x,z)=>z< -566&&z> -612,[.5])
