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
    <div class="call"><b aria-live="polite"></b></div>
    <div class="moves">
      <button data-move="left"></button><button data-move="right"></button>
      <button data-move="guard"></button><button data-move="slip"></button>
      <button data-move="jab"></button><button data-move="hook"></button>
    </div>
    <div class="offer"><small></small><h2></h2><p></p><button class="go"></button><button class="out"></button></div>`
  document.body.append(el)
  const button=(selector:string)=>el.querySelector<HTMLButtonElement>(selector)!
  const pause=button('.pause'),go=button('.go'),out=button('.out')
  const controls=Array.from(el.querySelectorAll<HTMLButtonElement>('[data-move]'))
  const names=el.querySelectorAll('strong'),bars=el.querySelectorAll('meter')
  const cue=el.querySelector('b')!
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
        lost?tr('Tras dos directos, remata con un gancho. Esquiva para contraatacar.','Finish two jabs with a hook. Dodge to counter.'):
        tr('Ataca primero. Encadena dos directos y un gancho. Avanza para entrar en distancia. Bloquea los directos y esquiva los ganchos.','Strike first. Link two jabs and a hook. Step in to close the gap. Block jabs and dodge hooks.')+
        (again?tr(' Repetición sin premios.',' Replay without rewards.'):tr(' Premio · dinero y contraataque.',' Prize · cash and melee counter.')))
      go.disabled=!active&&!ready()
      put(go,key('E')+(paused?tr('Continuar','Resume'):won?tr('Volver a la plaza','Return to plaza'):lost?tr('Reintentar','Retry'):
        !ready()?tr('Preparando…','Preparing…'):again?tr('Repetir','Replay'):tr('Entrar al patio','Enter courtyard')))
      put(out,won?tr('Repetir','Replay'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
      el.classList.toggle('away',away&&!active)
      return
    }
    const rival=[tr('El Zurdo','Lefty'),tr('La Roca','Rock'),tr('El Rayo','Lightning')][f.round]!
    put(names[0]!,tr('Tú','You')+' · '+f.life)
    put(names[1]!,rival+' · '+f.enemy)
    bars[0]!.value=f.life;bars[1]!.max=f.max;bars[1]!.value=f.enemy
    put(pause,(f.round+1)+'/3  Ⅱ');pause.ariaLabel=tr('Pausa','Pause')
    const labels=[key('A')+'←',key('D')+'→',key('K')+tr('Guardia','Guard'),
      key(tr('Espacio','Space'))+tr('Esquiva','Dodge'),key('J')+tr('Directo','Jab'),key('L')+tr('Gancho','Hook')]
    controls.forEach((b,i)=>put(b,labels[i]!))
    const messages={
      hit:f.combo>1?f.combo+' × '+tr('Golpes','Combo'):'',
      counter:tr('¡Contraataque!','Counter!'),blocked:tr('Rompe con gancho','Break with a hook'),
      dodge:tr('¡Esquiva!','Dodged!'),miss:f.avoided?tr('¡Te leyó!','Evaded!'):tr('Fuera de alcance','Out of range'),
      hurt:tr('¡Te dio!','Hit taken!'),parry:tr('¡Bloqueo!','Parried!'),crushed:tr('Guardia rota','Guard broken'),
    }
    const word=f.phase==='break'?tr('¡Asalto ganado!','Round won!'):
      f.wind&&f.hook?tr('¡Gancho!','Hook!'):f.result?messages[f.result]:''
    put(cue,word)
    cue.parentElement!.hidden=!word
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
    run.clear();paused=true;draw()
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
  function advance(dt:number){
    const before=run.read()
    const event=run.step(dt)
    const next=run.read()
    if(next.round!==before.round)effect('bell')
    else if(next.contacts!==before.contacts&&next.result!=='miss'){
      effect(next.result==='blocked'||next.result==='parry'||next.result==='dodge'?'defence':'punch')
    }
    if(event){
      const token=game.read().token
      if(!token||!service.allows(token,'ring',{area:'courtyard',paused:false,cinematic:false,moving:false,
        touch:touch.matches,reducedMotion:reduced.matches,sheltered:false,aim:'third',lensClearance:3.6})||!game.dispatch(token,event)){
        error=true;leave();return
      }
    }
  }
  go.onclick=()=>{go.blur();interact()}
  out.onclick=()=>stage&&run.read().phase==='won'?start():leave()
  pause.onclick=hold
  for(const button of controls){
    const move=button.dataset.move as Move
    button.onpointerdown=(e:PointerEvent)=>{
      if(!stage||walk.paused||paused)return
      e.preventDefault();button.setPointerCapture(e.pointerId);run.hold(move,true)
    }
    button.onlostpointercapture=()=>run.hold(move,false)
    button.onclick=(e:MouseEvent)=>{if(!e.detail&&stage&&!paused&&!walk.paused)run.act(move)}
  }
  const keys:Record<string,Move>={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
    KeyJ:'jab',KeyK:'guard',KeyL:'hook',Space:'slip'}
  window.addEventListener('keyup',e=>{
    const key=keys[e.code]
    if(key)run.hold(key,false)
  },{capture:true,signal})
  window.addEventListener('blur',hold,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hold()},{signal})
  window.addEventListener('keydown',e=>{
    if(!stage||walk.paused||e.ctrlKey||e.metaKey||e.altKey)return
    e.stopImmediatePropagation();e.preventDefault()
    if(e.repeat)return
    const move=keys[e.code]
    if(move&&!paused)run.hold(move,true)
    switch(e.code){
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
    if(!paused)advance(Math.min(dt,.1))
    if(!stage)return false
    stage.draw(renderer,run.read(),reduced.matches)
    draw()
    return true
  }
  return {update,fight}
}
