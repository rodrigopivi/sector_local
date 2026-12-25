import {airRifle} from '../../airRifle'
import {waypoint} from './waypoint'
import {Vector3,type PerspectiveCamera,type Scene} from 'three/webgpu'
import {text as tr} from '../../language'
import {HOMES,PAVING,pigeons,type Threat} from '../../pigeons'
import {groundSampler} from '../../traversal'
import {createResident,ownShared,sharedFrom,type Resident} from '../../residents/pilot'
import {looks,FACES} from '../../residentLooks'
import {identity} from '../../generative/identity'
import type {Data} from '../../residents/model'
import type {pedestrians} from '../../pedestrians'
import type {setupWalk} from '../../walk'
import type {openingSession} from './opening'
import type {Preparation} from 'gen-core'
import {flockObjective} from './flock'
import {clear,observe,pavingHit,tuning,type Witness} from './sightlines'

export type PlazaHost={
  camera:PerspectiveCamera,scene:Scene,residents:ReturnType<typeof pedestrians>,
  flocks:ReturnType<typeof pigeons>,data:()=>Data|undefined
}

const staff=[
  {id:'admin',x:-1.25,z:33.2,yaw:-2.55,top:0x914a2e},
  {id:'patrol',x:1.65,z:24,yaw:.65,top:0x285657},
]
const obstacles=staff.map(({x,z})=>({x,z,w:.27,d:.27,c:1,s:0,top:1.85}))

export function mountPlaza(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,scope:Preparation,retire:()=>void){
  const {camera,scene,residents}=host
  const {game,service,anchor}=session
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const pin=waypoint(scene,camera,session)
  scope.defer(pin.dispose)
  let rifle:ReturnType<typeof airRifle>|undefined
  const ground=groundSampler()
  const replay=session.completed.includes('M01')
  const actors:Resident[]=[]
  let casting=false
  let assetsOwned:ReturnType<typeof ownShared>|undefined
  // They are cast later, once the crowd has loaded.
  scope.defer(()=>{
    for(const actor of actors)actor.dispose()
    assetsOwned?.dispose()
  })
  function stage(){
    const data=host.data()
    if(!data||casting)return
    const assets=sharedFrom(residents,data)
    if(!assets)return
    casting=true
    const owned=assetsOwned=ownShared(assets)
    const adults=looks(24,19).filter(l=>l.age>=30&&!l.hat)
    try{
      for(const [i,person] of staff.entries()){
        const {id,x,z,yaw,top}=person
        const look={...adults[i]!,top,bottom:0x233043}
        const actor=createResident({id,look,transform:{x,y:PAVING,z,yaw},anchor:id,gaze:null,
          identity:identity({cityId:'arequipa',id:'plaza',contentVersion:1},id),
          portrait:FACES[look.face]!.id,gesture:i?'none':'nod',idleLook:true,
          outfit:{resource:look.outfit,requested:look.outfit,worn:look.outfit,substituted:null},
          seeds:{body:19,face:19,idle:51+i}},owned.shared,{reduced:()=>reduced.matches})
        actors.push(actor)
        scene.add(actor.root)
      }
    }catch(e){
      for(const actor of actors)actor.dispose()
      actors.length=0
      owned.dispose()
      failed=true
      console.warn('M01',e)
    }
  }

  const hud=document.createElement('section')
  hud.className='clean-plaza'
  hud.innerHTML=`<div class="brief"><div><small></small><strong></strong><span role="status"></span></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div>
    <button class="scatter"></button><button class="silencer"></button>
    <div class="targets" aria-hidden="true"></div>`
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span')
  const accept=find('.accept') as HTMLButtonElement,decline=find('.decline')
  const fire=find('.scatter') as HTMLButtonElement,weapon=find('.silencer')
  const targets=find('.targets')
  const marks=HOMES.map((_,i)=>{
    const pin=document.createElement('b')
    pin.textContent=String(i+1)
    targets.append(pin)
    return pin
  })
  document.body.append(hud)
  scope.defer(()=>hud.remove())
  let flock:ReturnType<typeof pigeons>|undefined
  let act:ReturnType<typeof flockObjective>|undefined
  let token:object|undefined,sequence=0,queued=false
  let quiet=true,panic=false,patrol=false,heat=0,declined=false,failed=false
  let done=false,bonus=false,progress=0,feedback='',remaining=0
  let cleared=new Set<string>()
  const direction=new Vector3(),screen=new Vector3()
  const witnesses:Witness[]=[]
  function sample(){
    const feet=walk.feet!
    const player={...feet,y:feet.y+1.32}
    const blocks=walk.blocks!
    const hit=pavingHit(camera.position,camera.getWorldDirection(direction))
    const inside=Math.abs(feet.x)<42&&Math.abs(feet.z)<41&&Math.abs(feet.y-PAVING)<.15
    const controls={area:inside?'plaza.flock':'outside',paused:walk.paused,cinematic:false,
      aim:walk.shoulderAim?'ots' as const:'third' as const,touch:touch.matches,
      reducedMotion:reduced.matches,sheltered:false,lensClearance:3.6,moving:false}
    witnesses.length=0
    residents.people.forEach((p,i)=>{
      if(p.gone||Math.abs(p.x)>48||Math.abs(p.z)>48)return
      witnesses.push({id:String(i),x:p.x,y:p.y,z:p.z,yaw:p.yaw+p.head,height:p.look.height-(p.role==='sit'?.48:p.sitting*.48),
        role:'tourist',sheltered:Math.abs(p.x)>42||Math.abs(p.z)>42})
    })
    const guard=staff[1]!
    witnesses.push({...guard,yaw:actors[1]!.state.yaw,y:PAVING,height:1.72,role:'patrol',sheltered:false})
    const wall=blocks.filter(b=>!obstacles.includes(b))
    const seen=hit?observe(witnesses,wall,player,hit,quiet):[]
    return {player,hit,controls,onFoot:walk.onFoot,equipment:quiet?'silencedAirRifle' as const:'airRifle' as const,
      cameraClear:!!hit&&clear(camera.position,hit,blocks,witnesses,ground),
      playerClear:!!hit&&clear(player,hit,blocks,witnesses,ground),witnesses:seen}
  }
  function say(s:string){feedback=s;remaining=1.7}
  function leave(){
    queued=false
    act=token=undefined
    rifle?.dispose()
    rifle=undefined
    hud.classList.remove('fired')
    flock?.dispose()
    flock=undefined
    host.flocks.root.visible=true
    session.leave()
    document.body.classList.remove('opening-active')
    actors[1]?.reset()
    reactions.length=0
    targets.querySelectorAll('em').forEach(e=>e.remove())
    draw()
  }
  function start(){
    if(!session.near()||session.active||done||!actors.length||!residents.ready)return false
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      const ticket=game.read().token!
      if(!game.dispatch(ticket,'accepted'))throw Error('M01 offer')
      token=game.read().token
      flock=pigeons({homes:HOMES.map(h=>({...h,count:h.count*tuning.density})),reduced:()=>reduced.matches})
      act=flockObjective(game,service,flock,sample,tuning)
      host.flocks.root.visible=false
      scene.add(flock.root)
      rifle=airRifle(walk.character)
      actors[0]!.greet()
      quiet=true
      panic=patrol=declined=failed=false
      progress=remaining=0
      cleared=new Set()
      heat=game.read().pressure
      document.body.classList.add('opening-active')
      draw()
    }catch(e){failed=true;leave();console.warn('M01',e)}
    return true
  }
  function shoot(){
    if(!done&&!walk.paused&&session.active&&walk.onFoot&&walk.shoulderAim)queued=true
  }
  function react(id:string){
    const p=residents.people[Number(id)]
    if(!p)return
    const mark=document.createElement('em')
    mark.textContent='!'
    targets.append(mark)
    reactions.push({mark,p,t:1.5})
  }
  const reactions:{mark:HTMLElement,p:{x:number,y:number,z:number},t:number}[]=[]
  function settle(){
    const result=act?.({actor:'player',sequence:++sequence,token:token!})
    if(!result){say(tr('Busca un grupo en tierra con la vista libre.','Find a grounded group with a clear view.'));return}
    rifle?.fire()
    hud.classList.add('fired')
    cleared.add(result.home)
    progress=cleared.size
    panic||=!!result.panic.length
    patrol||=!!result.patrol.length
    heat=result.heat
    result.panic.forEach(react)
    if(result.patrol.length)actors[1]!.attend(walk.feet!)
    say(tr('Grupo despejado','Group cleared')+'  +'+result.count)
    if(progress===HOMES.length){
      done=true
      bonus=game.read().completed[0]!.clean
      act=undefined
      remaining=.95
      marks.forEach(pin=>pin.hidden=true)
    }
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
    const facing=camera.getWorldDirection(direction)
    let nearest=Infinity,name='',angle=0
    const names=tr('Sur Oeste Este Norte','South West East North').split(' ')
    for(const [i,h] of HOMES.entries()){
      const pin=marks[i]!
      if(walk.aiming||cleared.has(h.id)){pin.hidden=true;continue}
      const dx=h.x-feet.x,dz=h.z-feet.z,d=Math.hypot(dx,dz)
      if(d<=tuning.range+4)project(pin,h,walk.shoulderAim?.88:Math.min(3.4,1.4+d*.13))
      else pin.hidden=true
      if(d<nearest){
        nearest=d;name=names[i]!
        angle=Math.atan2(facing.x*dz-facing.z*dx,facing.x*dx+facing.z*dz)
      }
    }
    guide=(Math.abs(angle)<.2?'↑':angle>0?'→':'←')+' '+name+' · '+Math.round(nearest)+' m'
    if(remaining>0){guide=feedback;return}
    if(!walk.shoulderAim){
      guide+=' · '+(touch.matches?tr('Toca 3PP para ver al hombro','Tap 3PP for shoulder view'):tr('V para vista al hombro','V for shoulder view'))
      return
    }
    const s=sample()
    const hit=s.hit
    if(!hit){guide+=' · '+tr('Apunta al suelo','Aim at the ground');return}
    const i=HOMES.findIndex(h=>Math.hypot(h.x-hit.x,h.z-hit.z)<=h.radius)
    const h=HOMES[i]
    if(!h||cleared.has(h.id)){guide+=' · '+tr('Apunta al grupo','Aim at the group');return}
    if(s.controls.area==='outside'||Math.hypot(hit.x-feet.x,hit.z-feet.z)>tuning.range){guide=tr('Acércate al grupo','Move closer');return}
    if(!flock?.birds.some(b=>b.home===i&&b.state==='ground')){guide=tr('Retrocede 9 m y espera a que vuelvan','Step back 9 m and wait for them to land');return}
    if(!s.cameraClear||!s.playerClear){guide=tr('Vista bloqueada · Cambia de posición','Blocked · Reposition');return}
    const risk=s.witnesses.some(w=>w.sees||w.role!=='patrol'&&w.hears&&!w.sheltered)
    guide=(risk?tr('⚠ Testigos','⚠ Witnesses'):tr('✓ Despejado','✓ Clear'))+' · '+names[i]
  }
  let last=''
  function draw(){
    const active=session.active,near=session.near()
    const ready=!!actors.length&&residents.ready
    const state=active?'active':done?'done':declined||!near?'away':'offer'
    const signature=[state,near,ready,progress,guide,panic,patrol,heat,quiet,failed,done,walk.shoulderAim,
      walk.onFoot,document.documentElement.lang,touch.matches,state==='away'?Math.ceil(session.distance()):0].join('/')
    if(signature===last)return
    last=signature
    const storage=game.read().status
    const save=storage==='saved'?tr('Local','Local'):storage==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only')
    hud.dataset.state=state
    hud.hidden=!walk.feet
    const key=touch.matches?'':'E · '
    accept.disabled=!done&&(!near||!ready)
    decline.hidden=done||state==='away'
    decline.textContent=active?(touch.matches?'':'Q · ')+tr('Salir','Leave'):tr('Ahora no','Not now')
    accept.hidden=active
    accept.textContent=key+(done?tr('Continuar','Continue'):state==='away'?tr('Hablar','Talk'):tr('Aceptar','Accept'))
    fire.disabled=done||!walk.shoulderAim||!walk.onFoot
    fire.textContent=(touch.matches?'':'Z · ')+tr('Dispersar','Scatter')
    weapon.textContent=(touch.matches?'':'B · ')+(quiet?tr('Silenciador ✓','Silencer ✓'):tr('Sin silenciador','Unsilenced'))
    weapon.setAttribute('aria-pressed',String(quiet))
    label.textContent='M01  /  '+(active?tr('Alerta ','Heat ')+heat+'   ·   '+(panic?tr('⚠ Pánico','⚠ Panic'):tr('Sin pánico','Calm'))+(patrol?tr(' · Detectado',' · Spotted'):''):
      (replay?tr('Repetición','Replay'):tr('Plaza de Armas','Plaza de Armas'))+'  ·  '+save)
    title.textContent=done&&!active?tr('Plaza despejada','Plaza cleared'):active?
      tr('Grupos','Groups')+'   '+progress+' / '+HOMES.length:tr('Operación Plaza Limpia','Operation Clean Plaza')
    hint.textContent=done&&active?feedback:done?(replay?tr('Repetición completa · Sin nuevos premios','Replay complete · No new rewards'):
      tr('Rifle de aire + efectivo','Air rifle + cash')+(bonus?tr(' + bono limpio',' + clean bonus'):'')+' · M02'):
      active?guide:failed?tr('No se pudo iniciar','Could not start'):!ready?tr('Esperando al personal de la plaza','Waiting for plaza staff'):
      state==='away'?tr('Administración · Sendero sur','Administrator · South path')+' · '+Math.ceil(session.distance())+' m':
      tr('Administración de la Catedral · Las palomas dañan el sillar. Despeja los cuatro grupos sin asustar a los turistas.','Cathedral administrator · Pigeons are damaging the stone. Clear all four groups without scaring tourists.')
  }
  function interact(){
    if(walk.paused||!walk.feet||session.active||scope.signal.aborted)return false
    if(done){
      if(game.read().status==='saved'){
        const url=new URL(location.href)
        url.searchParams.delete('replay')
        location.assign(url)
      }else retire()
      return true
    }
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||done)return
    if(session.active)leave()
    else{declined=true;draw()}
  }
  function toggle(){
    if(done||!session.active||walk.paused)return
    quiet=!quiet
    draw()
  }
  accept.onclick=()=>{accept.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  weapon.onclick=()=>{weapon.blur();toggle()}
  fire.onclick=()=>{fire.blur();shoot()}
  scope.defer(walk.install({spawn:anchor,obstacles,prompt:()=>'',interact,leave,scatter:shoot,
    cameraAccess:()=>session.cameraAccess,onFootOnly:()=>session.active}))
  // An attempt under way ends first, while the walk still has its controls.
  scope.defer(leave)
  const {signal}=scope
  window.addEventListener('keydown',e=>{
    if(!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ')cancel()
    if(e.code==='KeyZ')shoot()
    if(e.code==='KeyB')toggle()
  },{signal})
  window.addEventListener('blur',()=>{queued=false},{signal})
  document.addEventListener('visibilitychange',()=>{queued=false},{signal})
  document.addEventListener('game-language',draw,{signal})
  draw()
  let elapsed=0
  function update(dt:number,nearby:Threat|null){
    if(signal.aborted)return
    pin.update(walk.feet,done||walk.paused)
    hud.hidden=!walk.feet
    for(const actor of actors)actor.root.visible=!!walk.feet
    if(walk.paused||!walk.feet){queued=false;return}
    stage()
    actors[0]?.attend(session.near()?walk.feet:null)
    for(const a of actors)a.update(dt)
    if(flock){
      flock.update(dt,nearby)
      remaining-=dt
      if(queued){queued=false;settle()}
      if(remaining<1.44&&!done)hud.classList.remove('fired')
      if(done&&remaining<.69)hud.classList.remove('fired')
      if(rifle)walk.brace(rifle.update(camera,dt,walk.shoulderAim,walk.shoulderSide,quiet,reduced.matches,walk.sightBlend))
      if(done){
        if(remaining<=0){leave();return}
      }else guidePlayer()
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
  return {update,get birds(){return flock?.birds}}
}
