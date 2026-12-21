import {MathUtils, Matrix4, Quaternion, Vector3, type PerspectiveCamera} from 'three/webgpu'
import {clearance} from './clearance'
import type {Block} from '../../traversal'
import type {ResolvedScene} from '../resolve'

type Point={x:number,y:number,z:number}
type Target=Point & {id:string}
export type Controls={
  /** Suspend follow and capture cursor, movement and focus. Return the exact inverse. */
  suspend:()=>()=>void
  reducedMotion:boolean
  clearance?:typeof clearance
}
const owners=new WeakSet<PerspectiveCamera>()
const finite=(p:Point)=>[p.x,p.y,p.z].every(Number.isFinite)

/** One owner across all city instances and the legacy pilot entry point. */
export function frameConversation(camera:PerspectiveCamera,scene:ResolvedScene,blocks:Block[],controls:Controls,
  binding:{shot:string,actor:string,gaze:string,follow:string}){
  const check=controls.clearance??clearance
  const shot=scene.records.find(r=>r.id===binding.shot)
  const {target,fallback,fovDegrees,blendSeconds}=shot?.params??{}
  const gaze=scene.anchors.find(a=>a.id===target)
  if(shot?.kind!=='camera'||shot.family!=='ots'||fallback!==binding.follow||!gaze||
     gaze.owner!==binding.actor||target!==binding.gaze||
     typeof fovDegrees!=='number'||!(fovDegrees>=25&&fovDegrees<=90)||
     typeof blendSeconds!=='number'||!(blendSeconds>=0&&blendSeconds<=3))
    return null
  const lens=fovDegrees,duration=controls.reducedMotion?0:blendSeconds
  const start=camera.position.clone(),rotation=camera.quaternion.clone()
  const {fov,zoom}=camera
  let elapsed=0,side=1,ended=false
  let release:(()=>void)|undefined
  const eye=new Vector3(),next=new Vector3(),aim=new Vector3()
  const basis=new Matrix4(),orientation=new Quaternion()
  // Enclose all four near-plane corners, including while rotating in the blend.
  // clearance already pads each box by .15 m horizontally and .18 vertically.
  const expanded:Block[]=[]
  function clear(a:Point,b:Point,solids:Block[]){
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
    const length=d+1e-5
    return check(a,d?dx/d:1,d?dz/d:0,length,Math.min(a.y,b.y),solids)===length
  }
  function restore(){
    if(!release)return
    const undo=release
    release=undefined
    camera.position.copy(start)
    camera.quaternion.copy(rotation)
    camera.fov=fov
    camera.zoom=zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    owners.delete(camera)
    undo()
  }
  function finish(){
    ended=true
    restore()
    return false
  }
  function resume(){
    if(ended||release||owners.has(camera))return false
    owners.add(camera)
    try{release=controls.suspend()}
    catch(e){owners.delete(camera);ended=true;throw e}
    return true
  }
  function update(dt:number,feet:Point,live:Target|null){
    if(!release)return false
    if(!live||live.id!==target||!finite(live)||!finite(feet)||!Number.isFinite(dt)||dt<0)return finish()
    const dx=feet.x-live.x,dz=feet.z-live.z,d=Math.hypot(dx,dz)
    if(d<.5)return finish()
    const h=Math.max(Math.tan(MathUtils.degToRad(lens/2)),Math.tan(MathUtils.degToRad(fov/2)))/Math.min(1,zoom)
    const r=camera.near*Math.hypot(1,h,h*camera.aspect)
    if(!Number.isFinite(r)||r<=0)return finish()
    // walk.ts temporarily adds vehicle footprints. Refresh even at fixed aspect.
    const pad=Math.max(0,r-.15)
    expanded.length=blocks.length
    for(let i=0;i<blocks.length;i++){
      const b=blocks[i]!
      const e=expanded[i]??={...b}
      e.x=b.x;e.z=b.z;e.c=b.c;e.s=b.s
      e.w=b.w+pad;e.d=b.d+pad;e.top=b.top+pad
    }
    elapsed+=dt
    const t=duration?MathUtils.smoothstep(elapsed,0,duration):1
    aim.set(live.x,live.y,live.z)
    // Keep the successful shoulder until it becomes obstructed.
    for(const s of [side,-side]){
      eye.set(feet.x+(.9*dx+s*.42*dz)/d,feet.y+1.62,feet.z+(.9*dz-s*.42*dx)/d)
      const pitch=Math.atan2(aim.y-eye.y,Math.hypot(aim.x-eye.x,aim.z-eye.z))
      if(pitch<-.95||pitch>.235||eye.distanceTo(aim)<=r||!clear(aim,eye,blocks))continue
      next.lerpVectors(start,eye,t)
      if(!clear(camera.position,next,expanded)||!clear(next,eye,expanded)||!clear(aim,next,blocks))continue
      orientation.setFromRotationMatrix(basis.lookAt(eye,aim,camera.up))
      camera.position.copy(next)
      camera.quaternion.slerpQuaternions(rotation,orientation,t)
      camera.fov=MathUtils.lerp(fov,lens,t)
      camera.zoom=MathUtils.lerp(zoom,1,t)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      side=s
      return true
    }
    return finish()
  }
  if(!resume())return null
  return {gaze,update,pause:restore,resume,skip:finish,abort:finish,complete:finish}
}
