import { Box3, Frustum, Matrix4, Vector3, type PerspectiveCamera } from 'three/webgpu'
import type { Threshold } from './traversal'

// Work in Cathedral coordinates. Only the plaza slabs use the planar mirror.
// A ray from the nave to those slabs must pass through one of the three doors.
export function pavingVisibility(frame:Matrix4,doorway:()=>Threshold|undefined=()=>undefined){
  const inverse=frame.clone().invert()
  const eye=new Vector3(),clip=new Matrix4(),frustum=new Frustum()
  const opening=new Box3()
  function throughDoor(center:number){
    // cathedral.ts models open leaves extending one radius into the nave.
    // Intersect horizontal ray slopes at the leaves and outer jambs.
    // Allow spare width and ignore trim, steps and the curved lintel.
    const radius=center===0?2.41:2.02
    const left=center-radius-.04-eye.x,right=center+radius+.04-eye.x
    const near=-radius+.1-eye.z,far=.65-eye.z
    const lo=Math.max(left/near,left/far),hi=Math.min(right/near,right/far)
    if(lo>hi)return false
    // Wet slabs are below the eye. Only the lower part of the door matters.
    opening.min.set(eye.x+lo*far,-.1,.6)
    opening.max.set(eye.x+hi*far,eye.y+.1,.7)
    return frustum.intersectsBox(opening)
  }
  // ENV_61. From inside the cafe, wet slabs show only through its open door.
  function hiddenByCafe(camera:PerspectiveCamera){
    const cafe=doorway()
    if(!cafe?.acoustics)return false
    eye.setFromMatrixPosition(camera.matrixWorld)
    const {shelter,door}=cafe.acoustics(eye)
    if(shelter<1)return false
    if(!door)return true
    const {x,z,w,d}=cafe.landing
    opening.min.set(x-w-.1,-.1,z-d-.6)
    opening.max.set(x+w+.1,eye.y+.1,z-d+.1)
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip,camera.coordinateSystem)
    return !frustum.intersectsBox(opening)
  }
  return (camera:PerspectiveCamera)=>{
    if(hiddenByCafe(camera))return false
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse)
    // Outside the enclosed nave, close to doors, or above the modeled
    // sightlines, always retain the pass. This also covers elevated studies.
    if(Math.abs(eye.x)>44 || eye.z>=-3 || eye.z< -23 || eye.y<1 || eye.y>4)return true
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(frame)
    frustum.setFromProjectionMatrix(clip,camera.coordinateSystem)
    return throughDoor(0)||throughDoor(-38)||throughDoor(38)
  }
}
