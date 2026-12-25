// ENG_02, ENG_08. The ground of La Marina and of the streets around Bolívar, cut in a worker while the city loads.
import type {AvenueCut,AvenuePaint} from '../chili/avenue'
import {jobQueue,workerPort} from '../engine/jobs/queue'
import type {Cut} from './ground'
import file from './ground.worker?worker&url'

type Jobs={ground:{input:undefined,output:Cut},avenue:{input:AvenuePaint,output:AvenueCut}}
/** What the page asks for first comes first. Undefined when no worker can do it. Then the page cuts the ground itself. */
export function cutBeside(paint:AvenuePaint){
  const queue=jobQueue<Jobs>({open(){
    return workerPort(new Worker(new URL(file,import.meta.url),{type:'module'}))
  }})
  const ask=<T>(job:Promise<T>)=>job.catch((error:unknown)=>{console.warn('Suelo en un worker',error);return undefined})
  const avenue=ask(queue.run('avenue',{road:tint(paint.road),walk:tint(paint.walk),grass:tint(paint.grass),line:tint(paint.line),edge:tint(paint.edge)}))
  const ground=ask(queue.run('ground',undefined))
  void Promise.all([avenue,ground]).finally(()=>queue.dispose())
  return {avenue,ground}
}
const tint=({r,g,b}:AvenuePaint['road'])=>({r,g,b})
