// Follow actual displacement, including sliding along walls. On a reversal
// start the pivot while braking instead of waiting for velocity to cross zero.
export function travelHeading(dx:number,dz:number,x:number,z:number){
  const distance=Math.hypot(dx,dz)
  if(distance<=1e-6)return undefined
  if(dx*x+dz*z < -.94*distance*Math.hypot(x,z))return Math.atan2(-x,-z)
  return Math.atan2(-dx,-dz)
}

export function createTurn(){
  let target=0,drive=0
  const pose={yaw:0,lag:0,lead:0,bank:0,drop:0}
  function reset(){
    target=drive=0
    pose.yaw=pose.lag=pose.lead=pose.bank=pose.drop=0
  }
  function update(dt:number,heading:number|undefined,speed:number,air:boolean,reduced:boolean){
    // Debug teleports seed both headings on the zero-time pose after reset.
    if(import.meta.env.DEV && dt===0 && heading!==undefined)target=pose.yaw=heading
    if(dt<=0)return pose
    if(heading!==undefined)target=heading
    const h=Math.min(.15,dt)
    const gap=target-pose.yaw
    let angle=Math.atan2(Math.sin(gap),Math.cos(gap))
    // Choose a consistent side for a half-turn, even with signed zero.
    if(Math.abs(angle)>Math.PI-1e-6)angle=drive<0?-Math.PI:Math.PI
    const limit=h*10
    const step=Math.abs(angle)<.0001?angle:
      Math.max(-limit,Math.min(limit,angle*(1-Math.exp(-20*h))))
    pose.yaw+=step
    const rate=step/limit
    drive+=(rate-drive)*(1-Math.exp(-h*16))
    if(Math.abs(drive)<.0001)drive=0
    const weight=drive*(reduced?.22:1)*(air?.18:1)
    const pace=Math.min(1,speed/6.4)
    pose.lag=.098*weight
    pose.lead=.29*weight
    pose.bank=(.085+.125*pace)*weight
    pose.drop=.048*Math.abs(weight)
    return pose
  }
  return {update,reset,get active(){return drive!==0 || Math.abs(Math.sin((target-pose.yaw)/2))>1e-8}}
}
