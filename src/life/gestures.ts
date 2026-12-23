// ART_22 • Body language for the ART_21 conversations.
//
// The planner says who speaks, where everyone looks and when they nod. This adds
// hands, weight and feet. What a resident does is a pure function of their id and
// the conversation's own clock, so it does not depend on the frame rate. Only the
// shoes keep a state: they stay on their spot in the world, and take a step when
// the body has turned too far from them.
import {Euler,Quaternion,Vector3,type Bone,type BufferGeometry} from 'three/webgpu'
import type {Pose,Turn} from './conversations'

/** Radians. Upper arm forward and out from where it hangs, forearm swung across the body, elbow bend, and forearm turn: palm down positive, up negative. */
export type Arm=[forward:number,out:number,across:number,bend:number,twist:number]
export interface Posture{
  /** Left arm, then right. */
  arms:[Arm,Arm]
  /** Standing leg, from -1 (left) to 1 (right). */
  weight:number
  /** Emphasis carried into the chest and head. */
  beat:number
}

const smooth=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
/** A number from 0 to 1 for a key. */
function chance(key:string){
  let h=0x811c9dc5
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),0x01000193)
  h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35)
  return ((h^h>>>16)>>>0)/4294967296
}

// Hands stay in front of the body, between the belt and the chest.
const KEYS:readonly Arm[]=[
  [.24,.05,.12,1.36,-.80],  // offers an idea, palm up
  [.18,.13,-.30,1.24,-.62], // opens to the side
  [.30,.04,.18,1.48,-.05],  // marks a point with the edge of the hand
  [.24,.06,.22,1.16,.45],   // calms, palm down
  [.26,.30,-.62,1.12,.10],   // shows something over there
  [.20,.06,.06,.92,-.35],   // a small turn of the wrist
]
// A forearm resting in the air before the belt, and one hanging hooked beside it.
const FOLDS:readonly Arm[]=[[.34,.02,.62,1.30,.55],[.16,.03,.34,.92,.30]]
const WAVE:Arm=[.42,.22,-.12,2.02,1.05]

interface Stroke{readonly hand:0|1,readonly key:Arm,readonly at:number,readonly rise:number,readonly hold:number,readonly fall:number,readonly beats:number,readonly pace:number}
const strokes=new WeakMap<Turn,readonly Stroke[]>()
/** What the speaker's hands do during one turn. */
function plan(turn:Turn,right:number):readonly Stroke[]{
  let out=strokes.get(turn) as Stroke[]|undefined
  if(out)return out
  strokes.set(turn,out=[])
  const key=turn.speaker+'|'+turn.start.toFixed(3),r=(name:string)=>chance(key+name),long=turn.end-turn.start
  // Short replies and some longer ones need no hands.
  if(long<1.3 || r('quiet')<.14)return out
  let t=turn.start-.12+r('begin')*.45,last=-1
  for(let i=0;i<8;i++){
    const rise=.40+r('rise'+i)*.22,hold=.3+r('hold'+i)*1,fall=.55+r('fall'+i)*.3
    if(t+rise+.25>turn.end)break
    let k=Math.floor(r('key'+i)*KEYS.length)
    if(k===last)k=(k+1)%KEYS.length
    last=k
    const hand=(r('hand'+i)<.8?right:1-right) as 0|1,end=Math.min(hold,Math.max(.15,turn.end-t-rise)),beats=r('beats'+i)<.6?.06+r('size'+i)*.08:0
    const s={hand,at:t,rise,hold:end,fall,beats,pace:1.5+r('pace'+i)*.7}
    out.push({...s,key:KEYS[k]!})
    // The other hand sometimes joins, later, lower and with a shape of its own.
    if(r('both'+i)<.3)out.push({...s,hand:(1-hand) as 0|1,at:t+.11+r('late'+i)*.12,hold:end*.7,beats:beats*.5,
      key:KEYS[k===5?0:5]!.map((v,j)=>v*(j===1?1:.8)) as Arm})
    // Run on into the next one, or drop the hands and think.
    t+=rise+end+(r('chain'+i)<.45?.02:fall+.3+r('pause'+i)*1.3)
  }
  return out
}
const level=(s:Stroke,t:number)=>smooth((t-s.at)/s.rise)*(1-smooth((t-s.at-s.rise-s.hold)/s.fall))

/** From 0 to 1 around this person's own turns, wide enough to bring a folded arm down before the first word. */
function speech(id:string,q:Pose){
  let on=0
  for(const turn of q.turns)if(turn.speaker===id)on=Math.max(on,smooth((q.clock-turn.start+1.1)/.9)*(1-smooth((q.clock-turn.end-.5)/1)))
  // Down again before the goodbye.
  const last=q.turns.at(-1)
  return last?Math.max(on,smooth((q.clock-last.end+.8)/.9)):on
}
/** Which leg carries the weight. People change over every few seconds and rarely stand square. */
function standing(id:string,time:number){
  const long=5+chance(id+'cell')*3.5,k=Math.floor(time/long)
  const side=(j:number)=>((j+(chance(id+'leg')<.5?0:1))%2===0?1:-1)*(chance(id+'square'+j)<.15?.15:.5+.5*chance(id+'lean'+j))
  return mix(side(k-1),side(k),smooth((time/long-k)*long/1.7-chance(id+'when'+k)*long*.4/1.7))
}

/** The body language of one resident at this moment. */
export function posture(id:string,q:Pose,{low=false,child=false}={}):Posture{
  const right=chance(id+'handed')<.85?1:0,energy=(low?.35:.8+.25*chance(id+'energy'))*(child?.8:1)
  const weight=standing(id,q.time)*(low?.35:1)*(1-.45*q.speaking)
  // Arms hang loosely and never quite alike. One hand drifts forward now and then.
  const drift=.5+.5*Math.sin(q.time*.31+chance(id+'drift')*6.28)
  const arms=[0,1].map(j=>{
    const own=chance(id+'arm'+j),lead=j===right?1:0
    return [.02+.09*own+.06*lead*drift,.015*own,.12+.12*own,.20+.22*own+.2*lead*drift*(low?0:1),.02+.14*own]
  }) as [Arm,Arm]
  // Listening, some hold a forearm across the front for a while. It comes down to speak.
  const cell=9+chance(id+'fold')*5,n=Math.floor(q.time/cell),into=q.time-n*cell
  if(!child && !low && chance(id+'folds'+n)<.42 && q.clock>0 && (q.phase==='talk')){
    const j=chance(id+'folded'+n)<.65?1-right:right,on=smooth((into-.4)/1.1)*(1-smooth((into-cell+1.5)/1.2))*(1-speech(id,q))*smooth(q.clock/1)
    const fold=FOLDS[Math.floor(chance(id+'how'+n)*FOLDS.length)]!
    arms[j]=arms[j]!.map((v,c)=>mix(v,fold[c]!,on)) as Arm
  }
  const rest=[[...arms[0]],[...arms[1]]] as [Arm,Arm]
  let beat=0
  const play=(s:Stroke,size=1)=>{
    const a=arms[s.hand],base=rest[s.hand]
    for(let c=0;c<5;c++){
      // The hand follows the elbow, and the wrist follows the hand.
      const amount=level(s,q.clock-(c===3?.06:c===4?.11:0))
      a[c]=mix(a[c]!,c===1?s.key[c]!:base[c]!+(s.key[c]!-base[c]!)*energy*size,amount)
    }
    if(s.beats && !low){
      const t=q.clock-s.at-s.rise*.8,on=level(s,q.clock)*smooth(t/.15)
      const wave=on*Math.sin(Math.max(0,t)*s.pace*6.28)*Math.exp(-Math.max(0,t)*.5)
      a[3]+=s.beats*wave;a[0]+=s.beats*.35*wave
      beat+=s.beats*wave
    }
  }
  for(const turn of q.turns)if(turn.speaker===id && q.clock>turn.start-.3 && q.clock<turn.end+1.5)for(const s of plan(turn,right))play(s)
  // Some raise a hand as they go.
  const last=q.turns.at(-1)
  if(last && !child && (q.phase==='goodbye' || q.phase==='leave') && chance(id+'bye'+last.start)<.5)
    play({hand:right as 0|1,key:WAVE,at:last.end+.85+chance(id+'late')*.25,rise:.62,hold:.35,fall:.9,beats:0,pace:0},low?.6:.95)
  return {arms,weight,beat}
}

/** The parts of a crowd rig used here (rigFor in src/pedestrians.ts). */
export interface Body{
  readonly root:Bone,readonly hips:Bone,readonly chest:Bone,readonly head:Bone
  readonly limbs:readonly {readonly s:number,readonly thigh:Bone,readonly shin:Bone,readonly foot:Bone,readonly arm:Bone,readonly elbow:Bone}[]
  readonly leg:{readonly thigh:number,readonly shin:number,readonly ankle:number}
}
/**
 * How far each hanging arm must swing out for the hand to clear the hips, coat
 * and all. Measured on the dressed body, once per resident who stops to talk.
 */
export function hang(rig:Body,bones:readonly Bone[],geometry:BufferGeometry):[number,number]{
  const at=geometry.getAttribute('position').array,index=geometry.getAttribute('skinIndex').array,weight=geometry.getAttribute('skinWeight').array
  const arms=new Set(rig.limbs.flatMap(l=>[bones.indexOf(l.arm),bones.indexOf(l.elbow)]))
  const shoulder=rig.limbs.map(l=>l.arm.position.x),height=rig.hips.position.y+rig.chest.position.y+rig.limbs[0]!.arm.position.y
  const long=-rig.limbs[0]!.elbow.position.y*2,hand=height-long,hip=[0,0]
  for(let i=0,k=0;k<index.length;i++,k+=4){
    const y=at[i*3+1]!,x=at[i*3]!
    if(y<hand-.16 || y>hand+.12)continue
    let own=true
    for(let c=k;c<k+4;c++)if(weight[c] && arms.has(index[c]!))own=false
    if(own){const j=x<0?0:1;hip[j]=Math.max(hip[j]!,Math.abs(x))}
  }
  return hip.map((x,j)=>Math.max(.14,Math.min(.36,Math.asin(Math.min(.5,Math.max(0,(x+.076-Math.abs(shoulder[j]!))/long)))))) as [number,number]
}
export interface Stander{readonly id:string,readonly x:number,readonly y:number,readonly z:number,readonly yaw:number,readonly head:number,readonly speed:number,readonly talk?:Pose|undefined
  readonly look:{readonly age:number,readonly height:number,readonly shape:{readonly weight:number}}}
interface Shoe{x:number,z:number,yaw:number,lift:number,fx:number,fz:number,fyaw:number,flift:number,t:number}
export interface Scene{
  readonly dt:number,readonly low:boolean
  /** The tour holds the street: hands go down and stay there. */
  readonly still:boolean
  /** The walking feet, ankle to ankle. */
  readonly feet:readonly {readonly z:number,readonly lift:number}[]
  /** Paving under a shoe: metres above y, and slope. */
  readonly support:(x:number,z:number,dirX:number,dirZ:number,y:number)=>{readonly offset:number,readonly pitch:number}
}
/** Below this pace, in m/s, the shoes are placed one by one rather than by the stride. */
const SLOW=.22
const STEP=.34,_e=new Euler(),_q=new Quaternion(),_r=new Quaternion(),_h=new Quaternion(),_v=new Vector3(),_j=new Vector3()
const lateral=(s:number,thigh:Bone)=>s*(Math.abs(thigh.position.x)+.022)

/** Lays the conversation over one resident's ordinary pose, and lifts it off again. */
export function createTalker(p:Stander,wide:readonly [number,number]){
  const shoes:Shoe[]=[]
  /** Broad people rest this hand before the hip, not both out beside it. */
  const front=chance(p.id+'front')<.5?0:1
  let amount=0,plant=0,last:Posture={arms:[[0,0,0,.3,0],[0,0,0,.3,0]],weight:0,beat:0},turn=0,tilt=0,nod=0,shown=false,yaw=p.yaw
  /** Where a shoe belongs under the body, in the world. */
  function under(j:number,s:number,thigh:Bone,k:number,facing:number){
    const x=lateral(s,thigh)*k,z=(j===0?-1:1)*(.015+.035*chance(p.id+'stagger'))*k,c=Math.cos(facing),n=Math.sin(facing)
    return {x:p.x+x*c+z*n,z:p.z-x*n+z*c,yaw:facing-s*(.09+.09*chance(p.id+'toe'+j))}
  }
  /** Stand on fixed spots and step after the body, one shoe at a time. */
  function step(rig:Body,k:number,dt:number,fresh:boolean,feet:Scene['feet']){
    const rate=dt>0?wrap(p.yaw-yaw)/dt:0
    yaw=p.yaw
    rig.limbs.forEach(({s,thigh},j)=>{
      if(!fresh && shoes[j])return
      const n=under(j,s,thigh,k,p.yaw),f=feet[j]!,c=Math.cos(p.yaw),q=Math.sin(p.yaw),x=thigh.position.x*k,z=f.z*k
      // Take over the shoe where the last stride left it.
      shoes[j]=fresh?{...n,lift:0,fx:n.x,fz:n.z,fyaw:n.yaw,flift:0,t:1}:
        {x:p.x+x*c+z*q,z:p.z-x*q+z*c,yaw:p.yaw,lift:f.lift,fx:p.x+x*c+z*q,fz:p.z-x*q+z*c,fyaw:p.yaw,flift:f.lift,t:f.lift>.004?0:1}
    })
    const goal=(j:number)=>under(j,rig.limbs[j]!.s,rig.limbs[j]!.thigh,k,p.yaw+Math.max(-.5,Math.min(.5,rate*STEP*.6)))
    const off=(j:number)=>{const g=goal(j),f=shoes[j]!;return Math.hypot(g.x-f.x,g.z-f.z)+.22*Math.abs(wrap(g.yaw-f.yaw))}
    if(shoes.every(f=>f.t>=1)){
      const j=off(0)>off(1)?0:1
      if(off(j)>.075){const f=shoes[j]!;f.fx=f.x;f.fz=f.z;f.fyaw=f.yaw;f.flift=0;f.t=0}
    }
    shoes.forEach((f,j)=>{
      if(f.t>=1)return
      const g=goal(j)
      const far=Math.hypot(g.x-f.fx,g.z-f.fz)
      f.t=Math.min(1,f.t+dt/(STEP+.3*Math.min(.5,far)))
      // Up first, then across, and down onto the spot.
      const u=smooth((f.t-.1)/.8)
      f.x=mix(f.fx,g.x,u);f.z=mix(f.fz,g.z,u);f.yaw=f.fyaw+wrap(g.yaw-f.fyaw)*u
      f.lift=f.flift*(1-u)+(.035+.08*Math.min(.4,far))*Math.sin(Math.PI*f.t)
    })
  }
  /** Bend a leg so its shoe is where step() put it. */
  function legs(rig:Body,k:number,scene:Scene){
    const {thigh:T,shin:S,ankle}=rig.leg,c=Math.cos(p.yaw),n=Math.sin(p.yaw)
    const targets=shoes.map(f=>{
      const dx=f.x-p.x,dz=f.z-p.z,ground=scene.support(f.x,f.z,-Math.sin(f.yaw),-Math.cos(f.yaw),p.y)
      return {x:(dx*c-dz*n)/k,z:(dx*n+dz*c)/k,y:ankle+f.lift+ground.offset/k,lift:f.lift,yaw:wrap(f.yaw-p.yaw),pitch:ground.pitch}
    })
    const hips=rig.hips,joint=(j:number)=>_j.copy(rig.limbs[j]!.thigh.position).applyQuaternion(hips.quaternion)
    let y=Infinity
    targets.forEach((t,j)=>{
      const a=joint(j)
      // As if a raised shoe were down, or the hips would jump as it lifts.
      y=Math.min(y,t.y-t.lift+Math.sqrt(Math.max(0,((T+S)*.9975)**2-(hips.position.x+a.x-t.x)**2-(hips.position.z+a.z-t.z)**2))-a.y)
    })
    hips.position.y=mix(hips.position.y,Math.min(hips.position.y+.02,y),plant)
    targets.forEach((t,j)=>{
      const {thigh,shin,foot}=rig.limbs[j]!
      _v.set(t.x,t.y,t.z).sub(hips.position).sub(joint(j)).applyQuaternion(_h.copy(hips.quaternion).invert())
      // The knee points between the hips and the toes.
      const out=(t.yaw-hips.rotation.y)*.6,co=Math.cos(out),so=Math.sin(out),x=_v.x*co-_v.z*so,z=_v.x*so+_v.z*co
      const bend=Math.acos(Math.max(-1,Math.min(1,(_v.lengthSq()-T*T-S*S)/(2*T*S)))),P=T+S*Math.cos(bend),Q=S*Math.sin(bend)
      const side=Math.asin(Math.max(-1,Math.min(1,x/P))),swing=wrap(Math.atan2(z,_v.y)-Math.atan2(Q,-P*Math.cos(side)))
      thigh.quaternion.slerp(_q.setFromEuler(_e.set(swing,out,side,'YXZ')),plant)
      shin.quaternion.slerp(_q.setFromEuler(_e.set(-bend,0,0,'XYZ')),plant)
      _r.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
      foot.quaternion.slerp(_r.multiply(_q.setFromEuler(_e.set(t.pitch,t.yaw,0,'YXZ'))),plant)
    })
  }
  return {
    /** False once nothing of the conversation is left in the pose. */
    apply(rig:Body,scene:Scene){
      const q=p.talk,k=p.look.height/1.75,{dt,low}=scene,child=p.look.age<13
      const stands=q!==undefined && p.speed<SLOW,fresh=!shown && q!==undefined
      // Hands and shoulders settle in on arrival and come back to the walk in under a second.
      const goal=stands && q.phase!=='leave' && !scene.still?1:0
      amount=fresh?goal:amount+(goal-amount)*(1-Math.exp(-dt*(goal?3.2:3.4)))
      plant=fresh?stands?1:0:Math.max(0,Math.min(1,plant+dt*(stands?12:-5)))
      if(!stands && plant===0)shoes.length=0
      if(q){
        last=posture(p.id,q,{low,child})
        turn=q.turn;tilt=q.tilt;nod=q.nod*(low?.5:1)
      }
      shown=true
      const w=smooth(amount),lean=last.weight*w*(low?.5:1)
      const {hips,chest,head}=rig
      if(stands || plant>0){
        step(rig,k,dt,fresh && stands,scene.feet)
        hips.position.x=mix(hips.position.x,lean*.050,plant)
        hips.position.z=mix(hips.position.z,0,plant)
        hips.rotation.set(0,mix(hips.rotation.y,lean*.05,plant),lean*.065*plant)
        legs(rig,k,scene)
      }
      const talk=q?.speaking ?? 0
      chest.rotation.x=mix(chest.rotation.x,chest.rotation.x-.03*talk-last.beat*.16,w)
      chest.rotation.y=mix(chest.rotation.y,turn-hips.rotation.y,w)
      chest.rotation.z=mix(chest.rotation.z,-lean*.105,w)
      head.rotation.x=mix(head.rotation.x,tilt*.85-nod*.17-last.beat*.3+.02*talk,w)
      head.rotation.y=mix(head.rotation.y,p.head,w)
      head.rotation.z=mix(head.rotation.z,lean*.035+(chance(p.id+'tilt')-.5)*.09*(1-talk),w)
      // Arms hang plumb while the shoulders tilt with the weight.
      const plumb=-(hips.rotation.z+chest.rotation.z)
      rig.limbs.forEach(({s,arm,elbow},j)=>{
        const [forward,out,across,bend,twist]=last.arms[j as 0|1]
        // Raised hands work in front of the body and need less room beside it.
        const low=1-smooth((bend-.45)/.7),broad=j===front?smooth((wide[j as 0|1]-.17)/.1)*low:0
        const room=wide[j as 0|1]*(1-.45*(1-low))*(1-.42*broad)
        // Upper arm: swing out, then forward, after turning about its own length.
        arm.quaternion.slerp(_q.setFromEuler(_e.set(forward+.30*broad,s*(across+.30*broad),s*(out+room)+plumb,'XZY')),w)
        elbow.quaternion.slerp(_q.setFromEuler(_e.set(bend+.26*broad,s*(twist+.2*broad),0,'XYZ')),w)
      })
      return q!==undefined || amount>.003 || plant>0
    },
    /** Off screen nothing is drawn. Stand afresh when seen again. */
    skip(){shown=false;shoes.length=0;amount=plant=0},
    get shoes(){return shoes as readonly Readonly<Shoe>[]},
  }
}
