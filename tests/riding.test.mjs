import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// ANIM_09: the protagonist rides the bicycle. Feet on the pedals, hands on
// the grips, no body part through the frame, and reduced motion respected.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {protagonist,twoBone}=await server.ssrLoadModule('/src/protagonist.ts')
const riding=await server.ssrLoadModule('/src/riding.ts')
const {createBicycle}=await server.ssrLoadModule('/src/vehicles/bicycle.ts')
const {RIG,poseMatrices}=await server.ssrLoadModule('/src/vehicles/bicycleModel.ts')
const three=await server.ssrLoadModule('three/webgpu')
await server.close()
const {createRider,pedal,grip,BODY,SEAT,mountPose,besideOffset,pushHold,TIMING}=riding

const open=()=>createBicycle({ground:()=>0,blocks:[],start:{x:0,z:0,yaw:0},walkways:false,surface:()=>'paving'})
const V=(a)=>new three.Vector3(...a)

/** One rider on one bicycle: step physics, rider and skeleton together. */
function session({reduced=false}={}){
  const bike=open(),rider=createRider(),actor=protagonist()
  function frame(dt,controls){
    bike.step(dt,controls)
    const s=bike.state
    actor.root.position.set(s.x,s.y,s.z)
    actor.root.rotation.y=s.yaw
    const pose=rider.update(dt,{state:s,reduced})
    if(pose)actor.ride(dt,pose,reduced)
    actor.root.updateMatrixWorld(true)
    return pose
  }
  return {bike,rider,actor,frame}
}
/** A point on a bone, in the root (bicycle) frame. */
function local(actor,bone,p=[0,0,0]){
  const w=bone.localToWorld(V(p))
  return actor.root.worldToLocal(w)
}
const ballOf=(actor,i)=>local(actor,actor.joints.limbs[i].foot,BODY.ball)
const handOf=(actor,i)=>local(actor,actor.joints.limbs[i].elbow,[0,-BODY.forearm,0])

test('two-bone IK reaches any target inside the limb and bends toward the pole',()=>{
  const q=new three.Quaternion()
  for(const [d,pole,sign] of [[[0,-.7,-.2],[0,0,-1],-1],[[.1,-.5,.3],[.3,0,-1],-1],[[.2,-.4,-.3],[0,-.3,1],1],[[0,-.2,-.5],[.5,-.5,.5],1]]){
    const bend=twoBone(V(d),.438,.432,V(pole),sign,q)
    const mid=new three.Vector3(0,-.438,0).applyQuaternion(q)
    const end=new three.Vector3(0,-.432,0).applyAxisAngle(new three.Vector3(1,0,0),sign*bend).applyQuaternion(q).add(mid)
    assert.ok(end.distanceTo(V(d))<1e-6,'end '+end.toArray()+' for '+d)
    // The middle joint sits on the pole's side of the line.
    const line=V(d).normalize(),off=mid.clone().addScaledVector(line,-mid.dot(line))
    assert.ok(off.dot(V(pole))>0,'pole side')
  }
})

test('the rider pedals the way the model turns the cranks, at every angle (ANIM_10)',()=>{
  // The model draws the pedals: compare with its matrices, not with pedal().
  for(let k=0;k<72;k++){
    const crank=k*Math.PI/36,m=poseMatrices({lean:0,steer:0,crank,wheel:0})
    for(const [side,key] of [[-1,'pedalLeft'],[1,'pedalRight']]){
      const at=new three.Vector3().setFromMatrixPosition(m[key]),p=pedal(side,crank)
      assert.ok(at.distanceTo(V(p))<1e-9,`${key} at crank ${crank.toFixed(2)}: ${at.toArray()} vs ${p}`)
    }
  }
  // Turning the crank forward moves the top pedal forward (-Z) and the
  // bottom one back, as a rider pedalling forward does.
  const top=pedal(-1,0),next=pedal(-1,.1)
  assert.ok(next[2]<top[2],'top pedal moves forward')
  const bottom=pedal(1,0),after=pedal(1,.1)
  assert.ok(after[2]>bottom[2],'bottom pedal moves back')
})
test('feet stay on the pedals within 1 cm at every cadence, at 30 and 60 Hz',()=>{
  for(const hz of [30,60]){
    const {bike,rider,actor,frame}=session()
    rider.mount(-1)
    let worst=0,hands=0,samples=0
    const plan=[[1,{drive:0,brake:0,steer:0}],[3,{drive:.5,brake:0,steer:0}],[12,{drive:1,brake:0,steer:0}],
      [6,{drive:1,brake:0,steer:0,sprint:true}],[4,{drive:1,brake:0,steer:.6}],[3,{drive:1,brake:0,steer:-.8}]]
    const cadences=new Set()
    for(const [seconds,controls] of plan){
      for(let i=0;i<seconds*hz;i++){
        frame(1/hz,controls)
        if(rider.phase!=='riding' || rider.seated<1)continue
        const s=bike.state
        const m=poseMatrices({lean:0,steer:s.steer,crank:s.crank,wheel:0})
        for(const [i,side] of [[0,-1],[1,1]]){
          const p=new three.Vector3().setFromMatrixPosition(m[i?'pedalRight':'pedalLeft']).toArray()
          worst=Math.max(worst,ballOf(actor,i).distanceTo(V([p[0],p[1]+.011,p[2]])))
          hands=Math.max(hands,handOf(actor,i).distanceTo(V(grip(side,s.steer))))
        }
        cadences.add(Math.round(s.cadence/10))
        samples++
      }
    }
    assert.ok(samples>hz*20,'riding samples '+samples)
    assert.ok(cadences.size>=6,'cadences covered '+[...cadences])
    assert.ok(worst<.01,`${hz} Hz: ball of foot ${worst.toFixed(4)} m from the pedal`)
    assert.ok(hands<.01,`${hz} Hz: hand ${hands.toFixed(4)} m from the grip`)
  }
})

test('seated rider: sits on the saddle, leg nearly straight at the bottom, reaching the bars',()=>{
  const {bike,rider,actor,frame}=session()
  rider.mount(1)
  for(let i=0;i<60*8;i++)frame(1/60,{drive:1,brake:0,steer:0})
  assert.equal(rider.seated,1)
  const hips=actor.joints.hips.position
  assert.ok(Math.abs(hips.z-SEAT[2])<1e-9 && hips.y>.95+.07 && hips.y<1.1,'hips '+hips.toArray())
  // Knee bend through a full stroke: almost straight at the bottom, folded at the top.
  let least=Infinity,most=0
  for(let i=0;i<120;i++){
    frame(1/60,{drive:1,brake:0,steer:0})
    for(const {shin} of actor.joints.limbs){least=Math.min(least,-shin.rotation.x);most=Math.max(most,-shin.rotation.x)}
  }
  assert.ok(least>.2 && least<.75,'bottom bend '+least)
  assert.ok(most>1.3 && most<2.1,'top bend '+most)
  // Torso leans forward to the bars, as on an upright city bike.
  assert.ok(actor.joints.chest.rotation.x<-.1 && actor.joints.chest.rotation.x>-.6,'chest '+actor.joints.chest.rotation.x)
  assert.ok(!bike.state.standing)
})

// Bicycle parts as capsules and boxes in its own frame, and the body as
// capsules from the skeleton. Hands may hold the grips; the pelvis may sit
// on the saddle; everything else keeps out.
const H=new three.Vector3(...RIG.head.axis),crown=new three.Vector3(...RIG.head.origin)
const along=(p,k)=>p.clone().addScaledVector(H,k)
const headLow=along(crown,.02),headTop=along(crown,.17),stemTop=along(crown,.29)
const bar=[0,stemTop.y+.015,stemTop.z-.06]
const frameTubes=[
  [headLow,headTop,.02,'head tube'],[V(RIG.bottomBracket),V([0,.79,.25]),.016,'seat tube'],[along(headTop,-.025),V([0,.765,.235]),.015,'top tube'],
  [along(headLow,.03),V(RIG.bottomBracket),.018,'down tube'],[V([0,.79,.25]),V([0,.92,.285]),.013,'seatpost'],
  // Step-through tubes.
  [along(headLow,.09),V([0,.55,-.22]),.019,'step tube'],[V([0,.55,-.22]),V([0,.38,-.03]),.019,'step tube'],
  // Rear rack rails, and the stays.
  ...[-1,1].flatMap(s=>[[V([s*.07,.77,.24]),V([s*.07,.77,.66]),.006,'rack'],[V([s*.025,.75,.24]),V([s*.06,.34,.525]),.009,'seat stay']]),
]
const barTubes=steer=>{
  const turn=p=>{const v=V(p).sub(crown).applyAxisAngle(H,-steer).add(crown);return v}
  const out=[[turn(crown.toArray()),turn(stemTop.toArray()),.013],[turn(stemTop.toArray()),turn(bar),.013]]
  for(const s of [-1,1]){
    const pts=[bar,[s*.13,bar[1]+.005,bar[2]-.015],[s*.23,bar[1]+.01,bar[2]+.03],[s*.275,bar[1]+.012,bar[2]+.14]].map(turn)
    for(let i=1;i<pts.length;i++)out.push([pts[i-1],pts[i],.011,'bar'])
    out.push([turn([s*.268,bar[1]+.012,bar[2]+.12]),turn([s*.29,bar[1]+.012,bar[2]+.24]),.017,'grip'])
  }
  return out
}
function segmentDistance(p1,q1,p2,q2){
  const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2)
  const a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r)
  let s,t
  const c=d1.dot(r),b=d1.dot(d2),den=a*e-b*b
  s=den>1e-12?Math.min(1,Math.max(0,(b*f-c*e)/den)):0
  t=(b*s+f)/e
  if(t<0){t=0;s=Math.min(1,Math.max(0,-c/a))}
  else if(t>1){t=1;s=Math.min(1,Math.max(0,(b-c)/a))}
  return p1.clone().addScaledVector(d1,s).distanceTo(p2.clone().addScaledVector(d2,t))
}
/** Inside the saddle shell grown by r: sample the capsule's axis. */
function saddleDepth(a,b,r){
  let worst=0
  for(let i=0;i<=20;i++){
    const p=a.clone().lerp(b,i/20)
    for(const [c,s] of [[[0,.95,.335],[.088,.034,.095]],[[0,.952,.27],[.06,.03,.08]],[[0,.955,.2],[.03,.025,.075]]]){
      const k=Math.hypot((p.x-c[0])/(s[0]+r),(p.y-c[1])/(s[1]+r),(p.z-c[2])/(s[2]+r))
      if(k<1)worst=Math.max(worst,(1-k)*Math.min(s[0],s[1],s[2]))
    }
  }
  return worst
}
/** Body capsules in the bicycle frame. */
function body(actor){
  const out=[]
  const {hips,chest,limbs}=actor.joints
  out.push(['torso',local(actor,chest,[0,.06,0]),local(actor,chest,[0,.42,0]),.11])
  for(const [i,{thigh,shin,foot,arm,elbow}] of limbs.entries()){
    const side=i?'right':'left'
    // The thigh starts below the buttock, which sits on the saddle.
    out.push([side+' thigh',local(actor,thigh,[0,-.13,0]),local(actor,shin),.07])
    out.push([side+' shin',local(actor,shin),local(actor,foot),.048])
    out.push([side+' shoe',local(actor,foot,[0,-.06,.06]),local(actor,foot,[0,-.065,-.15]),.04])
    out.push([side+' upper arm',local(actor,arm),local(actor,elbow),.05])
    // The forearm up to the wrist; the fist closes round the grip.
    out.push([side+' forearm',local(actor,elbow),local(actor,elbow,[0,-.22,0]),.04])
  }
  return {parts:out,pelvis:local(actor,hips,[0,-.1,0])}
}
function clips(actor,steer){
  const found=[]
  const {parts,pelvis}=body(actor)
  const tubes=[...frameTubes,...barTubes(steer)]
  for(const [name,a,b,r] of parts){
    for(const [p,q,t,kind] of tubes){
      // Hands wrap the grips; the forearm already stops short of them.
      const gap=segmentDistance(a,b,p,q)-r-t
      if(gap<-.003)found.push([`${name} into ${kind}`,-gap])
    }
    // The inner thigh rests against the saddle's nose, as a rider's does:
    // up to 8 mm into the capsule, which is already slimmer than the shorts.
    const depth=saddleDepth(a,b,r)
    if(depth>(name.endsWith('thigh')?.008:.003))found.push([`${name} into the saddle`,depth])
  }
  // The seat rests on the saddle, never sinks through it, and the crotch clears the top tube.
  if(Math.abs(pelvis.x)<.09 && pelvis.z>.2 && pelvis.z<.43 && pelvis.y<.984-.03)found.push(['pelvis through the saddle',.954-pelvis.y])
  const top=segmentDistance(pelvis,pelvis,frameTubes[2][0],frameTubes[2][1])
  if(top<.015+.01)found.push(['crotch on the top tube',.025-top])
  return found
}

test('no body part clips the frame, saddle or handlebar while riding, mounting or dismounting',()=>{
  for(const side of [-1,1]){
    const {bike,rider,actor,frame}=session()
    rider.mount(side)
    const problems=new Map()
    const note=(label)=>{for(const [c,mm] of clips(actor,bike.state.steer)){
      const k=label+': '+c,p=problems.get(k)??{n:0,mm:0}
      problems.set(k,{n:p.n+1,mm:Math.max(p.mm,mm)})}}
    const plan=[['mount',.8,{drive:0,brake:0,steer:0}],['start',2,{drive:.6,brake:0,steer:0}],['cruise',6,{drive:1,brake:0,steer:0}],
      ['turn right',3,{drive:1,brake:0,steer:1}],['turn left',3,{drive:1,brake:0,steer:-1}],['sprint',5,{drive:1,brake:0,steer:0,sprint:true}],
      ['slow turn',2,{drive:.2,brake:.3,steer:1}],['stop',4,{drive:0,brake:1,steer:0}]]
    for(const [label,seconds,controls] of plan){
      for(let i=0;i<seconds*60;i++){frame(1/60,controls);note(label==='mount'?`mount t=${(rider.progress).toFixed(1)}`:label)}
    }
    assert.equal(rider.seated,0,'stopped with a foot down')
    assert.ok(rider.dismount())
    for(let i=0;i<60;i++){frame(1/60,{drive:0,brake:1,steer:0});note(`dismount t=${rider.progress.toFixed(1)}`)}
    assert.equal(rider.phase,'off')
    assert.deepEqual([...problems.entries()].map(([k,{n,mm}])=>`${k}, up to ${(mm*1000).toFixed(0)} mm (${n} frames)`),[],`side ${side}`)
  }
})

test('mounting and dismounting take 0.8 s, start and end standing beside the bicycle',()=>{
  assert.equal(TIMING.mount,.8)
  assert.equal(TIMING.dismount,.8)
  const {bike,rider,actor,frame}=session()
  rider.mount(-1)
  // Mount from rest without the brake, which would walk the bicycle backwards.
  const start=frame(1/120,{drive:0,brake:0,steer:0})
  // The first frame is the standing pose at the mount point beside() gives.
  assert.ok(Math.abs(start.hips[0]+besideOffset())<.01 && Math.abs(start.hips[1]-BODY.stand)<.01,'start '+start.hips)
  let t=1/120
  while(rider.phase==='mounting'){frame(1/60,{drive:0,brake:0,steer:0});t+=1/60}
  assert.ok(Math.abs(t-.8)<1/50,'mount took '+t)
  // A foot down on the mounting side, the bicycle tilted onto it.
  assert.equal(rider.side,-1)
  const pose=rider.update(0,{state:bike.state,reduced:false})
  assert.ok(pose.roll<-.05,'tilt toward the foot '+pose.roll)
  const sole=local(actor,actor.joints.limbs[0].foot,[0,-BODY.ankle,0])
  const ground=actor.root.localToWorld(sole.clone()).y
  assert.ok(Math.abs(ground)<.02,'foot on the ground '+ground)
  // No dismount while moving.
  for(let i=0;i<120;i++)frame(1/60,{drive:1,brake:0,steer:0})
  assert.equal(rider.dismount(),false)
  for(let i=0;i<300;i++)frame(1/60,{drive:0,brake:1,steer:0})
  assert.ok(rider.dismount())
  const side=rider.side
  let end
  while(rider.phase==='dismounting')end=frame(1/60,{drive:0,brake:1,steer:0})
  assert.ok(Math.abs(end.hips[0]-side*besideOffset())<.01 && Math.abs(end.hips[1]-BODY.stand)<.01,'end '+end.hips)
  // Walking resumes upright, facing the bicycle's way.
  actor.pose(1/60,0,false,false)
  assert.equal(actor.root.rotation.z,0)
  assert.ok(Math.abs(actor.root.rotation.y-bike.state.yaw)<1e-3,'facing '+actor.root.rotation.y)
})

test('cadence follows wheel speed and gearing; coasting freezes the legs',()=>{
  const {bike,rider,actor,frame}=session()
  rider.mount(-1)
  for(let i=0;i<60*10;i++)frame(1/60,{drive:1,brake:0,steer:0})
  const before=actor.joints.limbs.map(l=>l.thigh.quaternion.clone())
  const crank=bike.state.crank
  for(let i=0;i<30;i++)frame(1/60,{drive:0,brake:0,steer:0})
  assert.equal(bike.state.crank,crank)
  for(const [i,l] of actor.joints.limbs.entries())assert.ok(l.thigh.quaternion.angleTo(before[i])<.02,'coasting leg moved')
})

test('standing on the pedals for a sprint lifts the rider off the saddle and forward',()=>{
  const {bike,rider,actor,frame}=session()
  rider.mount(1)
  for(let i=0;i<60*6;i++)frame(1/60,{drive:1,brake:0,steer:0})
  // Torso lean is shared between the hips and the chest.
  const torso=()=>actor.joints.hips.rotation.x+actor.joints.chest.rotation.x
  const seated=actor.joints.hips.position.clone(),lean=torso()
  // Getting up to sprint speed out of the saddle (VEH_03 stands only then).
  for(let i=0;i<60*.8;i++)frame(1/60,{drive:1,brake:0,steer:0,sprint:true})
  assert.ok(bike.state.standing && rider.standing===1)
  const hips=actor.joints.hips.position
  assert.ok(hips.z<seated.z-.2,'forward '+hips.z)
  assert.ok(torso()<lean,'leans further '+torso()+' vs '+lean)
  // At sprint speed the rider sits again, easing down without a jump.
  let biggest=0,last=hips.y
  for(let i=0;i<60*4;i++){
    frame(1/60,{drive:1,brake:0,steer:0,sprint:true})
    biggest=Math.max(biggest,Math.abs(actor.joints.hips.position.y-last));last=actor.joints.hips.position.y
  }
  assert.ok(!bike.state.standing && rider.standing===0,'sits at speed')
  assert.ok(Math.abs(actor.joints.hips.position.z-seated.z)<.01,'back on the saddle')
  assert.ok(biggest<.012,'pelvis moves at most '+biggest.toFixed(4)+' m a frame')
})

test('the head looks into turns and the torso leans with the bicycle',()=>{
  const {bike,rider,actor,frame}=session()
  rider.mount(-1)
  for(let i=0;i<60*6;i++)frame(1/60,{drive:1,brake:0,steer:0})
  for(let i=0;i<60*2;i++)frame(1/60,{drive:1,brake:0,steer:1})
  assert.ok(bike.state.lean>.1)
  assert.ok(actor.joints.head.rotation.y>.1,'look right '+actor.joints.head.rotation.y)
  // The whole rider rolls with the bicycle about the tyre contacts.
  assert.ok(Math.abs(actor.root.rotation.z+bike.state.lean)<1e-9)
  const up=new three.Vector3(0,1,0).applyQuaternion(actor.joints.head.getWorldQuaternion(new three.Quaternion()))
  const yaw=bike.state.yaw,tilt=Math.atan2(up.x*Math.cos(yaw)-up.z*Math.sin(yaw),up.y)
  assert.ok(tilt>0 && tilt<bike.state.lean,`head tilts into the turn (${tilt.toFixed(3)}) but less than the bicycle (${bike.state.lean.toFixed(3)})`)
})

test('the body moves with the pedalling and with speeding up and braking (ANIM_10)',()=>{
  const {bike,rider,frame}=session()
  rider.mount(-1)
  let pose
  // Speeding up from a stop leans the rider in.
  let pullRoll=0
  for(let i=0;i<60*1.5;i++){
    pose=frame(1/60,{drive:1,brake:0,steer:0})
    if(rider.phase==='riding')pullRoll=Math.max(pullRoll,Math.abs(pose.hipsRoll))
  }
  const pulling=pose.hipsPitch+pose.chest[0]
  for(let i=0;i<60*10;i++)pose=frame(1/60,{drive:1,brake:0,steer:0})
  const cruising=pose.hipsPitch+pose.chest[0]
  assert.ok(pulling<cruising-.02,'leans in to speed up '+pulling+' vs '+cruising)
  // Seated pedalling rolls the pelvis toward the leg pushing down, and the
  // chest counters it; the head stays level with the bicycle.
  const strokes=[]
  for(let i=0;i<60*2;i++){
    pose=frame(1/60,{drive:1,brake:0,steer:0})
    strokes.push({crank:bike.state.crank,roll:pose.hipsRoll,chest:pose.chest[2],head:pose.head[2],yaw:pose.chest[1]})
  }
  const amp=Math.max(...strokes.map(f=>Math.abs(f.roll)))
  // Speeding up rocks the pelvis more than holding a steady cruise.
  assert.ok(amp>.003 && amp<.015,'steady pelvis roll '+amp)
  assert.ok(pullRoll>amp*1.5 && pullRoll<.035,'pulling away '+pullRoll+' vs '+amp)
  for(const f of strokes){
    if(Math.abs(Math.sin(f.crank))>.5)assert.equal(Math.sign(f.roll),Math.sign(Math.sin(f.crank)),'toward the left leg on its downstroke')
    assert.ok(Math.abs(f.roll+f.chest+f.head)<1e-9,'head level')
    assert.ok(Math.abs(f.yaw)<.05,'shoulders turn a little '+f.yaw)
  }
  // Braking sits the rider up.
  for(let i=0;i<20;i++)pose=frame(1/60,{drive:0,brake:1,steer:0})
  assert.ok(pose.hipsPitch+pose.chest[0]>cruising+.02,'sits up to brake '+(pose.hipsPitch+pose.chest[0]))
})

test('reduced motion keeps the mechanics and drops bobbing, rocking, vibration and the look',()=>{
  const run=reduced=>{
    const {bike,rider,actor,frame}=session({reduced})
    rider.mount(-1)
    const out=[]
    for(let i=0;i<60*8;i++)out.push({pose:frame(1/60,{drive:i<48?0:1,brake:0,steer:i>300?1:0,sprint:i>200&&i<300}),state:{...bike.state},rider:{bump:rider.bump,phase:rider.phase}})
    return {out,actor,bike}
  }
  const full=run(false),calm=run(true)
  assert.ok(full.out.some(f=>f.rider.bump!==0 || Math.abs(f.pose.roll-f.state.lean)>.01),'full motion moves')
  for(const f of calm.out){
    if(f.rider.phase!=='riding')continue
    assert.equal(f.rider.bump,0)
    assert.ok(Math.abs(f.pose.head[1])<1e-9,'look '+f.pose.head[1])
    assert.ok(Math.abs(f.pose.hipsRoll)<1e-9,'pelvis roll '+f.pose.hipsRoll)
    assert.ok(Math.abs(f.pose.chest[1])<1e-9,'shoulder turn '+f.pose.chest[1])
  }
  // Seated and standing rolls equal the bicycle's lean, with no rocking.
  for(const f of calm.out.slice(120))assert.ok(Math.abs(f.pose.roll-f.state.lean)<1e-9 || f.state.footDown,'rock')
})

test('hair and drawcords sway with the riding speed (ANIM_07), less with reduced motion',()=>{
  const sway=reduced=>{
    const {rider,actor,frame}=session({reduced})
    rider.mount(-1)
    for(let i=0;i<48;i++)frame(1/60,{drive:0,brake:0,steer:0})
    let most=0
    for(let i=0;i<60*3;i++){frame(1/60,{drive:1,brake:0,steer:i>120?1:0,sprint:true});most=Math.max(most,Math.hypot(actor.sway.crown.rotation.x,actor.sway.crown.rotation.z))}
    return most
  }
  const full=sway(false),calm=sway(true)
  assert.ok(full>.01,'hair moved '+full)
  assert.ok(calm<full,'reduced '+calm+' of '+full)
})

test('pushing the bicycle: the walker keeps to the side, a hand on the grip and one on the saddle',()=>{
  const actor=protagonist()
  for(const side of [-1,1]){
    const {at,hands}=pushHold(side)
    assert.ok(Math.abs(at[0])>.35,'beside the frame')
    for(let i=0;i<30;i++)actor.pose(1/60,1.2,false,false,0,hands)
    actor.root.updateMatrixWorld(true)
    for(const [i,h] of hands.entries()){
      const d=handOf(actor,i).distanceTo(V(h.at))
      assert.ok(d<.02,`side ${side} hand ${i} ${d.toFixed(3)} m from its hold`)
    }
  }
})

test('the ride pose is fully specified: it never reads walking state',()=>{
  // Two riders fed the same states pose the same skeleton, whatever walked before.
  const a=session(),b=session()
  for(let i=0;i<90;i++)b.actor.pose(1/60,3,false,false,1)
  a.rider.mount(-1);b.rider.mount(-1)
  for(let i=0;i<200;i++){a.frame(1/60,{drive:1,brake:0,steer:.3});b.frame(1/60,{drive:1,brake:0,steer:.3})}
  for(const [i,l] of a.actor.joints.limbs.entries()){
    const m=b.actor.joints.limbs[i]
    // angleTo resolves about 1e-8 rad near zero.
    assert.ok(l.thigh.quaternion.angleTo(m.thigh.quaternion)<1e-6 && l.foot.quaternion.angleTo(m.foot.quaternion)<1e-6)
  }
})

test('the mount and dismount clear the bicycle whatever the crank angle; straddling clears it with the bars turned',()=>{
  // The rider straightens the bars to get on or off (CORE_13 centres the
  // steering for the clip); stopped astride, the bars may be turned.
  const actor=protagonist(),problems=new Map()
  for(const side of [-1,1])for(let c=0;c<12;c++)for(const steer of [-.4,-.2,0,.2,.4]){
    const crank=c*Math.PI/6
    const state={crank,steer,lean:0,pitch:0}
    for(let t=steer?1:0;t<=1.0001;t=t<1&&t+.02>1?1:t+.02){
      actor.ride(1/60,mountPose(t,side,state),false)
      actor.root.updateMatrixWorld(true)
      for(const [k,mm] of clips(actor,steer)){
        const key=`${k} at t=${t.toFixed(1)}`,p=problems.get(key)??{n:0,mm:0,where:''}
        problems.set(key,{n:p.n+1,mm:Math.max(p.mm,mm),where:mm>p.mm?`side ${side} crank ${c*30}° steer ${steer}`:p.where})
      }
    }
  }
  assert.deepEqual([...problems.entries()].map(([k,{n,mm,where}])=>`${k}: up to ${(mm*1000).toFixed(0)} mm (${n} poses, worst ${where})`),[])
})
