import {PackError,parseDocument,type CityPolicy} from '../validate.ts'

type Point=Readonly<{id:string,x:number,z:number}>
type Variant=Readonly<{id:string,pack:string,revision:number}>
export type Registration=Readonly<{frame:string,revision:number,policy:CityPolicy}>
export type Ground=(x:number,z:number)=>number|undefined
export const manifestBytes=64*1024

function fail(at:string,detail:string,code='city'):never{
  throw new PackError(code,at,detail)
}
function object(value:unknown,at:string,keys:string[]){
  if(!value||typeof value!=='object'||Array.isArray(value))fail(at,'Expected object')
  const o=value as Record<string,unknown>
  for(const k of Object.keys(o))if(!keys.includes(k))fail(at+'/'+k.replaceAll('~','~0').replaceAll('/','~1'),'Unknown field')
  for(const k of keys)if(!Object.hasOwn(o,k))fail(at+'/'+k,'Missing field')
  return o
}
function id(v:unknown,at:string){
  if(typeof v!=='string'||v.length>64||!/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(v))fail(at,'Invalid ID')
  return v
}
function revision(v:unknown,at:string){
  if(typeof v!=='number'||!Number.isSafeInteger(v)||v<1||v>0xffffffff)fail(at,'Invalid revision')
  return v
}
function coordinate(v:unknown,at:string){
  if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>10000)fail(at,'Invalid coordinate')
  return v
}
function index<T>(value:unknown,at:string,read:(value:unknown,path:string)=>T,key:(item:T)=>string){
  if(!Array.isArray(value))fail(at,'Expected list')
  const map=new Map<string,T>()
  value.forEach((v,i)=>{
    const item=read(v,at+'/'+i),name=key(item)
    if(map.has(name))fail(at+'/'+i,'Duplicate '+name,'duplicate')
    map.set(name,item)
  })
  return map
}
function freeze<T>(value:T):T{
  if(value && typeof value==='object'){
    for(const child of Object.values(value))freeze(child)
    Object.freeze(value)
  }
  return value
}

/** Bind data against application-owned permissions. No asset loads or scene changes. */
export function installCity(text:string,registration:Registration){
  if(text.length>manifestBytes||new TextEncoder().encode(text).length>manifestBytes)
    fail('','City manifest exceeds 64 KiB','limit')
  const m=object(parseDocument(text),'',['schemaVersion','cityId','revision','frame','spawn',
    'anchors','parcels','climates','factions','capabilities','resources','variants'])
  const host=registration.policy
  if(m.schemaVersion!==1)fail('/schemaVersion','Unsupported city manifest')
  const cityId=id(m.cityId,'/cityId'),frame=id(m.frame,'/frame'),version=revision(m.revision,'/revision')
  if(cityId!==host.cityId)fail('/cityId','Wrong registration')
  if(frame!==registration.frame)fail('/frame','Wrong coordinate frame')
  if(version!==registration.revision)fail('/revision','Wrong registration revision')
  function subset(field:string,allowed:readonly string[]){
    return [...index(m[field],'/'+field,(v,path)=>{
      if(typeof v!=='string'||!allowed.includes(v))fail(path,'Unregistered '+field)
      return v
    },key=>key).keys()]
  }
  // V1 names registered library entries only. A local path cannot act as a key.
  const library=new Map<string,CityPolicy['resources'][number]>()
  for(const r of host.resources){
    if(r.source.type!=='registered')continue
    if(library.has(r.source.key))fail('/resources','Ambiguous registration '+r.source.key)
    library.set(r.source.key,r)
  }
  const policy:CityPolicy=freeze(structuredClone({...host,
    capabilities:subset('capabilities',host.capabilities),world:subset('parcels',host.world),
    climates:subset('climates',host.climates),factions:subset('factions',host.factions),
    resources:subset('resources',[...library.keys()]).map(k=>library.get(k)!)
  }))
  if(!policy.climates.length)fail('/climates','Missing climate')
  const anchors=index<Point>(m.anchors,'/anchors',(value,path)=>{
    const a=object(value,path,['id','x','z'])
    const name=id(a.id,path+'/id')
    if(policy.world.includes(name))fail(path+'/id','Anchor shadows parcel')
    return Object.freeze({id:name,x:coordinate(a.x,path+'/x'),z:coordinate(a.z,path+'/z')})
  },a=>a.id)
  const spawn=id(m.spawn,'/spawn')
  if(!anchors.has(spawn))fail('/spawn','Unknown spawn')
  const variants=index<Variant>(m.variants,'/variants',(value,path)=>{
    const v=object(value,path,['id','pack','revision'])
    return Object.freeze({id:id(v.id,path+'/id'),pack:id(v.pack,path+'/pack'),
      revision:revision(v.revision,path+'/revision')})
  },v=>v.id)
  function variant(name:string){
    return variants.get(name)??fail('/variants','Unknown pilot variant')
  }
  return Object.freeze({cityId,frame,revision:version,policy,spawn,
    variants:Object.freeze([...variants.values()]),
    variant,
    // The CLI accepts any installed target. A selected URL must match its own target.
    checkPack(pack:{id:string,contentVersion:number},name?:string){
      const targets=name===undefined?[...variants.values()]:[variant(name)]
      const matches=targets.filter(v=>v.pack===pack.id)
      if(!matches.length)fail('/id','Unregistered pack')
      if(!matches.some(v=>pack.contentVersion>=v.revision))fail('/contentVersion','Stale pack')
    },
    locate(ground:Ground){
      const points=new Map([...anchors].map(([key,a],i)=>{
        const y=ground(a.x,a.z)
        if(y===undefined||!Number.isFinite(y)||Math.abs(y)>500)fail('/anchors/'+i,'Unmapped ground')
        return [key,Object.freeze({...a,y})] as const
      }))
      return (name:string)=>points.get(name)??fail('/anchors','Unknown anchor')
    }
  })
}
