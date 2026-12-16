import { createConfig, type ConfigOverrides, type ProgressionConfig } from './config'
import { apply, isPart, moodOf, objectiveOf, spawnOf, startOf } from './machine'
import { checkpointStore, type StorageSource } from './storage'
import type { CheckpointWrite, LoadResult, Mood, Objective, Outcome, Part, ProgressState, Spawn } from './types'

export type DispatchResult=
  |(Outcome & {readonly checkpoint:CheckpointWrite})
  |{readonly status:'queued',readonly input:unknown}

export type Change=
  |{readonly kind:'event',readonly outcome:Extract<Outcome,{status:'applied'}>,readonly checkpoint:CheckpointWrite}
  |{readonly kind:'new-game'|'retry'|'jump',readonly state:ProgressState,readonly checkpoint:CheckpointWrite}

export type Listener=(change:Change,progression:Progression)=>void

export interface ProgressionOptions{
  readonly config?:ConfigOverrides
  /** Web Storage, a factory, or null for memory only. Defaults to globalThis.localStorage. */
  readonly storage?:StorageSource
  /** Receives listener exceptions. Defaults to rethrowing them asynchronously. */
  readonly onError?:(error:unknown)=>void
}

export interface Progression{
  readonly config:ProgressionConfig
  /** How the session started: restored, empty, corrupt, unsupported or unavailable. */
  readonly loaded:LoadResult
  readonly state:ProgressState
  readonly part:Part
  readonly objective:Objective
  readonly mood:Mood
  /** Start-of-Part spawn for the current Part. */
  readonly spawn:Spawn
  /** False after the most recent storage operation failed. */
  readonly storageAvailable:boolean
  dispatch(event:unknown):DispatchResult
  /** Clear the checkpoint and return to the start of Part 1. */
  newGame():ProgressState
  /** Return to the start of the current Part, as after a reload or a defeat. */
  retry():ProgressState
  /** Debug jump to the start of any Part. Saves that Part's checkpoint. */
  jumpTo(part:Part):ProgressState
  subscribe(listener:Listener):()=>void
}

/**
 * Create a progression session. Loading never writes: a corrupt or
 * unsupported checkpoint stays in storage until the next Part starts or
 * newGame() runs, so a newer build's save is not destroyed by reading it.
 */
export function createProgression(options:ProgressionOptions={}):Progression{
  const config=createConfig(options.config)
  const store=checkpointStore(config.storageKey,options.storage)
  const loaded=store.load()
  const report=options.onError??((error:unknown)=>queueMicrotask(()=>{throw error}))
  const listeners:Listener[]=[]
  const queue:unknown[]=[]
  let state=loaded.state,busy=false

  function notify(change:Change){
    for(const listener of [...listeners]){
      try{listener(change,api)}catch(error){report(error)}
    }
  }
  function run(input:unknown):Exclude<DispatchResult,{status:'queued'}>{
    const outcome=apply(state,input,config)
    if(outcome.status!=='applied')return {...outcome,checkpoint:'skipped'}
    state=outcome.state
    const checkpoint:CheckpointWrite=outcome.transition?store.save(state.part):'skipped'
    notify({kind:'event',outcome,checkpoint})
    return {...outcome,checkpoint}
  }
  // Events sent by listeners wait until the current notification finishes,
  // so every listener sees changes in the order they were applied.
  function drain(){
    while(queue.length)run(queue.shift())
  }
  function reset(kind:'new-game'|'retry'|'jump',part:Part,write:()=>CheckpointWrite){
    if(busy)throw new Error('Cannot '+kind+' while listeners are running')
    busy=true
    try{
      state=startOf(part)
      notify({kind,state,checkpoint:write()})
      drain()
    }finally{busy=false}
    return state
  }

  const api:Progression={
    config,loaded,
    get state(){return state},
    get part(){return state.part},
    get objective(){return objectiveOf(state,config)},
    get mood(){return moodOf(state,config)},
    get spawn(){return spawnOf(state.part,config)},
    get storageAvailable(){return store.available},
    dispatch(event){
      if(busy){queue.push(event);return Object.freeze({status:'queued',input:event})}
      busy=true
      try{
        const result=run(event)
        drain()
        return result
      }finally{busy=false;queue.length=0}
    },
    newGame:()=>reset('new-game',1,()=>store.clear()),
    retry:()=>reset('retry',state.part,()=>'skipped'),
    jumpTo(part){
      if(!isPart(part))throw new RangeError('Unknown Part '+String(part))
      return reset('jump',part,()=>store.save(part))
    },
    subscribe(listener){
      listeners.push(listener)
      return ()=>{const i=listeners.indexOf(listener);if(i>=0)listeners.splice(i,1)}
    },
  }
  return api
}
