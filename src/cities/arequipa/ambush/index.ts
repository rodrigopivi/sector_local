import {voices} from '../../../voices'
import {success} from '../../../success'
import type {Preparation} from 'gen-core'
import {Vector3,type Mesh} from 'three/webgpu'
import {text as tr} from '../../../language'
import {readSettings} from '../../../settings'
import {looks} from '../../../residentLooks'
import {feathers} from '../../../feathers'
import {clearance} from '../../../pedestrians'
import {createNavigation} from '../../../residents/navigation'
import {createResident,ownShared,sharedFrom,type Resident} from '../../../residents/resident'
import {groundSampler,type Block} from '../../../traversal'
import type {setupWalk} from '../../../walk'
import {foldRules} from '../fold'
import type {openingSession} from '../opening'
import type {PlazaHost} from '../cleanPlaza'
import {lostScreen} from '../lost'
import {marks} from '../minimap'
import {solids} from '../pellets'
import {sounds} from '../ring/sounds'
import {createRunner} from '../runner'
import {BLOW} from '../takedown'
import {waypoint} from '../waypoint'
import {held,noises,pistols,streaks,street,van} from './figures'
import {STREET,bait,courier,door,drive,floorAt,furniture,levels,pistol,shootout,vanBlock,vans,type Level,type Point,type Side} from './rules'
import './ambush.css'

/** Metres from which the street is furnished, those from which a finished mission clears it, and how near the place of the meeting begins the trap. */
const NEAR=170,AWAY=70,TRAP=3.2
/** Seconds in which the vans arrive, those the first attacker waits for an answer, and how near a blow reaches him. */
const ARRIVE=3.4,PATIENCE={easy:7,normal:4.5,hard:3.2},REACH=2.3
/** SL_58. Metres from which the leader speaks, and what is said. The player goes on with a key, or after the seconds to read it. */
const FACE=2.5
const speech=():{who:'leader'|'player',voice:string,text:string}[]=>[
  {who:'leader',voice:'m05-halt',text:tr('¡Alto ahí! Así que eres tú quien anda repartiendo paquetes en nuestra zona.','Stop right there! So you are the one who delivers parcels in our area.')},
  {who:'player',voice:'m05-me',text:tr('Yo solo hago entregas. Recién me entero de lo que llevaban.','I only make deliveries. I have just learned what was in them.')},
  {who:'leader',voice:'m05-cartel',text:tr('¿Recién te enteras? Somos el cartel que controla esta ciudad. Aquí los paquetes reservados solo los repartimos nosotros.','You have just learned? We are the cartel that controls this city. Only we deliver reserved parcels here.')},
  {who:'leader',voice:'m05-pay',text:tr('Nos quitaste cuatro clientes en un día, y eso se paga. ¡Manos arriba!','You took four clients from us in one day, and you will pay for it. Hands up!')},
]
const reading=(s:string)=>Math.max(4,s.length*.075)
/** Seconds that somebody may be out of the street before they lose it. */
const FLEE=5
const smooth=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k)}

// SL_57. M05: the courier sends the player down a street, two vans close it, and only cover and a pistol taken from the first attacker get them out.
export function mountAmbush(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,preparation:Preparation,standing:readonly Block[]=[],asked=false,onward?:(blocks:readonly Block[])=>void){
  const {camera,scene,residents}=host,{game,service}=session,{signal}=preparation,ground=groundSampler()
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)'),low=()=>reduced.matches
  const finished=()=>game.read().completed.some(m=>m.id==='M05')
  type Step='idle'|'walk'|'trap'|'talk'|'thug'|'blow'|'fight'|'escape'|'done'
  let step:Step='idle',time=0,over=finished()&&!asked,replay=finished(),declined=false,failed=false,level:Level='normal'
  let fight:ReturnType<typeof shootout>|undefined,out=0,note='',noted=0,hot=0,struck=0,fallen=0,hits=0,waited=0,line=0,shownFor=0

  const pin=waypoint(scene,camera,session)
  const goal={id:'M05',anchor:{x:bait.x,y:floorAt(ground,bait),z:bait.z},label:'',active:false,near:()=>false,distance:()=>walk.feet?Math.hypot(walk.feet.x-bait.x,walk.feet.z-bait.z):Infinity}
  const mark=waypoint(scene,camera,goal)
  const hud=document.createElement('section')
  hud.className='clean-plaza ambush'
  hud.innerHTML=`<div class="hurt" aria-hidden="true"></div><div class="targets" aria-hidden="true"></div>
    <div class="brief"><div><small></small><strong></strong><span role="status"></span><div class="intro"></div></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div>
    <div class="state"><label></label><div class="life"><b></b></div><output></output></div>
    <button class="shoot"></button><button class="load"></button>`
  foldRules(hud,signal)
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span'),intro=find('.intro'),accept=find('.accept') as HTMLButtonElement,decline=find('.decline')
  const fire=find('.shoot'),load=find('.load'),life=find('.life b'),lifeName=find('.state label'),ammo=find('.state output'),hurt=find('.hurt'),targets=find('.targets')
  // A mission that is over never draws its card, so it must not begin in sight (SL_58).
  hud.hidden=true
  document.body.append(hud)
  const screenLost=lostScreen(()=>restart())
  preparation.defer(()=>{pin.dispose();mark.dispose();screenLost.dispose();hud.remove();document.body.classList.remove('opening-active')})

  // What the street needs. It is made in small parts once the player comes near.
  type Body={body:ReturnType<typeof createRunner>,gun:Mesh,guest:Guest,dot:{x:number,z:number,patrol:true},tag:HTMLElement}
  type Guest={x:number,z:number,yaw:number,speed:number,role:'walk'|'browse',gone:boolean}
  const guns=pistols(),lines=streaks(scene),dust=feathers(90),noise=noises(()=>walk.volume),blow=sounds(()=>walk.volume,false)
  scene.add(dust.mesh)
  const bodies:Body[]=[],guests:Guest[]=[]
  let giver:Resident|undefined,assets:ReturnType<typeof ownShared>|undefined,cast:ReturnType<typeof looks>|undefined,props:ReturnType<typeof street>|undefined
  let cars:Record<Side,ReturnType<typeof van>>|undefined,parkedVans=false,weapon:ReturnType<typeof held>|undefined
  const most=Math.max(...Object.values(levels).map(l=>l.waves.reduce((n,w)=>n+w.length,0)))+1
  function welcome(){
    const guest:Guest={x:0,z:0,yaw:0,speed:0,role:'browse',gone:true}
    guests.push(guest);residents.guests.push(guest)
    return guest
  }
  const stand=Object.assign(welcome(),{x:courier.x,z:courier.z,yaw:courier.yaw}),drivers={north:welcome(),south:welcome()}
  function strike(){
    // Everything that belongs to the mission leaves the street.
    for(const b of bodies){marks.delete(b);b.guest.gone=true;b.body.dispose();b.tag.remove()}
    bodies.length=0
    props?.dispose();props=undefined
    for(const c of cars?Object.values(cars):[])c.dispose()
    cars=undefined;parkedVans=false
    giver?.dispose();giver=undefined
    stand.gone=drivers.north.gone=drivers.south.gone=true
  }
  preparation.defer(()=>{
    strike();weapon?.dispose();guns.dispose();lines.dispose();noise.dispose();blow?.close();assets?.dispose()
    dust.dispose()
    for(const g of guests){const i=residents.guests.indexOf(g);if(i>=0)residents.guests.splice(i,1)}
  })
  const ready=()=>!!giver&&!!props&&!!cars&&bodies.length===most&&residents.ready
  function stage(){
    if(failed||over||ready()||session.distance()>NEAR)return
    try{
      if(!assets){
        const data=host.data(),lent=data&&sharedFrom(residents,data)
        if(!lent)return
        assets=ownShared(lent);cast=looks(60,23)
        return
      }
      if(!props){props=street(scene,ground);settle();return}
      if(!cars){
        cars={north:van(0x39424f,true),south:van(0x47383a,true)}
        for(const c of Object.values(cars)){c.root.visible=false;scene.add(c.root)}
        return
      }
      if(!giver){
        // The courier of M04, in the same green.
        const men=cast!.filter(l=>l.sex&&l.age>=22&&l.age<58)
        giver=createResident({id:'courier.night',look:{...men[1]!,style:'plain',top:0x2f8f4e,bottom:0x23272e,hat:null},transform:{x:courier.x,y:floorAt(ground,courier),z:courier.z,yaw:courier.yaw},
          gesture:'wave',idleLook:true,seeds:{idle:171}},assets.shared,{reduced:low})
        scene.add(giver.root);settle()
        return
      }
      if(bodies.length>=most)return
      const n=bodies.length,able=cast!.filter(l=>l.sex&&l.age>=22&&l.age<52),tops=[0x8c2a2c,0x7d7f86,0x8a6a45,0x4f6c8c]
      const body=createRunner('cartel.'+n,{...able[(n*3+2)%able.length]!,style:'plain',top:tops[n%4]!,bottom:0x3b3f47,hat:null},assets.shared,low)
      const gun=guns.hand(guns.make(),.27),tag=document.createElement('em')
      body.hand.add(gun);body.root.visible=false
      tag.textContent='!';tag.hidden=true;targets.append(tag)
      scene.add(body.root)
      bodies.push({body,gun,guest:welcome(),dot:{x:0,z:0,patrol:true},tag})
    }catch(e){failed=true;console.warn('M05',e);draw()}
  }

  let left:Block[]=[],passed=false
  function settle(){
    if(passed)return
    const near=walk.feet
    const obstacles:Block[]=standing.filter(b=>near&&Math.hypot(b.x-near.x,b.z-near.z)<45)
    if(giver)obstacles.push({x:courier.x,z:courier.z,w:.24,d:.24,c:1,s:0,top:floorAt(ground,courier)+1.8})
    if(props)obstacles.push(...furniture(ground))
    if(parkedVans)obstacles.push(vanBlock(vans.north.to,ground),vanBlock(vans.south.to,ground))
    left=obstacles
    uninstall=walk.install({spawn:session.anchor,obstacles,prompt:()=>step==='talk'&&facing?tr('Seguir','Go on'):step==='thug'&&can()?tr('Golpear','Strike'):'',interact,leave,scatter:shoot,reload,sidearm:true,
      cameraAccess:()=>step==='fight'?'shoulder':'none',onFootOnly:()=>session.active})
  }
  let uninstall=()=>{}
  settle()
  preparation.defer(()=>uninstall())
  preparation.defer(()=>leave())

  /** The first attacker, who holds up the player. */
  const thug={x:0,y:0,z:0,yaw:0,speed:0}
  let facing=false
  // SL_65, SL_75. The courier again, the leader, the player, and what his people call to each other in the fight.
  const voice=voices()
  let shout=''
  preparation.defer(voice.dispose)
  const gap=()=>walk.feet?Math.hypot(walk.feet.x-thug.x,walk.feet.z-thug.z):Infinity
  const can=()=>walk.onFoot&&gap()<REACH
  function clear(){
    fight=undefined;facing=false
    weapon?.dispose();weapon=undefined
    walk.lead(undefined);walk.stumble()
    for(const b of bodies){b.body.root.visible=false;b.guest.gone=true;b.gun.visible=true;b.tag.hidden=true;marks.delete(b)}
    for(const [side,c] of cars?Object.entries(cars) as [Side,ReturnType<typeof van>][]:[]){c.root.visible=false;drivers[side].gone=true}
    hurt.style.opacity='0'
    if(parkedVans){parkedVans=false;settle()}
    document.body.classList.remove('opening-active')
  }
  function leave(toStart=false){
    if(over||step==='done')return
    clear()
    step='idle'
    session.leave(toStart)
    if(finished())close()
    else draw()
  }
  function close(){
    over=true;step='idle'
    clear()
    if(asked){
      asked=false
      const url=new URL(location.href)
      url.searchParams.delete('replay')
      history.replaceState(history.state,'',url)
    }
    pin.update(undefined);mark.update(undefined)
    hud.hidden=true
  }
  let reason:'shot'|'fled'|'slow'='shot'
  function lose(why:typeof reason){
    reason=why
    leave(true)
    walk.stumble(0)
    announce()
  }
  function announce(){
    screenLost.show(reason==='fled'?tr('Dejaste la calle y te alcanzaron.','You left the street and they caught you.'):reason==='slow'?tr('El primer atacante te disparó.','The first attacker shot you.'):
      tr('Te hirieron demasiadas veces.','You were hit too many times.'),
      tr('La misión empieza otra vez desde el principio, con el repartidor.','The mission begins again from the start, with the courier.')+(level==='easy'?'':tr(' En la pausa puedes bajar la dificultad.',' You can lower the difficulty in the pause menu.')),touch.matches?'':'E · ')
    hud.hidden=true
  }
  function restart(){
    if(walk.paused||!screenLost.shown)return
    screenLost.hide();walk.stumble();declined=false
    draw()
  }
  function go(next:Step){step=next;time=0;draw()}
  function start(){
    if(screenLost.shown||!session.near()||session.active||!ready())return false
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      level=readSettings().difficulty
      replay=finished();declined=failed=false;hits=out=0
      giver!.greet()
      document.body.classList.add('opening-active')
      go('walk')
    }catch(e){failed=true;leave();console.warn('M05',e)}
    return true
  }
  function say(s:string,seconds=3){note=s;noted=seconds}
  function place(side:Side,t:number){
    const p=drive(vans[side],t),c=cars![side].root,g=drivers[side],pitch=(floorAt(ground,{x:p.x+Math.cos(p.yaw)*1.5,z:p.z-Math.sin(p.yaw)*1.5})-floorAt(ground,{x:p.x-Math.cos(p.yaw)*1.5,z:p.z+Math.sin(p.yaw)*1.5}))/3
    c.visible=true
    c.position.set(p.x,floorAt(ground,p),p.z)
    // The nose dips a little while it brakes.
    c.rotation.set(0,p.yaw,Math.atan(pitch)+(t>.55&&t<1&&!reduced.matches?Math.sin((t-.55)/.45*Math.PI)*.022:0),'YXZ')
    Object.assign(g,{x:p.x,z:p.z,yaw:p.yaw+Math.PI/2,speed:p.speed*12,role:'walk',gone:false})
  }
  /** The fight begins once the vans stand, so that everybody finds the way round them. */
  function begin(){
    const all=solids(walk.blocks!).filter(b=>Math.hypot(b.x-bait.x,b.z-bait.z)<60+Math.hypot(Math.min(b.w,60),Math.min(b.d,60)))
    const nav=createNavigation({ground,clear:(x,z)=>clearance(x,z,all),bounds:{x0:-64,x1:-48,z0:-126,z1:-68}},{climb:.2})
    fight=shootout(level,ground,all,nav)
    weapon=held(walk.character,guns.make())
    hot=out=0;shout=''
    go('fight')
    say(tr('Tomaste su pistola. ¡Vienen más: cúbrete detrás de las cajas!','You took his pistol. More are coming: take cover behind the crates!'),4.5)
  }
  const eye=new Vector3(),dir=new Vector3(),hand=new Vector3()
  function shoot(){
    if(step!=='fight'||!fight||walk.paused||!walk.feet||!walk.onFoot)return
    camera.updateMatrixWorld()
    camera.getWorldPosition(eye);camera.getWorldDirection(dir)
    const feet=walk.feet
    // From the shoulder on. What stands between the camera and the player does not count.
    const skip=Math.max(0,(feet.x-eye.x)*dir.x+(feet.z-eye.z)*dir.z)
    eye.addScaledVector(dir,skip)
    hand.set(feet.x+dir.x*.3,feet.y+1.42,feet.z+dir.z*.3)
    if(touch.matches||level==='easy')assist()
    const hit=fight.shoot(eye,dir,hand)
    if(hit==='empty'){noise.empty();noise.reload();return}
    if(!hit)return
    weapon?.fire();noise.shot(0)
    if(!fight.rounds)noise.reload()
    const muzzle={x:hand.x+dir.x*.4,y:hand.y+dir.y*.4,z:hand.z+dir.z*.4},far=Math.hypot(hit.at.x-eye.x,hit.at.z-eye.z)
    lines.show(muzzle,hit.at);dust.burst(muzzle,false,0x6e6a66,3)
    if(hit.what==='stone'){dust.burst(hit.at,false,0xb9ab95,7);noise.strike(far)}
    if(hit.what==='person'){
      hits++;hot=.35;dust.burst(hit.at,false,0x5a4a44,4)
      blow?.play([{kind:'hit',who:1,power:hit.down?12:6,x:0,y:0}])
    }
  }
  /** By touch, and on Easy, the sight goes to somebody who is almost in it. */
  function assist(){
    let best=touch.matches?.075:.04,to:Vector3|undefined
    for(const p of fight!.people)if(p.mood!=='down'){
      const v=new Vector3(p.at.x-eye.x,p.at.y+1.12-eye.y,p.at.z-eye.z),a=v.normalize().angleTo(dir)
      if(a<best){best=a;to=v}
    }
    if(to)dir.copy(to)
  }
  function reload(){if(step==='fight'&&!walk.paused&&fight?.reload())noise.reload()}

  function arms(right:readonly [number,number,number],twist:number,weight:number){
    if(walk.onFoot)walk.brace({hands:[{at:[-.13,1.27,-.42],weight:weight*.6,pole:[-.7,-.8,.2]},{at:[...right],weight,pole:[.7,-.7,.35]}],raised:0,side:twist,kick:0,pitch:0,hold:weight})
  }
  /** The next words. After the last one he comes closer, and the player may strike. */
  function next(){
    if(step!=='talk'||!facing)return
    shownFor=0
    if(++line<speech().length){draw();return}
    facing=false
    walk.lead(undefined)
    out=0
    go('thug')
  }
  function punch(){
    if(step!=='thug'||!can())return
    const f=walk.feet!,x=f.x-thug.x,z=f.z-thug.z,l=Math.hypot(x,z)||1
    walk.stumble()
    walk.lead({x:thug.x+x/l*.92,z:thug.z+z/l*.92,face:{x:thug.x,z:thug.z}})
    waited=0
    go('blow')
  }
  /** As in M02 (SL_53): the arm goes back, strikes, and he falls. Then his pistol is ours. */
  function striking(dt:number){
    const {back,land,stop,fall,over:end}=BLOW,was=time-dt
    if(was<=0&&walk.leading&&(waited+=dt)<.6){time=0;return}
    if(time<land){
      const b=smooth(time/back),f=smooth((time-back)/(land-back))
      arms([.24+.1*b-.36*f,1.24+.12*b+.12*f,-.22+.2*b-.58*f],-.4-1.1*b+3*f,1)
      return
    }
    if(was<land){blow?.play([{kind:'hit',who:1,power:15,x:0,y:0}]);bodies[0]!.gun.visible=false}
    const t=time-land-stop,before=fallen
    arms([-.02,1.48,-.6],1.5,1-smooth((t-.12)/.35))
    fallen=reduced.matches?1:Math.min(1,Math.max(0,t/fall))**1.7
    if(before<1&&fallen>=1)blow?.play([{kind:'fall',who:1,power:9,x:0,y:0}])
    if(time>=end){walk.lead(undefined);begin()}
  }

  function guide(){
    const away=walk.feet?Math.hypot(walk.feet.x-bait.x,walk.feet.z-bait.z)>STREET:false
    switch(step){
      case 'walk':return tr('Sigue el punto amarillo: tu cliente espera a mitad de la cuadra.','Follow the yellow dot: your client waits half way down the street.')
      case 'trap':return tr('¡Es una trampa! Dos camionetas cierran la calle.','It is a trap! Two vans close the street.')
      case 'talk':return facing?tr('«','“')+speech()[line]!.text+tr('»','”'):tr('Bajan de las camionetas. Alguien viene a hablarte…','They get out of the vans. Somebody comes to talk to you…')
      case 'thug':return can()?(touch.matches?tr('¡Ahora! Toca Golpear.','Now! Tap Strike.'):tr('¡Ahora! Golpéalo con E.','Now! Strike him with E.')):tr('Va a dispararte. Espera a que se acerque un paso más.','He is about to shoot. Let him come one step closer.')
      case 'blow':return tr('¡Quítale la pistola!','Take his pistol!')
      case 'escape':return tr('«¡Vámonos! ¡Vámonos de aquí!» ¡Los venciste! La última camioneta huye.','“Let us go! Out of here!” You beat them! The last van runs away.')
    }
    if(away)return tr('¡Vuelve a la calle! ','Back to the street! ')+Math.ceil(FLEE-out)
    if(noted>0)return note
    if(fight!.health<40)return tr('Estás herido. Quédate detrás de las cajas hasta recuperarte.','You are hurt. Stay behind the crates until you recover.')
    if(fight!.loaded<1)return tr('Recargando… no salgas todavía.','Loading… do not come out yet.')
    return touch.matches?tr('Pon el punto sobre un atacante y toca Disparar. «!» = te está apuntando.','Put the dot on an attacker and tap Shoot. “!” = they aim at you.'):
      tr('Clic: disparar · R: recargar · Ratón: apuntar. «!» = te está apuntando.','Click: shoot · R: reload · Mouse: aim. “!” = they aim at you.')
  }
  let shown=''
  function draw(){
    if(over)return
    const active=session.active&&step!=='done',done=step==='done',near=session.near(),state=active?'active':done?'done':declined||!near?'away':'offer'
    const words=active?guide():'',away=state==='away'?Math.ceil(session.distance()):0,left=fight?.left??0
    const signature=[state,step,near,ready(),words,away,left,fight?.rounds,fight?.loaded===1,Math.ceil(fight?.health??0),failed,screenLost.shown,readSettings().difficulty,document.documentElement.lang,touch.matches].join('/')
    if(signature===shown)return
    shown=signature
    const status=game.read().status,save=status==='saved'?tr('Local','Local'):status==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only'),key=touch.matches?'':'E · '
    hud.dataset.state=state
    hud.classList.toggle('armed',step==='fight')
    hud.classList.toggle('talking',step==='talk'&&facing)
    label.textContent=tr('Misión 5','Mission 5')+'  /  '+(replay?tr('Repetición','Replay'):tr('Centro · Noche','Downtown · Night'))+'  ·  '+save
    title.textContent=step==='fight'?tr('Atacantes: ','Attackers: ')+left:step==='talk'&&facing?(speech()[line]!.who==='player'?tr('Tú','You'):tr('Jefe del cartel','Cartel leader')):step==='trap'||step==='talk'||step==='thug'||step==='blow'?tr('¡Emboscada!','Ambush!'):done?tr('Sobreviviste','You survived'):tr('Territorio ajeno','Turf Violation')
    accept.hidden=active||state==='away'&&!near
    accept.disabled=!done&&(!near||!ready())
    accept.textContent=key+(done?tr('Continuar','Continue'):state==='away'?tr('Hablar','Talk'):tr('Aceptar','Accept'))
    decline.hidden=state==='away'&&!replay
    decline.textContent=(touch.matches||state==='offer'&&!replay?'':'Q · ')+(done?tr('Jugar otra vez','Play again'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
    hint.textContent=active?words:failed?tr('No se pudo iniciar','Could not start'):
      done?tr('En la camioneta que quedó hay un mapa de los techos de la plaza, con cruces. Alguien vigila desde arriba.','In the van that stayed there is a map of the roofs of the plaza, with crosses. Somebody watches from above.'):
      state==='away'?tr('El repartidor · Calle al oeste de la Catedral','The courier · Street west of the Cathedral')+' · '+away+' m. '+(near?'':tr('Sigue el punto amarillo del mapa.','Follow the yellow dot on the map.')):
      !ready()?tr('Preparando…','Preparing…'):
      tr('«Tengo un último cliente para ti, aquí nomás, en esta calle. Pero anda con cuidado: hay gente furiosa porque repartimos en su zona.»','“I have one last client for you, right here, down this street. But be careful: some people are furious that we deliver in their area.”')
    intro.hidden=!(state==='offer'&&ready()&&!failed||done)
    if(state==='offer'&&!intro.hidden){
      const steps=[
        tr('Camina hasta el punto amarillo, a mitad de la cuadra.','Walk to the yellow dot, half way down the street.'),
        touch.matches?tr('Si alguien te amenaza, espera a que se acerque y toca Golpear.','If somebody threatens you, let them come close and tap Strike.'):tr('Si alguien te amenaza, espera a que se acerque y golpéalo con E.','If somebody threatens you, let them come close and strike them with E.'),
        tr('<b>Cúbrete.</b> Detrás de las cajas y las camionetas no te alcanzan las balas. Asómate solo para disparar.','<b>Take cover.</b> Behind the crates and the vans no bullet reaches you. Come out only to shoot.'),
        tr('Tus heridas se curan si pasas unos segundos a cubierto.','Your wounds heal after some seconds behind cover.'),
        tr('Si te hieren demasiado o huyes de la calle, pierdes y empiezas de cero.','If you are hurt too much, or run from the street, you lose and start over.')]
      intro.innerHTML='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+(replay?tr('Repetición sin premios.','Replay without rewards.'):tr('Premio: una pistola de 9 mm.','Reward: a 9 mm pistol.'))+'</p>'
    }else if(done)intro.innerHTML='<p>'+(replay?tr('Repetición sin premios adicionales.','Replay completed without extra rewards.'):tr('Ganaste la pistola de 9 mm.','You earned the 9 mm pistol.'))+'</p><p>'+
      tr('Toño te busca en la plaza, junto al portal sur.','Toño looks for you in the plaza, by the south portal.')+'</p>'
    if(fight){
      lifeName.textContent=tr('Salud','Health')
      life.style.transform=`scaleX(${fight.health/100})`
      life.classList.toggle('low',fight.health<40)
      ammo.textContent=fight.loaded<1?tr('Recargando…','Loading…'):fight.rounds+' / '+pistol.magazine
    }
    fire.textContent=tr('Disparar','Shoot')
    load.textContent=tr('Recargar','Reload')
  }
  function interact(){
    if(walk.paused||!walk.feet||signal.aborted||over)return false
    if(screenLost.shown){restart();return true}
    if(step==='talk'){next();return true}
    if(step==='thug'){punch();return true}
    if(step==='done'){close();return true}
    if(session.active)return true
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||over||screenLost.shown)return
    if(step==='done'){step='idle';declined=false;replay=true;draw()}
    else if(step==='idle'){if(finished())close();else{declined=true;draw()}}
    else if(step!=='escape')leave()
  }
  accept.onclick=()=>{accept.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  // By touch a shot leaves when the finger comes down, and the other hand goes on aiming.
  fire.addEventListener('pointerdown',e=>{e.preventDefault();shoot()})
  load.addEventListener('pointerdown',e=>{e.preventDefault();reload()})
  window.addEventListener('keydown',e=>{
    if(over||!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ'&&(step!=='idle'||replay||session.near()))cancel()
    if(e.code==='KeyZ')shoot()
  },{signal})
  document.addEventListener('game-language',()=>{if(screenLost.shown)announce();draw()},{signal})
  draw()

  const screen=new Vector3()
  function people(dt:number){
    for(const [i,b] of bodies.entries()){
      if(i===0){
        const show=step==='talk'||step==='thug'||step==='blow'||step==='fight'||step==='escape'||step==='done'
        b.body.root.visible=show
        if(show)b.body.update(dt,thug,thug.yaw,thug.speed,false,step==='thug'||step==='talk'&&line===speech().length-1,fallen)
        b.guest.gone=!show||fallen>0
        Object.assign(b.guest,{x:thug.x,z:thug.z,yaw:thug.yaw,speed:thug.speed,role:thug.speed>.1?'walk':'browse'})
        continue
      }
      const p=fight?.people[i-1]
      if(!p){
        b.tag.hidden=true
        // Those of the first wave stand beside the van while their leader talks. The fight finds them there.
        const waits=(step==='talk'||step==='thug'||step==='blow'||step==='fight')&&i<=levels[level].waves[0].length
        b.body.root.visible=waits;b.guest.gone=!waits
        if(waits){
          const d=door('north',i-1),f=walk.feet!,yaw=Math.atan2(d.x-f.x,d.z-f.z)
          b.body.update(dt,{...d,y:floorAt(ground,d)},yaw,0)
          Object.assign(b.guest,{x:d.x,z:d.z,yaw,speed:0,role:'browse'})
        }
        continue
      }
      b.body.root.visible=true
      // Somebody who is struck leans back for a moment.
      b.body.update(dt,p.at,p.yaw,p.speed,false,p.arm,p.mood==='down'?p.fallen**1.5:p.struck<.3?.1*Math.sin(p.struck/.3*Math.PI):0)
      const up=p.mood!=='down'
      b.guest.gone=!up
      Object.assign(b.guest,{x:p.at.x,z:p.at.z,yaw:p.yaw,speed:p.speed,role:p.speed>.1?'walk':'browse'})
      if(up)marks.set(b,Object.assign(b.dot,{x:p.at.x,z:p.at.z}));else marks.delete(b)
      const aims=up&&(p.mood==='aim'||p.mood==='shoot')
      screen.set(p.at.x,p.at.y+2,p.at.z).project(camera)
      b.tag.hidden=!aims||screen.z>1||screen.z<0||Math.abs(screen.x)>.96||Math.abs(screen.y)>.92
      if(!b.tag.hidden){b.tag.style.left=50+50*screen.x+'%';b.tag.style.top=50-50*screen.y+'%'}
    }
  }
  function shootingOut(dt:number,feet:Point){
    const f=fight!
    for(const e of f.step(dt,feet))switch(e.kind){
      case 'wave':shout=shout==='m05-there'?'m05-round':'m05-there';say((shout==='m05-there'?tr('«¡Ahí está! ¡Que no se escape!» ','“There! Do not let him get away!” '):tr('«¡Rodéenlo! ¡Por el otro lado!» ','“Surround him! The other side!” '))+(e.side==='south'?tr('¡Vienen por el lado de la plaza!','They come from the side of the plaza!'):e.side==='north'?tr('¡Bajan de la camioneta del fondo!','They get out of the far van!'):tr('¡Vienen por los dos lados!','They come from both sides!')),4);break
      case 'shot':{
        const far=Math.hypot(e.from.x-feet.x,e.from.z-feet.z)
        noise.shot(far);lines.show(e.from,e.to);dust.burst(e.from,false,0x6e6a66,3)
        if(e.hit){struck=1;noise.hurt()}else{dust.burst(e.to,false,0xb9ab95,5);noise.strike(Math.hypot(e.to.x-feet.x,e.to.z-feet.z))}
        break
      }
      case 'down':blow?.play([{kind:'fall',who:1,power:9,x:0,y:0}]);break
      case 'won':weapon?.dispose();weapon=undefined;go('escape');noise.engine(3);return
      case 'lost':lose('shot');return
    }
    weapon&&walk.brace(weapon.update(camera,dt,walk.shoulderSide,f.loaded<1,reduced.matches))
    out=Math.hypot(feet.x-bait.x,feet.z-bait.z)>STREET?out+dt:0
    if(out>FLEE)lose('fled')
  }
  function win(){
    const token=game.read().token
    if(!token||!service.allows(token,'ambush',{area:'alley',paused:false,cinematic:false,moving:false,touch:touch.matches,reducedMotion:reduced.matches,sheltered:false,aim:'third',lensClearance:3.6})||
      !game.dispatch(token,'ambushSurvived')){failed=true;leave();return}
    // The people and the van stay where they are. The night ends.
    step='done'
    success()
    session.leave()
    document.body.classList.remove('opening-active')
    draw()
  }
  function act(dt:number,feet:Point){
    time+=dt
    switch(step){
      case 'walk':if(goal.distance()<TRAP){noise.engine(ARRIVE);walk.stumble(.35);go('trap')}break
      case 'trap':
        // Everybody looks at the headlights.
        walk.view(Math.atan2(feet.x-vans.north.to.x,feet.z-vans.north.to.z),dt)
        for(const side of ['north','south'] as const)place(side,time/ARRIVE-(side==='south'?.12:0))
        if(time>ARRIVE*1.14){
          parkedVans=true;settle()
          const v=vans.north.to
          Object.assign(thug,{x:v.x+2,z:v.z+2.9,yaw:Math.PI,speed:0});thug.y=floorAt(ground,thug);fallen=0
          line=shownFor=0;facing=false
          go('talk')
        }
        break
      case 'talk':
      case 'thug':{
        const x=feet.x-thug.x,z=feet.z-thug.z,l=Math.hypot(x,z)||1,want=Math.atan2(-x,-z)
        thug.yaw+=Math.atan2(Math.sin(want-thug.yaw),Math.cos(want-thug.yaw))*(1-Math.exp(-dt*8))
        const to=step==='talk'?FACE:1.6
        thug.speed=l>to+.1?l>7?3:1.7:0
        if(thug.speed){const s=Math.min(l-to,thug.speed*dt);thug.x+=x/l*s;thug.z+=z/l*s;thug.y=floorAt(ground,thug);time=Math.min(time,12)}
        // From a little to the side, so that the player does not hide him.
        if(l>2.7)walk.view(Math.atan2(-x,-z)+Math.PI+.42,dt)
        if(step==='talk'){
          if(!facing&&!thug.speed&&walk.onFoot){
            facing=true;shownFor=0
            walk.lead({x:feet.x,z:feet.z,face:{x:thug.x,z:thug.z}})
            draw()
          }else if(facing&&(shownFor+=dt)>reading(speech()[line]!.text)&&(!voice.heard||shownFor>20))next()
          break
        }
        // He waits for a moment once he is near, and not for ever before that.
        if(!thug.speed)out+=dt
        if(out>PATIENCE[level]||time>=12&&l>12)lose('slow')
        break
      }
      case 'blow':striking(dt);break
      case 'fight':
        // After the blow the view goes back to where they come from.
        if(time<.9)walk.view(Math.atan2(feet.x-vans.north.to.x,feet.z-vans.north.to.z),dt)
        shootingOut(dt,feet);break
      case 'escape':
        // The way it came, backwards.
        place('north',1-smooth(time/3.6))
        if(time>.2&&parkedVans){parkedVans=false;settle()}
        if(time>3.8){cars!.north.root.visible=false;drivers.north.gone=true;win()}
    }
  }
  /** The mission is over. Its street is cleared once the player is far. */
  function farewell(){
    const feet=walk.feet
    // SL_66. The next mission takes over the walk. This street stays as it is, because its crates still stand in the way.
    if(passed)return
    if(feet&&onward){passed=true;onward(left);return}
    if(!feet||!props||Math.hypot(feet.x-bait.x,feet.z-bait.z)<AWAY)return
    strike();settle()
  }
  let elapsed=0
  function update(dt:number){
    if(signal.aborted)return
    const feet=walk.feet
    if(over){farewell();if(feet&&!walk.paused){giver?.update(dt);lines.update(dt);dust.update(dt)}return}
    if(screenLost.shown&&!feet)restart()
    goal.label=tr('Cliente','Client')
    pin.update(feet,walk.paused||step!=='idle'||screenLost.shown)
    mark.update(feet,walk.paused||step!=='walk')
    hud.hidden=!feet||screenLost.shown
    if(feet&&walk.paused)return
    if(step!=='idle')voice.prepare(...speech().map(l=>l.voice),'m05-there','m05-round','m05-away')
    voice.follow(step==='talk'&&facing?speech()[line]!.voice:step==='fight'?shout:step==='escape'?'m05-away':feet&&step==='idle'&&session.near()&&!declined&&!failed&&!screenLost.shown&&ready()?'m05-offer':'',step!=='idle')
    if(!feet)return
    stage()
    if(giver){
      giver.root.visible=Math.hypot(courier.x-feet.x,courier.z-feet.z)<90;stand.gone=!giver.root.visible
      giver.attend(session.near()?{x:feet.x,y:feet.y+1.5,z:feet.z}:null);giver.update(dt)
    }
    if(session.active)act(dt,feet)
    if(step!=='idle')people(dt)
    lines.update(dt);dust.update(dt)
    noted=Math.max(0,noted-dt)
    // The edge of the picture darkens slowly, and never blinks.
    struck=Math.max(0,struck-dt*.8);hot=Math.max(0,hot-dt)
    const pain=fight&&step==='fight'?Math.max(struck*.45,(1-fight.health/100)*.75):0,now=+(hurt.style.opacity||0)
    if(Math.abs(pain-now)>.004)hurt.style.opacity=(now+(pain-now)*(1-Math.exp(-dt*6))).toFixed(3)
    hud.classList.toggle('hot',hot>0)
    elapsed+=dt
    if(elapsed>.08){draw();elapsed=0}
  }
  return {update,get fight(){return fight},get step(){return step}}
}
