import {Quaternion,Vector3} from 'three/webgpu'
import {sample,type Clip,type Quat} from '../../../../tools/generative/clips/clip.mjs'
import {laps,reachFoot,restHand,rigFor,underside,type Lap,type Rig} from './body'
import type {Plan,Reservation} from './seat'
import type {Resident} from '../../../residents/resident'

// GEN_44 sitting for one resident. Runs last in a frame: resident and performer
// (GEN_42), foot contact (GEN_43), then this. The host's navigation walks the
// root to plan.stand and stops. The root then stays there, on valid ground,
// while the body turns, sits, rests and rises: only the pelvis goes back over
// the seat. So every interruption ends in a place the resident may stand.
//
// The feet stay where they stood. The clip gives the timing and the trunk, and
// its pelvis path is fitted between this body's stance and this seat.

export type Phase='idle'|'approach'|'turn'|'down'|'seated'|'up'|'leave'
export type Sitter=Pick<Resident,'root'|'mesh'|'attend'> & {readonly state:Pick<Resident['state'],'yaw'|'turning'|'stepping'>}
export interface Sitting {
  /** Take a reservation the host made. False while busy, or if the reservation is not for this plan. */
  begin(reservation:Reservation,plan:Plan):boolean
  /** Stand up from any seated phase. */
  rise():void
  /** Give up now: before sitting this frees the seat, after it the resident rises first. */
  cancel():void
  /** After the performer and the foot contact of the same frame. */
  update(dt:number):void
  /** Drop everything, such as when the resident is removed. Frees the seat. */
  release():void
  readonly state:{
    readonly phase:Phase
    /** True when navigation may move the root. */
    readonly free:boolean
    /** 0 standing, 1 seated. */
    readonly seated:number
    /** Why the last sitting ended early, or null. */
    readonly reason:string|null
  }
}

/** Seconds of the clip: descent starts, body settled. */
const START=.5,FADE=.3,HANDS=[1,2.6] as const,RISE=.95
/** Metres of arrival error, metres a sitting root may be pushed, and metres walked before the seat is freed. */
export const NEAR={arrive:.05,push:.03,leave:.5}
/** Metres the seat presses into clothes and flesh. */
export const PRESS=.006
const ease=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}
const wrap=(a:number)=>a-Math.PI*2*Math.round(a/(Math.PI*2))

export function createSitting(actor:Sitter,clip:Clip):Sitting {
  if(clip.loop || clip.root.policy!=='fixed')throw Error('Sitting needs a clip that stays in place and ends')
  const rig:Rig=rigFor(actor.mesh),{bone}=rig,root=bone('root'),hips=bone('hips'),chest=bone('chest'),head=bone('head')
  const low=underside(rig),SETTLED=clip.markers.find(m=>m.name==='settled')?.at??clip.seconds
  const first=sample(clip,START).pose.hips,last=sample(clip,clip.seconds).pose.hips
  let phase:Phase='idle',plan:Plan|null=null,held:Reservation|null=null,time=START,weight=0,reason:string|null=null,still=0
  let hand:readonly [Lap,Lap]|null=null,rest=0
  const feet=(['L','R'] as const).map(side=>({side,at:new Vector3(),turn:new Quaternion()}))
  const before=new Vector3(),here=new Vector3(),v=new Vector3(),goal=new Vector3(),q=new Quaternion(),own=new Quaternion(),stood=new Vector3()

  const turnOf=(turns:Record<string,Quat>,role:string)=>{const [x,y,z,w]=turns[role]!;return q.set(x,y,z,w)}
  function free() {held?.release();held=null;plan=null;phase='idle';hand=null;weight=0;time=START}
  function end(why:string|null) {
    reason=why
    if(phase==='down' || phase==='seated')phase='up'
    else if(phase!=='up' && phase!=='idle'){
      if(phase==='turn')actor.attend(null)
      free()
    }
  }

  /** Pose the whole body at a clip time, over the pose it has now. */
  function pose(t:number,w:number,height:number) {
    const {pose:p}=sample(clip,t),down=Math.max(0,Math.min(1,(first[1]-p.hips[1])/(first[1]-last[1]))),k=(first[1]-p.hips[1])/(first[1]-last[1])
    // The pelvis goal in the root bone's space, whatever way the root faces.
    root.updateWorldMatrix(true,false)
    goal.set(plan!.pelvis.x,height,plan!.pelvis.z)
    root.worldToLocal(goal)
    stood.copy(hips.position)
    const back=p.hips[2]/last[2]
    // Overshoot below the seat is damped: the seat is hard.
    v.set(stood.x+(goal.x-stood.x)*down+(p.hips[0]-last[0]*down),stood.y+(goal.y-stood.y)*Math.min(k,1),stood.z+(goal.z-stood.z)*Math.min(back,1.04))
    hips.position.lerp(v,w)
    hips.quaternion.slerp(turnOf(p.turns,'hips'),w)
    // Trunk and head keep the resident's own breath and glances.
    own.identity().slerp(turnOf(p.turns,'chest'),w);chest.quaternion.premultiply(own)
    own.identity().slerp(turnOf(p.turns,'head'),w);head.quaternion.premultiply(own)
    for(const {side} of feet){
      bone('thigh'+side).quaternion.slerp(turnOf(p.turns,'thigh'+side),w)
      bone('arm'+side).quaternion.slerp(turnOf(p.turns,'arm'+side),w)
      bone('elbow'+side).quaternion.slerp(turnOf(p.turns,'elbow'+side),w)
    }
    hips.updateMatrixWorld(true)
    // The hips go back before they go down. Lower them until both feet stay put.
    let drop=0
    for(const f of feet){
      const thigh=bone('thigh'+f.side).getWorldPosition(v),reach=(bone('shin'+f.side).position.length()+bone('foot'+f.side).position.length())*rig.scale*.999
      drop=Math.max(drop,thigh.y-f.at.y-Math.sqrt(Math.max(0,reach**2-(thigh.x-f.at.x)**2-(thigh.z-f.at.z)**2)))
    }
    if(drop>0){hips.position.y-=drop/rig.scale;hips.updateMatrixWorld(true)}
    for(const f of feet)reachFoot(rig,f.side,f.at,f.turn)
    hips.updateMatrixWorld(true)
    return down
  }
  function plant() {
    actor.root.updateWorldMatrix(true,true)
    for(const f of feet){bone('foot'+f.side).getWorldPosition(f.at);bone('foot'+f.side).getWorldQuaternion(f.turn)}
  }
  /** Find how high this body's hips rest on this seat and where its hands lie. Restores the pose. */
  function measure() {
    const kept=actor.mesh.skeleton.bones.map(b=>[b,b.position.clone(),b.quaternion.clone()] as const)
    const restore=()=>{for(const [b,p,r] of kept){b.position.copy(p);b.quaternion.copy(r)}actor.root.updateMatrixWorld(true)}
    const {seat}=plan!,fx=-Math.sin(seat.yaw),fz=-Math.cos(seat.yaw)
    // Come up from inside the seat until clothes rest on it. That finds the
    // lowest hips that fit. Past them, raising the hips tips the thighs into the edge.
    let best=-Infinity
    for(let i=0,at=seat.y+.06*rig.scale;i<6;i++){
      restore()
      pose(clip.seconds,1,at)
      const short=seat.y-PRESS-low(p=>(p.x-seat.x)*fx+(p.z-seat.z)*fz<seat.front)
      if(-Math.max(0,short)>best || i===0){best=-Math.max(0,short);rest=at}
      if(!(short>.0005))break
      at+=short
    }
    restore()
    pose(clip.seconds,1,rest)
    hand=laps(rig)
    restore()
  }

  return {
    begin(reservation,next) {
      if(phase!=='idle' || !reservation.valid || reservation.seat.id!==next.seat.id)return false
      held=reservation;plan=next;phase='approach';reason=null;still=0
      actor.root.getWorldPosition(before)
      return true
    },
    rise(){if(phase==='down' || phase==='seated')phase='up'},
    cancel(){if(phase!=='idle')end('Cancelled')},
    update(dt) {
      if(phase==='idle' || !(dt>0) || !Number.isFinite(dt))return
      dt=Math.min(dt,.1)
      actor.root.getWorldPosition(here)
      const stand=plan!.stand,off=Math.hypot(here.x-stand.x,here.z-stand.z),speed=here.distanceTo(before)/dt
      before.copy(here)
      if(!held!.valid && phase!=='up' && phase!=='leave'){end('The seat has gone');if(phase as Phase==='idle')return}
      if(phase==='approach'){
        still=off<NEAR.arrive && speed<.02?still+dt:0
        if(still>.1)phase='turn'
      }
      if(phase==='turn'){
        if(off>NEAR.arrive+NEAR.push){end('Moved away from the seat');return}
        // Look level and far ahead, so the body squares up with the seat.
        v.set(stand.x-Math.sin(plan!.yaw)*8,here.y+1.5*rig.scale,stand.z-Math.cos(plan!.yaw)*8)
        actor.attend(actor.root.worldToLocal(v))
        const facing=wrap(actor.root.rotation.y+actor.state.yaw-plan!.yaw)
        if(Math.abs(facing)<.03 && !actor.state.turning && actor.state.stepping<0){
          plant();measure()
          phase='down';time=START;weight=0
        }
        return
      }
      if(phase==='leave'){if(off>NEAR.leave)free();return}
      if(phase==='approach')return
      // Carried off its spot while seated: the host has taken over, so stop posing.
      if(off>NEAR.arrive+NEAR.push){free();actor.attend(null);reason='Moved while seated';return}
      if(phase==='down'){time=Math.min(clip.seconds,time+dt);if(time===clip.seconds)phase='seated'}
      else if(phase==='up'){
        // Skip the settling, then rise by the same path.
        time=Math.max(START,time-dt*(time>SETTLED?3:RISE))
      }
      const leaving=phase==='up' && time<=START
      weight=Math.max(0,Math.min(1,weight+(leaving?-dt:dt)/FADE))
      if(leaving && weight===0){
        actor.attend(null)
        // Given up: free the seat once upright. Otherwise hold it until the resident has stepped away.
        if(reason!==null)free();else phase='leave'
        return
      }
      const w=ease(weight)
      pose(time,w,rest)
      const touch=ease((time-HANDS[0])/(HANDS[1]-HANDS[0]))*w
      if(touch>0)for(const j of [0,1])restHand(rig,hand![j]!,j,touch)
      hips.updateMatrixWorld(true)
    },
    release(){if(phase!=='idle'){free();actor.attend(null)}},
    get state(){return {phase,free:phase==='idle' || phase==='approach' || phase==='leave',seated:Math.max(0,Math.min(1,(time-START)/(SETTLED-START))),reason}},
  }
}
