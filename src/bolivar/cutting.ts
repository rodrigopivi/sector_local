// ENG_02. The ground of the streets around Bolívar, cut in a worker while the city loads.
import {jobQueue,workerPort} from '../engine/jobs/queue'
import type {Cut} from './ground'
import file from './ground.worker?worker&url'

/** Undefined when no worker can do it. Then the page cuts the ground itself. */
export async function cutBeside():Promise<Cut|undefined>{
  const queue=jobQueue<{ground:{input:undefined,output:Cut}}>({open(){
    const url=new URL(file,import.meta.url)
    for(const [k,v] of new URLSearchParams(location.search))url.searchParams.set(k,v)
    return workerPort(new Worker(url,{type:'module'}))
  }})
  try{return await queue.run('ground',undefined)}
  catch(error){console.warn('Suelo en un worker',error);return undefined}
  finally{queue.dispose()}
}
