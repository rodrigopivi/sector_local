import {interactionRadius,waypoint} from './waypoint'
import {mountPlaza,type PlazaHost} from './cleanPlaza'
import type {Threat} from '../../pigeons'
import './opening.css'
import scenario from '../../../content/scenarios/arequipa.json'
import profiles from '../../../content/cities/arequipa/profiles/campaign.json'
import {campaign} from '../../generative/mission/bridge'
import {compileCampaign} from '../../generative/mission/graph'
import {type CameraAccess,attach,bindProfiles,capabilities} from '../../generative/capabilities'
import {text} from '../../language'
import type {setupWalk} from '../../walk'
import type {lightPlaza} from '../../lighting'
import {mount} from '../../engine/scenes/mount'
import type {Preparation} from 'gen-core'

type Walk=Pick<ReturnType<typeof setupWalk>,'beginAttempt'|'install'|'feet'|'onFoot'|'paused'>
type Lighting=Pick<ReturnType<typeof lightPlaza>,'opening'>
type Point={x:number,z:number}
const config=compileCampaign(scenario)
const profile=bindProfiles(config,profiles)
const ids=['M01','M02'] as const

export function openingSession(walk:Walk,lighting:Lighting,start:Point,replay:string|null,storage?:Storage){
  const game=campaign(config,storage)
  const checkpoint=game.read()
  const completed=ids.filter(id=>checkpoint.completed.some(m=>m.id===id))
  const id=completed.find(k=>k===replay)??ids.find(k=>k===checkpoint.next)??'M01'
  const first=id==='M01'
  const anchor=first?start:{x:-1.5,z:-12} // Leave the runner’s start clear.
  const zone=first?'plaza.admin':'fountain.north'
  const service=capabilities(profile,game.read,{
    climate:profile.climates['Bright Day']!,camera:'third',distance:3.5,cursor:true,
  })
  let restoreLight:(()=>void)|undefined
  const lease=attach(service,{
    capture:()=>walk.beginAttempt(),
    apply:frame=>{
      if(!frame.weather)throw Error('Missing opening weather')
      restoreLight=lighting.opening(frame.weather)
    },
    restore:restoreWalk=>{
      try{restoreLight?.()}finally{restoreLight=undefined;restoreWalk()}
    },
  })
  let active=false
  let cameraAccess:CameraAccess='none'
  function distance(){
    const p=walk.feet
    return p?Math.hypot(p.x-anchor.x,p.z-anchor.z):Infinity
  }
  function near(){
    return walk.onFoot&&!walk.paused&&distance()<=interactionRadius&&Math.abs(walk.feet!.y-.055)<.3
  }
  function leave(){
    const token=game.read().token
    if(token)game.abort(token)
    active=false
    cameraAccess='none'
    lease.release()
  }
  function enter(touch:boolean,reducedMotion:boolean){
    if(active||!near()||!game.begin(id))return false
    try{
      const frame=lease.update({area:zone,paused:walk.paused,cinematic:false,aim:'third',
        moving:false,touch,reducedMotion,sheltered:false,lensClearance:3.6},0)
      if(!frame?.actions.includes(first?'talk':'witness'))throw Error('Invalid opening trigger')
      cameraAccess=frame.cameraAccess
      active=true
      return true
    }catch(error){leave();throw error}
  }
  return {game,service,get cameraAccess(){return cameraAccess},id,anchor,completed,checkpoint,distance,near,enter,leave,get active(){return active}}
}

export async function mountOpening(walk:ReturnType<typeof setupWalk>,lighting:Lighting,params:URLSearchParams,start:Point,host:PlazaHost){
  let storage:Storage|undefined
  try{storage=window.localStorage}catch{/* Storage denied. Retain session only. */}
  const session=openingSession(walk,lighting,start,params.get('replay'),storage)
  const opening=await mount(scope=>session.id==='M01'?
    mountPlaza(walk,session,host,scope,()=>void opening.dispose()):mountPreview(walk,session,host,scope))
  return opening
}

function mountPreview(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,scope:Preparation){
  const {id,anchor,completed,checkpoint}=session
  const pin=waypoint(host.scene,host.camera,session)
  scope.defer(pin.dispose)
  const replay=completed.includes(id)
  const touch=matchMedia('(pointer: coarse)'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const card=document.createElement('section')
  card.className='opening'
  card.innerHTML=`<div class="opening-info">
    <small></small><strong></strong><span role="status"></span>
    </div><button type="button"></button>`
  const label=card.querySelector('small')!,title=card.querySelector('strong')!
  const status=card.querySelector('span')!,button=card.querySelector('button')!
  let error=false,last=''
  function draw(){
    const active=session.active
    const near=!active&&session.near()
    const distance=active||near?0:Math.ceil(session.distance())
    const key=[active,near,distance,error,document.documentElement.lang,touch.matches].join('/')
    if(last===key)return
    last=key
    document.body.classList.toggle('opening-active',active)
    const save=checkpoint.status==='saved'?text('Guardado local','Local save'):
      checkpoint.status==='protected'?text('Partida protegida · Solo sesión','Save protected · Session only'):
      text('Solo esta sesión','Session only')
    const mode=replay?text('Repetición','Replay'):text('Campaña','Campaign')
    label.textContent=(active?text('Vista previa','Preview'):mode)+'  /  '+id+'   ·   '+save
    title.textContent=text('Atrapa al carterista','Tourist Takedown')
    const goal=text('Próximamente podrás perseguir al carterista y recuperar el bolso.','Coming soon · Chase the pickpocket and recover the bag.')
    card.setAttribute('aria-label',title.textContent)
    status.textContent=error?text('No se pudo iniciar.','Could not start.'):
      active||near?goal:
      text('Norte de la pileta','North of the fountain')+
      (Number.isFinite(distance)?' · '+distance+' m':'')
    button.disabled=!active&&!near
    const keyHint=touch.matches?'':active?'Q · ':'E · '
    button.textContent=keyHint+(active?text('Salir','Leave'):text('Vista previa','Preview'))
  }
  function leave(){
    session.leave()
    draw()
  }
  function enter(){
    if(session.active)return false
    if(!session.near())return false
    try{
      error=false
      session.enter(touch.matches,reduced.matches)
    }catch(e){error=true;console.warn('Campaña',e)}
    draw()
    return true
  }
  button.onclick=()=>{
    button.blur()
    if(walk.paused||!walk.feet)return
    if(session.active)leave()
    else enter()
  }
  scope.defer(walk.install({spawn:anchor,obstacles:[],prompt:()=>'',interact:enter,leave,cameraAccess:()=>session.cameraAccess,onFootOnly:()=>session.active}))
  scope.defer(()=>{
    leave()
    document.body.classList.remove('opening-active')
  })
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyQ'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&session.active&&!walk.paused)leave()
  },{signal:scope.signal})
  document.body.append(card)
  scope.defer(()=>card.remove())
  document.addEventListener('game-language',draw,{signal:scope.signal})
  draw()
  return {birds:undefined,update:(_dt:number,_nearby:Threat|null)=>{pin.update(walk.feet,walk.paused);draw()}}
}
