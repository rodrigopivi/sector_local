// ENV_81, ENG_02. The ground of the streets around Bolívar as plain numbers.
import {near,widths} from '../chili/layout'
import {along,first,half,station,type Climb} from '../marina/plan'
import {cells,fan} from '../paving/cells'
import {quads,type Ground} from '../paving/quads'
import {villalbaEnd} from '../villalba/plan'
import {behind,closures,courtLevel,forecourt,fromRoad,height,start,street,toForecourt,walls} from './layout'
import {openedAgustin,openedMarina} from './mode'

/** Inside the ground drawn here, for the paving of the other streets. Positive inside. */
export function own(x:number,z:number,s:number,d:number,way:Climb|undefined){
  const {side,out}=toForecourt(x,z),yard=x<-405&&x>-450&&z<-38&&z>-80?Math.min(station.half+.6-Math.abs(side),out,forecourt.end+.6-out):-9
  return Math.max(yard,way?Math.min(s-first,half[way]+.5-d):-9)
}

/** One-metre squares cut along the kerbs and the fronts. The city's own cobbles reach X −150. */
export type Cut={walks:Ground,road:Ground}
export function cutGround():Cut{
  const s=quads(height),road=quads(street),lift=.006
  // The paving of the bridge ends at its railing, and that of the streets where La Marina's own begins.
  const edge=(x:number,z:number)=>openedMarina&&x<-344?Math.max(behind(x,z)-(x<-476.3&&z>0?-.04:.35),z<0?widths.park-.04-near('east',x,z).d:-9):Math.max(behind(x,z)-.35,openedAgustin&&z>-100?x+66:x+77)
  /** ENV_88. The climbs have ground of their own from 8 m past Villalba on. */
  const taken=(x:number,z:number)=>{
    if(!openedMarina||x>-249||z>-37||z<-325)return -9
    const way=z<-280?'ugarte':z<-150&&z>-215?'moral':z>-98?'agustin':undefined
    if(!way)return -9
    const {d,s}=along(way,x,z)
    return own(x,z,s,d,way)
  }
  /** ENV_89. The two streets that begin at paving of another street end there, without a kerb across the road. */
  const begins=(x:number,z:number)=>z<-500?start.grau-z:x<-236&&x>-250&&z<-425?villalbaEnd-z:-9
  const limit=(x:number,z:number)=>Math.max(edge(x,z),taken(x,z),begins(x,z))
  const done=new Set<number>(),tried=new Set<number>(),big=2
  /** Four squares in one where neither a kerb nor a front comes near. The ground is almost flat over 2 m. */
  const whole=(x:number,z:number)=>{
    const X=Math.floor(x/big)*big,Z=Math.floor(z/big)*big,k=X*4096+Z
    if(tried.has(k))return
    tried.add(k)
    const walk=fromRoad(X,Z)>0
    for(let i=0;i<=big;i++)for(let j=0;j<=big;j++){
      const d=fromRoad(X+i,Z+j)
      if(d>0!==walk||Math.abs(d)<.3||limit(X+i,Z+j)>=0)return
    }
    for(let i=0;i<big;i++)for(let j=0;j<big;j++)done.add((X+i)*4096+Z+j)
    const ring=[[X,Z],[X+big,Z],[X+big,Z+big],[X,Z+big]] as const
    if(walk)fan(s,ring,lift)
    // On a slope, large squares beside small ones leave hairlines. A slightly wider base just below closes them.
    if(openedMarina&&x< -250)fan(road,[[X-.12,Z-.12],[X+big+.12,Z-.12],[X+big+.12,Z+big+.12],[X-.12,Z+big+.12]],-.02)
    if(walk)return
    if(x< -149||openedAgustin&&z>-100)fan(road,ring)
  }
  for(const {a,b} of walls)for(let x=Math.floor(Math.min(a.x,b.x))-8;x<Math.max(a.x,b.x)+8;x++)for(let z=Math.floor(Math.min(a.z,b.z))-8;z<Math.max(a.z,b.z)+8;z++){
    const k=x*4096+z
    whole(x,z)
    if(done.has(k))continue
    done.add(k)
    if(limit(x+.5,z+.5)<1)cells(x,x+1,z,z+1,fromRoad,limit,(ring,part)=>{
      if(part===0||part===3){if(x< -149||openedAgustin&&z>-100)fan(road,ring,part?-.015:0)}
      if(part===1||part===2)fan(s,ring,lift)
    })
  }
  if(openedAgustin)s.quad([[-173.9,-61.8],[-150.5,-61.8],[-173.9,-47.2],[-150.5,-47.2]],courtLevel-height(-162,-62.3)+lift)
  for(const c of closures)if(c.axis==='x')road.quad([[c.at-36,c.lo],[c.at+.1,c.lo],[c.at-36,c.hi],[c.at+.1,c.hi]],-.02)
  else road.quad([[c.lo,c.at-.1],[c.hi,c.at-.1],[c.lo,c.at+36],[c.hi,c.at+36]],-.02)
  return {walks:{pos:s.pos,indices:s.indices},road:{pos:road.pos,indices:road.indices}}
}
