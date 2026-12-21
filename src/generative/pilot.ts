import {Group,type MeshStandardMaterial,type Object3D,type PerspectiveCamera,type Scene} from 'three/webgpu'
import type {setupWalk} from '../walk'
import type {pedestrians,Options} from '../pedestrians'
import {createResident,sharedFrom} from '../residents/pilot'
import {marketFloor} from '../mercaderes/route'
import {keeperLight} from './keeperLight'
import {SceneSession} from './session'
import {validatePack} from './validate'
import {resolvePack} from './resolve'
import {city,families,installed} from './pilotCity'
import {bindFrontage} from './adapters/frontage'
import {bindResident} from './adapters/resident'
import {pilotBicycle} from './adapters/bicycle'
import {pilotLedger,pilotObjective} from './mission/pilot'
import {conversation} from './camera/pilot'
import {showDialogue} from './dialogue/pilot'
import casting from '../../content/pilot/keeper.json'
type Host={
  scene:Scene,camera:PerspectiveCamera,walk:ReturnType<typeof setupWalk>,
  crowd:ReturnType<typeof pedestrians>,reduced:()=>boolean,
  lighting:{readonly night:number,setNight:()=>void},
  compile:(parts:Object3D[])=>Promise<void>
}
type Data=Parameters<NonNullable<Options['onShared']>>[0]

export function plan(text:string,variant?:string){
  const pack=validatePack(text,city)
  installed.checkPack(pack,variant)
  const resolved=resolvePack(pack,{families,ground:marketFloor})
  const shop=bindFrontage(resolved)
  const keeper=bindResident(pack,resolved,'keeper.pilot',casting,{gaze:true})
  const shot=pack.records.find(r=>r.kind==='camera')
  const talk=pack.records.find(r=>r.kind==='dialogue')
  const mission=pack.records.find(r=>r.kind==='mission')
  if(pack.records.length!==6||shot?.id!=='shot.keeper'||shot.mode!=='ots'||shot.target!==shop.lookAt.id||
     talk?.id!=='talk.keeper'||mission?.triggerZone!==shop.entrance.id||
     !mission.steps.some(s=>'on' in s&&s.on==='interact'&&s.target==='keeper.pilot'&&s.shot===shot.id&&s.dialogue===talk.id))
    throw Error('Invalid pilot bindings at /records')
  pilotObjective(pack,pilotLedger(),()=>()=>{}).dispose()
  return {pack,resolved,shop,keeper}
}

export async function pilot(name:string,atNight:boolean){
  // Resolve aliases before lookup. Only a validated manifest ID can reach fetch.
  const requested=!name||name==='mercaderes'?(atNight?'night':'mercaderes'):name
  const key=installed.variant(requested).id
  const response=await fetch('./pilot/'+key+'/pack.json',{redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error('Paquete '+key+' HTTP '+response.status)
  const {pack,resolved,shop,keeper}=plan(await response.text(),key)
  const bicycle=pilotBicycle(resolved)
  const session=new SceneSession<Group>()
  let onShared!:(data:Data)=>void
  const shared=new Promise<Data>(resolve=>{onShared=resolve})
  const {counter,entrance}=shop
  // Approach just off the keeper’s axis so the protagonist never hides the greeting target at spawn.
  const spawn={x:(counter.x+entrance.x)/2,z:counter.z+4.2}
  const body={x:counter.x,z:counter.z,w:.27,d:.25,c:1,s:0,top:counter.y+1.8}
  const obstacles=[body,bicycle.block]
  let storage:Storage|undefined
  try{storage=window.localStorage}catch{/* Session only */}
  const ledger=pilotLedger(storage)
  async function mount({scene,camera,walk,crowd,reduced,lighting,compile}:Host){
    const root=new Group()
    let update=(dt:number)=>false
    let completed=false
    let activate=()=>{}
    const ticket=await session.prepare(root,[async(group,scope)=>{
      scope.defer(()=>{group.removeFromParent();bicycle.dispose()})
      const data=await shared
      scope.signal.throwIfAborted()
      const assets=data&&sharedFrom(crowd,data)
      if(!assets||!(assets.materials[0] as MeshStandardMaterial).isMeshStandardMaterial)throw Error('No se pudo cargar el comerciante')
      const light=keeperLight(assets.materials[0] as MeshStandardMaterial)
      scope.defer(()=>light.face.dispose())
      const actor=createResident(keeper,{...assets,materials:[light.face,assets.materials[1]]},{reduced})
      scope.defer(()=>actor.dispose())
      group.add(actor.root,bicycle.mesh)
      const parts:Object3D[]=[]
      group.traverse(o=>{if('isMesh' in o)parts.push(o)})
      // As for the protagonist, detach before yielding to the next render.
      let ready:Promise<void>
      scene.add(group)
      try{ready=compile(parts)}finally{scene.remove(group)}
      await ready
      scope.signal.throwIfAborted()
      let shot:ReturnType<typeof conversation>=null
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
          shot=conversation(camera,resolved,walk.blocks!.filter(b=>b!==body),
            {suspend:walk.suspend,reducedMotion:reduced()})
          if(!shot||!shot.update(0,feet,actor.gaze()))throw Error('Vista obstruida')
          actor.attend({...feet,y:feet.y+1.55})
          actor.greet()
          dialogue=showDialogue(document.body,pack,request,{
            label:id=>id==='player'?'Tú':'Comerciante',
            dispatch:event=>{
              if(objective.dispatch(event)&&objective.state().reward)walk.announce('Saludo completado · Mercaderes')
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
        if(action==='Inspeccionar'){walk.announce('Bicicleta del comerciante · Mercaderes');return true}
        objective.dispatch({type:'enter',zone:entrance.id})
        try{objective.dispatch({type:'interact',actor:actor.id})}
        catch(error){console.warn(error);walk.announce('Acércate de frente al comerciante.')}
        return true
      }
      let uninstall:(()=>void)|undefined
      scope.defer(()=>{
        uninstall?.()
        for(const b of obstacles){
          const i=crowd.blocks.indexOf(b)
          if(i>=0)crowd.blocks.splice(i,1)
        }
      })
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
    try{
      activate()
      if(atNight||key==='night')lighting.setNight()
    }catch(error){await session.dispose();throw error}
    function hide(e:PageTransitionEvent){if(!e.persisted)void dispose()}
    function dispose(){
      window.removeEventListener('pagehide',hide)
      return session.dispose()
    }
    window.addEventListener('pagehide',hide)
    return {update:(dt:number)=>session.current?update(dt):false,dispose,completed}
  }
  return {stock:shop.stock,onShared,mount}
}
