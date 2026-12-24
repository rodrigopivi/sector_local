// REF_06 and REF_07. Join the ends of the existing returns, retaining their
// actual widths and the small difference between the two survey axes.
import {district} from '../sanFrancisco/contracts'
import {clamp01,passageDrop} from '../elevations'
import {half,sides} from '../santaCatalina/layout'

const catalina=sides[1]!
export const westExit=sides[0]!.limit
export const gradeStart=catalina.limit,gradeEnd=-2
export function grade(x:number){
  return -passageDrop*clamp01((gradeEnd-x)/(gradeEnd-gradeStart))
}
export const base=(x:number,z:number)=>district.section(z).street+grade(x)
// Set the middle properties back into their lots. The first and last
// properties turn slightly to meet the unchanged corner buildings.
export const sidewalkGain=.7
export const links=district.crossings.map((c,index)=>{
  const mouth=catalina.gaps.find(g=>g.name.endsWith(c.cross))!
  const start=catalina.x,left=catalina.limit,right=c.closures[0]!.at
  const walk=district.profile.cross[c.cross].walk
  const sides=[-1,1].map(side=>{
    const from=mouth.z+side*half,to=side>0?c.zone.z1:c.zone.z0
    // Preserve the previous lot widths, seed order and shop positions.
    const count=Math.max(3,Math.round(Math.hypot(right-left,to-from)/13))
    const weights=Array.from({length:count},(_,i)=>11+((i*5+index+side+1)%7))
    if(side>0)weights.reverse()
    const scale=(right-left)/weights.reduce((a,b)=>a+b)
    const cuts=[left]
    for(const w of weights.slice(0,-1))cuts.push(cuts.at(-1)!+w*scale)
    cuts.push(right)
    function gain(x:number){
      return sidewalkGain*clamp01(Math.min((x-left)/(cuts[1]!-left),(right-x)/(right-cuts[count-1]!)))
    }
    const original=(x:number)=>from+(to-from)*clamp01((x-left)/(right-left))
    const wall=(x:number)=>original(x)+side*gain(x)
    const lots=cuts.slice(1).map((x1,k)=>{
      const x0=cuts[k]!,a=wall(x0),b=wall(x1)
      const length=Math.hypot(x1-x0,b-a),yaw=Math.atan2(a-b,x1-x0)
      const nx=-side*Math.sin(yaw),nz=-side*Math.cos(yaw)
      const frontage={z:original((x0+x1)/2),width:Math.hypot(x1-x0,original(x1)-original(x0))}
      return {frontage,side,length,yaw,nx,nz,x:(x0+x1)/2,z:(a+b)/2,lot:side>0?count-1-k:k}
    })
    return {side,wall,gain,lots,cuts}
  })
  const bank=(side:number)=>sides[side<0?0:1]!
  const edge=(x:number,side:number)=>bank(side).wall(x)
  const widthAt=(x:number,side:number)=>walk+bank(side).gain(x)
  function clearance(x:number,z:number){
    return Math.min(z-edge(x,-1),edge(x,1)-z)
  }
  function height(x:number,z:number){
    const north=z-edge(x,-1),south=edge(x,1)-z
    const lip=clamp01(Math.max(widthAt(x,-1)-north,widthAt(x,1)-south)/district.profile.curbRun)
    // Santa Catalina's kerbs are 1 cm higher (ENV_89).
    const top=district.profile.curbHeight+.01*(1-clamp01((x-start)/1.8))
    // Over its last 6 m Zela comes down to the lowered walk beside the park fence.
    const park=c.cross==='Zela'?1-(1-clamp01((z-edge(x,-1))/.8))*clamp01((x-right+6)/6):1
    return base(x,z)+top*lip*park
  }
  const faces=sides.flatMap(s=>s.lots)
  return {start,left,right,walk,widthAt,sides,edge,height,clearance,faces,name:c.name,z:c.z,id:c.id}
})
export function linkAt(x:number,z:number){
  if(x<catalina.x||x>50||z> -175)return
  return links.find(l=>x<=l.right&&l.clearance(x,z)>=-1e-7)
}
export function linkFloor(x:number,z:number){
  return linkAt(x,z)?.height(x,z)
}
