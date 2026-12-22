import {language} from '../../language'
import {readPack} from '../../generative/city/document'
import type {MeshStandardMaterial} from 'three/webgpu'
import {createResident,ownShared,sharedFrom} from '../../residents/pilot'
import {keeperLight} from '../../generative/keeperLight'
import {prepareEncounter} from '../../generative/city/encounter'
import {clearance as defaultClearance} from '../../generative/city/clearance'
import {validatePack} from '../../generative/validate'
import {resolvePack} from '../../generative/resolve'
import {city,families,installed} from './browserCity'
import {bindFrontage,marketSite} from '../../generative/adapters/frontage'
import {bindResident,residentAppearance} from '../../generative/adapters/resident'
import {pilotBicycle,marketParking} from '../../generative/adapters/bicycle'
import {pilotLedger,pilotObjective} from '../../generative/mission/pilot'
import {citySession} from '../../generative/city/session'
import {marketLoader} from './stage'
import {groundSampler} from '../../traversal'
import casting from '../../../content/pilot/keeper.json'

/** Trusted per-instance queries. Pack data cannot replace the city bindings. */
export function createMarket({
  site=marketSite,parking=marketParking,appearance=residentAppearance,clearance=defaultClearance,ground=groundSampler,
  bicycleFactory=pilotBicycle
}={}){
  function plan(text:string,variant?:string){
    const pack=validatePack(text,city)
    installed.checkPack(pack,variant)
    const resolved=resolvePack(pack,{families,ground:site.ground})
    const shop=bindFrontage(resolved,site)
    const keeper=bindResident(pack,resolved,'keeper.pilot',casting,{gaze:true},appearance)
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

  async function load(key:string,signal:AbortSignal){
    const response=await fetch('./pilot/'+key+'/pack.json',{redirect:'error',signal})
    if(!response.ok){
      void response.body?.cancel().catch(()=>{})
      throw Error('Paquete '+key+' HTTP '+response.status)
    }
    return plan(await readPack(response,signal),key)
  }

  const stage=marketLoader(load,plan=>bicycleFactory(plan.resolved,undefined,site,parking),ground)

  async function pilot(name:string,atNight:boolean){
    // Resolve aliases before lookup. Only a validated manifest ID can reach fetch.
    const requested=!name||name==='mercaderes'?(atNight?'night':'mercaderes'):name
    const session=citySession(new Map([[installed.cityId,stage]]))
    const ticket=await session.prepare(installed.cityId,requested)
    if(!ticket.activate()||!session.current)throw Error('Pilot cancelled')
    const {instance,variant}=session.current
    const {pack,resolved,shop,keeper,bicycle}=instance
    const {counter,entrance}=shop
    // Approach just off the keeper’s axis so the protagonist never hides the greeting target at spawn.
    const spawn={x:(counter.x+entrance.x)/2,z:counter.z+4.2}
    const body={x:counter.x,z:counter.z,w:.27,d:.25,c:1,s:0,top:counter.y+1.8}
    return prepareEncounter({
      pack,resolved,stock:shop.stock,counter,entrance,spawn,body,bicycle,clearance,
      follow:city.follow,gaze:shop.lookAt.id,
      night:atNight||variant.id==='night',
      release:session.dispose,
      language,
      label:(id,locale)=>id===city.player?(locale==='en'?'You':'Tú'):(locale==='en'?'Shopkeeper':'Comerciante'),
      completed:'Saludo completado · Mercaderes',
      inspect:'Bicicleta del comerciante · Mercaderes',
      createActor(crowd,data,reduced,scope){
        const assets=data&&sharedFrom(crowd,data)
        if(!assets||!(assets.materials[0] as MeshStandardMaterial).isMeshStandardMaterial)throw Error('No se pudo cargar el comerciante')
        // Undone in reverse: the actor goes first, then its copies of the crowd's materials.
        const own=ownShared(assets)
        scope.defer(own.dispose)
        const light=keeperLight(own.shared.materials[0] as MeshStandardMaterial)
        scope.defer(()=>light.face.dispose())
        const actor=createResident(keeper,{...own.shared,materials:[light.face,own.shared.materials[1]]},{reduced})
        scope.defer(()=>actor.dispose())
        return {actor,light}
      }
    })
  }
  return {plan,pilot,stage}
}
