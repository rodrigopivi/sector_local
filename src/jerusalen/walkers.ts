import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {kerbs,ugarteStart,wallAt,zelaStart,type BlockNumber} from './layout'
import {openedNorth,openedZela} from './mode'

export const jerusalenRoutes:Record<string,Route>={}
export const jerusalenWalkers:{route:string,at:number,dir:number}[]=[]
function path(side:'west'|'east'|'far'|'plaza',kerb:(t:number)=>number,from:number,to:number,starts:number[],block:BlockNumber=0){
  const id='jerusalen-'+['','norte-','zela-'][block]+side
  const n=Math.ceil(Math.abs(to-from)/4),along=side==='west'||side==='east'
  const points=Array.from({length:n+1},(_,i)=>{
    const t=from+(to-from)*i/n
    // Stay near the kerb where a front steps back, clear of the corner beside it.
    const inner=[-1.2,0,1.2].map(d=>Math.abs(wallAt(side,Math.min(Math.max(from,to),Math.max(Math.min(from,to),t+d)),block)-kerb(t)))
    const across=kerb(t)+(side==='west'||side==='far'?-1:1)*Math.min(...inner,3)/2
    return along?[across,t] as const:[t,across] as const
  })
  jerusalenRoutes[id]={points,loop:false,y:0,ground,district:true,maxSide:.3}
  starts.forEach((at,i)=>jerusalenWalkers.push({route:id,at,dir:i%2?-1:1}))
}
// One path per sidewalk. Moral has no pedestrian signal, so nobody crosses it.
path('west',kerbs.west,-86,-172,[.12,.46,.81])
path('east',kerbs.east,-86,-172,[.27,.63,.9])
path('far',kerbs.north,98,178,[.2,.71])
path('plaza',kerbs.south,98,178,[.38,.86])
// ENV_72. Four more past Moral.
if(openedNorth){
  path('west',kerbs.west,-197,-296,[.3,.74],1)
  path('east',kerbs.east,-206,-296,[.18,.66],1)
  path('far',kerbs.north2,ugarteStart+3,181,[.24,.7],1)
  path('plaza',kerbs.south2,ugarteStart+5,181,[.35,.85],1)
}
// ENV_73. Four more past Ugarte.
if(openedZela){
  path('west',kerbs.west,-318,-417,[.22,.69],2)
  path('east',kerbs.east,-318,-417,[.4,.83],2)
  path('far',kerbs.north3,zelaStart+3,184,[.31,.77],2)
  path('plaza',kerbs.south3,zelaStart+5,184,[.16,.6],2)
}
