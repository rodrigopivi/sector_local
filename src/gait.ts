import { jumpMotion } from './jump'
// A cycle starts at front contact. Stride is metres per full cycle.
// Upper-arm and elbow cues sampled from CMU 02_01 and 02_03, in degrees.
// See tasks/evidence/ANIM_02/reference.py for the samples and provenance.
const walkArm=[-44,-48,-37,-21,-10,-16,-25,-38]
const jogArm=[-62,-24,0,-12,-32,-52,-69,-78]
const walkElbow=[18,13,18,33,51,54,37,20]
const jogElbow=[85,93,105,112,104,85,74,77]
const tau=2*Math.PI
const radians=Math.PI/180
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
function smooth(x:number){
  const t=clamp(x)
  return t*t*(3-2*t)
}

// Periodic cubic interpolation retains velocity across the loop seam.
function cycle(keys:number[],phase:number){
  const n=keys.length,p=phase*n,i=Math.floor(p),t=p-i
  const a=keys[(i+n-1)%n]!,b=keys[i%n]!,c=keys[(i+1)%n]!,d=keys[(i+2)%n]!
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}

// land, ahead and swing describe the step for foot placement (ANIM_06):
// the body Z where a moving foot will touch down, the metres the body still
// travels before that contact, and progress through the swing from 0 at
// lift-off to 1 at contact. A planted foot reports swing and ahead 0.
function foot(side:number){
  return {side,z:side*.063,lift:0,pitch:0,contact:side<0,release:.7,from:side*.063,stopZ:0,stopLift:0,delay:0,arm:-.16,elbow:.31,land:side*.063,ahead:0,swing:0}
}

export function createGait(){
  const feet=[foot(-1),foot(1)]
  const body={height:.96,lean:0,twist:.065,roll:.018,spread:.104,feet}
  const jump=jumpMotion(body)
  let phase=.2,weight=0,pace=0,wasAir=false,stopped=1
  function reset(){
    jump.reset()
    phase=.2
    weight=pace=0
    stopped=1
    wasAir=false
    for(const f of feet)Object.assign(f,foot(f.side))
  }
  function update(dt:number,speed:number,air:boolean,reduced:boolean,vertical=0){
    jump.update(dt,air,vertical)
    if(!air && speed && (wasAir || stopped>0)){
      phase=wasAir ? .04:.2
      for(const f of feet){
        f.contact=f.side<0
        if(wasAir)f.z=f.side<0?Math.min(-.063,f.z):Math.max(.063,f.z)
        f.from=f.z
        f.release=phase+.5
      }
    }
    if(!speed && !air && !stopped){
      // Recover the elevated foot first, then bring the support foot in.
      // Lift the shoe during the correction rather than dragging its sole.
      const first=feet[0]!.lift>feet[1]!.lift?feet[0]:feet[1]
      for(const f of feet){
        // Both shoes arrive at ground contact together after a standing jump.
        f.delay=wasAir || f===first ? 0 : .15
        f.stopZ=wasAir ? f.side*.063 : f.z
        f.stopLift=wasAir ? 0 : f.lift
      }
    }
    stopped=speed || air ? 0 : stopped+dt
    wasAir=air
    const distance=speed*Math.min(dt,.15)
    pace=mix(pace,speed,1-Math.exp(-dt*16))
    weight=mix(weight,speed>0?1:0,1-Math.exp(-dt*17))
    if(stopped>.4 && weight<.001 && weight>0)reset()
    const jog=smooth((pace-1.9)/1.7),run=smooth((pace-3.6)/2.8)
    const stride=mix(mix(.46+1.06*clamp(pace/1.9),2.35,jog),3.25,run)
    const stance=mix(mix(.50,.36,jog),.25,run)
    const reach=stride*stance*.5
    const step=air?0:distance/stride
    phase=(phase+step)%1
    const effort=weight*(.35+.65*clamp(pace/1.9))
    const rest=air?0:1-weight
    // At walking speed the ankles are farthest apart at handoff.
    // Centre the low point there so neither knee has to snap straight.
    const walkDrop=.079+(reduced ? .009 : .009*Math.cos(2*tau*phase))
    const jogDrop=.105+.018*run+(reduced ? 0 : .031*Math.cos(2*tau*(phase-.06)))
    body.height=.96-effort*mix(walkDrop,jogDrop,jog)
    body.lean=-effort*(.055+.093*jog+.12*run)
    body.twist=rest*.065+effort*Math.cos(tau*(phase-.035))*(.105+.043*jog)
    body.roll=rest*.018+(reduced?0:effort*.023*Math.sin(tau*phase))
    body.spread=.104
    for(const f of feet){
      if(air)continue
      const s=f.side,t=(phase+(s>0 ? .5 : 0))%1
      // Remove the capture skeleton's shoulder rest angle, then fit arm
      // range and elbow flexion to clear the pack and hoodie.
      const shoulder=mix(cycle(walkArm,t)+29,cycle(jogArm,t)+39,jog)
      f.arm=-.16+effort*(shoulder*radians*(1+.16*run)-.13*jog)
      f.elbow=mix(.31,radians*mix(cycle(walkElbow,t),cycle(jogElbow,t)*.86,jog),effort)
      if(!speed){
        const u=clamp((stopped-f.delay)/.16)
        const offset=f.stopZ-s*.063
        f.z=s*.063+offset*(1-smooth(u))
        f.lift=u===1 ? 0 : f.stopLift*(1-smooth(u))+Math.min(.052,Math.abs(offset)*.22)*Math.sin(Math.PI*u)
        f.pitch=-.7*f.lift
        f.land=s*.063
        f.ahead=0
        f.swing=u>0 && u<1 && (offset || f.stopLift) ? u : 0
      }else{
        if(t<step){
          f.contact=true
          f.z=-reach+t*stride
        }else if(f.contact)f.z+=distance
        if(f.contact && (t>=stance || f.z>=.425)){
          f.contact=false
          // Resolve toe-off inside the frame. Otherwise a fast runner
          // can overshoot the leg length by an entire display interval.
          const excess=Math.min(distance,Math.max(0,f.z-.425,(t-stance)*stride))
          f.release=Math.max(0,t-excess/stride)
          f.from=f.z-excess
        }
        f.land=-reach
        if(f.contact){
          f.lift=f.pitch=0
          f.swing=f.ahead=0
        }else{
          // Swing from the actual toe-off point. Match ground velocity
          // at both ends instead of re-scaling a planted leg every frame.
          const u=clamp((t-f.release)/(1-f.release))
          const arc=Math.sin(Math.PI*u)
          const tangent=stride*(1-f.release)*u*(1-u)*(1-2*u)
          f.z=mix(f.from,-reach,smooth(u))+tangent/(1+5*arc)
          f.lift=effort*(.105+.128*jog+.081*run)*arc**1.5*(1+.32*Math.cos(Math.PI*u))
          f.pitch=f.lift*(1.2-4.4*(1-u))
          f.swing=u
          f.ahead=(1-u)*(1-f.release)*stride
        }
      }
    }
    jump.apply(pace,reduced)
    for(const f of feet){
      // Both knees must be able to reach their ankle targets, even on
      // the last frame of stance or when accelerating into a longer step.
      body.height=Math.min(body.height,.099+f.lift+Math.sqrt(Math.max(0,.869**2-f.z**2)))
    }
    return body
  }
  return {update,reset,get active(){return jump.active || weight>0 || stopped<.32}}
}
