import type {Ground,installCity} from './manifest.ts'
import {SceneSession,type Preparation} from '../session.ts'
import {PackError} from '../validate.ts'

type Catalog=ReturnType<typeof installCity>
type Location=ReturnType<Catalog['locate']>
type Selection=Readonly<{
  catalog:Catalog
  locate:Location
  spawn:ReturnType<Location>
  variant:ReturnType<Catalog['variant']>
}>

/** Only application code registers loaders. Neither ID is a path or module specifier. */
export type CityLoader<T>=(signal:AbortSignal)=>Promise<{
  catalog:Catalog
  ground:Ground
  prepare(selection:Selection,scope:Preparation):Promise<T>
}>

/** Build detached instances. The host reads current only after ticket activation. */
export function citySession<T>(entries:ReadonlyMap<string,CityLoader<T>>,report?:(error:unknown)=>void){
  const loaders=new Map(entries)
  type Live=Selection & {readonly instance:T}
  const session=new SceneSession<{live?:Live}>(report)
  return {
    get current(){return session.current?.live},
    prepare(cityId:string,variantId:string){
      return session.prepare({},[async(draft,scope)=>{
        const load=loaders.get(cityId)
        if(!load)throw new PackError('city','/cityId','Unknown city')
        const adapter=await load(scope.signal)
        scope.signal.throwIfAborted()
        const {catalog}=adapter
        if(catalog.cityId!==cityId)throw new PackError('city','/cityId','Wrong installation')
        const variant=catalog.variant(variantId)
        const locate=catalog.locate(adapter.ground)
        const selection=Object.freeze({catalog,variant,locate,spawn:locate(catalog.spawn)})
        const instance=await adapter.prepare(selection,scope)
        scope.signal.throwIfAborted()
        draft.live=Object.freeze({...selection,instance})
      }])
    },
    cancel:()=>session.cancel(),
    dispose:()=>session.dispose()
  }
}
