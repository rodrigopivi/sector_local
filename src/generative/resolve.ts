// GEN_04 • Resolve a validated pack into stable, placed, parameterised records.
//
// Pure: the host supplies families, the ground sampler and any scenario
// overrides. Nothing here touches the renderer, the scene or Math.random.
// Layers apply in one order: family defaults (parent first) → the authored
// instance → allowlisted scenario overrides. An own property always wins,
// including 0, false and null; only an absent property falls through.
import type {Definition,Pack} from './contracts'
import {checkOverride,fail,familyTable,freeze,layer,pointer,type AnyFamily,type Source,type Value} from 'gen-core'
import {identity,streamSeed,type Identity} from './identity'

export {familyTable,type Value}

/** Host-registered defaults for one kind and family, such as bicycle/step. The family is the record's family, frame or mode, or "default". */
export type Family=AnyFamily&{readonly kind:Definition['kind']}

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
  readonly sources:{readonly [key:string]:Source}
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

// Fields that name a catalog resource, and the resource kind they need.
const RESOURCES:{readonly [kind:string]:{readonly [field:string]:string}}={
  frontage:{finish:'material'},resident:{outfit:'outfit',voice:'voice'},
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
      const key=r.kind+'/'+familyOf(r)
      for (const field of Object.keys(fields)) {
        if (FIXED.has(field)) fail('landmark',at+pointer(field),'Identity and placement are fixed by the author')
        checkOverride(families,key,field,at+pointer(field))
      }
    }
  }

  const resolved=[...records.values()].map(([r,i])=>{
    const at=pointer('records',i)
    const name=familyOf(r),key=r.kind+'/'+name
    const f=families.get(key) ?? fail('family',at,'No family registered for '+key)
    const authored=Object.fromEntries(Object.entries(r).filter(([k])=>!SELECT.has(k))) as Record<string,Value>
    const changes=s?.records[r.id]
    const {params,sources,origin}=layer(f,{at,fields:authored},changes&&{at:pointer('scenario','records',r.id),fields:changes})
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
