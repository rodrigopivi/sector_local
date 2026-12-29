import type {CityEntry,CityLoader} from '../generative/city/start.ts'
import {sectorLocalArequipa as current} from './sectorLocalArequipa.ts'

// Only the host can register executable code. The URL selects a known binding.
type Mode='tour'|'walk'|'opening'
type Registration={
  game:string
  city:{id:string,revision:number,frame:string,spawn:string}
  campaign:string
  load:(mode:Mode)=>Promise<CityEntry>
}
const approved=new Map<string,Registration>([[current.id,{
  ...current,
  async load(mode){
    const {createEntry}=await import('../cities/arequipa/start.ts')
    return createEntry(mode==='opening'?
      {walk:true,opening:()=>import('../cities/arequipa/opening.ts')}:
      {walk:mode==='walk'})
  }
}]])

export const defaultCity=current.city.id
export function checkCity(expected:Registration['city'],catalog:CityEntry['catalog']){
  for(const key of ['revision','frame','spawn'] as const)
    if(catalog[key]!==expected[key])throw Error('Incompatible '+expected.id+' '+key)
  // prepareCity also verifies the city ID and checks spawn against the ground.
}

export function selectInstance(params:URLSearchParams,fixtures:ReadonlyMap<string,CityLoader>){
  const read=(key:string)=>{
    if(params.getAll(key).length>1)throw Error('Ambiguous '+key)
    return params.get(key)
  }
  const instance=read('instance'),game=read('game'),city=read('city'),campaign=read('campaign')
  const fixture=city===null?undefined:fixtures.get(city)
  if(city!==null&&fixture&&instance===null&&game===null&&campaign===null)
    return {id:city,load:fixture,mode:'fixture' as const}
  const selected=approved.get(instance??current.id)
  if(!selected||game!==null&&game!==selected.game||city!==null&&city!==selected.city.id||
    campaign!==null&&campaign!==selected.campaign)throw Error('Unsupported instance selection')
  // SL_31. The plain address is the game. The guided tour and the free walk are asked for.
  const mode:Mode=campaign!==null?'opening':params.has('play')?'walk':params.has('tour')?'tour':'opening'
  const load:CityLoader=async()=>{
    const entry=await selected.load(mode)
    checkCity(selected.city,entry.catalog)
    return {entry}
  }
  return {id:selected.city.id,load,mode}
}
