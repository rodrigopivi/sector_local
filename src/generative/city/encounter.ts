import {Group,type Object3D,type PerspectiveCamera,type Scene} from 'three/webgpu'
import type {setupWalk} from '../../walk'
import type {pedestrians,Options} from '../../pedestrians'
import type {Resident} from '../../residents/pilot'
import type {Block} from '../../traversal'
import type {Pack} from '../contracts'
import type {ResolvedScene,ResolvedAnchor} from '../resolve'
import type {keeperLight} from '../keeperLight'
import type {clearance} from './clearance'
import {SceneSession,type Preparation} from '../session'
import {pilotLedger,pilotObjective} from '../mission/pilot'
import {frameConversation} from './shot'
import {showDialogue} from '../dialogue/pilot'

type Host={
  scene:Scene,camera:PerspectiveCamera,walk:ReturnType<typeof setupWalk>,
  crowd:ReturnType<typeof pedestrians>,reduced:()=>boolean,
  lighting:{readonly night:number,setNight:()=>void},
  compile:(parts:Object3D[])=>Promise<void>
}
type Data=Parameters<NonNullable<Options['onShared']>>[0]

type Binding<Stock>={
  pack:Pack
  resolved:ResolvedScene
  stock:Stock
  counter:ResolvedAnchor
  entrance:ResolvedAnchor
  spawn:{x:number,z:number}
  body:Block
  bicycle:{mesh:Object3D,block:Block}
  release:()=>Promise<void>
  follow:string
  gaze:string
  night:boolean
  language:()=> 'es'|'en'
  label:(id:string,locale:'es'|'en')=>string
  completed:string
  inspect:string
  clearance:typeof clearance
  createActor:(crowd:Host['crowd'],data:Data,reduced:Host['reduced'],scope:Preparation)=>{
    actor:Pick<Resident,'id'|'root'|'attend'|'greet'|'gaze'|'update'>
    light:Pick<ReturnType<typeof keeperLight>,'clear'|'update'>
  }
}

/** Run the shop greeting with the selected city's placement and factories.
 * The city registers owned actor resources on the preparation scope. */
export function prepareEncounter<Stock>(binding:Binding<Stock>){
  const {pack,resolved,counter,entrance,spawn,body,bicycle}=binding
  const session=new SceneSession<Group>()
  let onShared!:(data:Data)=>void
  const shared=new Promise<Data>(resolve=>{onShared=resolve})
  const obstacles=[body,bicycle.block]
  let storage:Storage|undefined
  try{storage=window.localStorage}catch{/* Session only */}
  const ledger=pilotLedger(storage)
  let started=false
  let closing:Promise<void>|undefined
  function hide(e:PageTransitionEvent){if(!e.persisted)void dispose()}
  function dispose(){
    globalThis.window?.removeEventListener('pagehide',hide)
    // Unblock preparation if the crowd has not supplied its shared atlas yet.
    onShared(undefined)
    return closing??=session.dispose().then(binding.release)
  }
  globalThis.window?.addEventListener('pagehide',hide)
  async function mount(host:Host){
    if(started||closing)throw Error('Encounter already used')
    started=true
    try{return await attach(host)}
    catch(error){await dispose();throw error}
  }
  async function attach({scene,camera,walk,crowd,reduced,lighting,compile}:Host){
    const root=new Group()
    let update=(dt:number)=>false
    let completed=false
    let activate=()=>{}
    const ticket=await session.prepare(root,[async(group,scope)=>{
      scope.defer(()=>group.removeFromParent())
      // The crowd loads independently. A silent fetch must not stall walking forever.
      const deadline=setTimeout(()=>onShared(undefined),15000)
      const data=await shared.finally(()=>clearTimeout(deadline))
      scope.signal.throwIfAborted()
      const {actor,light}=binding.createActor(crowd,data,reduced,scope)
      group.add(actor.root,bicycle.mesh)
      const parts:Object3D[]=[]
      group.traverse(o=>{if('isMesh' in o)parts.push(o)})
      // As for the protagonist, detach before yielding to the next render.
      let ready:Promise<void>
      scene.add(group)
      try{ready=compile(parts)}finally{scene.remove(group)}
      await ready
      scope.signal.throwIfAborted()
      let shot:ReturnType<typeof frameConversation>=null
      let dialogue:ReturnType<typeof showDialogue>|undefined
      function release(){
        dialogue?.dispose()
        dialogue=undefined
        shot?.abort()
        shot=null
        light.clear()
        actor.attend(null)
      }
      const objective=pilotObjective(pack,ledger,request=>{
        try{
          const feet=walk.feet!
          // The speaker is the camera target, so exclude only their own collider.
          shot=frameConversation(camera,resolved,walk.blocks!.filter(b=>b!==body),
            {suspend:walk.suspend,reducedMotion:reduced(),clearance:binding.clearance},
            {shot:request.shot,actor:request.actor,gaze:binding.gaze,follow:binding.follow})
          if(!shot||!shot.update(0,feet,actor.gaze()))throw Error('Vista obstruida')
          actor.attend({...feet,y:feet.y+1.55})
          actor.greet()
          dialogue=showDialogue(document.body,pack,request,{
            label:binding.label,language:binding.language(),
            dispatch:event=>{
              if(objective.dispatch(event)&&objective.state().reward)walk.announce(binding.completed)
            }
          })
          return release
        }catch(error){release();throw error}
      })
      scope.defer(()=>objective.dispose())
      function near(p:{x:number,z:number},distance:number){
        const f=walk.feet
        return walk.onFoot&&!!f&&Math.hypot(f.x-p.x,f.z-p.z)<=distance
      }
      function prompt(){
        if(near(bicycle.block,1.85))return 'Inspeccionar'
        return !objective.state().reward&&near(entrance,2.4)&&near(counter,2.2)?'Saludar':''
      }
      function interact(){
        const action=prompt()
        if(!action)return false
        if(action==='Inspeccionar'){walk.announce(binding.inspect);return true}
        objective.dispatch({type:'enter',zone:entrance.id})
        try{objective.dispatch({type:'interact',actor:actor.id})}
        catch(error){console.warn(error);walk.announce('Acércate de frente al comerciante.')}
        return true
      }
      let uninstall:(()=>void)|undefined
      scope.defer(()=>{
        for(const b of obstacles){
          const i=crowd.blocks.indexOf(b)
          if(i>=0)crowd.blocks.splice(i,1)
        }
      })
      // Independent LIFO steps keep a failed walk teardown from stranding crowd blocks.
      scope.defer(()=>uninstall?.())
      activate=()=>{
        completed=!!objective.state().reward
        scene.add(group)
        crowd.blocks.push(...obstacles)
        uninstall=walk.install({obstacles,interact,prompt,spawn})
      }
      update=dt=>{
        const inside=near(entrance,2.4)
        const state=objective.state()
        if(!state.reward&&inside!==state.inside)
          objective.dispatch({type:inside?'enter':'leave',zone:entrance.id})
        if(!shot&&!near(counter,36))return false
        actor.update(dt)
        if(shot){
          if(!walk.feet||!shot.update(dt,walk.feet,actor.gaze()))dialogue?.cancel()
          else light.update(dt,lighting.night,reduced())
        }
        return !!shot
      }
    }])
    if(!ticket.activate())throw Error('Pilot cancelled')
    activate()
    if(binding.night)lighting.setNight()
    return {update:(dt:number)=>session.current?update(dt):false,dispose,completed}
  }
  return {stock:binding.stock,onShared,mount,dispose}
}
