import type {Resource} from './contracts'

/** Trusted, resolved identities. Pack-local paths need a verified content digest. */
export type ResourceKey = Pick<Resource,'kind'|'version'|'variant'> & (
  | {readonly scope:'library', readonly key:string}
  | {readonly scope:'city', readonly city:string, readonly key:string}
  | {readonly scope:'local', readonly city:string, readonly pack:string,
     readonly revision:number, readonly path:string, readonly sha256:string}
)

export class ResourceLoadError extends Error {
  readonly resource:ResourceKey

  constructor(resource:ResourceKey,cause:unknown) {
    const detail=cause instanceof Error ? cause.message : String(cause)
    super('Failed to load '+identity(resource)+': '+detail,{cause})
    this.resource=resource
  }
}

export type Loaded<T> =
  | {ownership:'borrowed', value:T}
  | {ownership:'owned', value:T, dispose:()=>void}

export interface Lease<T> {
  readonly value:T
  release():void
}

function identity(k:ResourceKey) {
  const source=k.scope==='local' ? [k.city,k.pack,k.revision,k.path,k.sha256] :
    k.scope==='city' ? [k.city,k.key] : [k.key]
  return JSON.stringify([k.scope,k.kind,k.version,k.variant,...source])
}

interface Entry<T> {
  refs:number
  load:Promise<Loaded<T>>
}

/** One registry per typed adapter. No idle cache. A single caller's cancellation
 * must never abort a shared load for the other consumers. */
export class ResourceRegistry<T> {
  private readonly entries=new Map<string,Entry<T>>()
  private readonly loader:(key:ResourceKey)=>Promise<Loaded<T>>
  private loads=0
  private failures=0
  private disposals=0
  private pending=0

  constructor(loader:(key:ResourceKey)=>Promise<Loaded<T>>) {
    this.loader=loader
  }

  get stats() {
    let refs=0
    for (const entry of this.entries.values()) refs+=entry.refs
    return {entries:this.entries.size,refs,pending:this.pending,loads:this.loads,
      failures:this.failures,disposals:this.disposals}
  }

  async acquire(key:ResourceKey):Promise<Lease<T>> {
    const id=identity(key)
    let entry=this.entries.get(id)
    if (!entry) {
      const snapshot=Object.freeze({...key})
      this.loads++
      this.pending++
      const load=Promise.resolve().then(()=>this.loader(snapshot)).catch(error=>{
        this.entries.delete(id)
        this.failures++
        throw new ResourceLoadError(snapshot,error)
      }).finally(()=>{ this.pending-- })
      entry={refs:0,load}
      this.entries.set(id,entry)
    }
    entry.refs++
    const loaded=await entry.load
    let released=false
    return {
      value:loaded.value,
      release:()=>{
        if (released) return
        released=true
        if (--entry.refs!==0) return
        this.entries.delete(id)
        if (loaded.ownership==='owned') {
          this.disposals++
          loaded.dispose()
        }
      }
    }
  }
}
