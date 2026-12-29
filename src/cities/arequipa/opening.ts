import {interactionRadius} from './waypoint'
import {mountPlaza,plazaObstacles,type News,type PlazaHost} from './cleanPlaza'
import {text as tr} from '../../language'
import {mountTakedown} from './takedown'
import './opening.css'
import {config,profile,saveKey} from '../../instances/opening'
import {campaign} from '../../generative/mission/bridge'
import {type CameraAccess,attach,capabilities} from '../../generative/capabilities'
import type {setupWalk} from '../../walk'
import type {lightPlaza} from '../../lighting'
import type {Threat} from '../../pigeons'
import {mount} from '../../engine/scenes/mount'

type Walk=Pick<ReturnType<typeof setupWalk>,'beginAttempt'|'install'|'feet'|'onFoot'|'paused'>
type Lighting=Pick<ReturnType<typeof lightPlaza>,'opening'>
type Point={x:number,z:number}
const ids=['M01','M02'] as const

export function openingSession(walk:Walk,lighting:Lighting,start:Point,replay:string|null,storage?:Storage,
  game=campaign(config,storage,undefined,saveKey)){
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
  let back=false
  const lease=attach(service,{
    capture:()=>walk.beginAttempt(),
    apply:frame=>{
      if(!frame.weather)throw Error('Missing opening weather')
      restoreLight=lighting.opening(frame.weather)
    },
    restore:restoreWalk=>{
      try{restoreLight?.()}finally{restoreLight=undefined;restoreWalk(back)}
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
  /** The player stays where they are. `toStart` takes them back to where the attempt began. */
  function leave(toStart=false){
    back=toStart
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
  return {get label(){return first?tr('Administrador','Administrator'):tr('Turista','Tourist')},game,service,get cameraAccess(){return cameraAccess},id,anchor,completed,checkpoint,distance,near,enter,leave,get active(){return active}}
}

export async function mountOpening(walk:ReturnType<typeof setupWalk>,lighting:Lighting,params:URLSearchParams,start:Point,host:PlazaHost){
  let storage:Storage|undefined
  try{storage=window.localStorage}catch{/* Storage denied. Retain session only. */}
  const session=openingSession(walk,lighting,start,params.get('replay'),storage)
  if(session.id==='M02')return mount(scope=>mountTakedown(walk,session,host,scope))
  let second:ReturnType<typeof mountTakedown>|undefined
  // SL_29. M02 begins in the same scene, while the administrator and the clear plaza stay.
  function onward(news:News){
    const following=openingSession(walk,lighting,start,'M02',storage,session.game)
    mount(scope=>mountTakedown(walk,following,host,scope,news,plazaObstacles))
      .then(m=>{second=m.scene},error=>console.warn('M02',error))
  }
  const {scene:first,dispose}=await mount(scope=>mountPlaza(walk,session,host,scope,onward))
  return {dispose,scene:{
    get birds(){return first.birds},
    update(dt:number,nearby:Threat|null){first.update(dt,nearby);second?.update(dt,nearby)},
  }}
}
