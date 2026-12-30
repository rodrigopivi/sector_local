import {clearance} from '../../generative/city/clearance'
import type {campaign} from '../../generative/mission/bridge'
import type {capabilities} from '../../generative/capabilities/index'
import {measure} from '../../pedestrians'
import {frontage,portalDimensions} from '../../portalStairs'
import {groundSampler,type Block} from '../../traversal'

type Point={x:number,y:number,z:number}
type Game=ReturnType<typeof campaign>
type Access=Pick<ReturnType<typeof capabilities>,'allows'>
type Controls=Parameters<Access['allows']>[2]
type Frame={
  controls:Controls
  focused:boolean
  onFoot:boolean
  sprinting:boolean
  from:Point
  to:Point
  facing:{x:number,z:number}
  blocks:Block[]
  // Host queries cover camera visibility, moving residents and safe contact space.
  visible:(runner:Point)=>boolean
  occupied:(from:Point,to:Point)=>boolean
  safe:(player:Point,runner:Point)=>boolean
}
type Command={token:object,sequence:number,actor:string,target:string,action:'witness'|'tackle'|'disable'|'recover'}
const runner='pickup.runner',gear='tourist.gear'
export const pursuitTrial=Object.freeze({
  speed:6.2,acceleration:5,cornerSpeed:3,lossSeconds:6,tackle:1.25,disable:5,recover:1.5,
  heightGap:.4,facingCos:.5,
})
/** Seconds after breaking free in which nobody catches them again. */
export const LOOSE=1.6
type Rules={ [K in keyof typeof pursuitTrial]:number }

// SL_14 trial alignment. Recompute the arcade bend from the installed frontage.
export function pursuitRoute(){
  const edge=frontage('Flores')
  const arcade=(x:number,z:number):[number,number]=>{
    const p=edge.world(x,z)
    return [p.x,p.z]
  }
  const path=measure({loop:false,y:0,points:[
    [0,-12],[10,-13.6],[25,-13.6],[39.4,.2],[45,.2],[51,-4],
    arcade(0,2),arcade(0,-2.6),arcade(-7*edge.length/portalDimensions.bays.Flores,-2.6),
    [68.6,-55],[70.45,-64],[70.45,-116],[70.25,-118.3],[69.4,-119.8],[67.6,-120.7],[39,-120.7],
    // SL_50. Behind the Cathedral, down Santa Catalina and along the street between the plaza and the Cathedral.
    [-51,-120.7],[-54.6,-119],[-56.6,-115],[-57,-108],[-57,-66],[-53,-55],[-46,-47],[-38,-44.5],[36,-44.5],[43,-42],[46,-34],
  ]})
  const ground=groundSampler()
  function at(m:number){
    const p=path.at(m),y=ground(p)
    if(y===undefined||!Number.isFinite(y))throw Error('Unsupported pursuit route')
    return {...p,y}
  }
  return {...path,at}
}

const mix=(a:Point,b:Point,t:number)=>({
  x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,
})

// First entry into a moving target's horizontal contact disk, in normalized time.
function entry(a:Point,b:Point,c:Point,d:Point,r:number){
  const x=a.x-c.x,z=a.z-c.z,u=b.x-d.x-x,v=b.z-d.z-z
  const gap=x*x+z*z-r*r
  if(gap<=0)return 0
  const dot=x*u+z*v,sq=u*u+v*v,disc=dot*dot-sq*gap
  if(dot>=0||disc<0||sq===0)return
  const t=gap/(-dot+Math.sqrt(disc))
  if(t<=1+1e-9)return Math.min(t,1)
}

function clear(a:Point,b:Point,blocks:Block[]){
  const dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)
  return n===0||clearance(a,dx/n,dz/n,n,Math.min(a.y,b.y)+1,blocks)>=n
}

/** `pace` scales the top speed of the runner by the metres run, so that a mission can tire them (SL_20).
 * The first `slips` catches do not hold: the runner breaks free, and `pace` counts the metres from there (SL_50).
 * With a `grip`, the catch after them holds for these seconds. Another command floors him, or else he breaks free again (SL_53). */
export function pursuit(game:Game,access:Access,settings:Rules=pursuitTrial,pace:(distance:number,shaken:number)=>number=()=>1,slips=0,grip=0){
  const rules={...settings}
  if(Object.keys(pursuitTrial).some(k=>{
    const v=rules[k as keyof Rules]
    return !Number.isFinite(v)||v<=0
  })||rules.facingCos>1||rules.cornerSpeed>rules.speed)throw Error('Invalid pursuit tuning')
  const initial=game.read()
  if(initial.cityId!=='arequipa'||initial.mission?.id!=='M02'||initial.stage?.id!=='gearStolen'||!initial.token)
    throw Error('Expected the active theft stage')
  const path=pursuitRoute()
  let token:object=initial.token
  let phase:'theft'|'chase'|'held'|'secured'|'escaped'|'lost'|'cancelled'|'recovered'='theft'
  let lastSequence=-1
  /** How often they broke free, where, and the seconds until they can be caught again. */
  let shaken=0,since=0,loose=0,held=0
  let distance=0,speed=0,hidden=0,lastSeen=path.at(0)
  const live=()=>phase==='theft'||phase==='chase'||phase==='held'||phase==='secured'
  function read(){
    return {phase,runner,gear,distance,speed,hidden,shaken,since,loose,held,lastSeen:{...lastSeen},position:path.at(distance)}
  }
  function end(reason:'lost'|'escaped'|'cancelled'){
    if(!live()||!game.abort(token))return false
    phase=reason
    speed=0
    return true
  }
  function free(){
    shaken++
    since=distance;loose=LOOSE
    speed=rules.speed*.8
    hidden=0
  }
  // The host submits one resolved intent per simulation tick. Both playback
  // and skipping the theft shot send witness once control has returned.
  function advance(dt:number,f:Frame,command?:Command){
    if(!live())return
    if(game.read().token!==token){phase='cancelled';speed=0;return}
    // A rejected or paused input must not become valid later in the same stage.
    const fresh=command&&command.token===token&&command.actor==='player'&&
      Number.isSafeInteger(command.sequence)&&command.sequence>lastSequence
    if(fresh)lastSequence=command.sequence
    if(!f.focused||f.controls.paused||f.controls.cinematic||!Number.isFinite(dt)||dt<=0)return
    const action=fresh&&f.onFoot&&command.target===(phase==='secured'?gear:runner)&&
      access.allows(token,command.action,f.controls)?command.action:undefined
    if(phase==='theft'){
      if(action==='witness'&&game.dispatch(token,'gearStolen')){
        phase='chase'
        token=game.read().token!
      }
      return
    }
    if(phase==='secured'){
      const p=path.at(distance)
      if(action==='recover'&&Math.hypot(p.x-f.to.x,p.z-f.to.z)<=rules.recover&&
        Math.abs(f.to.y-p.y)<=rules.heightGap&&clear(f.to,p,f.blocks)&&f.safe(f.to,p)&&
        game.dispatch(token,'gearRecovered'))phase='recovered'
      return
    }
    if(phase==='held'){
      if((action==='tackle'||action==='disable')&&game.dispatch(token,action==='tackle'?'sprintTackle':'disable')){
        phase='secured'
        token=game.read().token!
      }else if((held-=Math.min(dt,.25))<=0){phase='chase';free()}
      return
    }
    const stop=loose<=0&&(action==='disable'||(action==='tackle'&&f.sprinting))?action:undefined
    loose=Math.max(0,loose-dt)
    // Bound catch-up after a long frame. Split at each waypoint so neither
    // runner nor collision queries cut through a pier at a turn.
    const span=Math.min(dt,.25)
    for(let elapsed=0;elapsed<span-1e-10;){
      const a=path.at(distance)
      const next=path.lengths.find(s=>s>distance)??path.total
      // Integrate the mean speed over the step. Look ahead half a step
      // when braking so high refresh rates do not buy a faster chase.
      const remaining=next-distance
      let step=Math.min(span-elapsed,1/60)
      const brake=Math.sqrt(rules.cornerSpeed**2+2*rules.acceleration*remaining)
      const cap=Math.min(rules.speed*pace(distance-since,shaken),Math.max(rules.cornerSpeed,brake-rules.acceleration*step))
      const delta=Math.max(-rules.acceleration*step,Math.min(rules.acceleration*step,cap-speed))
      const mean=speed+delta/2
      let dest=Math.min(next,distance+mean*step)
      let b=path.at(dest)
      if(f.occupied(a,b)){
        speed=0
        dest=distance
        b=a
      }else{
        const fraction=dest===next?remaining/(mean*step):1
        step*=fraction
        speed+=delta*fraction
      }
      const start=mix(f.from,f.to,elapsed/span),finish=mix(f.from,f.to,(elapsed+step)/span)
      const visible=clear(finish,b,f.blocks)&&f.visible(b)
      const t=stop?entry(start,finish,a,b,rules[stop]):undefined
      if(stop&&t!==undefined&&hidden+step*t<=rules.lossSeconds){
        const player=mix(start,finish,t),p=path.at(distance+(dest-distance)*t)
        const x=p.x-player.x,z=p.z-player.z,n=Math.hypot(f.facing.x,f.facing.z)
        if(n>0&&x*f.facing.x+z*f.facing.z>=rules.facingCos*n*Math.hypot(x,z)&&
          Math.abs(player.y-p.y)<=rules.heightGap&&clear(player,p,f.blocks)&&f.visible(p)&&f.safe(player,p)&&shaken<slips){
          distance+=(dest-distance)*t
          lastSeen=p
          free()
          return
        }
        if(grip>0&&n>0&&x*f.facing.x+z*f.facing.z>=rules.facingCos*n*Math.hypot(x,z)&&
          Math.abs(player.y-p.y)<=rules.heightGap&&clear(player,p,f.blocks)&&f.visible(p)&&f.safe(player,p)){
          phase='held'
          distance+=(dest-distance)*t
          held=grip;lastSeen=p
          speed=hidden=0
          return
        }
        if(n>0&&x*f.facing.x+z*f.facing.z>=rules.facingCos*n*Math.hypot(x,z)&&
          Math.abs(player.y-p.y)<=rules.heightGap&&clear(player,p,f.blocks)&&f.visible(p)&&f.safe(player,p)&&
          game.dispatch(token,stop==='tackle'?'sprintTackle':'disable')){
          phase='secured'
          token=game.read().token!
          distance+=(dest-distance)*t
          lastSeen=p
          speed=hidden=0
          return
        }
      }
      distance=dest
      if(visible){lastSeen=b;hidden=0}else hidden+=step
      if(distance===path.total){end('escaped');return}
      if(hidden+1e-9>=rules.lossSeconds){end('lost');return}
      elapsed+=step
    }
  }
  return {read,advance,cancel:()=>end('cancelled')}
}
