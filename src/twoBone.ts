import {Matrix4,Vector3,type Quaternion} from 'three/webgpu'

const _x=new Vector3(),_y=new Vector3(),_z=new Vector3(),_d=new Vector3(),_p=new Vector3(),_basis=new Matrix4()
/**
 * Two-bone IK (ANIM_09). d runs from the upper joint to the end target and
 * pole points where the middle joint should go, both in the upper bone's
 * parent frame. The bones hang along -Y and the middle joint bends about its
 * local X by sign * bend: -1 for a knee, which folds the shin back, and +1
 * for an elbow, which folds the forearm forward. Writes the upper bone's
 * rotation to q and returns the bend.
 */
export function twoBone(d:Vector3,l1:number,l2:number,pole:Vector3,sign:1|-1,q:Quaternion){
  const L=Math.min(l1+l2-1e-6,Math.max(Math.abs(l1-l2)+1e-4,d.length()))
  const dh=_d.copy(d).normalize()
  _p.copy(pole).addScaledVector(dh,-pole.dot(dh))
  if(_p.lengthSq()<1e-12)_p.set(0,0,-sign)
  _p.normalize()
  const bend=Math.acos(Math.min(1,Math.max(-1,(L*L-l1*l1-l2*l2)/(2*l1*l2))))
  const a=Math.acos(Math.min(1,Math.max(-1,(l1*l1+L*L-l2*l2)/(2*l1*L))))
  // Upper bone direction, and the normal toward the pole within the plane.
  _y.copy(dh).multiplyScalar(-Math.cos(a)).addScaledVector(_p,-Math.sin(a))
  _z.copy(dh).multiplyScalar(-Math.sin(a)).addScaledVector(_p,Math.cos(a)).multiplyScalar(sign)
  _x.crossVectors(_y,_z)
  q.setFromRotationMatrix(_basis.makeBasis(_x,_y,_z))
  return bend
}
