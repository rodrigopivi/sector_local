import type {Preparation} from 'gen-core'
import type {WebGPURenderer} from 'three/webgpu'
import {bout,type Move} from '../../../game/ring'
import {readSettings} from '../../../settings'
import {text as tr} from '../../../language'
import type {Block} from '../../../traversal'
import type {setupWalk} from '../../../walk'
import type {openingSession} from '../opening'
import type {PlazaHost} from '../cleanPlaza'
import {waypoint} from '../waypoint'
import {arena} from './arena'
import './ring.css'

export function mountRing(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,
  host:PlazaHost,scope:Preparation,obstacles:readonly Block[]){
  const {signal}=scope,{anchor,game,service}=session
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const pin=waypoint(host.scene,host.camera,session)
  scope.defer(pin.dispose)
  let stage:ReturnType<typeof arena>,run=bout(),paused=false,away=false,error=false,replay=false
  const el=document.createElement('section')
  el.className='ring-ui'
  el.innerHTML=`
    <div class="score">
      <div><strong></strong><meter min="0" max="100"></meter></div>
      <button class="pause"></button>
      <div><strong></strong><meter min="0"></meter></div>
    </div>
    <div class="call"><b aria-live="polite"></b><div><i></i></div></div>
    <div class="moves"><button></button><button></button><button></button></div>
    <div class="offer"><small></small><h2></h2><p></p><button class="go"></button><button class="out"></button></div>`
  document.body.append(el)
  const button=(selector:string)=>el.querySelector<HTMLButtonElement>(selector)!
  const pause=button('.pause'),go=button('.go'),out=button('.out')
  const jab=button('.moves :first-child'),guard=button('.moves :nth-child(2)'),slip=button('.moves :last-child')
  const names=el.querySelectorAll('strong'),bars=el.querySelectorAll('meter')
  const cue=el.querySelector('b')!,bar=el.querySelector('i')!
  const offer=el.querySelector<HTMLElement>('.offer')!
  const ready=()=>host.residents.ready&&!!host.data()
  const key=(k:string)=>touch.matches?'':k+' · '
  const put=(node:Element,value:string)=>{if(node.textContent!==value)node.textContent=value}
  function draw(){
    const f=run.read(),won=!!stage&&f.phase==='won',lost=!!stage&&f.phase==='lost'
    const active=!!stage,near=session.near(),playing=active&&!paused&&!won&&!lost
    el.hidden=!walk.feet||!active&&(!near||walk.paused)
    el.classList.toggle('playing',playing)
    offer.hidden=playing
    el.dataset.phase=paused?'paused':active?f.phase:'offer'
    if(!playing){
      if(el.hidden)return
      const again=active?replay:game.read().completed.some(m=>m.id==='M03')
      const saved=game.read().status==='saved'?tr('Guardado local','Saved locally'):tr('Solo sesión','Session only')
      put(el.querySelector('small')!,'M03  /  '+tr('Patio del centro · Noche','Downtown courtyard · Night'))
      put(el.querySelector('h2')!,paused?tr('Pausa','Paused'):won?tr('¡Campeón del patio!','Courtyard champion!'):
        lost?tr('Caíste en el asalto ','Down in round ')+(f.round+1):tr('El cuadrilátero clandestino','The Underground Ring'))
      put(el.querySelector('p')!,error?tr('No se pudo iniciar el combate.','Unable to start the fight.'):
        won?(again?tr('Repetición sin premios adicionales.','Replay completed without extra rewards.'):tr('Ganaste dinero y desbloqueaste el contraataque.','You earned cash and unlocked the melee counter.'))+' · '+saved:
        lost?tr('Bloquea los directos y esquiva los ganchos. Golpea cuando baje la guardia.','Block jabs and dodge hooks. Hit when the guard drops.'):
        tr('Tres rivales a puño limpio. Bloquea el directo o esquiva el gancho. Defiéndete en la zona dorada para golpear dos veces.','Three bare-knuckle rivals. Block jabs or dodge hooks. Defend in the gold zone to punch twice.')+
        (again?tr(' Repetición sin premios.',' Replay without rewards.'):tr(' Premio · dinero y contraataque.',' Prize · cash and melee counter.')))
      go.disabled=!active&&!ready()
      put(go,key('E')+(paused?tr('Continuar','Resume'):won?tr('Volver a la plaza','Return to plaza'):lost?tr('Reintentar','Retry'):
        !ready()?tr('Preparando…','Preparing…'):again?tr('Repetir','Replay'):tr('Entrar al patio','Enter courtyard')))
      put(out,won?tr('Repetir','Replay'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
      el.classList.toggle('away',away&&!active)
      return
    }
    const rival=[tr('El Zurdo','Lefty'),tr('La Roca','Rock'),tr('El Rayo','Lightning')][f.round]!
    put(names[0]!,tr('Tú','You')+' · '+f.life+(f.streak>1?'  ×'+f.streak:''))
    put(names[1]!,rival+' · '+f.enemy)
    bars[0]!.value=f.life;bars[1]!.max=f.max;bars[1]!.value=f.enemy
    put(pause,(f.round+1)+'/3  Ⅱ');pause.ariaLabel=tr('Pausa','Pause')
    put(jab,key('J')+tr('Golpear','Punch'));put(guard,key('K')+tr('Bloquear','Block'));put(slip,key('L')+tr('Esquivar','Dodge'))
    const tell=f.phase==='tell'
    el.dataset.cue=f.canHit?'jab':tell&&!f.move?f.heavy?'slip':'guard':''
    const word=f.phase==='ready'?rival+' · '+[tr('Directos','Jabs'),tr('Cuidado con el gancho','Watch for hooks'),tr('Cambia de ritmo','Mixed tempo')][f.round]:
      f.phase==='break'?tr('¡Asalto ganado! · +22 salud','Round won! · +22 health'):
      f.feedback==='hurt'?tr('¡Te dio!','Hit taken!'):
      f.canHit?f.hits?tr('¡Otra vez!','Again!'):f.perfect?tr('¡Perfecto! Golpea ×2','Perfect! Punch ×2'):tr('¡Contraataca!','Counter!'):
      f.hits?f.hits===2?tr('¡Doble!','Double!'):tr('¡Buen golpe!','Nice hit!'):
      f.move?f.move==='guard'?tr('En guardia','Blocking'):tr('Esquivando','Dodging'):
      (f.feedback==='early'?tr('¡Espera! ','Wait! '):'')+(f.heavy?tr('Gancho · Esquiva','Hook · Dodge'):tr('Directo · Bloquea','Jab · Block'))
    put(cue,word)
    bar.parentElement!.style.visibility=tell||f.canHit?'visible':'hidden'
    bar.style.left=(tell?f.progress*100:100-f.progress*100)+'%'
  }
  function leave(){
    if(stage)session.leave(true)
    void sound?.close();sound=undefined
    stage?.dispose();stage=undefined
    document.body.classList.remove('in-ring')
    paused=false;away=true;draw()
  }
  function start(){
    if(stage)leave()
    try{
      if(!ready()||!session.enter(touch.matches,reduced.matches))return
      stage=arena(host)
      if(!stage)throw Error('Missing ring cast')
      run=bout(readSettings().difficulty)
      replay=game.read().replay;error=false
      document.body.classList.add('in-ring')
      if(walk.volume&&window.AudioContext){
        try{sound=new AudioContext()}catch{/* Silent play remains available. */}
      }
      if(document.pointerLockElement)document.exitPointerLock()
    }catch(e){
      session.leave(true);error=true;console.warn('M03',e)
    }
    away=false;draw()
  }
  function interact(){
    if(walk.paused||!session.near()||signal.aborted)return false
    if(paused)paused=false
    else if(!stage||run.read().phase==='lost')start()
    else if(run.read().phase==='won')leave()
    draw();return true
  }
  function hold(){
    if(!stage||!run.read().life||run.read().phase==='won')return
    paused=true;draw()
  }
  // Short non-musical contact sounds. No recordings or downloads.
  let sound:AudioContext|undefined
  function effect(kind:'punch'|'defence'|'bell'){
    if(!sound||sound.state!=='running')return
    const at=sound.currentTime,osc=sound.createOscillator(),gain=sound.createGain()
    const bell=kind==='bell',duration=bell?.46:.12
    osc.frequency.setValueAtTime(bell?940:kind==='punch'?170:330,at)
    if(!bell)osc.frequency.exponentialRampToValueAtTime(48,at+duration)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime((bell?.09:.24)*walk.volume/100,at+.006)
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
    osc.connect(gain).connect(sound.destination)
    osc.start(at);osc.stop(at+duration)
  }
  function move(action:Move){
    if(!stage||paused||walk.paused)return
    const before=run.read()
    const event=run.act(action)
    if(before.hits<run.read().hits)effect('punch')
    if(event){
      const token=game.read().token
      if(!token||!service.allows(token,'ring',{area:'courtyard',paused:false,cinematic:false,moving:false,
        touch:touch.matches,reducedMotion:reduced.matches,sheltered:false,aim:'third',lensClearance:3.6})||!game.dispatch(token,event)){
        error=true;leave();return
      }
    }
    draw()
  }
  go.onclick=()=>{go.blur();interact()}
  out.onclick=()=>stage&&run.read().phase==='won'?start():leave()
  pause.onclick=hold
  for(const [button,action] of [[jab,'jab'],[guard,'guard'],[slip,'slip']] as const){
    button.onpointerdown=(e:PointerEvent)=>{e.preventDefault();move(action)}
    button.onclick=(e:MouseEvent)=>{if(!e.detail)move(action)}
  }
  window.addEventListener('blur',hold,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hold()},{signal})
  window.addEventListener('keydown',e=>{
    if(!stage||walk.paused||e.ctrlKey||e.metaKey||e.altKey)return
    e.stopImmediatePropagation();e.preventDefault()
    if(e.repeat)return
    switch(e.code){
      case 'KeyJ':move('jab');break
      case 'KeyK':move('guard');break
      case 'KeyL':case 'Space':move('slip');break
      case 'KeyE':interact();break
      case 'KeyQ':leave();break
      case 'KeyP':case 'Escape':if(paused)interact();else hold();break
    }
  },{capture:true,signal})
  scope.defer(walk.install({spawn:anchor,obstacles:[...obstacles],interact,prompt:()=>'',cameraAccess:()=>'none',onFootOnly:()=>session.active,leave}))
  scope.defer(()=>{leave();el.remove()})
  function update(){
    pin.update(walk.feet,walk.paused)
    if(!session.near())away=false
    draw()
  }
  update()
  function fight(dt:number,renderer:WebGPURenderer){
    if(!stage)return false
    if(!paused){
      const before=run.read()
      run.step(Math.min(dt,.1))
      const next=run.read()
      if(before.phase==='ready'&&next.phase==='tell')effect('bell')
      if(before.phase==='strike'&&next.phase!=='strike')effect(next.life<before.life?'punch':'defence')
    }
    stage.draw(renderer,run.read(),reduced.matches)
    draw()
    return true
  }
  return {update,fight}
}
