import {voices} from '../../../voices'
import {success} from '../../../success'
import type {Preparation} from 'gen-core'
import type {Mesh} from 'three/webgpu'
import {text as tr} from '../../../language'
import {readSettings} from '../../../settings'
import {looks} from '../../../residentLooks'
import {PAVING} from '../../../pigeons'
import {createResident,ownShared,sharedFrom,type Resident} from '../../../residents/resident'
import {groundSampler,type Block} from '../../../traversal'
import type {setupWalk} from '../../../walk'
import {foldRules} from '../fold'
import type {openingSession} from '../opening'
import type {PlazaHost} from '../cleanPlaza'
import {marks} from '../minimap'
import {createRunner} from '../runner'
import {pay,soles} from '../savings'
import {waypoint} from '../waypoint'
import {backpack} from './backpack'
import {clientLook,dressClient,type Dressed} from './clients'
import {watched,whistle} from './figures'
import {dressed,police} from './police'
import {meet,recordings,names,parcel,talk,type Meeting} from './meeting'
import {REACH,beats,clients,giver,levels,limit,round,type Level} from './rules'
import './express.css'

/** Metres from which a police officer is drawn. Beyond them they still walk. */
const SEEN=85
/** Metres from which the people of a finished mission leave. */
const AWAY=45
/** Metres between two places from which a delivery can go on. */
const STRIDE=20
/** Metres from a client at which the clock goes on without a delivery. */
const AGAIN=7
/** Seconds of an arrest before the card. */
const ARREST=2.4
/** Seconds that the words of a client stay on the card. */
const WORDS=8

// SL_40. M04: four packages against the clock, on foot or by bicycle, past the police. The code calls them serenos, as they were at first (SL_46).
export function mountExpress(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,preparation:Preparation,standing:readonly Block[]=[],asked=false,onward?:(blocks:readonly Block[])=>void){
  const {camera,scene,residents}=host,{game,service}=session,{signal}=preparation,ground=groundSampler()
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const finished=()=>game.read().completed.some(m=>m.id==='M04')
  type Step='idle'|'ride'|'meet'|'arrest'|'caught'|'bust'|'late'|'done'
  let step:Step='idle',over=finished()&&!asked,declined=false,failed=false,replay=finished()
  let run:ReturnType<typeof round>|undefined,level:Level='normal',said='',saying=0,fresh=0
  /** Packages that the police took, and how long the arrest lasts (SL_49). */
  let taken=0,held=0,bound=false
  const spare=()=>Math.max(0,levels[level].extra-taken),failure=()=>step==='caught'||step==='late'||step==='bust'

  type Place={at:NonNullable<ReturnType<typeof walk.mark>>,left:number}
  /** Where the delivery began, and the last calm place on the way (SL_43). */
  let origin:Place|undefined,safe:Place|undefined,first:Place|undefined
  const pin=waypoint(scene,camera,session)
  preparation.defer(pin.dispose)
  const goal={id:'M04',anchor:{x:0,y:PAVING,z:0},label:'',active:false,near:()=>false,distance:()=>walk.feet?Math.hypot(walk.feet.x-goal.anchor.x,walk.feet.z-goal.anchor.z):Infinity}
  const mark=waypoint(scene,camera,goal)
  preparation.defer(mark.dispose)
  // SL_56. The work is done by bicycle. On foot the mark leads to the nearest one.
  const cycle={id:'M04 bicycle',anchor:{x:0,y:PAVING,z:0},label:'',active:false,near:()=>cycle.distance()<=1.6,distance:()=>walk.feet?Math.hypot(walk.feet.x-cycle.anchor.x,walk.feet.z-cycle.anchor.z):Infinity}
  const bikeMark=waypoint(scene,camera,cycle)
  preparation.defer(bikeMark.dispose)
  /** Whether this delivery has begun on a bicycle, which starts its clock, and whether it has come to the client. */
  let mounted=false,came=false,looked=0
  const needsBike=()=>step==='ride'&&!came&&!walk.riding
  function findBike(){
    const feet=walk.feet!,all=walk.mark()?.bikes.bikes
    if(!all?.length)return
    const b=all.reduce((a,b)=>Math.hypot(b.x-feet.x,b.z-feet.z)<Math.hypot(a.x-feet.x,a.z-feet.z)?b:a)
    Object.assign(cycle.anchor,{x:b.x,y:b.y,z:b.z})
  }

  // People. Each is made in a frame of their own, once the player comes near.
  type Guard={body:ReturnType<typeof createRunner>,light:ReturnType<typeof watched>|undefined,guest:Guest,dot:{x:number,z:number,patrol:true},at:{x:number,y:number,z:number},dressed:boolean}
  type Guest={x:number,z:number,yaw:number,speed:number,role:'walk'|'browse',gone:boolean}
  const guards:Guard[]=[],people:(Resident|undefined)[]=[],clothes:(Dressed|undefined)[]=[],tall:number[]=[],boxes:Mesh[]=[],guests:Guest[]=[]
  const pack=backpack(),kit=police(),goods=parcel(),call=whistle(()=>walk.volume)
  let assets:ReturnType<typeof ownShared>|undefined,cast:ReturnType<typeof looks>|undefined
  const places=[giver,...clients]
  function welcome(x:number,z:number,yaw:number){
    const guest:Guest={x,z,yaw,speed:0,role:'browse',gone:true}
    guests.push(guest);residents.guests.push(guest)
    return guest
  }
  const stands=places.map(p=>welcome(p.x,p.z,p.yaw))
  preparation.defer(()=>{
    for(const g of guests){const i=residents.guests.indexOf(g);if(i>=0)residents.guests.splice(i,1)}
    for(const g of guards){marks.delete(g);g.light?.dispose();g.body.dispose()}
    for(const c of clothes)c?.dispose()
    for(const p of people)p?.dispose()
    pack.dispose();kit.dispose();goods.dispose();call.dispose();assets?.dispose()
  })
  const ready=()=>!!people[0]&&guards.length===beats.length&&guards.every(g=>g.dressed)&&residents.ready
  const low=()=>reduced.matches
  function person(i:number){
    if(people[i]||!assets||!cast)return
    const p=places[i]!,men=cast.filter(l=>l.sex&&l.age>=22&&l.age<58)
    const look=i?clientLook(cast,i-1):{...men[1]!,style:'plain' as const,top:0x2f8f4e,bottom:0x23272e,hat:null}
    const r=createResident({id:i?'client.'+i:'courier.giver',look,transform:{x:p.x,y:ground({x:p.x,y:0,z:p.z})??PAVING,z:p.z,yaw:p.yaw},
      gesture:i?'nod':'wave',idleLook:true,seeds:{idle:140+i}},assets.shared,{reduced:low})
    people[i]=r;tall[i]=look.height
    if(i)clothes[i]=dressClient(r.mesh,look.top,r.mesh.skeleton.bones.find(b=>b.name==='head')!.getObjectByName(r.id+'.gaze')!,i-1)
    scene.add(r.root)
    settle()
  }
  function stage(){
    if(failed||over||ready()||session.distance()>45)return
    try{
      if(!assets){
        const data=host.data(),lent=data&&sharedFrom(residents,data)
        if(!lent)return
        assets=ownShared(lent);cast=looks(60,23)
        return
      }
      if(!people[0]){person(0);return}
      // The uniform is made in the frame after the body.
      const bare=guards.find(g=>!g.dressed)
      if(bare){kit.dress(bare.body.mesh);bare.dressed=true;return}
      if(guards.length<beats.length){
        const n=guards.length,able=cast!.filter(l=>l.age>=24&&l.age<52)
        const body=createRunner('sereno.'+n,dressed(able[n*2]!),assets.shared,low)
        body.root.visible=false
        scene.add(body.root)
        guards.push({body,light:undefined,guest:welcome(0,0,0),dot:{x:0,z:0,patrol:true},at:{x:0,y:0,z:0},dressed:false})
      }
    }catch(e){failed=true;console.warn('M04',e)}
  }

  const hud=document.createElement('section')
  hud.className='clean-plaza express'
  hud.hidden=true
  hud.innerHTML=`<div class="brief"><div><small></small><strong></strong><i class="packs" aria-hidden="true">${'<b></b>'.repeat(clients.length+levels.easy.extra)}</i><span role="status"></span><div class="intro"></div></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div>`
  foldRules(hud,signal)
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span'),intro=find('.intro'),packs=find('.packs')
  const accept=find('.accept') as HTMLButtonElement,decline=find('.decline')
  document.body.append(hud)
  preparation.defer(()=>{hud.remove();document.body.classList.remove('opening-active')})

  let talking:Meeting|undefined
  // SL_65. The courier, the clients and the police.
  const voice=voices()
  preparation.defer(voice.dispose)
  voice.prepare('m04-halt','m04-arrest')
  function speak(){
    const line=!walk.feet||over?'':talking?talking.voice:step==='arrest'?'m04-arrest':step==='ride'&&run!.halting()?'m04-halt':
      step==='idle'&&session.near()&&!declined&&!failed&&ready()?'m04-offer':''
    // The shout ends by itself, and so do the words of the officer on the card that follows.
    voice.follow(line,line===''&&(step==='ride'?!!run?.chased():step==='caught'||step==='bust'))
    if(step==='ride'&&run)voice.prepare(...recordings(run.leg))
  }
  function release(){
    walk.limit();walk.lead(undefined)
    bound=false
  }
  /** SL_49. Hands up, before the officer, until the player chooses what to do. */
  function hands(dt:number){
    const feet=walk.feet!,by=run!.taker
    held+=dt
    run!.arrest(dt,feet)
    if(!walk.onFoot||!by)return
    if(!bound){bound=true;walk.lead({x:feet.x,z:feet.z,face:{x:by.at.x,z:by.at.z}})}
    const weight=Math.min(1,held/.45),up=weight*weight*(3-2*weight)
    walk.brace({hands:[{at:[-.36,1.66,-.16],weight:up,pole:[-1,-.7,.1]},{at:[.36,1.66,-.16],weight:up,pole:[1,-.7,.1]}],raised:0,side:0,kick:0,pitch:0,hold:0})
  }
  function clear(){
    talking?.cancel();talking=undefined;release()
    run?.stop();run=undefined
    pack.root.removeFromParent()
    for(const g of guards){g.light?.dispose();g.light=undefined;g.body.root.visible=false;g.guest.gone=true;marks.delete(g)}
    document.body.classList.remove('opening-active')
  }
  /** One replay for each request, also when the page is loaded again (SL_38). */
  function forget(){
    if(!asked)return
    asked=false
    const url=new URL(location.href)
    url.searchParams.delete('replay')
    history.replaceState(history.state,'',url)
  }
  function leave(){
    if(over||step==='done')return
    clear()
    step='idle'
    session.leave()
    // A mission that is won leaves no mark behind, also when its replay stops half way.
    if(finished())close()
    else draw()
  }
  /** The next mission takes over the walk, with the people who still stand here (SL_57). */
  let passed=false
  function close(){
    over=true;step='idle'
    voice.follow('')
    clear();forget()
    pin.update(undefined);mark.update(undefined);bikeMark.update(undefined)
    hud.hidden=true
  }
  function pass(){
    if(passed||!onward)return
    passed=true
    onward(obstacles)
  }
  function deliver(leg:number,from?:Place){
    const c=clients[leg]!
    person(leg+1)
    Object.assign(goal.anchor,{x:c.x,y:ground({x:c.x,y:0,z:c.z})??PAVING,z:c.z})
    run!.begin(leg,!!from,from?.left)
    const at=from?undefined:walk.mark()
    if(at)origin=safe={at,left:run!.left}
    step='ride'
    mounted=came=false;looked=0
  }
  /** The serenos and their lights, for the difficulty of the pause menu as it is now. */
  function patrols(){
    level=readSettings().difficulty
    run=round(level,ground)
    for(const [i,g] of guards.entries()){
      g.light?.dispose();g.light=undefined
      g.body.root.visible=false;g.guest.gone=true;marks.delete(g)
      if(!run.serenos[i])continue
      g.light=watched(level,ground)
      g.light.mesh.visible=false
      scene.add(g.light.mesh)
    }
  }
  function start(){
    if(!session.near()||session.active||!ready())return false
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      patrols()
      walk.character.getObjectByName('elbowL')?.parent?.parent?.add(pack.root)
      replay=finished();declined=failed=false;said='';taken=0
      for(const b of boxes.splice(0))b.removeFromParent()
      people[0]!.greet()
      deliver(0)
      first=origin
      document.body.classList.add('opening-active')
    }catch(e){failed=true;leave();console.warn('M04',e)}
    draw()
    return true
  }
  /** Remembers a calm place on the street every some metres. */
  function remember(feet:{x:number,y:number,z:number}){
    if(!safe||Math.hypot(feet.x-safe.at.x,feet.z-safe.at.z)<STRIDE||!run!.calm(feet))return
    const y=ground({x:feet.x,y:0,z:feet.z})
    if(y===undefined||Math.abs(feet.y-y)>.05)return
    const at=walk.mark()
    if(at)safe={at,left:run!.left}
  }
  function retry(){
    if(!run||!origin||!safe)return
    if(step==='bust'){
      // No package left: back to the courier, who fills the backpack again.
      const at=first
      clear();session.leave()
      step='idle'
      if(at)walk.recall(at.at)
      if(!start())draw()
      return
    }
    release()
    const {leg}=run,before=limit(leg,level)
    // Who ran out of time begins the delivery again. Who was caught goes on from the last calm place.
    if(step==='late')safe=origin
    if(readSettings().difficulty!==level){
      patrols()
      for(const p of new Set([origin,safe]))p.left*=limit(leg,level)/before
    }
    walk.recall(safe.at)
    said='';saying=0
    deliver(leg,safe)
    draw()
  }
  /** SL_48. On foot and near enough to shake hands. */
  const greets=()=>{
    const f=walk.feet,c=run&&clients[run.leg]
    return step==='meet'&&!talking&&walk.onFoot&&!!f&&!!c&&Math.hypot(f.x-c.x,f.z-c.z)<REACH+1
  }
  function shake(){
    const leg=run!.leg,person=people[leg+1]
    if(!person){arrive();return}
    const box=goods.make()
    boxes.push(box)
    talking=meet(walk,person,goal.anchor,leg,tall[leg+1]!,box,walk.blocks!,reduced.matches,()=>voice.heard)
    draw()
  }
  /** The package has been handed over and the words are said. */
  function arrive(){
    const leg=run!.leg,token=game.read().token
    talking=undefined
    if(!token||!service.allows(token,'deliver',{area:'alleys',paused:false,cinematic:false,moving:true,touch:touch.matches,reducedMotion:reduced.matches,
      sheltered:false,aim:'third',lensClearance:3.6})||!game.dispatch(token,'package'+(leg+1))){failed=true;leave();return}
    // The E that ends the talk must not also take the bicycle.
    fresh=.6
    if(leg===clients.length-1){
      clear()
      step='done'
      success()
      session.leave()
    }else{
      said='«'+talk(leg).at(-1)!.text+'»';saying=WORDS
      deliver(leg+1)
    }
    draw()
  }

  const clock=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
  function guide(){
    if(step==='arrest')return tr('«¡Policía! Manos arriba. ¿Qué llevas en esa mochila?»','“Police! Hands up. What is in that backpack?”')
    if(talking)return talking.line.text
    if(step==='meet')return greets()?tr('Llegaste. Dale la mano y entrega el paquete: ahora la policía no te ve.','You are here. Shake hands and deliver the package: the police do not see you now.'):
      walk.onFoot?tr('Vuelve con tu cliente para entregar el paquete.','Go back to your client to deliver the package.'):tr('Llegaste. Te bajas de la bicicleta…','You are here. Getting off the bicycle…')
    if(run!.halting())return tr('¡Alto, policía! ','Stop, police! ')+(walk.riding?tr('Te vieron: escapa.','They saw you: get away.'):touch.matches?tr('Te vieron: corre, empuja la palanca hasta el borde.','They saw you: run, push the stick to its edge.'):tr('Te vieron: corre con Mayús.','They saw you: run with Shift.'))
    if(run!.chased())return goal.distance()<14?tr('¡La policía te sigue! Piérdela antes de entregar.','The police are after you! Lose them before you deliver.'):
      tr('¡Te persigue la policía! Aléjate o dobla una esquina hasta que te pierda.','The police are after you! Get away or turn a corner until they lose you.')
    if(run!.serenos.some(s=>s.sure>.05))return tr('¡La policía casi te ve! Sal de la luz.','The police almost see you! Get out of the light.')
    if(needsBike())return (mounted?tr('Esta entrega es en bicicleta. ','This delivery is by bicycle. '):tr('Súbete a la bicicleta: el reloj empieza cuando subas. ','Get on the bicycle: the clock starts when you do. '))+
      (touch.matches?tr('Acércate a ella y toca Subir.','Go to it and tap Ride.'):tr('Acércate a ella y pulsa E.','Go to it and press E.'))+(saying>0?' '+said:'')
    if(walk.riding&&goal.distance()<16)return tr('Aquí está tu cliente. Pasa a su lado.','Your client is here. Ride up to them.')
    if(saying>0)return said
    if(run!.leg===0)return tr('Evita a la policía: no pises su luz azul. El punto amarillo del mapa es tu cliente.','Avoid the police: keep out of their blue light. The yellow dot on the map is your client.')
    return tr('Evita a la policía: pégate a las paredes y no pises su luz azul.','Avoid the police: keep to the walls and out of their blue light.')
  }
  let shown=''
  function draw(){
    if(over)return
    const active=step==='ride'||step==='meet'||step==='arrest',lost=failure(),done=step==='done',near=session.near()
    const state=active?'active':lost?'lost':done?'done':declined||!near?'away':'offer',left=active?Math.ceil(run!.left):0,leg=run?.leg??0
    const words=active?guide():'',away=state==='away'?Math.ceil(session.distance()):0
    const signature=[state,near,ready(),words,walk.riding,left,leg,step,taken,readSettings().difficulty,!!talking,away,failed,done,document.documentElement.lang,touch.matches].join('/')
    if(signature===shown)return
    shown=signature
    const status=game.read().status
    const save=status==='saved'?tr('Local','Local'):status==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only')
    hud.dataset.state=state
    hud.classList.toggle('hurry',step==='ride'&&left<=10)
    hud.classList.toggle('talking',!!talking)
    const key=touch.matches?'':'E · '
    accept.hidden=active||state==='away'&&!near
    accept.disabled=!lost&&!done&&(!near||!ready())
    accept.textContent=key+(done?tr('Continuar','Continue'):step==='caught'?tr('Seguir','Go on'):step==='bust'?tr('Empezar de nuevo','Start again'):lost?tr('Repetir esta entrega','Repeat this delivery'):state==='away'?tr('Hablar','Talk'):tr('Aceptar','Accept'))
    // Whoever chose to play again may think better of it, from anywhere.
    decline.hidden=state==='away'&&!replay
    decline.textContent=(touch.matches||state==='offer'&&!replay?'':'Q · ')+(done?tr('Jugar otra vez','Play again'):active||lost?tr('Salir','Leave'):tr('Ahora no','Not now'))
    label.textContent=tr('Misión 4','Mission 4')+'  /  '+(replay?tr('Repetición','Replay'):tr('Centro · Atardecer','Downtown · Dusk'))+'  ·  '+save
    title.textContent=step==='arrest'?tr('Te atrapó la policía','The police caught you'):step==='bust'?tr('Perdiste el encargo','You lost the job'):talking?(talking.line.who==='player'?tr('Tú','You'):names[leg]!):active?tr('Entrega ','Delivery ')+(leg+1)+tr(' de ',' of ')+clients.length+' · '+clock(left):step==='caught'?tr('La policía te quitó un paquete','The police took a package'):
      step==='late'?tr('Se acabó el tiempo','Time is up'):done?tr('Reparto completo','All delivered'):tr('Express Verde','Green Express')
    packs.hidden=!active&&!lost
    // First those delivered, then those to deliver, then the spare ones, and last those the police took.
    const all=clients.length+levels[level].extra
    for(const [i,b] of Array.from(packs.children).entries())b.className=i>=all?'none':i<leg?'gone':i>=all-Math.min(taken,all-leg)?'taken':i>=clients.length?'spare':''
    hint.textContent=active?words:failed?tr('No se pudo iniciar','Could not start'):
      step==='bust'?tr('La policía te quitó demasiados paquetes y ya no alcanza para todos los clientes. Vuelves con el repartidor.','The police took too many packages, and there are not enough for all the clients. You go back to the courier.'):
      step==='caught'?(spare()?tr('Te queda de repuesto: ','Spare ones left: ')+spare()+'. ':tr('No te queda ninguno de repuesto: si te atrapan otra vez, empiezas de nuevo. ','No spare ones left: if they catch you again, you start over. '))+tr('Sigues desde un lugar seguro.','You go on from a safe place.')+
        (level==='easy'?'':tr(' En la pausa puedes bajar la dificultad.',' You can lower the difficulty in the pause menu.')):
      step==='late'?(touch.matches?tr('El cliente se cansó de esperar. Empuja la palanca hasta el borde para pedalear más rápido.','The client got tired of waiting. Push the stick to its edge to pedal faster.'):tr('El cliente se cansó de esperar. Pedalea más rápido con Mayús.','The client got tired of waiting. Pedal faster with Shift.')):
      done?tr('El cartel te busca: ten cuidado. Nueva pista: hombres con túnicas entran de noche en la discoteca El Inframundo.','The cartel looks for you: be careful. New clue: men in robes go into the nightclub El Inframundo at night.'):
      state==='away'?tr('Un repartidor · Norte de la plaza','A courier · North of the plaza')+' · '+away+' m. '+(near?'':tr('Sigue el punto amarillo del mapa.','Follow the yellow dot on the map.')):
      !ready()?tr('Preparando…','Preparing…'):
      tr('«Tengo cuatro encomiendas muy reservadas para cuatro clientes especiales. No las abras ni preguntes qué llevan. Toma mi mochila y, sobre todo, que no te vea la policía.»','“I have four very private parcels for four special clients. Do not open them, and do not ask what is inside. Take my backpack and, above all, do not let the police see you.”')
    intro.hidden=!(state==='offer'&&ready()&&!failed||done)
    if(state==='offer'&&!intro.hidden){
      const steps=[
        tr('<b>Evita a la policía.</b> Cada vez que te atrapan te quitan un paquete. Llevas ','<b>Avoid the police.</b> Each time they catch you they take a package. You carry ')+levels[readSettings().difficulty].extra+tr(' de repuesto; sin ellos, empiezas de nuevo.',' spare; without them you start over.'),
        tr('<b>El reparto es en bicicleta.</b> ','<b>You deliver by bicycle.</b> ')+(touch.matches?tr('Aquí al lado hay varias: acércate a una y toca Subir. El reloj empieza cuando subas.','There are some right here: go to one and tap Ride. The clock starts when you get on.'):tr('Aquí al lado hay varias: acércate a una y pulsa E. El reloj empieza cuando subas.','There are some right here: go to one and press E. The clock starts when you get on.')),
        tr('La luz azul en el suelo es lo que ven. No la pises: pégate a las paredes.','The blue light on the ground is what they see. Keep out of it: stay close to the walls.'),
        tr('Si te ven, escapa: aléjate o dobla una esquina hasta que te pierdan.','If they see you, escape: get away or turn a corner until they lose you.'),
        tr('Sigue el punto amarillo hasta cada cliente antes de que acabe el tiempo.','Follow the yellow dot to each client before the time runs out.')]
      intro.innerHTML='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+(replay?tr('Repetición sin premios. El radar muestra a la policía en el mapa.','Replay without rewards. The radar shows the police on the map.'):
        tr('Premio: ','Reward: ')+soles(pay.M04!.soles)+tr(' y un radar que muestra a la policía en el mapa.',' and a radar that shows the police on the map.'))+'</p>'
    }else if(done)intro.innerHTML='<p>'+(replay?tr('Repetición sin premios adicionales.','Replay completed without extra rewards.'):
      tr('Ganaste ','You earned ')+soles(pay.M04!.soles)+tr(' y el radar: en las próximas misiones verás a la policía en el mapa.',' and the radar: in the next missions you will see the police on the map.'))+'</p><p>'+
      tr('El repartidor te espera cerca de la plaza para algo más.','The courier waits near the plaza with something else.')+'</p>'
  }
  function interact(){
    if(walk.paused||!walk.feet||signal.aborted||over)return false
    // While the job runs, E is for doors and bicycles.
    if(step==='ride')return fresh>0
    if(step==='meet'){
      if(talking)talking.next()
      else if(greets())shake()
      else return false
      return true
    }
    // An E for something else must not close the card before it is read (SL_43).
    if(step==='arrest')return true
    if(failure()){if(fresh<=0)retry();return true}
    if(step==='done'){close();return true}
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||over)return
    if(step==='done'){step='idle';declined=false;replay=true;draw()}
    else if(step==='idle'){if(finished())close();else{declined=true;draw()}}
    else leave()
  }
  accept.onclick=()=>{accept.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  /** Only the people who are there stand in the way. */
  let uninstall=()=>{},obstacles:Block[]=[]
  function settle(){
    if(passed)return
    obstacles=[...standing]
    for(const [i,p] of places.entries())if(people[i])obstacles.push({x:p.x,z:p.z,w:.24,d:.24,c:1,s:0,top:(ground({x:p.x,y:0,z:p.z})??0)+1.8})
    uninstall=walk.install({spawn:session.anchor,obstacles,prompt:()=>talking?tr('Seguir','Go on'):greets()?tr('Dar la mano','Shake hands'):'',interact,leave,cameraAccess:()=>'none'})
  }
  settle()
  preparation.defer(()=>uninstall())
  preparation.defer(()=>leave())
  window.addEventListener('keydown',e=>{
    if(over||!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ'&&(step!=='idle'||replay||session.near()))cancel()
    // On the bicycle E gets off, but not over one of these cards.
    else if(e.code==='KeyE'&&(failure()||step==='done')){e.stopImmediatePropagation();interact()}
  },{capture:true,signal})
  document.addEventListener('game-language',()=>draw(),{signal})
  draw()

  function patrol(dt:number){
    const feet=walk.feet!
    for(const [i,g] of guards.entries()){
      const s=run?.serenos[i]
      if(!s)continue
      // Once the delivery has ended they stand where they are.
      const near=Math.hypot(s.at.x-feet.x,s.at.z-feet.z)<SEEN,speed=run!.running||step==='meet'||step==='arrest'?s.speed:0
      g.body.root.visible=g.light!.mesh.visible=near
      g.guest.gone=!near
      Object.assign(g.guest,{x:s.at.x,z:s.at.z,yaw:s.yaw,speed,role:speed>.1?'walk':'browse'})
      // The reward of the first time. A replay has the inventory of its moment in the story, so that does not tell.
      if(replay)marks.set(g,Object.assign(g.dot,{x:s.at.x,z:s.at.z}))
      if(!near)continue
      // Feet go up and down a kerb softly, but not when somebody is put elsewhere.
      const rise=s.at.y-g.at.y,far=Math.hypot(s.at.x-g.at.x,s.at.z-g.at.z)>1
      Object.assign(g.at,s.at,{y:far||Math.abs(rise)>.3?s.at.y:g.at.y+rise*(1-Math.exp(-dt/.09))})
      g.body.update(dt,g.at,s.yaw,speed,false,s.halting||s===run!.taker&&(step==='arrest'||step==='caught'||step==='bust'))
      g.light!.update(dt,s)
    }
  }
  function live(dt:number,feet:{x:number,y:number,z:number}){
    for(const [i,p] of people.entries())if(p?.root.visible){
      p.attend(Math.hypot(places[i]!.x-feet.x,places[i]!.z-feet.z)<7?{x:feet.x,y:feet.y+1.5,z:feet.z}:null)
      p.update(dt)
    }
  }
  /** The mission is over. Its people stay until the player is away. */
  function farewell(dt:number){
    const feet=walk.feet
    if(!feet||walk.paused||!people.some(p=>p))return
    let left=false
    for(const [i,p] of people.entries())if(p&&Math.hypot(places[i]!.x-feet.x,places[i]!.z-feet.z)>AWAY){
      clothes[i]?.dispose();clothes[i]=undefined
      p.dispose();people[i]=undefined;stands[i]!.gone=left=true
    }
    if(left)settle()
    live(dt,feet)
  }
  let elapsed=0,pace=0,wasX=0,wasZ=0
  function update(dt:number){
    if(signal.aborted)return
    if(over){if(walk.feet)pass();farewell(dt);return}
    const feet=walk.feet,riding=step==='ride'
    // The mark of the mission waits while another card is open.
    pin.update(feet,walk.paused||step!=='idle')
    goal.label=tr('Cliente','Client')
    const off=needsBike()
    mark.update(feet,walk.paused||off||!riding&&(step!=='meet'||!!talking))
    cycle.label=tr('Bicicleta','Bicycle')
    if(off&&feet&&(looked-=dt)<=0){looked=.25;findBike()}
    bikeMark.update(feet,walk.paused||!off)
    hud.hidden=!feet
    if(!feet)speak()
    for(const [i,p] of people.entries())if(p)p.root.visible=!!feet&&Math.hypot(places[i]!.x-feet.x,places[i]!.z-feet.z)<SEEN
    for(const [i,g] of stands.entries())g.gone=!people[i]?.root.visible
    if(!feet||walk.paused)return
    stage()
    if(dt>0){pace+=(Math.hypot(feet.x-wasX,feet.z-wasZ)/dt-pace)*(1-Math.exp(-dt*12));wasX=feet.x;wasZ=feet.z}
    if(riding){
      // The bicycle slows down by itself beside the client, if nobody is after the player.
      walk.limit(!run!.chased()&&goal.distance()<9?2.2:undefined)
      saying=Math.max(0,saying-dt)
      if(walk.riding)mounted=true
      const event=run!.step(dt,feet,walk.blocks!,!came&&!walk.riding||walk.riding&&pace>2.5,!mounted)
      if(event==='seen')call.blow()
      // Whoever goes on from there finds the bicycle beside them.
      if(walk.riding)remember(feet)
      if(event==='arrived'){step='meet';came=true;walk.limit(0);people[run!.leg+1]?.greet();draw()}
      else if(event==='caught'){step='arrest';held=0;walk.limit(0);draw()}
      else if(event==='late'){step=event;fresh=.8;draw()}
    }
    else if(step==='arrest'||step==='caught'||step==='bust'){
      hands(dt)
      if(step==='arrest'&&held>ARREST&&(walk.onFoot||held>ARREST*2)){
        taken++
        step=taken>levels[level].extra?'bust':'caught'
        fresh=.8
        draw()
      }
    }
    else if(step==='meet'&&run){
      run.pass(dt,walk.blocks!)
      talking?.update(dt)
      if(talking?.done)arrive()
      else if(!talking&&goal.distance()>AGAIN){run.resume();walk.limit();step='ride';draw()}
    }
    fresh-=dt
    speak()
    if(run)patrol(dt)
    live(dt,feet)
    elapsed+=dt
    if(elapsed>.08){draw();elapsed=0}
  }
  return {update}
}
