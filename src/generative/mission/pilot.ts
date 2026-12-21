import type {Pack} from '../contracts'

type StoragePort=Pick<Storage,'getItem'|'setItem'>

/** Keep one ledger per host session. If persistence fails, the current
 * session remains authoritative even when the shop is unloaded. */
export function pilotLedger(storage?:StoragePort){
  const memory=new Map<string,string>()
  return {
    read(key:string){
      if(memory.has(key))return memory.get(key)
      try{return storage?.getItem(key)}catch{return null}
    },
    write(key:string,value:string){
      memory.set(key,value)
      try{storage?.setItem(key,value)}catch{/* Session only. */}
    }
  }
}

export type PilotEvent=
  | {type:'enter'|'leave',zone:string}
  | {type:'interact',actor:string}
  | {type:'dialogueComplete'|'skip'|'cancel',dialogue:string,attempt:symbol}

type Presentation={actor:string,shot:string,dialogue:string,attempt:symbol}
type Present=(request:Readonly<Presentation>)=>()=>void

/** Consume a GEN_03 validated pack. The mission graph and reward are fixed
 * fields, independent of scenario cosmetics. Only the host may present a
 * shot and dialogue. Its undo releases both on every exit. */
export function pilotObjective(pack:Pack,ledger:ReturnType<typeof pilotLedger>,present:Present){
  const missions=pack.records.filter(r=>r.kind==='mission')
  const m=missions[0]
  if(missions.length!==1||!m||m.objectiveType!=='INTERACT'||m.weatherOverride!==null||
      m.unlockReward.kind!=='flag'||!pack.requiredCapabilities.includes(m.objectiveType))
    throw Error('Expected one pilot interaction with inherited weather')
  const steps=new Map(m.steps.map(s=>[s.id,s]))
  const enter=steps.get(m.start)
  if(!enter||!('on' in enter)||enter.on!=='enter'||enter.target!==m.triggerZone)
    throw Error('Invalid pilot entry')
  const meet=steps.get(enter.next)
  if(!meet||!('on' in meet)||meet.on!=='interact')throw Error('Invalid pilot interaction')
  const listen=steps.get(meet.next)
  if(!listen||!('on' in listen)||listen.on!=='dialogueComplete'||listen.target!==meet.dialogue)
    throw Error('Invalid pilot dialogue')
  const done=steps.get(listen.next)
  if(!done||!('finish' in done)||done.finish!==true||steps.size!==4||m.steps.length!==4)
    throw Error('Invalid pilot exit')

  const zone=m.triggerZone,actor=meet.target,dialogue=meet.dialogue,shot=meet.shot
  const flag=m.unlockReward.id,objective=m.objectiveType,weather=m.weatherOverride
  const key='sector-zone/pilot/v1/'+[pack.cityId,pack.id,pack.contentVersion,m.id].map(encodeURIComponent).join('/')
  const stamp=(step:string)=>JSON.stringify([step,actor,zone,dialogue,step===done.id?flag:null])
  const saved=ledger.read(key)
  const approach=enter.id,ready=meet.id,talking=listen.id,finished=done.id
  const terminal=stamp(finished)
  let step=saved===terminal?finished:saved===stamp(ready)?ready:approach
  // Never infer physical presence from a checkpoint.
  let inside=false,disposed=false,busy=false
  let active:{attempt:symbol,release:()=>void}|undefined
  function state(){
    return {step,zone,actor,inside,objective,weather,
      reward:step===finished?flag:null,attempt:active?.attempt}
  }
  function checkpoint(next:string){
    step=next
    ledger.write(key,stamp(step))
  }
  function stop(){
    const previous=active
    active=undefined
    previous?.release()
  }
  function dispatch(event:PilotEvent):boolean {
    if(disposed||busy||step===finished)return false
    busy=true
    try{
      // A replacement scene may have finished while this ticket was pending.
      if(ledger.read(key)===terminal){
        step=finished
        inside=false
        stop()
        return false
      }
      switch(event.type){
        case 'enter':
          if(event.zone!==zone||inside)return false
          inside=true
          checkpoint(ready)
          return true
        case 'leave':
          if(event.zone!==zone||!inside)return false
          inside=false
          checkpoint(approach)
          stop()
          return true
        case 'interact':{
          if(step!==ready||!inside||event.actor!==actor)return false
          const attempt=Symbol(dialogue)
          const release=present({actor,shot,dialogue,attempt})
          if(disposed){release();return false}
          active={attempt,release}
          step=talking
          return true
        }
        case 'cancel':
        case 'dialogueComplete':
        case 'skip':
          if(step!==talking||!active||event.attempt!==active.attempt||event.dialogue!==dialogue)return false
          if(event.type!=='cancel')inside=false
          checkpoint(event.type==='cancel'?ready:finished)
          stop()
          return true
        default:return false
      }
    }finally{busy=false}
  }
  function dispose(){
    disposed=true
    inside=false
    if(step===talking)step=ready
    stop()
  }
  return {state,dispatch,dispose}
}
