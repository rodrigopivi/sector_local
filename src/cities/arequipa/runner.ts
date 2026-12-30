import {CircleGeometry,Group,Matrix4,Mesh,MeshBasicMaterial,Skeleton,SkinnedMesh,type Bone,type Material} from 'three/webgpu'
import {residentMesh} from '../../pedestrians'
import {createGait} from '../../gait'
import type {Look} from '../../residentLooks'
import {STATURE} from '../../residents/model'
import type {Shared} from '../../residents/resident'

const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/**
 * SL_20. One person of the crowd's bodies who runs where the mission says, with
 * the gait of the protagonist. `surrender` raises the hands, `point` holds the right arm out ahead. The materials are
 * borrowed, as in src/residents/resident.ts. SL_53. `down` lays them on their back, away from where they look: 0 stands, 1 lies.
 * `caught` makes them pull against the hand that holds them.
 */
export function createRunner(id:string,look:Look,shared:Shared,reduced:()=>boolean){
  const {rig,geometry}=residentMesh(shared.data,look),k=look.height/STATURE
  const mesh=new SkinnedMesh(geometry,[...shared.materials])
  mesh.name=id
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.add(rig.root)
  mesh.bind(new Skeleton(rig.bones),new Matrix4())
  const root=new Group(),own:Material|undefined=shared.shadow?undefined:new MeshBasicMaterial({color:0x000000,transparent:true,opacity:.22,depthWrite:false})
  root.name='Runner '+id
  const blob=new Mesh(new CircleGeometry(.42,16).rotateX(-Math.PI/2),shared.shadow??own!)
  blob.renderOrder=1
  blob.scale.setScalar(k)
  root.add(mesh,blob)
  const gait=createGait(),{leg}=rig,most=leg.thigh+leg.shin
  let up=0,out=0,pull=0,clock=0
  function update(dt:number,at:{x:number,y:number,z:number},yaw:number,speed:number,surrender=false,point=false,down=0,caught=false){
    clock+=dt
    up+=((surrender?1:0)-up)*(1-Math.exp(-dt*7))
    out+=((point?1:0)-out)*(1-Math.exp(-dt*10))
    pull+=((caught?1:0)-pull)*(1-Math.exp(-dt*12))
    const body=gait.update(dt,speed/k,false,reduced(),0)
    // Out of breath once stopped.
    const pant=surrender&&!reduced()?Math.sin(clock*8)*.02:0
    // The knees give way first, and then the back meets the ground.
    const lie=Math.max(0,Math.min(1,down)),give=Math.sin(lie*Math.PI),tug=reduced()?0:Math.sin(clock*13)*pull
    rig.root.position.set(at.x,at.y+.1*k*lie-.1*give,at.z)
    rig.root.rotation.set(lie*Math.PI/2,yaw+tug*.09,0,'YXZ')
    rig.root.scale.setScalar(k)
    let stand=body.height*most/.87
    for(const f of body.feet)stand=Math.min(stand,leg.ankle+f.lift+Math.sqrt(Math.max(0,(most*.999)**2-f.z**2)))
    const swing=(body.feet[1]!.z-body.feet[0]!.z)*.083*Math.min(1,speed)
    rig.hips.position.set(0,stand,0)
    rig.hips.rotation.set(0,swing,0)
    rig.chest.rotation.set(body.lean-.16*up+pant,body.twist-swing,body.roll)
    rig.head.rotation.set(-body.lean*.78+.1*up,-body.twist*.8,0)
    for(const [j,{s,thigh,shin,foot,arm,elbow}] of rig.limbs.entries()){
      const f=body.feet[j]!,down=stand-leg.ankle-f.lift,z=f.z
      const bend=Math.acos(Math.max(-1,Math.min(1,(down*down+z*z-leg.thigh**2-leg.shin**2)/(2*leg.thigh*leg.shin))))
      const hip=Math.atan2(-z,down)+Math.atan2(leg.shin*Math.sin(bend),leg.thigh+leg.shin*Math.cos(bend))
      thigh.rotation.set(hip,0,0)
      shin.rotation.set(-bend,0,0)
      foot.rotation.set(-hip+bend+f.pitch,0,0)
      arm.rotation.set(mix(f.arm,.25,up),0,s*mix(body.spread+.06,1.75,up))
      elbow.rotation.set(mix(f.elbow,.2,up),0,s*mix(-.12,1.05,up))
      if(s>0&&out>.001){
        arm.rotation.set(mix(arm.rotation.x,1.42,out),0,mix(arm.rotation.z,.06,out))
        elbow.rotation.set(mix(elbow.rotation.x,.12,out),0,mix(elbow.rotation.z,0,out))
      }
    }
    if(lie>0||pull>.001)for(const {s,thigh,shin,foot,arm,elbow} of rig.limbs){
      // One knee stays up. The arms end beside the head.
      const bent=s>0?.62:.12
      thigh.rotation.x=mix(thigh.rotation.x,bent,lie)+give*.35
      shin.rotation.x=mix(shin.rotation.x,-bent*1.95,lie)-give*.6
      foot.rotation.x=mix(foot.rotation.x,s>0?.3:-.35,lie)
      arm.rotation.x=mix(mix(arm.rotation.x,.9+tug*.25*s,pull),.12+give*1.1,lie)
      arm.rotation.z=mix(mix(arm.rotation.z,s*.42,pull),s*(s>0?1.9:1.15),lie)
      elbow.rotation.x=mix(mix(elbow.rotation.x,1.15,pull),.25,lie)
      elbow.rotation.z=mix(elbow.rotation.z,s*.5,lie)
    }
    if(lie>0)rig.head.rotation.x=mix(rig.head.rotation.x,.12,lie)
    // The shadow goes under the whole body.
    blob.position.set(at.x+Math.sin(yaw)*.85*k*lie,at.y+.006,at.z+Math.cos(yaw)*.85*k*lie)
    blob.rotation.y=yaw
    blob.scale.set(k,k,k*(1+lie*1.1))
  }
  return {root,mesh,update,hand:handOf(mesh),dispose(){
    root.removeFromParent()
    geometry.dispose()
    mesh.skeleton.dispose()
    blob.geometry.dispose()
    own?.dispose()
  }}
}
/** The right forearm. What hangs from it goes with the hand. */
export const handOf=(mesh:SkinnedMesh)=>mesh.skeleton.bones.find((b:Bone)=>b.name==='elbowR')!
