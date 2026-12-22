import {Matrix4,Quaternion,Vector3,type Bone,type Object3D,type SkinnedMesh} from 'three/webgpu'
import type {GroundSampler} from '../../../footPlant'

// GEN_43 foot contact for one resident. Runs after the pose of a frame is
// complete (the resident, then its GEN_42 performer) and after navigation has
// placed it. It moves only the pelvis and legs. The collision root, the
// upper body and the clip's timing are read, never written.
//
// Each frame: hold the planted sole still over the ground, set both shoes on
// the city's own ground samples (ANIM_06), lower the pelvis when a leg cannot
// reach, then solve both legs. Everything it adds decays to nothing, so an
// interrupted walk returns to the resident's own stance.

export interface Walker {readonly root:Object3D,readonly mesh:SkinnedMesh}
/** Feet the clip has on the ground (GEN_42 Playback.contact). */
export interface Contact {readonly L:boolean,readonly R:boolean,readonly weight:number}
export interface ContactOptions {
  /** The installed city's read-only ground. */
  readonly ground:GroundSampler
  /** False for a distant resident. Correction fades out, then costs nothing. */
  readonly enabled?:()=>boolean
}
export interface FootContact {
  /** contact is null when no walk is playing: feet are then fitted to the ground but not held. */
  update(dt:number,contact:Contact|null):void
  release():void
  readonly state:{
    /** Share of the correction applied, 0 to 1. */
    readonly amount:number
    /** Metres the pelvis is moved. */
    readonly pelvis:number
    readonly feet:readonly {readonly held:boolean,readonly shift:number,readonly lift:number}[]
  }
}

/** Metres a held shoe may stray from the clip and radians it may stay turned before it slides, and metres a landing may move to find an even foothold. */
export const HOLD={shift:.16,twist:.35,step:.08}
/** Metres between two landings of one foot, as a share of leg length, until one has been seen. */
const STRIDE=1.91
const FADE=.25,CROUCH=.16,DROP=1.2,RISER=.3
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const wrap=(a:number)=>a-Math.PI*2*Math.round(a/(Math.PI*2))
const toward=(dt:number,seconds:number)=>1-Math.exp(-dt/seconds)
const UP=new Vector3(0,1,0),X=new Vector3(1,0,0)

interface Foot {
  readonly thigh:Bone,readonly shin:Bone,readonly foot:Bone,readonly upper:number,readonly lower:number
  /** Points the real shoe rolls over, in the foot joint's frame. */
  readonly sole:readonly Vector3[]
  /** The same points where they stood last frame. */
  readonly was:readonly Vector3[]
  readonly shift:Vector3,readonly at:Vector3,readonly target:Vector3
  readonly turn:Quaternion
  /** Metres from the joint to the ends of the shoe, before body scale. */
  readonly heel:number,readonly tip:number
  twist:number,yaw:number,held:boolean,height:number,tilt:number,pitch:number,grip:number,lift:number
  /** In the air during this walk, and landed at least once in it. */
  swung:boolean,landed:boolean,next:{x:number,z:number,along:number,height:number}|null
  /** Where the shoe last stood flat and its shift there, the foothold it heads for, the height it left, and the root's travel since. */
  readonly stood:Vector3,readonly stray:Vector3,step:number,left:number,since:number
}

/** The points a fitted shoe rolls over: its lowest vertex at each pitch from toe down to heel down. */
function shoe(mesh:SkinnedMesh,index:number):Vector3[] {
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes,inverse=mesh.skeleton.boneInverses[index]!,points:Vector3[]=[]
  for(let i=0;i<position!.count;i++)for(let c=0;c<4;c++)
    if(skinIndex!.getComponent(i,c)===index && skinWeight!.getComponent(i,c)>.5)points.push(new Vector3().fromBufferAttribute(position!,i).applyMatrix4(inverse))
  if(!points.length)throw Error('The resident has no shoes')
  const row=new Set<Vector3>()
  for(let pitch=-1.2;pitch<=1.2;pitch+=.1){
    const c=Math.cos(pitch),s=Math.sin(pitch)
    row.add(points.reduce((a,b)=>b.y*c-b.z*s<a.y*c-a.z*s?b:a))
  }
  // Centred, because only the length of the shoe matters for how it rolls.
  return [...row].map(p=>p.setX(0))
}

export function createContact(actor:Walker,{ground,enabled=()=>true}:ContactOptions):FootContact {
  const {skeleton}=actor.mesh
  const bone=(name:string)=>skeleton.bones.find(b=>b.name===name)??(()=>{throw Error('The resident has no '+name+' joint')})()
  const root=bone('root'),hips=bone('hips')
  const feet=(['L','R'] as const).map((side):Foot=>{
    const foot=bone('foot'+side),shin=bone('shin'+side)
    const sole=shoe(actor.mesh,skeleton.bones.indexOf(foot))
    return {thigh:bone('thigh'+side),shin,foot,upper:shin.position.length(),lower:foot.position.length(),
      sole,heel:Math.max(...sole.map(p=>p.z)),tip:-Math.min(...sole.map(p=>p.z)),was:sole.map(()=>new Vector3()),
      shift:new Vector3(),at:new Vector3(),target:new Vector3(),turn:new Quaternion(),
      twist:0,yaw:0,held:false,height:NaN,tilt:0,pitch:0,grip:0,lift:0,swung:false,landed:false,next:null,stood:new Vector3(),stray:new Vector3(),step:0,left:0,since:0}
  })
  const base=new Vector3(),before=new Vector3(),size=new Vector3(),v=new Vector3(),w=new Vector3(),x=new Vector3(),y=new Vector3(),z=new Vector3()
  const m=new Matrix4(),q=new Quaternion(),p=new Quaternion(),pelvis=new Quaternion(),thighTurn=new Quaternion()
  let amount=enabled()?1:0,settle=0,crouch=0,moved=0,stride=0,stepped=false,fresh=true,released=false

  function forget() {
    fresh=true
    settle=crouch=moved=stride=0
    stepped=false
    for(const f of feet){f.shift.set(0,0,0);f.twist=f.pitch=f.tilt=f.grip=f.lift=0;f.held=f.swung=f.landed=false;f.height=NaN;f.next=null}
  }
  /** Ground height near a point, followed out from the root so that a flight counts but an upper floor does not. */
  function level(px:number,pz:number) {
    let near=base.y
    const n=Math.max(1,Math.ceil(Math.hypot(px-base.x,pz-base.z)/.15))
    for(let i=1;i<=n;i++){
      const g=ground({x:base.x+(px-base.x)*i/n,z:base.z+(pz-base.z)*i/n})
      if(g!==undefined && Math.abs(g-near)<=RISER)near=g
    }
    return near
  }
  /**
   * ANIM_06's rule for one shoe, sampled at this shoe's own heel and toe: follow
   * a single slope, otherwise rest on the highest support. even is false across an edge.
   */
  function support(px:number,pz:number,dx:number,dz:number,f:Foot,scale:number) {
    const near=level(px,pz),back=f.heel*scale,tip=f.tip*scale,ball=tip*.55
    const [h,b,t]=[-back,ball,tip].map(along=>{
      const g=ground({x:px+dx*along,z:pz+dz*along})
      return g!==undefined && Math.abs(g-near)<=RISER?g:near
    }) as [number,number,number]
    const slope=(t-h)/(back+tip)
    if(Math.abs(b-(h+slope*(back+ball)))<.004 && Math.abs(slope)<.36)return {height:h+slope*back,pitch:Math.atan(slope),even:true}
    return {height:Math.max(h,b,t),pitch:0,even:false}
  }
  /** Shift along the shoe that puts a landing on one tread, the shortest first. */
  function foothold(px:number,pz:number,dx:number,dz:number,f:Foot,scale:number) {
    for(let i=0;i<9;i++){
      const along=(i%2?-1:1)*Math.ceil(i/2)*HOLD.step/4,s=support(px+dx*along,pz+dz*along,dx,dz,f,scale)
      if(s.even)return {along,height:s.height}
    }
    return {along:0,height:support(px,pz,dx,dz,f,scale).height}
  }

  return {
    update(dt,contact) {
      if(released || !(dt>0) || !Number.isFinite(dt))return
      dt=Math.min(dt,.1)
      amount=clamp(amount+(enabled()?dt:-dt)/FADE,0,1)
      if(!amount){if(!fresh)forget();return}
      actor.root.updateWorldMatrix(true,true)
      root.matrixWorld.decompose(base,q,size)
      const scale=size.y
      // Placed somewhere else, not walked there.
      if(!fresh && (base.distanceTo(before)>.6 || Math.abs(base.y-before.y)>RISER))forget()
      // The root climbs a riser in one frame. The pelvis follows over a tenth of a second.
      const snap=fresh?0:base.y-before.y
      if(Math.abs(snap)>.02)settle-=snap
      settle*=Math.exp(-dt/.11)
      const wx=fresh?0:base.x-before.x,wz=fresh?0:base.z-before.z,went=Math.hypot(wx,wz)
      // Below this share the resident stands on its own stance again.
      const walk=contact && contact.weight>.3?contact:null
      if(!walk){stepped=false;for(const f of feet)f.swung=f.landed=false}

      feet.forEach((f,j)=>{
        f.foot.matrixWorld.decompose(f.at,f.turn,v)
        const flat=base.y,down=walk?walk[j?'R':'L']:false,landed=down && f.swung
        // Heading of the shoe on the ground.
        v.set(0,0,-1).applyQuaternion(f.turn)
        const yaw=Math.atan2(-v.x,-v.z)
        const across=new Vector3(1,0,0).applyQuaternion(f.turn).setY(0).normalize()
        // Where a sole point ends up, before the hold's shift.
        const point=(i:number,out:Vector3)=>out.copy(f.sole[i]!).multiplyScalar(scale).applyQuaternion(f.turn).applyAxisAngle(across,f.pitch).applyAxisAngle(UP,f.twist).add(f.at)
        // The end the shoe stands on moves from heel to toe as it rolls.
        let low=Infinity,end=0
        for(let i=0;i<f.sole.length;i++){const h=v.copy(f.sole[i]!).multiplyScalar(scale).applyQuaternion(f.turn).y+f.at.y-flat;if(h<low){low=h;end=i}}
        if(down && f.held && !fresh){
          // Keep the shoe's heading, then put its standing point back where it was.
          f.twist=clamp(f.twist-wrap(yaw-f.yaw),-HOLD.twist,HOLD.twist)
          point(end,v)
          f.shift.set(f.was[end]!.x-v.x,0,f.was[end]!.z-v.z).clampLength(0,HOLD.shift)
        }else{
          const fade=Math.exp(-dt/.08)
          // A swing heads for the foothold chosen last frame, a standing shoe for no shift at all.
          v.set(-Math.sin(yaw+f.twist),0,-Math.cos(yaw+f.twist)).multiplyScalar(walk?f.step:0)
          f.shift.sub(v).multiplyScalar(fade).add(v)
          f.twist*=fade
        }
        f.held=down
        f.yaw=yaw
        for(let i=0;i<f.sole.length;i++)point(i,f.was[i]!).add(f.shift)

        const dx=-Math.sin(yaw+f.twist),dz=-Math.cos(yaw+f.twist),px=f.at.x+f.shift.x,pz=f.at.z+f.shift.z
        // Where the joint would be with the shoe rolled flat about the point it stands on.
        // The joint itself is 4 cm behind that at heel strike and well ahead of it on the toe.
        const stand=f.was[end]!,fx=stand.x+dx*f.sole[end]!.z*scale,fz=stand.z+dz*f.sole[end]!.z*scale
        const here=support(fx,fz,dx,dz,f,scale),planted=walk?down:low<.006
        if(fresh || Number.isNaN(f.height)){f.height=f.left=here.height;f.stood.set(fx,0,fz)}
        f.since+=went
        if(landed){
          if(f.landed)stride=f.since
          f.landed=true
          f.swung=false
          f.next=null
          f.since=0
          stepped=true
        }
        if(planted){
          f.tilt=here.pitch
          f.stood.set(fx,0,fz)
          f.stray.copy(f.shift)
          // Across an edge or a crease a flat shoe rests on its highest support. Once
          // it rolls off that, let it down until a point of the sole touches again.
          let sag=0
          if(!here.even){
            const rest=here.height-flat+Math.tan(f.pitch)*((px-fx)*dx+(pz-fz)*dz)-low
            sag=.08
            // Every 2 cm along the sole, because an edge can meet it anywhere.
            for(let i=0;i<f.was.length;i++){
              const a=f.was[i]!,b=f.was[i+1]??a,n=Math.max(1,Math.ceil(a.distanceTo(b)/.02))
              for(let k=0;k<n;k++){
                v.lerpVectors(a,b,k/n)
                const g=ground({x:v.x,z:v.z})
                sag=Math.min(sag,v.y+rest-(g!==undefined && Math.abs(g-here.height)<=RISER?g:here.height))
              }
            }
            sag=Math.max(0,sag)
          }
          f.height+=(here.height-sag-f.height)*toward(dt,.035)
          f.left=f.height
        }else{
          f.swung=!!walk
          // Carry a swinging shoe from the height it left to the height it will land on.
          let land=here.height,share=1
          f.step=0
          if(went>1e-5){
            // The first step from standing covers half a stride.
            const length=stride||STRIDE*(f.upper+f.lower)*scale*(stepped?1:.5),ux=wx/went,uz=wz/went
            const lx=f.stood.x-f.stray.x+ux*length,lz=f.stood.z-f.stray.z+uz*length
            // On a straight path the landing stays put, so look for it once.
            if(!f.next || Math.hypot(lx-f.next.x,lz-f.next.z)>.02)f.next={x:lx,z:lz,...foothold(lx,lz,dx,dz,f,scale)}
            land=f.next.height
            f.step=f.next.along
            share=clamp(((fx-f.stood.x)*ux+(fz-f.stood.z)*uz)/length,0,1)
          }
          const early=clamp(share*2,0,1),path=f.left+(land-f.left)*early*early*(3-2*early)
          // Never into what is under it now. The clip's own lift clears some of that.
          const least=Math.max(here.height,support(px,pz,dx,dz,f,scale).height)-Math.max(0,low)
          f.height=Math.max(least,f.height+clamp(Math.max(path,least)-f.height,-3*dt,3.5*dt))
        }
        f.pitch+=((planted?f.tilt:0)-f.pitch)*toward(dt,.05)
        // Clips leave a planted sole a few millimetres off. Close that, and never sink.
        f.grip+=((planted?1:0)-f.grip)*toward(dt,.05)
        f.lift=f.height-flat+Math.tan(f.pitch)*((px-fx)*dx+(pz-fz)*dz)+(low<0?-low:-low*f.grip*clamp((.03-low)/.02,0,1))
        f.target.set(px,f.at.y+f.lift,pz)
      })

      // Lower the pelvis until the standing leg reaches, and part of the way for a swinging one.
      let need=0
      for(const f of feet){
        f.thigh.getWorldPosition(v)
        const reach=(f.upper+f.lower)*scale*.9995,flat=Math.hypot(v.x-f.target.x,v.z-f.target.z)
        const drop=v.y+settle-f.target.y-Math.sqrt(Math.max(0,reach**2-flat**2))
        need=Math.max(need,Math.min(drop,f.held || !walk?CROUCH:CROUCH/2))
      }
      crouch+=fresh?need:clamp((need-crouch)*toward(dt,.04),-DROP*dt,DROP*dt)
      moved=(settle-crouch)*amount
      // World metres to the hips joint's own frame. The root never tilts.
      hips.position.y+=moved/scale
      hips.updateWorldMatrix(false,true)
      hips.getWorldQuaternion(pelvis)

      for(const f of feet){
        f.thigh.getWorldPosition(w)
        f.target.lerp(f.at,1-amount)
        const l1=f.upper*scale,l2=f.lower*scale
        y.subVectors(w,f.target)
        const length=clamp(y.length(),Math.abs(l1-l2)+1e-4,(l1+l2)*.99999)
        y.normalize()
        // Bend the knee in the plane it already has.
        f.thigh.getWorldQuaternion(thighTurn)
        x.copy(X).applyQuaternion(thighTurn).addScaledVector(y,-X.clone().applyQuaternion(thighTurn).dot(y)).normalize()
        z.crossVectors(x,y)
        const bend=Math.acos(clamp((length**2-l1*l1-l2*l2)/(2*l1*l2),-1,1)),lead=Math.acos(clamp((l1*l1+length**2-l2*l2)/(2*l1*length),-1,1))
        thighTurn.setFromRotationMatrix(m.makeBasis(x,y,z)).multiply(q.setFromAxisAngle(X,lead))
        // The shoe: as posed, turned with its hold and pitched to the slope.
        v.set(1,0,0).applyQuaternion(f.turn).setY(0).normalize()
        f.turn.premultiply(q.setFromAxisAngle(v,f.pitch*amount)).premultiply(q.setFromAxisAngle(UP,f.twist*amount))
        f.thigh.quaternion.copy(p.copy(pelvis).invert()).multiply(thighTurn)
        f.shin.quaternion.setFromAxisAngle(X,-bend)
        f.foot.quaternion.copy(p.copy(thighTurn).multiply(f.shin.quaternion).invert()).multiply(f.turn)
      }
      hips.updateMatrixWorld(true)
      before.copy(base)
      fresh=false
    },
    release(){released=true;forget();amount=0},
    get state(){return {amount,pelvis:moved,feet:feet.map(f=>({held:f.held,shift:f.shift.length(),lift:f.lift}))}},
  }
}
