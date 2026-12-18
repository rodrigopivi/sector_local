// Standing idle (ANIM_05): breathing, gaze, weight shifts and loose arms.
// Everything advances from dt alone, so a fixed frame sequence always gives
// the same pose, and zero time freezes it. Draws come from a seeded
// generator. Events start at irregular times and run on separate clocks,
// so the motion never settles into a short repeating loop.

export type IdleArm={swing:number,spread:number,elbow:number}
export type IdlePose={
  // Fade from 0 while moving or under reduced motion to 1 at rest.
  amount:number,
  // Breath from 0 (exhaled) to 1 (inhaled), already scaled by depth.
  breath:number,
  // Chest pitch, yaw and roll offsets in radians.
  chest:[number,number,number],
  // Shoulder rise in metres.
  shoulder:number,
  // Head pitch, yaw and roll offsets in radians, relative to the chest.
  head:[number,number,number],
  // Pelvis shift toward the loaded leg in metres (+x loads the right leg)
  // and the matching roll that raises the loaded hip.
  shift:number,
  roll:number,
  arms:[IdleArm,IdleArm],
  // True when the pose moved enough since the last report to refresh shadows.
  changed:boolean,
}

const tau=2*Math.PI
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
// Quintic ease keeps velocity and acceleration continuous at both ends.
const ease=(x:number)=>{
  const t=clamp(x)
  return t*t*t*(t*(6*t-15)+10)
}

function generator(seed:number){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6d2b79f5)>>>0
    let t=Math.imul(a^(a>>>15),a|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

// A move between two values over a duration, followed by a hold.
type Segment={from:number,to:number,time:number,move:number,hold:number}
function segment(value:number,to:number,move:number,hold:number):Segment{
  return {from:value,to,time:0,move,hold}
}
function level(s:Segment){
  return mix(s.from,s.to,ease(s.time/s.move))
}

// Critically damped spring. Head turns accelerate and settle like a
// deliberate glance instead of easing linearly or overshooting.
function spring(state:{x:number,v:number},target:number,omega:number,dt:number){
  const x=state.x-target,e=Math.exp(-omega*dt),k=(state.v+omega*x)*dt
  state.x=target+(x+k)*e
  state.v=(state.v-omega*k)*e
}

export function createIdle(seed=0x5eed){
  let random=generator(seed)
  const range=(a:number,b:number)=>mix(a,b,random())
  const side=()=>random()<.5?-1:1
  let clock=0,amount=0,still=0,effort=0
  let phase=0,period=4.4,depth=1
  let shift:Segment,yaw:Segment,pitch:Segment,tilt:Segment
  let glance=0,fidget:{side:number,time:number,length:number,next:number}
  const head={x:0,v:0},turn={x:0,v:0},nod={x:0,v:0},lean={x:0,v:0}
  const elbows=[0,0].map(()=>({rest:0,from:0,to:0,time:0,move:1}))
  let last=[0,0,0,0]
  const pose:IdlePose={amount:0,breath:0,chest:[0,0,0],shoulder:0,head:[0,0,0],shift:0,roll:0,
    arms:[{swing:0,spread:0,elbow:0},{swing:0,spread:0,elbow:0}],changed:false}

  function reset(){
    random=generator(seed)
    clock=amount=still=effort=0
    phase=0
    period=range(4,4.8)
    depth=range(.9,1.1)
    shift=segment(0,0,1,range(1.2,2.4))
    yaw=segment(0,0,1,range(1.5,3))
    pitch=segment(0,0,1,range(1.5,3))
    tilt=segment(0,0,1,range(3,6))
    glance=0
    fidget={side:side(),time:0,length:0,next:range(9,16)}
    for(const s of [head,turn,nod,lean])s.x=s.v=0
    for(const e of elbows)Object.assign(e,{rest:0,from:0,to:0,time:0,move:range(3,6)})
    last=[0,0,0,0]
    Object.assign(pose,{amount:0,breath:0,shoulder:0,shift:0,roll:0,changed:false})
    pose.chest=[0,0,0]
    pose.head=[0,0,0]
    for(const a of pose.arms)Object.assign(a,{swing:0,spread:0,elbow:0})
  }
  reset()

  // Contrapposto: settle on one leg for several seconds, sometimes ease
  // back to both, and only rarely shift twice toward the same side.
  function nextShift(){
    const now=level(shift),centred=Math.abs(now)<.3
    const to=random()<.22 && !centred ? .12*Math.sign(now) :
      (centred ? side() : random()<.85 ? -Math.sign(now) : Math.sign(now))*range(.55,1)
    shift=segment(now,to,range(1.1,2.1)*(.6+.4*Math.abs(to-now)),range(3.5,9))
  }
  // Most gaze changes are small. Some look further away and come back.
  function nextGaze(){
    const now=level(yaw),roll=random()
    let to:number,hold:number
    if(glance){
      to=glance*range(0,.06)
      hold=range(2,5)
      glance=0
    }else if(roll<.18){
      glance=Math.sign(now)||side()
      to=-glance*range(.28,.42)
      glance=Math.sign(to)
      hold=range(.9,1.8)
    }else{
      to=clamp(now+side()*range(.04,.16),-.2,.2)
      hold=range(1.8,6)
    }
    yaw=segment(now,to,range(.45,.8),hold)
    pitch=segment(level(pitch),range(-.04,.05)+(random()<.25?range(.03,.07):0),range(.6,1.1),range(1.5,5))
  }

  function update(dt:number,speed:number,air:boolean,reduced:boolean):IdlePose{
    if(!(dt>0)){
      pose.changed=false
      return pose
    }
    dt=Math.min(dt,.15)
    clock+=dt
    const moving=speed>0 || air
    still=moving?0:still+dt
    // Exertion builds while running and decays over half a minute of rest.
    const work=clamp((speed-1)/5.4)
    effort=moving?mix(effort,Math.max(effort,work),1-Math.exp(-dt/6)):effort*Math.exp(-dt/22)
    // Leave immediately on the first step. Arrive after the gait settles.
    const goal=!reduced && !moving && still>.45 ? 1 : 0
    amount=goal?mix(amount,1,1-Math.exp(-dt/.6)):amount*Math.exp(-dt/(moving?.07:.25))
    if(amount<1e-3 && !goal)amount=0
    if(amount>.999)amount=1

    // Breathing: shorter inhale than exhale with a varied length and depth.
    const rate=mix(1,2.1,effort)
    phase+=dt*rate/period
    if(phase>=1){
      phase-=1
      period=range(3.8,5)
      depth=range(.82,1.15)
    }
    const inhale=.4
    const shape=phase<inhale ? .5-.5*Math.cos(Math.PI*phase/inhale) : .5+.5*Math.cos(Math.PI*(phase-inhale)/(1-inhale))
    const breath=shape*depth*mix(1,1.7,effort)

    for(const s of [shift,yaw,pitch,tilt])s.time+=dt
    if(shift.time>=shift.move+shift.hold)nextShift()
    if(yaw.time>=yaw.move+yaw.hold)nextGaze()
    if(tilt.time>=tilt.move+tilt.hold)tilt=segment(level(tilt),range(-.035,.035),range(1.5,3),range(3,8))
    for(const e of elbows){
      e.time+=dt
      if(e.time>=e.move){
        e.from=e.to
        e.to=range(-.05,.07)
        e.time=0
        e.move=range(3,7)
      }
      e.rest=mix(e.from,e.to,ease(e.time/e.move))
    }
    // An occasional brief reach of one forearm, as if adjusting a strap.
    fidget.next-=dt
    if(fidget.next<=0 && !fidget.length){
      fidget={side:side(),time:0,length:range(1.6,2.6),next:0}
    }
    if(fidget.length){
      fidget.time+=dt
      if(fidget.time>=fidget.length)fidget={side:fidget.side,time:0,length:0,next:range(12,26)}
    }
    const reach=fidget.length?Math.sin(Math.PI*ease(fidget.time/fidget.length))**2:0

    // Postural sway from incommensurate frequencies never repeats exactly.
    const sway=(f:number,p:number)=>Math.sin(tau*f*clock+p)
    const swayX=.6*sway(.11,.4)+.4*sway(.173,2.1)
    const swayZ=.6*sway(.087,1.3)+.4*sway(.151,4.2)
    spring(head,level(yaw),8,dt)
    spring(turn,level(yaw)*.22,2.6,dt)
    spring(nod,level(pitch),6,dt)
    const weight=level(shift)
    spring(lean,weight,3.2,dt)

    // Shoulders tilt against the raised hip and the head returns level.
    const a=amount
    const roll=.052*weight
    pose.amount=a
    pose.breath=a*breath
    pose.shift=a*.017*weight
    pose.roll=a*roll
    pose.chest=[a*(.011*breath+.004*swayX),a*(turn.x+.006*swayZ),a*(-1.4*.052*lean.x+.003*swayZ)]
    pose.shoulder=a*.0032*breath
    pose.head=[a*(nod.x-.01*breath-.002*swayX),a*(head.x-turn.x),a*(level(tilt)+.4*.052*lean.x)]
    for(const [i,arm] of pose.arms.entries()){
      const s=i?1:-1,loaded=clamp(s*weight,0,1)
      arm.swing=a*(.012*sway(.13+.02*i,1.7*i)+.02*loaded-.08*reach*Number(fidget.side===s))
      arm.spread=a*(.006*breath+.006*(1-loaded))
      arm.elbow=a*(elbows[i]!.rest+.02*breath+.5*reach*Number(fidget.side===s))
    }
    // Ask for a shadow refresh only once the silhouette moves visibly.
    const now=[pose.shift,pose.head[1]+pose.chest[1],pose.arms[0].elbow,pose.arms[1].elbow]
    pose.changed=now.some((v,i)=>Math.abs(v-last[i]!)>(i?.012:.0015))
    if(pose.changed)last=now
    return pose
  }
  return {update,reset,get active(){return amount>0}}
}
