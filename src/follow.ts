import {aimCamera} from './aimCamera'
import {laneOffset} from './elevations'
import { tables, lane } from './passageLayout'
import { MathUtils, type PerspectiveCamera } from 'three/webgpu'
import type { Block } from './traversal'

import {clearance} from './generative/city/clearance'
export {clearance}

type Position={x:number,y:number,z:number}

/** Riding framing (CORE_13): a longer boom, a lower camera and a wider view at speed. */
export const RIDE={boom:4.6,pitch:-.09,fov:65,fovGain:9,
  /** Seconds a manual orbit holds off trailing behind the bicycle. */
  hold:1.5}

export function followCamera(camera:PerspectiveCamera,blocks:Block[] & {stairClearance?:(x:number,z:number)=>number,overhead?:(p:{x:number,z:number})=>number|undefined}){
  const sight=aimCamera(camera,blocks)
  let yaw=0,pitch=-.15,distance=3.5,desired=3.5,reach=3.5
  let base:number|undefined
  let riding:{speed:number,heading:number}|undefined,ridden=0,held=0,widened=false
  function orbit(x:number,y:number){
    yaw-=x*.005*sight.sensitivity
    const aiming=sight.mode!=='third'
    pitch=MathUtils.clamp(pitch-y*.005*sight.sensitivity,aiming?-1.35:-.95,aiming?1.2:.235)
    held=RIDE.hold
  }
  /** Frame a rider: speed in metres per second and the bicycle's heading. Undefined on foot. */
  function ride(r?:{speed:number,heading:number}){riding=r}
  function zoom(pixels:number){
    if(sight.zoom(pixels))return
    desired=MathUtils.clamp(desired*Math.exp(pixels*.0015),1.65,5.5)
  }
  function center(heading:number){
    yaw=heading
    pitch=-.15
    desired=3.5
  }
  function follow(feet:Position,dt:number,reduced:boolean){
    // Ease into and out of the riding frame over about half a second.
    ridden=riding?Math.min(1,ridden+dt*2.5):Math.max(0,ridden-dt*2.5)
    held=Math.max(0,held-dt)
    if(riding){
      // Trail behind the bicycle unless the player has just looked round.
      if(!held && Math.abs(riding.speed)>.6){
        const gap=Math.atan2(Math.sin(riding.heading-yaw),Math.cos(riding.heading-yaw))
        yaw+=gap*(1-Math.exp(-dt*2.4))
        pitch=MathUtils.damp(pitch,RIDE.pitch,3,dt)
      }
    }
    if(sight.mode==='third')pitch=MathUtils.clamp(pitch,-.95,.235)
    const boom=MathUtils.lerp(desired,Math.max(desired,RIDE.boom),ridden)
    const x=Math.sin(yaw),z=Math.cos(yaw)
    distance=reduced ? boom : MathUtils.damp(distance,boom,14,dt)
    if(Math.abs(distance-boom)<.001)distance=boom
    // Widen the view with speed, and return it after the ride. Reduced
    // motion keeps it fixed. On foot the camera's own field of view stands.
    if(riding || widened){
      const fov=RIDE.fov+(reduced||!riding?0:RIDE.fovGain*MathUtils.smoothstep(Math.abs(riding.speed),2,7.5))
      camera.fov=reduced?fov:MathUtils.damp(camera.fov,fov,2.5,dt)
      if(Math.abs(camera.fov-fov)<.01)camera.fov=fov
      widened=!!riding || camera.fov!==fov
      camera.updateProjectionMatrix()
    }
    // Frame the full body when deliberately zooming in. Keep the camera
    // above ground even at the longest boom and lowest viewing angle.
    const aim=MathUtils.lerp(.94,1.22,MathUtils.smoothstep(distance,1.65,3.5))
    const rise=Math.max(.24-aim,-Math.sin(pitch)*distance)
    // Keep stair edges and jump landings out of the camera motion.
    base=base===undefined || reduced ? feet.y : MathUtils.damp(base,feet.y,13,dt)
    if(Math.abs(base-feet.y)<.001)base=feet.y
    const target=base+aim
    const limit=clearance(feet,x,z,distance*Math.cos(pitch),target+Math.min(0,rise),blocks)
    // Retract immediately and ease outward after the obstruction clears.
    reach=limit<reach || reduced ? limit : MathUtils.damp(reach,limit,9,dt)
    if(Math.abs(reach-limit)<.001)reach=limit
    // Look down over the shoulders in tight spaces instead of entering the head.
    const close=1-MathUtils.smoothstep(reach,.25,Math.min(2.15,distance*.85))
    const cx=feet.x+x*reach,cz=feet.z+z*reach
    const uphill=blocks.stairClearance?.(cx,cz)??-Infinity
    let height=Math.max(MathUtils.lerp(rise,1.96,close),uphill+.65-target)
    // The cloth extends beyond the solid chairs. Keep the whole line of
    // sight below its hem, including during a close orbit or jump.
    const canvas=2.14+laneOffset(feet.x)
    if(feet.z<lane.rear+6 && target+height>canvas){
      let headroom=1
      for(const table of tables){
        if(!table.shade)continue
        const dx=table.x-feet.x,dz=table.z-feet.z
        const along=MathUtils.clamp(dx*x+dz*z,0,reach)
        const gap=Math.hypot(dx-along*x,dz-along*z)
        headroom=Math.min(headroom,MathUtils.smoothstep(gap,1.59,2.18))
      }
      height=MathUtils.lerp(canvas-target,height,headroom)
    }
    // ENV_60. Under a roof, keep the whole line of sight below the ceiling
    // and the head of the door, wherever along it they are.
    if(blocks.overhead)for(let i=1;i<=24;i++){
      const t=i/24,roof=blocks.overhead({x:feet.x+x*reach*t,z:feet.z+z*reach*t})
      // Stone under the feet is no ceiling.
      if(roof!==undefined&&roof>feet.y)height=Math.min(height,(roof-.3-target)/t)
    }
    camera.position.set(cx,target+height,cz)
    camera.rotation.set(-Math.atan2(height,reach),yaw,0,'YXZ')
  }
  return {sight,applyAim:(feet:Position,dt:number,reduced:boolean)=>sight.apply(feet,yaw,pitch,dt,reduced),orbit,zoom,center,follow,ride,get yaw(){return yaw},get riding(){return ridden}}
}
