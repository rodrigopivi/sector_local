// Checks a value against a small, closed part of JSON Schema.
//
// Known rules: $ref to $defs, const, enum, oneOf, object, array, string,
// number and integer. Objects are closed: an unknown field is a mistake.
import {fail,pointer} from './document.ts'

export type Rule = {
  $ref?:string, const?:unknown, enum?:unknown[], oneOf?:Rule[],
  properties?:Record<string,Rule>, required?:string[], type?:string,
  items?:Rule, minItems?:number, maxItems?:number, uniqueItems?:boolean,
  minLength?:number, maxLength?:number, pattern?:string, minimum?:number, maximum?:number
}
export interface Schema extends Rule { $defs:Record<string,Rule> }

/** Throws a PackError at the first mistake. `tags` are the fields that tell the variants of a oneOf apart, in the order they are tried. */
export function checkShape(schema:Schema,tags:readonly string[],value:unknown):void {
  const resolve = (r:Rule) => r.$ref ? schema.$defs[r.$ref.slice('#/$defs/'.length)]! : r
  function shape(rule:Rule,v:unknown,p:string):void {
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
      for (const tag of tags) {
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
        for (const k of r.required!) if (!Object.hasOwn(v,k)) fail('schema',p+pointer(k),'Required')
        for (const [k,item] of Object.entries(v)) {
          if (!Object.hasOwn(r.properties!,k)) fail('schema',p+pointer(k),'Unknown field')
          shape(r.properties![k]!,item,p+pointer(k))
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
      default: throw Error('Unhandled schema rule')
    }
  }
  shape(schema,value,'')
}
