// Shared data shapes for story progression. Distances are world metres:
// Y up, pavement Y=0, fountain centre at the origin and −Z toward the
// Cathedral (tasks/evidence/REF_01). Yaw matches the protagonist's
// root.rotation.y: yaw 0 faces −Z and the facing vector is (−sin yaw, 0, −cos yaw).

export const PARTS=[1,2,3,4,5] as const
export type Part=typeof PARTS[number]

export const SEALS=['fountain','arcades','cathedral'] as const
export type SealId=typeof SEALS[number]
/** hidden: not found yet. held: carried, or shielding the boss in Part 5. broken: shot in the chamber. */
export type SealState='hidden'|'held'|'broken'
export type Seals=Readonly<Record<SealId,SealState>>

export const ITEMS=['manuscript','revolver','shotgun','flashlight'] as const
export type ItemId=typeof ITEMS[number]

export type Light='sunrise'|'morning'|'afternoon'|'dusk'|'eruption'|'tunnel'|'dawn'
/** tremor and ash are normalised intensities from 0 to 1 for the FX owners to map. */
export interface Mood{readonly light:Light,readonly tremor:number,readonly ash:number}

export interface Spawn{readonly x:number,readonly y:number,readonly z:number,readonly yaw:number}
/** A spawn whose position has not been confirmed in the integrated scene stays verified: false. */
export interface Location extends Spawn{readonly verified:boolean,readonly note:string}

export type StoryEvent=
  |{readonly type:'vendor-found'}
  |{readonly type:'manuscript-received'}
  |{readonly type:'seal-taken',readonly seal:SealId}
  |{readonly type:'cathedral-exited'}
  |{readonly type:'item-taken',readonly item:'revolver'|'shotgun'}
  |{readonly type:'wave-cleared',readonly wave:1|2|3}
  |{readonly type:'crack-entered'}
  |{readonly type:'corridor-cleared',readonly corridor:number}
  |{readonly type:'chamber-entered'}
  |{readonly type:'chamber-seal-broken',readonly seal:SealId}
  |{readonly type:'boss-defeated'}
  |{readonly type:'surface-reached'}
export type StoryEventType=StoryEvent['type']

export interface ProgressState{
  readonly part:Part
  /** Canonical ITEMS order. */
  readonly inventory:readonly ItemId[]
  readonly seals:Seals
  /** Trigger keys applied since the current Part started, in application order. */
  readonly triggers:readonly string[]
  /** True once the ending has been reached. */
  readonly complete:boolean
}

export type Objective=
  |'find-vendor'|'take-manuscript'
  |'find-seals'|'solve-organ'
  |'escape-cathedral'
  |'take-revolver'|'clear-wave-1'|'clear-wave-2'|'clear-wave-3'|'enter-crack'
  |'clear-corridors'|'enter-chamber'|'break-seals'|'defeat-boss'|'reach-surface'
  |'credits'

export type Rejection=
  |'malformed'     // not a recognised story event or bad payload
  |'wrong-part'    // valid event that belongs to another Part
  |'out-of-order'  // valid in this Part but its prerequisites are missing
  |'complete'      // the ending has been reached; start a new game

export interface Transition{readonly from:Part,readonly to:Part,readonly on:StoryEventType}

export type CheckpointWrite='saved'|'unavailable'|'skipped'

export type Outcome=
  |{readonly status:'applied',readonly event:StoryEvent,readonly key:string,readonly state:ProgressState,readonly transition:Transition|null}
  |{readonly status:'duplicate',readonly event:StoryEvent,readonly key:string,readonly state:ProgressState}
  |{readonly status:'rejected',readonly reason:Rejection,readonly state:ProgressState}

export type LoadStatus='restored'|'empty'|'corrupt'|'unsupported'|'unavailable'
export interface LoadResult{readonly status:LoadStatus,readonly state:ProgressState,readonly detail?:string}

/** The subset of the Web Storage API the module uses. */
export interface StorageLike{
  getItem(key:string):string|null
  setItem(key:string,value:string):void
  removeItem(key:string):void
}
