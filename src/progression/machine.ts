import { DEFAULT_CONFIG, type ProgressionConfig } from './config'
import {
  ITEMS, PARTS, SEALS,
  type ItemId, type Mood, type Objective, type Outcome, type Part, type ProgressState,
  type Rejection, type SealId, type SealState, type Seals, type Spawn, type StoryEvent,
  type StoryEventType, type Transition,
} from './types'

/** The only ways to leave a Part. Each lands on the next Part's start fixture. */
export const TRANSITIONS:readonly Transition[]=Object.freeze([
  Object.freeze({from:1,to:2,on:'manuscript-received'}),
  Object.freeze({from:2,to:3,on:'seal-taken'}),       // the third seal only
  Object.freeze({from:3,to:4,on:'cathedral-exited'}),
  Object.freeze({from:4,to:5,on:'crack-entered'}),
] as const)

/** The Part in which each event is valid. */
export const EVENT_PART:Readonly<Record<StoryEventType,Part>>=Object.freeze({
  'vendor-found':1,'manuscript-received':1,
  'seal-taken':2,
  'cathedral-exited':3,
  'item-taken':4,'wave-cleared':4,'crack-entered':4,
  'corridor-cleared':5,'chamber-entered':5,'chamber-seal-broken':5,'boss-defeated':5,'surface-reached':5,
})

const seals=(state:SealState):Seals=>Object.freeze({fountain:state,arcades:state,cathedral:state})
const items=(list:readonly ItemId[])=>Object.freeze(ITEMS.filter(i=>list.includes(i)))
function freeze(s:ProgressState):ProgressState{
  return Object.freeze({part:s.part,inventory:items(s.inventory),seals:Object.freeze({...s.seals}),triggers:Object.freeze([...s.triggers]),complete:s.complete})
}

const FIXTURES:Readonly<Record<Part,ProgressState>>=Object.freeze({
  1:freeze({part:1,inventory:[],seals:seals('hidden'),triggers:[],complete:false}),
  2:freeze({part:2,inventory:['manuscript'],seals:seals('hidden'),triggers:[],complete:false}),
  3:freeze({part:3,inventory:['manuscript'],seals:seals('held'),triggers:[],complete:false}),
  4:freeze({part:4,inventory:['manuscript'],seals:seals('held'),triggers:[],complete:false}),
  // Every route into Part 5 starts equipped, whether or not the shotgun was picked up.
  5:freeze({part:5,inventory:['manuscript','revolver','shotgun','flashlight'],seals:seals('held'),triggers:[],complete:false}),
})

export const isPart=(v:unknown):v is Part=>PARTS.includes(v as Part)

/** The canonical start-of-Part state. Checkpoints restore exactly this. */
export function startOf(part:Part):ProgressState{
  if(!isPart(part))throw new RangeError('Unknown Part '+String(part))
  return FIXTURES[part]
}

const plain=(v:unknown):v is Record<string,unknown>=>
  typeof v==='object' && v!==null && Object.getPrototypeOf(v)===Object.prototype
const PAYLOAD:Readonly<Record<StoryEventType,readonly string[]>>={
  'vendor-found':[],'manuscript-received':[],'seal-taken':['seal'],'cathedral-exited':[],
  'item-taken':['item'],'wave-cleared':['wave'],'crack-entered':[],'corridor-cleared':['corridor'],
  'chamber-entered':[],'chamber-seal-broken':['seal'],'boss-defeated':[],'surface-reached':[],
}

/**
 * Validate an untrusted value as a story event. Only plain objects with a known
 * type and exactly the documented payload pass, so DOM keyboard or pointer
 * events and extra fields are refused.
 */
export function parseEvent(input:unknown,config:ProgressionConfig=DEFAULT_CONFIG):StoryEvent|null{
  if(!plain(input) || typeof input.type!=='string' || !Object.hasOwn(PAYLOAD,input.type))return null
  const type=input.type as StoryEventType
  const fields=PAYLOAD[type]
  const keys=Object.keys(input)
  if(keys.length!==fields.length+1 || !fields.every(f=>keys.includes(f)))return null
  switch(type){
    case 'seal-taken':case 'chamber-seal-broken':
      return SEALS.includes(input.seal as SealId)?Object.freeze({type,seal:input.seal as SealId}):null
    case 'item-taken':
      return input.item==='revolver' || input.item==='shotgun'?Object.freeze({type,item:input.item}):null
    case 'wave-cleared':
      return input.wave===1 || input.wave===2 || input.wave===3?Object.freeze({type,wave:input.wave}):null
    case 'corridor-cleared':{
      const n=input.corridor
      return Number.isInteger(n) && (n as number)>=1 && (n as number)<=config.corridors?Object.freeze({type,corridor:n as number}):null
    }
    default:
      return Object.freeze({type}) as StoryEvent
  }
}

/** Stable trigger identity. A key applies at most once per Part attempt. */
export function eventKey(e:StoryEvent):string{
  switch(e.type){
    case 'seal-taken':case 'chamber-seal-broken':return e.type+':'+e.seal
    case 'item-taken':return e.type+':'+e.item
    case 'wave-cleared':return e.type+':'+e.wave
    case 'corridor-cleared':return e.type+':'+e.corridor
    default:return e.type
  }
}

function ready(state:ProgressState,e:StoryEvent,config:ProgressionConfig):boolean{
  const has=(key:string)=>state.triggers.includes(key)
  switch(e.type){
    case 'manuscript-received':return has('vendor-found')
    case 'seal-taken':return config.sealPrerequisites[e.seal].every(s=>state.seals[s]==='held')
    case 'item-taken':return e.item==='revolver' || has('wave-cleared:1')
    case 'wave-cleared':return state.inventory.includes('revolver') && (e.wave===1 || has('wave-cleared:'+(e.wave-1)))
    case 'crack-entered':return has('wave-cleared:3')
    case 'corridor-cleared':return e.corridor===1 || has('corridor-cleared:'+(e.corridor-1))
    case 'chamber-entered':return has('corridor-cleared:'+config.corridors)
    case 'chamber-seal-broken':return has('chamber-entered')
    case 'boss-defeated':return SEALS.every(s=>state.seals[s]==='broken')
    case 'surface-reached':return has('boss-defeated')
    default:return true
  }
}

/**
 * Apply one story event. Pure: returns a new frozen state and never mutates
 * the input. Checks run in this order: malformed, duplicate, complete,
 * wrong-part, out-of-order. Anything but 'applied' returns the same state object.
 */
export function apply(state:ProgressState,input:unknown,config:ProgressionConfig=DEFAULT_CONFIG):Outcome{
  const reject=(reason:Rejection):Outcome=>Object.freeze({status:'rejected',reason,state})
  const e=parseEvent(input,config)
  if(!e)return reject('malformed')
  const key=eventKey(e)
  if(state.triggers.includes(key))return Object.freeze({status:'duplicate',event:e,key,state})
  if(state.complete)return reject('complete')
  if(EVENT_PART[e.type]!==state.part)return reject('wrong-part')
  if(!ready(state,e,config))return reject('out-of-order')

  let next:ProgressState={...state,triggers:[...state.triggers,key]}
  if(e.type==='seal-taken')next={...next,seals:{...next.seals,[e.seal]:'held'}}
  if(e.type==='chamber-seal-broken')next={...next,seals:{...next.seals,[e.seal]:'broken'}}
  if(e.type==='item-taken')next={...next,inventory:[...next.inventory,e.item]}
  if(e.type==='surface-reached')next={...next,complete:true}

  const transition=TRANSITIONS.find(t=>t.from===state.part && t.on===e.type &&
    (e.type!=='seal-taken' || SEALS.every(s=>next.seals[s]==='held')))??null
  next=transition?startOf(transition.to):freeze(next)
  return Object.freeze({status:'applied',event:e,key,state:next,transition})
}

export function objectiveOf(state:ProgressState,config:ProgressionConfig=DEFAULT_CONFIG):Objective{
  const has=(key:string)=>state.triggers.includes(key)
  if(state.complete)return 'credits'
  switch(state.part){
    case 1:return has('vendor-found')?'take-manuscript':'find-vendor'
    case 2:return state.seals.fountain==='held' && state.seals.arcades==='held'?'solve-organ':'find-seals'
    case 3:return 'escape-cathedral'
    case 4:
      if(!state.inventory.includes('revolver'))return 'take-revolver'
      for(const wave of [1,2,3] as const)if(!has('wave-cleared:'+wave))return `clear-wave-${wave}`
      return 'enter-crack'
    case 5:
      if(!has('corridor-cleared:'+config.corridors))return 'clear-corridors'
      if(!has('chamber-entered'))return 'enter-chamber'
      if(!SEALS.every(s=>state.seals[s]==='broken'))return 'break-seals'
      return has('boss-defeated')?'reach-surface':'defeat-boss'
  }
}

export function moodOf(state:ProgressState,config:ProgressionConfig=DEFAULT_CONFIG):Mood{
  if(state.complete)return config.moods.ending
  if(state.part===2){
    const held=SEALS.filter(s=>state.seals[s]==='held').length
    return config.moods[2][Math.min(held,2)]!
  }
  return config.moods[state.part]
}

export function spawnOf(part:Part,config:ProgressionConfig=DEFAULT_CONFIG):Spawn{
  const {x,y,z,yaw}=config.spawns[startOf(part).part]
  return Object.freeze({x,y,z,yaw})
}
