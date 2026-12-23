import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {kerbs,wallAt} from './layout'

export const moranRoutes:Record<string,Route>={}
export const moranWalkers:{route:string,at:number,dir:number}[]=[]
function path(side:'north'|'south'|'west'|'east',from:number,to:number,starts:number[]){
  const id='moran-'+side,n=Math.ceil(Math.abs(to-from)/4),along=side==='west'||side==='east'
  const points=Array.from({length:n+1},(_,i)=>{
    const t=from+(to-from)*i/n,kerb=kerbs[side](t)
    // Stay near the kerb where a front steps back, clear of the corner beside it.
    const inner=[-1.2,0,1.2].map(d=>Math.abs(wallAt(side,Math.min(Math.max(from,to),Math.max(Math.min(from,to),t+d)))-kerb))
    const across=kerb+(side==='west'||side==='north'?-1:1)*Math.min(...inner,3)/2
    return along?[across,t] as const:[t,across] as const
  })
  moranRoutes[id]={points,loop:false,y:0,ground,district:true,maxSide:.3}
  starts.forEach((at,i)=>moranWalkers.push({route:id,at,dir:i%2?-1:1}))
}
// One path per sidewalk. Nobody crosses, as on Jerusalén.
path('north',80,173,[.24,.72])
path('south',82,173,[.12,.47,.83])
path('west',-44,50,[.31,.78])
path('east',-44,50,[.2,.64])
