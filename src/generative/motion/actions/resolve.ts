import {stream,type Stream} from '../../identity.ts'
import {PackError,parseDocument} from '../../validate.ts'

// GEN_42 semantic actions. Pure data: no three.js, DOM, clock or global random
// state. A motion document names actors, actions, styles and anchors. This file
// checks it against a resolved scene and returns frozen requests.
//
// Code owns what an action means (ACTIONS). Data chooses among clips and sets
// how strongly and how fast they play. Which clip a request gets depends only
// on its own stream, so adding, removing or reordering requests changes no
// other choice, and no choice can reach a resident's body, face or idle seeds.

export const MOTION_VERSION=1
/** The skeleton src/pedestrians.ts builds for every resident. */
export const RESIDENT_RIG=Object.freeze({id:'resident.mh14',rigMapVersion:1})
export const MOTION_LIMITS=Object.freeze({requests:64,styles:16,clips:8,tempo:[.75,1.25],gain:[.5,1]} as const)

/**
 * Root policy a clip must have, whether an anchor is needed, which motion the
 * resident already has to fall back on, and whether style may set the tempo.
 * Navigation sets the pace of a walk and the heading of a turn.
 */
export const ACTIONS=Object.freeze({
  walk:{root:'distance',anchor:'optional',procedural:'stand',tempo:false},
  turn:{root:'yaw',anchor:'required',procedural:'attend',tempo:false},
  greet:{root:'fixed',anchor:'optional',procedural:'gesture',tempo:true},
} as const)
export type Action=keyof typeof ACTIONS

type Range=readonly [number,number]
interface Delivery {readonly clips:ReadonlyMap<string,number>,readonly tempo:Range,readonly gain:Range}
interface Ask {readonly id:string,readonly actor:string,readonly action:Action,readonly style:string,readonly anchor:string|null}
export interface MotionDocument {
  readonly packId:string
  readonly contentVersion:number
  readonly library:{readonly id:string,readonly version:number}
  readonly styles:ReadonlyMap<string,ReadonlyMap<Action,Delivery>>
  readonly requests:readonly Ask[]
}
/** A named point on the ground, in world metres. */
export interface Anchor {readonly id:string,readonly x:number,readonly y:number,readonly z:number}
/** What a motion document may name: the pack it is for, its records and its anchors. */
export interface MotionScene {
  readonly packId:string
  readonly contentVersion:number
  readonly generatorVersion:number
  readonly seed:number
  readonly anchors:readonly Anchor[]
  readonly records:readonly {readonly id:string,readonly kind:string,readonly seed?:number}[]
}
export interface MotionRequest {
  readonly id:string
  readonly actor:string
  readonly action:Action
  readonly style:string
  readonly anchor:Anchor|null
  readonly clip:string
  /** Playback rate. Always 1 where navigation sets the pace. */
  readonly tempo:number
  /** Share of the clip's trunk and arm motion, 0 to 1. */
  readonly gain:number
  /** Motion used when the clip is unavailable. */
  readonly procedural:typeof ACTIONS[Action]['procedural']
}

const ID=/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/
const fail=(code:string,at:string,detail:string):never=>{throw new PackError(code,at,detail)}
function object(v:unknown,at:string,keys?:readonly string[]):Record<string,unknown> {
  if(!v || typeof v!=='object' || Array.isArray(v))return fail('type',at,'Expected an object')
  if(keys)for(const k of Object.keys(v))if(!keys.includes(k))fail('unknown',at+'/'+k,'Unknown field')
  return v as Record<string,unknown>
}
// Request IDs name a random stream, whose feature text is limited to 64.
const name=(v:unknown,at:string,most=64)=>typeof v==='string' && v.length<=most && ID.test(v)?v:fail('id',at,`Expected a lower-case ID of up to ${most} characters`)
const action=(v:unknown,at:string)=>typeof v==='string' && Object.hasOwn(ACTIONS,v)?v as Action:fail('action',at,'Unsupported action. Expected '+Object.keys(ACTIONS).join(', '))
function version(v:unknown,want:number,at:string) {
  if(v!==want)fail('version',at,`Expected version ${want}`)
}
function range(v:unknown,at:string,[low,high]:Range):Range {
  if(v===undefined)return [1,1]
  if(!Array.isArray(v) || v.length!==2 || !v.every(Number.isFinite) || v[0]<low || v[1]>high || v[0]>v[1])
    return fail('style',at,`Expected a low and a high value from ${low} to ${high}`)
  return Object.freeze([v[0],v[1]] as const)
}

function delivery(v:unknown,act:Action,at:string):Delivery {
  const d=object(v,at,['clips','tempo','gain'])
  const clips=Object.entries(object(d.clips,at+'/clips'))
  if(!clips.length || clips.length>MOTION_LIMITS.clips)fail('limit',at+'/clips',`Expected 1 to ${MOTION_LIMITS.clips} clips`)
  for(const [id,weight] of clips){
    name(id,at+'/clips/'+id)
    if(typeof weight!=='number' || !(weight>0 && weight<=100))fail('style',at+'/clips/'+id,'Expected a weight above 0, up to 100')
  }
  if(d.tempo!==undefined && !ACTIONS[act].tempo)fail('style',at+'/tempo','Navigation sets the pace of a '+act)
  // Sorted, so that key order in the file cannot change a choice.
  return Object.freeze({clips:new Map((clips as [string,number][]).sort(([a],[b])=>a<b?-1:1)),
    tempo:range(d.tempo,at+'/tempo',MOTION_LIMITS.tempo),gain:range(d.gain,at+'/gain',MOTION_LIMITS.gain)})
}

/** Parse and check a motion document on its own. */
export function readMotion(text:string):MotionDocument {
  const m=object(parseDocument(text),'',['motionVersion','packId','contentVersion','rig','library','styles','requests'])
  version(m.motionVersion,MOTION_VERSION,'/motionVersion')
  const rig=object(m.rig,'/rig',['id','rigMapVersion'])
  if(rig.id!==RESIDENT_RIG.id || rig.rigMapVersion!==RESIDENT_RIG.rigMapVersion)
    fail('rig','/rig',`Residents use ${RESIDENT_RIG.id} v${RESIDENT_RIG.rigMapVersion}`)
  const library=object(m.library,'/library',['id','version'])
  version(library.version,1,'/library/version')
  if(!Number.isInteger(m.contentVersion))fail('type','/contentVersion','Expected an integer')

  const listed=Object.entries(object(m.styles,'/styles'))
  if(!listed.length || listed.length>MOTION_LIMITS.styles)fail('limit','/styles',`Expected 1 to ${MOTION_LIMITS.styles} styles`)
  const styles=new Map(listed.map(([id,v])=>{
    const at='/styles/'+name(id,'/styles/'+id)
    return [id,new Map(Object.entries(object(v,at)).map(([k,d])=>{
      const act=action(k,at+'/'+k)
      return [act,delivery(d,act,at+'/'+k)] as const
    }))] as const
  }))

  if(!Array.isArray(m.requests) || m.requests.length>MOTION_LIMITS.requests)
    return fail('limit','/requests',`Expected up to ${MOTION_LIMITS.requests} requests`)
  const seen=new Set<string>()
  const requests=m.requests.map((v:unknown,i:number):Ask=>{
    const at='/requests/'+i,r=object(v,at,['id','actor','action','style','anchor'])
    const id=name(r.id,at+'/id',56)
    if(seen.has(id))fail('duplicate',at+'/id','Duplicate request '+id)
    seen.add(id)
    const act=action(r.action,at+'/action'),style=name(r.style,at+'/style')
    if(!styles.get(style)?.has(act))fail('style',at+'/style',styles.has(style)?`Style ${style} has no ${act}`:'Unknown style '+style)
    if(r.anchor===undefined && ACTIONS[act].anchor==='required')fail('anchor',at+'/anchor',`A ${act} needs an anchor`)
    return Object.freeze({id,actor:name(r.actor,at+'/actor'),action:act,style,anchor:r.anchor===undefined?null:name(r.anchor,at+'/anchor')})
  })
  return Object.freeze({packId:name(m.packId,'/packId'),contentVersion:m.contentVersion as number,
    library:Object.freeze({id:name(library.id,'/library/id'),version:1}),styles,requests:Object.freeze(requests)})
}

function weighted(clips:ReadonlyMap<string,number>,random:Stream):string {
  let left=random.float()*[...clips.values()].reduce((a,b)=>a+b,0),last=''
  for(const [id,weight] of clips){
    last=id
    left-=weight
    if(left<0)break
  }
  return last
}

/** Resolve every request against the scene. Sorted by ID. */
export function resolveMotion(doc:MotionDocument,scene:MotionScene):readonly MotionRequest[] {
  if(doc.packId!==scene.packId)fail('version','/packId',`Motion for ${doc.packId} cannot drive ${scene.packId}`)
  if(doc.contentVersion!==scene.contentVersion)fail('version','/contentVersion',`Motion is for revision ${doc.contentVersion}, pack is ${scene.contentVersion}`)
  return Object.freeze(doc.requests.map((r,i):MotionRequest=>{
    const at='/requests/'+i
    const actor=scene.records.find(x=>x.id===r.actor)
    if(!actor)return fail('missing',at+'/actor','Unknown actor '+r.actor)
    if(actor.kind!=='resident')fail('kind',at+'/actor','Only residents have motion')
    const anchor=r.anchor===null?null:scene.anchors.find(a=>a.id===r.anchor)??fail('missing',at+'/anchor','Unknown anchor '+r.anchor)
    const d=doc.styles.get(r.style)!.get(r.action)!
    const random=stream({generatorVersion:scene.generatorVersion,worldSeed:scene.seed,packId:scene.packId,
      recordId:r.actor,feature:'motion.'+r.id,seed:actor.seed})
    // Always three draws in this order, so editing one range leaves the others alone.
    const clip=weighted(d.clips,random),tempo=random.range(...d.tempo),gain=random.range(...d.gain)
    return Object.freeze({id:r.id,actor:r.actor,action:r.action,style:r.style,anchor,clip,tempo,gain,procedural:ACTIONS[r.action].procedural})
  }).sort((a,b)=>a.id<b.id?-1:1))
}
