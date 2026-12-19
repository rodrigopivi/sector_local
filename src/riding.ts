// Rider animation targets for the bicycle (ANIM_09). The vehicle core
// (VEH_01) owns crank angle, cadence, lean, steering and the standing and
// foot-down flags; this module turns them into body targets that the
// protagonist solves with two-bone IK. Everything here is plain numbers so
// it can be tested without a renderer.
//
// Frame: the bicycle's local frame, as in bicycleModel.ts. x right, y up,
// forward -Z, origin on the ground between the tyre contacts. The rider's
// root sits on that origin and carries the bicycle's yaw, pitch and roll, so
// pedals, saddle and grips keep fixed coordinates here while the bicycle
// leans. Ground points, which do not lean, are rotated into this frame.
import { RIG } from './vehicles/bicycleModel'
import type { VehicleState } from './vehicles/types'

export type V3=[number,number,number]
/** Left leg or arm first (x < 0), as the protagonist builds its limbs. */
export type Pair<T>=[T,T]

/** Protagonist proportions the rider needs, in metres. */
export const BODY={
  /** Hip joints either side of the pelvis joint. */
  hipX:.081,
  thigh:.438,
  shin:.432,
  /** From the ankle joint to the sole under the ball of the foot. */
  ball:[0,-.099,-.11] as V3,
  /** Sole under the ankle: height of the ankle joint over flat ground. */
  ankle:.099,
  /** Chest joint above the pelvis, and the shoulders on the chest. */
  chest:.035,
  shoulder:[.189,.408,0] as V3,
  upperArm:.303,
  /** From the elbow joint to the middle of the closed hand. */
  forearm:.335,
  /** Pelvis height while standing. */
  stand:.93,
}

/** Clip lengths and rates, seconds. */
export const TIMING={mount:.8,dismount:.8,
  /** Straddling to seated, or back, as the bicycle starts or stops. */
  settle:.35,
  /** Standing on the pedals, in and out: slow enough to read as a shift of weight, not a hop. */
  stand:.5}

export interface FootTarget{
  /** Ankle joint, in the bicycle frame. */
  ankle:V3
  /** Foot pitch in the bicycle frame; negative points the toe down. */
  pitch:number
  /** Direction the knee bends toward. */
  pole:V3
}
export interface HandTarget{
  /** Middle of the closed hand. */
  at:V3
  /** 0 leaves the arm to the walking pose, 1 puts the hand on target. */
  weight:number
  /** Direction the elbow bends toward. */
  pole:V3
}
export interface RiderPose{
  /** Bicycle roll to draw, with the rider's own tilt at a stop. Positive is right. */
  roll:number
  /** Nose-up pitch, passed through from the vehicle. */
  pitch:number
  /** Pelvis joint in the bicycle frame, with its pitch and roll. */
  hips:V3,hipsPitch:number,hipsRoll:number
  /** Chest rotation: forward lean is negative pitch. */
  chest:V3
  head:V3
  feet:Pair<FootTarget>
  hands:Pair<HandTarget>
}

export type RidePhase='off'|'mounting'|'riding'|'dismounting'

const BB=RIG.bottomBracket,SADDLE_TOP=.984,SADDLE_Z=.31
const tau=Math.PI*2
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const mixV=(a:V3,b:V3,t:number):V3=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
/** Ease toward a value at a fixed rate, so it arrives exactly. */
const toward=(v:number,target:number,step:number)=>v<target?Math.min(target,v+step):Math.max(target,v-step)

/** Rotate p about a unit axis through a pivot (Rodrigues). */
function rotate(p:V3,axis:V3,angle:number,pivot:V3):V3{
  const v:V3=[p[0]-pivot[0],p[1]-pivot[1],p[2]-pivot[2]]
  const c=Math.cos(angle),s=Math.sin(angle),[kx,ky,kz]=axis
  const d=kx*v[0]+ky*v[1]+kz*v[2]
  const cx=ky*v[2]-kz*v[1],cy=kz*v[0]-kx*v[2],cz=kx*v[1]-ky*v[0]
  return [pivot[0]+v[0]*c+cx*s+kx*d*(1-c),pivot[1]+v[1]*c+cy*s+ky*d*(1-c),pivot[2]+v[2]*c+cz*s+kz*d*(1-c)]
}

/** Grip centre for one side (-1 left, 1 right) at a steering angle, as bicycleModel poses the bars. */
export function grip(side:-1|1,steer:number):V3{
  return rotate(RIG.grips[side<0?0:1] as V3,RIG.head.axis as V3,-steer,RIG.head.origin as V3)
}

/**
 * Pedal spindle for one side at a crank angle, as bicycleModel poses it.
 * The right pedal is at the bottom at crank 0; pedalling increases crank.
 */
export function pedal(side:-1|1,crank:number):V3{
  // bicycleModel turns the crank by Rx(-crank): the top pedal goes forward (-Z).
  const r=side>0?-RIG.crank:RIG.crank
  return [side*RIG.pedalX,BB[1]+r*Math.cos(crank),BB[2]-r*Math.sin(crank)]
}
/** Angle from the top of the stroke, increasing forward, for one side. */
function stroke(side:-1|1,crank:number){
  return ((side>0?crank+Math.PI:crank)%tau+tau)%tau
}
/** Top of the pedal platform. */
const PLATFORM=.011

/** Ankle joint for a sole contact point under the ball and a foot pitch. */
export function ankleFor(ball:V3,pitch:number):V3{
  const [,by,bz]=BODY.ball,c=Math.cos(pitch),s=Math.sin(pitch)
  // Rx(pitch) applied to the ball offset, subtracted from the contact.
  return [ball[0]-BODY.ball[0],ball[1]-(by*c-bz*s),ball[2]-(by*s+bz*c)]
}
/** Sole contact under the ball for an ankle and pitch: the inverse of ankleFor. */
export function ballFor(ankle:V3,pitch:number):V3{
  const [,by,bz]=BODY.ball,c=Math.cos(pitch),s=Math.sin(pitch)
  return [ankle[0]+BODY.ball[0],ankle[1]+by*c-bz*s,ankle[2]+by*s+bz*c]
}

/**
 * Ankling through the stroke: the heel drops a little over the top and the
 * front, and the toe points down through the bottom and the back.
 */
function ankling(phase:number){
  return -(.2+.13*Math.cos(phase-3.9))
}
/**
 * Foot on its pedal. The bars are swept back, so the grip on the side the
 * bars turn toward swings back over the knee: that knee tucks in under it,
 * toward the top tube.
 */
function pedalFoot(side:-1|1,crank:number,steer=0):FootTarget{
  const p=pedal(side,crank),pitch=ankling(stroke(side,crank))
  const open=.18-.45*Math.max(0,side*steer)
  return {ankle:ankleFor([p[0],p[1]+PLATFORM,p[2]],pitch),pitch,pole:[side*open,.1,-1]}
}

/**
 * Foot on its pedal while straddling the top tube at a stop: the pelvis is
 * forward of the saddle, so the knee folds down rather than toward the bars.
 */
function straddlePedalFoot(side:-1|1,crank:number,steer:number,weight=1):FootTarget{
  const f=pedalFoot(side,crank,steer)
  return {...f,pole:mixV(f.pole,[side*(.12-.12*Math.max(0,side*steer)),-.8,-.8],weight)}
}

const LEG=BODY.thigh+BODY.shin,ARM=BODY.upperArm+BODY.forearm
const len=(v:V3)=>Math.hypot(v[0],v[1],v[2])
const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]

/**
 * Seated pelvis: sit on the broad back of the saddle, low enough that the
 * leg keeps a slight bend (at most 96.5% of its length) at the bottom of the
 * stroke, as a fitted city bike would be set up.
 */
export const SEAT:V3=(()=>{
  let y=SADDLE_TOP+.095
  for(let i=0;i<72;i++){
    const crank=i*tau/72
    for(const side of [-1,1] as const){
      const a=pedalFoot(side,crank).ankle,hip:V3=[side*BODY.hipX,0,SADDLE_Z]
      const dx=a[0]-hip[0],dz=a[2]-hip[2],reach=(.965*LEG)**2-dx*dx-dz*dz
      y=Math.min(y,a[1]+Math.sqrt(reach))
    }
  }
  return [0,y,SADDLE_Z]
})()

/** Torso pitch that brings the shoulders to a comfortable reach of the grips. */
function torsoPitch(hips:V3,reach:number,steer=0){
  const target=reach*ARM
  const distance=(pitch:number)=>Math.max(...([-1,1] as const).map(s=>{
    const shoulder:V3=[hips[0]+s*BODY.shoulder[0],hips[1]+BODY.chest+BODY.shoulder[1]*Math.cos(pitch),hips[2]+BODY.shoulder[1]*Math.sin(pitch)]
    return len(sub(grip(s,steer),shoulder))
  }))
  // Leaning forward brings the shoulders toward the bars.
  let lo=-1.1,hi=0
  if(distance(hi)<=target)return 0
  for(let i=0;i<30;i++){
    const m=(lo+hi)/2
    if(distance(m)>target)hi=m
    else lo=m
  }
  return lo
}
const SEATED_PITCH=torsoPitch(SEAT,.9)

/**
 * Standing over the top tube with one foot on the ground at a stop. The
 * crotch clears a diamond frame's top tube; the pelvis is ahead of the saddle.
 */
const STRADDLE:V3=[0,.93,0]
const STRADDLE_PITCH=torsoPitch(STRADDLE,.86)
/** Out of the saddle: just ahead of its nose, over the cranks. */
const STANDING_Z=.1
/** Where the down foot meets the ground at a stop, from the centre line. */
export const FOOT_OUT=.29
/** The bicycle tilts this far toward the foot on the ground. */
export const STOP_TILT=.07
/** And further toward the rider while a leg swings over it. */
export const MOUNT_TILT=.35

/** Level ground point under the bicycle frame rolled by roll: rotate into the local frame. */
function fromLevel(p:V3,roll:number):V3{
  const c=Math.cos(roll),s=Math.sin(roll)
  return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]
}

/** A foot flat on the level ground, which the bicycle frame sees rolled. */
function standingFoot(x:number,z:number,roll:number,side:-1|1):FootTarget{
  return {ankle:fromLevel([x,BODY.ankle,z+.02],roll),pitch:0,pole:[side*.3,0,-1]}
}

/** Hands on the grips, the elbows down and a little out, not flared. */
function gripHands(steer:number,weight=1):Pair<HandTarget>{
  return ([-1,1] as const).map(s=>({at:grip(s,steer),weight,pole:[s*.4,-.8,.3] as V3})) as Pair<HandTarget>
}
/** Share of the torso lean taken at the hips; the rest curves the back. */
const HINGE=.42

/** Arm hanging at the side, for the start of the mount and the end of the dismount. */
const LOOSE:HandTarget={at:[0,0,0],weight:0,pole:[0,0,1]}

function blendFoot(a:FootTarget,b:FootTarget,t:number):FootTarget{
  return {ankle:mixV(a.ankle,b.ankle,t),pitch:mix(a.pitch,b.pitch,t),pole:mixV(a.pole,b.pole,t)}
}
function blendHand(a:HandTarget,b:HandTarget,t:number):HandTarget{
  if(!a.weight)return {...b,weight:b.weight*t}
  if(!b.weight)return {...a,weight:a.weight*(1-t)}
  return {at:mixV(a.at,b.at,t),weight:mix(a.weight,b.weight,t),pole:mixV(a.pole,b.pole,t)}
}

/** Piecewise smooth path through timed points. */
function path(points:[number,V3][],t:number):V3{
  if(t<=points[0]![0])return points[0]![1]
  for(let i=1;i<points.length;i++){
    const [t1,p1]=points[i]!,[t0,p0]=points[i-1]!
    if(t<=t1){
      // Catmull-Rom through the neighbours keeps the swing round.
      const u=(t-t0)/(t1-t0)
      const pm=points[i-2]?.[1]??p0,pn=points[i+1]?.[1]??p1
      return [0,1,2].map(k=>{
        const a=pm[k]!,b=p0[k]!,c=p1[k]!,d=pn[k]!
        return .5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u)
      }) as V3
    }
  }
  return points.at(-1)![1]
}

/**
 * Keep a standing foot on the ground under a raised pelvis: rise onto the
 * ball of the foot, then lower the pelvis if the leg still cannot reach.
 */
function onToes(hips:V3,foot:FootTarget,side:-1|1){
  const hip:V3=[hips[0]+side*BODY.hipX,hips[1],hips[2]]
  const limit=.975*LEG
  const ball=ballFor(foot.ankle,foot.pitch)
  let pitch=foot.pitch,ankle=foot.ankle
  for(let i=0;i<=14 && len(sub(ankle,hip))>limit;i++){
    pitch=foot.pitch-i*.05
    ankle=ankleFor(ball,pitch)
  }
  const d=sub(ankle,hip),flat=limit*limit-d[0]*d[0]-d[2]*d[2]
  const y=flat>0?Math.min(hips[1],ankle[1]+Math.sqrt(flat)):hips[1]
  return {hips:[hips[0],y,hips[2]] as V3,foot:{...foot,ankle,pitch}}
}

/**
 * Standing beside the bicycle at the mount point, on side `side`, facing
 * the way it points. Matches the protagonist's standing pose.
 */
export function besideOffset(clearance=.32){
  return .3+clearance+.08
}

/**
 * Mount clip at progress t (0 to 1), from standing beside the bicycle on
 * side `side` to straddling it with the outer foot down and the inner foot
 * on its pedal. The inner leg swings over the back, behind the saddle and
 * above the rack. Dismounting plays it backwards.
 */
export function mountPose(t:number,side:-1|1,state:Pick<VehicleState,'crank'|'steer'|'lean'|'pitch'>,offset=besideOffset()):RiderPose{
  // Tip the bicycle toward the rider while the leg goes over, as riders do:
  // it brings the saddle down within reach of the swing.
  const tilt=mix(MOUNT_TILT*smooth((t-.2)/.3),STOP_TILT,smooth((t-.9)/.1))
  const roll=state.lean+side*tilt
  const inner=-side as -1|1
  // Pelvis: step in toward the frame, rise as the leg swings, then centre
  // over the top tube.
  // Pelvis: step in beside the back of the saddle, rise onto the outer
  // foot while the leg swings, then come forward and centre over the top tube.
  let hips=path([[0,[side*offset,BODY.stand,0]],[.25,[side*.42,.95,.2]],[.45,[side*.27,1.08,.3]],
    [.6,[side*.26,1.12,.3]],[.7,[side*.25,1.12,.3]],[.8,[side*.12,1.16,.33]],[.88,[0,SEAT[1]+.01,SEAT[2]]],[.95,[0,1.04,.1]],[1,STRADDLE]],t)
  const lean=path([[0,[0,0,0]],[.25,[-.3,0,0]],[.55,[-.8,0,0]],[.75,[-.5,0,0]],[1,[STRADDLE_PITCH,0,0]]],t)[0]
  // Lean away from the swinging leg to lift it.
  const hipsRoll=-inner*.22*Math.sin(Math.PI*smooth((t-.3)/.5))
  // The outer foot steps in under the hip, holds, and shuffles out to its
  // place beside the frame once the leg is over.
  const outerAt=path([[0,[side*(offset+BODY.hipX),0,0]],[.12,[side*(offset+BODY.hipX),0,0]],[.3,[side*.4,0,.28]],
    [.7,[side*.4,0,.28]],[.84,[side*.31,0,.3]],[.9,[side*.31,0,.3]],[1,[side*FOOT_OUT,0,.02]]],t)
  const outerLift=.06*Math.max(Math.sin(Math.PI*clamp((t-.12)/.18,0,1)),Math.sin(Math.PI*clamp((t-.7)/.14,0,1)),Math.sin(Math.PI*clamp((t-.9)/.1,0,1)))
  const flat=standingFoot(outerAt[0],outerAt[2],roll,side)
  flat.ankle=[flat.ankle[0],flat.ankle[1]+outerLift,flat.ankle[2]]
  const stance=onToes(hips,flat,side)
  hips=stance.hips
  const outer=stance.foot
  // The inner foot steps behind the pedal, then a nearly straight leg sweeps
  // high behind the saddle and the rack, as riders do, and comes down
  // outside the far grip onto its pedal.
  const target=straddlePedalFoot(inner,state.crank,state.steer)
  const swing=path([[0,[side*(offset-BODY.hipX),BODY.ankle,.02]],[.12,[side*(offset-BODY.hipX),BODY.ankle,.02]],
    [.3,[side*.3,BODY.ankle,.45]],[.42,[side*.3,.6,.85]],[.52,[side*.15,1.2,1.0]],[.6,[0,1.28,1.0]],
    [.68,[inner*.22,1.25,.9]],[.77,[inner*.45,1.05,.55]],[.86,[inner*.45,.78,.15]],[.94,[inner*.34,Math.min(target.ankle[1]+.04,.5),target.ankle[2]+.06]],[1,target.ankle]],t)
  // Keep the swinging leg long and high while it passes the saddle: reach
  // the foot out along the line from the hip to almost the leg's length.
  const straight=Math.sin(Math.PI*clamp((t-.4)/.38,0,1))
  if(straight>0){
    const hip:V3=[hips[0]+inner*BODY.hipX,hips[1],hips[2]],d=sub(swing,hip),l=len(d)
    const want=mix(l,Math.max(l,.95*LEG),straight)
    for(let k=0;k<3;k++)swing[k]=hip[k]!+d[k]!*want/l
  }
  const swinging=smooth((t-.28)/.1)*(1-smooth((t-.9)/.1))
  // The knee hangs low while the leg sweeps back, opens outward over the
  // far side, then comes forward under the grip.
  const sweep=mixV(mixV([inner*.25,-1,.3],[inner*1,.15,.1],smooth((t-.6)/.12)),[inner*1,-.5,-.2],smooth((t-.82)/.08))
  const innerFoot:FootTarget={ankle:swing,pitch:mix(t>.5?target.pitch:0,-.35,swinging),
    pole:mixV(t>.5?target.pole:[inner*.3,0,-1],sweep,swinging)}
  // Both hands reach the grips while the pelvis steps in.
  const grips=gripHands(state.steer)
  const near=side<0?0:1,far=1-near
  const hands=[LOOSE,LOOSE] as Pair<HandTarget>
  hands[near]=blendHand(LOOSE,grips[near]!,smooth(t/.25))
  // The far hand takes the middle of the bars over the stem first, clear of
  // the saddle, and moves out to its grip once the leg is over.
  const middle:HandTarget={at:mixV(grip(-side as -1|1,state.steer),grip(side,state.steer),.38),weight:1,pole:[-side*.2,-.5,.6]}
  hands[far]=blendHand(blendHand(LOOSE,middle,smooth((t-.15)/.25)),grips[far]!,smooth((t-.75)/.15))
  const feet=[outer,innerFoot] as FootTarget[]
  if(side>0)feet.reverse()
  return {roll,pitch:state.pitch,hips,hipsPitch:lean*.3,hipsRoll,
    chest:[lean*.7,side*.25*Math.sin(Math.PI*smooth(t/.6)),-hipsRoll*.6],head:[-lean*.75,-side*.2*Math.sin(Math.PI*t),hipsRoll*.4],
    feet:feet as Pair<FootTarget>,hands}
}

export interface RiderInput{
  state:Readonly<VehicleState>
  /** Prefers reduced motion: no bobbing, rocking, vibration or look into turns. */
  reduced:boolean
}

export function createRider(){
  let phase:RidePhase='off',clip=0,side:-1|1=-1,offset=besideOffset()
  // Seated weight: 0 straddling with a foot down, 1 on the saddle.
  let seated=0,standing=0,look=0,lastBump=0
  // Body response to speeding up and braking, and to pedalling effort.
  let surge=0,effort=0,lastSpeed=NaN,soak=0
  /** Side of the foot on the ground while straddling. */
  let down:-1|1=-1
  function mount(from:-1|1,clearance?:number){
    phase='mounting'
    clip=0
    side=down=from
    offset=besideOffset(clearance)
    seated=standing=look=surge=effort=soak=0
    lastSpeed=NaN
  }
  /** Start the dismount toward the side of the foot on the ground. Only from a stop. */
  function dismount(){
    if(phase!=='riding' || seated>0)return false
    phase='dismounting'
    clip=1
    side=down
    return true
  }
  function cancel(){phase='off';clip=0;seated=standing=look=surge=effort=soak=0;lastSpeed=NaN}
  function ride(dt:number,state:Readonly<VehicleState>,reduced:boolean):RiderPose{
    // Sit once moving off, or pedalling; put a foot down when stopping, and
    // while walking the bicycle backwards with the brake held.
    const moving=state.speed>.35 || state.cadence>0 && state.speed>.1
    const was=seated
    seated=toward(seated,moving?1:0,dt/TIMING.settle)
    // Choose the lower pedal's side for the foot that goes down.
    if(was===1 && seated<1)down=pedal(-1,state.crank)[1]<pedal(1,state.crank)[1]?-1:1
    standing=toward(standing,state.standing && seated===1?1:0,dt/TIMING.stand)
    const sit=smooth(seated),up=smooth(standing)
    // Head looks into turns, with the steering.
    const lookTarget=reduced?0:clamp(state.bars*1.1+state.lean*.4,-.5,.5)
    look=reduced?0:look+(lookTarget-look)*(1-Math.exp(-dt*6))
    // Rocking the bicycle under a standing rider follows the strokes.
    const rock=reduced?0:.045*up*Math.sin(state.crank)
    const roll=state.lean+down*STOP_TILT*(1-sit)+rock
    // Pelvis: rise from the straddle, slide back onto the saddle.
    const rise=smooth(sit*2),back=smooth(sit*2-1)
    let hips:V3=[0,mix(STRADDLE[1],SEAT[1],rise)+.02*Math.sin(Math.PI*back),mix(STRADDLE[2],SEAT[2],back)]
    const feet=([-1,1] as const).map(s=>{
      const onPedal=straddlePedalFoot(s,state.crank,state.bars,1-sit)
      if(s!==down)return onPedal
      return blendFoot(standingFoot(down*FOOT_OUT,.02,roll,down),onPedal,sit)
    }) as Pair<FootTarget>
    if(up){
      // Out of the saddle: over the cranks, at one steady height that lets
      // either leg reach the bottom of the stroke nearly straight. Following
      // the lower pedal instead bobbed the pelvis every stroke (VEH_03).
      let y=Infinity
      for(let k=0;k<12;k++)for(const s of [-1,1] as const){
        const f=straddlePedalFoot(s,state.crank+k*Math.PI/6,state.bars,1-sit)
        const dx=f.ankle[0]-s*BODY.hipX,dz=f.ankle[2]-STANDING_Z
        y=Math.min(y,f.ankle[1]+Math.sqrt((.95*LEG)**2-dx*dx-dz*dz))
      }
      // The pelvis drifts toward the weighted pedal.
      const sway=reduced?0:-.015*Math.sin(state.crank)
      hips=mixV(hips,[sway,Math.max(y,SADDLE_TOP+.08),STANDING_Z],up)
    }
    const bump=reduced?0:state.bump*sit*(1-up)
    // Pedalling effort, 0 coasting to 1 at a hard cadence, and the rider's
    // response to acceleration: lean in to speed up, sit back to brake.
    const a=dt>0 && Number.isFinite(lastSpeed)?(state.speed-lastSpeed)/dt:0
    lastSpeed=state.speed
    const ease=1-Math.exp(-dt*4)
    // Effort is what the rider puts in: little to hold a speed, most while
    // speeding up. A fast steady spin alone does not rock the body.
    const push=clamp(.3*state.cadence/85+.7*clamp(a/2,0,1)*clamp(state.cadence/25,0,1),0,1)
    effort+=((reduced?0:push*sit)-effort)*ease
    surge+=((reduced?0:clamp(a/1.5,-1,1)*sit*(1-up))-surge)*ease
    // Braking sits the rider up against the bars. The pelvis stays put: it
    // is already at the back of the saddle.
    const brace=Math.max(0,-surge)
    // The saddle and the rider's legs soak up the fine texture: the pelvis
    // follows the surface ripple through a low-pass, so fast riding on
    // cobbles does not jitter (VEH_03).
    soak+=(bump-soak)*(1-Math.exp(-dt*10))
    hips=[hips[0],hips[1]+soak*.5,hips[2]]
    lastBump=soak
    // Out of the saddle the rider folds over the bars, elbows bent.
    const lean=mix(mix(STRADDLE_PITCH,SEATED_PITCH,sit),Math.min(torsoPitch(hips,.84),SEATED_PITCH-.08),up)
      -.08*Math.max(0,surge)+.1*brace-.03*effort*(1-up)
    // Seated pedalling: the pelvis rolls a little toward the leg pushing
    // down (the left on the first half-turn), the chest counters it to keep
    // the shoulders level, and the shoulders turn with the pull on the bars.
    // Out of the saddle the shoulders swing further over the rocking bicycle.
    const stroke=Math.sin(state.crank)
    const pelvis=.03*effort*(1-up)*stroke
    const twist=(.03*effort*(1-up)+(reduced?0:.06*up))*stroke
    const chestRoll=-pelvis*.75-rock*.6
    // The body leans with the bicycle; the head stays a little more level.
    return {roll,pitch:state.pitch,hips,hipsPitch:lean*HINGE,hipsRoll:pelvis,
      chest:[lean*(1-HINGE),look*.15+twist,chestRoll],head:[-lean*.8,look-twist*.8,roll*.35-pelvis-chestRoll],feet,hands:gripHands(state.bars)}
  }
  function update(dt:number,{state,reduced}:RiderInput):RiderPose|null{
    if(phase==='off')return null
    if(phase==='mounting'){
      clip=Math.min(1,clip+dt/TIMING.mount)
      const pose=mountPose(clip,side,{...state,steer:state.bars},offset)
      if(clip>=1){phase='riding';seated=0;down=side}
      return pose
    }
    if(phase==='dismounting'){
      clip=Math.max(0,clip-dt/TIMING.dismount)
      const pose=mountPose(clip,side,{...state,steer:state.bars},offset)
      if(clip<=0)phase='off'
      return pose
    }
    return ride(dt,state,reduced)
  }
  return {mount,dismount,cancel,update,
    get phase(){return phase},
    /** Side of the foot on the ground, and where the rider stands after dismounting. */
    get side(){return phase==='riding'?down:side},
    /** 0 straddling at a stop, 1 seated. */
    get seated(){return seated},
    get standing(){return standing},
    get bump(){return lastBump},
    /** Clip progress, 0 to 1, while mounting or dismounting. */
    get progress(){return phase==='mounting'||phase==='dismounting'?clip:phase==='riding'?1:0},
  }
}
export type Rider=ReturnType<typeof createRider>

/**
 * Pushing the bicycle on foot: the walker keeps to one side of the frame,
 * the outer hand on the near grip and the inner hand on the saddle. Returns where
 * the walker's root stands in the bicycle frame, and hand targets in the
 * walker's frame (which faces the same way).
 */
export function pushHold(side:-1|1,steer=0){
  const at:V3=[side*.42,0,.06]
  const near=grip(side,steer),saddle:V3=[side*.05,SADDLE_TOP+.03,.36]
  const local=(p:V3):V3=>[p[0]-at[0],p[1],p[2]-at[2]]
  const hands=[LOOSE,LOOSE] as Pair<HandTarget>
  // The hand nearest the bicycle takes the saddle; the outer hand the grip.
  hands[side<0?0:1]={at:local(near),weight:1,pole:[side*.6,-.4,.6]}
  hands[side<0?1:0]={at:local(saddle),weight:1,pole:[-side*.4,-.5,.5]}
  return {at,hands}
}
