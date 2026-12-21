import type {createRenderer} from '../../renderer'
import type {installCity} from './manifest'

type Catalog=ReturnType<typeof installCity>
type Locate=ReturnType<Catalog['locate']>
export type CityContext={
  renderer:Awaited<ReturnType<typeof createRenderer>>
  status:HTMLElement
  params:URLSearchParams
  spawn:ReturnType<Locate>
  locate:Locate
}
export type CityEntry={
  catalog:Catalog
  ground:()=> (point:{x:number,z:number})=>number|undefined
  start:(context:CityContext)=>Promise<void>
}
export type CityLoader=()=>Promise<{entry:CityEntry}>

// Only the host supplies executable modules. Validate every anchor before mounting.
export async function prepareCity(loaders:ReadonlyMap<string,CityLoader>,id:string){
  const load=loaders.get(id)
  if(!load)throw Error('Unknown city')
  const {entry}=await load()
  if(entry.catalog.cityId!==id)throw Error('City registration mismatch')
  const sample=entry.ground()
  const locate=entry.catalog.locate((x,z)=>sample({x,z}))
  return {start:entry.start,locate,spawn:locate(entry.catalog.spawn)}
}
