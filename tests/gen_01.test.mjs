import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import ts from 'typescript'
import {outputs} from '../content/schema/define.mjs'

const load = file => JSON.parse(readFileSync(file,'utf8'))
const schema = load('content/schema/pack.v1.schema.json')
const [pilot, delta, cases] = ['mercaderes','delta','invalid'].map(name =>
  load('content/fixtures/gen01/'+name+'.json'))

function mutate({path,value}) {
  const pack = structuredClone(pilot)
  const keys = path.slice(1).split('/')
  const key = keys.pop()
  keys.reduce((obj,k)=>obj[k],pack)[key] = value
  return pack
}

test('regeneration is clean and both complete fixtures satisfy the strict Pack type',()=>{
  for (const [file,expected] of Object.entries(outputs))
    assert.equal(readFileSync(file,'utf8'),expected,file)
  const file = resolve('content/schema/fixture-check.ts')
  const code = [
    "import type {Pack} from '../../src/generative/contracts'",
    ...[pilot,delta].map(pack=>'('+JSON.stringify(pack)+' as const satisfies Pack);'),
    'declare const pack: Pack',
    '// @ts-expect-error immutable after validation',
    'pack.records.push(pack.records[0]!)',
    '// @ts-expect-error no executable mission actions',
    'const action: Pack["requiredCapabilities"][number] = "EXEC"',
  ].join('\n')
  const options = {strict:true,exactOptionalPropertyTypes:true,noUncheckedIndexedAccess:true,
    noEmit:true,types:[],target:ts.ScriptTarget.ES2022,skipLibCheck:true}
  const host = ts.createCompilerHost(options)
  const get = host.getSourceFile.bind(host)
  host.getSourceFile = (path,...rest) => path===file ?
    ts.createSourceFile(file,code,options.target) : get(path,...rest)
  const errors = ts.getPreEmitDiagnostics(ts.createProgram([file],options,host))
  assert.deepEqual(errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[])
})

// Test-only oracle for the closed schema subset used in v1. GEN_03 owns the compiler.
function shape(rule,value,path='') {
  const fail = () => {throw {error:'schema',at:path}}
  if (rule.$ref) return shape(schema.$defs[rule.$ref.split('/').at(-1)],value,path)
  if ('const' in rule) return value===rule.const ? undefined : fail()
  if (rule.enum) return rule.enum.includes(value) ? undefined : fail()
  if (rule.oneOf) {
    const variants = rule.oneOf.map(r=>r.$ref ? schema.$defs[r.$ref.split('/').at(-1)] : r)
    for (const discriminator of ['kind','frame','type','on','finish']) {
      if (!variants.some(v=>v.properties?.[discriminator])) continue
      if (!Object.hasOwn(value??{},discriminator)) continue
      const selected = variants.find(v=>v.properties?.[discriminator]?.const===value[discriminator])
      if (!selected) throw {error:'schema',at:path+'/'+discriminator}
      return shape(selected,value,path)
    }
    if (variants.some(v=>v.const===null)) return value===null ? undefined : shape(variants[0],value,path)
    fail()
  }
  switch (rule.type) {
    case 'object':
      if (!value || typeof value!=='object' || Array.isArray(value)) fail()
      for (const key of rule.required) if (!Object.hasOwn(value,key)) throw {error:'schema',at:path+'/'+key}
      for (const [k,v] of Object.entries(value)) {
        if (!Object.hasOwn(rule.properties,k)) throw {error:'schema',at:path+'/'+k}
        shape(rule.properties[k],v,path+'/'+k)
      }
      break
    case 'array':
      if (!Array.isArray(value) || value.length<rule.minItems || value.length>rule.maxItems) fail()
      if (rule.uniqueItems && new Set(value).size!==value.length) fail()
      value.forEach((v,i)=>shape(rule.items,v,path+'/'+i))
      break
    case 'string':
      if (typeof value!=='string' || [...value].length<rule.minLength ||
          [...value].length>rule.maxLength || !new RegExp(rule.pattern).test(value)) fail()
      break
    case 'integer':
    case 'number':
      if (!Number.isFinite(value) || (rule.type==='integer' && !Number.isInteger(value)) ||
          value<rule.minimum || value>rule.maximum) fail()
      break
    default: throw Error('Unknown schema keyword '+rule.type)
  }
}

function check(pack) {
  shape(schema,pack)
  const index = new Map()
  const fail = (error,at) => {throw {error,at}}
  function declare(id,kind,at) {
    if (index.has(id)) fail('duplicate',at)
    index.set(id,kind)
  }
  function need(id,at,...kinds) {
    if (!index.has(id)) fail('missing',at)
    if (!kinds.includes(index.get(id))) fail('kind',at)
  }
  const c = pack.catalog
  for (const key of ['player','follow']) declare(c[key],key,'/catalog/'+key)
  for (const key of ['flags','climates','factions'])
    c[key].forEach((id,i)=>declare(id,key,'/catalog/'+key+'/'+i))
  c.resources.forEach((r,i)=>declare(r.id,r.kind,'/catalog/resources/'+i+'/id'))
  c.anchors.forEach((a,i)=>declare(a.id,'anchor','/catalog/anchors/'+i+'/id'))
  pack.records.forEach((r,i)=>declare(r.id,r.kind,'/records/'+i+'/id'))
  const parents = new Map()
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
          declare(l.id,'line',q+'id')
          need(l.speaker,q+'speaker','resident','player')
          if (l.clip) need(l.clip,q+'clip','clip')
        })
        break
      case 'mission':
        need(r.triggerZone,p+'triggerZone','anchor')
        need(r.unlockReward.id,p+'unlockReward/id','flags')
        if (r.weatherOverride!==null) {
          need(r.weatherOverride,p+'weatherOverride','climates')
          fail('unsupported',p+'weatherOverride')
        }
        mission(r,p,need,fail)
    }
  })
  for (const {id} of pack.records) {
    const seen = new Set([id])
    let cursor = id
    while (parents.has(cursor)) {
      const [parent,path] = parents.get(cursor)
      if (seen.has(parent)) fail('cycle',path)
      seen.add(parent)
      cursor=parent
    }
  }
  return index
}

function mission(r,p,need,fail) {
  const steps = new Map()
  r.steps.forEach((s,j)=>{
    const path=p+'steps/'+j+'/'
    if (steps.has(s.id)) fail('duplicate',path+'id')
    steps.set(s.id,{s,path})
  })
  const seen = new Set()
  let id=r.start, edge=p+'start'
  const route=[]
  while (true) {
    if (seen.has(id)) fail('cycle',edge)
    if (!steps.has(id)) fail('missing',edge)
    seen.add(id)
    const {s,path}=steps.get(id)
    route.push(s)
    if (s.finish) break
    if (s.on==='enter') {
      need(s.target,path+'target','anchor')
      if (s.target!==r.triggerZone) fail('trigger',path+'target')
    } else if (s.on==='interact') {
      need(s.target,path+'target','resident')
      need(s.dialogue,path+'dialogue','dialogue')
      need(s.shot,path+'shot','camera')
    } else {
      need(s.target,path+'target','dialogue')
      if (route.at(-2)?.dialogue!==s.target) fail('dialogue',path+'target')
    }
    id=s.next
    edge=path+'next'
  }
  for (const [key,{path}] of steps) if (!seen.has(key)) fail('unreachable',path+'id')
  if (route.map(s=>s.on??'finish').join('/')!=='enter/interact/dialogueComplete/finish')
    fail('unsupported',p+'steps')
}

test('planning example and synthetic city resolve independently in any record order',()=>{
  const {catalog,...original}=pilot
  assert.deepEqual(original,load('tasks/generative/pilot.example.json'))
  const ids=check(pilot)
  for (const id of check(delta).keys()) assert.ok(!ids.has(id),id)
  for (const pack of [pilot,delta]) check({...pack,records:[...pack.records].reverse()})
})

for (const fixture of cases) test(fixture.error+' at '+fixture.path,()=>{
  const pack=mutate(fixture)
  if (fixture.error!=='schema') shape(schema,pack)
  assert.throws(()=>check(pack),{error:fixture.error,at:fixture.at??fixture.path})
})

test('limits admit boundary values and optional cues without opening the vocabulary',()=>{
  const pack=structuredClone(delta)
  pack.seed=4294967295
  pack.catalog.anchors[0].yaw=-Math.PI
  pack.records[3].fovDegrees=90
  pack.records[3].blendSeconds=3
  pack.catalog.resources.push({kind:'clip',id:'clip.hello',version:1,variant:'es',
    source:{type:'local',path:'assets/speech/hello.ogg',license:'fixture',attribution:'test'}})
  pack.records[4].lines[0].clip='clip.hello'
  check(pack)
  pack.records[4].lines[0].text.es='x'.repeat(281)
  assert.throws(()=>check(pack),{error:'schema',at:'/records/4/lines/0/text/es'})
})

test('removing mandatory fields, changing record kinds and oversized lists fail locally',()=>{
  const pack=structuredClone(pilot)
  delete pack.records[0].anchor
  assert.throws(()=>check(pack),{error:'schema',at:'/records/0/anchor'})
  assert.throws(()=>check(mutate({path:'/records/0/kind',value:'plugin'})),
    {error:'schema',at:'/records/0/kind'})
  assert.throws(()=>check({...pilot,records:Array(129).fill(pilot.records[0])}),
    {error:'schema',at:'/records'})
})
