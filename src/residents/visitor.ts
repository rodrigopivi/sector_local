import {Vector3} from 'three/webgpu'
import type {GroundSampler} from '../footPlant'
import type {Performer,Playback} from '../generative/motion/actions/resident'
import type {FootContact} from '../generative/motion/contact/resident'
import type {Sitting} from '../generative/motion/seating/resident'
import {resolveSeat,type Build,type Plan,type Seat,type Seats} from '../generative/motion/seating/seat'
import type {Avoid,Navigation,Point,Search} from './navigation'
import type {Resident} from './resident'

// GEN_51 • One resident who lives in the plaza: strolls, greets the player,
// sits on a free bench, rises and walks on. It owns the resident's root and
// nothing else. Seats come from the shared record, ways from navigation, and
// poses from GEN_42 to 44. Driven by dt and its own random stream alone.

export interface Someone extends Point {readonly gone?:boolean}
export interface VisitorParts {
  readonly actor:Resident,readonly performer:Performer,readonly contact:FootContact,readonly sitting:Sitting
  readonly navigation:Navigation,readonly ground:GroundSampler
  /** Metres to the nearest solid, ignoring the bench of the seat named. */
  readonly clear:(x:number,z:number,seat?:string)=>number
  readonly places:Seats,readonly seats:readonly Seat[],readonly build:Build
  /** Places worth a pause. look is what to watch there. */
  readonly stops:readonly (Point & {readonly look:Point})[]
  readonly start:Point,readonly random:()=>number
  readonly walk:string,readonly greet:string
  /** GEN_52: an open spot in front of the player, if they are near enough to walk up to. */
  readonly meet?:()=>Point|null
  /** Whether the player can see the resident now. */
  readonly seen?:()=>boolean
  /** GEN_53: asked once a greeting could begin. False while someone else is greeting. */
  readonly turn?:()=>boolean
  /** Metres per second at ease. */
  readonly speed?:number
}
export type Doing='pause'|'think'|'walk'|'greet'|'sit'|'gone'
export interface Visitor {
  /** others are people to go round. player is null when nobody is walking. */
  update(dt:number,player:Point|null,others:readonly Someone[]):void
  /** Get up and leave the plaza. update() then ends in 'gone' once out(). */
  leave():void
  /** Begin again, standing at a point. */
  reset(at?:Point):void
  /** Free the seat and stop. The host disposes the actor. */
  release():void
  readonly state:{readonly doing:Doing,readonly speed:number,readonly yaw:number,readonly seated:boolean,readonly seat:string|null,readonly leaving:boolean,
    /** They have greeted the player since they came in. */
    readonly met:boolean}
}
/** Metres: gap that is never closed, gap kept while going round someone, gap at which a walk stops, distance at which the player is greeted, and beyond which it is too late to wave. */
export const GAP={least:.6,pass:.7,stop:1.05,greet:8,late:13}
// TURN is in radians: the resident turns on the spot only for more than .45.
const SPAN=60,TURN=.5,PATIENCE=1.4
/** Radians: near enough to facing someone to raise a hand. Seconds given to walking up to the player, and between two greetings, sooner once they have been away. */
const FACING=1,APPROACH=60,AGAIN=75,SOON=12
const wrap=(a:number)=>a-Math.PI*2*Math.round(a/(Math.PI*2))
const apart=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)

export function createVisitor(parts:VisitorParts):Visitor {
  const {actor,performer,contact,sitting,navigation,ground,places,seats,build,stops,start,random,speed=1.15}=parts,root=actor.root,v=new Vector3()
  let doing:Doing,timer:number,path:Point[],walk:Playback|null,heading:number,pace:number,facing:Point|null
  let search:Search|null,goal:Point|null,look:Point|null,seat:{plan:Plan,way:number}|null,after:'pause'|'sit',tail:Point[]
  let waited:number,failed:number,again:number,wave:Playback|null,greeted:number,leaving:boolean,blocked:boolean
  // Seconds left for walking up to the player, whether that is under way, where they stood, and whether they were greeted.
  let approach:number,meeting:boolean,aim:Point|null,met:boolean
  // A new way to them, looked for while walking on.
  let fresh:Search|null

  function reset(at:Point=start) {
    sitting.release();walk?.stop();wave?.stop()
    doing='pause';timer=.4;path=[];walk=null;heading=0;pace=0;facing=null
    search=null;goal=null;look=null;seat=null;after='pause';tail=[]
    waited=0;failed=0;again=0;wave=null;greeted=0;leaving=false;blocked=false;approach=APPROACH;meeting=false;aim=null;met=false;fresh=null
    actor.reset()
    root.position.set(at.x,ground(at)??0,at.z);root.rotation.y=0
    contact.release()
  }
  function face(p:Point|null) {
    facing=p
    if(p)actor.attend(root.worldToLocal(v.set(p.x,root.position.y+1.45,p.z)))
  }
  function pause(seconds:number) {doing='pause';timer=seconds;path=[]}
  /** Give the current plan up and stand where we are. */
  function drop() {
    meeting=false;fresh=null;path=[];search=null;goal=null;tail=[]
    if(seat){sitting.cancel();seat=null}
  }
  function seek(to:Point,avoid:readonly Avoid[]=[]) {
    goal=to;search=navigation.search(root.position,to,avoid);doing='think'
  }
  /** Take a free seat somewhere, or null. */
  function takeSeat() {
    const free=seats.filter(s=>places.holder(s.id)===null)
    for(let tries=0;tries<4 && free.length;tries++){
      const s=free.splice(Math.floor(random()*free.length),1)[0]!
      const {plan}=resolveSeat(s,build,{ground,clear:(x,z,id)=>parts.clear(x,z,id)})
      if(!plan)continue
      const step=(a:Point,b:Point)=>roomy(a,b,s.id)
      const way=plan.ways.findIndex(w=>step(w.from,plan.stand) && navigation.near(w.from,step))
      if(way<0)continue
      const held=places.reserve(s.id,actor.id)
      if(!held)continue
      if(!sitting.begin(held,plan)){held.release();continue}
      return {plan,way,join:navigation.near(plan.ways[way]!.from,step)!}
    }
    return null
  }
  /** Beside its own bench a walker needs less room than on the way there. */
  function roomy(a:Point,b:Point,id:string) {
    const n=Math.max(1,Math.ceil(apart(a,b)/.1))
    let last=ground(a)
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=ground({x,z})
      if(y===undefined || last===undefined || Math.abs(y-last)>.09 || parts.clear(x,z,id)<.24)return false
      last=y
    }
    return true
  }
  function choose(player:Point|null) {
    failed=0;look=null
    if(leaving){
      // The edge of the plaza farthest from its middle that can be reached.
      const far=[...stops].sort((a,b)=>Math.hypot(b.x,b.z)-Math.hypot(a.x,a.z)).filter(s=>apart(s,root.position)>3)
      after='pause';seek(far[Math.floor(random()*Math.min(3,far.length))]!);return
    }
    const spot=!met && approach>0 && player?parts.meet?.():null
    if(spot){meeting=true;aim={x:player!.x,z:player!.z};after='pause';tail=[];seek(spot);return}
    if(again--<=0){
      const taken=takeSeat()
      if(taken){
        const {plan,way,join}=taken
        seat={plan,way};after='sit';again=1+Math.floor(random()*3)
        tail=[plan.ways[way]!.from,plan.stand];seek(join);return
      }
    }
    const there=stops.filter(s=>apart(s,root.position)>8),stop=there[Math.floor(random()*there.length)]!
    look=stop.look;after='pause';tail=[];seek(stop)
  }
  function arrive() {
    // Near enough, the greeting begins at once. Otherwise they have moved on: look again.
    if(meeting){meeting=false;pause(.3);return}
    if(after==='sit' && seat){doing='sit';timer=22+random()*30;return}
    pause(5+random()*8)
    if(look)face(look)
  }

  /** Move along the path. Returns metres travelled. */
  function step(dt:number,player:Point|null,others:readonly Someone[]) {
    const p=root.position,next=path[0]
    blocked=false
    if(!next || !sitting.state.free){pace=0;if(walk){walk.stop();walk=null}return 0}
    const dx=next.x-p.x,dz=next.z-p.z,far=Math.hypot(dx,dz),want=Math.atan2(-dx,-dz),now=root.rotation.y+actor.state.yaw
    if(!walk && Math.abs(wrap(want-now))>TURN && far>.05){
      // Turn on the spot before setting off.
      face({x:p.x+dx/far*8,z:p.z+dz/far*8});heading=now
      return 0
    }
    if(!walk){
      actor.attend(null);facing=null;heading=now
      walk=performer.play(parts.walk)
      if(!walk)return 0
    }
    let left=far;for(let i=1;i<path.length && left<4;i++)left+=apart(path[i]!,path[i-1]!)
    let most=Math.min(speed,Math.sqrt(3.2*left)+.02)
    if(far>.05)most*=1-.55*Math.min(1,Math.abs(wrap(want-heading))/1.2)
    // After a stop the way already leads round them. Waiting for more room could take for ever.
    const room=failed?GAP.pass:GAP.stop
    const near=(o:Point)=>{
      const ox=o.x-p.x,oz=o.z-p.z,d=Math.hypot(ox,oz)
      if(d<room && far>1e-6 && (ox*dx+oz*dz)/(d*far)>.35)blocked=true
    }
    for(const o of others)if(!o.gone)near(o)
    if(player)near(player)
    if(blocked)most=0
    pace+=Math.max(-5*dt,Math.min(3*dt,most-pace))
    let d=Math.min(far,Math.max(0,pace)*dt)
    if(far>1e-6 && d>0){
      const x=p.x+dx/far*d,z=p.z+dz/far*d
      // Whatever the plan says, never step closer to someone already this near.
      const close=(o:Point)=>{const e=Math.hypot(x-o.x,z-o.z);return e<GAP.least && e<apart(o,p)}
      if(player && close(player) || others.some(o=>!o.gone && close(o))){d=0;pace=0;blocked=true}
      else{p.x=x;p.z=z}
    }
    if(far>.02)heading+=Math.max(-3*dt,Math.min(3*dt,wrap(want-heading)))
    if(far-d<.004)path.shift()
    return d
  }
  function greeting(player:Point|null) {
    if(!player || leaving || greeted>0 || doing!=='pause' && doing!=='walk' || !sitting.state.free)return false
    const d=apart(player,root.position)
    // The first time, wait until they can see it.
    if(d>GAP.greet || !met && approach>0 && parts.seen && !parts.seen())return false
    if(parts.turn?.()===false)return false
    if(seat)again=0
    drop();doing='greet';timer=0;wave=null;greeted=AGAIN
    return true
  }

  function decide(dt:number,player:Point|null,others:readonly Someone[]) {
    greeted-=dt
    if(player && !met)approach-=dt
    if(player && apart(player,root.position)>GAP.late)greeted=Math.min(greeted,SOON)
    if(greeting(player))return
    if(doing==='pause'){
      if((timer-=dt)<=0)choose(player)
    }else if(doing==='think'){
      const found=search!.advance(SPAN)
      if(found===undefined)return
      search=null
      if(found){path=[...found,...tail];tail=[];waited=0;doing='walk';return}
      drop()
      if(leaving)again++
      pause(1.5)
    }else if(doing==='walk'){
      // Creeping up to the bench, they may be standing still enough for it to take over early.
      if(seat && !sitting.state.free)path=[]
      waited=blocked?waited+dt:Math.max(0,waited-dt)
      if(waited>PATIENCE){
        waited=0
        if(++failed>3 || !goal){drop();pause(2);return}
        // The last steps to a seat are fixed. Look for another way to where they begin.
        const crowd=[...others.filter(o=>!o.gone),...player?[player]:[]].filter(o=>apart(o,root.position)<5).map(o=>({x:o.x,z:o.z,r:.85}))
        if(seat)tail=[seat.plan.ways[seat.way]!.from,seat.plan.stand]
        path=[];seek(goal,crowd)
      }else if(meeting && approach<=0){
        drop();pause(.1)
      }else if(meeting && fresh){
        const found=fresh.advance(SPAN*3)
        if(found!==undefined)fresh=null
        if(found){
          // Its first points may lie behind by now.
          let i=0
          while(i<found.length-1 && (apart(found[i]!,root.position)<.6 || navigation.walkable(root.position,found[i+1]!)))i++
          path=found.slice(i)
        }
      }else if(meeting && player && apart(player,aim!)>3){
        // They have moved on. Walk on while looking for the new way.
        const spot=parts.meet?.()
        aim={x:player.x,z:player.z}
        if(spot){goal=spot;fresh=navigation.search(root.position,spot)}
      }else if(!path.length && !walk)arrive()
    }else if(doing==='greet'){
      timer+=dt
      if(walk)return
      if(player)face(player)
      if(!wave){
        const p=root.position
        if(!player || apart(player,p)>GAP.late){greeted=SOON/2;pause(.5);return}
        // Raise the hand while still turning. Whoever walks past would miss it otherwise.
        const off=Math.abs(wrap(Math.atan2(p.x-player.x,p.z-player.z)-root.rotation.y-actor.state.yaw))
        if(timer>.25 && off<FACING || timer>3){wave=performer.play(parts.greet)??null;if(wave)met=true}
      }
      else if(!wave.active && actor.state.gesture<0 && timer>3){wave=null;pause(1.6)}
      if(timer>12){wave?.stop();wave=null;pause(1)}
    }else if(doing==='sit'){
      const {phase}=sitting.state
      if(phase==='idle' || phase==='approach' && !path.length && (timer-=dt)<-8){
        // Refused, pushed away or never settled.
        drop();pause(2)
      }else if(phase==='seated'){if(leaving || (timer-=dt)<=0)sitting.rise()}
      else if(phase==='leave' && seat){
        const out=seat.plan.ways[seat.way]!.from
        // One step clear of the bench, then plan from open ground.
        path=[out];doing='walk';after='pause';goal=null;seat=null;look=null
      }
    }
  }
  reset()
  return {
    update(dt,player,others) {
      if(doing==='gone' || !(dt>0) || !Number.isFinite(dt))return
      dt=Math.min(dt,.1)
      decide(dt,player,others)
      const d=step(dt,player,others),y=ground(root.position)
      if(y!==undefined)root.position.y=y
      const steering=!!walk
      if(facing && doing!=='sit' && !walk)face(facing)
      performer.update(dt,d)
      if(steering)root.rotation.y=heading-actor.state.yaw
      contact.update(dt,walk?.contact??null)
      sitting.update(dt)
    },
    leave() {
      if(leaving || doing==='gone')return
      leaving=true;wave?.stop();wave=null
      if(sitting.state.phase==='seated' || sitting.state.phase==='down')sitting.rise()
      else if(sitting.state.free && doing!=='sit'){drop();pause(.3)}
    },
    reset,
    release(){walk?.stop();wave?.stop();sitting.release();contact.release();doing='gone'},
    get state(){return {doing,speed:pace,yaw:root.rotation.y+actor.state.yaw,seated:!sitting.state.free,seat:seat?.plan.seat.id??null,leaving,met}},
  }
}
