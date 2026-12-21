import { PARTS, SEALS, type Location, type Mood, type Part, type SealId } from './types'

export interface ProgressionConfig{
  /** Start-of-Part spawn for each Part. */
  readonly spawns:Readonly<Record<Part,Location>>
  /** Part 2 lights darken with each seal held: index 0, 1 and 2 seals. The third seal starts Part 3. */
  readonly moods:Readonly<{1:Mood,2:readonly [Mood,Mood,Mood],3:Mood,4:Mood,5:Mood,ending:Mood}>
  /** Seals that must be held before each Part 2 seal can be taken. */
  readonly sealPrerequisites:Readonly<Record<SealId,readonly SealId[]>>
  /** Number of corridor fights before the Part 5 chamber, 2 or 3. */
  readonly corridors:2|3
  /** localStorage key for the checkpoint. */
  readonly storageKey:string
}

// Provisional spawns derived from tasks/evidence/REF_01/plan.json frontages and
// the CORE_03 collision layout. None has been confirmed in the integrated
// story scene, so each stays configurable and verified: false.
export const DEFAULT_SPAWNS:Readonly<Record<Part,Location>>=Object.freeze({
  1:Object.freeze({x:0,y:.055,z:35,yaw:-.06,verified:false,
    note:'CORE_03 spawn on southern footway 967346769, facing the main door. STORY_01 sets the opening shot.'}),
  2:Object.freeze({x:7.1,y:.101,z:59.15,yaw:.12,verified:false,
    note:'Vendor placeholder under the Municipal portal at gallery local (0, −2.5), facing the fountain. STORY_01 places the vendor.'}),
  // ENV_42 raised the Cathedral platform to 1.02 m: nave floor 1.45, atrium 1.13.
  3:Object.freeze({x:-19.68,y:1.45,z:-84.97,yaw:-2.03,verified:false,
    note:'Nave aisle at Cathedral local (−26, −12) near the organ, facing the main door. STORY_05 places the seal mark.'}),
  4:Object.freeze({x:5.84,y:1.13,z:-66.3,yaw:3.05,verified:false,
    note:'Cathedral atrium at local (0, 6) outside the main door, facing the fountain. PLAY_04 sets the revolver pickup.'}),
  5:Object.freeze({x:6,y:-8,z:-100,yaw:0,verified:false,
    note:'Fictional tunnel placeholder below the Cathedral. Replace when ENV_09 builds the tunnels.'}),
})

// Normalised presentation defaults for FX owners. They are not photographic decisions.
export const DEFAULT_MOODS:ProgressionConfig['moods']=Object.freeze({
  1:Object.freeze({light:'sunrise',tremor:0,ash:0}),
  2:Object.freeze([
    Object.freeze({light:'morning',tremor:.1,ash:0}),
    Object.freeze({light:'afternoon',tremor:.2,ash:0}),
    Object.freeze({light:'dusk',tremor:.35,ash:0}),
  ] as const),
  3:Object.freeze({light:'eruption',tremor:1,ash:.6}),
  4:Object.freeze({light:'eruption',tremor:.3,ash:1}),
  5:Object.freeze({light:'tunnel',tremor:.5,ash:0}),
  ending:Object.freeze({light:'dawn',tremor:0,ash:.2}),
} as const)

export const DEFAULT_CONFIG:ProgressionConfig=Object.freeze({
  spawns:DEFAULT_SPAWNS,
  moods:DEFAULT_MOODS,
  // The organ clue needs dusk, which arrives with the second seal (STORY_02).
  sealPrerequisites:Object.freeze({fountain:Object.freeze([]),arcades:Object.freeze([]),cathedral:Object.freeze(['fountain','arcades'] as const)}),
  corridors:3,
  storageKey:'sector-zone-arequipa/progression',
})

/**
 * Field facts that puzzle owners must take from REF_02 and REF_03. Progression
 * never checks a puzzle answer: STORY modules validate solutions and send seal-taken.
 */
export const PENDING_FACTS=Object.freeze({
  trumpetBearing:Object.freeze({value:null,unit:'degrees true',source:'REF_02'}),
  arcadeCount:Object.freeze({value:null,unit:'ground-floor openings facing the plaza',source:'REF_03'}),
})

export type ConfigOverrides={
  readonly spawns?:Partial<Record<Part,Location>>
  readonly moods?:Partial<ProgressionConfig['moods']>
  readonly sealPrerequisites?:Partial<Record<SealId,readonly SealId[]>>
  readonly corridors?:2|3
  readonly storageKey?:string
}

const finite=(v:unknown)=>typeof v==='number' && Number.isFinite(v)
function checkMood(m:Mood,where:string){
  const lights=['sunrise','morning','afternoon','dusk','eruption','tunnel','dawn']
  if(!m || !lights.includes(m.light) || !finite(m.tremor) || !finite(m.ash) || m.tremor<0 || m.tremor>1 || m.ash<0 || m.ash>1)
    throw new TypeError('Invalid mood for '+where)
}

/** Merge overrides into the defaults and validate. Throws TypeError on a programming error. */
export function createConfig(overrides:ConfigOverrides={}):ProgressionConfig{
  const spawns={...DEFAULT_SPAWNS,...overrides.spawns} as Record<Part,Location>
  for(const part of PARTS){
    const s=spawns[part]
    if(!s || ![s.x,s.y,s.z,s.yaw].every(finite) || typeof s.verified!=='boolean' || typeof s.note!=='string')
      throw new TypeError('Invalid spawn for Part '+part)
    spawns[part]=Object.freeze({...s})
  }
  const moods={...DEFAULT_MOODS,...overrides.moods}
  for(const key of [1,3,4,5,'ending'] as const)checkMood(moods[key],String(key))
  if(!Array.isArray(moods[2]) || moods[2].length!==3)throw new TypeError('Part 2 needs three moods')
  moods[2].forEach((m,i)=>checkMood(m,'Part 2 with '+i+' seals'))
  const prerequisites={...DEFAULT_CONFIG.sealPrerequisites,...overrides.sealPrerequisites}
  for(const seal of SEALS){
    const list=prerequisites[seal]
    if(!Array.isArray(list) || list.some(s=>!SEALS.includes(s) || s===seal))throw new TypeError('Invalid prerequisites for '+seal)
  }
  // Reject cycles so that every seal remains reachable.
  const reachable=new Set<SealId>()
  for(let changed=true;changed;){
    changed=false
    for(const seal of SEALS)if(!reachable.has(seal) && prerequisites[seal].every(s=>reachable.has(s))){reachable.add(seal);changed=true}
  }
  if(reachable.size!==SEALS.length)throw new TypeError('Seal prerequisites contain a cycle')
  const corridors=overrides.corridors??DEFAULT_CONFIG.corridors
  if(corridors!==2 && corridors!==3)throw new TypeError('corridors must be 2 or 3')
  const storageKey=overrides.storageKey??DEFAULT_CONFIG.storageKey
  if(typeof storageKey!=='string' || !storageKey)throw new TypeError('storageKey must be a non-empty string')
  return Object.freeze({
    spawns:Object.freeze(spawns),
    moods:Object.freeze({...moods,2:Object.freeze([...moods[2]]) as unknown as readonly [Mood,Mood,Mood]}),
    sealPrerequisites:Object.freeze(Object.fromEntries(SEALS.map(s=>[s,Object.freeze([...prerequisites[s]])])) as Record<SealId,readonly SealId[]>),
    corridors,storageKey,
  })
}

/** Locations that still need confirmation in the integrated scene. */
export function unverifiedLocations(config:ProgressionConfig=DEFAULT_CONFIG):Part[]{
  return PARTS.filter(part=>!config.spawns[part].verified)
}
