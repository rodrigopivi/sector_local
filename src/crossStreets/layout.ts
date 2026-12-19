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
export const links=district.crossings.map(c=>{
  const mouth=catalina.gaps.find(g=>g.name.endsWith(c.cross))!
  const start=catalina.x,left=catalina.limit,right=c.closures[0]!.at
  const walk=district.profile.cross[c.cross].walk
  function edge(x:number,side:number){
    const from=mouth.z+side*half,to=side>0?c.zone.z1:c.zone.z0
    return from+(to-from)*clamp01((x-left)/(right-left))
  }
  function clearance(x:number,z:number){
    return Math.min(z-edge(x,-1),edge(x,1)-z)
  }
  function height(x:number,z:number){
    const distance=clearance(x,z)
    const lip=clamp01((walk-distance)/district.profile.curbRun)
    // Match the lowered walk beside the park fence at the west end of Zela.
    const park=c.cross==='Zela'?clamp01((z-edge(x,-1))/.8):1
    return base(x,z)+district.profile.curbHeight*lip*park*clamp01((x-start)/1.8)
  }
  const faces=[-1,1].map(side=>{
    const a=edge(left,side),b=edge(right,side)
    const length=Math.hypot(right-left,b-a),yaw=Math.atan2(a-b,right-left)
    const nx=-side*Math.sin(yaw),nz=-side*Math.cos(yaw)
    return {side,length,yaw,nx,nz,x:(left+right)/2,z:(a+b)/2}
  })
  return {start,left,right,walk,edge,height,clearance,faces,name:c.name,z:c.z,id:c.id}
})
export function linkAt(x:number,z:number){
  if(x<catalina.x||x>50||z> -175)return
  return links.find(l=>x<=l.right&&l.clearance(x,z)>=-1e-7)
}
export function linkFloor(x:number,z:number){
  return linkAt(x,z)?.height(x,z)
}
