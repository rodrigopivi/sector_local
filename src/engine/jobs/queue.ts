// The side of the page: a few workers, one job each at a time, first come first served.
import type {FromWorker,Port} from './protocol.ts'

export interface WorkerPort extends Port {
  /** The worker broke, could not start or sent something unreadable. */
  fails(broken:(why:Error)=>void):void
  close():void
}
export interface QueueOptions {
  readonly open:()=>WorkerPort
  readonly workers?:number
  /** Milliseconds a cancelled job may take to stop. Then its worker is replaced. */
  readonly patience?:number
}
export interface RunOptions {readonly signal?:AbortSignal,/** Buffers of the input to hand over. The caller loses them when the job starts. */ readonly transfer?:readonly Transferable[]}
export interface JobStats {readonly workers:number,readonly running:number,readonly waiting:number,readonly done:number,readonly failed:number,readonly cancelled:number,readonly replaced:number}
/** Input and output of each job by its name. */
export type Jobs={[name:string]:{input:unknown,output:unknown}}
export interface JobQueue<J extends Jobs> {
  run<K extends keyof J&string>(name:K,input:J[K]['input'],options?:RunOptions):Promise<J[K]['output']>
  readonly stats:JobStats
  /** Ends all workers. Everything unfinished is refused. May be called twice. */
  dispose():void
}
export class JobError extends Error { override readonly name='JobError' }

interface Task {readonly id:number,readonly name:string,readonly input:unknown,readonly transfer:readonly Transferable[],settle(result:{value:unknown}|{error:unknown}):void}
interface Slot {port:WorkerPort|undefined,task:Task|undefined,/** Nobody waits for the job that still runs here. */ stopping:ReturnType<typeof setTimeout>|undefined}

export function jobQueue<J extends Jobs>({open,workers=1,patience=100}:QueueOptions):JobQueue<J> {
  const slots:Slot[]=Array.from({length:workers},()=>({port:undefined,task:undefined,stopping:undefined})),waiting:Task[]=[]
  let last=0,done=0,failed=0,cancelled=0,replaced=0,disposed=false

  const free=(slot:Slot)=>{ clearTimeout(slot.stopping);slot.stopping=undefined;slot.task=undefined }
  function replace(slot:Slot) {
    slot.port?.close()
    slot.port=undefined
    replaced++
    free(slot)
  }
  function start(slot:Slot):WorkerPort {
    if (slot.port) return slot.port
    const port=slot.port=open()
    port.listen(data=>{
      // A replaced worker may still speak. So may a job that was answered already.
      const message=data as FromWorker
      if (slot.port!==port || !('job' in message) || slot.task?.id!==message.job) return
      const {task}=slot
      free(slot)
      task.settle('error' in message?{error:Object.assign(new JobError(`${task.name}: ${message.error.message}`),{cause:message.error})}:{value:message.value})
      next()
    })
    port.fails(why=>{
      if (slot.port!==port) return
      const {task}=slot
      replace(slot)
      // The job that ran is refused and not tried again: it may be the reason.
      task?.settle({error:new JobError(`${task.name}: the worker broke`,{cause:why})})
      next()
    })
    return port
  }
  function next() {
    for (const slot of slots) while (!disposed && !slot.task && waiting.length) {
      const task=slot.task=waiting.shift()!
      try { start(slot).post({job:task.id,name:task.name,input:task.input},task.transfer) }
      // The input cannot be sent, or no worker can start here.
      catch (error) { free(slot);task.settle({error}) }
    }
  }
  return {
    run(name,input,{signal,transfer=[]}={}) {
      return new Promise((resolve,reject)=>{
        if (disposed) return reject(new JobError('The queue is closed'))
        if (signal?.aborted) { cancelled++;return reject(signal.reason) }
        let open=true
        const task:Task={id:++last,name,input,transfer,settle(result) {
          if (!open) return
          open=false
          signal?.removeEventListener('abort',stop)
          if ('error' in result) { failed++;reject(result.error) }
          else { done++;resolve(result.value as never) }
        }}
        function stop() {
          open=false
          cancelled++
          reject(signal!.reason)
          const at=waiting.indexOf(task)
          if (at>=0) { waiting.splice(at,1);return }
          const slot=slots.find(s=>s.task===task)
          if (!slot) return
          slot.port?.post({cancel:task.id},[])
          slot.stopping=setTimeout(()=>{ if (slot.task===task) { replace(slot);next() } },patience)
        }
        signal?.addEventListener('abort',stop,{once:true})
        waiting.push(task)
        next()
      })
    },
    get stats() {
      return {workers:slots.filter(s=>s.port).length,running:slots.filter(s=>s.task).length,waiting:waiting.length,done,failed,cancelled,replaced}
    },
    dispose() {
      if (disposed) return
      disposed=true
      const left=[...slots.flatMap(s=>s.task??[]),...waiting.splice(0)]
      for (const s of slots) { s.port?.close();s.port=undefined;free(s) }
      for (const t of left) t.settle({error:new JobError('The queue was closed')})
    },
  }
}
/** A worker of the browser as a port. */
export function workerPort(worker:Worker):WorkerPort {
  return {
    post(message,transfer) { worker.postMessage(message,[...transfer]) },
    listen(f) { worker.addEventListener('message',e=>f(e.data)) },
    fails(f) {
      worker.addEventListener('error',e=>f(new Error(e.message||'The worker could not start')))
      worker.addEventListener('messageerror',()=>f(new Error('The worker sent something unreadable')))
    },
    close() { worker.terminate() },
  }
}
