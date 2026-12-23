import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {kerbs,wallAt} from './layout'

export const jerusalenRoutes:Record<string,Route>={}
export const jerusalenWalkers:{route:string,at:number,dir:number}[]=[]
function path(side:'west'|'east'|'far'|'plaza',kerb:(t:number)=>number,from:number,to:number,starts:number[]){
  const n=Math.ceil(Math.abs(to-from)/4),along=side==='west'||side==='east'
  const points=Array.from({length:n+1},(_,i)=>{
    const t=from+(to-from)*i/n
    // Stay near the kerb where a front steps back, clear of the corner beside it.
    const inner=[-1.2,0,1.2].map(d=>Math.abs(wallAt(side,Math.min(Math.max(from,to),Math.max(Math.min(from,to),t+d)))-kerb(t)))
    const across=kerb(t)+(side==='west'||side==='far'?-1:1)*Math.min(...inner,3)/2
    return along?[across,t] as const:[t,across] as const
  })
  jerusalenRoutes['jerusalen-'+side]={points,loop:false,y:0,ground,district:true,maxSide:.3}
  starts.forEach((at,i)=>jerusalenWalkers.push({route:'jerusalen-'+side,at,dir:i%2?-1:1}))
}
// One path per sidewalk. Moral has no pedestrian signal, so nobody crosses it.
path('west',kerbs.west,-86,-172,[.12,.46,.81])
path('east',kerbs.east,-86,-172,[.27,.63,.9])
path('far',kerbs.north,98,178,[.2,.71])
path('plaza',kerbs.south,98,178,[.38,.86])
