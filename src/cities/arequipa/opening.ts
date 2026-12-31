import {prepareSuccess} from '../../success'
import {interactionRadius} from './waypoint'
import {mountPlaza,plazaObstacles,type News,type PlazaHost} from './cleanPlaza'
import {text as tr} from '../../language'
import {mountTakedown} from './takedown'
import './opening.css'
import {mountRing} from './ring'
import {mountExpress} from './express'
import {counter} from './invitation'
import {giver} from './express/rules'
import {mountAmbush} from './ambush'
import {courier} from './ambush/rules'
import {mountLookout} from './lookout'
import {tono} from './lookout/rules'
import {beside} from './siege/rules'
import {mountSiege} from './siege'
import type {Block} from '../../traversal'
import {purse} from './savings'
import {forget,replays} from './replays'
import './savings.css'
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
const ids=['M01','M02','M03','M04','M05','M06','M07'] as const

export function openingSession(walk:Walk,lighting:Lighting,start:Point,replay:string|null,storage?:Storage,
  game=campaign(config,storage,undefined,saveKey)){
  const checkpoint=game.read()
  const completed=ids.filter(id=>checkpoint.completed.some(m=>m.id===id))
  const id=completed.find(k=>k===replay)??ids.find(k=>k===checkpoint.next)??'M07'
  const first=id==='M01'
  const third=id==='M03',fourth=id==='M04',fifth=id==='M05',sixth=id==='M06',seventh=id==='M07'
  // Leave the runner’s start clear. M03 begins at the bar of the café (SL_53).
  const anchor:Point&{y?:number}=first?start:seventh?beside:sixth?{x:tono.x-.35,z:tono.z-1.15}:fifth?{x:courier.x+.7,z:courier.z+.95}:fourth?{x:giver.x+1.1,z:giver.z+.6}:third?{...counter}:{x:-1.5,z:-12}
  const zone=seventh?'roof.stairs':sixth?'terraces':fifth?'alley':fourth?'alleys':third?'courtyard':first?'plaza.admin':'fountain.north'
  const action=seventh?'combat':sixth?'climb':fifth?'ambush':fourth?'deliver':third?'ring':first?'talk':'witness'
  const service=capabilities(profile,game.read,{
    climate:profile.climates['Bright Day']!,camera:'third',distance:3.5,cursor:true,
  })
  let restoreLight:(()=>void)|undefined
  let back=false,stay=false
  const lease=attach(service,{
    capture:()=>walk.beginAttempt(),
    apply:frame=>{
      if(!frame.weather)throw Error('Missing opening weather')
      if(third){
        if(frame.weather!=='Night')throw Error('Expected night courtyard')
        return // The ring has its own lights and camera.
      }
      restoreLight=lighting.opening(frame.weather)
    },
    restore:restoreWalk=>{
      try{if(!stay)clear()}finally{restoreWalk(back)}
    },
  })
  /** The weather of the mission ends. */
  function clear(){const end=restoreLight;restoreLight=undefined;end?.()}
  let active=false
  let cameraAccess:CameraAccess='none'
  function distance(){
    const p=walk.feet
    return p?Math.hypot(p.x-anchor.x,p.z-anchor.z):Infinity
  }
  function near(){
    return walk.onFoot&&!walk.paused&&distance()<=interactionRadius&&Math.abs(walk.feet!.y-.055)<.3
  }
  /** The player stays where they are. `toStart` takes them back to where the attempt began.
   * `weather` keeps the weather of the mission until clear() (SL_51). */
  function leave(toStart=false,weather=false){
    back=toStart;stay=weather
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
      if(!frame?.actions.includes(action))throw Error('Invalid opening trigger')
      cameraAccess=frame.cameraAccess
      active=true
      return true
    }catch(error){leave();throw error}
  }
  return {get label(){return sixth||seventh?'Toño':fourth||fifth?tr('Repartidor','Courier'):third?tr('Café','Café'):first?tr('Administradora','Administrator'):tr('Turista','Tourist')},game,service,get cameraAccess(){return cameraAccess},id,anchor,completed,checkpoint,distance,near,enter,leave,clear,get active(){return active}}
}

export async function mountOpening(walk:ReturnType<typeof setupWalk>,lighting:Lighting,params:URLSearchParams,start:Point,host:PlazaHost){
  prepareSuccess()
  let storage:Storage|undefined
  try{storage=window.localStorage}catch{/* Storage denied. Retain session only. */}
  const session=openingSession(walk,lighting,start,params.get('replay'),storage)
  const {game}=session,finished=()=>game.read().completed
  return mount(async scope=>{
    const money=purse(finished),menu=replays(finished)
    scope.defer(()=>{money.dispose();menu.dispose()})
    let listed=0,pause=0
    let first:ReturnType<typeof mountPlaza>|undefined
    let second:ReturnType<typeof mountTakedown>|undefined
    let third:ReturnType<typeof mountRing>|undefined
    let fourth:ReturnType<typeof mountExpress>|undefined
    let fifth:ReturnType<typeof mountAmbush>|undefined
    let sixth:ReturnType<typeof mountLookout>|undefined
    let seventh:ReturnType<typeof mountSiege>|undefined
    // Each later encounter registers its own cleanup after the initial
    // preparation has closed. All of them belong to the same walk.
    async function siege(blocks:readonly Block[]=[]){
      const next=openingSession(walk,lighting,start,'M07',storage,session.game)
      seventh=(await mount(child=>mountSiege(walk,next,host,child,blocks,params.get('replay')==='M07'),scope.signal)).scene
    }
    async function watch(blocks:readonly Block[]=[]){
      const next=openingSession(walk,lighting,start,'M06',storage,session.game)
      sixth=(await mount(child=>mountLookout(walk,next,host,child,blocks,params.get('replay')==='M06',
        blocks=>void siege(blocks).catch(error=>console.warn('M07',error))),scope.signal)).scene
    }
    async function ambush(blocks:readonly Block[]=[]){
      const next=openingSession(walk,lighting,start,'M05',storage,session.game)
      fifth=(await mount(child=>mountAmbush(walk,next,host,child,blocks,params.get('replay')==='M05',
        blocks=>void watch(blocks).catch(error=>console.warn('M06',error))),scope.signal)).scene
    }
    async function express(blocks:readonly Block[]=[]){
      const next=openingSession(walk,lighting,start,'M04',storage,session.game)
      fourth=(await mount(child=>mountExpress(walk,next,host,child,blocks,params.get('replay')==='M04',
        blocks=>void ambush(blocks).catch(error=>console.warn('M05',error))),scope.signal)).scene
    }
    async function ring(blocks:readonly Block[]=[]){
      const next=openingSession(walk,lighting,start,'M03',storage,session.game)
      third=(await mount(child=>mountRing(walk,next,host,child,blocks,params.get('replay')==='M03',
        blocks=>{forget();void express(blocks).catch(error=>console.warn('M04',error))}),scope.signal)).scene
    }
    async function onward(news?:News){
      if(first){
        forget()
        // After a replay of M01 nobody has to play M02 again.
        if(finished().some(m=>m.id==='M02'))return ring(plazaObstacles)
      }
      const next=openingSession(walk,lighting,start,'M02',storage,session.game)
      second=(await mount(child=>mountTakedown(walk,next,host,child,news,first?plazaObstacles:[],
        blocks=>{forget();void ring(blocks).catch(error=>console.warn('M03',error))}),scope.signal)).scene
    }
    if(session.id==='M01')first=mountPlaza(walk,session,host,scope,
      news=>void onward(news).catch(error=>console.warn('M02',error)))
    else if(session.id==='M02')await onward()
    else if(session.id==='M03')await ring()
    else if(session.id==='M04')await express()
    else if(session.id==='M05')await ambush()
    else if(session.id==='M06')await watch()
    else await siege()
    return {
      get birds(){return first?.birds},
      update(dt:number,nearby:Threat|null){
        money.update(dt,first?.owes)
        if((pause-=dt)<=0){
          pause=.5
          const {length}=finished()
          if(length!==listed){listed=length;menu.draw()}
        }
        first?.update(dt,nearby);second?.update(dt,nearby);third?.update(dt);fourth?.update(dt);fifth?.update(dt);sixth?.update(dt);seventh?.update(dt)
      },
      fight(dt:number,renderer:Parameters<ReturnType<typeof mountRing>['fight']>[1]){
        return third?.fight(dt,renderer)??false
      },
    }
  })
}
