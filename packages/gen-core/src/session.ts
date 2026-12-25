// Preparing a scene beside the one in use, and swapping them in one step.
import type {ResourceRegistry} from './resources.ts'

type Cleanup=()=>void
export interface Preparation {
  readonly signal:AbortSignal
  /** Register each attempt's own undo operations, including listener removal. */
  defer(cleanup:Cleanup):void
  use<K extends object,T>(registry:ResourceRegistry<K,T>,key:K):Promise<T>
}
export type Pass<T>=(candidate:T,scope:Preparation)=>Promise<void>
export interface Ticket {
  activate():boolean
  cancel():Promise<void>
}

class Attempt<T> implements Preparation {
  readonly token=Symbol()
  readonly scene:T
  private readonly controller=new AbortController()
  readonly signal=this.controller.signal
  private readonly undo:Cleanup[]=[]
  private readonly releases:Cleanup[]=[]
  private readonly acquiring:Promise<unknown>[]=[]
  private open=true
  private retired?:Promise<void>
  ready:Promise<void>=Promise.resolve()

  constructor(scene:T) {
    this.scene=scene
  }

  defer(cleanup:Cleanup) {
    if (!this.open) throw Error('Preparation already settled')
    this.undo.push(cleanup)
  }

  use<K extends object,R>(registry:ResourceRegistry<K,R>,key:K):Promise<R> {
    if (!this.open) throw Error('Preparation already settled')
    this.signal.throwIfAborted()
    const value=registry.acquire(key).then(lease=>{
      this.releases.push(lease.release)
      this.signal.throwIfAborted()
      return lease.value
    })
    // Observe immediately, even when a pass exits early through Promise.all.
    this.acquiring.push(value.catch(error=>this.abort(error)))
    return value
  }

  abort(reason?:unknown) {
    this.controller.abort(reason)
  }

  start(passes:readonly Pass<T>[]) {
    const work=passes.map(async pass=>{
      // Let the owner install ready before any adapter can re-enter it.
      await Promise.resolve()
      try {
        this.signal.throwIfAborted()
        await pass(this.scene,this)
      } catch (error) { this.abort(error) }
    })
    this.ready=Promise.allSettled(work).then(async ()=>{
      this.open=false
      await Promise.allSettled(this.acquiring)
      this.signal.throwIfAborted()
    })
  }

  retire(report:(error:unknown)=>void):Promise<void> {
    if (this.retired) return this.retired
    const release=()=>{
      for (const cleanup of [...this.undo.reverse(),...this.releases.reverse()]) {
        try { cleanup() } catch (error) {
          // A failed diagnostic must not strand the remaining leases.
          try { report(error) } catch (reportError) { console.error(error,reportError) }
        }
      }
      this.undo.length=this.releases.length=this.acquiring.length=0
    }
    this.retired=this.ready.then(release,release)
    return this.retired
  }
}

/** Activation is a synchronous pointer swap. Only current is visible to the host. */
export class SceneSession<T> {
  private live:Attempt<T>|undefined
  private candidate:Attempt<T>|undefined
  private readonly retiring=new Set<Promise<void>>()
  private closed=false
  private readonly report:(error:unknown)=>void

  constructor(reportCleanupError:(error:unknown)=>void=console.error) {
    this.report=reportCleanupError
  }

  get current():T|undefined { return this.live?.scene }

  private retire(attempt:Attempt<T>) {
    const done=attempt.retire(this.report)
    this.retiring.add(done)
    void done.then(()=>this.retiring.delete(done))
    // Register first. An abort listener may synchronously call dispose().
    attempt.abort()
    return done
  }

  async prepare(scene:T,passes:readonly Pass<T>[]):Promise<Ticket> {
    if (this.closed) throw Error('Session disposed')
    const previous=this.candidate
    const attempt=new Attempt(scene)
    this.candidate=attempt
    attempt.start(passes)
    if (previous) this.retire(previous)
    try {
      await attempt.ready
      attempt.signal.throwIfAborted()
    } catch (error) {
      if (this.candidate===attempt) this.candidate=undefined
      await this.retire(attempt)
      throw error
    }
    return this.ticket(attempt.token)
  }

  // A stale ticket should not keep the detached scene or its assets alive.
  private ticket(token:symbol):Ticket {
    return {
      activate:()=>{
        const attempt=this.candidate
        if (this.closed || attempt?.token!==token || attempt.signal.aborted) return false
        const old=this.live
        this.live=attempt
        this.candidate=undefined
        if (old) this.retire(old)
        return true
      },
      cancel:async ()=>{
        if (this.candidate?.token===token) await this.cancel()
      }
    }
  }

  async cancel() {
    const attempt=this.candidate
    this.candidate=undefined
    if (attempt) this.retire(attempt)
    await Promise.all(this.retiring)
  }

  async dispose() {
    this.closed=true
    const live=this.live
    this.live=undefined
    if (live) this.retire(live)
    await this.cancel()
  }
}
