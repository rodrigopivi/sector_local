// GEN_04 • Resolve a validated pack into stable, placed, parameterised records.
//
// Pure: the host supplies families, the ground sampler and any scenario
// overrides. Nothing here touches the renderer, the scene or Math.random.
// Layers apply in one order: family defaults (parent first) → the authored
// instance → allowlisted scenario overrides. An own property always wins,
// including 0, false and null; only an absent property falls through.
import type {Definition,Pack} from './contracts'
import {PackError} from './validate'
import {identity,streamSeed,type Identity} from './identity'

export type Value = null | boolean | number | string | readonly Value[] | {readonly [key:string]:Value}

/** Host-registered defaults for one kind and family, such as bicycle/step. */
export interface Family {
  readonly kind:Definition['kind']
  /** The record's family selector: family, frame or mode, or "default". */
  readonly family:string
  readonly version:number
  /** Generator version this family was written for. */
  readonly generator:number
  /** Inherit defaults, variants, ranges and allowlists from another family of the same kind. */
  readonly extends?:{readonly family:string,readonly version:number}
  readonly defaults?:{readonly [key:string]:Value}
  /** Closed choices. An authored or overridden value outside the list is rejected. */
  readonly variants?:{readonly [key:string]:readonly Value[]}
  /** Inclusive numeric bounds. */
  readonly ranges?:{readonly [key:string]:readonly [number,number]}
  /** Anchored regular expressions for strings. */
  readonly patterns?:{readonly [key:string]:string}
  /** Fields a scenario may override. Everything else is fixed by the author. */
  readonly overridable?:readonly string[]
  /** Named per-record random streams, derived by ID (identity.ts). */
  readonly streams?:readonly string[]
}

/** One author's permitted changes to one pack revision. */
export interface Scenario {
  readonly id:string
  readonly packId:string
  readonly contentVersion:number
  readonly records:{readonly [recordId:string]:{readonly [field:string]:Value}}
}

export interface ResolveOptions {
  readonly families:readonly Family[]
  /** World ground height, or undefined where there is no walkable floor. */
  readonly ground:(x:number,z:number)=>number|undefined
  readonly scenario?:Scenario
}

export interface ResolvedAnchor {
  readonly id:string
  readonly frame:'world'|'local'
  readonly owner:string|null
  readonly x:number
  readonly y:number
  readonly z:number
  readonly yaw:number
  /** Sampled world ground, or null for an absolute height. */
  readonly ground:number|null
  readonly clearanceM:number
}

export interface ResolvedRecord {
  readonly id:string
  readonly kind:Definition['kind']
  readonly family:string
  readonly identity:Identity
  readonly anchor:string|null
  readonly transform:{readonly x:number,readonly y:number,readonly z:number,readonly yaw:number}|null
  readonly params:{readonly [key:string]:Value}
  /** Where each parameter came from. */
  readonly sources:{readonly [key:string]:'default'|'instance'|'override'}
  readonly seeds:{readonly [feature:string]:number}
}

export interface ResolvedScene {
  readonly cityId:string
  readonly packId:string
  readonly contentVersion:number
  readonly generatorVersion:number
  readonly seed:number
  readonly scenario:string|null
  /** Sorted by ID. */
  readonly anchors:readonly ResolvedAnchor[]
  /** Sorted by ID. */
  readonly records:readonly ResolvedRecord[]
}

const fail=(code:string,at:string,detail:string):never=>{throw new PackError(code,at,detail)}
const pointer=(...parts:(string|number)[])=>parts.map(p=>'/'+String(p).replaceAll('~','~0').replaceAll('/','~1')).join('')
const byId=<T extends {id:string}>(a:T,b:T)=>a.id<b.id?-1:a.id>b.id?1:0
// Identity, placement and the family selector are not parameters.
const SELECT=new Set(['id','kind','anchor','family','frame','mode'])
// A scenario may never change these: they are identity, placement or references.
const FIXED=new Set([...SELECT,'owner','target','fallback','speaker','triggerZone','start','steps','lines','unlockReward','objectiveType'])

export function familyOf(r:Definition):string {
  switch (r.kind) {
    case 'frontage': case 'resident': return r.family
    case 'bicycle': return r.frame
    case 'camera': return r.mode
    default: return 'default'
  }
}

/** Normalise yaw to (−π, π]. */
export function wrapYaw(yaw:number):number {
  let a=yaw%(2*Math.PI)
  if (a<=-Math.PI) a+=2*Math.PI
  else if (a>Math.PI) a-=2*Math.PI
  return a
}

/** Contract transform (content/schema/README.md): forward is −Z at yaw 0. */
export function toWorld(parent:{x:number,z:number,yaw:number},local:{x:number,z:number,yaw:number}) {
  const c=Math.cos(parent.yaw),s=Math.sin(parent.yaw)
  return {x:parent.x+c*local.x+s*local.z,z:parent.z-s*local.x+c*local.z,yaw:wrapYaw(parent.yaw+local.yaw)}
}

type Merged=Required<Pick<Family,'defaults'|'variants'|'ranges'|'patterns'|'overridable'|'streams'>> & {readonly key:string,readonly version:number}

/** Flatten inheritance parent first. Rejects cycles, missing parents and version skew. */
export function familyTable(families:readonly Family[],generatorVersion:number):Map<string,Merged> {
  const declared=new Map<string,[Family,number]>()
  families.forEach((f,i)=>{
    const key=f.kind+'/'+f.family
    if (declared.has(key)) fail('duplicate',pointer('families',i),'Family '+key+' already registered')
    if (!Number.isInteger(f.version) || f.version<1) fail('version',pointer('families',i,'version'),'Invalid family version')
    if (f.generator!==generatorVersion)
      fail('version',pointer('families',i,'generator'),`Family ${key} targets generator ${f.generator}, pack uses ${generatorVersion}`)
    for (const [k] of Object.entries(f.patterns??{})) new RegExp(f.patterns![k]!)
    declared.set(key,[f,i])
  })
  const table=new Map<string,Merged>()
  function merge(key:string,trail:string[]):Merged {
    const done=table.get(key)
    if (done) return done
    const [f,i]=declared.get(key)!
    let base:Merged={key,version:f.version,defaults:{},variants:{},ranges:{},patterns:{},overridable:[],streams:[]}
    if (f.extends) {
      const parent=f.kind+'/'+f.extends.family,at=pointer('families',i,'extends')
      if (trail.includes(parent) || parent===key) fail('cycle',at,'Recursive inheritance '+[...trail,key,parent].join(' → '))
      const entry=declared.get(parent)
      if (!entry) fail('missing',at,'Unknown parent family '+parent)
      if (entry![0].version!==f.extends.version)
        fail('version',pointer('families',i,'extends','version'),`Parent ${parent} is version ${entry![0].version}, expected ${f.extends.version}`)
      base=merge(parent,[...trail,key])
    }
    const out:Merged={key,version:f.version,
      defaults:{...base.defaults,...f.defaults},variants:{...base.variants,...f.variants},
      ranges:{...base.ranges,...f.ranges},patterns:{...base.patterns,...f.patterns},
      overridable:[...new Set([...base.overridable,...(f.overridable??[])])].sort(),
      streams:[...new Set([...base.streams,...(f.streams??[])])].sort()}
    table.set(key,out)
    return out
  }
  for (const key of declared.keys()) merge(key,[])
  return table
}

// Fields that name a catalog resource, and the resource kind they need.
const RESOURCES:{readonly [kind:string]:{readonly [field:string]:string}}={
  frontage:{finish:'material'},resident:{outfit:'outfit',voice:'voice'},
}

/** Check one layer's value against the family and the value it replaces. */
function check(family:Merged,field:string,value:Value,at:string,current?:Value) {
  if (value===undefined) fail('value',at,'Undefined is not a value; omit the field instead')
  if (typeof value==='number' && !Number.isFinite(value)) fail('value',at,'Expected a finite number')
  // Seeds feed the per-ID streams: always an unsigned 32-bit integer.
  if (field==='seed' && !(Number.isInteger(value) && (value as number)>=0 && (value as number)<=0xffffffff))
    fail('seed',at,'Expected a seed from 0 to 4294967295')
  const allowed=family.variants[field]
  const fallback=current!==undefined && current!==null ? current : family.defaults[field]
  // Null is a value of its own: only where the field is already null, absent or a declared variant.
  if (value===null && fallback!==undefined && fallback!==null && !allowed?.includes(null))
    fail('type',at,`${field} cannot be null`)
  if (fallback!==undefined && fallback!==null && value!==null && typeof fallback!==typeof value)
    fail('type',at,`Expected ${typeof fallback} for ${field}`)
  if (allowed && !allowed.some(v=>v===value)) fail('variant',at,`Unknown ${field} variant ${JSON.stringify(value)}`)
  const range=family.ranges[field]
  if (range && (typeof value!=='number' || value<range[0] || value>range[1])) fail('range',at,`${field} outside ${range[0]}–${range[1]}`)
  const pattern=family.patterns[field]
  if (pattern && (typeof value!=='string' || !new RegExp('^(?:'+pattern+')$').test(value))) fail('format',at,`${field} does not match ${pattern}`)
}

// Resolved values never share objects with the caller's families, pack or scenario.
const clone=(v:Value):Value=>Array.isArray(v)?v.map(clone):v && typeof v==='object'
  ?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clone(x as Value)])):v

const freeze=<T>(v:T):T=>{
  if (v && typeof v==='object' && !Object.isFrozen(v)) {
    Object.freeze(v)
    for (const x of Object.values(v)) freeze(x)
  }
  return v
}

/** Resolve a pack that validatePack has already accepted. */
export function resolvePack(pack:Pack,options:ResolveOptions):ResolvedScene {
  const families=familyTable(options.families,pack.generatorVersion)
  const anchors=new Map(pack.catalog.anchors.map((a,i)=>[a.id,[a,i] as const]))
  const records=new Map(pack.records.map((r,i)=>[r.id,[r,i] as const]))
  const resources=new Map(pack.catalog.resources.map(r=>[r.id,r]))

  // Anchors: parent first, ground sampled once at the transformed X/Z.
  const placed=new Map<string,ResolvedAnchor>()
  function place(id:string,trail:string[]):ResolvedAnchor {
    const done=placed.get(id)
    if (done) return done
    const [a,i]=anchors.get(id) ?? fail('missing',pointer('catalog','anchors'),'Unknown anchor '+id)
    const at=pointer('catalog','anchors',i)
    if (trail.includes(id)) fail('cycle',at,'Recursive anchor ownership')
    let p:{x:number,z:number,yaw:number},base=0,owner:string|null=null
    if (a.frame==='world') p={x:a.x,z:a.z,yaw:wrapYaw(a.yaw)}
    else {
      owner=a.owner
      const [r]=records.get(a.owner) ?? fail('missing',at+'/owner','Unknown owner '+a.owner)
      if (!('anchor' in r)) fail('kind',at+'/owner','Owner has no placement')
      const parent=place((r as Extract<Definition,{anchor:string}>).anchor,[...trail,id])
      p=toWorld(parent,a)
      base=parent.y
    }
    let ground:number|null=null,y:number
    if (a.ground==='sample') {
      const g=options.ground(p.x,p.z)
      if (g===undefined || !Number.isFinite(g)) fail('ground',at,`No walkable ground at (${p.x.toFixed(3)}, ${p.z.toFixed(3)})`)
      ground=g!
      y=ground+a.y
    } else y=base+a.y
    const out:ResolvedAnchor={id,frame:a.frame,owner,x:p.x,y,z:p.z,yaw:p.yaw,ground,clearanceM:a.clearanceM}
    placed.set(id,out)
    return out
  }
  for (const id of [...anchors.keys()].sort()) place(id,[])

  // Scenario overrides: one pack revision, known records, allowlisted fields only.
  const s=options.scenario
  if (s) {
    if (s.packId!==pack.id) fail('version','/scenario/packId',`Scenario ${s.id} is for ${s.packId}`)
    if (s.contentVersion!==pack.contentVersion)
      fail('version','/scenario/contentVersion',`Scenario ${s.id} is for revision ${s.contentVersion}, pack is ${pack.contentVersion}`)
    for (const [id,fields] of Object.entries(s.records)) {
      const at=pointer('scenario','records',id)
      if (anchors.has(id)) fail('landmark',at,'Anchors are authored placement and cannot be overridden')
      const [r]=records.get(id) ?? fail('missing',at,'Unknown record '+id)
      const key=r.kind+'/'+familyOf(r),f=families.get(key)
      for (const field of Object.keys(fields)) {
        if (FIXED.has(field)) fail('landmark',at+pointer(field),'Identity and placement are fixed by the author')
        if (!f) fail('family',at+pointer(field),'No family registered for '+key)
        if (!f!.overridable.includes(field)) fail('override',at+pointer(field),`${field} is not overridable for ${key}`)
      }
    }
  }

  const resolved=[...records.values()].map(([r,i])=>{
    const at=pointer('records',i)
    const name=familyOf(r),key=r.kind+'/'+name
    const f=families.get(key) ?? fail('family',at,'No family registered for '+key)
    const params:Record<string,Value>={},sources:Record<string,'default'|'instance'|'override'>={},origin:Record<string,string>={}
    for (const [k,v] of Object.entries(f.defaults)){
      origin[k]=pointer('families',key,'defaults',k)
      check(f,k,v,origin[k])
      params[k]=clone(v);sources[k]='default'
    }
    for (const [k,v] of Object.entries(r)) {
      if (SELECT.has(k)) continue
      origin[k]=at+pointer(k)
      check(f,k,v as Value,origin[k],params[k])
      params[k]=clone(v as Value)
      sources[k]='instance'
    }
    const changes=s?.records[r.id]
    if (changes) for (const k of Object.keys(changes)) {
      origin[k]=pointer('scenario','records',r.id,k)
      check(f,k,changes[k]!,origin[k],params[k])
      params[k]=clone(changes[k]!)
      sources[k]='override'
    }
    // Resource fields must name a declared catalog resource of the right kind, whichever layer set them.
    for (const [k,kind] of Object.entries(RESOURCES[r.kind]??{})) {
      if (!(k in params)) continue
      const v=params[k],resource=typeof v==='string'?resources.get(v):undefined
      if (!resource) fail('missing',origin[k]!,`${k} must name a catalog ${kind}, got ${JSON.stringify(v)}`)
      if (resource!.kind!==kind) fail('kind',origin[k]!,`${k} needs a ${kind}, ${v} is a ${resource!.kind}`)
    }
    const anchor='anchor' in r?r.anchor:null
    const where=anchor?placed.get(anchor)!:null
    const seeds=Object.fromEntries(f.streams.map(feature=>[feature,streamSeed({
      generatorVersion:pack.generatorVersion,worldSeed:pack.seed,packId:pack.id,recordId:r.id,feature,
      seed:params.seed as number|undefined})]))
    const sorted=(o:Record<string,unknown>)=>Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]]))
    return {id:r.id,kind:r.kind,family:name,identity:identity(pack,r.id),anchor,
      transform:where?{x:where.x,y:where.y,z:where.z,yaw:where.yaw}:null,
      params:sorted(params) as Record<string,Value>,sources:sorted(sources) as ResolvedRecord['sources'],seeds} satisfies ResolvedRecord
  })
  return freeze({cityId:pack.cityId,packId:pack.id,contentVersion:pack.contentVersion,
    generatorVersion:pack.generatorVersion,seed:pack.seed,scenario:s?.id??null,
    anchors:[...placed.values()].sort(byId),records:resolved.sort(byId)})
}
