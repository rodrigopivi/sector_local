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

export class PackError extends Error {
  readonly code: string
  readonly at: string
  constructor(code:string, at:string, detail:string) {
    super(detail)
    this.code = code
    this.at = at
  }
}

function fail(code:string, at:string, detail:string):never {
  throw new PackError(code,at,detail)
}

const field = (path:string,key:string) => path+'/'+key.replaceAll('~','~0').replaceAll('/','~1')

// JSON.parse checks grammar but discards duplicate members. Walk the original
// tokens once after successful parsing so escaped aliases cannot shadow fields.
export function parseDocument(text:string):unknown {
  if (text.length>maxPackBytes || new TextEncoder().encode(text).length>maxPackBytes)
    fail('limit','','Pack exceeds 1 MiB')
  let value:unknown
  try { value=JSON.parse(text) }
  catch (e) { fail('json','',String(e)) }
  const token=/"(?:\\.|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g
  function next() { return token.exec(text)![0] }
  function visit(start:string,path:string,depth:number) {
    if (depth>32) fail('limit',path,'Excessive nesting')
    if (start!=='{' && start!=='[') return
    const keys=new Set<string>()
    let key=next(), index=0
    if (key==='}' || key===']') return
    do {
      if (start==='{') {
        const name:string=JSON.parse(key)
        const at=field(path,name)
        if (keys.has(name)) fail('duplicate',at,'Duplicate JSON member')
        keys.add(name)
        next() // colon
        visit(next(),at,depth+1)
      } else visit(key,path+'/'+index++,depth+1)
      if (next()!==',') return
      key=next()
    } while (true)
  }
  visit(next(),'',0)
  return value
}

// Closed subset emitted by content/schema/define.mjs for v1.
type Rule = {
  $ref?:string, const?:unknown, enum?:unknown[], oneOf?:Rule[],
  properties?:Record<string,Rule>, required?:string[], type?:string,
  items?:Rule, minItems?:number, maxItems?:number, uniqueItems?:boolean,
  minLength?:number, maxLength?:number, pattern?:string, minimum?:number, maximum?:number
}
const defs:Record<string,Rule>=schema.$defs
const resolve = (r:Rule) => r.$ref ? defs[r.$ref.slice('#/$defs/'.length)]! : r
function shape(rule:Rule,v:unknown,p=''):void {
  const r=resolve(rule)
  if ('const' in r) {
    if (v!==r.const) fail('schema',p,'Expected '+JSON.stringify(r.const))
    return
  }
  if (r.enum) {
    if (!r.enum.includes(v)) fail('schema',p,'Expected one of '+r.enum.join(', '))
    return
  }
  if (r.oneOf) {
    const options=r.oneOf.map(resolve)
    if (options.some(o=>o.const===null)) {
      if (v!==null) shape(options[0]!,v,p)
      return
    }
    if (!v || typeof v!=='object' || Array.isArray(v)) fail('schema',p,'Expected object')
    for (const tag of ['kind','type','frame','on','finish']) {
      if (!options.some(o=>o.properties?.[tag]) || !Object.hasOwn(v,tag)) continue
      const match=options.find(o=>o.properties?.[tag]?.const===(v as Record<string,unknown>)[tag])
      if (!match) fail('schema',p+'/'+tag,'Unknown variant')
      return shape(match,v,p)
    }
    const tag=Object.keys(options[0]!.properties!).find(k=>'const' in options[0]!.properties![k]!)
    fail('schema',p+'/'+tag,'Missing variant')
  }
  switch (r.type) {
    case 'object':
      if (!v || typeof v!=='object' || Array.isArray(v)) fail('schema',p,'Expected object')
      for (const k of r.required!) if (!Object.hasOwn(v,k)) fail('schema',field(p,k),'Required')
      for (const [k,item] of Object.entries(v)) {
        if (!Object.hasOwn(r.properties!,k)) fail('schema',field(p,k),'Unknown field')
        shape(r.properties![k]!,item,field(p,k))
      }
      return
    case 'array':
      if (!Array.isArray(v) || v.length<r.minItems! || v.length>r.maxItems!)
        fail('schema',p,'Expected array length '+r.minItems+'..'+r.maxItems)
      if (r.uniqueItems && new Set(v).size!==v.length) fail('schema',p,'Repeated entry')
      v.forEach((x,i)=>shape(r.items!,x,p+'/'+i))
      return
    case 'string':
      if (typeof v!=='string' || [...v].length<r.minLength! || [...v].length>r.maxLength! ||
          (r.pattern && !new RegExp(r.pattern).test(v))) fail('schema',p,'Invalid text, ID or path')
      return
    case 'number':
    case 'integer':
      if (typeof v!=='number' || !Number.isFinite(v) || v<r.minimum! || v>r.maximum! ||
          (r.type==='integer' && !Number.isInteger(v)))
        fail('schema',p,'Expected '+r.type+' in '+r.minimum+'..'+r.maximum)
      return
    default: throw Error('Unhandled v1 schema rule')
  }
}

function references(pack:Pack) {
  const index = new Map<string,string>()
  function declare(id:string,kind:string,at:string) {
    if (index.has(id)) fail('duplicate',at,'ID already declared')
    index.set(id,kind)
  }
  function need(id:string,at:string,...kinds:string[]) {
    if (!index.has(id)) fail('missing',at,'Unknown ID')
    if (!kinds.includes(index.get(id)!)) fail('kind',at,'Wrong reference type')
  }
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
  const parents = new Map<string,[string,string]>()
  c.anchors.forEach((a,i)=>{
    if (a.frame==='local') {
      const path='/catalog/anchors/'+i+'/owner'
      need(a.owner,path,'frontage','resident','bicycle')
      parents.set(a.id,[a.owner,path])
    }
  })
  pack.records.forEach((r,i)=>{
    const p='/records/'+i+'/'
    if ('anchor' in r) {
      need(r.anchor,p+'anchor','anchor')
      parents.set(r.id,[r.anchor,p+'anchor'])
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
  for (const {id} of pack.records) {
    const seen = new Set([id])
    let cursor = id
    while (parents.has(cursor)) {
      const [parent,path] = parents.get(cursor)!
      if (seen.has(parent)) fail('cycle',path,'Recursive reference')
      seen.add(parent)
      cursor=parent
    }
  }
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

function canonical(v:unknown):unknown {
  if (Array.isArray(v)) return Object.freeze(v.map(canonical))
  if (v && typeof v==='object') {
    const entries=Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)
    return Object.freeze(Object.fromEntries(entries.map(([k,x])=>[k,canonical(x)])))
  }
  return v
}

/** Host must still verify local bytes and prepare adapters before activation. */
export function validatePack(text:string,city:CityPolicy):Pack {
  const raw=parseDocument(text)
  shape(schema,raw)
  const pack=raw as Pack
  references(pack)
  authorize(pack,city)
  const c=pack.catalog
  const byId=(a:{id:string},b:{id:string})=>a.id<b.id?-1:a.id>b.id?1:0
  return canonical({...pack,records:[...pack.records].sort(byId),catalog:{...c,
    anchors:[...c.anchors].sort(byId),resources:[...c.resources].sort(byId),
    flags:[...c.flags].sort(),factions:[...c.factions].sort(),climates:[...c.climates].sort()
  }}) as Pack
}
