import type {Preparation} from 'gen-core'
import {Vector3,type Mesh} from 'three/webgpu'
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
import {held,noises,pistols,streaks} from '../ambush/figures'
import {pistol,shootout,type Shootout} from '../ambush/rules'
import type {PlazaHost} from '../cleanPlaza'
import {clientLook,dressClient,type Dressed} from '../express/clients'
import {foldRules} from '../fold'
import {nextToRoof,roofWay} from '../gallery'
import {tono} from '../lookout/rules'
import {lostScreen} from '../lost'
import {marks} from '../minimap'
import type {openingSession} from '../opening'
import type {Point} from '../pellets'
import {sounds} from '../ring/sounds'
import {createRunner} from '../runner'
import {waypoint} from '../waypoint'
import {glint,longGuns,roofThings} from './figures'
import {FAR,above,arena,arrived,bounds,gate,ground as roof,head,lands,levels,marksmen,middle,most,paving,props,screens,solid,type Level,type Marksmen} from './rules'
import './siege.css'

/** Metres from which the people of the mission are made. Seconds in which Toño warns before the first wave, that a breath can be held, and away from the roof. */
const NEAR=75,WARNING=4.6,BREATH=4,FLEE=8
const scope={wide:16,narrow:4,ground:PAVING,gain:2,steps:1}
/** Seconds that the rifle takes for the next pellet, as in M06. */
const RELOAD=1.25
/** What Toño says, with its recordings. */
const radio=()=>({
  offer:{voice:'m07-offer',text:tr('Malas noticias. El cartel ya sabe quién les arruinó el trabajo, y vienen por ti. Sube al techo del portal: solo hay una escalera, y ahí te puedes defender. Toma mi pistola y el rifle.','Bad news. The cartel knows who ruined their work, and they come for you. Go up to the roof of the portal: there is only one staircase, and there you can defend yourself. Take my pistol and the rifle.')},
  stairs:{voice:'m07-stairs',text:tr('Ya suben por la escalera. Usa la pistola, y cúbrete detrás de los tanques de agua.','They come up the stairs. Use the pistol, and take cover behind the water tanks.')},
  balcony:{voice:'m07-balcony',text:tr('Cuidado: hay tiradores en los balcones de los portales. Cambia al rifle. Cuando veas un brillo, cúbrete.','Careful: there are marksmen on the balconies of the portals. Change to the rifle. When you see a glint, take cover.')},
  last:{voice:'m07-last',text:tr('Vienen más por la escalera, y otro tirador en los balcones. Aguanta, que ya casi termina.','More come up the stairs, and another marksman on the balconies. Hold on, it is almost over.')},
  thanks:{voice:'m07-thanks',text:tr('Se acabó. Se fueron. Quédate con este chaleco y con un cargador más grande: los vas a necesitar.','It is over. They are gone. Keep this vest and a larger magazine: you will need them.')},
})
type Part='stairs'|'balcony'|'last'

// SL_73. M07: the cartel comes for the player. Stand on the roof of the portal through three parts, with the pistol for the stairs and the rifle for the balconies.
export function mountSiege(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,preparation:Preparation,standing:readonly Block[]=[],asked=false){
  const {camera,scene,residents}=host,{game,service}=session,{signal}=preparation,ground=groundSampler()
  const floor=(p:{x:number,z:number})=>ground({x:p.x,y:0,z:p.z})??PAVING
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)'),low=()=>reduced.matches
  const finished=()=>game.read().completed.some(m=>m.id==='M07')
  type Step='idle'|'climb'|Part|'done'
  let step:Step='idle',over=finished()&&!asked,replay=finished(),declined=false,failed=false,level:Level='normal'
  let fight:Shootout|undefined,snipers:Marksmen|undefined,weapon:'pistol'|'rifle'='pistol',swapping=0,called=false
  let note='',noted=0,shownFor=0,out=0,struck=0,hot=0,wait=0,ending=0,reason:'shot'|'fled'='shot'
  const fighting=()=>step==='stairs'||step==='balcony'||step==='last'
  const walls=solid(),blinds=screens()

  const pin=waypoint(scene,camera,session)
  const route={id:'M07',anchor:roofWay.stairs as Point,label:'',active:false,near:()=>false,
    distance:()=>walk.feet?Math.hypot(walk.feet.x-route.anchor.x,walk.feet.z-route.anchor.z):Infinity}
  const mark=waypoint(scene,camera,route)
  const hud=document.createElement('section')
  hud.className='clean-plaza ambush siege'
  hud.innerHTML=`<div class="hurt" aria-hidden="true"></div><div class="targets" aria-hidden="true"></div>
    <div class="brief"><div><small></small><strong></strong><span role="status"></span><div class="intro"></div></div>
    <div class="choices"><button class="accept"></button><button class="decline"></button></div></div>
    <div class="state"><label></label><div class="life"><b></b></div><b class="arm"></b><output></output><kbd></kbd></div>
    <button class="shoot"></button><button class="load"></button><button class="swap"></button>`
  foldRules(hud,signal)
  const find=(s:string)=>hud.querySelector<HTMLElement>(s)!
  const label=find('small'),title=find('strong'),hint=find('span'),intro=find('.intro'),accept=find('.accept') as HTMLButtonElement,decline=find('.decline')
  const fire=find('.shoot') as HTMLButtonElement,load=find('.load'),swap=find('.swap'),life=find('.life b'),lifeName=find('.state label'),arm=find('.arm'),ammo=find('.state output'),other=find('.state kbd'),hurt=find('.hurt'),targets=find('.targets')
  const lens=document.createElement('div')
  lens.className='scope-lens';lens.setAttribute('aria-hidden','true')
  hud.hidden=true
  document.body.prepend(lens);document.body.append(hud)
  const screenLost=lostScreen(()=>restart()),voice=voices()
  preparation.defer(()=>{pin.dispose();mark.dispose();screenLost.dispose();voice.dispose();hud.remove();lens.remove();document.body.classList.remove('opening-active','scoped')})

  type Body={body:ReturnType<typeof createRunner>,dot:{x:number,z:number,patrol?:true},tag:HTMLElement}
  const guns=pistols(),longs=longGuns(),lines=streaks(scene),dust=feathers(90),noise=noises(()=>walk.volume),sound=rifleSounds(()=>walk.volume),blow=sounds(()=>walk.volume,false)
  const gunners:Body[]=[],shooters:Body[]=[],shines=Array.from({length:most.marks},()=>glint(scene))
  scene.add(dust.mesh)
  let giver:Resident|undefined,dress:Dressed|undefined,assets:ReturnType<typeof ownShared>|undefined,cast:ReturnType<typeof looks>|undefined,things:ReturnType<typeof roofThings>|undefined
  let hand:ReturnType<typeof held>|undefined,rifle:ReturnType<typeof airRifle>|undefined
  const stand={x:tono.x,z:tono.z,yaw:tono.yaw,speed:0,role:'browse' as const,gone:true}
  residents.guests.push(stand)
  preparation.defer(()=>{
    lower();for(const b of [...gunners,...shooters]){marks.delete(b);b.body.dispose();b.tag.remove()}
    for(const s of shines)s.dispose()
    dress?.dispose();giver?.dispose();things?.dispose();guns.dispose();longs.dispose();lines.dispose();noise.dispose();sound.dispose();blow?.close();dust.dispose();assets?.dispose()
    const i=residents.guests.indexOf(stand);if(i>=0)residents.guests.splice(i,1)
  })
  const ready=()=>!!giver&&!!things&&gunners.length===most.gunners&&shooters.length===most.marks&&residents.ready
  /** One thing in each frame, once the player comes near. */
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
        // The same Toño, at the same place.
        const look=clientLook(cast!,3)
        giver=createResident({id:'tono.plaza',look,transform:{x:tono.x,y:floor(tono),z:tono.z,yaw:tono.yaw},gesture:'nod',idleLook:true,seeds:{idle:143}},assets.shared,{reduced:low})
        dress=dressClient(giver.mesh,look.top,giver.mesh.skeleton.bones.find(b=>b.name==='head')!.getObjectByName(giver.id+'.gaze')!,3)
        scene.add(giver.root);settle()
        return
      }
      if(!things){things=roofThings(scene);settle();return}
      const far=gunners.length>=most.gunners,list=far?shooters:gunners,n=gunners.length+shooters.length
      const able=cast!.filter(l=>l.sex&&l.age>=22&&l.age<52),tops=far?[0x2b3038,0x3a3230]:[0x8c2a2c,0x7d7f86,0x8a6a45,0x4f6c8c]
      const body=createRunner('siege.'+n,{...able[(n*3+4)%able.length]!,style:'plain',top:tops[n%tops.length]!,bottom:0x3b3f47,hat:null},assets.shared,low)
      const gun:Mesh=guns.hand(far?longs.make():guns.make(),.27),tag=document.createElement('em')
      body.hand.add(gun);body.root.visible=false
      tag.textContent='!';tag.hidden=true;targets.append(tag)
      if(far)tag.className='glow'
      scene.add(body.root)
      list.push({body,tag,dot:far?{x:0,z:0}:{x:0,z:0,patrol:true}})
    }catch(e){failed=true;console.warn('M07',e);draw()}
  }

  let uninstall=()=>{}
  function settle(){
    const near=walk.feet
    const obstacles:Block[]=standing.filter(b=>near&&Math.hypot(b.x-near.x,b.z-near.z)<45)
    if(giver)obstacles.push({x:tono.x,z:tono.z,w:.24,d:.24,c:1,s:0,top:floor(tono)+1.8})
    if(things)obstacles.push(...props)
    // They come up this way, so nobody goes down it.
    if(fighting())obstacles.push(gate)
    uninstall=walk.install({spawn:session.anchor,obstacles,interact,leave,scatter:shoot,reload,...(weapon==='rifle'?{scope}:{sidearm:true}),
      prompt:()=>fighting()&&wrong()?weapon==='pistol'?tr('Cambiar al rifle','Change to the rifle'):tr('Cambiar a la pistola','Change to the pistol'):'',
      cameraAccess:()=>fighting()&&!swapping?'shoulder':'none',onFootOnly:()=>session.active})
  }
  settle()
  preparation.defer(()=>uninstall())
  preparation.defer(()=>leave())

  const coming=()=>fight?.people.filter(p=>p.mood!=='down')??[]
  const showing=()=>snipers?.people.filter(p=>p.mood==='step'||p.mood==='aim'||p.mood==='after')??[]
  /** The other weapon is the one for what is left. */
  const wrong=()=>weapon==='pistol'?!!snipers?.left&&!coming().length&&!fight?.left:!!coming().length&&!showing().length
  function lower(){hand?.dispose();hand=undefined;rifle?.dispose();rifle=undefined;walk.sway(0,0)}
  function take(next:typeof weapon){
    lower();weapon=next;swapping=2;wait=0
    if(next==='pistol')hand=held(walk.character,guns.make());else rifle=airRifle(walk.character)
    settle();draw()
  }
  function change(){
    if(!fighting()||walk.paused||ending)return false
    take(weapon==='pistol'?'rifle':'pistol')
    return true
  }
  function clear(){
    fight=undefined;snipers=undefined
    lower();weapon='pistol'
    for(const b of [...gunners,...shooters]){b.body.root.visible=false;b.tag.hidden=true;marks.delete(b)}
    for(const s of shines)s.hide()
    hurt.style.opacity='0'
    document.body.classList.remove('opening-active','scoped')
  }
  function leave(toStart=false){
    if(over||step==='done')return
    clear()
    step='idle'
    settle()
    session.leave(toStart)
    if(finished())close()
    else draw()
  }
  function close(){
    over=true;step='idle'
    voice.follow('')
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
  function lose(why:typeof reason){
    reason=why
    leave(true);walk.stumble(0);announce()
  }
  function announce(){
    screenLost.show(reason==='fled'?tr('Te alejaste demasiado y tomaron el techo.','You went too far away and they took the roof.'):tr('Te hirieron demasiadas veces.','You were hit too many times.'),
      tr('La misión empieza otra vez desde el principio, con Toño.','The mission begins again from the start, with Toño.')+(level==='easy'?'':tr(' En la pausa puedes bajar la dificultad.',' You can lower the difficulty in the pause menu.')),touch.matches?'':'E · ')
    hud.hidden=true
  }
  function restart(){
    if(walk.paused||!screenLost.shown)return
    screenLost.hide();walk.stumble();declined=false
    draw()
  }
  function go(next:Step){step=next;shownFor=0;draw()}
  function start(){
    if(screenLost.shown||!session.near()||session.active||!ready())return false
    try{
      if(!session.enter(touch.matches,reduced.matches))return false
      level=readSettings().difficulty
      replay=finished();declined=failed=false;noted=out=struck=ending=0;called=false
      giver!.greet()
      document.body.classList.add('opening-active')
      voice.prepare('m07-stairs','m07-balcony','m07-last','m07-thanks')
      go('climb')
    }catch(e){failed=true;leave();console.warn('M07',e)}
    return true
  }
  function say(s:string,seconds=3){note=s;noted=seconds}
  /** The campaign hears of the stairs and of the roof. */
  function report(action:'combat'|'shoot',event:'stairwellCleared'|'roofDefended'){
    const token=game.read().token
    if(token&&service.allows(token,action,{area:action==='combat'?'roof.stairs':'roof.balcony',paused:false,cinematic:false,moving:false,touch:touch.matches,reducedMotion:reduced.matches,
      sheltered:false,aim:action==='combat'?'third':'scope',lensClearance:3.6})&&game.dispatch(token,event))return true
    failed=true;leave()
    return false
  }
  function begin(){
    const nav=createNavigation({ground:paving,clear:(x,z)=>clearance(x,z,walls),bounds},{climb:.2})
    fight=shootout(level,roof,walls,nav,Math.random,arena(level))
    go('stairs')
    take('pistol')
  }
  function next(){
    const rule=levels[level]
    if(step==='stairs'){
      if(!report('combat','stairwellCleared'))return
      snipers=marksmen(level,rule.marks[0],blinds)
      go('balcony')
    }else if(step==='balcony'){
      snipers=marksmen(level,rule.marks[1],blinds)
      called=false
      go('last')
    }else win()
  }
  function win(){
    if(!report('shoot','roofDefended'))return
    step='done'
    success()
    session.leave()
    lower();settle()
    for(const b of [...gunners,...shooters]){b.tag.hidden=true;marks.delete(b)}
    for(const s of shines)s.hide()
    hurt.style.opacity='0'
    document.body.classList.remove('opening-active','scoped')
    shownFor=0
    draw()
  }

  const eye=new Vector3(),dir=new Vector3(),muzzle=new Vector3()
  let breath=BREATH,spent=false,phase=0,recoil=0
  function aim(){camera.updateMatrixWorld();camera.getWorldPosition(eye);camera.getWorldDirection(dir)}
  function shoot(){
    if(!fighting()||!fight||swapping||walk.paused||!walk.feet||!walk.onFoot)return
    if(weapon==='pistol')pistolShot()
    else distant()
  }
  /** The pistol, as in M05. */
  function pistolShot(){
    aim()
    const feet=walk.feet!,skip=Math.max(0,(feet.x-eye.x)*dir.x+(feet.z-eye.z)*dir.z)
    eye.addScaledVector(dir,skip)
    const from=new Vector3(feet.x+dir.x*.3,feet.y+1.42,feet.z+dir.z*.3)
    if(touch.matches||level==='easy')assist()
    const hit=fight!.shoot(eye,dir,from)
    if(hit==='empty'){noise.empty();noise.reload();return}
    if(!hit)return
    hand?.fire();noise.shot(0)
    if(!fight!.rounds)noise.reload()
    muzzle.copy(from).addScaledVector(dir,.4)
    lines.show(muzzle,hit.at);dust.burst(muzzle,false,0x6e6a66,3)
    if(hit.what==='stone'){dust.burst(hit.at,false,0xb9ab95,7);noise.strike(Math.hypot(hit.at.x-eye.x,hit.at.z-eye.z))}
    if(hit.what==='person'){hot=.35;dust.burst(hit.at,false,0x5a4a44,4);blow?.play([{kind:'hit',who:1,power:hit.down?12:6,x:0,y:0}])}
    else if(wrong())say(tr('Los balcones están muy lejos para la pistola: cambia al rifle.','The balconies are too far for the pistol: change to the rifle.'))
  }
  /** By touch, and on Easy, the sight goes to somebody who is almost in it. */
  function assist(){
    let best=touch.matches?.075:.04,to:Vector3|undefined
    for(const p of coming()){
      const v=new Vector3(p.at.x-eye.x,p.at.y+1.12-eye.y,p.at.z-eye.z),a=v.normalize().angleTo(dir)
      if(a<best){best=a;to=v}
    }
    if(to)dir.copy(to)
  }
  function distant(){
    if(wait>0)return
    if(!walk.aiming){say(touch.matches?tr('Toca Apuntar para usar la mira.','Tap Aim to use the scope.'):tr('Mantén el botón derecho o pulsa G para apuntar.','Hold the right button or press G to aim.'));return}
    aim()
    wait=RELOAD;recoil=1;rifle?.fire();sound.shot();sound.reload(RELOAD)
    muzzle.copy(eye).addScaledVector(dir,3);muzzle.y-=.25
    const near=fight!.trace(eye,dir,true),hit=near.what==='person'?undefined:snipers?.shoot(eye,dir,touch.matches||level==='easy'?.35:level==='normal'?.15:.04)
    const at=near.what==='person'?near.at:hit?.at??lands(eye,dir,blinds)
    lines.show(muzzle,at);sound.strike(Math.hypot(at.x-eye.x,at.z-eye.z),false)
    if(near.what==='person')fight!.fell(near.id!)
    if(near.what!=='person'&&!hit){dust.burst(at,false,0xd8cfc0);return}
    hot=.35;dust.burst(at,false,0x8a7f76,4)
    if(hit)say(snipers!.left?tr('¡Le diste! Tiradores que quedan: ','Hit! Marksmen left: ')+snipers!.left:tr('¡Le diste! No quedan tiradores.','Hit! No marksmen left.'),2.4)
  }
  function reload(){if(fighting()&&weapon==='pistol'&&!walk.paused&&fight?.reload())noise.reload()}

  const words=()=>step==='idle'||step==='climb'?'offer' as const:step==='done'?'thanks' as const:step as Part
  function guide(){
    const feet=walk.feet,there=feet&&!arrived(feet)&&nextToRoof(feet)
    if(step==='climb')return there===roofWay.landing?tr('Sigue subiendo hasta el descanso.','Keep climbing to the landing.'):there===roofWay.flight?tr('Un piso más: el techo está arriba.','One more floor: the roof is above.'):
      there===roofWay.post?tr('Sal de la escalera.','Come out of the stairs.'):tr('Entra al portal y sube por la escalera. Sigue el punto amarillo.','Go into the portal and up the stairs. Follow the yellow dot.')
    if(out>0)return tr('¡No te alejes, vuelve hacia la escalera! ','Do not go away, back towards the stairs! ')+Math.ceil(FLEE-out)
    const danger=snipers?.people.find(p=>p.mood==='aim'&&p.sees)
    if(danger)return tr('¡Brillo! Te apuntan. Aléjate del borde o ponte detrás de un tanque, o dispárale ya.','A glint! They aim at you. Step back from the edge or go behind a tank, or shoot now.')
    if(noted>0)return note
    if(shownFor<7)return tr('«','“')+radio()[words()].text+tr('»','”')
    if(fight!.health<40)return tr('Estás herido. Quédate a cubierto hasta recuperarte.','You are hurt. Stay behind cover until you recover.')
    if(wrong())return weapon==='pistol'?touch.matches?tr('Toca «Rifle» para cambiar de arma: quedan tiradores en los balcones.','Tap “Rifle” to change your weapon: marksmen are left on the balconies.'):tr('Pulsa T para cambiar al rifle: quedan tiradores en los balcones.','Press T to change to the rifle: marksmen are left on the balconies.'):
      touch.matches?tr('Toca «Pistola» para cambiar de arma: suben por la escalera.','Tap “Pistol” to change your weapon: they come up the stairs.'):tr('Pulsa T para cambiar a la pistola: suben por la escalera.','Press T to change to the pistol: they come up the stairs.')
    if(weapon==='pistol'){
      if(fight!.loaded<1)return tr('Recargando… no salgas todavía.','Loading… do not come out yet.')
      return touch.matches?tr('Pon el punto sobre un atacante y toca Disparar. «!» = te está apuntando.','Put the dot on an attacker and tap Shoot. “!” = they aim at you.'):
        tr('Clic: disparar · R: recargar · T: rifle. «!» = te está apuntando.','Click: shoot · R: reload · T: rifle. “!” = they aim at you.')
    }
    if(walk.aiming)return tr('Pon la cruz sobre el tirador y dispara','Put the cross on the marksman and shoot')+(touch.matches?'.':tr(' con clic o Z.',' with a click or Z.'))
    if(showing().length)return touch.matches?tr('La flecha te lleva al tirador. Acércate al borde y toca Apuntar.','The arrow leads you to the marksman. Go to the edge and tap Aim.'):tr('La flecha te lleva al tirador. Acércate al borde y apunta con el botón derecho o G.','The arrow leads you to the marksman. Go to the edge and aim with the right button or G.')
    return tr('Se escondió. Mira los balcones del segundo piso, a los lados de la plaza.','They hid. Watch the balconies of the second floor, on both sides of the plaza.')
  }
  let shown=''
  function draw(){
    if(over)return
    const active=session.active&&step!=='done',done=step==='done',near=session.near(),state=active?'active':done?'done':declined||!near?'away':'offer'
    const said=active?guide():'',away=state==='away'?Math.ceil(session.distance()):0,men=fight?.left??0,far=snipers?.left??0,danger=!!snipers?.people.some(p=>p.mood==='aim'&&p.sees)
    const signature=[state,step,near,ready(),said,away,men,far,danger,weapon,wait>0,fight?.rounds,fight?.loaded===1,Math.ceil(fight?.health??0),walk.aiming,failed,screenLost.shown,readSettings().difficulty,document.documentElement.lang,touch.matches].join('/')
    if(signature===shown)return
    shown=signature
    const status=game.read().status,save=status==='saved'?tr('Local','Local'):status==='protected'?tr('Partida protegida','Protected save'):tr('Solo sesión','Session only'),key=touch.matches?'':'E · '
    hud.dataset.state=state
    hud.classList.toggle('armed',active&&fighting());hud.classList.toggle('rifle',weapon==='rifle');hud.classList.toggle('wrong',fighting()&&wrong())
    label.textContent=tr('Misión 7','Mission 7')+'  /  '+(replay?tr('Repetición','Replay'):tr('Techos · Anochecer','Roofs · Dusk'))+'  ·  '+save
    title.textContent=active&&fighting()?tr('Parte ','Part ')+(step==='stairs'?1:step==='balcony'?2:3)+'/3 · '+([men?tr('Escalera: ','Stairs: ')+men:'',far?tr('Tiradores: ','Marksmen: ')+far:''].filter(Boolean).join(' · ')||tr('Despejado','Clear')):
      done?tr('Resististe','You held the roof'):tr('Represalia en los techos','Rooftop Retaliation')
    title.classList.toggle('hurry',active&&danger)
    accept.hidden=active||state==='away'&&!near
    accept.disabled=!done&&(!near||!ready())
    accept.textContent=key+(done?tr('Continuar','Continue'):state==='away'?tr('Hablar','Talk'):tr('Aceptar','Accept'))
    decline.hidden=state==='away'&&!replay
    decline.textContent=(touch.matches||state==='offer'&&!replay?'':'Q · ')+(done?tr('Jugar otra vez','Play again'):active?tr('Salir','Leave'):tr('Ahora no','Not now'))
    hint.textContent=active?said:failed?tr('No se pudo iniciar','Could not start'):done?tr('«','“')+radio().thanks.text+tr('»','”'):
      state==='away'?tr('Toño · Portal sur de la plaza','Toño · South portal of the plaza')+' · '+away+' m. '+(near?'':tr('Sigue el punto amarillo del mapa.','Follow the yellow dot on the map.')):
      !ready()?tr('Preparando…','Preparing…'):tr('«','“')+radio().offer.text+tr('»','”')
    intro.hidden=!(state==='offer'&&ready()&&!failed||done)
    if(state==='offer'&&!intro.hidden){
      const steps=[
        tr('Sube al techo por la escalera del portal.','Go up to the roof by the stairs of the portal.'),
        tr('<b>Escalera:</b> suben hombres armados. Usa la <b>pistola</b> y cúbrete detrás de los tanques de agua.','<b>Stairs:</b> armed men come up. Use the <b>pistol</b> and take cover behind the water tanks.'),
        tr('<b>Balcones:</b> hay tiradores. Cambia al <b>rifle</b> ','<b>Balconies:</b> there are marksmen. Change to the <b>rifle</b> ')+(touch.matches?tr('con su botón y toca <b>Apuntar</b>.','with its button and tap <b>Aim</b>.'):tr('con <b>T</b> y apunta con el botón derecho o G.','with <b>T</b> and aim with the right button or G.')),
        tr('Un <b>brillo</b> quiere decir que te apuntan: aléjate del borde o ponte detrás de un tanque, y vuelve a asomarte.','A <b>glint</b> means that they aim at you: step back from the edge or behind a tank, and then look out again.'),
        tr('Tus heridas se curan si pasas unos segundos a cubierto.','Your wounds heal after some seconds behind cover.'),
        tr('Resiste las 3 partes. Pierdes si te hieren demasiado. No hay límite de tiempo.','Stand through the 3 parts. You lose if you are hurt too much. There is no time limit.')]
      intro.innerHTML='<ol>'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><p>'+(replay?tr('Repetición sin premios.','Replay without rewards.'):tr('Premio: un chaleco antibalas y un cargador más grande.','Reward: a bulletproof vest and a larger magazine.'))+'</p>'
    }else if(done)intro.innerHTML='<p>'+(replay?tr('Repetición sin premios adicionales.','Replay completed without extra rewards.'):tr('Ganaste el chaleco antibalas y el cargador más grande.','You earned the bulletproof vest and the larger magazine.'))+'</p><p>'+
      tr('Por ahora no hay más misiones: pasea libre por la plaza.','No more missions for now: explore the plaza freely.')+'</p>'
    if(fight){
      lifeName.textContent=tr('Salud','Health')
      life.style.transform=`scaleX(${fight.health/100})`
      life.classList.toggle('low',fight.health<40)
      arm.textContent=weapon==='pistol'?tr('Pistola','Pistol'):'Rifle'
      ammo.textContent=weapon==='pistol'?fight.loaded<1?tr('Recargando…','Loading…'):fight.rounds+' / '+pistol.magazine:wait>0?tr('Cargando…','Loading…'):tr('Listo','Ready')
      other.textContent='T · '+(weapon==='pistol'?'Rifle':tr('Pistola','Pistol'))
    }
    fire.disabled=weapon==='rifle'&&!walk.aiming
    fire.textContent=tr('Disparar','Shoot')
    load.textContent=tr('Recargar','Reload')
    swap.textContent=weapon==='pistol'?'Rifle':tr('Pistola','Pistol')
  }
  function interact(){
    if(walk.paused||!walk.feet||signal.aborted||over)return false
    if(screenLost.shown){restart();return true}
    if(step==='done'){close();return true}
    if(fighting()&&wrong())return change()
    if(session.active)return true
    if(declined&&session.near()){declined=false;draw();return true}
    return start()
  }
  function cancel(){
    if(walk.paused||over||screenLost.shown)return
    if(step==='done'){clear();step='idle';declined=false;replay=true;draw()}
    else if(step==='idle'){if(finished())close();else{declined=true;draw()}}
    else leave()
  }
  accept.onclick=()=>{accept.blur();interact()}
  decline.onclick=()=>{decline.blur();cancel()}
  fire.addEventListener('pointerdown',e=>{e.preventDefault();shoot()})
  load.addEventListener('pointerdown',e=>{e.preventDefault();reload()})
  swap.addEventListener('pointerdown',e=>{e.preventDefault();change()})
  window.addEventListener('keydown',e=>{
    if(over||!walk.feet||walk.paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyQ'&&(step!=='idle'||replay||session.near()))cancel()
    if(e.code==='KeyZ')shoot()
    if(e.code==='KeyT')change()
  },{signal})
  document.addEventListener('game-language',()=>{if(screenLost.shown)announce();draw()},{signal})
  draw()

  /** Hands, breath and recoil move the scope, as in M06. */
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
  function tagged(b:Body,at:Point,on:boolean){
    screen.set(at.x,at.y+2,at.z).project(camera)
    b.tag.hidden=!on||screen.z>1||screen.z<0||Math.abs(screen.x)>.96||Math.abs(screen.y)>.92
    if(!b.tag.hidden){b.tag.style.left=50+50*screen.x+'%';b.tag.style.top=50-50*screen.y+'%'}
  }
  function people(dt:number){
    const live=step!=='done'
    for(const [i,b] of gunners.entries()){
      const p=fight?.people[i]
      b.body.root.visible=!!p
      if(!p){b.tag.hidden=true;marks.delete(b);continue}
      b.body.update(dt,p.at,p.yaw,p.speed,false,p.arm,p.mood==='down'?p.fallen**1.5:p.struck<.3?.1*Math.sin(p.struck/.3*Math.PI):0)
      const up=p.mood!=='down'&&live
      if(up)marks.set(b,Object.assign(b.dot,{x:p.at.x,z:p.at.z}));else marks.delete(b)
      tagged(b,p.at,up&&(p.mood==='aim'||p.mood==='shoot'))
    }
    for(const [i,b] of shooters.entries()){
      const p=snipers?.people[i]
      b.body.root.visible=!!p&&p.mood!=='hide'
      if(!p){b.tag.hidden=true;marks.delete(b);shines[i]!.hide();continue}
      if(p.mood!=='hide')b.body.update(dt,p.at,p.yaw,p.speed,false,p.mood==='aim'||p.mood==='after',p.mood==='down'?reduced.matches?1:p.fallen**1.5:0)
      shines[i]!.update(camera,{x:p.at.x,y:p.at.y+1.45,z:p.at.z},live?p.glint:0)
      const out=live&&(p.mood==='step'||p.mood==='aim'||p.mood==='after')
      if(out)marks.set(b,Object.assign(b.dot,{x:p.at.x,z:p.at.z}));else marks.delete(b)
      tagged(b,p.at,out&&p.mood==='aim')
    }
  }
  function defend(dt:number,feet:Point){
    const f=fight!
    wait=Math.max(0,wait-dt)
    // From the stairs the player looks at the plaza: the view turns to where they come from.
    if(step==='stairs'&&shownFor<1.3)walk.view(Math.atan2(feet.x-head.x,feet.z-head.z),dt)
    if(!called&&step!=='balcony'&&shownFor>(step==='stairs'?WARNING:3)){called=true;f.allow(step==='stairs'?levels[level].stairs[0].length:f.waves)}
    for(const e of f.step(dt,feet))switch(e.kind){
      case 'wave':if(shownFor>7)say(tr('¡Suben más por la escalera!','More come up the stairs!'),3);break
      case 'shot':{
        const far=Math.hypot(e.from.x-feet.x,e.from.z-feet.z)
        noise.shot(far);lines.show(e.from,e.to);dust.burst(e.from,false,0x6e6a66,3)
        if(e.hit){struck=1;noise.hurt()}else{dust.burst(e.to,false,0xb9ab95,5);noise.strike(Math.hypot(e.to.x-feet.x,e.to.z-feet.z))}
        break
      }
      case 'down':blow?.play([{kind:'fall',who:1,power:9,x:0,y:0}]);break
      case 'lost':lose('shot');return
    }
    for(const e of snipers?.step(dt,feet)??[])if(e.kind==='shot'){
      noise.shot(12);lines.show(e.from,e.to)
      if(e.hit){f.wound(snipers!.hurt);struck=1;noise.hurt()}
      else{dust.burst(e.to,false,0xb9ab95,5);noise.strike(2);say(tr('¡Falló! Ahora está cargando: es tu momento.','Missed! Now they load: this is your moment.'),2.2)}
    }
    steady(dt)
    const looking=weapon==='rifle'&&walk.aiming&&walk.sightBlend>.7
    document.body.classList.toggle('scoped',looking)
    if(hand)walk.brace(hand.update(camera,dt,walk.shoulderSide,f.loaded<1,reduced.matches))
    if(rifle)walk.brace(rifle.update(camera,dt,walk.shoulderAim,walk.shoulderSide,true,reduced.matches,walk.sightBlend))
    out=!above(feet)||Math.hypot(feet.x-middle.x,feet.z-middle.z)>FAR+6?out+dt:0
    if(out>FLEE){lose('fled');return}
    // A part ends when everybody of it is down, and a breath later the next one begins.
    const clear=(called||step==='balcony')&&!f.left&&!snipers?.left&&shownFor>4
    ending=clear?ending+dt:0
    if(ending>(step==='last'?1.2:2.2)){ending=0;next()}
  }
  /** What the arrow shows: who aims, then who comes. */
  function lead(feet:Point){
    if(step==='climb'){
      const there=nextToRoof(feet)??roofWay.post
      route.anchor=there
      route.label=there===roofWay.stairs?tr('Escalera del portal','Portal stairs'):there===roofWay.landing?tr('Descanso','Landing'):tr('Techo','Roof')
      return true
    }
    if(!fighting())return false
    const far=showing().sort((a,b)=>b.glint-a.glint)[0],men=coming()
    if(far){route.anchor=far.at;route.label=far.mood==='aim'?tr('¡Tirador!','Marksman!'):tr('Tirador','Marksman');return true}
    if(step!=='balcony'&&(shownFor<8||men.some(p=>p.entering))){route.anchor=head;route.label=tr('Escalera','Stairs');return true}
    return false
  }
  function speak(){
    const line=!walk.feet||over||failed||screenLost.shown?'':step==='idle'?session.near()&&!declined&&ready()?'m07-offer':'':
      step==='stairs'?shownFor<9?'m07-stairs':'':step==='balcony'?shownFor<10?'m07-balcony':'':step==='last'?shownFor<9?'m07-last':'':step==='done'&&shownFor>2?'m07-thanks':''
    voice.follow(line,fighting())
  }
  let elapsed=0
  function update(dt:number){
    if(signal.aborted)return
    const feet=walk.feet
    if(over){
      if(giver){giver.root.visible=!!feet;if(feet&&!walk.paused)giver.update(dt)}
      return
    }
    if(screenLost.shown&&!feet)restart()
    pin.update(feet,walk.paused||step!=='idle'||screenLost.shown)
    mark.update(feet,walk.paused||!feet||!session.active||!lead(feet))
    hud.hidden=!feet||screenLost.shown
    if(feet&&walk.paused)return
    shownFor+=dt
    speak()
    if(!feet)return
    stage()
    if(giver){
      giver.root.visible=true;stand.gone=false
      giver.attend(session.near()?{x:feet.x,y:feet.y+1.5,z:feet.z}:null);giver.update(dt)
    }
    if(swapping)swapping--
    noted=Math.max(0,noted-dt)
    if(step==='climb'&&arrived(feet))begin()
    if(fighting())defend(dt,feet)
    if(fight)people(dt)
    lines.update(dt);dust.update(dt)
    // The edge of the picture darkens slowly, and never blinks.
    struck=Math.max(0,struck-dt*.8);hot=Math.max(0,hot-dt)
    const pain=fight&&fighting()?Math.max(struck*.45,(1-fight.health/100)*.75):0,now=+(hurt.style.opacity||0)
    if(Math.abs(pain-now)>.004)hurt.style.opacity=(now+(pain-now)*(1-Math.exp(-dt*6))).toFixed(3)
    hud.classList.toggle('hot',hot>0)
    elapsed+=dt
    if(elapsed>.08){draw();elapsed=0}
  }
  return {update,get fight(){return fight},get snipers(){return snipers},get step(){return step},get weapon(){return weapon},get wrong(){return !!fight&&wrong()}}
}
