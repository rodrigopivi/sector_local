import type {Route} from '../pedestrians'
import {ground} from '../sanFrancisco/walkers'
import {kerbs,wallAt} from './layout'
import {openedEast} from './mode'

export const grauRoutes:Record<string,Route>={}
export const grauWalkers:{route:string,at:number,dir:number}[]=[]
function add(id:string,points:(readonly [number,number])[],starts:number[]){
  grauRoutes['grau-'+id]={points,loop:false,y:0,ground,district:true,maxSide:.3}
  starts.forEach((at,i)=>grauWalkers.push({route:'grau-'+id,at,dir:i%2?-1:1}))
}
const span=(from:number,to:number)=>Array.from({length:Math.ceil(Math.abs(to-from)/4)+1},(_,i,a=Math.ceil(Math.abs(to-from)/4))=>from+(to-from)*i/a)
function path(side:'north'|'south'|'west'|'east',from:number,to:number,starts:number[],id:string=side,street:false|'jerusalen'=false){
  const along=side==='west'||side==='east',lo=Math.min(from,to),hi=Math.max(from,to)
  const edge=!street?kerbs[side]:side==='west'?kerbs.west2:kerbs.east2
  add(id,span(from,to).map(t=>{
    const kerb=edge(t)
    // Stay near the kerb where a front steps back, clear of the corner beside it.
    const inner=[-1.2,0,1.2].map(d=>Math.abs(wallAt(side,Math.min(hi,Math.max(lo,t+d)),street)-kerb))
    const across=kerb+(side==='west'||side==='north'?-1:1)*Math.min(...inner,3)/2
    return along?[across,t] as const:[t,across] as const
  }),starts)
}
// One path per sidewalk and two along the lane. Nobody crosses, as on Jerusalén.
path('north',-47,20,[.2,.7])
path('south',-49,0,[.45])
path('west',-507,-543,[.35])
path('east',-508,-543,[.6])
for(const [i,u] of [.3,.7].entries())
  add('lane-'+i,span(-488,-546).map(z=>[wallAt('west',z,true)*(1-u)+wallAt('east',z,true)*u,z] as const),[.25+.4*i])
// ENV_76. The same on the way to Jerusalén.
if(openedEast){
  path('north',65,184,[.15,.5,.85],'north-2')
  path('south',33,186,[.3,.75],'south-2')
  path('west',-450,-545,[.4],'jerusalen-west','jerusalen')
  path('east',-450,-545,[.15,.7],'jerusalen-east','jerusalen')
}
