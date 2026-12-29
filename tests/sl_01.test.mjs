import test from 'node:test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {cpSync,readFileSync,mkdirSync,mkdtempSync,writeFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createServer} from 'vite'
import {installCity,manifestBytes} from '../src/generative/city/manifest.ts'
import {installArequipa} from '../src/cities/arequipa/registration.ts'
import {readManifest} from '../src/cities/arequipa/nodeManifest.mjs'
import {prepareCity} from "../src/generative/city/start.ts"
import {SceneSession} from 'gen-core'
import {ResourceRegistry} from '../src/generative/resources.ts'
import {validatePack} from '../src/generative/validate.ts'

const read=file=>readFileSync(file,'utf8')
const source=read('content/fixtures/cities/harbor.json')
const host=()=>({frame:'quay',revision:1,policy:{
  cityId:'harbor',player:'visitor',follow:'trail',flags:[],world:['dock'],
  capabilities:['INTERACT'],climates:['overcast'],factions:['dockworkers'],
  resources:[{kind:'material',version:1,variant:'standard',source:{type:'registered',key:'stone'}}]
}})
const ground=(x,z)=>x===8&&z===-4?3:3.25
const at=path=>e=>e.constructor.name==='PackError'&&e.at===path
const example='content/fixtures/gen31/mercaderes.json'

test('Harbor installs without importing any city implementation and owns frozen copies',()=>{
  const h=host(),city=installCity(source,h)
  h.policy.resources[0].source.key='changed'
  assert.equal(city.policy.resources[0].source.key,'stone')
  assert.throws(()=>{city.policy.world.push('extra')})
  assert.throws(()=>{city.variant('intro').revision=2})
  const point=city.locate(ground)
  assert.deepEqual(point(city.spawn),{id:'start',x:8,z:-4,y:3})
  assert.equal(point('pier').y,3.25)
  assert.throws(()=>point('other'),at('/anchors'))
  assert.throws(()=>city.variant('constructor'),at('/variants'))
  for(const bad of [undefined,null,NaN,Infinity,501])assert.throws(()=>city.locate(()=>bad),at('/anchors/0'))
})

test('closed city declarations reject untrusted references and malformed text',()=>{
  for(const [patch,path] of [
    [{schemaVersion:2},'/schemaVersion'],[{revision:0},'/revision'],[{cityId:'other'},'/cityId'],
    [{frame:'plaza'},'/frame'],[{spawn:'missing'},'/spawn'],[{climates:[]},'/climates'],
    [{anchors:[{id:'dock',x:1,z:2}]},'/anchors/0/id'],[{anchors:[{id:'start',x:10001,z:0}]},'/anchors/0/x'],
    [{capabilities:['FPS']},'/capabilities/0'],[{resources:['stone','stone']},'/resources/1'],
    [{resources:['../stone']},'/resources/0'],[{factions:['police']},'/factions/0'],
    [{module:'other.js'},'/module'],[{variants:[{id:'../other',pack:'a',revision:1}]},'/variants/0/id'],
    [{variants:[{id:'intro',pack:'a',revision:1,url:'other'}]},'/variants/0/url'],
    [{variants:Array(2).fill({id:'intro',pack:'a',revision:1})},'/variants/1']
  ])assert.throws(()=>installCity(JSON.stringify({...JSON.parse(source),...patch}),host()),at(path))
  assert.throws(()=>installCity('{"spawn":1,"sp\\u0061wn":2}',host()),e=>e.code==='duplicate')
  assert.throws(()=>installCity('á'.repeat(manifestBytes/2+1),host()),e=>e.code==='limit')
  const bad=host()
  bad.policy.resources.push(bad.policy.resources[0])
  assert.throws(()=>installCity(source,bad),at('/resources'))
})

test('cross-city swap rolls back failed preparation and releases isolated leases',async()=>{
  const a=installArequipa(readManifest('arequipa')),b=installCity(source,host()),session=new SceneSession()
  const registry=new ResourceRegistry(async k=>({ownership:'owned',value:{city:k.city},dispose(){}}))
  function stage(city,fail=false){
    return session.prepare({city},[async (draft,scope)=>{
      draft.stone=await scope.use(registry,{scope:'city',city:city.cityId,kind:'material',key:'stone',version:1,variant:'standard'})
      if(fail)throw Error('asset unavailable')
    }])
  }
  assert.ok((await stage(a)).activate())
  const original=session.current
  await assert.rejects(stage(b,true),/asset unavailable/)
  assert.equal(session.current,original)
  const stale=await stage(b),next=await stage(b)
  assert.equal(stale.activate(),false)
  assert.equal(registry.stats.entries,2)
  assert.ok(next.activate())
  assert.equal(session.current.stone.city,'harbor')
  assert.notEqual(session.current.stone,original.stone)
  assert.ok((await stage(a)).activate())
  assert.equal(session.current.city,a)
  for(let i=0;i<10;i++){
    for(const target of [b,a]){
      assert.ok((await stage(target)).activate())
      await session.cancel() // Drain the retired instance without touching the live scene.
      assert.equal(registry.stats.entries,1)
      assert.equal(session.current.stone.city,target.cityId)
      assert.throws(()=>target.variant(target===a?'intro':'night'),at('/variants'))
    }
  }
  await session.dispose()
  assert.equal(registry.stats.entries,0)
  assert.equal(registry.stats.loads,registry.stats.disposals)
})

test('the pack tools use the installed policy unless fixtures are asked for',()=>{
  const run=(tool,...args)=>spawnSync(process.execPath,['tools/generative/'+tool+'.mjs',...args],{encoding:'utf8'})
  mkdirSync('qa-output/SL_01',{recursive:true})
  const root=mkdtempSync('qa-output/SL_01/check-')
  // The city itself has no packs now, so the example pack asks for a flag that it does not know.
  for(const tool of ['check','compile']){
    const out=tool==='compile'?[root+'/out']:[]
    const refused=run(tool,'arequipa',example,...out)
    assert.equal(refused.status,1)
    assert.match(JSON.parse(refused.stderr).at,/^\/(catalog|records)\//)
    assert.ok(!existsSync(root+'/out'))
    const accepted=run(tool,'--fixtures','arequipa',example,...out)
    assert.equal(accepted.status,0,accepted.stderr)
  }
  assert.equal(JSON.parse(read(root+'/out/pack.json')).id,'pilot.mercaderes')
  assert.throws(()=>validatePack(read(root+'/out/pack.json'),installCity(source,host()).policy),at('/cityId'))
})

test('the CLI and the built browser entry validate the same original city bytes',async()=>{
  const {build}=await import('vite')
  mkdirSync('qa-output/SL_01',{recursive:true})
  const root=mkdtempSync('qa-output/SL_01/bytes-')
  const file='content/cities/arequipa/manifest.json'
  for(const path of ['src/cities/arequipa','src/generative','content/schema','tools/generative/compile.mjs',
    'tools/generative/check.mjs',file])
    cpSync(path,root+'/'+path,{recursive:true})
  const raw=read(file)
  const malformed=Buffer.from(raw)
  malformed[raw.indexOf('arequipa')]=255
  const alias=raw.replace('{','{"city\\u0049d":"shadow",')
  const large=raw.padEnd(manifestBytes+1)
  assert.deepEqual(JSON.parse(alias),JSON.parse(raw))
  assert.deepEqual(JSON.parse(large),JSON.parse(raw))
  for(const [i,[input,code,path]] of [
    [alias,'duplicate','/cityId'],[large,'limit',''],[malformed,'json',''],
    [raw.slice(0,-3),'json',''],[raw.padEnd(manifestBytes),null,null]
  ].entries()){
    writeFileSync(root+'/'+file,input)
    const result=spawnSync(process.execPath,[root+'/tools/generative/check.mjs','arequipa',
      example],{encoding:'utf8'})
    assert.equal(result.status,1)
    const failure=JSON.parse(result.stderr)
    if(code)assert.deepEqual([failure.code,failure.at],[code,path])
    else assert.match(failure.at,/^\/(catalog|records)\//) // The city is read, and the pack itself is checked.
    const output=await build({configFile:false,logLevel:'error',publicDir:false,
      build:{write:false,lib:{entry:root+'/src/cities/arequipa/browserCity.ts',formats:['es']}}})
    const chunk=[output].flat()[0].output.find(c=>c.isEntry)
    assert.doesNotMatch(chunk.code,/node:fs|nodeManifest/)
    const browser=root+'/browser-'+i+'.mjs'
    writeFileSync(browser,chunk.code)
    const load=import(pathToFileURL(browser).href)
    if(code)await assert.rejects(load,e=>e.code===code&&e.at===path)
    else await load
  }
})

test('browser entry resolves only registered cities and validates ground before startup',async()=>{
  const catalog=installCity(source,host())
  let calls=0
  const entry={catalog,ground:()=>({x,z})=>ground(x,z),start:()=>assert.fail('premature mount')}
  const loaders=new Map([['harbor',async()=>{calls++;return {entry}}]])
  for(const id of ['','constructor','../harbor','harbor/intro']){
    await assert.rejects(prepareCity(loaders,id),/Unknown city/)
  }
  assert.equal(calls,0)
  const prepared=await prepareCity(loaders,'harbor')
  assert.equal(calls,1)
  assert.deepEqual(prepared.spawn,{id:'start',x:8,z:-4,y:3})
  assert.equal(prepared.locate('pier').y,3.25)
  loaders.set('other',loaders.get('harbor'))
  await assert.rejects(prepareCity(loaders,'other'),/registration mismatch/)
  entry.ground=()=>({x})=>x===8?3:undefined
  await assert.rejects(prepareCity(loaders,'harbor'),at('/anchors/1'))
})
