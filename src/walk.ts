import {marketFloor} from './mercaderes/route'
import {linkAt} from './crossStreets/layout'
import {catalinaName} from './santaCatalina/layout'
import { pauseSettings } from './settings'
import { districtName } from './sanFrancisco/contracts'
import { insideNave, passageName } from './passageLayout'
import { travelHeading } from './turn'
import { type Scene, type PerspectiveCamera } from 'three/webgpu'
import { actionState, bindings, type Action } from './input'
import { cathedral, createTraversal, type Block } from './traversal'
import { protagonist } from './protagonist'
import { followCamera } from './follow'
import { estimates } from './plaza'
import { registerWalk } from './debug/hooks'
import { createRideControl } from './rideControl'

export function setupWalk(scene:Scene,camera:PerspectiveCamera,restore:()=>void,detail:()=>void,refresh:()=>void,resize:()=>void,onPause:(paused:boolean)=>void){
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
    <div class="sources">© OpenStreetMap contributors (ODbL) · Copernicus DEM</div>`
  const {values:settings,panel}=pauseSettings(resize)
  document.body.append(toggle,hud,pause)
  const stick=hud.querySelector<HTMLButtonElement>('.pad')!
  const notice=hud.querySelector('output')!
  const audit=new URLSearchParams(location.search).has('walkAudit')
  const near=camera.near
  let noticeTime=0
  function announce(text:string){
    notice.textContent=text
    noticeTime=4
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
    explore.textContent=on?'Bajarse':'Explorar'
    if(!on)rig?.ride(undefined)
  }
  /** Get on the nearest parked bicycle in reach, if any. */
  function getOn(){
    if(!player || !actor || !ride.nearest(player.feet) || !ride.mount(player.feet,actor))return false
    player.stop()
    setRiding(true)
    return true
  }
  const actions=actionState((action,pressed)=>{
    if(!player)return
    if(pressed && action==='interact' && actor){
      if(ride.riding){
        if(ride.dismount()==='moving')announce('Frena del todo para bajarte.')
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
      if(action==='center' && rig && actor){
        rig.center(actor.root.rotation.y)
        changed=true
      }
      if(action==='interact'){
        const {x,z}=player.feet
        const local=cathedral.local(player.feet)
        const street=marketFloor(x,z)!==undefined?'Calle Mercaderes':linkAt(x,z)?.name??catalinaName(x,z)??districtName(x,z)??passageName(x,z)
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
  let actor:ReturnType<typeof protagonist>|undefined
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
  let jump=false,stickX=0,stickY=0,pointer:number|undefined
  function release(){
    actions.release('pad')
    stick.classList.remove('sprinting')
    pointer=undefined
    stickX=stickY=0
    stick.style.removeProperty('--x')
    stick.style.removeProperty('--y')
  }
  function clear(){
    player?.stop()
    actions.clear()
    jump=false
    click=undefined
    release()
  }
  window.addEventListener('blur',clear)
  window.addEventListener('resize',clear)
  document.addEventListener('visibilitychange',clear)
  const canvas=document.querySelector('canvas')!
  const hint=hud.querySelector('span')!
  const unlocked=hint.innerHTML
  const locked=()=>document.pointerLockElement===canvas
  function hintText(){
    const text=ride.riding?RIDE_HINT:unlocked
    return locked()?text.replace('Arrastra o haz clic para mirar','Esc liberar ratón'):text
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
    changed=true
  },{passive:false})
  function toggleWalk(){
    clear()
    notice.textContent=''
    noticeTime=0
    const starting=!player
    document.body.classList.toggle('walking',starting)
    toggle.textContent=starting?'Volver al recorrido':'Caminar'
    toggle.setAttribute('aria-pressed',String(starting))
    toggle.blur()
    if(player){
      if(locked())document.exitPointerLock()
      ride.forceOff()
      setRiding(false)
      player=undefined
      rig=undefined
      actor!.root.removeFromParent()
      actor!.reset()
      camera.near=near
      delete toggle.dataset.feet
      restore()
      return
    }
    player=createTraversal(estimates.bays,estimates.floor)
    ride.attach(player.blocks)
    actor??=protagonist()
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
  toggle.onclick=toggleWalk
  function togglePause(){
    clear()
    if(pause.open){
      pause.close()
      panel.remove()
    }else{
      if(locked())document.exitPointerLock()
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
  pause.oncancel=e=>{e.preventDefault();togglePause()}
  window.addEventListener('keydown',e=>{
    if(!player || e.ctrlKey || e.altKey || e.metaKey || e.repeat)return
    if(e.code==='KeyP'){e.preventDefault();togglePause();return}
    if(pause.open)return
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
    if(!player || pause.open || !locked())return
    const code='Mouse'+e.button
    const action=bindings[code as keyof typeof bindings]
    if(action)actions.press(code,action)
  })
  window.addEventListener('mouseup',e=>actions.release('Mouse'+e.button))
  canvas.addEventListener('contextmenu',e=>{if(locked())e.preventDefault()})
  function bindButton(selector:string,action:Action){
    const button=hud.querySelector<HTMLButtonElement>(selector)!
    button.onpointerdown=e=>{
      if(e.button!==0 || !player || pause.open)return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      actions.press('touch'+e.pointerId,action)
    }
    button.onlostpointercapture=e=>actions.release('touch'+e.pointerId)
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
    if(e.pointerId!==pointer)return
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
  stick.onpointerdown=e=>{
    if(pointer!==undefined || e.button!==0 || pause.open)return
    pointer=e.pointerId
    stick.setPointerCapture(pointer)
    steer(e)
  }
  stick.onpointermove=steer
  stick.onlostpointercapture=e=>{if(pointer===e.pointerId)release()}
  const down=(action:Action)=>Number(actions.down(action))
  function advance(dt:number,vehicle?:Block){
    if(!player || !actor || !rig)return false
    if(noticeTime>0){
      noticeTime-=dt
      if(noticeTime<=0)notice.textContent=''
    }
    const side=down('right')-down('left')+stickX
    const forward=down('forward')-down('back')-stickY
    if(ride.riding)return pedal(dt,side,vehicle)
    // Offer the nearest parked bicycle.
    const near=!!ride.nearest(player.feet)
    if(near && !prompting){announce('E · Subir a la bicicleta');noticeTime=Infinity;prompting=true;explore.textContent='Subir'}
    else if(!near && prompting){notice.textContent='';noticeTime=0;prompting=false;explore.textContent='Explorar'}
    const c=Math.cos(rig.yaw),s=Math.sin(rig.yaw)
    const oldX=player.feet.x,oldZ=player.feet.z
    const wishX=side*c-forward*s,wishZ=-side*s-forward*c
    if(vehicle)player.blocks.push(vehicle)
    player.step(dt,wishX,wishZ,actions.down('sprint'),jump)
    if(vehicle && player.blocks.at(-1)===vehicle)player.blocks.pop()
    jump=false
    const {x,y,z}=player.feet
    const dx=x-oldX,dz=z-oldZ,distance=Math.hypot(dx,dz)
    const root=actor.root
    const heading=travelHeading(dx,dz,wishX,wishZ)
    root.position.set(x,y,z)
    const animating=actor.pose(dt,dt?distance/Math.min(dt,.15):0,player.airborne,reduced.matches,heading)
    const eye=camera.position,ox=eye.x,oy=eye.y,oz=eye.z
    rig.follow(player.feet,dt,reduced.matches)
    if(!changed && ox===eye.x && oy===eye.y && oz===eye.z)return animating
    changed=false
    if(audit)toggle.dataset.feet=JSON.stringify([x,y,z])
    detail()
    return true
  }
  // Riding: the stick and keys drive the bicycle, not the walker.
  function pedal(dt:number,side:number,vehicle?:Block){
    if(!player || !actor || !rig)return false
    const clamp=(v:number)=>Math.min(1,Math.max(0,v))
    const controls={drive:clamp(down('forward')+Math.max(0,-stickY)),brake:clamp(down('back')+Math.max(0,stickY)),
      steer:Math.min(1,Math.max(-1,side)),sprint:actions.down('sprint')}
    const result=ride.step(dt,controls,actor,reduced.matches,vehicle)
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
    get yaw(){return actor?.root.rotation.y??0},
    release:clear,
    place(x,z,yaw){
      if(!player)toggleWalk()
      clear()
      if(locked())document.exitPointerLock()
      // A teleport leaves any bicycle parked where it was.
      ride.forceOff()
      setRiding(false)
      player=createTraversal(estimates.bays,estimates.floor,{x,z})
      ride.attach(player.blocks)
      rig=followCamera(camera,player.blocks)
      actor!.reset(yaw)
      rig.center(yaw)
      changed=true
      advance(0)
      refresh()
      return player.feet
    },
    ride:{
      mount:getOn,
      dismount:()=>ride.dismount(),
      get state(){
        const s=ride.state
        return s?{bike:ride.bike!,phase:ride.phase,x:s.x,y:s.y,z:s.z,yaw:s.yaw,speed:s.speed,steer:s.steer,lean:s.lean,
          cadence:s.cadence,standing:s.standing,footDown:s.footDown,surface:s.surface,stopped:s.stopped}:null
      },
      get near(){return player?ride.nearest(player.feet)?.spec.id??null:null},
      get moved(){return ride.moved},
    },
  })
  // Read-only feet position while walking, for ambient reactions such as pigeons (ART_04).
  return {advance,orbit,toggleWalk,get volume(){return settings.volume},get scale(){return settings.resolution/100},get paused(){return pause.open},get feet():Readonly<{x:number,y:number,z:number}>|undefined{return player?.feet}}
}
