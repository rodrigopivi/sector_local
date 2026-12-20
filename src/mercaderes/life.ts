import type {Route} from '../pedestrians'
import {BENCH_SPOTS,ground} from '../sanFrancisco/walkers'
import {market,seats} from './route'

export const marketSeats=seats.map(({x,y,z,yaw})=>({
  x,z:z+.02,yaw:yaw+Math.PI,floor:y,seat:y+.51
}))
export const marketRoutes:Record<string,Route>={}
export const marketWalkers:{route:string,at:number,dir:number,pair?:boolean}[]=[]

// Separate blocks end short of the cross streets, especially the cycle line.
// Pairs stroll near the axis. The southern path pauses to look at displays.
for(const [i,j] of market.crossings.entries()){
  const start=i?market.crossings[i-1]!.x1+4:82,end=j.x0-4
  const cuts=[start,...[116.6,146.6,238.6,260.1,481.1].filter(x=>x>start&&x<end),end]
  for(const shop of [false,true]){
    const route='market-'+i+(shop?'-shops':'-walk')
    const points=cuts.map(x=>{
      const s=market.section(x)
      return [x,shop?s.south-1.31:s.z] as const
    })
    marketRoutes[route]={points,loop:false,y:0,ground,district:true,maxSide:shop?.4:.5,
      ...(shop?{look:()=>Math.PI}:{})}
    for(const [k,at] of (shop?[.19,.65]:[.09,.39,.76]).entries()){
      marketWalkers.push({route,at:at+.025*i,dir:k%2?-1:1,pair:!shop && k===0})
    }
  }
}

// Approach from the centre side, then let the existing turn/sit/rise state
// machine take over. Each short walk has a dedicated seat and return path.
for(const [i,p] of seats.entries()){
  if(i%2)continue
  const route='market-seat-'+i
  marketRoutes[route]={points:[[p.x+11,p.z+1.42],[p.x+2,p.z+1.42],[p.x,p.z+.75]],
    loop:false,y:0,district:true,ground,maxSide:0,seat:BENCH_SPOTS.length+i}
  marketWalkers.push({route,at:.92-.07*i,dir:1})
}

// Short lines parallel to display windows leave doors and the inner walk clear.
export const shoppers=[118,194,346.55,502.4].flatMap(x=>[0,.89].map((u,i)=>({
  x:x+u,z:market.section(x+u).north+.83+i*.11,yaw:i?.35:-.22
})))
