import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {openedUgarteWest} from './mode'
import {sidewalk,type Street} from './layout'

export const bolivarRoutes:Record<string,Route>={}
export const bolivarWalkers:{route:string,at:number,dir:number}[]=[]
// One path on each sidewalk between two corners. Nobody crosses.
for(const [id,side,from,to,starts] of [
  ['bolivar','left',5,55,[.3]],['bolivar','right',5,111,[.2,.55,.85]],['bolivar','left',71,129,[.5]],
  ['zela-convento','left',3,90,[.25,.7]],['zela-convento','right',3,90,[.45]],
  ['zela-villalba','left',9,58,[.4]],['zela-villalba','right',9,58,[.7]],
  ...(openedUgarteWest?[['bolivar','right',135,232,[.3,.75]],['bolivar','left',135,250,[.5]],['villalba-2','left',14,117,[.35]],['villalba-2','right',5,138,[.6]],
    ['ugarte-convento','left',3,90,[.3,.75]],['ugarte-convento','right',3,90,[.55]],['ugarte-villalba','left',9,58,[.5]],['ugarte-villalba','right',9,58,[.3]]] as const:[]),
] as [Street,'left'|'right',number,number,number[]][]){
  const route=`bolivar-${id}-${side}-${from}`
  bolivarRoutes[route]={points:sidewalk(id,side,from,to),loop:false,y:0,ground,district:true,maxSide:.12}
  starts.forEach((at,i)=>bolivarWalkers.push({route,at,dir:i%2?-1:1}))
}
