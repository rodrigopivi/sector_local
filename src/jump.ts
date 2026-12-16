// Pose only. Traversal owns takeoff, gravity and the contact frame.
type Limb={side:number,z:number,lift:number,pitch:number,arm:number,elbow:number}
type Pose={height:number,lean:number,twist:number,roll:number,spread:number,feet:Limb[]}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function ease(value:number){
  const t=Math.max(0,Math.min(1,value))
  return t*t*(3-2*t)
}

export function jumpMotion(body:Pose){
  const source={...body,feet:body.feet.map(f=>({...f}))}
  let flying=false,time=0,impact=0,descent=0
  function reset(){
    flying=false
    time=impact=descent=0
  }
  function update(dt:number,air:boolean,vertical:number){
    if(air!==flying){
      // Capture the outgoing pose once, including a partly recovered jump.
      source.height=body.height
      source.lean=body.lean
      source.twist=body.twist
      source.roll=body.roll
      source.spread=body.spread
      for(const [i,f] of body.feet.entries())Object.assign(source.feet[i]!,f)
      flying=air
      time=0
      impact=air?0:ease(descent/4.4)
      descent=0
    }
    time+=Math.min(dt,.15)
    if(air)descent=Math.max(0,-vertical)
  }
  function apply(pace:number,reduced:boolean){
    if(!flying && !impact)return
    const accent=reduced? .28:1
    const run=ease(pace/6.4)
    if(flying){
      const blend=ease(time/.18)
      const tuck=1-ease((descent-.5)/3.5)
      const rise=ease(time/.3)*tuck
      const balance=accent*blend
      body.height=mix(source.height,.93-.078*run-.044*rise,blend)
      body.lean=mix(source.lean,-.17*run-accent*(.06+.13*rise),blend)
      body.twist=mix(source.twist,.12*run*accent,blend)
      body.roll=source.roll*(1-blend)
      body.spread=mix(source.spread,.12,blend)+balance*(.12+.18*tuck)
      for(const [i,f] of body.feet.entries()){
        const start=source.feet[i]!,front=f.side<0
        const reach=front?-.063-.235*run:.063+.14*run
        f.z=mix(start.z,reach+(front?-.075:.095)*rise,blend)
        f.lift=mix(start.lift,(front? .17+.12*run:.105+.06*run)*rise,blend)
        f.pitch=mix(start.pitch,(front?-.18:-.58)*rise,blend)
        f.arm=mix(start.arm,.15+accent*(.32*tuck+f.side*(.12+.51*run)),blend)
        f.elbow=mix(start.elbow,.48+.39*run+.25*rise,blend)
      }
      return
    }
    // Plant on contact. Bend over the planted feet, then release into
    // the live stride rather than holding or replaying the launch pose.
    const recover=ease(time/.24)
    const load=ease(time/.09)*(1-ease((time-.09)/.22))*impact*accent
    body.height=mix(source.height,body.height,recover)-load*(.115-.055*run)
    body.lean=mix(source.lean,body.lean,recover)-load*.21
    body.twist=mix(source.twist,body.twist,recover)
    body.roll=mix(source.roll,body.roll,recover)
    body.spread=mix(source.spread,body.spread,recover)+load*.075
    for(const [i,f] of body.feet.entries()){
      const start=source.feet[i]!
      f.arm=mix(start.arm,f.arm,recover)-load*.32
      f.elbow=mix(start.elbow,f.elbow,recover)
    }
    if(time>=.31)impact=0
  }
  return {update,apply,reset,get active(){return flying || impact>0}}
}
