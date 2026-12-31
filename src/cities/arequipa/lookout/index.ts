import type {Preparation} from 'gen-core'
import {Vector3} from 'three/webgpu'
import {airRifle,rifleSounds} from '../../../airRifle'
import {feathers} from '../../../feathers'
import {text as tr} from '../../../language'
import {clearance} from '../../../pedestrians'
import {PAVING} from '../../../pigeons'
import {looks} from '../../../residentLooks'
import {createNavigation} from '../../../residents/navigation'
import {createResident,ownShared,sharedFrom,type Resident} from '../../../residents/resident'
import {readSettings} from '../../../settings'
import {success} from '../../../success'
import {groundSampler,type Block} from '../../../traversal'
import {voices} from '../../../voices'
import type {setupWalk} from '../../../walk'
import {pistols,streaks} from '../ambush/figures'
import type {PlazaHost} from '../cleanPlaza'
import {clientLook,dressClient,type Dressed} from '../express/clients'
import {nextToRoof,onRoof,ownWall,parapet,roofWay} from '../gallery'
import {lostScreen} from '../lost'
import {marks} from '../minimap'
import {foldRules} from '../fold'
import type {openingSession} from '../opening'
import {solids,type Person} from '../pellets'
import {createRunner} from '../runner'
import {waypoint} from '../waypoint'
import {signs} from './figures'
import {FIELD,levels,lookout,tono,type Level,type Lookout,type Sign} from './rules'
import './lookout.css'

/** Metres from which the people of the mission are made, and seconds that a breath can be held. */
const NEAR=75,BREATH=4
/** The scope goes from about 4 to 30 times, in two steps of the key: a neck is small from up here. */
const scope={wide:16,narrow:2.2,ground:PAVING,gain:2,steps:2}
/** Seconds without a new sign after which Toño helps, unless the level is hard. */
const HINT=28
const clock=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
/** What Toño says over the radio, with its recordings. */
const radio=()=>({
  signs:{voice:'m06-signs',text:tr('Escucha bien: los del cartel tienen un tatuaje en el cuello y un arma en la cintura. Tienen que tener las dos cosas: hay turistas con tatuaje, y mis compañeros también llevan arma. Acerca la mira y ubícalos a todos. Todavía no puedes disparar: primero hay que ubicarlos, y yo te aviso.','Listen well: those of the cartel have a tattoo on the neck and a gun at the waist. They must have both: some tourists have a tattoo, and my colleagues carry a gun too. Bring the sight closer and find them all. You cannot shoot yet: first they must be found, and I will tell you.')},
  stop:{voice:'m06-stop',text:tr('Ya los ubicaste a todos. Ahora sí, dispara. Cuando caiga el primero, los demás van a correr. No los dejes escapar.','You have found them all. Now shoot. When the first falls, the others will run. Do not let them get away.')},
  thanks:{voice:'m06-thanks',text:tr('Buen trabajo. La plaza está a salvo. Quédate con el rifle, y desde hoy puedes subir a los techos.','Good work. The plaza is safe. Keep the rifle, and from today you may go up to the roofs.')},
})

// SL_66. M06: Toño asks for eyes on the roof of the portal. Watch, find who has both signs, and stop them before the time ends.
// SL_67. The keys of the sight stay on the screen, and a locked rifle says why.
export function mountLookout(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,preparation:Preparation,standing:readonly Block[]=[],asked=false,onward?:(blocks:readonly Block[])=>void){
  const {camera,scene,residents}=host,{game,service}=session,{signal}=preparation,ground=groundSampler()
  const floor=(p:{x:number,z:number})=>ground({x:p.x,y:0,z:p.z})??PAVING
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)'),low=()=>reduced.matches
  const finished=()=>game.read().completed.some(m=>m.id==='M06')
  type Step='idle'|'climb'|'talk'|'find'|'stop'|'done'
  let step:Step='idle',over=finished()&&!asked,replay=finished(),declined=false,failed=false,level:Level='normal'
  let job:Lookout|undefined,note='',noted=0,shownFor=0,quiet=0,ending=0
  let reason:'time'|'escaped'|'innocent'|'misses'='time'

  const pin=waypoint(scene,camera,session)
  const route={id:'M06',anchor:roofWay.stairs as {x:number,y:number,z:number},label:'',active:false,near:()=>false,
    distance:()=>walk.feet?Math.hypot(walk.feet.x-route.anchor.x,walk.feet.z-route.anchor.z):Infinity}
  const mark=waypoint(scene,camera,route)
  const hud=document.createElement('section')
  hud.className='clean-plaza lookout'
  hud.innerHTML=`<div class="targets" aria-hidden="true"></div>
    <div class="brief"><div><small></small><strong></strong><span role="status"></span><div class="intro"></div></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div>
    <div class="signs" hidden><i></i><i></i></div><div class="keys"></div>
    <div class="gauge" aria-hidden="true"><b></b><b></b></div><button class="shoot"></button>`
  foldRules(hud,signal)
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span'),intro=find('.intro'),targets=find('.targets'),panel=find('.signs'),keys=find('.keys')
  const accept=find('.accept') as HTMLButtonElement,decline=find('.decline'),fire=find('.shoot') as HTMLButtonElement
  const known=[...panel.querySelectorAll('i')] as [HTMLElement,HTMLElement],[loadBar,breathBar]=[...hud.querySelectorAll<HTMLElement>('.gauge b')] as [HTMLElement,HTMLElement]
  const lens=document.createElement('div')
  lens.className='scope-lens';lens.setAttribute('aria-hidden','true')
  hud.hidden=true
  document.body.prepend(lens);document.body.append(hud)
  const screenLost=lostScreen(()=>restart())
  const voice=voices()
  preparation.defer(()=>{pin.dispose();mark.dispose();screenLost.dispose();voice.dispose();hud.remove();lens.remove();document.body.classList.remove('opening-active','scoped')})

  type Guest={x:number,z:number,yaw:number,speed:number,role:'walk'|'browse',gone:boolean}
  type Body={body:ReturnType<typeof createRunner>,wear:ReturnType<ReturnType<typeof signs>['dress']>,guest:Guest,dot:{x:number,z:number},tag:HTMLElement}
  const guns=pistols(),made=signs(guns),lines=streaks(scene),dust=feathers(60),sound=rifleSounds(()=>walk.volume),bodies:Body[]=[],guests:Guest[]=[]
  scene.add(dust.mesh)
  const most=Math.max(...Object.values(levels).map(l=>l.cartel+l.tattooed+l.armed))
  let giver:Resident|undefined,dress:Dressed|undefined,assets:ReturnType<typeof ownShared>|undefined,cast:ReturnType<typeof looks>|undefined
  let rifle:ReturnType<typeof airRifle>|undefined
  function welcome(){
    const guest:Guest={x:0,z:0,yaw:0,speed:0,role:'browse',gone:true}
    guests.push(guest);residents.guests.push(guest)
    return guest
  }
  const stand=Object.assign(welcome(),{x:tono.x,z:tono.z,yaw:tono.yaw})
  preparation.defer(()=>{
    rifle?.dispose();rifle=undefined
    for(const b of bodies){marks.delete(b);b.wear.dispose();b.body.dispose();b.tag.remove()}
    dress?.dispose();giver?.dispose();made.dispose();guns.dispose();lines.dispose();sound.dispose();dust.dispose();assets?.dispose()
    for(const g of guests){const i=residents.guests.indexOf(g);if(i>=0)residents.guests.splice(i,1)}
  })
  const ready=()=>!!giver&&bodies.length===most&&residents.ready
  /** One person in each frame, once the player comes near. */
  function stage(){
    if(failed||over||ready()||session.distance()>NEAR)return
    try{
      if(!assets){
        const data=host.data(),lent=data&&sharedFrom(residents,data)
        if(!lent)return
        assets=ownShared(lent);cast=looks(60,23)
        return
      }
      if(!giver){
        // The same Toño who took the last parcel of M04.
        const look=clientLook(cast!,3)
        giver=createResident({id:'tono.plaza',look,transform:{x:tono.x,y:floor(tono),z:tono.z,yaw:tono.yaw},gesture:'nod',idleLook:true,seeds:{idle:143}},assets.shared,{reduced:low})
        dress=dressClient(giver.mesh,look.top,giver.mesh.skeleton.bones.find(b=>b.name==='head')!.getObjectByName(giver.id+'.gaze')!,3)
        scene.add(giver.root);settle()
        return
      }
      if(bodies.length>=most)return
      const n=bodies.length,able=cast!.filter(l=>l.age>=20&&l.age<56&&!/dress|skirt/i.test(l.outfit)),who=able[(n*3+1)%able.length]!,
        // No collar, hat or long hair may hide a neck, and no long jacket a hip.
        look={...who,style:'plain' as const,hat:null,hair:who.sex?'short02':'ponytail01',outfit:/casualsuit0[1-46]/.test(who.outfit)?who.outfit:who.sex?'male_casualsuit03':'female_casualsuit01'}
      const body=createRunner('watched.'+n,look,assets.shared,low),wear=made.dress(body.mesh),tag=document.createElement('em')
      body.root.visible=false;tag.hidden=true;targets.append(tag)
      scene.add(body.root)
      bodies.push({body,wear,guest:welcome(),dot:{x:0,z:0},tag})
    }catch(e){failed=true;console.warn('M06',e);draw()}
  }

  const posted=()=>!!walk.feet&&onRoof(walk.feet)
  let uninstall=()=>{}
  function settle(){
    const near=walk.feet
    const obstacles:Block[]=standing.filter(b=>near&&Math.hypot(b.x-near.x,b.z-near.z)<45)
    if(giver)obstacles.push({x:tono.x,z:tono.z,w:.24,d:.24,c:1,s:0,top:floor(tono)+1.8})
    uninstall=walk.install({spawn:session.anchor,obstacles,prompt:()=>step==='talk'?tr('Seguir','Go on'):'',interact,leave,scatter:trigger,scope,
      cameraAccess:()=>(step==='find'||step==='stop')&&posted()?'shoulder':'none',onFootOnly:()=>session.active})
  }
  settle()
  preparation.defer(()=>uninstall())
  preparation.defer(()=>leave())

  function clear(){
    job=undefined;queued=false
    walk.sway(0,0)
    rifle?.dispose();rifle=undefined
    for(const b of bodies){b.body.root.visible=false;b.guest.gone=true;b.tag.hidden=true;marks.delete(b)}
    document.body.classList.remove('opening-active','scoped')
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
    voice.follow('')
    clear()
    if(asked){
      // One replay for each request, also when the page is loaded again (SL_38).
      asked=false
      const url=new URL(location.href)
      url.searchParams.delete('replay')
      history.replaceState(history.state,'',url)
    }
    pin.update(undefined);mark.update(undefined)
    hud.hidden=true
  }
  /** `seconds` to see what happened before the screen says it. */
  function lose(why:typeof reason,seconds=0){
    if(ending)return
    reason=why;ending=Math.max(.001,seconds);queued=false
    draw()
  }
  function announce(){
    screenLost.show(reason==='innocent'?tr('Heriste a alguien que no era del cartel.','You hurt somebody who was not of the cartel.'):reason==='escaped'?tr('Uno del cartel escapó.','One of the cartel got away.'):
      reason==='misses'?tr('Fallaste demasiados tiros y te descubrieron.','You missed too many shots and they found you.'):tr('Se acabó el tiempo y el cartel se fue de la plaza.','The time ran out and the cartel left the plaza.'),
      tr('La misión empieza otra vez desde el principio, con Toño.','The mission begins again from the start, with Toño.')+(level==='easy'?'':tr(' En la pausa puedes bajar la dificultad.',' You can lower the difficulty in the pause menu.')),touch.matches?'':'E · ')
    hud.hidden=true
  }
  function restart(){
    if(walk.paused||!screenLost.shown)return
    screenLost.hide();walk.stumble();declined=false
    draw()
  }
  function go(next:Step){step=next;shownFor=quiet=0;draw()}
  function start(){
    if(screenLost.shown||!session.near()||session.active||!ready())return false
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      level=readSettings().difficulty
      replay=finished();declined=failed=false;ending=noted=0
      // Down here the plaza is what the player walks against. From the roof the bullets still need it.
      const all=walk.blocks!.slice(),walls=[...solids(all).filter(b=>!ownWall(b)),parapet]
      const nav=createNavigation({ground,clear:(x,z)=>clearance(x,z,all),bounds:{x0:-52,x1:52,z0:-46,z1:52}})
      job=lookout(level,roofWay.post,walls,nav,floor)
      for(const [i,s] of job.people.entries())bodies[i]!.wear.show(s.has.tattoo,s.has.gun)
      rifle=airRifle(walk.character)
      giver!.greet()
      document.body.classList.add('opening-active')
      voice.prepare('m06-signs','m06-stop','m06-thanks')
      go('climb')
    }catch(e){failed=true;leave();console.warn('M06',e)}
    return true
  }
  function say(s:string,seconds=2.6){note=s;noted=seconds}
  /** The campaign hears of each of its three stages. */
  function report(action:'climb'|'identify'|'shoot',event:'climbed'|'identified'|'targetsCleared'){
    const token=game.read().token
    if(token&&service.allows(token,action,{area:action==='climb'?'terraces':'roof.scan',paused:false,cinematic:false,moving:false,touch:touch.matches,reducedMotion:reduced.matches,
      sheltered:false,aim:action==='climb'?'third':'scope',lensClearance:3.6})&&game.dispatch(token,event))return true
    failed=true;leave()
    return false
  }
  function next(){
    if(step!=='talk')return
    go('find')
  }

  let queued=false,breath=BREATH,spent=false,phase=0,recoil=0
  function trigger(){if((step==='find'||step==='stop')&&!ending&&!walk.paused)queued=true}
  const eye=new Vector3(),dir=new Vector3(),muzzle=new Vector3(),crowd:Person[]=[]
  function people(){
    crowd.length=0
    residents.people.forEach((p,i)=>{
      // No bullet of this mission can reach a child.
      if(!p.gone&&p.look.age>=18&&Math.abs(p.x)<70&&Math.abs(p.z)<62)crowd.push({id:String(i),x:p.x,y:p.y,z:p.z,height:p.look.height-(p.role==='sit'?.48:p.sitting*.48),sheltered:false})
    })
    return crowd
  }
  function aim(){camera.updateMatrixWorld();camera.getWorldPosition(eye);camera.getWorldDirection(dir)}
  function shoot(){
    if(!job||ending)return
    if(!posted()||!walk.aiming){say(touch.matches?tr('Toca Apuntar para usar la mira.','Tap Aim to use the scope.'):tr('Mantén el botón derecho o pulsa G para apuntar.','Hold the right button or press G to aim.'));return}
    aim()
    const hit=job.shoot(eye,dir,people(),touch.matches||level==='easy'?.3:level==='normal'?.12:0)
    if(hit.kind==='loading')return
    if(hit.kind==='wait'){
      panel.classList.remove('locked');void panel.offsetWidth;panel.classList.add('locked')
      say(tr('Todavía no puedes disparar: primero ubica a los ','You cannot shoot yet: first find all ')+job.total+tr(' del cartel. Llevas ',' of the cartel. So far ')+job.marked+'.',4)
      return
    }
    recoil=1;rifle?.fire();sound.shot();sound.reload(1.25)
    muzzle.copy(eye).addScaledVector(dir,3);muzzle.y-=.25
    lines.show(muzzle,hit.at)
    sound.strike(Math.hypot(hit.at.x-eye.x,hit.at.z-eye.z),false)
    if(hit.kind==='stone'){
      dust.burst(hit.at,false,0xd8cfc0)
      if(job.discovered)lose('misses',1.1)
      else say(tr('Fallaste. Fallos que te quedan: ','Missed. Misses left: ')+(job.rule.misses-job.misses)+'.')
      return
    }
    dust.burst(hit.at,false,0x8a7f76,4)
    if(hit.kind!=='down'){lose('innocent',1.3);return}
    if(!hit.left){win();return}
    say(tr('¡Le diste! Los demás corren: faltan ','Hit! The others run: left ')+hit.left,2.4)
  }
  function win(){
    if(!report('shoot','targetsCleared'))return
    step='done'
    success()
    session.leave()
    queued=false;walk.sway(0,0)
    rifle?.dispose();rifle=undefined
    for(const b of bodies){b.tag.hidden=true;marks.delete(b)}
    document.body.classList.remove('opening-active','scoped')
    shownFor=0
    draw()
  }

  const named=(k:Sign)=>k==='gun'?tr('Arma','Gun'):tr('Tatuaje','Tattoo')
  function guide(){
    if(step==='talk')return tr('«','“')+radio().signs.text+tr('»','”')
    const there=walk.feet&&nextToRoof(walk.feet)
    if(step==='climb'||there)return there===roofWay.stairs?tr('Entra al portal y sube por la escalera. Sigue el punto amarillo.','Go into the portal and up the stairs. Follow the yellow dot.'):
      there===roofWay.landing?tr('Sigue subiendo hasta el descanso.','Keep climbing to the landing.'):there===roofWay.flight?tr('Un piso más: el techo está arriba.','One more floor: the roof is above.'):tr('Acércate al borde del techo, junto al muro.','Walk to the edge of the roof, right to the wall.')
    if(noted>0)return note
    if(step==='stop')return walk.aiming?tr('Derriba a los de la marca «!». No le des a nadie más.','Bring down those with the mark “!”. Hit nobody else.'):
      touch.matches?tr('Toca Apuntar y derriba a los de la marca «!».','Tap Aim and bring down those with the mark “!”.'):tr('Botón derecho o G: apuntar a los de la marca «!».','Right button or G: aim at those with the mark “!”.')
    if(!walk.aiming)return touch.matches?tr('Toca Apuntar para mirar por la mira del rifle.','Tap Aim to look through the scope of the rifle.'):tr('Mantén el botón derecho, o pulsa G, para mirar por la mira del rifle.','Hold the right button, or press G, to look through the scope of the rifle.')
    if(camera.fov>FIELD)return touch.matches?tr('Pon la cruz sobre alguien y toca Acercar para ver su cuello y su cintura.','Put the cross on somebody and tap Closer to see their neck and waist.'):tr('Pon la cruz sobre alguien y acerca con la rueda o con X para ver su cuello y su cintura.','Put the cross on somebody and come closer with the wheel or X to see their neck and waist.')
    return tr('Mantén la cruz sobre alguien. El tatuaje se ve de un lado y el arma del otro: espera a que gire.','Keep the cross on somebody. The tattoo shows on one side and the gun on the other: wait until they turn.')
  }
  let shown=''
  function draw(){
    if(over)return
    const active=session.active&&step!=='done',done=step==='done',near=session.near(),state=active?'active':done?'done':declined||!near?'away':'offer'
    const words=active?guide():'',away=state==='away'?Math.ceil(session.distance()):0,left=Math.ceil(job?.time??0)
    const signature=[state,step,near,ready(),words,away,left,job?.marked,job?.left,failed,screenLost.shown,walk.aiming,readSettings().difficulty,document.documentElement.lang,touch.matches].join('/')
    if(signature===shown)return
    shown=signature
    const status=game.read().status,save=status==='saved'?tr('Local','Local'):status==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only'),key=touch.matches?'':'E · '
    hud.dataset.state=state
    hud.classList.toggle('talking',step==='talk')
    label.textContent=tr('Misión 6','Mission 6')+'  /  '+(replay?tr('Repetición','Replay'):tr('Techos · Tarde de sol','Roofs · Sunny afternoon'))+'  ·  '+save
    title.textContent=step==='talk'?'Toño':step==='find'&&job?tr('Ubicados: ','Found: ')+job.marked+' / '+job.total+' · '+clock(left):step==='stop'&&job?tr('Faltan ','Left ')+job.left+' · '+clock(left):
      done?tr('Plaza a salvo','The plaza is safe'):tr('Ojos sobre el sillar','Eyes on the Sillar')
    title.classList.toggle('hurry',(step==='find'||step==='stop')&&left<=20)
    accept.hidden=active&&step!=='talk'||state==='away'&&!near
    accept.disabled=!done&&step!=='talk'&&(!near||!ready())
    accept.textContent=key+(step==='talk'?tr('Seguir','Go on'):done?tr('Continuar','Continue'):state==='away'?tr('Hablar','Talk'):tr('Tomar el rifle','Take the rifle'))
    decline.hidden=state==='away'&&!replay
    decline.textContent=(touch.matches||state==='offer'&&!replay?'':'Q · ')+(done?tr('Jugar otra vez','Play again'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
    fire.disabled=!walk.aiming
    fire.classList.toggle('locked',step!=='stop')
    keys.innerHTML=touch.matches?'':tr('<b>Rueda</b> o <b>X</b> acercar · <b>Mayús</b> pulso firme · <b>G</b> bajar','<b>Wheel</b> or <b>X</b> closer · <b>Shift</b> steady hands · <b>G</b> lower')+(step==='stop'?tr(' · <b>Clic</b> o <b>Z</b> disparar',' · <b>Click</b> or <b>Z</b> shoot'):'')
    fire.textContent=step==='find'&&job?tr('Ubicados ','Found ')+job.marked+' / '+job.total:(touch.matches?'':'Z · ')+tr('Disparar','Shoot')
    hint.textContent=active?words:failed?tr('No se pudo iniciar','Could not start'):done?tr('«','“')+radio().thanks.text+tr('»','”'):
      state==='away'?tr('Toño · Portal sur de la plaza','Toño · South portal of the plaza')+' · '+away+' m. '+(near?'':tr('Sigue el punto amarillo del mapa.','Follow the yellow dot on the map.')):
      !ready()?tr('Preparando…','Preparing…'):
      tr('«Soy Toño, ¿te acuerdas de mí? Necesito tu ayuda. Hay gente del cartel escondida entre los turistas de la plaza. Toma este rifle con mira y sube al techo del portal.»','“I am Toño, do you remember me? I need your help. People of the cartel hide among the tourists of the plaza. Take this rifle with a scope and go up to the roof of the portal.”')
    intro.hidden=!(state==='offer'&&ready()&&!failed||done)
    if(state==='offer'&&!intro.hidden){
      const {cartel,misses,time}=levels[readSettings().difficulty],steps=[
        tr('Sube al techo por la escalera del portal.','Go up to the roof by the stairs of the portal.'),
        touch.matches?tr('Toca <b>Apuntar</b>, y luego <b>Acercar</b> para ver bien a la gente.','Tap <b>Aim</b>, and then <b>Closer</b> to see the people well.'):
          tr('<b>Apunta</b> con el botón derecho o G. <b>Acerca</b> la mira con la rueda o X.','<b>Aim</b> with the right button or G. Bring the sight <b>closer</b> with the wheel or X.'),
        tr('Son del cartel quienes tienen <b>un tatuaje en el cuello Y un arma</b> en la cintura. Son ','Those of the cartel have <b>a tattoo on the neck AND a gun</b> at the waist. There are ')+cartel+'.',
        tr('Con una sola señal no son del cartel: no les dispares.','With only one sign they are not of the cartel: do not shoot them.'),
        tr('<b>Primero ubícalos a todos.</b> Después se libera el rifle: ','<b>First find them all.</b> Then the rifle is released: ')+(touch.matches?tr('toca Disparar','tap Shoot'):tr('dispara con clic o Z','shoot with a click or Z'))+tr('. Al caer uno, los demás corren.','. When one falls, the others run.'),
        tr('Pierdes si hieres a otra persona, si uno escapa, si fallas más de ','You lose if you hurt anybody else, if one gets away, if you miss more than ')+misses+tr(' tiros o si pasan ',' shots, or after ')+clock(time)+tr(' minutos.',' minutes.')]
      intro.innerHTML='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+(replay?tr('Repetición sin premios.','Replay without rewards.'):tr('Premio: el rifle con mira y el acceso a los techos.','Reward: the rifle with its scope and access to the roofs.'))+'</p>'
    }else if(done)intro.innerHTML='<p>'+(replay?tr('Repetición sin premios adicionales.','Replay completed without extra rewards.'):tr('Ganaste el rifle con mira y el acceso a los techos.','You earned the rifle with its scope and access to the roofs.'))+'</p><p>'+
      tr('Toño tiene algo más que decirte: baja y búscalo en el Portal de San Agustín, al oeste de la plaza.','Toño has something more to tell you: go down and find him at the Portal de San Agustín, west of the plaza.')+'</p>'
  }
  function interact(){
    if(walk.paused||!walk.feet||signal.aborted||over)return false
    if(screenLost.shown){restart();return true}
    if(step==='talk'){next();return true}
    if(step==='done'){close();return true}
    if(session.active)return false
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||over||screenLost.shown||ending)return
    if(step==='done'){clear();step='idle';declined=false;replay=true;draw()}
    else if(step==='idle'){if(finished())close();else{declined=true;draw()}}
    else leave()
  }
  accept.onclick=()=>{accept.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  fire.onclick=()=>{fire.blur();trigger()}
  window.addEventListener('keydown',e=>{
    if(over||!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ'&&(step!=='idle'||replay||session.near()))cancel()
    if(e.code==='KeyZ')trigger()
  },{signal})
  window.addEventListener('blur',()=>{queued=false},{signal})
  document.addEventListener('game-language',()=>{if(screenLost.shown)announce();draw()},{signal})
  draw()

  /** Hands, breath and recoil move the scope, as in M01. */
  function steady(dt:number){
    phase+=dt
    recoil*=Math.exp(-dt*7)
    const holding=walk.aiming&&walk.steady&&!spent
    if(holding){breath-=dt;if(breath<=0){breath=0;spent=true}}
    else{breath=Math.min(BREATH,breath+dt*(spent?.8:1.3));if(breath>=BREATH*.6)spent=false}
    if(!walk.aiming){walk.sway(0,0);return}
    const amount=(reduced.matches?.3:touch.matches?.55:1)*(holding?.12:spent?1.7:1)*.0014
    walk.sway(amount*(Math.sin(phase*.83)+.45*Math.sin(phase*2.1+1)),amount*(.8*Math.sin(phase*1.17+2)+.4*Math.sin(phase*2.6))+(reduced.matches?0:recoil*.021))
  }
  const screen=new Vector3()
  function show(dt:number){
    for(const [i,b] of bodies.entries()){
      const s=job?.people[i]
      b.body.root.visible=!!s&&s.mood!=='gone'
      if(!s||s.mood==='gone'){b.guest.gone=true;b.tag.hidden=true;marks.delete(b);continue}
      const y=floor(s.at),down=s.mood==='down'
      b.body.update(dt,{x:s.at.x,y,z:s.at.z},s.yaw,s.speed,false,false,down?reduced.matches?1:Math.min(1,s.fallen/.75)**1.6:0)
      Object.assign(b.guest,{x:s.at.x,z:s.at.z,yaw:s.yaw,speed:s.speed,role:s.speed>.1?'walk':'browse',gone:down})
      const marked=s.marked&&!down&&step!=='done'
      if(marked)marks.set(b,Object.assign(b.dot,{x:s.at.x,z:s.at.z}));else marks.delete(b)
      screen.set(s.at.x,y+2.05,s.at.z).project(camera)
      b.tag.hidden=!marked||screen.z>1||screen.z<0||Math.abs(screen.x)>.97||Math.abs(screen.y)>.93
      if(!b.tag.hidden){b.tag.textContent=step==='stop'?'!':'✓';b.tag.style.left=50+50*screen.x+'%';b.tag.style.top=50-50*screen.y+'%'}
    }
  }
  /** The two signs of the person under the cross. */
  let panelText=''
  function tell(seen:ReturnType<Lookout['look']>){
    panel.hidden=!seen||!seen.near||step!=='find'
    if(panel.hidden){panelText='';return}
    const {who}=seen!,state=(['tattoo','gun'] as const).map(k=>who.marked||job!.knows(who,k)?who.has[k]?'yes':'no':'unknown'),text=state.join()+document.documentElement.lang
    if(text===panelText)return
    panelText=text
    for(const [i,k] of (['tattoo','gun'] as const).entries()){known[i]!.dataset.known=state[i];known[i]!.textContent=named(k)+' '+(state[i]==='yes'?'✓':state[i]==='no'?'✗':'?')}
  }
  function watch(dt:number){
    const feet=walk.feet!,event=job!.step(dt)
    if(ending){
      if((ending-=dt)<=0){ending=0;leave(true);walk.stumble(0);announce()}
      return
    }
    if(event){lose(event);return}
    const looking=walk.aiming&&walk.sightBlend>.7&&onRoof(feet)
    aim()
    const seen=looking?job!.look(eye,dir,camera.fov,dt):undefined
    tell(seen)
    quiet+=dt
    if(seen?.found){
      quiet=0
      if(job!.phase==='stop'){
        if(!report('identify','identified'))return
        go('stop')
        say(tr('«','“')+radio().stop.text+tr('»','”'),8)
      }else say(tr('¡Es del cartel! Tiene tatuaje y arma. Te faltan ubicar ','Of the cartel! Tattoo and gun. Still to find: ')+(job!.total-job!.marked)+'.',3.6)
    }else if(step==='find'&&quiet>HINT&&level!=='hard'&&job!.hidden){
      quiet=0
      const {x,z}=job!.hidden.at
      say(tr('Toño: «Mira ','Toño: “Look ')+(z<-8?tr('al fondo, delante de la Catedral','far off, before the Cathedral'):z>33?tr('abajo, cerca del portal','down here, near the portal'):tr('en medio de la plaza','in the middle of the plaza'))+
        (x<-10?tr(', a la izquierda.»',', to the left.”'):x>10?tr(', a la derecha.»',', to the right.”'):tr(', al centro.»',', in the centre.”')),6)
    }
    if(queued){queued=false;shoot()}
  }
  function speak(){
    const line=!walk.feet||over?'':step==='talk'?'m06-signs':step==='stop'?shownFor<10?'m06-stop':'':step==='done'?shownFor>2?'m06-thanks':'':
      step==='idle'&&session.near()&&!declined&&!failed&&!screenLost.shown&&ready()?'m06-offer':''
    voice.follow(line,step==='stop')
  }
  let passed=false
  /** SL_73. The mission is over, and the next one takes over the walk, with its own Toño at the Portal de San Agustín (SL_76). */
  function farewell(){
    if(passed||!onward||!walk.feet)return
    passed=true
    dress?.dispose();giver?.dispose();dress=giver=undefined;stand.gone=true
    onward(standing)
  }
  let elapsed=0
  function update(dt:number){
    if(signal.aborted)return
    const feet=walk.feet
    if(over){
      farewell()
      if(giver){giver.root.visible=!!feet;if(feet&&!walk.paused)giver.update(dt)}
      return
    }
    if(screenLost.shown&&!feet)restart()
    const there=session.active&&step!=='done'&&step!=='talk'&&feet?nextToRoof(feet):undefined
    if(there){
      route.anchor=there
      route.label=there===roofWay.stairs?tr('Escalera del portal','Portal stairs'):there===roofWay.landing?tr('Descanso','Landing'):tr('Techo','Roof')
    }
    pin.update(feet,walk.paused||step!=='idle'||screenLost.shown)
    mark.update(feet,walk.paused||!there)
    hud.hidden=!feet||screenLost.shown
    if(feet&&walk.paused){queued=false;return}
    shownFor+=dt
    speak()
    if(!feet)return
    stage()
    if(giver){
      giver.root.visible=true;stand.gone=false
      giver.attend(session.near()?{x:feet.x,y:feet.y+1.5,z:feet.z}:null);giver.update(dt)
    }
    noted=Math.max(0,noted-dt)
    if(step==='climb'&&onRoof(feet)&&report('climb','climbed'))go('talk')
    else if(step==='talk'&&shownFor>Math.max(6,radio().signs.text.length*.07)&&(!voice.heard||shownFor>25))next()
    if(step==='find'||step==='stop')watch(dt)
    if(session.active&&step!=='done'){
      steady(dt)
      document.body.classList.toggle('scoped',walk.aiming&&walk.sightBlend>.7)
      loadBar.style.transform=`scaleX(${1-(job?.loading??0)})`
      breathBar.style.transform=`scaleX(${breath/BREATH})`
      if(rifle)walk.brace(rifle.update(camera,dt,walk.shoulderAim,walk.shoulderSide,true,reduced.matches,walk.sightBlend))
    }
    if(job)show(dt)
    lines.update(dt);dust.update(dt)
    elapsed+=dt
    if(elapsed>.08){draw();elapsed=0}
  }
  return {update,get job(){return job},get step(){return step}}
}
