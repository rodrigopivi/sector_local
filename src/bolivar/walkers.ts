import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {openedAgustin,openedBolognesi,openedCruzVerde,openedMarina,openedMoralWest,openedUgarteWest} from './mode'
import {sidewalk,type Street} from './layout'

export const bolivarRoutes:Record<string,Route>={}
export const bolivarWalkers:{route:string,at:number,dir:number}[]=[]
// One path on each sidewalk between two corners. Nobody crosses.
for(const [id,side,from,to,starts] of [
  ['bolivar','left',5,55,[.3]],['bolivar','right',5,111,[.2,.55,.85]],['bolivar','left',71,129,[.5]],
  ['zela-convento','left',3,90,[.25,.7]],['zela-convento','right',3,90,[.45]],
  ['zela-villalba','left',9,58,[.4]],['zela-villalba','right',9,58,[.7]],
  ...(openedUgarteWest?[['bolivar','right',135,232,[.3,.75]],['bolivar','left',135,250,[.5]],['villalba-2','left',14,117,[.35]],['villalba-2','right',5,openedMarina?114:138,[.6]],
    ['ugarte-convento','left',3,90,[.3,.75]],['ugarte-convento','right',3,90,[.55]],['ugarte-villalba','left',9,58,[.5]],['ugarte-villalba','right',9,58,[.3]]] as const:[]),
  ...(openedMoralWest?[['bolivar','right',246,350,[.25,.7]],['bolivar','left',272,350,[.5]],['villalba-2','left',132,238,[.4]],['villalba-2','right',145,238,[.7]],
    ['moral-casa','left',3,93,[.2,.6]],['moral-casa','right',3,55,[.5]],['moral-casa','right',66,91,[.5]],['moral-villalba','left',10,58,[.4]],['moral-villalba','right',10,58,[.7]]] as const:[]),
  ...(openedAgustin?[['bolivar','right',374,470,[.3,.75]],['bolivar','left',410,470,[.5]],['villalba-2','left',264,356,[.35]],['villalba-2','right',264,356,[.7]],
    ['agustin','left',18,82,[.2,.7]],['agustin','right',18,104,[.35,.8]],['agustin','left',88,106,[.5]],['agustin-villalba','left',14,58,[.3]],['agustin-villalba','right',10,58,[.6]],['sucre','left',10,56,[.5]],['sucre','right',10,56,[.25]]] as const:[]),
  ...(openedCruzVerde?[['cruzverde','left',12,112,[.25,.7]],['cruzverde','right',12,112,[.45,.9]]] as const:[]),
  ...(openedBolognesi?[['bolognesi','left',16,106,[.2,.6]],['bolognesi','right',20,106,[.35,.8]],['bolognesi-2','left',10,88,[.3,.75]],['bolognesi-2','right',12,88,[.5]],['sucre','left',78,112,[.5]],['sucre','right',80,108,[.4]]] as const:[]),
  ...(openedMarina?[['ugarte-marina','left',12,92,[.3,.8]],['ugarte-marina','right',12,92,[.55]],['moral-marina','right',12,122,[.4]],['agustin-marina','left',14,185,[.25,.7]],['bolognesi-3','left',8,180,[.2,.65]],['bolognesi-3','right',8,180,[.4,.85]]] as const:[]),
] as [Street,'left'|'right',number,number,number[]][]){
  const route=`bolivar-${id}-${side}-${from}`
  bolivarRoutes[route]={points:sidewalk(id,side,from,to),loop:false,y:0,ground,district:true,maxSide:.12}
  starts.forEach((at,i)=>bolivarWalkers.push({route,at,dir:i%2?-1:1}))
}
