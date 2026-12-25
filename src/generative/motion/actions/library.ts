import {ClipError,LIMITS,decode,validateLibrary,type Clip,type Manifest} from '../../../../tools/generative/clips/clip.mjs'
import type {Loaded} from 'gen-core'
import {ResourceRegistry,type ResourceKey} from '../../resources.ts'
import {PackError} from '../../validate.ts'
import {RESIDENT_RIG} from './resolve.ts'

// The shared clip library behind one GEN_05 lease. Motion is optional, so a
// library that cannot be fetched or fails its digest resolves to a reason
// instead of an error: a failed lease would abort the whole encounter. A
// library for another rig or decoder version is an authoring mistake, and
// does fail.

export interface ClipLibrary {
  /** Decoded once per lease, or undefined when the library lacks it or it cannot be read. */
  clip(id:string):Clip|undefined
  /** Why no clip can be played, or null. */
  readonly unavailable:string|null
}
/** Reads one local file of the library. The host decides where they live. */
export type ReadFile=(file:string)=>Promise<Uint8Array<ArrayBuffer>>

const FILE=/^clips-[0-9a-f]{12}\.bin$/
const hex=(b:ArrayBuffer)=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')

/** Hash the pack and every clip first, because the shared validator is synchronous. */
async function digests(manifest:Manifest,pack:Uint8Array<ArrayBuffer>) {
  const known=new Map<string,string>(),key=(b:Uint8Array)=>(b.byteOffset-pack.byteOffset)+':'+b.byteLength
  const parts=Object.values(manifest?.clips??{}).slice(0,LIMITS.clips)
    .filter(c=>Number.isInteger(c?.offset) && Number.isInteger(c?.bytes) && c.offset>=0 && c.bytes>0)
    .map(c=>pack.subarray(c.offset,c.offset+c.bytes))
  await Promise.all([pack,...parts].map(async b=>known.set(key(b),hex(await crypto.subtle.digest('SHA-256',b)))))
  return (b:Uint8Array)=>known.get(key(b))??''
}

async function open(read:ReadFile):Promise<Loaded<ClipLibrary>> {
  try{
    const text=await read('library.json')
    if(text.byteLength>LIMITS.manifestBytes)throw Error('The manifest is too large')
    const json=JSON.parse(new TextDecoder().decode(text)) as Manifest
    const file=json?.pack?.file
    if(typeof file!=='string' || !FILE.test(file))throw Error('Unsafe pack name')
    const pack=await read(file)
    if(pack.byteLength>LIMITS.packBytes)throw Error('The pack is too large')
    const manifest=validateLibrary(json,pack,{rig:RESIDENT_RIG,digest:await digests(json,pack)})
    const clips=new Map<string,Clip>()
    return {ownership:'owned',dispose:()=>clips.clear(),value:{unavailable:null,clip(id){
      if(!Object.hasOwn(manifest.clips,id))return
      let c=clips.get(id)
      if(!c)try{clips.set(id,c=decode(manifest,pack,id))}catch{return}
      return c
    }}}
  }catch(error){
    if(error instanceof ClipError && (error.code==='rig' || error.code==='version'))throw new PackError(error.code,'/library'+error.at,error.detail)
    return {ownership:'borrowed',value:{unavailable:error instanceof Error?error.message:String(error),clip:()=>undefined}}
  }
}

export const libraryKey=(library:{readonly id:string,readonly version:number}):ResourceKey=>
  ({scope:'library',kind:'clip',key:library.id,version:library.version,variant:'standard'})
/** One registry for the page. Files are read only when a scene asks for motion. */
export const clipRegistry=(read:(library:string)=>ReadFile)=>new ResourceRegistry<ClipLibrary>(key=>open(read(key.scope==='local'?key.path:key.key)))
