// Loading things once, sharing them, and releasing each of them once.

export class ResourceLoadError<K=unknown> extends Error {
  readonly resource:K

  constructor(resource:K,id:string,cause:unknown) {
    const detail=cause instanceof Error ? cause.message : String(cause)
    super('Failed to load '+id+': '+detail,{cause})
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

interface Entry<T> {
  refs:number
  load:Promise<Loaded<T>>
}

/** One registry per kind of thing. `idOf` names a key: equal names share one load. No idle cache. A single caller's cancellation
 * must never abort a shared load for the other consumers. */
export class ResourceRegistry<K extends object,T> {
  private readonly entries=new Map<string,Entry<T>>()
  private readonly loader:(key:K)=>Promise<Loaded<T>>
  private readonly idOf:(key:K)=>string
  private loads=0
  private failures=0
  private disposals=0
  private pending=0

  constructor(loader:(key:K)=>Promise<Loaded<T>>,idOf:(key:K)=>string) {
    this.loader=loader
    this.idOf=idOf
  }

  get stats() {
    let refs=0
    for (const entry of this.entries.values()) refs+=entry.refs
    return {entries:this.entries.size,refs,pending:this.pending,loads:this.loads,
      failures:this.failures,disposals:this.disposals}
  }

  async acquire(key:K):Promise<Lease<T>> {
    const id=this.idOf(key)
    let entry=this.entries.get(id)
    if (!entry) {
      const snapshot=Object.freeze({...key})
      this.loads++
      this.pending++
      const load=Promise.resolve().then(()=>this.loader(snapshot)).catch(error=>{
        this.entries.delete(id)
        this.failures++
        throw new ResourceLoadError(snapshot,id,error)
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
