import {PackError,canonical,checkShape,fail,parseDocument as parse,references as referenceTable,type Schema} from 'gen-core'
import schema from '../../content/schema/pack.v1.schema.json' with {type:'json'}
import type {Pack, Mission, Resource, Step} from './contracts'

export const maxPackBytes = 1024 * 1024

/** Supplied by the host, never taken from the pack. */
export interface CityPolicy {
  readonly cityId: string
  readonly capabilities: readonly string[]
  readonly player: string
  readonly follow: string
  readonly flags: readonly string[]
  readonly factions: readonly string[]
  readonly climates: readonly string[]
  readonly world: readonly string[]
  readonly resources: readonly (Omit<Resource,'id'> & {
    readonly sha256?: string
    readonly consent?: boolean
  })[]
}

export {PackError}
/** The text of a pack as a value. */
export const parseDocument=(text:string):unknown=>parse(text,maxPackBytes)

/** Fields that tell variants apart, in the order they are tried. */
const tags=['kind','type','frame','on','finish']

function references(pack:Pack) {
  const {declare,need,hang,acyclic} = referenceTable()
  const c = pack.catalog
  for (const key of ['player','follow'] as const) declare(c[key],key,'/catalog/'+key)
  for (const key of ['flags','climates','factions'] as const)
    c[key].forEach((id,i)=>declare(id,key,'/catalog/'+key+'/'+i))
  c.resources.forEach((r,i)=>declare(r.id,r.kind,'/catalog/resources/'+i+'/id'))
  c.anchors.forEach((a,i)=>declare(a.id,'anchor','/catalog/anchors/'+i+'/id'))
  pack.records.forEach((r,i)=>declare(r.id,r.kind,'/records/'+i+'/id'))
  pack.records.forEach((r,i)=>{
    if (r.kind==='dialogue') r.lines.forEach((l,j)=>declare(l.id,'line','/records/'+i+'/lines/'+j+'/id'))
  })
  c.anchors.forEach((a,i)=>{
    if (a.frame==='local') {
      const path='/catalog/anchors/'+i+'/owner'
      need(a.owner,path,'frontage','resident','bicycle')
      hang(a.id,a.owner,path)
    }
  })
  pack.records.forEach((r,i)=>{
    const p='/records/'+i+'/'
    if ('anchor' in r) {
      need(r.anchor,p+'anchor','anchor')
      hang(r.id,r.anchor,p+'anchor')
    }
    switch(r.kind) {
      case 'frontage': need(r.finish,p+'finish','material'); break
      case 'resident':
        need(r.outfit,p+'outfit','outfit')
        need(r.voice,p+'voice','voice')
        break
      case 'camera':
        need(r.target,p+'target','anchor')
        need(r.fallback,p+'fallback','follow')
        break
      case 'dialogue':
        r.lines.forEach((l,j)=>{
          const q=p+'lines/'+j+'/'
          need(l.speaker,q+'speaker','resident','player')
          if (l.clip) need(l.clip,q+'clip','clip')
        })
        break
      case 'mission':
        need(r.triggerZone,p+'triggerZone','anchor')
        need(r.unlockReward.id,p+'unlockReward/id','flags')
        if (r.weatherOverride!==null) {
          need(r.weatherOverride,p+'weatherOverride','climates')
          fail('unsupported',p+'weatherOverride','Unsupported pilot behavior')
        }
        mission(r,p,need)
    }
  })
  acyclic(pack.records.map(r=>r.id))
}

function mission(r:Mission,p:string,need:(id:string,at:string,...kinds:string[])=>void) {
  const steps = new Map<string,{s:Step,path:string}>()
  r.steps.forEach((s,j)=>{
    const path=p+'steps/'+j+'/'
    if (steps.has(s.id)) fail('duplicate',path+'id','ID already declared')
    steps.set(s.id,{s,path})
  })
  const seen = new Set()
  let id=r.start, edge=p+'start'
  const route:Step[]=[]
  while (true) {
    if (seen.has(id)) fail('cycle',edge,'Recursive reference')
    if (!steps.has(id)) fail('missing',edge,'Unknown ID')
    seen.add(id)
    const {s,path}=steps.get(id)!
    route.push(s)
    if ('finish' in s) break
    if (s.on==='enter') {
      need(s.target,path+'target','anchor')
      if (s.target!==r.triggerZone) fail('trigger',path+'target','Expected mission trigger')
    } else if (s.on==='interact') {
      need(s.target,path+'target','resident')
      need(s.dialogue,path+'dialogue','dialogue')
      need(s.shot,path+'shot','camera')
    } else {
      need(s.target,path+'target','dialogue')
      const previous=route.at(-2)
      if (!previous || !('dialogue' in previous) || previous.dialogue!==s.target) fail('dialogue',path+'target','Expected active dialogue')
    }
    id=s.next
    edge=path+'next'
  }
  for (const [key,{path}] of steps) if (!seen.has(key)) fail('unreachable',path+'id','Unreachable step')
  if (route.map(s=>'on' in s?s.on:'finish').join('/')!=='enter/interact/dialogueComplete/finish')
    fail('unsupported',p+'steps','Unsupported pilot behavior')
}

export function binding(resource:Resource,city:CityPolicy) {
  const s=resource.source
  return city.resources.find(b=>{
    if (b.kind!==resource.kind || b.version!==resource.version || b.variant!==resource.variant) return false
    const t=b.source
    if (s.type==='registered') return t.type==='registered' && t.key===s.key
    return t.type==='local' && t.path===s.path && t.license===s.license && t.attribution===s.attribution &&
      !!b.sha256 && /^[a-f0-9]{64}$/.test(b.sha256) &&
      (resource.kind==='material' ? s.path.endsWith('.webp') :
       resource.kind==='outfit' ? s.path.endsWith('.glb') : b.consent===true && /[.](ogg|mp3)$/.test(s.path))
  })
}

function authorize(pack:Pack,city:CityPolicy) {
  if (pack.cityId!==city.cityId) fail('city','/cityId','Expected '+city.cityId)
  pack.requiredCapabilities.forEach((key,i)=>{
    if (!city.capabilities.includes(key)) fail('unsupported','/requiredCapabilities/'+i,'Missing handler for '+key)
  })
  const c=pack.catalog
  for (const k of ['player','follow'] as const)
    if (c[k]!==city[k]) fail('city','/catalog/'+k,'Unknown city binding')
  for (const k of ['flags','climates','factions'] as const)
    c[k].forEach((id,i)=>{
      if (!city[k].includes(id)) fail('city','/catalog/'+k+'/'+i,'Not installed in this city')
    })
  c.anchors.forEach((a,i)=>{
    if (city.world.includes(a.id)!==(a.frame==='world'))
      fail('city','/catalog/anchors/'+i+'/id','Unknown or shadowed world anchor')
  })
  const slots=new Set<string>()
  pack.records.forEach((r,i)=>{
    if (r.kind!=='frontage') return
    const at='/records/'+i+'/anchor'
    if (!city.world.includes(r.anchor)) fail('kind',at,'Expected city parcel')
    if (slots.has(r.anchor)) fail('duplicate',at,'Parcel already occupied')
    slots.add(r.anchor)
  })
  c.resources.forEach((r,i)=>{
    if (!binding(r,city)) fail('asset','/catalog/resources/'+i+'/source/'+(r.source.type==='local'?'path':'key'),
      'Check installed source, kind, version, variant, license and consent')
  })
}

/** Host must still verify local bytes and prepare adapters before activation. */
export function validatePack(text:string,city:CityPolicy):Pack {
  const raw=parseDocument(text)
  checkShape(schema as unknown as Schema,tags,raw)
  const pack=raw as Pack
  references(pack)
  authorize(pack,city)
  const c=pack.catalog
  const byId=(a:{id:string},b:{id:string})=>a.id<b.id?-1:a.id>b.id?1:0
  return canonical({...pack,records:[...pack.records].sort(byId),catalog:{...c,
    anchors:[...c.anchors].sort(byId),resources:[...c.resources].sort(byId),
    flags:[...c.flags].sort(),factions:[...c.factions].sort(),climates:[...c.climates].sort()
  }})
}
