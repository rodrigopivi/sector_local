// MOD_02 • A sketch of the public interface of packages/gen-core. It proves the shape and is not shipped.
// The core knows no kind of record. Modules and the game register theirs.
export type Json=null|boolean|number|string|readonly Json[]|{readonly [key:string]:Json}
export interface Record_{readonly kind:string,readonly id:string,readonly [field:string]:Json|undefined}
/** Where and why. Content never throws: every problem is reported at once. Wrong calls by a programmer throw. */
export interface Diagnostic{readonly file:string,readonly path:string,readonly code:'shape'|'unknown'|'duplicate'|'reference'|'range',readonly message:string}
export interface Pack{
  readonly format:'world-pack/2'
  readonly id:string
  /** Grows with every edit. It never changes a random choice. */
  readonly revision:number
  /** Version of the rules that choose. A new one may change results and is a decision of the author. */
  readonly generator:number
  readonly seed:number
  readonly records:readonly Record_[]
}
export type Tell=(path:string,code:Diagnostic['code'],message:string)=>void
export interface Kind{
  readonly kind:string
  /** Required and optional fields. An unknown field is a mistake, not a hint. */
  readonly fields:{readonly [name:string]:{readonly need?:boolean,readonly test:(value:Json)=>boolean,readonly say:string}}
  /** Records this one points to. `within` accepts an ID made by a generator, such as a lot of a row. */
  readonly refs?:(record:Record_)=>readonly {readonly path:string,readonly id:string,readonly kinds:readonly string[],readonly within?:boolean}[]
}
const idShape=/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/
export const isId=(v:unknown):v is string=>typeof v==='string'&&v.length<=64&&idShape.test(v)

/** Several files make one pack. Each file is {records:[…]}, the head carries the rest. */
export function readPack(head:Omit<Pack,'records'>,files:{readonly [file:string]:{readonly records:readonly Record_[]}},kinds:readonly Kind[]):{pack?:Pack,diagnostics:Diagnostic[]}{
  const diagnostics:Diagnostic[]=[],table=new Map(kinds.map(k=>[k.kind,k])),seen=new Map<string,Record_>(),all:{file:string,at:string,record:Record_}[]=[]
  const tell=(file:string,path:string,code:Diagnostic['code'],message:string)=>{diagnostics.push({file,path,code,message})}
  if(head.format!=='world-pack/2')tell('pack','/format','shape','Unknown format '+String(head.format))
  for(const [file,{records}] of Object.entries(files))records.forEach((record,i)=>{
    const at='/records/'+i,kind=table.get(record.kind)
    all.push({file,at,record})
    if(!isId(record.id))tell(file,at+'/id','shape','An ID starts with a small letter and has at most 64 letters, digits, dots, hyphens or underscores')
    else if(seen.has(record.id))tell(file,at+'/id','duplicate',`"${record.id}" exists already`)
    else seen.set(record.id,record)
    if(!kind)return tell(file,at+'/kind','unknown',`Nobody handles the kind "${record.kind}"`)
    for(const [name,rule] of Object.entries(kind.fields)){
      const value=record[name]
      if(value===undefined){if(rule.need)tell(file,at+'/'+name,'shape',`"${record.id}" needs ${name}: ${rule.say}`)}
      else if(!rule.test(value))tell(file,at+'/'+name,'range',`${name} of "${record.id}" must be ${rule.say}`)
    }
    for(const name of Object.keys(record))if(name!=='kind'&&name!=='id'&&!(name in kind.fields))tell(file,at+'/'+name,'unknown',`"${record.kind}" has no field ${name}`)
  })
  if(!diagnostics.length)for(const {file,at,record} of all)for(const ref of table.get(record.kind)!.refs?.(record)??[]){
    const target=seen.get(ref.within?ref.id.split('/')[0]!:ref.id)
    if(!target)tell(file,at+ref.path,'reference',`"${record.id}" points to "${ref.id}", which does not exist`)
    else if(!ref.kinds.includes(target.kind))tell(file,at+ref.path,'reference',`"${ref.id}" is a ${target.kind}, expected ${ref.kinds.join(' or ')}`)
  }
  return diagnostics.length?{diagnostics}:{pack:{...head,records:all.map(a=>a.record)},diagnostics}
}

/** The first format of the game, GEN_01, as records of the second. Seeds, IDs and references stay the same. */
export function fromV1(v1:{readonly id:string,readonly contentVersion:number,readonly generatorVersion:number,readonly seed:number,
  readonly catalog:{readonly anchors:readonly object[],readonly resources:readonly object[],readonly flags:readonly string[],readonly climates:readonly string[],readonly factions:readonly string[],readonly player:string,readonly follow:string},readonly records:readonly object[]}){
  const {catalog:c}=v1,named=(kind:string,ids:readonly string[])=>ids.map(id=>({kind,id}))
  const assets=(c.resources as {id:string,kind:string,version:number,variant:string,source:Json}[]).map(({kind:type,...rest})=>({...rest,kind:'asset',type}))
  return {head:{format:'world-pack/2' as const,id:v1.id,revision:v1.contentVersion,generator:v1.generatorVersion,seed:v1.seed},
    records:[...named('actor',[c.player]),...named('rig',[c.follow]),...named('flag',c.flags),...named('climate',c.climates),...named('faction',c.factions),
      ...c.anchors.map(a=>({kind:'anchor',...a})),...assets,...v1.records] as unknown as Record_[]}
}

/** A story moves on named events. What an event means in the world is up to the game. */
export interface Stage{readonly id:string,readonly on:string,readonly target?:string,readonly next:string|null}
export function story(first:string,stages:readonly Stage[],at:string|null=first){
  const table=new Map(stages.map(s=>[s.id,s]))
  return {
    /** Save this and give it back later. */ get at(){return at},
    emit(on:string,target?:string){
      const stage=at===null?undefined:table.get(at)
      if(!stage||stage.on!==on||(stage.target!==undefined&&stage.target!==target))return false
      at=stage.next
      return true
    },
  }
}
