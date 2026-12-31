import {success} from '../../success'
import {airRifle,rifleSounds} from '../../airRifle'
import {lostScreen} from './lost'
import {pay,soles} from './savings'
import {waypoint} from './waypoint'
import {BoxGeometry,Mesh,MeshBasicMaterial,Vector3,type PerspectiveCamera,type Scene} from 'three/webgpu'
import {text as tr} from '../../language'
import {PAVING,PLUMAGE,pigeons,type Threat} from '../../pigeons'
import {feathers} from '../../feathers'
import {createResident,ownShared,sharedFrom,type Resident} from '../../residents/resident'
import {looks} from '../../residentLooks'
import type {Data} from '../../residents/model'
import type {pedestrians} from '../../pedestrians'
import type {setupWalk} from '../../walk'
import {foldRules} from './fold'
import type {openingSession} from './opening'
import type {Preparation} from 'gen-core'
import {FLOCKS,flockObjective,rules} from './flock'
import {gun,pellet,ranged,solids,startled,type Person} from './pellets'
import {voices} from '../../voices'
import {back,next,onGallery,pillar,way,tooHigh} from './gallery'

export type PlazaHost={
  camera:PerspectiveCamera,scene:Scene,residents:ReturnType<typeof pedestrians>,
  flocks:ReturnType<typeof pigeons>,data:()=>Data|undefined
}

const admin={id:'admin',x:-1.25,z:33.2,yaw:-2.55,top:0x914a2e}
export const plazaObstacles=[{x:admin.x,z:admin.z,w:.27,d:.27,c:1,s:0,top:1.85}]
/** SL_59. What she says at the end, one line for each key, with the recording of each. */
export const thanks=()=>[
  {voice:'m01-thanks',text:tr('¡Hey, gracias por la ayuda con las palomas! Aquí tienes tu recompensa.','Hey, thank you for the help with the pigeons! Here is your reward.')},
  {voice:'m01-next',text:tr('Oye, últimamente hay muchos carteristas en la plaza. Cerca de la pileta hay una turista: ve a ayudarla, por favor.','Listen, there are many pickpockets in the plaza lately. Near the fountain there is a tourist: go and help her, please.')},
]
/** What the next mission says first about the one just finished. */
export type News=()=>{title:string,text:string}
/** The scope goes from about 4 to 14 times. */
const scope={wide:16,narrow:5,ground:PAVING}
/** A pellet that strikes nearer than this to a flock makes it take off. */
const ALARM=4
/** Seconds that a breath can be held, and those it takes to catch it. */
const BREATH=4
const clock=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')

// SL_24. M01: take the job, go up to the gallery of the Portal de la Municipalidad and clear the plaza with the air rifle.
export function mountPlaza(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,preparation:Preparation,onward:(news:News)=>void){
  const {camera,scene,residents}=host
  const {game,service,anchor}=session
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const pin=waypoint(scene,camera,session)
  preparation.defer(pin.dispose)
  // The marker of the way up, while the job runs.
  const route={id:'M01',anchor:way.stairs as {x:number,y:number,z:number},label:'',active:false,near:()=>false,
    distance:()=>walk.feet?Math.hypot(walk.feet.x-route.anchor.x,walk.feet.z-route.anchor.z):Infinity}
  const guidePin=waypoint(scene,camera,route)
  preparation.defer(guidePin.dispose)
  const replay=session.completed.includes('M01')
  let actor:Resident|undefined,casting=false,assetsOwned:ReturnType<typeof ownShared>|undefined
  // They are cast later, once the crowd has loaded.
  preparation.defer(()=>{actor?.dispose();assetsOwned?.dispose()})
  function stage(){
    const data=host.data()
    if(!data||casting)return
    const assets=sharedFrom(residents,data)
    if(!assets)return
    casting=true
    const owned=assetsOwned=ownShared(assets)
    const adult=looks(24,19).filter(l=>l.age>=30&&!l.hat)[0]!
    try{
      const {id,x,z,yaw,top}=admin
      actor=createResident({id,look:{...adult,top,bottom:0x233043},transform:{x,y:PAVING,z,yaw},
        gesture:'nod',idleLook:true,seeds:{idle:51}},owned.shared,{reduced:()=>reduced.matches})
      scene.add(actor.root)
    }catch(e){
      actor=undefined
      owned.dispose()
      failed=true
      console.warn('M01',e)
    }
  }

  const hud=document.createElement('section')
  hud.className='clean-plaza'
  hud.innerHTML=`<div class="targets" aria-hidden="true"></div>
    <div class="brief"><div><small></small><strong></strong><span role="status"></span><div class="intro"></div></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div>
    <div class="gauge" aria-hidden="true"><b></b><b></b></div>
    <button class="shoot"></button>`
  foldRules(hud,preparation.signal)
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span'),intro=find('.intro')
  const accept=find('.accept') as HTMLButtonElement,decline=find('.decline')
  const fire=find('.shoot') as HTMLButtonElement
  const targets=find('.targets'),lens=document.createElement('div')
  // Under every control on the screen, so that they all stay legible.
  lens.className='scope-lens'
  lens.setAttribute('aria-hidden','true')
  document.body.prepend(lens)
  const [loadBar,breathBar]=[...hud.querySelectorAll<HTMLElement>('.gauge b')] as [HTMLElement,HTMLElement]
  document.body.append(hud)
  preparation.defer(()=>{hud.remove();lens.remove();document.body.classList.remove('scoped')})

  type Job={flock:ReturnType<typeof pigeons>,task:ReturnType<typeof flockObjective>}
  let job:Job|undefined
  let rifle:ReturnType<typeof airRifle>|undefined,walls:ReturnType<typeof solids>=[]
  let shot:{pellet:ReturnType<typeof pellet>,from:{x:number,y:number,z:number}}|undefined
  let queued=false,loading=0,breath=BREATH,spent=false,phase=0,recoil=0
  let declined=false,failed=false,done=false,over=false,bonus=false,arrived=false,feedback='',remaining=0
  let result:Job['task']['stats']|undefined
  /** SL_52. A shot that misses or hits a person loses the job. `ending` is the time left to see where it went. */
  let lost:'miss'|'person'|undefined,ending=0
  /** SL_54. Then the whole screen says so, and the job begins again from nothing with the administrator. */
  const screenLost=lostScreen(()=>restart())
  preparation.defer(()=>{screenLost.dispose();walk.stumble()})
  const why=()=>lost==='person'?tr('Le diste a una persona.','You hit a person.'):tr('Fallaste el tiro.','You missed the shot.')
  function announce(){
    screenLost.show(why(),tr('La misión empieza otra vez desde el principio, con la administradora de la plaza.','The mission begins again from the start, with the administrator of the plaza.'),touch.matches?'':'E · ')
    hud.hidden=true
  }
  function restart(){
    if(walk.paused||!screenLost.shown)return
    screenLost.hide()
    walk.stumble()
    lost=undefined
    declined=false
    draw()
  }
  const sounds=rifleSounds(()=>walk.volume),flecks=feathers()
  scene.add(flecks.mesh)
  preparation.defer(()=>{sounds.dispose();flecks.dispose()})
  // The pellet itself, drawn as a short pale streak.
  const streak=new Mesh(new BoxGeometry(.03,.03,1.5),new MeshBasicMaterial({color:0xfff1c4,transparent:true,opacity:.8,depthWrite:false}))
  streak.name='Balín';streak.visible=false
  scene.add(streak)
  preparation.defer(()=>{streak.removeFromParent();streak.geometry.dispose();streak.material.dispose()})
  const direction=new Vector3(),screen=new Vector3()
  const people:Person[]=[]
  function crowd(){
    people.length=0
    residents.people.forEach((p,i)=>{
      if(p.gone||Math.abs(p.x)>62||Math.abs(p.z)>62)return
      people.push({id:String(i),x:p.x,y:p.y,z:p.z,height:p.look.height-(p.role==='sit'?.48:p.sitting*.48),
        sheltered:Math.abs(p.x)>48||p.z>52})
    })
    people.push({id:'admin',x:admin.x,y:PAVING,z:admin.z,height:1.72,sheltered:false})
    return people
  }
  const voice=voices()
  preparation.defer(voice.dispose)
  /** After the last pigeon: the way back to her, then her words. */
  let paid=false,closing:'back'|'talk'|undefined,said=0,spoken=0,greeted=false
  const posted=()=>!!walk.feet&&onGallery(walk.feet)
  const controls=()=>({area:posted()?'plaza.flock':'outside',paused:walk.paused,cinematic:false,
    aim:walk.shoulderAim?'ots' as const:'third' as const,touch:touch.matches,reducedMotion:reduced.matches,
    sheltered:false,lensClearance:3.6,moving:false,onFoot:walk.onFoot})
  function say(s:string,seconds=1.7){feedback=s;remaining=seconds}

  function dismissJob(){
    job?.flock.dispose()
    job=undefined
    shot=undefined
    streak.visible=false
    reactions.length=0
    targets.querySelectorAll('em').forEach(e=>e.remove())
  }
  function leave(toStart=false){
    if(over)return
    // The job is done and saved. Whoever leaves the walk now finds her again, with the same words.
    if(closing){
      voice.stop()
      if(closing==='talk')walk.lead()
      closing='back'
      return
    }
    queued=false
    walk.sway(0,0)
    rifle?.dispose()
    rifle=undefined
    dismissJob()
    host.flocks.root.visible=true
    session.leave(toStart)
    document.body.classList.remove('opening-active')
    document.body.classList.remove('scoped')
    actor?.reset()
    draw()
  }
  /** M01 is complete. The last pigeons fly off, the plaza stays clear, and the player goes back to her (SL_59). */
  function finish(){
    closing='back'
    queued=false
    shot=undefined
    streak.visible=false
    reactions.length=0
    walk.sway(0,0)
    rifle?.dispose()
    rifle=undefined
    session.leave()
    document.body.classList.remove('opening-active','scoped')
    voice.prepare(...thanks().map(l=>l.voice))
    draw()
  }
  /** She is face to face with the player. */
  function speak(){
    closing='talk';paid=true
    said=spoken=0
    const {x,z}=walk.feet!,l=Math.hypot(x-admin.x,z-admin.z)||1,far=Math.max(1.15,Math.min(1.7,l))
    walk.lead({x:admin.x+(x-admin.x)/l*far,z:admin.z+(z-admin.z)/l*far,face:admin})
    actor?.greet()
    voice.say(thanks()[0]!.voice)
    draw()
  }
  function goOn(){
    spoken=0
    const line=thanks()[++said]
    if(line){voice.say(line.voice);draw();return}
    voice.stop()
    walk.lead()
    part()
  }
  /** The next mission takes over. */
  function part(){
    over=true
    closing=undefined
    hud.hidden=true
    pin.update(undefined)
    guidePin.update(undefined)
    const r=result!
    onward(()=>({title:tr('Plaza despejada','Plaza cleared'),
      text:r.wanted+tr(' palomas sin fallar · ',' pigeons without a miss · ')+clock(r.time)+' · '+
        (replay?tr('Sin nuevos premios','No new rewards'):tr('Te quedas con el rifle de aire y ganaste ','You keep the air rifle and earned ')+soles(pay.M01!.soles)+(bonus?tr(' + bono limpio de ',' + a clean bonus of ')+soles(pay.M01!.clean!):''))}))
  }
  /** Set out the flocks and the clock. The campaign attempt has just begun. */
  function prepare(){
    if(!game.dispatch(game.read().token!,'accepted'))throw Error('M01 offer')
    const flock=pigeons({homes:FLOCKS.map(f=>({...f,radius:2.2})),rest:1,reduced:()=>reduced.matches})
    job={flock,task:flockObjective(game,service,controls)}
    scene.add(flock.root)
    declined=failed=arrived=spent=false
    loading=recoil=remaining=0
    breath=BREATH
  }
  function start(){
    if(screenLost.shown||!session.near()||session.active||done||closing||!actor||!residents.ready)return false
    voice.stop()
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      // Down here the plaza is what the player walks against. Upstairs the pellets still need it.
      walls=solids(walk.blocks!,pillar)
      lost=undefined
      prepare()
      host.flocks.root.visible=false
      rifle=airRifle(walk.character)
      actor.greet()
      document.body.classList.add('opening-active')
      draw()
    }catch(e){failed=true;leave();console.warn('M01',e)}
    return true
  }
  function trigger(){
    if(!done&&!lost&&!walk.paused&&session.active)queued=true
  }
  function shoot(){
    if(!job||lost||shot||loading>0)return
    if(!posted()){say(tr('Dispara desde el segundo piso del portal.','Shoot from the second floor of the portal.'));return}
    if(!walk.aiming){say(touch.matches?tr('Toca Apuntar para usar la mira.','Tap Aim to use the scope.'):tr('Mantén el botón derecho o pulsa G para apuntar.','Hold the right button or press G to aim.'),2.4);return}
    if(!job.task.shoot())return
    camera.updateMatrixWorld()
    camera.getWorldDirection(direction)
    const {x,y,z}=direction,from={x:camera.position.x+x*.6,y:camera.position.y+y*.6,z:camera.position.z+z*.6},flock=job.flock
    shot={pellet:pellet(from,direction,()=>({birds:flock.birds,people:crowd(),blocks:walls}),ranged(camera.position,direction)),from}
    loading=gun.reload
    recoil=1
    // The message of the last shot must not stand for this one.
    remaining=0
    rifle?.fire()
    sounds.shot()
    sounds.reload(gun.reload)
  }
  function react(id:string){
    const p=id==='admin'?{x:admin.x,y:PAVING,z:admin.z}:residents.people[Number(id)]
    if(!p)return
    const mark=document.createElement('em')
    mark.textContent='!'
    targets.append(mark)
    reactions.push({mark,p,t:1.5})
  }
  const reactions:{mark:HTMLElement,p:{x:number,y:number,z:number},t:number}[]=[]
  function lose(why:'miss'|'person'){
    lost=why
    ending=1.1
    queued=false
    draw()
  }
  function settle(hit:NonNullable<ReturnType<ReturnType<typeof pellet>['step']>>){
    const {task,flock}=job!,{at}=hit
    if(hit.kind==='gone'){lose('miss');return}
    sounds.strike(Math.hypot(at.x-camera.position.x,at.z-camera.position.z),hit.kind==='bird')
    const scared=startled(people,hit)
    if(scared.length){
      task.scare(scared.length)
      scared.forEach(react)
    }
    if(hit.kind!=='bird'){
      flecks.burst(at,false,0xd8cfc0)
      FLOCKS.forEach((f,i)=>{if(Math.hypot(f.x-at.x,f.z-at.z)<ALARM)flock.alarm(i,at.x,at.z)})
      lose(hit.kind==='person'?'person':'miss')
      return
    }
    const flying=flock.birds[hit.bird]!.state!=='ground'
    flecks.burst(at,true,PLUMAGE[hit.bird%PLUMAGE.length]!.getHex())
    flock.drop(hit.bird,at)
    const left=task.hit(),scare=scared.length?tr(' · ⚠ Sin bono',' · ⚠ No bonus'):''
    if(left===null)return
    if(left===0){
      // The job is done. All the others leave the plaza.
      FLOCKS.forEach((_,i)=>flock.dismiss(i,at))
      done=true
      success()
      result=task.stats
      bonus=game.read().completed.find(m=>m.id==='M01')?.clean??false
      say('✓ '+tr('¡Listo! Plaza despejada','Done! Plaza cleared')+scare,2.6)
      return
    }
    say((flying?tr('¡Al vuelo! ','On the wing! '):tr('¡Le diste! ','Hit! '))+(left===1?tr('Falta 1','1 left'):tr('Faltan ','Left ')+left)+scare,2.4)
  }
  function project(pin:HTMLElement,p:{x:number,z:number},height:number){
    screen.set(p.x,height,p.z).project(camera)
    pin.hidden=screen.z>1||screen.z<0||Math.abs(screen.x)>.98||Math.abs(screen.y)>.95
    if(!pin.hidden){
      pin.style.left=(50+50*screen.x)+'%'
      pin.style.top=(50-50*screen.y)+'%'
    }
  }
  let guide=''
  function guidePlayer(){
    const feet=walk.feet!
    camera.updateMatrixWorld()
    const there=next(feet)
    route.active=!there
    if(there){
      route.anchor=there
      route.label=there===way.stairs?tr('Escalera del portal','Portal stairs'):there===way.landing?tr('Segundo piso','Second floor'):tr('Baranda','Railing')
    }
    if(remaining>0){guide=feedback;return}
    if(there){
      guide=tooHigh(feet)?tr('Subiste un piso de más. Baja un piso por la misma escalera.','You are one floor too high. Go down one floor by the same stairs.'):there===way.stairs?tr('Sube al segundo piso del portal, detrás de ti.','Go up to the second floor of the portal behind you.'):
        there===way.landing?tr('Sigue subiendo. En el descanso, sal a la galería.','Keep climbing. At the landing, walk out to the gallery.'):tr('Acércate a la baranda.','Walk to the railing.')
      return
    }
    if(!walk.aiming){
      guide=touch.matches?tr('Toca Apuntar y busca palomas en la plaza.','Tap Aim and look for pigeons in the plaza.'):
        tr('Botón derecho o G para apuntar. Busca palomas en la plaza.','Right button or G to aim. Look for pigeons in the plaza.')
      return
    }
    guide=touch.matches?tr('Pon la cruz sobre una paloma y toca Disparar. Acercar aumenta.','Put the cross on a pigeon and tap Shoot. Closer zooms in.'):
      tr('Pon la cruz sobre una paloma. Clic o Z: disparar · Rueda: zoom · Mayús: pulso firme','Put the cross on a pigeon. Click or Z: shoot · Wheel: zoom · Shift: steady hands')
  }
  let last=''
  function draw(){
    if(over)return
    const active=session.active,near=session.near()
    const ready=!!actor&&residents.ready
    const state=closing?'closing':active?'active':declined||!near?'away':'offer'
    const stats=job?.task.stats
    const signature=[state,closing,said,near,ready,guide,feedback,stats?.hits,stats?.shots,stats?.panicked,failed,done,lost,screenLost.shown,walk.aiming,posted(),
      walk.onFoot,document.documentElement.lang,touch.matches,state==='away'?Math.ceil(session.distance()):0].join('/')
    if(signature===last)return
    last=signature
    const storage=game.read().status
    const save=storage==='saved'?tr('Local','Local'):storage==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only')
    hud.dataset.state=state
    hud.hidden=!walk.feet||screenLost.shown
    const key=touch.matches?'':'E · '
    accept.disabled=!closing&&(!near||!ready)
    decline.hidden=state==='away'||!!closing
    decline.textContent=active?(touch.matches?'':'Q · ')+tr('Salir','Leave'):tr('Ahora no','Not now')
    accept.hidden=active||closing==='back'
    hud.classList.toggle('talking',closing==='talk')
    accept.textContent=key+(closing?tr('Seguir','Go on'):state==='away'?tr('Hablar','Talk'):tr('Tomar el rifle','Take the rifle'))
    fire.disabled=!walk.aiming||!posted()
    fire.textContent=(touch.matches?'':'Z · ')+tr('Disparar','Shoot')
    label.textContent=tr('Misión 1','Mission 1')+'  /  '+(active&&stats?
      (stats.panicked?tr('⚠ Sin bono','⚠ No bonus'):tr('Bono limpio ✓','Clean bonus ✓')):
      (replay?tr('Repetición','Replay'):tr('Plaza de Armas','Plaza de Armas'))+'  ·  '+save)
    title.textContent=closing==='talk'?tr('Administradora','Administrator'):lost?tr('Misión perdida','Mission lost'):done?tr('Plaza despejada','Plaza cleared'):active&&stats?
      tr('Palomas','Pigeons')+' '+stats.hits+' / '+stats.wanted:tr('Operación Plaza Limpia','Operation Clean Plaza')
    hint.textContent=closing==='talk'?tr('«','“')+thanks()[said]!.text+tr('»','”'):closing?tr('Vuelve con la administradora: tiene tu recompensa. Sigue el punto amarillo.','Go back to the administrator: she has your reward. Follow the yellow dot.'):lost?why():active?done?feedback:guide:failed?tr('No se pudo iniciar','Could not start'):!ready?tr('Esperando al personal de la plaza','Waiting for plaza staff'):
      state==='away'?tr('Administración · Sendero sur','Administrator · South path')+' · '+Math.ceil(session.distance())+' m':
      tr('«Hola, trabajo en la administración de la Catedral. Las palomas ensucian y dañan sus muros de sillar. Toma este rifle: necesitamos que nos ayudes a despejar la plaza de palomas. Pero ten mucho cuidado de no herir a nadie, o habrá problemas.»','“Hello, I work for the Cathedral. The pigeons soil and damage its sillar walls. Take this rifle: we need you to help us clear the plaza of pigeons. But be very careful not to hurt anybody, or there will be trouble.”')
    // Who asks and why stands above. Here is what to do, in order, and what it pays.
    intro.hidden=closing?closing!=='talk'||said>0:state!=='offer'||!ready||failed
    if(closing)intro.innerHTML='<p>'+(replay?tr('Repetición sin premios.','Replay without rewards.'):tr('Te quedas con el rifle de aire y recibes ','You keep the air rifle and receive ')+soles(pay.M01!.soles)+(bonus?tr(' + bono limpio de ',' + a clean bonus of ')+soles(pay.M01!.clean!):'')+'.')+'</p>'
    else if(!intro.hidden){
      const steps=[
        tr('Sube al segundo piso del portal que está detrás de ti. Sigue la marca amarilla.','Go up to the second floor of the portal behind you. Follow the yellow mark.'),
        touch.matches?tr('Toca Apuntar, pon la cruz sobre una paloma y toca Disparar.','Tap Aim, put the cross on a pigeon and tap Shoot.'):
          tr('Apunta con el botón derecho o G. Dispara con clic o Z.','Aim with the right button or G. Shoot with a click or Z.'),
        tr('Derriba ','Bring down ')+rules.pigeons+tr(' palomas, las que quieras. No hay límite de tiempo.',' pigeons, any of them. There is no time limit.'),
        tr('Si fallas un tiro o le das a una persona, pierdes y empiezas de cero.','If you miss a shot or hit a person, you lose and start over.')]
      intro.innerHTML='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+
        tr('Premio: el rifle y ','Reward: the rifle and ')+soles(pay.M01!.soles)+tr('. Son ','. It is ')+soles(pay.M01!.clean!)+tr(' más si ningún balín cae cerca de la gente.',' more if no pellet lands near people.')+'</p>'
    }
  }
  function interact(){
    if(walk.paused||!walk.feet||preparation.signal.aborted)return false
    if(screenLost.shown){restart();return true}
    if(closing==='talk'){goOn();return true}
    if(closing||session.active)return false
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||done||lost)return
    voice.stop()
    if(session.active)leave()
    else{declined=true;draw()}
  }
  accept.onclick=()=>{accept.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  fire.onclick=()=>{fire.blur();trigger()}
  preparation.defer(walk.install({spawn:anchor,obstacles:plazaObstacles,prompt:()=>'',interact,leave,scatter:trigger,scope,
    cameraAccess:()=>session.active&&posted()?session.cameraAccess:'none',onFootOnly:()=>session.active}))
  // An attempt under way ends first, while the walk still has its controls.
  preparation.defer(leave)
  preparation.defer(dismissJob)
  const {signal}=preparation
  window.addEventListener('keydown',e=>{
    if(!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ')cancel()
    if(e.code==='KeyZ')trigger()
  },{signal})
  window.addEventListener('blur',()=>{queued=false},{signal})
  document.addEventListener('visibilitychange',()=>{queued=false},{signal})
  document.addEventListener('game-language',()=>{if(screenLost.shown)announce();draw()},{signal})
  draw()
  /** Hands, breath and recoil move the scope. */
  function steady(dt:number){
    phase+=dt
    recoil*=Math.exp(-dt*7)
    const aiming=walk.aiming,holding=aiming&&walk.steady&&!spent
    if(holding){breath-=dt;if(breath<=0){breath=0;spent=true}}
    else{breath=Math.min(BREATH,breath+dt*(spent?.8:1.3));if(breath>=BREATH*.6)spent=false}
    if(!aiming){walk.sway(0,0);return}
    const amount=(reduced.matches?.3:touch.matches?.55:1)*(holding?.12:spent?1.7:1)*.0019
    const x=amount*(Math.sin(phase*.83)+.45*Math.sin(phase*2.1+1)),y=amount*(.8*Math.sin(phase*1.17+2)+.4*Math.sin(phase*2.6))
    walk.sway(x,y+(reduced.matches?0:recoil*.021))
  }
  let elapsed=0
  function update(dt:number,nearby:Threat|null){
    if(signal.aborted)return
    if(over){
      if(actor)actor.root.visible=!!walk.feet
      if(walk.paused||!walk.feet)return
      actor?.update(dt)
      flecks.update(dt)
      job?.flock.update(dt,nearby)
      return
    }
    if(screenLost.shown&&!walk.feet)restart()
    const down=closing==='back'&&walk.feet?back(walk.feet):undefined
    if(down){
      route.anchor=down
      route.active=false
      route.label=down===way.stairs?tr('Baja a la plaza','Down to the plaza'):tr('Escalera','Stairs')
    }
    pin.update(walk.feet,done&&closing!=='back'||!!down||walk.paused||screenLost.shown)
    guidePin.update(walk.feet,!down&&(!job||done)||walk.paused)
    hud.hidden=!walk.feet||screenLost.shown
    if(actor)actor.root.visible=!!walk.feet
    if(walk.paused||!walk.feet){queued=false;return}
    stage()
    if(closing==='back'&&actor&&session.near())speak()
    // Without a key she goes on once she has finished, and after the time to read.
    else if(closing==='talk'&&!walk.leading&&(spoken+=dt)>Math.max(4,thanks()[said]!.text.length*.075)&&(!voice.heard||spoken>20)){
      goOn()
      if(over)return
    }
    // Her offer is heard once each time that the player comes to her.
    const offers=session.near()&&!session.active&&!closing&&!declined&&!screenLost.shown&&!!actor&&residents.ready
    if(offers&&!greeted){greeted=true;voice.say('m01-offer')}
    else if(greeted&&!closing&&session.distance()>4){greeted=false;voice.stop()}
    actor?.attend(session.near()?walk.feet:null)
    actor?.update(dt)
    flecks.update(dt)
    if(job&&closing)job.flock.update(dt,nearby)
    else if(job){
      const {flock,task}=job
      flock.update(dt,nearby)
      remaining-=dt
      if(!arrived&&posted()){
        arrived=true
        say(tr('Ahí están. Sin apuro: no hay límite de tiempo.','There they are. No hurry: there is no time limit.'),3)
      }
      if(arrived&&!done&&!lost)task.tick(dt)
      if(loading>0)loading-=dt
      if(queued){queued=false;shoot()}
      if(shot){
        const hit=shot.pellet.step(dt),{at}=shot.pellet
        const far=Math.hypot(at.x-shot.from.x,at.y-shot.from.y,at.z-shot.from.z)
        streak.visible=!hit&&far>4
        streak.position.set(at.x,at.y,at.z)
        streak.lookAt(shot.from.x,shot.from.y,shot.from.z)
        if(hit){shot=undefined;settle(hit)}
      }
      steady(dt)
      const aiming=walk.aiming&&walk.sightBlend>.7
      document.body.classList.toggle('scoped',aiming)
      loadBar.style.transform=`scaleX(${1-Math.max(0,loading)/gun.reload})`
      breathBar.style.transform=`scaleX(${breath/BREATH})`
      if(rifle)walk.brace(rifle.update(camera,dt,walk.shoulderAim,walk.shoulderSide,true,reduced.matches,walk.sightBlend))
      if(done&&remaining<=0){finish();return}
      if(lost&&(ending-=dt)<=0){leave(true);walk.stumble(0);announce();return}
      guidePlayer()
      for(let i=reactions.length-1;i>=0;i--){
        const r=reactions[i]!
        r.t-=dt
        if(r.t<=0){r.mark.remove();reactions.splice(i,1)}
        else project(r.mark,r.p,r.p.y+2)
      }
    }
    elapsed+=dt
    if(elapsed>.1){draw();elapsed=0}
  }
  return {update,/** SL_74. She still has the reward. */get owes(){return done&&!paid&&!over},get birds(){return job?.flock.birds}}
}
