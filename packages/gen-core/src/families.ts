// Families of records: defaults, limits and what others may change.
//
// Layers apply in one order: family defaults (parent first), the authored
// record, permitted overrides. An own property always wins, including 0, false
// and null; only an absent property falls through.
import {fail,pointer} from './document.ts'

export type Value = null | boolean | number | string | readonly Value[] | {readonly [key:string]:Value}

/** Defaults and limits for one variety of one kind, registered by the host. */
export interface Family {
  readonly kind:string
  /** The variety within the kind, or "default". */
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
  /** Named per-record random streams, derived by ID (streams). */
  readonly streams?:readonly string[]
}

export type Merged=Required<Pick<Family,'defaults'|'variants'|'ranges'|'patterns'|'overridable'|'streams'>> & {readonly key:string,readonly version:number}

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

/** Where a value came from. */
export type Source='default'|'instance'|'override'
export interface Layered {
  readonly params:Record<string,Value>
  readonly sources:Record<string,Source>
  /** JSON Pointer to the place that set each value. */
  readonly origin:Record<string,string>
}
/** One layer: its fields and the pointer to them. */
export interface Layer {readonly at:string,readonly fields:{readonly [field:string]:Value}}

/** May this field of this family be overridden at all? */
export function checkOverride(families:ReadonlyMap<string,Merged>,key:string,field:string,at:string) {
  const f=families.get(key) ?? fail('family',at,'No family registered for '+key)
  if (!f.overridable.includes(field)) fail('override',at,`${field} is not overridable for ${key}`)
}

/** Family defaults, then the author's record, then permitted changes. An own property always wins, also 0, false and null. */
export function layer(family:Merged,instance:Layer,change?:Layer):Layered {
  const params:Record<string,Value>={},sources:Record<string,Source>={},origin:Record<string,string>={}
  const add=({at,fields}:Layer,source:Source)=>{
    for (const [k,v] of Object.entries(fields)) {
      origin[k]=at+pointer(k)
      check(family,k,v,origin[k],params[k])
      params[k]=clone(v)
      sources[k]=source
    }
  }
  add({at:pointer('families',family.key,'defaults'),fields:family.defaults},'default')
  add(instance,'instance')
  if (change) add(change,'override')
  return {params,sources,origin}
}

/** Freezes the value itself, with all it holds. */
export const freeze=<T>(v:T):T=>{
  if (v && typeof v==='object' && !Object.isFrozen(v)) {
    Object.freeze(v)
    for (const x of Object.values(v)) freeze(x)
  }
  return v
}
