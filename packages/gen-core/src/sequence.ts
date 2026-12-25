// Moving through stages on named events: choices, things to collect, bounded
// second tries, and a state that can be saved. What an event means is up to
// the caller. Nothing here knows of people, words or places.
import {fail,pointer} from './document.ts'

export interface Stage {
  readonly id:string
  /** Any one of these ends the stage. */
  readonly events:readonly string[]
  /** With targets, the event must come once for each of them, in any order. */
  readonly targets?:readonly string[]
  /** Where an event leads: a later stage, or null for the end. Without an entry it is the next stage of the list. */
  readonly next?:{readonly [event:string]:string|null}
  /** This event leads back to an earlier stage, at most `max` times. */
  readonly retry?:{readonly event:string,readonly to:string,readonly max:number}
}

/** Everything needed to go on later. Plain JSON. */
export interface Progress {
  /** The stage in hand, or null at the end. */
  readonly at:string|null
  /** The stages behind it, in the order they were passed, each with the event that ended it. */
  readonly done:readonly {readonly id:string,readonly event:string}[]
  readonly targets:readonly string[]
  readonly retries:{readonly [stage:string]:number}
}
/** ignored: nothing changed. part: one more target. back: a retry. next: another stage. end: finished. */
export type Outcome='ignored'|'part'|'back'|'next'|'end'

const follow=(stages:readonly Stage[],i:number,event:string):string|null=>{
  const to=stages[i]!.next
  return to && Object.hasOwn(to,event) ? to[event]! : stages[i+1]?.id??null
}

/** Refuses stages that cannot be reached, lead backwards or retry something that may never have happened. */
export function checkStages(stages:readonly Stage[],at='') {
  const place=new Map<string,number>()
  if (!stages.length) fail('stages',at,'Expected at least one stage')
  stages.forEach((s,i)=>{
    if (place.has(s.id)) fail('duplicate',at+pointer(i,'id'),'ID already declared')
    place.set(s.id,i)
    if (!s.events.length || new Set(s.events).size!==s.events.length) fail('stages',at+pointer(i,'events'),'Expected different events')
    if (s.targets && (!s.targets.length || new Set(s.targets).size!==s.targets.length)) fail('stages',at+pointer(i,'targets'),'Expected different targets')
  })
  /** Stages that can be reached without passing `closed`. */
  const reach=(closed?:number)=>{
    const seen=new Set<number>(),open=[0]
    while (open.length) {
      const i=open.pop()!
      if (seen.has(i) || i===closed) continue
      seen.add(i)
      for (const e of stages[i]!.events) {
        const to=follow(stages,i,e)
        if (to!==null) open.push(place.get(to)!)
      }
    }
    return seen
  }
  stages.forEach((s,i)=>{
    for (const [event,to] of Object.entries(s.next??{})) {
      const where=at+pointer(i,'next',event)
      if (!s.events.includes(event)) fail('stages',where,'Not an event of this stage')
      if (to===null) continue
      if (!place.has(to)) fail('missing',where,'Unknown stage')
      if (place.get(to)!<=i) fail('cycle',where,'Only a retry may lead back')
    }
    const r=s.retry
    if (!r) return
    const where=at+pointer(i,'retry')
    if (s.events.includes(r.event)) fail('stages',where+'/event','Also ends the stage')
    if (!place.has(r.to)) fail('missing',where+'/to','Unknown stage')
    if (!Number.isInteger(r.max) || r.max<1) fail('range',where+'/max','Expected a whole number from 1')
  })
  const all=reach()
  stages.forEach((s,i)=>{
    if (!all.has(i)) fail('unreachable',at+pointer(i,'id'),'Unreachable stage')
    if (s.retry && s.retry.to!==s.id && reach(place.get(s.retry.to)!).has(i)) fail('stages',at+pointer(i,'retry','to'),'A stage the way here may leave out')
    if (s.retry && place.get(s.retry.to)!>i) fail('cycle',at+pointer(i,'retry','to'),'A retry leads back')
  })
}

export const begin=(stages:readonly Stage[]):Progress=>({at:stages[0]!.id,done:[],targets:[],retries:{}})

/** One event. Returns the new state and what happened; the old state stays as it was. */
export function advance(stages:readonly Stage[],from:Progress,event:string,target?:string):readonly [Progress,Outcome] {
  const i=stages.findIndex(s=>s.id===from.at),s=stages[i]
  if (!s) return [from,'ignored']
  const r=s.retry
  if (r && event===r.event) {
    const used=from.retries[s.id]??0
    if (used>=r.max) return [from,'ignored']
    const back=from.done.findIndex(d=>d.id===r.to)
    return [{at:r.to,done:back<0?from.done:from.done.slice(0,back),targets:[],retries:{...from.retries,[s.id]:used+1}},'back']
  }
  if (!s.events.includes(event)) return [from,'ignored']
  if (s.targets) {
    if (target===undefined || !s.targets.includes(target) || from.targets.includes(target)) return [from,'ignored']
    const targets=[...from.targets,target]
    if (targets.length<s.targets.length) return [{...from,targets},'part']
  }
  const at=follow(stages,i,event)
  return [{at,done:[...from.done,{id:s.id,event}],targets:[],retries:from.retries},at===null?'end':'next']
}

/** Checks a saved state against the stages by walking it again. Throws when they no longer fit. */
export function resume(stages:readonly Stage[],saved:Progress):Progress {
  let i:number|null=0
  const wrong=(at:string):never=>fail('saved',at,'The saved state does not fit these stages')
  if (!saved || !Array.isArray(saved.done) || !Array.isArray(saved.targets) || !saved.retries || typeof saved.retries!=='object') wrong('')
  saved.done.forEach((d,k)=>{
    if (i===null || stages[i]!.id!==d?.id || !stages[i]!.events.includes(d.event)) wrong(pointer('done',k))
    const to=follow(stages,i!,d.event)
    i=to===null?null:stages.findIndex(s=>s.id===to)
  })
  const s=i===null?undefined:stages[i]
  if ((s?.id??null)!==saved.at) wrong('/at')
  if (new Set(saved.targets).size!==saved.targets.length || saved.targets.length>=(s?.targets?.length??1) || !saved.targets.every(t=>s!.targets!.includes(t))) wrong('/targets')
  for (const [id,n] of Object.entries(saved.retries)) {
    const max=stages.find(s=>s.id===id)?.retry?.max
    if (max===undefined || !Number.isInteger(n) || n<0 || n>max) wrong(pointer('retries',id))
  }
  return {at:saved.at,done:saved.done.map(({id,event})=>({id,event})),targets:[...saved.targets],retries:{...saved.retries}}
}
