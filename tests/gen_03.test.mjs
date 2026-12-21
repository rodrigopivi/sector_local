import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,writeFileSync,symlinkSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {validatePack} from '../src/generative/validate.ts'
import {compile} from '../tools/generative/compile.mjs'
import cities from '../content/fixtures/gen03/cities.json' with {type:'json'}

const base='content/fixtures/gen01/'
const load=name=>JSON.parse(readFileSync(base+name+'.json'))
const pilot=load('mercaderes')
const city=cities[0]
mkdirSync('qa-output/GEN_03',{recursive:true})
const tmp=mkdtempSync('qa-output/GEN_03/run-')
const run=(tool,...args)=>spawnSync(process.execPath,['tools/generative/'+tool+'.mjs','--fixtures',...args],{encoding:'utf8'})
function write(name,data) {
  const path=tmp+'/'+name
  writeFileSync(path,typeof data==='string'?data:JSON.stringify(data))
  return path
}

test('clean processes agree on both cities, including permuted declarations',()=>{
  for (const name of ['mercaderes','delta']) {
    const pack=load(name)
    const input=base+name+'.json'
    const a=tmp+'/'+name,b=a+'-again'
    const first=run('compile',pack.cityId,input,a)
    assert.equal(first.status,0,first.stderr)
    const before=readdirSync(tmp)
    const check=run('check',pack.cityId,input)
    assert.equal(check.status,0,check.stderr)
    assert.equal(check.stdout,first.stdout)
    assert.deepEqual(readdirSync(tmp),before)
    pack.records.reverse()
    pack.catalog.anchors.reverse()
    pack.catalog.resources.reverse()
    const second=run('compile',pack.cityId,write(name+'.json',pack),b)
    assert.equal(second.status,0,second.stderr)
    for (const file of ['resources.json','pack.json'])
      assert.deepEqual(readFileSync(a+'/'+file),readFileSync(b+'/'+file))
    const data=readFileSync(a+'/pack.json','utf8')
    const validated=validatePack(data,cities.find(c=>c.cityId===pack.cityId))
    assert.equal(data,JSON.stringify(validated)+'\n')
    assert.ok(Object.isFrozen(validated.records[0]))
    for (const r of pack.records) assert.deepEqual(validated.records.find(x=>x.id===r.id),r)
    assert.notEqual(run('compile',pack.cityId,input,a).status,0)
    assert.equal(readFileSync(a+'/pack.json','utf8'),data)
  }
})

test('every frozen rejection agrees across clean check and compile processes',()=>{
  for (const f of load('invalid')) {
    const p=structuredClone(pilot)
    const keys=f.path.slice(1).split('/')
    const key=keys.pop()
    keys.reduce((obj,k)=>obj[k],p)[key]=f.value
    const input=write('invalid.json',p)
    const before=readdirSync(tmp)
    const check=run('check','arequipa',input)
    const result=run('compile','arequipa',input,tmp+'/bad')
    assert.equal(check.status,1,f.path)
    assert.equal(result.status,1,f.path)
    assert.equal(check.stderr,result.stderr)
    const d=JSON.parse(result.stderr)
    assert.equal(d.file,input)
    assert.equal(d.code,f.error,f.path)
    assert.equal(d.at,f.at??f.path,f.path)
    assert.ok(d.field && d.object && d.detail)
    assert.deepEqual(readdirSync(tmp),before)
  }
})

test('host controls capabilities, declarations, slots and asset provenance',()=>{
  const reject=(mutate,at,host=city)=>{
    const p=structuredClone(pilot)
    mutate(p)
    assert.throws(()=>validatePack(JSON.stringify(p),host),{at})
  }
  reject(()=>{},'/cityId',cities[1])
  reject(()=>{},'/requiredCapabilities/0',{...city,capabilities:[]})
  reject(p=>p.catalog.factions.push('foreign'),'/catalog/factions/0')
  reject(p=>p.catalog.climates.push('morning'),'/catalog/climates/1')
  reject(p=>p.catalog.flags.push('visit.met'),'/catalog/flags/1')
  reject(p=>p.catalog.anchors.push(load('delta').catalog.anchors[0]),'/catalog/anchors/5/id')
  reject(p=>p.catalog.resources[0].source.key='timber','/catalog/resources/0/source/key')
  reject(p=>p.records.push({...p.records[0],id:'second'}),'/records/6/anchor')
  reject(p=>p.records[4].lines[0].id='stone','/records/4/lines/0/id')
  reject(p=>delete p.records[3].target,'/records/3/target')
  reject(p=>p.records=Array(129).fill(p.records[0]),'/records')
  reject(p=>p.catalog.resources=Array(129).fill(p.catalog.resources[0]),'/catalog/resources')
})

test('raw input cannot shadow names or escape field pointers',()=>{
  for (const [text,code,at] of [
    ['{"a":{"b":0,"\\u0062":1}}','duplicate','/a/b'],
    ['[','json',''],[' '.repeat(1024**2+1),'limit',''],
    [JSON.stringify({...pilot,'~/':1}),'schema','/~0~1'],
    [JSON.stringify(pilot).replace('"seed":33','"seed":1e400'),'schema','/seed']
  ]) assert.throws(()=>validatePack(text,city),{code,at})
})

test('only approved local bytes are staged and links are refused',()=>{
  const p=structuredClone(pilot)
  const r=p.catalog.resources[0]
  r.source={type:'local',path:'assets/test.webp',license:'CC0',attribution:'fixture'}
  const data=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64')
  const sha256=createHash('sha256').update(data).digest('hex')
  const host={...city,resources:[...city.resources,{...r,sha256}]}
  const input=write('local.json',p)
  const publish=()=>compile(input,host,tmp+'/local')
  const error={code:'asset',at:'/catalog/resources/0/source/path'}
  assert.throws(publish,error)
  mkdirSync(tmp+'/assets')
  writeFileSync(tmp+'/assets/test.webp','bad')
  assert.throws(publish,error)
  writeFileSync(tmp+'/assets/test.webp',data)
  assert.equal(publish().total,data.length)
  assert.deepEqual(readFileSync(tmp+'/local/assets/test.webp'),data)
  r.source.path='assets/link.webp'
  symlinkSync('test.webp',tmp+'/assets/link.webp')
  assert.throws(()=>compile(write('link.json',p),host,tmp+'/link'),error)
  const clip={...r,id:'clip',kind:'clip',source:{...r.source,path:'assets/test.ogg'}}
  const q=structuredClone(pilot)
  q.catalog.resources.push(clip)
  const audio=consent=>({...city,resources:[...city.resources,{...clip,sha256,consent}]})
  assert.throws(()=>validatePack(JSON.stringify(q),audio(false)),{code:'asset'})
  assert.doesNotThrow(()=>validatePack(JSON.stringify(q),audio(true)))
})
