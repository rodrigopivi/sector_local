import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {sidewalk,type Street} from './layout'

export const bolivarRoutes:Record<string,Route>={}
export const bolivarWalkers:{route:string,at:number,dir:number}[]=[]
// One path on each sidewalk between two corners. Nobody crosses.
for(const [id,side,from,to,starts] of [
  ['bolivar','left',5,55,[.3]],['bolivar','right',5,111,[.2,.55,.85]],['bolivar','left',71,129,[.5]],
  ['zela-convento','left',3,90,[.25,.7]],['zela-convento','right',3,90,[.45]],
  ['zela-villalba','left',9,58,[.4]],['zela-villalba','right',9,58,[.7]],
] as [Street,'left'|'right',number,number,number[]][]){
  const route=`bolivar-${id}-${side}-${from}`
  bolivarRoutes[route]={points:sidewalk(id,side,from,to),loop:false,y:0,ground,district:true,maxSide:.12}
  starts.forEach((at,i)=>bolivarWalkers.push({route,at,dir:i%2?-1:1}))
}
