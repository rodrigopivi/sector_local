import {ResourceRegistry as Registry,type Loaded} from 'gen-core'
import type {Resource} from './contracts'

/** Trusted, resolved identities. Pack-local paths need a verified content digest. */
export type ResourceKey = Pick<Resource,'kind'|'version'|'variant'> & (
  | {readonly scope:'library', readonly key:string}
  | {readonly scope:'city', readonly city:string, readonly key:string}
  | {readonly scope:'local', readonly city:string, readonly pack:string,
     readonly revision:number, readonly path:string, readonly sha256:string}
)

function identity(k:ResourceKey) {
  const source=k.scope==='local' ? [k.city,k.pack,k.revision,k.path,k.sha256] :
    k.scope==='city' ? [k.city,k.key] : [k.key]
  return JSON.stringify([k.scope,k.kind,k.version,k.variant,...source])
}

/** The registry of gen-core with the names of this game's resources. */
export class ResourceRegistry<T> extends Registry<ResourceKey,T> {
  constructor(loader:(key:ResourceKey)=>Promise<Loaded<T>>) { super(loader,identity) }
}
