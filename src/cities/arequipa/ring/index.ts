import {voices} from '../../../voices'
import {success} from '../../../success'
import type {Preparation} from 'gen-core'
import type {WebGPURenderer} from 'three/webgpu'
import {bout,type Button} from '../../../game/ring'
import {readSettings} from '../../../settings'
import {text as tr} from '../../../language'
import type {Block} from '../../../traversal'
import type {setupWalk} from '../../../walk'
import type {openingSession} from '../opening'
import type {PlazaHost} from '../cleanPlaza'
import {pay,soles} from '../savings'
import {waypoint} from '../waypoint'
import {invitation,recordings,words} from '../invitation'
import {arena} from './arena'
import {sounds} from './sounds'
import './ring.css'

export function mountRing(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,
  host:PlazaHost,scope:Preparation,obstacles:readonly Block[],asked=false,onward?:(blocks:readonly Block[])=>void){
  const {signal}=scope,{game,service}=session
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const pin=waypoint(host.scene,host.camera,session)
  scope.defer(pin.dispose)
  let stage:ReturnType<typeof arena>,run=bout(),paused=false,away=false,error=false,replay=false
  let sound:ReturnType<typeof sounds>
  /** Won before, and nobody asked for it again: the café is free of it. */
  /** SL_53. Don Beto in the café, and how much he has said. After that the card of the ring opens at once. */
  let said=0
  const over=()=>!stage&&!asked&&game.read().completed.some(m=>m.id==='M03')
  const el=document.createElement('section')
  el.className='ring-ui'
  const life=(side:string)=>`<div class="${side}"><strong></strong><div class="life"><i></i><b></b></div><div class="fury"><b></b></div><div class="armour"><b></b></div></div>`
  const pad=(names:string)=>names.split(' ').map(n=>`<button data-move="${n}"></button>`).join('')
  el.innerHTML=`
    <div class="score">${life('me')}<button class="pause"></button>${life('foe')}</div>
    <div class="combo me" hidden><b></b><small></small></div><div class="combo foe" hidden><b></b><small></small></div>
    <div class="call" hidden><b aria-live="polite"></b><small></small></div>
    <div class="moves"><div class="walk">${pad('left down up right')}</div><div class="hits">${pad('guard punch kick heavy fury')}</div></div>
    <div class="offer"><small></small><h2></h2><p></p><dl></dl><button class="go"></button><button class="out"></button></div>`
  document.body.append(el)
  const find=<E extends HTMLElement=HTMLElement>(selector:string)=>el.querySelector<E>(selector)!
  const pause=find<HTMLButtonElement>('.pause'),go=find<HTMLButtonElement>('.go'),out=find<HTMLButtonElement>('.out')
  const controls=Array.from(el.querySelectorAll<HTMLButtonElement>('[data-move]'))
  const sides=['.me','.foe'].map(k=>({name:find('.score '+k+' strong'),life:find('.score '+k+' .life b'),lag:find('.score '+k+' .life i'),
    fury:find('.score '+k+' .fury'),armour:find('.score '+k+' .armour b'),combo:find('.combo'+k)}))
  const call=find('.call'),offer=find('.offer'),moves=find('dl')
  const ready=()=>host.residents.ready&&!!host.data()
  const beto=invitation(walk,session,host,scope,()=>!!stage||over(),()=>reduced.matches)
  const key=(k:string)=>touch.matches?'':k+' · '
  const put=(node:Element,value:string)=>{if(node.textContent!==value)node.textContent=value}
  const width=(node:HTMLElement,share:number)=>{const v=`scaleX(${Math.max(0,share).toFixed(3)})`;if(node.style.transform!==v)node.style.transform=v}
  const lagging=[1,1],counts=[0,0],fading=[0,0]
  let word='',wordTime=0
  /** The buttons of a chain, as this player sees them. */
  function list():[string,string][]{
    const t=touch.matches,p=t?tr('Puño','Punch'):'J',k=t?tr('Patada','Kick'):'K',h=t?tr('Fuerte','Heavy'):'L',g=t?tr('Guardia','Guard'):tr('Espacio','Space'),d=t?'↓':'S',u=t?'↑':'W'
    return [
      [t?'← →':'A D',tr('Moverte. Dos toques seguidos: avance o salto atrás','Move. Tap twice: rush in or hop back')],
      [`${p} ${p} ${p} ${k}`,tr('Combo básico','Basic combo')],
      [`${p} ${p} ${d}+${h}`,tr('Combo que lo levanta. Golpéalo en el aire','Combo that lifts him. Hit him in the air')],
      [`${d}+${k}`,tr('Barrida. Lo tumba si cubre arriba','Sweep. Floors him when he guards high')],
      [`${u} ${k}`,tr('Patada voladora. Pasa sobre la guardia baja','Flying kick. Beats a low guard')],
      [h,tr('Golpe fuerte y lento. Rompe la guardia','Slow and strong. Breaks the guard')],
      [g,tr('Cúbrete. Justo antes del golpe: lo desvías. Con ','Guard. Just before a blow: turn it away. With ')+d+tr(': guardia baja',': low guard')],
      [t?tr('Furia','Fury'):'I',tr('Ataque especial con la barra dorada llena','Special attack when the gold bar is full')],
    ]
  }
  function draw(){
    const f=run.read(),won=!!stage&&f.phase==='won',lost=!!stage&&f.phase==='lost'
    const active=!!stage,near=session.near(),playing=active&&!paused&&!won&&!lost
    el.hidden=!walk.feet||!active&&(!near||walk.paused||over())
    el.classList.toggle('playing',playing)
    offer.hidden=playing
    el.dataset.phase=paused?'paused':active?f.phase:'offer'
    const rival={zurdo:tr('El Zurdo','Lefty'),roca:tr('La Roca','Rock'),rayo:tr('El Rayo','Lightning')}[f.rival]!
    if(!playing){
      if(el.hidden)return
      const again=active?replay:game.read().completed.some(m=>m.id==='M03')
      const saved=game.read().status==='saved'?tr('Guardado local','Saved locally'):tr('Solo sesión','Session only')
      put(find('.offer small'),'M03  /  '+tr('Café del Pasaje de la Catedral','Café on Pasaje de la Catedral'))
      const line=active?undefined:words()[said]
      put(find('h2'),paused?tr('Pausa','Paused'):won?tr('¡Campeón del patio!','Courtyard champion!'):
        lost?tr('Te venció ','Beaten by ')+rival:line?'Don Beto':tr('El cuadrilátero clandestino','The Underground Ring'))
      const tip={
        zurdo:tr('Solo usa los puños. Agáchate y levántalo con ','He only punches. Duck and lift him with ')+(touch.matches?'↓ + '+tr('Fuerte','Heavy'):'S + L')+'.',
        roca:tr('Es lento, pero rompe la guardia. No te cubras del golpe fuerte: salta atrás y castígalo.','He is slow, but he breaks guards. Do not block the heavy blow: hop back and punish it.'),
        rayo:tr('Barre los pies y ataca desde el aire. Cúbrete abajo de la barrida y arriba del salto.','He sweeps and strikes from the air. Guard low for the sweep and high for the jump.'),
      }[f.rival]!
      put(find('.offer p'),line??(error?tr('No se pudo iniciar el combate.','Unable to start the fight.'):
        won?(again?tr('Repetición sin premios adicionales.','Replay completed without extra rewards.'):tr('Ganaste ','You earned ')+soles(pay.M03!.soles)+tr(' y desbloqueaste el contraataque.',' and unlocked the melee counter.'))+' '+saved+'. '+(game.read().completed.some(m=>m.id==='M04')?tr('Por ahora no hay más misiones: pasea libre por la plaza.','No more missions for now: explore the plaza freely.'):tr('En la plaza te espera otro trabajo.','Another job is waiting in the plaza.')):
        lost?tip:paused?tip:
        tr('Tres rivales, uno tras otro. Derríbalos a los tres.','Three rivals, one after another. Knock out all three.')+
        (again?tr(' Repetición sin premios.',' Replay without rewards.'):tr(' Premio: ',' Prize: ')+soles(pay.M03!.soles)+tr(' y contraataque.',' and melee counter.'))))
      moves.hidden=won||lost||!!line
      el.classList.toggle('talk',!!line)
      if(!moves.hidden){
        const html=list().map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')
        if(moves.dataset.html!==html){moves.dataset.html=html;moves.innerHTML=html}
      }
      go.disabled=!active&&!ready()
      put(go,key('E')+(paused?tr('Continuar','Resume'):line?tr('Seguir','Go on'):won?tr('Volver al café','Back to the café'):lost?tr('Otra vez contra ','Again against ')+rival:
        !ready()?tr('Preparando…','Preparing…'):again?tr('Repetir','Replay'):tr('Entrar al ring','Enter the ring')))
      put(out,won?tr('Repetir','Replay'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
      el.classList.toggle('away',away&&!active)
      return
    }
    for(const i of [0,1] as const){
      const a=f.fighters[i],s=sides[i]!,share=a.life/a.max
      put(s.name,i?rival:tr('Tú','You'))
      width(s.life,share);width(s.lag,lagging[i]!)
      width(s.fury.firstElementChild as HTMLElement,a.meter/100)
      s.fury.classList.toggle('full',a.meter>=100)
      width(s.armour,a.armour/100)
      // The count belongs to the one who strikes.
      const o=f.fighters[1-i]!
      if(o.combo>=2&&counts[i]!==o.dealt){
        counts[i]=o.dealt;fading[i]=1.1
        put(s.combo.firstElementChild!,o.combo+' '+tr('golpes','hits'))
        put(s.combo.lastElementChild!,o.dealt+' '+tr('de daño','damage'))
      }
      s.combo.hidden=fading[i]!<=0
    }
    put(pause,(f.round+1)+'/3  Ⅱ');pause.ariaLabel=tr('Pausa','Pause')
    const desk=!touch.matches
    const labels:Record<string,string>={left:desk?'A':'←',right:desk?'D':'→',up:desk?'W':'↑',down:desk?'S':'↓',
      guard:key(tr('Espacio','Space'))+tr('Guardia','Guard'),punch:key('J')+tr('Puño','Punch'),kick:key('K')+tr('Patada','Kick'),
      heavy:key('L')+tr('Fuerte','Heavy'),fury:key('I')+tr('Furia','Fury')}
    for(const b of controls){
      put(b,labels[b.dataset.move!]!)
      if(b.dataset.move==='fury')b.classList.toggle('full',f.fighters[0].meter>=100)
    }
    const intro=f.phase==='intro',ko=f.phase==='ko'&&f.ended>4
    const big=intro?(f.left<52?tr('Asalto ','Round ')+(f.round+1):tr('¡Pelea!','Fight!')):ko?'K.O.':word
    const under=intro&&f.left<52?rival:''
    put(call.firstElementChild!,big);put(call.lastElementChild!,under)
    call.hidden=!big
    call.classList.toggle('big',intro||ko)
  }
  function leave(){
    if(stage)session.leave(true)
    if(asked){
      // One replay for each request, also when the page is loaded again (SL_38).
      asked=false
      const url=new URL(location.href)
      url.searchParams.delete('replay')
      history.replaceState(history.state,'',url)
    }
    sound?.close();sound=undefined
    stage?.dispose();stage=undefined
    document.body.classList.remove('in-ring')
    paused=false;away=true;draw()
  }
  function start(){
    if(stage)leave()
    try{
      if(!ready()||!session.enter(touch.matches,reduced.matches))return
      stage=arena(host,touch.matches)
      if(!stage)throw Error('Missing ring cast')
      run=bout(readSettings().difficulty,1+Math.floor(Math.random()*1e6))
      replay=game.read().replay;error=false
      lagging.fill(1);fading.fill(0);wordTime=0;word=''
      document.body.classList.add('in-ring')
      if(walk.volume&&window.AudioContext)sound=sounds(()=>walk.volume)
      if(document.pointerLockElement)document.exitPointerLock()
    }catch(e){
      session.leave(true);error=true;console.warn('M03',e)
    }
    away=false;draw()
  }
  function interact(){
    if(walk.paused||!session.near()||signal.aborted||over())return false
    if(paused){paused=false;sound?.pause(false)}
    else if(!stage&&words()[said]){if(away)away=false;else{said++;beto.nod()}}
    else if(!stage)start()
    else if(run.read().phase==='lost'){run.retry();lagging.fill(1)}
    else if(run.read().phase==='won')leave()
    draw();return true
  }
  function hold(){
    const {phase}=run.read()
    if(!stage||phase==='lost'||phase==='won')return
    run.clear();paused=true;sound?.pause(true);draw()
  }
  function advance(dt:number){
    const before=run.read().phase,event=run.step(dt,reduced.matches),marks=run.marks(),f=run.read()
    sound?.play(marks)
    for(const {kind,who} of marks){
      const said=kind==='parry'?(who?'':tr('¡Desvío! Contraataca','Turned away! Strike back')):
        kind==='crush'?(who?tr('¡Guardia rota!','Guard broken!'):tr('¡Te rompió la guardia!','Your guard is broken!')):
        kind==='fury'&&!who?tr('¡Furia!','Fury!'):''
      if(said){word=said;wordTime=.95}
    }
    if((wordTime-=dt)<=0)word=''
    for(const i of [0,1] as const){
      const a=f.fighters[i],share=a.life/a.max
      // The pale part of the bar waits until the string is over.
      if(share>lagging[i]!)lagging[i]=share
      else if(a.state!=='hurt'&&a.state!=='air')lagging[i]=Math.max(share,lagging[i]!-dt*.7)
      fading[i]!-=dt
      if(!f.fighters[1-i]!.combo)counts[i]=0
    }
    if(event){
      const token=game.read().token
      if(!token||!service.allows(token,'ring',{area:'courtyard',paused:false,cinematic:false,moving:false,
        touch:touch.matches,reducedMotion:reduced.matches,sheltered:false,aim:'third',lensClearance:3.6})||!game.dispatch(token,event)){
        error=true;leave();return
      }
    }
    if(before!=='won'&&run.read().phase==='won')success()
    return marks
  }
  go.onclick=()=>{go.blur();interact()}
  out.onclick=()=>stage&&run.read().phase==='won'?start():leave()
  pause.onclick=hold
  for(const button of controls){
    const move=button.dataset.move as Button
    button.onpointerdown=(e:PointerEvent)=>{
      if(!stage||walk.paused||paused)return
      e.preventDefault();button.setPointerCapture(e.pointerId);button.classList.add('on');run.hold(move,true)
    }
    button.onlostpointercapture=()=>{button.classList.remove('on');run.hold(move,false)}
    button.onclick=(e:MouseEvent)=>{if(!e.detail&&stage&&!paused&&!walk.paused)run.press(move)}
  }
  const keys:Record<string,Button>={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',
    KeyJ:'punch',KeyK:'kick',KeyL:'heavy',KeyI:'fury',KeyU:'fury',Space:'guard',ShiftLeft:'guard',ShiftRight:'guard'}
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
      case 'KeyE':if(paused||['won','lost'].includes(run.read().phase))interact();break
      case 'KeyQ':leave();break
      case 'KeyP':case 'Escape':if(paused)interact();else hold();break
    }
  },{capture:true,signal})
  const blocks=[...obstacles,beto.block]
  scope.defer(walk.install({spawn:{x:-1.5,z:-12},obstacles:blocks,interact,prompt:()=>'',cameraAccess:()=>'none',onFootOnly:()=>session.active,leave}))
  scope.defer(()=>{leave();el.remove()})
  // SL_64. His words are heard as long as the card shows them.
  const voice=voices()
  scope.defer(voice.dispose)
  let heard=''
  function speak(){
    if(walk.paused&&walk.feet)return
    const line=walk.feet&&!stage&&!away&&!over()&&session.near()&&ready()?recordings[said]??'':''
    if(line===heard)return
    if(heard)voice.stop()
    else voice.prepare(...recordings)
    heard=line
    if(line)voice.say(line)
  }
  let passed=false
  function update(dt:number){
    beto.update(dt)
    speak()
    // Won, and out of the ring: the next mission begins.
    if(!passed&&over()&&walk.feet&&onward){passed=true;pin.update(undefined);el.hidden=true;onward(blocks)}
    if(passed)return
    pin.update(walk.feet,walk.paused||over())
    if(!session.near())away=false
    draw()
  }
  update(0)
  function fight(dt:number,renderer:WebGPURenderer){
    if(!stage)return false
    const marks=paused?[]:advance(Math.min(dt,.1))??[]
    if(!stage)return false
    stage.draw(renderer,run.read(),reduced.matches,paused?0:Math.min(dt,.1),marks)
    draw()
    return true
  }
  return {update,fight}
}
