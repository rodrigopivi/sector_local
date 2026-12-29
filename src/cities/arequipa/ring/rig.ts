import {Euler,Matrix4,Quaternion,Vector3,type Bone,type Group,type Object3D} from 'three/webgpu'
import {twoBone} from '../../../protagonist'

/**
 * A whole body in 28 numbers, metres and radians. f is towards the rival, u up from the floor
 * and o towards the camera. The lead hand and foot are those farther from the camera.
 */
export type Pose=Float64Array
export type Shape={
  /** Pelvis: f, how far it sinks, o, lean, turn towards the camera, roll. */
  hip?:number[],
  /** Chest and head: lean, turn, roll, on top of the pelvis and the chest. */
  chest?:number[],head?:number[],
  /** Hands: f, u, o and how far the elbow points out. */
  lead?:number[],rear?:number[],
  /** Feet: f, u, o and pitch, toes up. */
  front?:number[],back?:number[]}
const slots={hip:[0,6],chest:[6,3],head:[9,3],lead:[12,4],rear:[16,4],front:[20,4],back:[24,4]} as const
export const SIZE=28
export function shape(over:Shape,base?:Pose):Pose{
  const p=base?base.slice():new Float64Array(SIZE)
  for(const [k,[at,n]] of Object.entries(slots)){
    const v=over[k as keyof Shape]
    if(v)for(let i=0;i<n;i++)if(v[i]!==undefined)p[at+i]=v[i]!
  }
  return p
}
export function blend(out:Pose,a:Pose,b:Pose,t:number){for(let i=0;i<SIZE;i++)out[i]=a[i]!+(b[i]!-a[i]!)*t;return out}

type Limb={s:number,thigh:Object3D,shin:Object3D,foot:Object3D,arm:Object3D,elbow:Object3D,knee?:Object3D}
export type Joints={hips:Bone|Group,chest:Object3D,head:Object3D,limbs:readonly Limb[]}
export type Size={thigh:number,shin:number,ankle:number,upper:number,forearm:number}
const _hips=new Matrix4(),_inverse=new Matrix4(),_v=new Vector3(),_pole=new Vector3(),_d=new Vector3(),_q=new Quaternion(),_turn=new Quaternion(),_e=new Euler(),ONE=new Vector3(1,1,1),DOWN=new Vector3(0,-1,0)
const smooth=(t:number)=>{const c=Math.min(1,Math.max(0,t));return c*c*(3-2*c)}
/** The farthest back a hand goes from its shoulder, in metres. Negative is in front. */
const BACK=-.16
/** How far the upper arm may point behind the chest: the sine of 40 degrees. */
const ELBOW=.643
const _side=new Vector3(),_try=new Vector3()
const back=(q:Quaternion)=>-2*(q.y*q.z+q.w*q.x)

/** Puts the joints in a pose. `c` is 1 when the camera is on the right of the body, -1 on its left. The body faces -Z. */
export function apply({hips,chest,head,limbs}:Joints,size:Size,p:Pose,c:1|-1){
  const {thigh:l1,shin:l2,ankle,upper,forearm}=size
  const at=(i:number,out:Vector3)=>out.set(c*p[i+2]!,p[i+1]!,-p[i]!)
  hips.position.set(c*p[2]!,Math.max(.13,l1+l2+ankle-.035-p[1]!),-p[0]!)
  hips.rotation.set(-p[3]!,-c*p[4]!,-c*p[5]!,'YXZ')
  chest.rotation.set(-p[6]!,-c*p[7]!,-c*p[8]!,'YXZ')
  head.rotation.set(-p[9]!,-c*p[10]!,-c*p[11]!,'YXZ')
  _hips.compose(hips.position,hips.quaternion,ONE)
  for(const limb of limbs){
    const lead=limb.s===-c,out=lead?-c:c
    // Legs, from the pelvis.
    const foot=lead?20:24
    _inverse.copy(_hips).invert()
    at(foot,_v);_v.y+=ankle
    _v.applyMatrix4(_inverse).sub(limb.thigh.position)
    _q.copy(hips.quaternion).invert()
    // A knee under the body points forwards. A raised leg carries its knee along, or it would turn over (SL_37).
    _side.copy(_v).normalize()
    const raised=smooth((_d.copy(_side).applyQuaternion(hips.quaternion).y+.92)/.3)
    _pole.set(out*.28,.1,-1).normalize().applyQuaternion(_q)
    _pole.lerp(_d.set(0,0,-1).applyQuaternion(_turn.setFromUnitVectors(DOWN,_side)),raised)
    const fold=twoBone(_v,l1,l2,_pole,-1,limb.thigh.quaternion)
    limb.shin.rotation.set(-fold,0,0)
    limb.knee?.rotation.set(-fold/2,0,0)
    _turn.setFromEuler(_e.set(p[foot+3]!,-c*p[4]!*(lead?.35:.85),0,'YXZ'))
    limb.foot.quaternion.copy(hips.quaternion).multiply(limb.thigh.quaternion).multiply(limb.shin.quaternion).invert().multiply(_turn)
    // An ankle gives more under weight than in the air.
    const ankleTurn=2*Math.acos(Math.min(1,Math.abs(limb.foot.quaternion.w))),most=1.4-.6*raised
    if(ankleTurn>most)limb.foot.quaternion.slerp(_turn.identity(),1-most/ankleTurn)
    // Arms, from the chest.
    const hand=lead?12:16
    _inverse.compose(chest.position,chest.quaternion,ONE).premultiply(_hips).invert()
    at(hand,_v).applyMatrix4(_inverse).sub(limb.arm.position)
    const flare=p[hand+3]!
    // A shoulder does not let the hand go behind the back: it stays a little in front of the chest (SL_35).
    const behind=_v.z-BACK
    if(behind>0){_v.z=BACK;_v.x+=out*behind*.1}
    // An elbow only folds forwards: below a hand held out, behind one that hangs (SL_34).
    _d.copy(_v).normalize()
    const plain=1-.95*Math.min(1,flare)
    _pole.set(out*(.25+flare),(_d.z-.15)*plain,(.15-_d.y)*plain)
    let bend=twoBone(_v,upper,forearm,_pole,1,limb.arm.quaternion)
    // Nor the elbow: when it would rise behind the back, it opens to the side just enough.
    if(back(limb.arm.quaternion)>ELBOW){
      _side.set(out,-.5,-.35)
      let less=0,more=1
      for(let i=0;i<7;i++){
        const w=(less+more)/2
        twoBone(_v,upper,forearm,_try.copy(_pole).normalize().lerp(_side,w),1,limb.arm.quaternion)
        if(back(limb.arm.quaternion)>ELBOW)less=w;else more=w
      }
      bend=twoBone(_v,upper,forearm,_try.copy(_pole).normalize().lerp(_side,more),1,limb.arm.quaternion)
    }
    limb.elbow.rotation.set(bend,0,0)
  }
}
