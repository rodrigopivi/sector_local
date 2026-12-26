import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {strolls} from './layout'

export const dataRoutes:Record<string,Route>={}
export const dataWalkers:{route:string,at:number,dir:number}[]=[]
/** One person for so many metres of sidewalk. */
const each=45
for(const [n,{id,points}] of strolls.entries()){
  const route='data-'+id,length=points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i]![0],p[1]-points[i]![1]),0),count=Math.max(1,Math.round(length/each))
  dataRoutes[route]={points:points as Route['points'],loop:false,y:0,ground,district:true,maxSide:.12}
  for(let i=0;i<count;i++)dataWalkers.push({route,at:(i+.3+.4*(n%2))/count,dir:(i+n)%2?-1:1})
}
