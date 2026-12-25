// Reading JSON that people wrote, and saying exactly where it is wrong.

/** A mistake in content. `at` is a JSON Pointer to the place, `code` a short word for programs. */
export class PackError extends Error {
  readonly code:string
  readonly at:string
  constructor(code:string, at:string, detail:string) {
    super(detail)
    this.code = code
    this.at = at
  }
}
export function fail(code:string, at:string, detail:string):never {
  throw new PackError(code,at,detail)
}
/** A JSON Pointer from its parts. */
export const pointer=(...parts:readonly (string|number)[])=>parts.map(p=>'/'+String(p).replaceAll('~','~0').replaceAll('/','~1')).join('')

// JSON.parse checks grammar but discards duplicate members. Walk the original
// tokens once after successful parsing so escaped aliases cannot shadow fields.
/** Parse text of at most `maxBytes` UTF-8 bytes. Refuses repeated members and more than 32 levels. */
export function parseDocument(text:string,maxBytes:number):unknown {
  if (text.length>maxBytes || new TextEncoder().encode(text).length>maxBytes)
    fail('limit','','Pack exceeds '+(maxBytes%1048576?maxBytes+' bytes':maxBytes/1048576+' MiB'))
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
        const at=path+pointer(name)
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

/** A frozen copy with sorted keys, so that equal content is equal text. */
export function canonical<T>(v:T):T {
  if (Array.isArray(v)) return Object.freeze(v.map(x=>canonical(x))) as T
  if (v && typeof v==='object') {
    const entries=Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)
    return Object.freeze(Object.fromEntries(entries.map(([k,x])=>[k,canonical(x)]))) as T
  }
  return v
}
