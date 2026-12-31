import {TUNE,success} from '../../success'
import {lostScreen} from './lost'
import {voices} from '../../voices'
import {BoxGeometry,Group,Mesh,MeshStandardMaterial,TorusGeometry,Vector3,type Object3D} from 'three/webgpu'
import {text as tr} from '../../language'
import {readSettings} from '../../settings'
import {PAVING,type Threat} from '../../pigeons'
import {looks} from '../../residentLooks'
import {clearance as room} from '../../pedestrians'
import {createResident,ownShared,sharedFrom,type Resident} from '../../residents/resident'
import type {setupWalk} from '../../walk'
import {foldRules} from './fold'
import type {openingSession} from './opening'
import type {News,PlazaHost} from './cleanPlaza'
import type {Block} from '../../traversal'
import type {Preparation} from 'gen-core'
import {createRunner,handOf} from './runner'
import {pursuit,pursuitRoute} from './pursuit'
import {crates} from './crates'
import {APART} from './express/meeting'
import {sounds} from './ring/sounds'
import {waypoint} from './waypoint'

type Point={x:number,y:number,z:number}
export const tourist={id:'tourist',x:-.2,z:-13.6,yaw:1.1}
/** Where the thief waits, and where they take the bag. The route begins there. */
export const lair={x:6,z:-18},grab={x:0,z:-12}
/** The thief outruns a sprint only at the beginning, and nobody needs a perfect turn. `levels` sets the rest. */
export const chaseRules=Object.freeze({speed:9.8,acceleration:10,cornerSpeed:7.4,lossSeconds:14,tackle:2.3,disable:2.3,recover:2.6,heightGap:.5,facingCos:.05})
/** Metres that the thief runs before anybody can catch them. The player stands beside them at the theft. */
export const HEAD_START=45
/** The tourist takes the bag from this distance. */
const GIVE=2
/** SL_74. Seconds that the text beside the chase says how to stop him. */
const HELP=20
/** Seconds that the result of the mission before stays on the card. */
const NEWS=14
/** From this distance the catch needs no key. */
const TOUCH=1.1
/**
 * SL_27. For each difficulty, the share of the top speed up to these metres of the way,
 * the share kept for a player who is `far` metres behind, and the reach of the catch.
 * SL_50. The thief breaks free `slips` times and then runs with the shares of `again`. Close to the player he swerves `swerve` metres.
 * Top speed is 9.8 m/s. A sprint is 8, a run without sprint 6.4.
 */
export const levels={
  easy:{tires:[[50,1],[95,.7],[130,.58],[Infinity,.45]],far:16,waits:.62,reach:2.3,slips:1,again:[[16,1],[40,.64],[Infinity,.45]],swerve:0},
  normal:{tires:[[50,1],[105,.8],[150,.74],[190,.66],[Infinity,.58]],far:26,waits:.7,reach:1.9,slips:2,again:[[20,1],[45,.76],[Infinity,.62]],swerve:.8},
  hard:{tires:[[50,1],[120,.81],[170,.765],[Infinity,.7]],far:Infinity,waits:1,reach:1.7,slips:2,again:[[26,1],[52,.8],[Infinity,.665]],swerve:1.05},
} as const
export type Level=keyof typeof levels
export function chasePace(distance:number,gap:number,level:Level='normal',shaken=0){
  const {tires,again,far,waits}=levels[level],tired=(shaken?again:tires).find(([to])=>distance<to)![1]
  return Math.min(tired,gap>far?waits:1)
}
/** SL_50. Seconds and pace of the stumble when he breaks free, and when the player grabs the air. */
export const STUMBLE={free:.75,miss:.65,pace:.3}
/** Metres from which a catch that fails is a miss. */
const LUNGE=6
/** Metres beyond the reach in which a key counts for .3 seconds more, because he moves while the finger does. */
const NEARLY=1.1
/** SL_53. Seconds that the last catch holds him. The blow must come before they are over. */
export const GRIP={easy:7,normal:3.6,hard:2.6} as const
/** SL_60. Seconds to catch him, from the moment he runs. A good runner needs about 40 on Normal and 48 on Hard. */
export const LIMIT={easy:75,normal:60,hard:55} as const
/** Seconds after the catch in which a key still belongs to the catch. */
const SETTLE=.25
/** Seconds of the blow: the arm goes back, it lands, and he is on the ground. */
export const BLOW={back:.2,land:.32,stop:.08,fall:.62,over:1.5}
/** Where to stand beside him, so that he can fall on his back, away from the player. */
export function stance(him:{x:number,z:number},from:{x:number,z:number},clear:(x:number,z:number)=>number){
  const base=Math.atan2(from.x-him.x,from.z-him.z)
  let best={x:him.x+Math.sin(base)*APART,z:him.z+Math.cos(base)*APART},most=-1
  for(const a of [0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.2,-2.2,Math.PI]){
    const x=Math.sin(base+a),z=Math.cos(base+a),free=Math.min(clear(him.x+x*APART,him.z+z*APART),...[.6,1.1,1.6].map(d=>clear(him.x-x*d,him.z-z*d)))
    if(free>most+.02&&most<.35){most=free;best={x:him.x+x*APART,z:him.z+z*APART}}
  }
  return best
}
const clockFace=(s:number)=>{const n=Math.max(0,Math.ceil(s));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
const smooth=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k)}
const turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

function handbag(){
  const leather=new MeshStandardMaterial({color:0xe0a019,roughness:.6}),dark=new MeshStandardMaterial({color:0x4d2c14,roughness:.7})
  const bag=new Group(),body=new Mesh(new BoxGeometry(.3,.21,.1),leather),flap=new Mesh(new BoxGeometry(.31,.09,.112),dark),strap=new Mesh(new TorusGeometry(.1,.011,6,14,Math.PI),dark)
  bag.name='Tourist bag'
  body.position.y=-.2;flap.position.y=-.13;strap.position.y=-.1
  bag.add(body,flap,strap)
  return {bag,dispose(){
    bag.removeFromParent()
    for(const m of [body,flap,strap])m.geometry.dispose()
    leather.dispose();dark.dispose()
  }}
}

// SL_20. M02: a thief takes the bag of a tourist beside the fountain. Run after them, stop them and bring the bag back.
export function mountTakedown(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,preparation:Preparation,news?:News,standing:readonly Block[]=[],onward?:(blocks:readonly Block[])=>void){
  const {camera,scene,residents}=host,{game,service,anchor}=session
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const pin=waypoint(scene,camera,session)
  preparation.defer(pin.dispose)
  // The mark on the thief, and then on the bag. The ring is as wide as the reach.
  const target={id:'M02',anchor:{x:0,y:PAVING,z:0},label:'',active:true,near:()=>!!walk.feet&&(step==='return'?gap()<=GIVE:within()),distance:()=>gap()}
  const mark=waypoint(scene,camera,target)
  preparation.defer(mark.dispose)
  const within=()=>step==='held'?time>SETTLE:step==='stopped'?gap()<=chaseRules.recover:step==='chase'&&gap()<=levels[level].reach&&chase!.read().distance>HEAD_START&&chase!.read().loose<=0
  const boxes=crates(scene,pursuitRoute(),blocks=>settle(blocks))
  preparation.defer(boxes.dispose)
  const gap=()=>walk.feet?Math.hypot(walk.feet.x-target.anchor.x,walk.feet.z-target.anchor.z):Infinity
  const finished=()=>game.read().completed.some(m=>m.id==='M02')
  let replay=finished(),told=news?NEWS:0,over=false,caught=false

  let owner:Resident|undefined,thief:ReturnType<typeof createRunner>|undefined,assets:ReturnType<typeof ownShared>|undefined
  let casting=false,failed=false,level:Level='normal'
  const {bag,dispose:dropBag}=handbag()
  // People walk round both of them.
  const grasp=new Vector3()
  const guests=[{x:tourist.x,z:tourist.z,yaw:tourist.yaw,speed:0,role:'browse' as const,gone:false},{x:lair.x,z:lair.z,yaw:0,speed:0,role:'browse' as const,gone:false}]
  residents.guests.push(...guests)
  preparation.defer(()=>{
    for(const g of guests){const i=residents.guests.indexOf(g);if(i>=0)residents.guests.splice(i,1)}
    session.clear();dropBag();owner?.dispose();thief?.dispose();assets?.dispose()
  })
  // SL_60. The tourist asks, shouts when the bag is taken, and gives thanks.
  const voice=voices()
  let asked=false
  /** Seconds until she speaks, after the tune of the victory. */
  let thanksIn=0
  preparation.defer(voice.dispose)
  const hold=(hand:Object3D)=>{hand.add(bag);bag.position.set(0,-.3,0);bag.rotation.set(0,0,0);bag.visible=true}
  const at:Point={x:lair.x,y:PAVING,z:lair.z}
  const waiting=Math.atan2(-(tourist.x-lair.x),-(tourist.z-lair.z))
  let yaw=waiting,side=0
  function stage(){
    const data=host.data()
    if(!data||casting)return
    const lent=sharedFrom(residents,data)
    if(!lent)return
    casting=true
    assets=ownShared(lent)
    const people=looks(60,23),low=()=>reduced.matches
    try{
      const visitor=people.find(l=>!l.sex&&l.age>=26&&l.age<46&&l.outfit!=='female_sportsuit01')!,quick=people.find(l=>l.sex&&l.age>=19&&l.age<32&&!l.hat)!
      owner=createResident({id:'tourist',look:{...visitor,style:'plain',top:0xf0ece0,bottom:0x3f7f8c},transform:{x:tourist.x,y:PAVING,z:tourist.z,yaw:tourist.yaw},
        gesture:'wave',idleLook:true,seeds:{idle:77}},assets.shared,{reduced:low})
      thief=createRunner('pickup.runner',{...quick,style:'plain',top:0xb3201c,bottom:0x1d2026},assets.shared,low)
      hold(handOf(owner.mesh))
      scene.add(owner.root,thief.root)
      thief.update(0,at,yaw,0)
    }catch(e){failed=true;console.warn('M02',e)}
  }

  const hud=document.createElement('section')
  hud.className='clean-plaza takedown'
  hud.innerHTML=`<div class="brief"><div><small></small><strong></strong><span role="status"></span><div class="intro"></div></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div><button class="shoot" hidden></button><div class="how"></div>`
  foldRules(hud,preparation.signal)
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span'),intro=find('.intro')
  const accept=find('.accept') as HTMLButtonElement,decline=find('.decline'),act=find('.shoot') as HTMLButtonElement,how=find('.how')
  document.body.append(hud)
  preparation.defer(()=>{hud.remove();document.body.classList.remove('opening-active')})

  type Step='idle'|'approach'|'grab'|'chase'|'held'|'hit'|'stopped'|'return'
  let step:Step='idle',chase:ReturnType<typeof pursuit>|undefined
  let time=0,sequence=0,press=0,far=0,declined=false,done=false,took=0,tripped=0,missed=-1.6,freed=0,clock=0,tipped=0,last:Point|undefined
  /** SL_53. How far he has fallen, and the seconds that the blow has waited for both to stand in place. */
  let down=0,wait=0,blow:ReturnType<typeof sounds>
  const quiet=()=>{blow?.close();blow=undefined}
  preparation.defer(quiet)
  const ready=()=>!!owner&&!!thief&&residents.ready
  /** SL_60. The seconds left. When they are over, or he gets away, the whole screen says so and it all begins again. */
  let left:number=LIMIT.normal,late=false
  const screenLost=lostScreen(()=>restart())
  preparation.defer(()=>{screenLost.dispose();walk.stumble()})
  function announce(){
    screenLost.show(late?tr('Se acabó el tiempo y el carterista escapó con el bolso.','The time is over and the pickpocket got away with the bag.'):tr('El carterista escapó con el bolso.','The pickpocket got away with the bag.'),
      tr('La misión empieza otra vez desde el principio, con la turista.','The mission begins again from the start, with the tourist.')+
        (level==='easy'?'':tr(' En la pausa puedes bajar la dificultad.',' You can lower the difficulty in the pause menu.')),touch.matches?'':'E · ')
    hud.hidden=true
  }
  function lose(){
    late=left<=0
    voice.stop()
    leave(true)
    walk.stumble(0)
    announce()
  }
  function restart(){
    if(walk.paused||!screenLost.shown)return
    screenLost.hide()
    walk.stumble()
    declined=false
    draw()
  }

  /** Everybody back in their places. The player too, if they lost the thief: the next try begins there. */
  function leave(back=false){
    if(over||done)return
    chase=undefined
    step='idle'
    press=0
    tripped=freed=tipped=0;missed=-1.6
    down=0
    walk.stumble();walk.lead(undefined);quiet()
    boxes.reset()
    last=undefined
    Object.assign(at,{x:lair.x,y:PAVING,z:lair.z})
    yaw=waiting;side=0
    if(owner)hold(handOf(owner.mesh))
    caught=false
    guests[1]!.gone=false
    session.leave(back)
    document.body.classList.remove('opening-active')
    owner?.reset()
    draw()
  }
  /** The bag is safe, and so is the save. Now it goes back to the tourist, on foot or by bicycle. */
  function carry(){
    step='return'
    time=tripped=0
    walk.stumble();quiet()
    chase=undefined
    hold(walk.character.getObjectByName('elbowR')!)
    // SL_51. It rains until the tourist has the bag.
    session.leave(false,true)
    Object.assign(target.anchor,{x:tourist.x,y:PAVING,z:tourist.z})
  }
  function give(){
    session.clear()
    step='idle'
    done=caught=true
    guests[1]!.gone=true
    hold(handOf(owner!.mesh))
    document.body.classList.remove('opening-active')
    owner!.greet()
    success()
    thanksIn=TUNE
    draw()
  }
  function start(){
    if(screenLost.shown||!session.near()||session.active||done||!ready())return false
    voice.stop()
    voice.prepare('m02-stolen','m02-thanks')
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      // The difficulty of the pause menu, as it is when the chase begins.
      level=readSettings().difficulty
      const {reach,slips,swerve}=levels[level]
      chase=pursuit(game,service,{...chaseRules,tackle:reach+swerve,disable:reach+swerve},(d,shaken)=>chasePace(d,far,level,shaken),slips,GRIP[level])
      step='approach'
      down=0
      if(walk.volume&&window.AudioContext)blow=sounds(()=>walk.volume,false)
      replay=finished()
      told=0
      time=took=0
      left=LIMIT[level]
      declined=failed=false
      document.body.classList.add('opening-active')
      draw()
    }catch(e){failed=true;leave();console.warn('M02',e)}
    return true
  }
  function run(dt:number){
    const feet=walk.feet!,from=last??{...feet},to={x:feet.x,y:feet.y,z:feet.z},turned=walk.character.rotation.y
    last=to
    const action=step==='grab'?'witness' as const:step==='stopped'?press>0?'recover' as const:undefined:
      step==='held'?press>0&&within()?'disable' as const:undefined:
      press>0||level==='easy'&&gap()<=TOUCH?walk.steady?'tackle' as const:'disable' as const:undefined
    const command=action&&(action==='witness'||within())?{token:game.read().token!,sequence:sequence++,actor:'player',
      target:action==='recover'?'tourist.gear':'pickup.runner',action}:undefined
    chase!.advance(dt,{
      controls:{area:step==='grab'?'fountain.north':'portales.chase',paused:false,cinematic:false,moving:true,touch:touch.matches,
        sheltered:false,reducedMotion:reduced.matches,aim:'third',lensClearance:3.6},
      focused:!document.hidden,onFoot:walk.onFoot,sprinting:walk.steady,from,to,facing:toward(to,turned),
      blocks:walk.blocks!,visible:()=>true,occupied:()=>false,safe:()=>true,
    },command)
  }
  /** SL_50. He breaks free, or the hand closes on nothing: the player stumbles. */
  function grapple(dt:number){
    const {shaken,distance,loose}=chase!.read()
    if(shaken>freed){freed=shaken;tripped=STUMBLE.free;missed=press=0;draw()}
    else if(press>0&&step==='chase'&&level!=='easy'&&tripped<=0&&loose<=0&&distance>HEAD_START&&gap()<LUNGE&&gap()>levels[level].reach+NEARLY){tripped=missed=STUMBLE.miss;press=0;draw()}
    tripped-=dt;missed=Math.max(-1.6,missed-dt);tipped-=dt
    walk.stumble(step==='chase'&&tripped>0?STUMBLE.pace:1)
    // The arm that had him, or had nothing.
    if(step==='chase'&&tripped>0&&!reduced.matches)walk.reach(grasp.set(at.x,at.y+1.15,at.z),Math.sin(Math.min(1,tripped/STUMBLE.free)*Math.PI))
    if(step==='chase'&&boxes.pass(distance,walk.feet!))tipped=2.5
  }
  /** Whoever stands beside the thief need not look straight at them. */
  function toward(p:Point,turned:number){
    const x=target.anchor.x-p.x,z=target.anchor.z-p.z,l=Math.hypot(x,z)
    return l<chaseRules.disable&&l>0?{x,z}:{x:-Math.sin(turned),z:-Math.cos(turned)}
  }
  /** Step round people in the way. */
  function dodge(dt:number,p:Point,dx:number,dz:number){
    let want=0
    for(const q of residents.people){
      if(q.gone)continue
      const u=q.x-p.x,v=q.z-p.z,ahead=u*dx+v*dz,across=u*-dz+v*dx
      if(ahead>-.4&&ahead<3&&Math.abs(across)<.75)want=across>0?-.75:.75
    }
    // SL_50. Close behind him, he swerves from side to side.
    const {swerve}=levels[level]
    if(!want&&swerve&&gap()<6)want=Math.sin(clock*4.4)*swerve
    if(want&&room(p.x-dz*want,p.z+dx*want,walk.blocks!)<.3)want=0
    side+=(want-side)*(1-Math.exp(-dt*6))
  }
  /** SL_53. One hand holds him. The other goes back, strikes, and he falls. */
  function arms(right:readonly [number,number,number],twist:number,weight:number,left:number){
    if(!walk.onFoot)return
    walk.brace({hands:[{at:[-.13,1.27,-.52],weight:weight*left,pole:[-.7,-.8,.2]},{at:[...right],weight,pole:[.7,-.7,.35]}],raised:0,side:twist,kick:0,pitch:0,hold:weight})
  }
  function strike(dt:number){
    // Not before both stand face to face.
    if(time<=dt&&walk.leading&&(wait+=dt)<.7){time=0;arms([.24,1.24,-.22],-.4,1,1);return}
    const {back,land,stop,fall,over}=BLOW,was=time-dt
    if(time<land){
      const b=smooth(time/back),f=smooth((time-back)/(land-back))
      arms([.24+.1*b-.36*f,1.24+.12*b+.12*f,-.22+.2*b-.58*f],-.4-1.1*b+3*f,1,1)
      return
    }
    if(was<land){blow?.play([{kind:'hit',who:1,power:15,x:0,y:0}]);drop()}
    const t=time-land-stop,out=smooth((t-.12)/.35)
    arms([-.02,1.48,-.6],1.5,1-out,1-smooth(t/.1))
    const before=down
    down=reduced.matches?1:Math.min(1,Math.max(0,t/fall))**1.7
    if(before<1&&down>=1)blow?.play([{kind:'fall',who:1,power:9,x:0,y:0}])
    if(time>=over){step='stopped';time=press=0;walk.lead(undefined)}
  }
  /** The bag falls beside him, where there is room. */
  function drop(){
    const x=Math.cos(yaw),z=-Math.sin(yaw),way=room(at.x+x*.8,at.z+z*.8,walk.blocks!)>=room(at.x-x*.8,at.z-z*.8,walk.blocks!)?.8:-.8
    scene.add(bag)
    bag.position.set(at.x+x*way,at.y+.31,at.z+z*way)
    bag.rotation.set(0,yaw+.6,0)
  }
  function move(dt:number){
    const before={x:at.x,z:at.z}
    clock+=dt
    if(step==='approach'){
      const l=Math.hypot(grab.x-lair.x,grab.z-lair.z),u=Math.min(1,(time*5.2)/l),x=lair.x+(grab.x-lair.x)*u,z=lair.z+(grab.z-lair.z)*u
      at.x=x;at.z=z;at.y=PAVING
      if(u===1){step='grab';time=0;voice.say('m02-stolen');if(thief)hold(thief.hand)}
    }else if(step==='chase'){
      const {position,phase}=chase!.read()
      if(phase==='lost'||phase==='escaped'||phase==='cancelled'){lose();return}
      dodge(dt,position,position.tx,position.tz)
      at.x=position.x-position.tz*side;at.z=position.z+position.tx*side;at.y=position.y
      took+=dt
      // Whoever already holds him has made it.
      if(phase!=='held'&&(left-=dt)<=0){lose();return}
      if(phase==='held'){
        step='held';time=press=0
        walk.lead({...stance(at,walk.feet!,(x,z)=>room(x,z,walk.blocks!)),face:{x:at.x,z:at.z}})
      }
    }else if(step==='held'){
      const {phase}=chase!.read()
      took+=dt
      if(phase==='secured'){step='hit';time=press=wait=0}
      else if(phase==='chase'){step='chase';walk.lead(undefined)}
    }else if(step==='hit')strike(dt)
    const vx=at.x-before.x,vz=at.z-before.z,moved=Math.hypot(vx,vz),speed=dt>0?Math.min(9,moved/dt):0
    const feet=walk.feet!
    const face=step==='hit'||step==='stopped'?yaw:step==='held'?Math.atan2(-(feet.x-at.x),-(feet.z-at.z)):step==='grab'?Math.atan2(-(tourist.x-at.x),-(tourist.z-at.z)):
      moved>.002?Math.atan2(-vx,-vz):yaw
    yaw+=turn(face-yaw)*(1-Math.exp(-dt*12))
    thief?.update(dt,at,yaw,speed,false,step==='chase'&&(tipped>2.1||chase!.read().loose>1.2),down,step==='held')
    if(step==='held')arms([.24,1.24,-.22],-.4,smooth(time/.3),1)
    Object.assign(guests[1]!,{x:at.x,z:at.z,yaw,speed,role:speed>.1?'walk':'browse'})
    Object.assign(target.anchor,step==='stopped'?{x:bag.position.x,y:at.y,z:bag.position.z}:{x:at.x,y:at.y,z:at.z})
  }
  const stolen=()=>tr('«¡Me robó el bolso! ¡Corre!»','“He took my bag! Run!”')
  function guide(){
    const away=Math.ceil(gap())
    switch(step){
      case 'approach':return tr('¡Cuidado! Viene por el bolso…','Watch out! He is after the bag…')
      case 'grab':return stolen()
      case 'held':return touch.matches?tr('¡Lo agarraste! Toca Golpear antes de que se suelte.','You have him! Tap Hit before he breaks free.'):tr('¡Lo agarraste! Pulsa E para golpearlo antes de que se suelte.','You have him! Press E to hit him before he breaks free.')
      case 'hit':return tr('¡Toma!','Take that!')
      case 'stopped':return touch.matches?tr('¡Ya no se levanta! Acércate al bolso y toca Recoger.','He is staying down! Go to the bag and tap Pick up.'):tr('¡Ya no se levanta! Acércate al bolso y pulsa E.','He is staying down! Go to the bag and press E.')
      case 'return':return tr('Devuélvele el bolso a la turista. Sigue el punto amarillo del mapa.','Give the bag back to the tourist. Follow the yellow dot on the map.')
    }
    // As long as her shout is heard.
    if(step==='chase'&&time<1.5)return stolen()
    const {shaken,loose}=chase!.read(),left=levels[level].slips-shaken
    if(left<0&&loose>0)return tr('¡Se soltó! Alcánzalo otra vez y golpéalo en cuanto lo agarres.','He broke free! Reach him again and hit him as soon as you have him.')
    if(shaken&&loose>0)return tr('¡Se soltó de un tirón! ','He broke free! ')+(left?tr('Todavía tiene fuerzas: alcánzalo otra vez.','He still has strength: reach him again.'):tr('Ya no le quedan fuerzas: la próxima lo atrapas.','He has no strength left: the next catch holds.'))
    if(missed>-1.6)return tr('¡Casi! Espera a tenerlo al alcance.','So close! Wait until he is within reach.')
    if(tipped>0)return touch.matches?tr('¡Tiró unas cajas! Toca Saltar o rodéalas.','He tipped some crates! Tap Jump or run round them.'):tr('¡Tiró unas cajas! Salta con Espacio o rodéalas.','He tipped some crates! Jump with Space or run round them.')
    if(target.near())return touch.matches?tr('¡Ahora! Toca Atrapar.','Now! Tap Catch.'):tr('¡Ahora! Pulsa E.','Now! Press E.')
    if((chase?.read().hidden??0)>1.5)return tr('No lo ves. Sigue el punto amarillo del mapa.','He is out of sight. Follow the yellow dot on the map.')
    if(chase!.read().distance-chase!.read().since>(shaken?50:level==='easy'?110:150)&&away<18)return tr('Se está cansando. ¡Ya casi!','He is getting tired. Almost there!')
    return touch.matches?tr('Síguelo. Lleva el círculo hasta el borde para esprintar.','Follow him. Push the circle past its edge to sprint.'):tr('Síguelo. Mantén Mayús para esprintar.','Follow him. Hold Shift to sprint.')
  }
  let shown=''
  function draw(){
    if(over)return
    const back=step==='return',active=session.active||back,near=session.near(),state=active?'active':done?'done':declined||!near?'away':'offer'
    const words=active?guide():'',away=active?Math.ceil(gap()):0,can=active&&within(),fresh=told>0&&state==='away'?news!():undefined,above=!!walk.feet&&walk.feet.y>3
    const signature=[state,screenLost.shown,step==='chase'?Math.ceil(left):0,near,ready(),words,readSettings().difficulty,step,fresh?.title,above,away,can,failed,done,document.documentElement.lang,touch.matches,state==='away'?Math.ceil(session.distance()):0].join('/')
    if(signature===shown)return
    shown=signature
    const storage=game.read().status
    const save=storage==='saved'?tr('Local','Local'):storage==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only')
    hud.dataset.state=state
    const key=touch.matches?'':'E · '
    act.hidden=!can&&!(touch.matches&&step==='chase'&&level!=='easy'&&away<=LUNGE)
    act.classList.toggle('ready',can)
    act.textContent=key+(step==='stopped'?tr('Recoger','Pick up'):step==='held'?tr('Golpear','Hit'):tr('Atrapar','Catch'))
    accept.hidden=active||state==='away'&&!near
    accept.disabled=!done&&(!near||!ready())
    accept.textContent=key+(done?tr('Ir al café','Go to the café'):state==='away'?tr('Hablar','Talk'):tr('Ayudar','Help'))
    decline.hidden=state==='away'||back
    decline.textContent=(touch.matches||!active?'':'Q · ')+(done?tr('Jugar otra vez','Play again'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
    label.textContent=fresh?tr('Misión 1 completa','Mission 1 complete')+'  ·  '+save:tr('Misión 2','Mission 2')+'  /  '+(replay?tr('Repetición','Replay'):tr('Plaza y portales','Plaza and arcades'))+'  ·  '+save
    title.textContent=fresh?fresh.title:back?tr('Tienes el bolso','You have the bag'):done?tr('Tienes una invitación','You are invited'):step==='held'?tr('¡Lo agarraste!','You have him!'):step==='hit'||step==='stopped'?tr('¡Al suelo!','Down he goes!'):step==='chase'?clockFace(left)+' · '+tr('Carterista a ','Pickpocket at ')+away+' m':tr('Atrapa al carterista','Tourist Takedown')
    const down=above?tr('Baja por la misma escalera y sigue el punto amarillo del mapa.','Go down by the same stairs and follow the yellow dot on the map.'):tr('Sigue el punto amarillo del mapa.','Follow the yellow dot on the map.')
    title.classList.toggle('hurry',step==='chase'&&left<=10)
    hint.textContent=active?words:fresh?fresh.text+'. '+tr('Ahora una turista necesita ayuda. ','Now a tourist needs help. ')+down:failed?tr('No se pudo iniciar','Could not start'):
      done?tr('«¡Mi bolso, gracias! ¡Y qué golpe! Mi primo Beto organiza un círculo de peleas: estás en la lista. Búscalo en el café del Pasaje de la Catedral, detrás de la Catedral.»','“My bag, thank you! And what a punch! My cousin Beto runs a fight circle, and you are on the list. Look for him in the café on Pasaje de la Catedral, behind the Cathedral.”')+' · '+Math.round(took)+' s · '+
        (replay?tr('Sin nuevos premios','No new rewards'):tr('Ganaste placaje y más resistencia, para las próximas misiones','You earned the tackle and more stamina, for the next missions')):
      !ready()?tr('Esperando a la turista','Waiting for the tourist'):
      state==='away'?tr('Turista · Norte de la pileta','Tourist · North of the fountain')+' · '+Math.ceil(session.distance())+' m. '+(near?'':down):
      tr('«Estoy de visita y ese hombre de rojo no deja de mirar mi bolso. ¿Me ayudas si intenta algo?»','“I am visiting, and that man in red keeps looking at my bag. Will you help me if he tries something?”')
    intro.hidden=state!=='offer'||!ready()||failed
    if(!intro.hidden){
      const steps=[
        touch.matches?tr('Si toma el bolso, corre tras él. Lleva el círculo hasta el borde para esprintar.','If he takes the bag, run after him. Push the circle past its edge to sprint.'):
          tr('Si toma el bolso, corre tras él. Mantén Mayús para esprintar.','If he takes the bag, run after him. Hold Shift to sprint.'),
        tr('<b>Tienes ','<b>You have ')+LIMIT[readSettings().difficulty]+tr(' segundos</b> para atraparlo. Si se acaba el tiempo o se escapa, pierdes y empiezas de cero.',' seconds</b> to catch him. If the time runs out or he gets away, you lose and start over.'),
        touch.matches?tr('Tira cajas a su paso. Toca Saltar o rodéalas.','He tips crates behind him. Tap Jump or run round them.'):tr('Tira cajas a su paso. Salta con Espacio o rodéalas.','He tips crates behind him. Jump with Space or run round them.'),
        (touch.matches?tr('A su lado, toca Atrapar. ','Beside him, tap Catch. '):tr('A su lado, pulsa E para atraparlo. ','Beside him, press E to catch him. '))+
          (levels[readSettings().difficulty].slips>1?tr('Es fuerte: se suelta dos veces.','He is strong: he breaks free twice.'):tr('Es fuerte: se suelta una vez.','He is strong: he breaks free once.')),
        touch.matches?tr('Cuando lo tengas agarrado, toca Golpear para tumbarlo. Luego recoge el bolso y devuélveselo.','Once you hold him, tap Hit to floor him. Then pick up the bag and bring it back.'):tr('Cuando lo tengas agarrado, pulsa E otra vez para tumbarlo de un golpe. Luego recoge el bolso y devuélveselo.','Once you hold him, press E again to floor him with a punch. Then pick up the bag and bring it back.')]
      intro.innerHTML='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+
        tr('Premio: placaje y más resistencia para las próximas misiones.','Reward: tackle and more stamina for the next missions.')+'</p>'
    }
  }
  function interact(){
    if(walk.paused||!walk.feet||preparation.signal.aborted)return false
    if(screenLost.shown){restart();return true}
    // While the job runs, E is only for the thief and the bag.
    if(session.active){press=.3;return true}
    if(over||step==='return')return false
    if(done){
      over=true
      voice.stop()
      hud.hidden=true
      boxes.root.visible=false
      pin.update(undefined)
      mark.update(undefined)
      onward?.(obstacles)
      return true
    }
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||over||step==='return'||screenLost.shown)return
    thanksIn=0
    voice.stop()
    if(done){
      done=declined=false
      replay=true
      leave()
    }else if(session.active)leave()
    else{declined=true;draw()}
  }
  accept.onclick=()=>{accept.blur();interact()}
  act.onclick=()=>{act.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  const obstacles=[...standing,{x:tourist.x,z:tourist.z,w:.24,d:.24,c:1,s:0,top:1.8}]
  let uninstall:(()=>void)|undefined
  function settle(more:readonly Block[]){
    if(preparation.signal.aborted||over)return
    uninstall=walk.install({spawn:anchor,obstacles:[...obstacles,...more],prompt:()=>'',interact,leave:()=>leave(),
      cameraAccess:()=>'none',onFootOnly:()=>session.active})
  }
  settle(boxes.blocks())
  preparation.defer(()=>uninstall?.())
  preparation.defer(()=>leave())
  const {signal}=preparation
  window.addEventListener('keydown',e=>{
    if(!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ'&&!done&&(session.active||session.near()))cancel()
  },{signal})
  document.addEventListener('game-language',()=>{if(screenLost.shown)announce();explain();draw()},{signal})
  draw()
  /** SL_74. How he is stopped, at one side and only for the first seconds of the chase. */
  let helped=0
  function explain(){
    const phone=touch.matches
    how.innerHTML='<b>'+tr('Cómo detenerlo','How to stop him')+'</b><ol>'+[
      phone?tr('Círculo hasta el borde: alcánzalo.','Circle past its edge: reach him.'):tr('Esprinta con <kbd>Mayús</kbd> y ponte a su lado.','Sprint with <kbd>Shift</kbd> and get beside him.'),
      phone?tr('Toca <kbd>Atrapar</kbd> para agarrarlo.','Tap <kbd>Catch</kbd> to grab him.'):tr('Pulsa <kbd>E</kbd> para agarrarlo.','Press <kbd>E</kbd> to grab him.'),
      phone?tr('Luego <kbd>Golpear</kbd> para tumbarlo.','Then <kbd>Hit</kbd> to floor him.'):tr('Pulsa <kbd>E</kbd> otra vez, enseguida, para tumbarlo.','Press <kbd>E</kbd> again at once to floor him.'),
    ].map(s=>'<li>'+s+'</li>').join('')+'</ol>'+tr('Si se suelta, alcánzalo y repite.','If he breaks free, reach him and do it again.')
  }
  let elapsed=0
  function update(dt:number,_nearby:Threat|null){
    if(signal.aborted||over)return
    if(told>0&&!walk.paused&&(told-=dt)<=0)draw()
    if(!over)pin.update(walk.feet,done||walk.paused||step==='return'||screenLost.shown)
    // The waypoint hides while its session is active, so this one takes over.
    target.active=!(step==='approach'||step==='grab'||step==='chase'||step==='stopped'||step==='return')
    target.label=step==='return'?tr('Turista','Tourist'):step==='stopped'?tr('Bolso','Bag'):tr('Carterista','Pickpocket')
    if(!over)mark.update(walk.feet,walk.paused)
    if(screenLost.shown&&!walk.feet)restart()
    hud.hidden=over||!walk.feet||screenLost.shown
    if(owner)owner.root.visible=!!walk.feet
    if(thief)thief.root.visible=!!walk.feet&&!caught
    // A pause must not count as one long step.
    if(!walk.feet&&step==='return')session.clear()
    if(walk.paused||!walk.feet){last=undefined;press=0;return}
    stage()
    if(step==='chase'||step==='held')helped=Math.max(0,helped-dt)
    else helped=0
    how.classList.toggle('shown',helped>0)
    if(thanksIn>0&&(thanksIn-=dt)<=0)voice.say('m02-thanks')
    // She asks once each time that the player comes to her, and not again after a loss.
    const asks=session.near()&&!session.active&&!done&&!declined&&!screenLost.shown&&step==='idle'&&ready()
    if(asks&&!asked){asked=true;voice.say('m02-offer')}
    else if(asked&&step==='idle'&&!done&&!session.active&&session.distance()>4){asked=false;voice.stop()}
    if(ready()){
      if(session.active&&chase){
        time+=dt
        press-=dt
        far=gap()
        if(step==='grab'&&time>.45||step==='chase'||step==='held'||step==='stopped'){
          const {phase}=chase.read()
          run(dt)
          grapple(dt)
          const now=chase.read().phase
          if(step==='grab'&&now==='chase'){step='chase';time=0;helped=HELP;explain()}
          if(now==='recovered'&&phase!=='recovered'){carry();draw()}
        }
        if(chase)move(dt)
      }else if(step==='return'){
        // The thief stays on the ground until nobody is near.
        thief!.update(dt,at,yaw,0,false,false,down)
        if(!caught&&Math.hypot(walk.feet.x-at.x,walk.feet.z-at.z)>25)caught=guests[1]!.gone=true
        if(gap()<=GIVE)give()
      }else thief!.update(dt,at,yaw,0)
      owner!.attend(step==='approach'||step==='grab'||step==='chase'||step==='held'||step==='hit'?{x:at.x,y:at.y+1.5,z:at.z}:session.near()&&walk.feet?walk.feet:null)
      owner!.update(dt)
    }
    boxes.update(dt)
    elapsed+=dt
    if(elapsed>.08){draw();elapsed=0}
  }
  return {birds:undefined,update}
}
