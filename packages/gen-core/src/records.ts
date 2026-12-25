// A pack of records spread over several files. The core knows no kind of
// record: a library or a game brings its own.
import {PackError,pointer} from './document.ts'
import {checkShape,type Rule,type Schema} from './schema.ts'

export interface PackHead {
  readonly format:'world-pack/2'
  readonly id:string
  /** Grows with every edit. It never changes a random choice. */
  readonly revision:number
  /** Version of the rules that choose. A new one may change results. */
  readonly generator:number
  readonly seed:number
}
/** `kind`, `id`, and the fields of that kind. */
export interface PackRecord {readonly kind:string,readonly id:string,readonly [field:string]:unknown}
export interface Entry {readonly record:PackRecord,readonly file:string,/** JSON Pointer to the record. */ readonly at:string}
export interface Pack {readonly head:PackHead,readonly entries:readonly Entry[]}
/** Where and why. All mistakes of a pack come back together. */
export interface Diagnostic {readonly file:string,readonly at:string,readonly code:string,readonly message:string}
export interface Kind {
  readonly kind:string
  readonly fields:{readonly [name:string]:{readonly need?:boolean,readonly rule:Rule}}
  /** Rules that `$ref` of the fields point to. */
  readonly defs?:{readonly [name:string]:Rule}
  /** Records this one needs. With `inside`, the part of the ID before the first / counts, for things a generator makes. */
  readonly needs?:(record:PackRecord)=>readonly {readonly at:string,readonly id:string,readonly kinds:readonly string[],readonly inside?:boolean}[]
}
const ID=/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/
export const isRecordId=(v:unknown):v is string=>typeof v==='string' && v.length<=64 && ID.test(v)
/** Adds the mistake a call finds, or gives its result. Mistakes of a programmer go on. */
export function collect<T>(list:Diagnostic[],entry:Pick<Entry,'file'|'at'>,call:()=>T):T|undefined {
  try { return call() }
  catch (e) {
    if (!(e instanceof PackError)) throw e
    list.push({file:entry.file,at:entry.at+e.at,code:e.code,message:e.message})
    return undefined
  }
}

/** Reads the parsed files of a pack. Either a pack or its mistakes. */
export function readPack(head:unknown,files:{readonly [file:string]:unknown},kinds:readonly Kind[]):{readonly pack:Pack|undefined,readonly diagnostics:readonly Diagnostic[]} {
  const diagnostics:Diagnostic[]=[],table=new Map(kinds.map(k=>[k.kind,k])),seen=new Map<string,string>(),entries:Entry[]=[]
  const tell=(file:string,at:string,code:string,message:string)=>{ diagnostics.push({file,at,code,message}) }
  const whole:Rule={type:'integer',minimum:0,maximum:0xffffffff},top:Schema={$defs:{},type:'object',required:['format','id','revision','generator','seed'],
    properties:{format:{const:'world-pack/2'},id:{type:'string',minLength:1,maxLength:64,pattern:ID.source},revision:whole,generator:whole,seed:whole}}
  collect(diagnostics,{file:'',at:''},()=>checkShape(top,[],head))
  for (const [file,content] of Object.entries(files)) {
    const records=(content as {records?:unknown}|null)?.records
    if (!Array.isArray(records)) { tell(file,'/records','schema','Expected a list of records');continue }
    records.forEach((record:PackRecord,i)=>{
      const at='/records/'+i,entry={record,file,at}
      if (!record || typeof record!=='object' || Array.isArray(record)) return tell(file,at,'schema','Expected a record')
      if (!isRecordId(record.id)) tell(file,at+'/id','schema','An ID starts with a small letter and has at most 64 small letters, digits, dots, hyphens or underscores')
      else if (seen.has(record.id)) tell(file,at+'/id','duplicate',`${record.id} exists already`)
      else seen.set(record.id,record.kind)
      const kind=table.get(record.kind)
      if (!kind) return tell(file,at+'/kind','unknown',`Nobody handles the kind ${String(record.kind)}`)
      entries.push(entry)
      const $defs={...kind.defs}
      for (const [name,{need,rule}] of Object.entries(kind.fields)) {
        if (Object.hasOwn(record,name)) collect(diagnostics,{file,at:at+pointer(name)},()=>checkShape({...rule,$defs},[],record[name]))
        else if (need) tell(file,at+pointer(name),'schema',`${record.id} needs ${name}`)
      }
      for (const name of Object.keys(record)) if (name!=='kind' && name!=='id' && !Object.hasOwn(kind.fields,name)) tell(file,at+pointer(name),'unknown',`A ${record.kind} has no ${name}`)
    })
  }
  // References make sense only when every record is whole.
  if (!diagnostics.length) for (const {record,file,at} of entries) for (const n of table.get(record.kind)!.needs?.(record)??[]) {
    const found=seen.get(n.inside?n.id.split('/')[0]!:n.id)
    if (found===undefined) tell(file,at+n.at,'missing',`${record.id} needs ${n.id}, which does not exist`)
    else if (!n.kinds.includes(found)) tell(file,at+n.at,'kind',`${n.id} is a ${found}, not a ${n.kinds.join(' or ')}`)
  }
  return {pack:diagnostics.length?undefined:{head:head as PackHead,entries},diagnostics}
}
