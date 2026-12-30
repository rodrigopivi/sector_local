import {CircleGeometry,Group,Matrix4,Mesh,MeshBasicMaterial,Object3D,Quaternion,Skeleton,SkinnedMesh,Vector3,type Material} from 'three/webgpu'
import * as M from './model'
import {residentMesh} from '../pedestrians'
import {createGait} from '../gait'
import {createIdle} from '../idle'
import type {Look} from '../residentLooks'
import {twoBone} from '../twoBone'

// GEN_07 • One authored resident on the shared resident body, rig and
// atlases. The crowd's two materials (face and clothing atlas) are borrowed,
// never copied, so the resident adds one skinned mesh and two draw calls,
// plus a blob shadow. Everything here advances from dt alone: the same
// frames give the same pose, zero time freezes it, and reset() replays the
// first frame exactly, as after a reload.
//
// Motion. At rest the resident stands on the shared gait stance with the
// ANIM_05 idle (breath, weight shifts, glances) on their own idle stream.
// attend(point) turns eyes, head and chest toward a point; past about 26°
// the whole body turns in place. Feet stay planted in world space while the
// pelvis turns, then step one at a time to catch up, so soles never slide.
// Any request may arrive mid-turn or mid-step: springs carry velocity over
// and a lifted foot always finishes its step.

interface ResidentSpec {
  readonly id:string
  /** Feet on the ground, facing −Z at yaw 0. */
  readonly transform:{readonly x:number,readonly y:number,readonly z:number,readonly yaw:number}
  readonly look:Look
  readonly gesture:'none'|'nod'|'wave'
  readonly idleLook:boolean
  /** uint32 seed of the resident's own idle stream. */
  readonly seeds:{readonly idle:number}
}
export interface Shared {
  readonly data:M.Data
  /** The crowd's materials: [face atlas, clothing atlas]. Borrowed, never disposed. */
  readonly materials:readonly [Material,Material]
  /** Optional blob shadow material to share with the crowd. */
  readonly shadow?:Material
}
/** Live named point for cameras and dialogue, in world metres. */
export interface Target {readonly id:string,readonly x:number,readonly y:number,readonly z:number}
type Point={readonly x:number,readonly y:number,readonly z:number}

/** Borrow the loaded crowd's atlases (pedestrians() output) and the parsed body data. */
export function sharedFrom(crowd:{readonly meshes:readonly (SkinnedMesh|undefined)[],readonly root:Object3D,readonly materials?:readonly Material[]},data:M.Data):Shared|undefined {
  // Nobody may be near when they are asked for (CORE_38).
  const materials=crowd.materials??crowd.meshes.find(m=>m)?.material
  if(!Array.isArray(materials) || materials.length<2)return
  const shadow=(crowd.root.getObjectByName('shadows') as Mesh|undefined)?.material
  return {data,materials:[materials[0]!,materials[1]!],...shadow && !Array.isArray(shadow)?{shadow}:{}}
}

/**
 * The same assets with this resident's own copies of the materials. The
 * copies share the crowd's textures. Use it for any resident that can leave
 * before the crowd does, and dispose the copies after the resident: three.js
 * keeps every mesh drawn with a material reachable until that material is
 * disposed, whatever happens to the mesh's geometry (GEN_50).
 */
export function ownShared(shared:Shared):{readonly shared:Shared,dispose():void} {
  const materials=[shared.materials[0].clone(),shared.materials[1].clone()] as const
  const shadow=shared.shadow?.clone()
  return {shared:{...shared,materials,...shadow?{shadow}:{}},dispose(){
    for(const m of materials)m.dispose()
    shadow?.dispose()
  }}
}

const TAU=Math.PI*2
const wrap=(a:number)=>a-TAU*Math.round(a/TAU)
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(x:number)=>{const t=clamp(x,0,1);return t*t*t*(t*(6*t-15)+10)}
type Spring={x:number,v:number}
/** Critically damped spring with an optional speed limit. */
function spring(s:Spring,target:number,omega:number,dt:number,limit=Infinity){
  const x=s.x-target,e=Math.exp(-omega*dt),k=(s.v+omega*x)*dt
  s.x=target+(x+k)*e
  s.v=clamp((s.v-omega*k)*e,-limit,limit)
}

// Turning (radians). Offsets below TURN_START stay in the eyes, head and
// chest; once facing a point the body turns again past TURN_AGAIN. Goals
// ease in at GOAL_RATE per second before the springs follow them.
const TURN_START=.45,TURN_AGAIN=.8,GOAL_RATE=10
// Feet (radians, rest-frame metres, seconds). A planted foot steps once
// twisted past STEP_TWIST or STEP_DRIFT from under its hip; the pelvis
// cannot wind it past TWIST_MAX. Steps land up to LEAD toward the turn,
// commit to their spot after COMMIT of the swing, last STEP_TIME and lift
// STEP_LIFT metres. SOFT unlocks the standing knees.
const STEP_TWIST=.25,STEP_DRIFT=.06,TWIST_MAX=.5,LEAD=.45,COMMIT=.3,STEP_TIME=.42,STEP_LIFT=.04,SOFT=.012
const GESTURE_TIME={none:0,nod:.9,wave:2.6} as const
const UP=new Vector3(0,1,0),RIGHT=new Vector3(1,0,0)

export interface Resident {
  readonly id:string
  readonly root:Group
  readonly mesh:SkinnedMesh
  /** Eye midpoint of the posed head, named <id>.gaze. */
  gaze():Target
  /** Look and, when needed, turn toward a world point. null returns to the authored facing. */
  attend(point:Point|null):void
  /** Play the authored gesture once. Ignored while one is playing. */
  greet():void
  /** SL_48. Holds out the right hand to a point in the world, by weight. null lets it go. */
  reach(point:Point|null,weight:number):void
  update(dt:number):void
  /** Back to the first frame, as after a reload. */
  reset():void
  dispose():void
  readonly state:{readonly yaw:number,readonly turning:boolean,readonly stepping:number,readonly gesture:number,readonly attending:boolean,
    readonly feet:readonly {readonly x:number,readonly z:number,readonly lift:number,readonly planted:boolean}[]}
}

export function createResident(spec:ResidentSpec,shared:Shared,options:{reduced?:()=>boolean}={}):Resident {
  const {look,transform}=spec
  const k=look.height/M.STATURE
  const reduced=options.reduced??(()=>false)
  const {rig,geometry}=residentMesh(shared.data,look)
  const mesh=new SkinnedMesh(geometry,[...shared.materials])
  mesh.name=spec.id
  mesh.frustumCulled=false
  mesh.castShadow=false
  mesh.receiveShadow=true
  mesh.add(rig.root)
  mesh.bind(new Skeleton(rig.bones),new Matrix4())

  // Eye midpoint on the head bone, from the same sculpted body as the mesh.
  const body=M.bodyPositions(shared.data,look.shape)
  M.sculptFace(body,look.features,look.shape.weight)
  const eye=M.joint(body,'eyeL').add(M.joint(body,'eyeR')).multiplyScalar(.5)
  const marker=new Object3D()
  marker.name=spec.id+'.gaze'
  marker.position.copy(eye).sub(M.joint(body,'neck'))
  rig.head.add(marker)

  const root=new Group()
  root.name='Resident '+spec.id
  root.add(mesh)
  const ownShadow=shared.shadow?undefined:new MeshBasicMaterial({color:0x000000,transparent:true,opacity:.22,depthWrite:false})
  const blob=new Mesh(new CircleGeometry(.42,16).rotateX(-Math.PI/2),shared.shadow??ownShadow!)
  blob.name='shadow'
  blob.renderOrder=1
  blob.position.set(transform.x,transform.y+.004,transform.z)
  blob.scale.setScalar(k)
  root.add(blob)

  const leg=rig.leg,reachMax=leg.thigh+leg.shin
  const hipX=rig.limbs.map(l=>l.thigh.position.x)
  const clear=.06+.1*Math.max(0,look.shape.weight-.4)
  const armScale=.85+.14*Math.sin(look.height*41)
  const chain=new Quaternion(),flat=new Quaternion(),tilt=new Quaternion(),hipsInverse=new Quaternion(),aim=new Vector3()

  // State. All of it is rebuilt by reset().
  let gait=createGait(),idle=createIdle(spec.seeds.idle)
  let yaw:Spring,head:Spring,chest:Spring,pitch:Spring,pelvis:Spring={x:0,v:0},heading=0,goal=0,lead=0,braking=1
  let goals={head:0,chest:0,pitch:0},target:Point|null=null,turning=false
  let gestureTime=-1,held:Point|null=null,holding=0
  const wrist=new Vector3(),pole=new Vector3(),free=new Quaternion()
  type Foot={j:number,x:number,z:number,face:number,lift:number,step:number,from:{x:number,z:number,face:number},to:{x:number,z:number,face:number}}
  let feet:Foot[]=[]
  const cos=()=>Math.cos(yaw.x),sin=()=>Math.sin(yaw.x)
  /** World position of a body-frame offset in rest units. */
  function world(lx:number,lz:number){
    const c=cos(),s=sin()
    return {x:transform.x+(c*lx+s*lz)*k,z:transform.z+(-s*lx+c*lz)*k}
  }
  /** Rest-unit body-frame offset of a world point. */
  function local(x:number,z:number){
    const c=cos(),s=sin(),dx=(x-transform.x)/k,dz=(z-transform.z)/k
    return {x:c*dx-s*dz,z:s*dx+c*dz}
  }
  // The crowd's standing stance: left foot a little ahead of the right.
  const stanceZ=createGait().update(1/60,0,false,false,0).feet.map(f=>f.z)
  const stance=(j:number)=>stanceZ[j]!
  function home(j:number){return {...world(hipX[j]!,stance(j)),face:yaw.x}}
  /** Where a stepping foot lands: under its hip for a body facing face. */
  function landing(j:number,face:number){
    const c=Math.cos(face),s=Math.sin(face),lx=hipX[j]!,lz=stance(j)
    return {x:transform.x+(c*lx+s*lz)*k,z:transform.z+(-s*lx+c*lz)*k,face}
  }

  function reset(){
    gait=createGait()
    idle=createIdle(spec.seeds.idle)
    yaw={x:transform.yaw,v:0};head={x:0,v:0};chest={x:0,v:0};pitch={x:0,v:0}
    heading=goal=transform.yaw;lead=0;braking=1;goals={head:0,chest:0,pitch:0}
    target=null;turning=false;gestureTime=-1;held=null;holding=0
    feet=[0,1].map(j=>{const h=home(j);return {j,...h,lift:0,step:-1,from:h,to:h}})
    pose(0)
  }

  function pose(dt:number){
    const low=reduced()
    // Where to face: the authored yaw, or toward the attended point.
    const eyeY=transform.y+eye.y*k
    let bearing=heading,lookPitch=0
    if(target){
      const dx=target.x-transform.x,dz=target.z-transform.z
      bearing=Math.atan2(-dx,-dz)
      lookPitch=clamp(Math.atan2(target.y-eyeY,Math.hypot(dx,dz)),-.35,.3)
      const off=Math.abs(wrap(bearing-heading))
      if(off>(turning?.05:TURN_AGAIN) || (!turning && off>TURN_START && Math.abs(wrap(bearing-yaw.x))>TURN_START))heading=bearing
    }
    // Goals ease in before the springs chase them, so a sudden change of
    // mind starts a turn or glance with bounded jerk rather than a jolt.
    const ease1=(x:number,to:number,rate:number)=>x+(to-x)*(1-Math.exp(-rate*dt))
    goal=goal+wrap(heading-goal)*(1-Math.exp(-GOAL_RATE*dt))
    const gap=wrap(goal-yaw.x)
    turning=Math.abs(wrap(heading-yaw.x))>.004 || Math.abs(yaw.v)>.01
    // Body turn: about a second for a quarter turn, at most 1.8 rad/s. The
    // pelvis brakes smoothly as it winds a planted foot from STEP_TWIST toward
    // TWIST_MAX, so a long turn waits for the feet to step, as people turn on
    // the spot, without a jolt in angular velocity.
    if(dt>0){
      const before=yaw.x
      spring(yaw,yaw.x+gap,5,dt,1.8)
      const dir=Math.sign(wrap(yaw.x-before))
      let brake=1
      for(const f of feet){
        if(f.step>=0)continue
        const twist=-dir*wrap(f.face-before)
        brake=Math.min(brake,clamp((TWIST_MAX-twist)/(TWIST_MAX-STEP_TWIST),0,1))
      }
      brake=brake*brake*(3-2*brake)
      // The brake itself eases (about 70 ms) so landing a foot never jolts the pelvis.
      braking=ease1(braking,brake,14)
      yaw.v*=braking
      yaw.x=wrap(before+wrap(yaw.x-before)*braking)
    }
    // Eyes lead: head and chest share what the body has not yet turned.
    const rel=target?wrap(bearing-yaw.x):0
    if(dt>0){
      goals.head=ease1(goals.head,clamp(rel*.7,-.75,.75),GOAL_RATE*2)
      goals.chest=ease1(goals.chest,clamp(rel*.3,-.32,.32),GOAL_RATE)
      goals.pitch=ease1(goals.pitch,lookPitch,GOAL_RATE*2)
      spring(head,goals.head,9,dt)
      spring(chest,goals.chest,4,dt)
      spring(pitch,goals.pitch,8,dt)
      lead=ease1(lead,clamp(gap,-LEAD,LEAD),GOAL_RATE)
    }

    // Feet: planted in world space, stepping one at a time toward home.
    const swinging=feet.findIndex(f=>f.step>=0)
    for(const f of feet){
      if(f.step<0)continue
      f.step=Math.min(1,f.step+dt/STEP_TIME)
      // Early in the swing the landing spot drifts toward the developing
      // turn, so a change of mind redirects the foot instead of planting it
      // the old way. Past COMMIT the foot is committed and lands at rest.
      if(f.step<COMMIT){
        const next=landing(f.j,wrap(yaw.x+lead)),w=1-Math.exp(-8*dt)
        f.to={x:mix(f.to.x,next.x,w),z:mix(f.to.z,next.z,w),face:f.to.face+wrap(next.face-f.to.face)*w}
      }
      const t=ease(f.step)
      f.x=mix(f.from.x,f.to.x,t);f.z=mix(f.from.z,f.to.z,t);f.face=f.from.face+wrap(f.to.face-f.from.face)*t
      // Zero vertical speed at lift-off and touch-down.
      f.lift=STEP_LIFT*Math.sin(Math.PI*f.step)**2
      if(f.step>=1){f.step=-1;f.lift=0;Object.assign(f,{x:f.to.x,z:f.to.z,face:f.to.face})}
    }
    if(swinging<0 && dt>0){
      const settled=!turning
      let worst=-1,score=0
      feet.forEach((f,j)=>{
        const h=home(j),twist=Math.abs(wrap(f.face-yaw.x)),drift=Math.hypot(f.x-h.x,f.z-h.z)/k
        const need=twist>STEP_TWIST || drift>STEP_DRIFT || settled && (twist>.06 || drift>.02)
        const s=twist/STEP_TWIST+drift/STEP_DRIFT
        if(need && s>score){score=s;worst=j}
      })
      if(worst>=0){
        // The foot furthest from home steps first; the other follows once it lands.
        const g=feet[worst]!
        g.from={x:g.x,z:g.z,face:g.face}
        g.to=landing(worst,wrap(yaw.x+lead))
        g.step=0
      }
    }

    // Stance and idle, as the crowd and protagonist use them.
    const stepping=feet.some(f=>f.step>=0)
    const b=gait.update(dt,0,false,low,0)
    const rest=idle.update(dt,stepping?.4:0,false,low)
    const breath=rest.breath
    // Gesture envelope.
    let wave=0,nod=0
    const length=GESTURE_TIME[spec.gesture]
    if(gestureTime>=0){
      gestureTime+=dt
      const u=gestureTime/length
      if(u>=1)gestureTime=-1
      else if(spec.gesture==='nod')nod=Math.sin(Math.PI*u)**2*(low?.5:1)
      // Raise in about half a second, lower more slowly.
      else if(spec.gesture==='wave')wave=Math.min(ease(gestureTime/.55),ease((length-gestureTime)/.8))*(low?.6:1)
    }

    rig.root.position.set(transform.x,transform.y,transform.z)
    rig.root.rotation.set(0,yaw.x,0)
    rig.root.scale.setScalar(k)
    // Pelvis: idle weight shift and roll, turned slightly against the body's
    // angular velocity. Its height keeps both planted ankles within reach.
    const hy=-clamp(yaw.v*.05,-.08,.08)
    const targets=feet.map(f=>{const p=local(f.x,f.z);return {x:p.x,y:leg.ankle+f.lift/k,z:p.z,twist:wrap(f.face-yaw.x-hy)}})
    let standY=b.height*reachMax/.87
    targets.forEach((t,j)=>{
      const reach=Math.sqrt(Math.max(0,(reachMax*.999)**2-t.z**2-(t.x-rest.shift-hipX[j]!)**2))
      standY=Math.min(standY,t.y+reach)
    })
    // Unlocked knees, a little softer while turning or stepping. Near full
    // extension millimetres of pelvis travel swing the knee sharply, so the
    // pelvis eases toward its height instead of jumping.
    standY-=SOFT+.012*Math.min(1,Math.abs(yaw.v)/1.2)+(stepping?.006:0)
    if(dt>0)spring(pelvis,standY,16,dt)
    else pelvis.x=standY,pelvis.v=0
    rig.hips.position.set(rest.shift,pelvis.x,0)
    rig.hips.rotation.set(0,hy,rest.roll)
    hipsInverse.copy(rig.hips.quaternion).invert()
    rig.chest.rotation.set(b.lean+rest.chest[0],b.twist+chest.x+rest.chest[1]-rig.hips.rotation.y,b.roll+rest.chest[2])
    rig.chest.scale.set(1,1+breath*.006,1+breath*.009)
    const glance=spec.idleLook?1:0,attending=target?.25:1
    rig.head.rotation.set(-b.lean*.78+rest.head[0]*glance-pitch.x+.2*nod,head.x+rest.head[1]*glance*attending,rest.head[2]*glance)
    for(const [j,{s,thigh,shin,foot,arm,elbow}] of rig.limbs.entries()){
      // Exact two-bone leg: twist at the hip to the foot's facing, swing the
      // leg sideways, pitch it and bend the knee so the ankle lands on its target.
      const t=targets[j]!,f=b.feet[j]!
      aim.set(t.x,t.y,t.z).sub(rig.hips.position).applyQuaternion(hipsInverse).sub(thigh.position).applyAxisAngle(UP,-t.twist)
      const T=-shin.position.y,S=-foot.position.y,L=Math.min(aim.length(),(T+S)*.9999)
      const bend=Math.acos(clamp((L*L-T*T-S*S)/(2*T*S),-1,1))
      const R=T+S*Math.cos(bend),side=Math.asin(clamp(aim.x/R,-1,1))
      const hip=Math.atan2(aim.z,aim.y)-Math.atan2(S*Math.sin(bend),-R*Math.cos(side))
      thigh.rotation.set(hip,t.twist,side,'YXZ')
      shin.rotation.set(-bend,0,0)
      // Sole flat on the pavement at the foot's own facing, whatever the hips and leg do.
      chain.copy(rig.hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
      foot.quaternion.copy(chain).multiply(flat.setFromAxisAngle(UP,t.twist+hy).multiply(tilt.setFromAxisAngle(RIGHT,f.pitch)))
      const a=rest.arms[j]!
      let ax=f.arm*armScale+a.swing,ay=0,az=s*(b.spread+clear+a.spread),ex=f.elbow+a.elbow,ez=-s*.12
      if(s>0 && wave){
        // Right arm out to the side with the forearm raised beside the head.
        // The upper arm turns about its own axis first (XZY), so the elbow
        // flexes in the frontal plane and the hand sweeps side to side.
        ax=mix(ax,.35,wave);ay=mix(0,-s*1.4,wave);az=mix(az,s*1.25,wave)
        ex=mix(ex,1.6+.3*Math.sin(TAU*1.8*gestureTime),wave);ez=mix(ez,0,wave)
      }
      arm.rotation.set(ax,ay,az,'XZY')
      elbow.rotation.set(ex,0,ez)
      if(s>0&&held&&holding>0){
        rig.chest.updateWorldMatrix(true,false)
        rig.chest.worldToLocal(wrist.set(held.x,held.y,held.z)).sub(arm.position)
        const bend=twoBone(wrist,-elbow.position.y,rig.limbs[j]!.forearm,pole.set(.35,-.8,.45),1,free)
        arm.quaternion.slerp(free,holding)
        elbow.rotation.set(mix(ex,bend,holding),0,mix(ez,0,holding))
      }
    }
    rig.root.updateMatrixWorld(true)
    blob.position.set(transform.x,transform.y+.004,transform.z)
  }
  reset()

  let disposed=false
  const v=new Vector3()
  return {
    id:spec.id,root,mesh,
    gaze(){
      marker.getWorldPosition(v)
      return {id:marker.name,x:v.x,y:v.y,z:v.z}
    },
    attend(point){
      if(point && ![point.x,point.y,point.z].every(Number.isFinite))point=null
      target=point?{x:point.x,y:point.y,z:point.z}:null
      if(!point)heading=transform.yaw
    },
    reach(point,weight){held=point&&[point.x,point.y,point.z].every(Number.isFinite)?{x:point.x,y:point.y,z:point.z}:null;holding=held?clamp(weight,0,1):0},
    greet(){if(gestureTime<0 && spec.gesture!=='none')gestureTime=0},
    update(dt){if(!disposed && dt>0 && Number.isFinite(dt))pose(Math.min(dt,.1))},
    reset(){if(!disposed)reset()},
    dispose(){
      if(disposed)return
      disposed=true
      root.removeFromParent()
      geometry.dispose()
      mesh.skeleton.dispose()
      blob.geometry.dispose()
      ownShadow?.dispose()
    },
    get state(){
      return {yaw:yaw.x,turning,stepping:feet.findIndex(f=>f.step>=0),gesture:gestureTime,attending:!!target,
        feet:feet.map(f=>({x:f.x,z:f.z,lift:f.lift,planted:f.step<0}))}
    },
  }
}
