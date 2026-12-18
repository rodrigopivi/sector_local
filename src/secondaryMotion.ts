// Secondary motion for the protagonist (ANIM_07). Long hair and the hood's
// drawcords lag behind the body: each is a damped spring whose rest angle
// leans against the body's acceleration and turn. Angles are limited so the
// hair stays clear of the hood and the cords never swing into the chest.

/**
 * Hair pivots at the crown; drawcords at their hood eyelets. Radians.
 * The locks are rigid and already rest on the hood, so they may trail back
 * only slightly; forward and sideways swings have more room. Each corner
 * keeps hair inside the hood within 7 % of rest (secondaryMotion test).
 */
export const LIMITS={
  hair:{pitch:[-.1,.015],roll:[-.03,.07]},
  cord:{pitch:[0,.6],roll:[-.4,.4]},
} as const

type Range=readonly [number,number]
const clamp=(v:number,[a,b]:Range)=>Math.max(a,Math.min(b,v))

/** One damped angular spring: natural frequency w (rad/s) and damping ratio z. */
function spring(w:number,z:number,range:Range){
  let angle=0,rate=0
  return {
    get angle(){return angle},
    get rate(){return rate},
    /** scale narrows the range; reduced motion also damps nearly critically. */
    step(dt:number,target:number,scale=1){
      const damping=scale<1?Math.max(z,.9):z
      // Semi-implicit Euler in substeps of at most 1/240 s stays stable at
      // the stiffest frequency used here and at any frame rate.
      const n=Math.max(1,Math.ceil(dt*240)),h=dt/n,goal=clamp(target,[range[0]*scale,range[1]*scale])
      for(let i=0;i<n;i++){
        rate+=(-w*w*(angle-goal)-2*damping*w*rate)*h
        angle+=rate*h
        // Hold the limit softly instead of bouncing off it.
        if(angle<range[0]){angle=range[0];rate=Math.max(0,rate)}
        if(angle>range[1]){angle=range[1];rate=Math.min(0,rate)}
      }
    },
    reset(){angle=rate=0},
  }
}

export interface SwayPose{hair:{pitch:number,roll:number},cord:{pitch:number,roll:number}}

/**
 * Feed the root position and heading each frame after movement resolves.
 * Accelerations are taken in the body frame: forward is −Z, right is +X.
 */
export function createSway(){
  // Hair rings slowly and settles within about a second; cords swing faster.
  const hair={pitch:spring(9,.32,LIMITS.hair.pitch),roll:spring(9,.32,LIMITS.hair.roll)}
  const cord={pitch:spring(11,.22,LIMITS.cord.pitch),roll:spring(11,.22,LIMITS.cord.roll)}
  let last:{x:number,y:number,z:number}|undefined,velocity={x:0,y:0,z:0},yawLast:number|undefined,accel={f:0,s:0,v:0,turn:0}
  function update(dt:number,p:{x:number,y:number,z:number},yaw:number,reduced:boolean,air:boolean):SwayPose{
    if(dt>0){
      const h=Math.min(dt,.1)
      const v=last?{x:(p.x-last.x)/h,y:(p.y-last.y)/h,z:(p.z-last.z)/h}:{x:0,y:0,z:0}
      // A teleport, respawn or one-frame snap over a curb is not motion.
      const jump=Math.hypot(v.x,v.z)>12 || Math.abs(v.y)>8
      const a=jump?{x:0,y:0,z:0}:{x:(v.x-velocity.x)/h,y:(v.y-velocity.y)/h,z:(v.z-velocity.z)/h}
      velocity=jump?{x:0,y:0,z:0}:v
      last={...p}
      const cy=Math.cos(yaw),sy=Math.sin(yaw)
      // Forward is (−sin yaw, −cos yaw); right is (cos yaw, −sin yaw).
      const f=-sy*a.x-cy*a.z,s=cy*a.x-sy*a.z
      let turn=0
      if(yawLast!==undefined){
        const d=Math.atan2(Math.sin(yaw-yawLast),Math.cos(yaw-yawLast))
        turn=Math.abs(d)<1?d/h:0
      }
      yawLast=yaw
      // Smooth over ~60 ms so single-frame spikes never kick the springs.
      const k=1-Math.exp(-h/.06)
      accel={f:accel.f+(f-accel.f)*k,s:accel.s+(s-accel.s)*k,v:accel.v+(a.y-accel.v)*k,turn:accel.turn+(turn-accel.turn)*k}
    }
    const gain=reduced?.25:1
    // Speeding up leaves the hair behind (tips back, +pitch); braking throws
    // it forward. A turn swings it outward. Landing (upward acceleration)
    // drops the tips; a rise in the air lifts them.
    const hp=gain*(.018*accel.f-.004*accel.v)
    const hr=gain*(.012*accel.s-.03*accel.turn)
    // Cords hang in front of the chest. Braking or a landing swings them
    // away from the body; they never pass behind their eyelet.
    const cp=gain*(-.03*accel.f-.01*accel.v)
    const cr=gain*(.025*accel.s-.06*accel.turn)
    const step=Math.max(0,Math.min(dt,.1))
    // Reduced motion also narrows each swing to about a third of its range.
    const scale=reduced?.35:1
    if(step){
      hair.pitch.step(step,hp,scale);hair.roll.step(step,hr,scale)
      cord.pitch.step(step,cp,scale);cord.roll.step(step,cr,scale)
    }
    void air
    return {hair:{pitch:hair.pitch.angle,roll:hair.roll.angle},cord:{pitch:cord.pitch.angle,roll:cord.roll.angle}}
  }
  return {
    update,
    /** True while any spring is still visibly moving. */
    get active(){
      // Below 0.003 rad and 0.02 rad/s the tips move less than a millimetre.
      return [hair.pitch,hair.roll,cord.pitch,cord.roll].some(s=>Math.abs(s.rate)>.02 || Math.abs(s.angle)>.003)
        || Math.abs(accel.f)+Math.abs(accel.s)+Math.abs(accel.v)+Math.abs(accel.turn)>.1
    },
    reset(){
      for(const s of [hair.pitch,hair.roll,cord.pitch,cord.roll])s.reset()
      last=undefined;yawLast=undefined;velocity={x:0,y:0,z:0};accel={f:0,s:0,v:0,turn:0}
    },
  }
}
