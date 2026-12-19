import type {Route} from '../pedestrians'
import {links} from '../crossStreets/layout'
import {ground} from '../sanFrancisco/walkers'
import {court,portal,sides} from './layout'

type Point=readonly [number,number]
const east=sides[1]!.x-1.05,west=sides[0]!.x+1.05
const routes:Record<string,Route>={}
export const westWalkers:{route:string,at:number,dir:number}[]=[]
function path(route:string,points:Point[],starts:number[],look?:Route['look']){
  routes[route]={points,loop:false,y:0,ground,district:true,maxSide:.34,...(look?{look}:{})}
  starts.forEach((at,i)=>westWalkers.push({route,at,dir:i%2?-1:1}))
}

// Keep both approaches to Moral separate. The west junction has no
// pedestrian signal, so nobody steps into the car's path.
for(const [i,l] of links.entries()){
  const side=i===0?-1:1
  const lots=l.sides.find(s=>s.side===side)!
  const points=[east,l.start,...lots.cuts.slice(0,-1),l.right-3].map(x=>
    [x,l.edge(x,side)-side*(1.04+(l.widthAt(x,side)-l.walk)/2)] as const)
  path('link-'+l.id,points,[.16,.67],()=>side>0?Math.PI:0)
}
const eastStops=links.map(l=>routes['link-'+l.id]!.points[0]!)
const [moral,ugarte,zela]=eastStops as [Point,Point,Point]
path('catalina-south',[[east,-132],[east,-176]],[.24,.81])
path('catalina-shops',[moral,ugarte],[.11,.33,.62,.91],()=>-Math.PI/2)
path('catalina-north',[ugarte,zela],[.25,.71])
path('catalina-end',[zela,[east,-493]],[.48])
path('catalina-west',[[west,-194],[west,portal]],[.13,.67],()=>Math.PI/2)
path('convent-wall',[[west,portal],[west,-478]],[.22,.56,.87])
path('convent-entry',[[west,portal],[court.near-2,portal],[court.far+2,portal]],[.44],()=>Math.PI/2)
export const westRoutes:Readonly<Record<string,Route>>=routes
