import plan from '../tasks/evidence/REF_01/plan.json'
import { bayLayout } from './bays'

type Point={x:number,z:number}
export const portalDimensions={
  bays:{Flores:15,Municipal:15,'San Agustín':15},
  floor:6.8,
}

// Use the same frontage transforms as plazaScene. Positive local Z faces the square.
export function frontage(name:keyof typeof plan.fronts){
  const [[x,z],[u,v]]=plan.fronts[name] as [[number,number],[number,number]]
  const yaw=Math.atan2(z-v,u-x)+(name==='Flores'?Math.PI:0)
  const c=Math.cos(yaw),s=Math.sin(yaw),cx=(x+u)/2,cz=(z+v)/2
  return {yaw,length:Math.hypot(u-x,v-z),
    world:(a:number,b:number)=>({x:cx+c*a+s*b,z:cz-s*a+c*b}),
    local:(p:Point)=>({x:c*(p.x-cx)-s*(p.z-cz),z:s*(p.x-cx)+c*(p.z-cz)})}
}

// Provisional public stair in the bay just right of centre, looking in.
// Local +Z faces the plaza. Two opposing flights share a back landing.
// Between them a level passage returns to the second-floor arcade.
export function stairPlan(centers:number[],pitch:number,floor:number){
  const index=Math.min(centers.length-1,Math.floor(centers.length/2)+1)
  const x=centers[index]!,lane=pitch/3
  const front=-7.85,back=-18.25,end=back-2
  const steps=Math.ceil(floor/.18),rise=floor/steps,going=(front-back)/steps
  const middle=(front+back)/2
  function tread(z:number,upper:boolean){
    const depth=upper?z-back:front-z
    return Math.min(steps,Math.max(0,Math.ceil(depth/going)))
  }
  // The root travels continuously through tread centres. The individual
  // shoes resolve the discrete surfaces independently of the camera.
  function ramp(depth:number){
    return Math.max(0,Math.min(steps,depth/going+.5))*rise
  }
  return {ramp,index,x,lane,front,back,end,steps,rise,going,middle,tread}
}
export type StairPlan=ReturnType<typeof stairPlan>

export function stairSampler({bays,floor}=portalDimensions){
  const runs=Object.entries(bays).map(([name,count])=>{
    const frame=frontage(name as keyof typeof bays)
    const {centers,pitch}=bayLayout(frame.length,count,floor)
    return {frame,stairs:stairPlan(centers,pitch,floor)}
  })
  return (p:Point & {y:number})=>{
    for(const {frame,stairs} of runs){
      const q=frame.local(p)
      const {lane,x,front,back}=stairs
      const upper=q.x>x,axis=x+(upper?lane:-lane)
      if(Math.abs(q.x-axis)>lane/2 || q.z>front+.58 || q.z<back-.58)continue
      const depth=upper?q.z-back:front-q.z
      const base=.08+(upper?floor:0)
      if(Math.abs(p.y-base-stairs.ramp(depth))>.12)continue
      return {stairs,base,depth,yaw:frame.yaw+(upper?Math.PI:0)}
    }
  }
}
