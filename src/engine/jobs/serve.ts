// The side of the worker.
import type {FromWorker,Port,ToWorker} from './protocol.ts'

export interface JobContext {
  /** Aborted when nobody wants the result any more. It can only arrive while the job waits, so a long job calls `pause` between its parts. */
  readonly signal:AbortSignal
  /** Lets messages in. Throws when the job was cancelled. */
  pause():Promise<void>
  /** Buffers of the result to hand over without a copy. */
  transfer(...buffers:readonly Transferable[]):void
}
export type Handlers={readonly [name:string]:(input:never,context:JobContext)=>unknown}

export function serve(port:Port,handlers:Handlers) {
  const running=new Map<number,AbortController>(),send=(m:FromWorker,transfer:readonly Transferable[]=[])=>port.post(m,transfer)
  port.listen(data=>{
    const message=data as ToWorker
    if ('cancel' in message) { running.get(message.cancel)?.abort();return }
    const {job,name,input}=message
    // The same message twice is one job.
    if (running.has(job)) return
    const abort=new AbortController(),buffers:Transferable[]=[]
    running.set(job,abort)
    void (async()=>{
      const handler=Object.hasOwn(handlers,name)?handlers[name]:undefined
      if (!handler) throw new Error('No job is called '+name)
      const value=await handler(input as never,{signal:abort.signal,transfer:(...b)=>{ buffers.push(...b) },async pause() {
        await new Promise(resolve=>setTimeout(resolve,0))
        abort.signal.throwIfAborted()
      }})
      send({job,value},buffers)
    })().catch((e:unknown)=>{
      const error=e instanceof Error?e:new Error(String(e))
      send({job,error:{name:error.name,message:error.message,...error.stack?{stack:error.stack}:{}}})
    }).finally(()=>running.delete(job))
  })
  send({ready:true})
}
