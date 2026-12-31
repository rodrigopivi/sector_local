import { heldPointer } from './heldPointer'
import type {CameraAccess} from './generative/capabilities'
import type {Scope} from './aimCamera'
import {needsRotation} from './orientation'
import {localize,text} from './language'
import {marketName} from './mercaderes/route'
import {linkAt} from './crossStreets/layout'
import {catalinaName} from './santaCatalina/layout'
import { hintSeconds, pauseSettings } from './settings'
import { districtName } from './sanFrancisco/contracts'
import { insideNave, passageName } from './passageLayout'
import { travelHeading } from './turn'
import { type Scene, type PerspectiveCamera } from 'three/webgpu'
import { actionState, bindings, type Action } from './input'
import { allThresholds, cathedral, createTraversal, currentThreshold, radius, type Block } from './traversal'
import { protagonist } from './protagonist'
import { clearance, followCamera } from './follow'
import { estimates } from './plaza'
import { registerWalk } from './debug/hooks'
import { createRideControl } from './rideControl'

interface Encounter {
  spawn:{x:number,z:number}
  obstacles:Block[]
  interact:()=>boolean
  prompt:()=>string
  scatter?:()=>void
  cameraAccess?:()=>CameraAccess
  /** SL_24. The rifle carries a telescopic sight. */
  scope?:Scope
  /** SL_57. A pistol: always over the shoulder, without a sight before the eye. */
  sidearm?:boolean
  reload?:()=>void
  leave?:()=>void
  onFootOnly?:()=>boolean
}

export function setupWalk(scene:Scene,camera:PerspectiveCamera,restore:()=>void,detail:()=>void,refresh:()=>void,resize:()=>void,onPause:(paused:boolean)=>void,spawn:Encounter['spawn'],onDebugJump?:()=>void){
  let encounter:Encounter|undefined
  const toggle=document.createElement('button')
  toggle.className='walk-toggle'
  toggle.textContent='Caminar'
  toggle.setAttribute('aria-pressed','false')
  const hud=document.createElement('div')
  hud.className='walk-hud'
  hud.innerHTML=`
    <span>WASD mover · Mayús esprintar · Espacio saltar · E explorar · P pausa<br>Arrastra o haz clic para mirar · Rueda zoom · C centrar</span>
    <button class="pad" aria-label="Moverse">✥</button>
    <button class="jump">Saltar</button>
    <button class="explore">Explorar</button>
    <button class="brake" aria-label="Frenar">Frenar</button>
    <button class="pause" aria-label="Pausa" title="Pausa (P)">Ⅱ</button>
    <output aria-live="polite"></output>`
  const pause=document.createElement('dialog')
  pause.className='walk-pause'
  pause.setAttribute('aria-label','Juego en pausa')
  pause.innerHTML=`<small>PLAZA DE ARMAS · AREQUIPA</small><h2>En pausa</h2>
    <p class="keys">Mantén WASD durante 2 s para correr.<br>Mayús esprintar · Espacio saltar<br>
    E explorar · H pista · C centrar · P continuar</p>
    <p class="touch-help">Mueve un poco el círculo para caminar. Mantenlo en el borde 2 s para correr o arrástralo más allá para esprintar.
    Desliza otro dedo sobre la plaza para mirar alrededor.</p>
    <button autofocus>Continuar</button>
    <button class="leave"></button>
    <div class="sources">${[
      ['© Rodrigo Pimentel','https://github.com/rodrigopivi/sector_local/blob/main/LICENSE.md'],
      ['© OpenStreetMap contributors (ODbL)','https://www.openstreetmap.org/copyright'],
      ['Copernicus DEM','./terrain.txt'],
      ['La Compañía: Unukorno, modificada','https://commons.wikimedia.org/wiki/File:Arequipa_Iglesia_de_la_Compania_de_Jesus.jpg'],
      ['CC BY 3.0','https://creativecommons.org/licenses/by/3.0'],
      ['Más créditos','https://github.com/rodrigopivi/sector_local/blob/main/THIRD_PARTY.md'],
    ].map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener">${name}</a>`).join(' · ')}</div>`
  const preferences=pauseSettings(resize)
  const {values:settings,panel}=preferences
  document.body.append(toggle,hud,pause)
  const stick=hud.querySelector<HTMLButtonElement>('.pad')!
  // SL_68. By touch the way back to the tour is here, because the card of a mission needs the top of the screen.
  const leave=pause.querySelector<HTMLButtonElement>('.leave')!
  const notice=hud.querySelector('output')!
  const params=new URLSearchParams(location.search)
  const audit=params.has('walkAudit')
  const lab=params.get('camera')==='lab'&&params.has('play')&&!params.has('campaign')
  const near=camera.near
  let noticeTime=0
  let message=''
  function translated(value:string){
    switch(value){
      case 'Frena del todo para bajarte.':return text(value,'Stop completely to dismount.')
      case 'Abrir puerta':return text(value,'Open door')
      case 'Cerrar puerta':return text(value,'Close door')
      case 'Da un paso atrás para que se abra la puerta.':return text(value,'Step back to let the door open.')
      case 'La puerta se cerrará cuando te apartes.':return text(value,'The door will close once you step away.')
      case 'Al café se entra a pie. Frena y bájate de la bicicleta.':return text(value,'Walk into the café. Stop and get off the bicycle.')
      case 'A la tienda se entra a pie. Frena y bájate de la bicicleta.':return text(value,'Walk into the shop. Stop and get off the bicycle.')
      case 'Tienda de tejidos · Calle Mercaderes':return text(value,'Textile shop · Calle Mercaderes')
      case 'Catedral de Arequipa · Nave':return text(value,'Arequipa Cathedral · Nave')
      case 'Pileta · El Tuturutu corona la fuente':return text(value,'Fountain · El Tuturutu stands atop the fountain')
      case 'Acércate a la pileta y pulsa Explorar o la tecla E.':return text(value,'Approach the fountain and press Explore or E.')
      default:return text(value,value.replace(/^Plaza de Armas · A (\d+) m del centro de la pileta$/,'Plaza de Armas · $1 m from the center of the fountain'))
    }
  }
  function announce(value:string){
    message=value
    notice.textContent=translated(value)
    noticeTime=hintSeconds[settings.difficulty]
  }
  // Bicycles (CORE_13): E gets on near a parked one and off once stopped.
  const ride=createRideControl(scene)
  const RIDE_HINT='W pedalear · S frenar · A D girar · Mayús esprintar · E bajarse (parado) · P pausa<br>Arrastra o haz clic para mirar · C centrar'
  let prompting=false
  const explore=hud.querySelector<HTMLButtonElement>('.explore')!
  function setRiding(on:boolean){
    if(prompting){prompting=false;notice.textContent='';noticeTime=0}
    document.body.classList.toggle('riding',on)
    hint.innerHTML=hintText()
    explore.textContent=on?text('Bajarse','Dismount'):text('Explorar','Explore')
    if(!on)rig?.ride(undefined)
  }
  /** Get on the nearest parked bicycle in reach, if any. */
  function getOn(){
    if(!player || encounter?.onFootOnly?.() || !ride.nearest(player.feet) || !ride.mount(player.feet,actor))return false
    resetSight()
    player.stop()
    setRiding(true)
    return true
  }
  const actions=actionState((action,pressed)=>{
    if(!player)return
    if(action==='shoot'&&pressed)encounter?.scatter?.()
    if(action==='reload'&&pressed)encounter?.reload?.()
    if(action==='aim')rig?.sight.hold(pressed)
    if(pressed && action==='interact'){
      if(ride.riding){
        if(ride.dismount()==='moving')announce('Frena del todo para bajarte.')
        canvas.dispatchEvent(new CustomEvent('plaza-action',{detail:{action,pressed}}))
        return
      }
      if(encounter?.interact())return
      // The door first. Bicycles stay out of its landing, so a step aside reaches one.
      const door=currentThreshold(player.feet)
      if(door?.offer(player.feet)){
        door.toggle()
        changed=true
        canvas.dispatchEvent(new CustomEvent('plaza-action',{detail:{action,pressed}}))
        return
      }
      if(getOn()){
        canvas.dispatchEvent(new CustomEvent('plaza-action',{detail:{action,pressed}}))
        return
      }
    }
    if(pressed){
      if(action==='jump')jump=true
      if(action==='center' && rig){
        rig.center(actor.root.rotation.y)
        changed=true
      }
      if(action==='interact'){
        const {x,z}=player.feet
        const local=cathedral.local(player.feet)
        const street=allThresholds().find(p=>p.ground(player!.feet)!==undefined)?.name??marketName(x,z,player!.feet.y)??linkAt(x,z)?.name??catalinaName(x,z)??districtName(x,z)??passageName(x,z)
        if(insideNave(local.x,local.z))announce('Catedral de Arequipa · Nave')
        else if(street)announce(street)
        else if(Math.max(Math.abs(x),Math.abs(z))<14)announce('Pileta · El Tuturutu corona la fuente')
        else announce('Plaza de Armas · A '+Math.round(Math.hypot(x,z))+' m del centro de la pileta')
      }
      if(action==='hint')announce('Acércate a la pileta y pulsa Explorar o la tecla E.')
    }
    canvas.dispatchEvent(new CustomEvent('plaza-action',{detail:{action,pressed}}))
  })
  let player:ReturnType<typeof createTraversal>|undefined
  const actor=protagonist()
  let rig:ReturnType<typeof followCamera>|undefined
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let changed=false
  function orbit(dx:number,dy:number){
    if(!rig)return false
    if(pause.open)return true
    const speed=settings.sensitivity/100
    rig.orbit(dx*speed,dy*speed)
    changed=true
    return true
  }
  let jump=false,stickX=0,stickY=0
  const thumb=heldPointer(stick,{accept:e=>(e.type!=='pointerdown' || e.button===0) && !pause.open,start:steer,move:steer,end:centre})
  function centre(){
    actions.release('pad')
    stick.classList.remove('sprinting')
    stickX=stickY=0
    stick.style.removeProperty('--x')
    stick.style.removeProperty('--y')
  }
  function clear(){
    player?.stop()
    actions.clear()
    rig?.sight.release()
    jump=false
    click=undefined
    thumb.release()
    centre()
  }
  window.addEventListener('blur',clear)
  window.addEventListener('resize',clear)
  document.addEventListener('visibilitychange',clear)
  const canvas=document.querySelector('canvas')!
  const hint=hud.querySelector('span')!
  const views=document.createElement('div')
  views.className='view-controls'
  views.innerHTML='<button class="view-cycle"></button><button class="view-side"></button><button class="view-aim"></button><button class="view-zoom"></button><i></i>'
  hud.append(views)
  const cycle=views.querySelector<HTMLButtonElement>('.view-cycle')!
  const swap=views.querySelector<HTMLButtonElement>('.view-side')!
  const magnify=views.querySelector<HTMLButtonElement>('.view-zoom')!
  const aim=views.querySelector<HTMLButtonElement>('.view-aim')!
  function toggleAim(){
    if(!rig||pause.open||needsRotation()||ride.riding)return
    rig.sight.toggleAim()
    drawSight()
    changed=true
  }
  aim.onclick=()=>{aim.blur();toggleAim()}
  function zoomLabel(){
    const near=(rig?.sight.magnification??1)>1
    magnify.textContent=rig?.sight.scoped?rig.sight.closest?text('Alejar','Wider'):text('Acercar','Closer'):near?'1×':'2×'
  }
  function toggleZoom(){
    if(!rig||pause.open||needsRotation()||rig.sight.mode==='third')return
    rig.sight.toggleZoom()
    zoomLabel()
    changed=true
  }
  magnify.onclick=()=>{magnify.blur();toggleZoom()}
  let previousView=''
  function drawSight(){
    const sight=rig?.sight
    const mode=sight&&sight.access!=='none'?sight.mode:''
    const aiming=!!sight?.aiming
    const state=[mode,sight?.equipped,aiming,document.documentElement.lang].join('/')
    if(state===previousView)return
    previousView=state
    views.classList.toggle('armed',!!sight?.equipped)
    views.classList.toggle('sidearm',!!encounter?.sidearm)
    views.classList.toggle('aiming',aiming)
    views.classList.toggle('scoped',!!sight?.scoped)
    aim.setAttribute('aria-pressed',String(aiming))
    aim.textContent=(matchMedia('(pointer:coarse)').matches?'':'G · ')+(aiming?text('Bajar','Lower'):text('Apuntar','Aim'))
    aim.title=text('Mira (G o mantener botón derecho)','Sight (G or hold right mouse)')
    zoomLabel()
    views.dataset.mode=mode
    cycle.textContent=mode==='third'?'3PP':mode.toUpperCase()
    cycle.disabled=sight?.access==='forced'
  }
  function resetSight(){
    rig?.sight.allow('none')
    actor.root.visible=true
    drawSight()
  }
  function switchSight(side:boolean){
    if(!rig||pause.open||needsRotation()||ride.riding||rig.sight.access==='none')return
    if(side)rig.sight.swap()
    else if(encounter?.sidearm)return
    else rig.sight.cycle()
    drawSight()
    changed=true
  }
  cycle.onclick=()=>{cycle.blur();switchSight(false)}
  swap.onclick=()=>{swap.blur();switchSight(true)}
  const unlocked=hint.innerHTML
  const locked=()=>document.pointerLockElement===canvas
  function hintText(){
    const keys=ride.riding
      ? text(RIDE_HINT,'W pedal · S brake · A D steer · Shift sprint · E dismount when stopped · P pause<br>Drag or click to look · C center')
      : text(unlocked,'WASD move · Shift sprint · Space jump · E explore · P pause<br>Drag or click to look · Wheel zoom · C center')
    return locked()?keys.replace(text('Arrastra o haz clic para mirar','Drag or click to look'),text('Esc liberar ratón','Esc release mouse')):keys
  }
  const keys=pause.querySelector('.keys')!,help=pause.querySelector('.touch-help')!
  const keysES=keys.innerHTML,helpES=help.textContent
  function explainControls(en:boolean){
    if(ride.riding){
      keys.innerHTML=text('W pedalear · S frenar · A D girar<br>Mayús esprintar · E bajarse al parar · P continuar',
        'W pedal · S brake · A D steer<br>Shift sprint · E dismount when stopped · P resume')
      help.textContent=text('Usa el círculo para pedalear y girar. Frena del todo antes de bajarte.',
        'Use the circle to pedal and steer. Brake to a stop before dismounting.')
      return
    }
    keys.innerHTML=en?'Hold WASD for 2 s to run.<br>Shift sprint · Space jump<br>E explore · H hint · C center · P resume':keysES
    help.textContent=en?'Drag the circle gently to walk. Hold at the edge for 2 s to run or drag farther to sprint. Swipe with another finger to look around.':helpES
  }
  localize(en=>{
    magnify.title=text('Cambiar aumento','Toggle zoom')
    cycle.title=text('Cambiar cámara (V)','Cycle camera (V)')
    swap.title=text('Cambiar hombro (X)','Swap shoulder (X)')
    swap.textContent=text('Hombro','Shoulder')
    toggle.textContent=player?text('Volver al recorrido','Back to tour'):text('Caminar','Walk')
    hint.innerHTML=hintText()
    stick.setAttribute('aria-label',en?'Move':'Moverse')
    hud.querySelector('.jump')!.textContent=en?'Jump':'Saltar'
    const brake=hud.querySelector('.brake')!
    brake.textContent=en?'Brake':'Frenar'
    brake.setAttribute('aria-label',brake.textContent)
    const button=hud.querySelector<HTMLButtonElement>('.pause')!
    button.title=en?'Pause (P)':'Pausa (P)'
    button.setAttribute('aria-label',en?'Pause':'Pausa')
    pause.setAttribute('aria-label',en?'Game paused':'Juego en pausa')
    pause.querySelector('h2')!.textContent=en?'Paused':'En pausa'
    pause.querySelector('button')!.textContent=en?'Resume':'Continuar'
    leave.textContent=text('Volver al recorrido','Back to tour')
    const links=pause.querySelectorAll('.sources a')
    links[3]!.textContent=en?'La Compañía: Unukorno, changed':'La Compañía: Unukorno, modificada'
    links[5]!.textContent=en?'More credits':'Más créditos'
    explainControls(en)
    explore.textContent=ride.riding?text('Bajarse','Dismount'):text('Explorar','Explore')
    if(prompting)showOffer(offered?.label,offered?.hint)
    else if(noticeTime>0)notice.textContent=translated(message)
  })
  let offered:{label:string,hint?:string}|undefined
  function showOffer(offer?:string,hint?:string){
    notice.textContent='E · '+(offer?translated(offer):text('Subir a la bicicleta','Ride bicycle'))+(hint?' · '+translated(hint):'')
    noticeTime=Infinity
    prompting=true
    explore.textContent=offer?translated(offer):text('Subir','Ride')
  }
  let click:{id:number,x:number,y:number}|undefined
  canvas.addEventListener('pointerdown',e=>{
    if(player && !pause.open && !locked() && e.pointerType==='mouse' && e.button===0){
      click={id:e.pointerId,x:e.clientX,y:e.clientY}
    }
  })
  canvas.addEventListener('pointermove',e=>{
    if(click?.id===e.pointerId && Math.hypot(e.clientX-click.x,e.clientY-click.y)>4)click=undefined
  })
  canvas.addEventListener('pointercancel',()=>{click=undefined})
  canvas.addEventListener('pointerup',e=>{
    if(click?.id!==e.pointerId)return
    click=undefined
    // Capture is optional. A denied request leaves drag orbit enabled.
    if(player && !pause.open && canvas.requestPointerLock)canvas.requestPointerLock()?.catch(()=>{})
  })
  document.addEventListener('pointerlockchange',()=>{
    if(locked() && (!player || pause.open)){document.exitPointerLock();return}
    if(!locked())clear()
    hint.innerHTML=hintText()
  })
  document.addEventListener('mousemove',e=>{
    if(locked())orbit(e.movementX,e.movementY)
  })
  canvas.addEventListener('wheel',e=>{
    if(!rig || pause.open || e.ctrlKey)return
    e.preventDefault()
    rig.zoom(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1))
    if(rig.sight.mode!=='third')zoomLabel()
    changed=true
  },{passive:false})
  function toggleWalk(){
    if(player){encounter?.leave?.();resetSight()}
    clear()
    notice.textContent=''
    noticeTime=0
    const starting=!player
    document.body.classList.toggle('walking',starting)
    toggle.textContent=starting?text('Volver al recorrido','Back to tour'):text('Caminar','Walk')
    toggle.setAttribute('aria-pressed',String(starting))
    toggle.blur()
    if(player){
      if(locked())document.exitPointerLock()
      ride.forceOff()
      setRiding(false)
      player=undefined
      rig=undefined
      actor.root.removeFromParent()
      actor.reset()
      camera.near=near
      delete toggle.dataset.feet
      delete toggle.dataset.view
      restore()
      return
    }
    player=createTraversal(estimates.bays,estimates.floor,encounter?.spawn??spawn)
    if(encounter)player.setObstacles(encounter.obstacles)
    ride.attach(player.blocks)
    scene.add(actor.root)
    rig=followCamera(camera,player.blocks)
    changed=true
    // Preserve depth precision across the square. With a 24-bit depth
    // buffer at 100 m, one step drops from ~8.5 mm to ~3.3 mm.
    camera.near=.18
    camera.fov=65
    camera.updateProjectionMatrix()
    advance(0)
    refresh()
  }
  function orientationChanged(){
    if(needsRotation())clear()
    onPause(pause.open||needsRotation())
  }
  document.addEventListener('game-orientation',orientationChanged)
  if(needsRotation())orientationChanged()
  toggle.onclick=toggleWalk
  function togglePause(){
    clear()
    if(pause.open){
      pause.close()
      panel.remove()
    }else{
      if(locked())document.exitPointerLock()
      explainControls(settings.language==='en')
      pause.querySelector('button')!.before(panel)
      pause.showModal()
    }
    onPause(pause.open)
  }
  const pauseButton=hud.querySelector<HTMLButtonElement>('.pause')!
  pauseButton.onclick=()=>{
    pauseButton.blur()
    togglePause()
  }
  pause.querySelector('button')!.onclick=togglePause
  leave.onclick=()=>{togglePause();if(player)toggleWalk()}
  pause.oncancel=e=>{e.preventDefault();togglePause()}
  window.addEventListener('keydown',e=>{
    if(!player || e.ctrlKey || e.altKey || e.metaKey || e.repeat)return
    if(e.code==='KeyP'){e.preventDefault();togglePause();return}
    if(pause.open)return
    if(e.code==='KeyG'){toggleAim();return}
    // Behind a scope there is no shoulder to swap: the same key comes closer.
    if(e.code==='KeyX'&&rig?.sight.scoped&&rig.sight.aiming){toggleZoom();return}
    if(e.code==='KeyV'||e.code==='KeyX'){switchSight(e.code==='KeyX');return}
    if(e.code==='Escape'){
      if(locked())document.exitPointerLock()
      else toggleWalk()
      return
    }
    if(e.code==='Space' && e.target instanceof HTMLButtonElement)return
    if(!Object.hasOwn(bindings,e.code))return
    const action=bindings[e.code as keyof typeof bindings]
    e.preventDefault()
    actions.press(e.code,action)
  })
  window.addEventListener('keyup',e=>actions.release(e.code))
  canvas.addEventListener('mousedown',e=>{
    if(!player || pause.open || (!locked()&&!(e.button===2&&rig?.sight.access!=='none')))return
    const code='Mouse'+e.button
    const action=bindings[code as keyof typeof bindings]
    if(action)actions.press(code,action)
  })
  window.addEventListener('mouseup',e=>actions.release('Mouse'+e.button))
  canvas.addEventListener('contextmenu',e=>{if(locked()||rig&&rig.sight.access!=='none')e.preventDefault()})
  function bindButton(selector:string,action:Action){
    const button=hud.querySelector<HTMLButtonElement>(selector)!
    button.onpointerdown=e=>{
      if(e.button===0 && player && !pause.open)e.preventDefault()
    }
    heldPointer(button,{
      accept:e=>e.type==='pointerdown' && e.button===0 && !!player && !pause.open,
      start(){actions.press('touch'+selector,action)},move(){},end(){actions.release('touch'+selector)},
    })
    button.onclick=e=>{
      if(e.detail || !player || pause.open)return
      actions.press(selector,action)
      actions.release(selector)
      button.blur()
    }
  }
  bindButton('.jump','jump')
  bindButton('.explore','interact')
  bindButton('.brake','back')
  function steer(e:PointerEvent){
    const r=stick.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const distance=Math.hypot(x,y)
    const scale=Math.max(32,distance)
    const sprint=distance>(stick.classList.contains('sprinting')?46:55)
    stick.classList.toggle('sprinting',sprint)
    if(sprint)actions.press('pad','sprint')
    else actions.release('pad')
    stickX=x/scale;stickY=y/scale
    stick.style.setProperty('--x',stickX*30+'px')
    stick.style.setProperty('--y',stickY*30+'px')
  }
  const down=(action:Action)=>Number(actions.down(action))
  // Leaves move after the player's own step, so they always see where he is.
  function moveDoor(dt:number){
    let moved=false
    for(const door of allThresholds())
      if(door.moving && door.step(dt,player?[{...player.feet,radius}]:[]))moved=true
    if(!moved)return false
    changed=true
    return true
  }
  function advance(dt:number,vehicle?:Block){
    if(!player)return moveDoor(dt)
    if(!rig)return false
    if(noticeTime>0){
      noticeTime-=dt
      if(noticeTime<=0)notice.textContent=''
    }
    const side=down('right')-down('left')+stickX
    const forward=down('forward')-down('back')-stickY
    if(ride.riding)return pedal(dt,side,vehicle)
    // Offer the nearest parked bicycle.
    const said=encounter?.prompt()
    const next=said?{label:said}:currentThreshold(player.feet)?.offer(player.feet)
    const reworded=next?.hint!==offered?.hint
    offered=next
    const offer=next?.label
    const near=!!offer||(!encounter?.onFootOnly?.()&&!!ride.nearest(player.feet))
    if(near && (!prompting||!noticeTime||reworded||explore.textContent!==(offer?translated(offer):text('Subir','Ride'))))showOffer(offer,next?.hint)
    else if(!near && prompting){notice.textContent='';noticeTime=0;prompting=false;explore.textContent=text('Explorar','Explore')}
    const c=Math.cos(rig.yaw),s=Math.sin(rig.yaw)
    const oldX=player.feet.x,oldZ=player.feet.z
    let wishX=side*c-forward*s,wishZ=-side*s-forward*c,facing:number|undefined
    if(led){
      // SL_48. The feet go to their place and the face turns, whatever the keys say.
      const x=led.x-oldX,z=led.z-oldZ,left=Math.hypot(x,z),k=left>.05?Math.min(.85,Math.max(.25,left/.4))/left:0
      wishX=x*k;wishZ=z*k;jump=false
      if(left<.35)facing=Math.atan2(-(led.face.x-oldX),-(led.face.z-oldZ))
      arriving=left>.06||facing===undefined||Math.abs(Math.atan2(Math.sin(facing-actor.root.rotation.y),Math.cos(facing-actor.root.rotation.y)))>.2
      rig.settle(led.view,dt,reduced.matches)
      changed=true
    }
    // SL_50. Out of step for a moment.
    else if(drag<1){wishX*=drag;wishZ*=drag;jump=false}
    if(vehicle)player.blocks.push(vehicle)
    // Behind the scope the sprint key holds the breath.
    player.step(dt,wishX,wishZ,!led&&drag===1&&actions.down('sprint')&&!(rig.sight.scoped&&rig.sight.aiming),jump)
    // Changing level inside a step adds walls after the vehicle, so it is not always the last one.
    const parked=vehicle?player.blocks.lastIndexOf(vehicle):-1
    if(parked>=0)player.blocks.splice(parked,1)
    moveDoor(dt)
    jump=false
    const {x,y,z}=player.feet
    const dx=x-oldX,dz=z-oldZ,distance=Math.hypot(dx,dz)
    const root=actor.root
    const access=encounter?.cameraAccess?.()??(lab&&!encounter?'full':'none')
    if(rig.sight.access!==access){rig.sight.allow(access,!!encounter?.scatter&&!encounter.sidearm,encounter?.scope);if(encounter?.sidearm)rig.sight.cycle();root.visible=true;changed=true}
    drawSight()
    const heading=facing??(rig.sight.mode==='third'?travelHeading(dx,dz,wishX,wishZ):rig.yaw)
    root.position.set(x,y,z)
    const animating=actor.pose(dt,dt?distance/Math.min(dt,.15):0,player.airborne,reduced.matches,heading)
    const eye=camera.position,ox=eye.x,oy=eye.y,oz=eye.z
    const oldFov=camera.fov,oldPitch=camera.rotation.x
    rig.follow(player.feet,dt,reduced.matches)
    const adjusting=rig.sight.transitioning||rig.sight.mode!=='third'
    if(adjusting){
      if(vehicle)player.blocks.push(vehicle)
      root.visible=!rig.applyAim(player.feet,dt,reduced.matches)
      if(vehicle)player.blocks.pop()
    }else if(access!=='none')root.visible=true
    if(!changed && oldFov===camera.fov && oldPitch===camera.rotation.x && ox===eye.x && oy===eye.y && oz===eye.z)return animating
    changed=false
    if(audit){
      toggle.dataset.feet=JSON.stringify([x,y,z])
      if(lab||encounter?.onFootOnly)toggle.dataset.view=JSON.stringify([...camera.position,...camera.quaternion,camera.fov])
    }
    detail()
    return true
  }
  let waved=false
  // Riding: the stick and keys drive the bicycle, not the walker.
  function pedal(dt:number,side:number,vehicle?:Block){
    if(!player || !rig)return false
    const clamp=(v:number)=>Math.min(1,Math.max(0,v))
    const controls={drive:clamp(down('forward')+Math.max(0,-stickY)),brake:clamp(down('back')+Math.max(0,stickY)),
      steer:Math.min(1,Math.max(-1,side)),sprint:actions.down('sprint')}
    // SL_48. No faster than the mission allows. At 0 the rider stops and gets off.
    if(most!==undefined&&Math.abs(ride.state?.speed??0)>=most){
      controls.drive=0;controls.sprint=false;controls.brake=ride.state&&ride.state.speed>.15?1:0
      if(most===0&&ride.dismount()==='ok')most=undefined
    }
    const result=ride.step(dt,controls,actor,reduced.matches,vehicle)
    moveDoor(dt)
    // Say it once per arrival, not on every frame at the line.
    const arrived=ride.atDoor()
    if(arrived && !waved)announce(arrived)
    waved=!!arrived
    jump=false
    if(result?.feet){
      Object.assign(player.feet,result.feet)
      const s=ride.state!
      rig.ride({speed:s.speed,heading:s.yaw})
    }else if(result?.off){
      // Off the bicycle: stand where the dismount clip ended.
      const {x,y,z}=result.off
      Object.assign(player.feet,{x,y,z})
      player.stop()
      actor.root.position.set(player.feet.x,player.feet.y,player.feet.z)
      actor.pose(dt,0,false,reduced.matches)
      setRiding(false)
    }
    rig.follow(player.feet,dt,reduced.matches)
    if(audit)toggle.dataset.feet=JSON.stringify([player.feet.x,player.feet.y,player.feet.z])
    changed=false
    detail()
    return true
  }
  // Development only (QA_04). Production builds replace DEV with false and drop this call.
  if(import.meta.env.DEV)registerWalk({
    get player(){return player},
    get yaw(){return actor.root.rotation.y},
    release:clear,
    place(x,z,yaw){
      encounter?.leave?.()
      resetSight()
      onDebugJump?.()
      if(!player)toggleWalk()
      clear()
      if(locked())document.exitPointerLock()
      // A teleport leaves any bicycle parked where it was.
      ride.forceOff()
      setRiding(false)
      player=createTraversal(estimates.bays,estimates.floor,{x,z})
      if(encounter)player.setObstacles(encounter.obstacles)
      ride.attach(player.blocks)
      rig=followCamera(camera,player.blocks)
      actor.reset(yaw)
      rig.center(yaw)
      changed=true
      advance(0)
      // Coalesce debug jumps into the ordinary frame loop.
      changed=true
      return player.feet
    },
    ride:{
      mount:getOn,
      dismount:()=>ride.dismount(),
      get state(){
        const s=ride.state
        return s?{bike:ride.bike!,phase:ride.phase,x:s.x,y:s.y,z:s.z,yaw:s.yaw,speed:s.speed,steer:s.steer,bars:s.bars,lean:s.lean,
          cadence:s.cadence,standing:s.standing,footDown:s.footDown,surface:s.surface,stopped:s.stopped}:null
      },
      get near(){return player?ride.nearest(player.feet)?.spec.id??null:null},
      get moved(){return ride.moved},
    },
  })
  // Read-only feet position while walking, for ambient reactions such as pigeons (ART_04).
  function install(next:Encounter){
    encounter=next
    player?.setObstacles(next.obstacles)
    return ()=>{
      if(encounter!==next)return
      encounter=undefined
      player?.setObstacles([])
    }
  }
  // Retain the original traversal and camera rig at the safe entry point.
  // The temporary walk shares the rendered character, never a second actor.
  function beginAttempt(){
    if(!player||!rig||player.airborne||ride.riding||pause.open)throw Error('Unsafe entry')
    const previous=player,view=rig
    const next=createTraversal(estimates.bays,estimates.floor,player.feet)
    const own=encounter?.obstacles??[]
    next.blocks.splice(0,next.blocks.length,...previous.blocks.filter(b=>!own.includes(b)))
    next.setObstacles(own)
    const nextView=followCamera(camera,next.blocks)
    nextView.center(view.yaw)
    clear()
    player=next
    rig=nextView
    // A mission may allow bicycles (SL_40). They push and stop against the new list.
    ride.attach(player.blocks)
    changed=true
    // SL_29. The walk goes on from here, unless `back` takes the player to the start.
    return (back=false)=>{
      if(!player)return
      if(!back){
        resetSight()
        ride.attach(player.blocks)
        changed=true
        return
      }
      clear()
      if(locked())document.exitPointerLock()
      resetSight()
      player=previous
      rig=view
      actor.reset()
      changed=true
      advance(0)
      changed=true
    }
  }
  let led:{x:number,z:number,face:{x:number,z:number},view:number}|undefined,arriving=false
  /** SL_48. Takes the player to a place on foot, facing another, and shows both from the side. Undefined gives the walk back. */
  function lead(to?:{x:number,z:number,face:{x:number,z:number}}){
    if(!to||!player){led=undefined;arriving=false;return}
    const yaw=Math.atan2(-(to.face.x-to.x),-(to.face.z-to.z)),room=(a:number)=>clearance({...to,y:player!.feet.y},Math.sin(a),Math.cos(a),3.5,player!.feet.y+1.2,player!.blocks)
    // From the right, where the hands are, unless a wall is there.
    const [a,b]=[yaw+1.15,yaw-1.15] as const
    led={...to,view:room(b)>room(a)+.8?b:a}
    arriving=true
  }
  /** SL_57. Turns the view to a heading, a little in each frame. */
  function view(yaw:number,dt:number){rig?.settle(yaw,dt,reduced.matches);changed=true}
  let drag=1
  /** SL_50. The share of their pace that the player keeps on foot, without a sprint. 1 gives it back. */
  function stumble(share=1){drag=share}
  let most:number|undefined
  /** SL_48. The most metres per second by bicycle for now. 0 stops it and gets off. */
  function limit(speed?:number){most=speed}
  /** SL_40. Where the player and the bicycles are. */
  function mark(){
    if(!player)return undefined
    const {x,z}=player.feet
    return {x,z,yaw:ride.state?.yaw??actor.root.rotation.y,bikes:ride.mark()}
  }
  /** Back to that place, on foot. The bicycles too: the one they came on stands beside them. */
  function recall(m:NonNullable<ReturnType<typeof mark>>){
    if(!player||!rig)return
    clear()
    resetSight()
    ride.forceOff()
    setRiding(false)
    const {x,z}=ride.recall(m.bikes)??m
    player=createTraversal(estimates.bays,estimates.floor,{x,z})
    if(encounter)player.setObstacles(encounter.obstacles)
    ride.attach(player.blocks)
    rig=followCamera(camera,player.blocks)
    actor.reset(m.yaw)
    rig.center(m.yaw)
    changed=true
  }
  return {sway(x:number,y:number){rig?.sight.sway(x,y)},get steady(){return actions.down('sprint')},get sightBlend(){return rig?.sight.blend??0},get aiming(){return !!rig?.sight.aiming},brace:actor.brace,reach:actor.offer,lead,view,limit,stumble,get leading(){return arriving},get shoulderSide(){return rig?.sight.side??1},get shoulderAim(){return rig?.sight.mode==='ots'},beginAttempt,mark,recall,install,get blocks(){return player?.blocks},
    get onFoot(){return !!player&&!player.airborne&&!ride.riding},
    /** SL_56. On a bicycle. Whoever jumps is not on foot, but does not ride either. */
    get riding(){return !!player&&ride.riding},
    advance,orbit,toggleWalk,character:actor.root,get quality(){return preferences.quality},get volume(){return settings.volume},get scale(){return settings.resolution/100},get paused(){return pause.open||needsRotation()},get feet():Readonly<{x:number,y:number,z:number}>|undefined{return player?.feet}}
}
