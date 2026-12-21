import { isPart, startOf } from './machine'
import { ITEMS, SEALS, type ItemId, type LoadResult, type Part, type ProgressState, type SealState, type StorageLike } from './types'

export const SCHEMA='sector-zone-arequipa/progression'
export const VERSION=1
/** Larger stored values are treated as corrupt without parsing. */
export const MAX_BYTES=4096

/** Stored shape, version 1. Only start-of-Part states are saved. */
export interface CheckpointV1{
  readonly schema:typeof SCHEMA
  readonly version:1
  readonly part:Part
  readonly inventory:readonly ItemId[]
  readonly seals:Readonly<Record<typeof SEALS[number],SealState>>
}

export function encodeCheckpoint(part:Part):string{
  const s=startOf(part)
  const record:CheckpointV1={schema:SCHEMA,version:VERSION,part:s.part,inventory:s.inventory,seals:s.seals}
  return JSON.stringify(record)
}

const plain=(v:unknown):v is Record<string,unknown>=>
  typeof v==='object' && v!==null && !Array.isArray(v)
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length && a.every((v,i)=>v===b[i])

/**
 * Decode a stored string. Never throws. A value that is not exactly a known
 * start-of-Part fixture is corrupt. A well-formed record from another schema
 * version is unsupported and left for the caller to keep or replace.
 */
export function decodeCheckpoint(raw:string|null):LoadResult{
  const fresh=startOf(1)
  const fail=(status:'corrupt'|'unsupported',detail:string):LoadResult=>Object.freeze({status,state:fresh,detail})
  if(raw===null)return Object.freeze({status:'empty',state:fresh})
  if(typeof raw!=='string')return fail('corrupt','not a string')
  if(raw.length>MAX_BYTES)return fail('corrupt','larger than '+MAX_BYTES+' characters')
  let data:unknown
  try{data=JSON.parse(raw)}catch{return fail('corrupt','invalid JSON')}
  if(!plain(data) || data.schema!==SCHEMA)return fail('corrupt','unknown schema')
  if(!Number.isInteger(data.version) || (data.version as number)<1)return fail('corrupt','invalid version')
  if(data.version!==VERSION)return fail('unsupported','version '+String(data.version))
  const keys=Object.keys(data).sort()
  if(!same(keys,['inventory','part','schema','seals','version']))return fail('corrupt','unexpected fields')
  if(!isPart(data.part))return fail('corrupt','invalid part')
  const expected=startOf(data.part)
  if(!Array.isArray(data.inventory) || !data.inventory.every(i=>ITEMS.includes(i)) || !same(data.inventory,expected.inventory))
    return fail('corrupt','inventory does not match Part '+data.part)
  const seals=data.seals
  if(!plain(seals) || !same(Object.keys(seals).sort(),[...SEALS].sort()) || !SEALS.every(s=>seals[s]===expected.seals[s]))
    return fail('corrupt','seals do not match Part '+data.part)
  return Object.freeze({status:'restored',state:expected})
}

/**
 * Wrap Web Storage so that denied access, quota errors and missing APIs
 * degrade to in-memory play. Every call is guarded with try/catch.
 */
export interface CheckpointStore{
  load():LoadResult
  save(part:Part):'saved'|'unavailable'
  clear():'saved'|'unavailable'
  /** False after any storage operation has failed. */
  readonly available:boolean
}

export type StorageSource=StorageLike|null|undefined|(()=>StorageLike|null|undefined)

export function defaultStorage():StorageLike|null{
  // Reading localStorage throws SecurityError when storage is denied.
  return (globalThis as {localStorage?:StorageLike}).localStorage??null
}

export function checkpointStore(key:string,source:StorageSource=defaultStorage):CheckpointStore{
  let available=true
  function storage():StorageLike{
    const s=typeof source==='function'?source():source
    if(!s)throw new Error('storage unavailable')
    return s
  }
  function guard<T>(run:(s:StorageLike)=>T):{ok:true,value:T}|{ok:false,error:unknown}{
    try{const value=run(storage());available=true;return {ok:true,value}}
    catch(error){available=false;return {ok:false,error}}
  }
  return {
    load(){
      const r=guard(s=>s.getItem(key))
      if(!r.ok)return Object.freeze({status:'unavailable',state:startOf(1),detail:String((r.error as Error)?.name??r.error)})
      return decodeCheckpoint(r.value)
    },
    save(part){
      const value=encodeCheckpoint(part)
      return guard(s=>s.setItem(key,value)).ok?'saved':'unavailable'
    },
    clear(){
      return guard(s=>s.removeItem(key)).ok?'saved':'unavailable'
    },
    get available(){return available},
  }
}
