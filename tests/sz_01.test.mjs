import test from 'node:test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {cpSync,readFileSync,mkdirSync,mkdtempSync,writeFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createServer} from 'vite'
import {installCity,manifestBytes} from '../src/generative/city/manifest.ts'
import {prepareCity} from "../src/generative/city/start.ts"
import {SceneSession} from 'gen-core'
import {ResourceRegistry} from '../src/generative/resources.ts'
import {maxPackBytes,validatePack} from '../src/generative/validate.ts'

const read=file=>readFileSync(file,'utf8')
const source=read('content/fixtures/cities/harbor.json')
const host=()=>({frame:'quay',revision:1,policy:{
  cityId:'harbor',player:'visitor',follow:'trail',flags:[],world:['dock'],
  capabilities:['INTERACT'],climates:['overcast'],factions:['dockworkers'],
  resources:[{kind:'material',version:1,variant:'standard',source:{type:'registered',key:'stone'}}]
}})
const ground=(x,z)=>x===8&&z===-4?3:3.25
const at=path=>e=>e.constructor.name==='PackError'&&e.at===path
const published=id=>read('public/pilot/'+id+'/pack.json')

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
  const {installed:a}=await import('../src/generative/pilotCity.ts')
  const b=installCity(source,host()),session=new SceneSession()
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
      assert.throws(()=>target.variant(target===a?'intro':'portales'),at('/variants'))
    }
  }
  await session.dispose()
  assert.equal(registry.stats.entries,0)
  assert.equal(registry.stats.loads,registry.stats.disposals)
})

test('compiler and packager use the installed policy unless fixtures are explicitly requested',async()=>{
  const {city,installed}=await import('../src/generative/pilotCity.ts')
  const {packages}=await import('../tools/generative/packagePilot.mjs')
  const run=(tool,...args)=>spawnSync(process.execPath,['tools/generative/'+tool+'.mjs',...args],{encoding:'utf8'})
  mkdirSync('qa-output/SZ_01',{recursive:true})
  const root=mkdtempSync('qa-output/SZ_01/check-'),output=packages()
  assert.deepEqual(Object.keys(output).sort(),['mercaderes','night','portales'])
  for(const {id,pack,revision} of installed.variants){
    const input='public/pilot/'+id+'/pack.json',text=read(input)
    const checked=validatePack(text,city)
    assert.deepEqual([checked.id,checked.contentVersion],[pack,revision])
    assert.equal(output[id].get('pack.json'),text)
    const result=run('compile','arequipa',input,root+'/'+id)
    assert.equal(result.status,0,result.stderr)
    assert.equal(read(root+'/'+id+'/pack.json'),text)
    assert.equal(run('check','arequipa',input).stdout,result.stdout)
    assert.notEqual(run('check','--fixtures','arequipa',input).status,0)
    assert.throws(()=>validatePack(text,installCity(source,host()).policy),at('/cityId'))
  }
  const pack=JSON.parse(published('mercaderes')),wrongResource=structuredClone(pack)
  wrongResource.catalog.resources[0].source.key='other'
  const variants=pathToFileURL(root+'/')
  for(const [invalid,path] of [
    [wrongResource,'/catalog/resources/0/source/key'],
    [{...pack,id:'other'},'/id'],[{...pack,contentVersion:1},'/contentVersion']
  ]){
    const input=root+'/portales.json'
    writeFileSync(input,JSON.stringify(invalid))
    assert.throws(()=>packages(variants),at(path))
    const result=run('compile','arequipa',input,root+'/out')
    assert.equal(result.status,1)
    assert.equal(JSON.parse(result.stderr).at,path)
    assert.ok(!existsSync(root+'/out'))
  }
  const newer=read('tasks/evidence/QA_28/variant.json')
  writeFileSync(root+'/portales.json',newer)
  assert.equal(run('check','arequipa',root+'/portales.json').status,0)
  assert.equal(JSON.parse(packages(variants).portales.get('pack.json')).contentVersion,4)
})

test('selector uses installed variants only and preserves data-only upgrades',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/SZ_01/vite',logLevel:'error'})
  t.after(()=>server.close())
  const {pilot}=await server.ssrLoadModule('/src/generative/pilot.ts')
  const calls=[]
  let data
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url)
    return new Response(data??read('public/'+url))
  })
  for(const name of ['unknown','../other','constructor','https://other'])await assert.rejects(pilot(name,false),at('/variants'))
  assert.deepEqual(calls,[])
  for(const [name,night,key] of [['',false,'mercaderes'],['mercaderes',true,'night'],['portales',true,'portales']]){
    await (await pilot(name,night)).dispose()
    assert.equal(calls.at(-1),'./pilot/'+key+'/pack.json')
  }
  data=read('tasks/evidence/QA_28/variant.json')
  await (await pilot('portales',false)).dispose()
  const invalid=JSON.parse(published('mercaderes'))
  invalid.catalog.resources[0].source.key='other'
  data=JSON.stringify(invalid)
  await assert.rejects(pilot('mercaderes',false),at('/catalog/resources/0/source/key'))
  data=published('mercaderes')
  await assert.rejects(pilot('portales',false),at('/contentVersion'))
  data=JSON.stringify({...JSON.parse(data),id:'other'})
  await assert.rejects(pilot('mercaderes',false),at('/id'))
})

test('the browser bundle for shared greeting services has no city builders or pilot data',async()=>{
  const {build}=await import('vite')
  const result=await build({configFile:false,logLevel:'error',publicDir:false,
    build:{write:false,minify:false,lib:{entry:'src/generative/city/encounter.ts',formats:['es']},
      rollupOptions:{external:['three/webgpu']}}})
  const chunks=[result].flat().flatMap(r=>r.output).filter(c=>c.type==='chunk')
  const modules=chunks.flatMap(c=>Object.keys(c.modules))
  assert.ok(modules.some(m=>m.endsWith('/city/clearance.ts')))
  for(const file of modules)assert.ok(file.includes('/src/generative/')||file.includes('/packages/gen-core/src/'),file)
  for(const chunk of chunks)assert.doesNotMatch(chunk.code,/arequipa|mercaderes|keeper\.pilot|shot\.keeper/i)
})

test('market instances isolate placement, appearance, parking and camera clearance',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/SZ_01/instances',logLevel:'error'})
  t.after(()=>server.close())
  const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
  const {createMarket}=await load('cities/arequipa/market')
  const {marketSite}=await load('generative/adapters/frontage')
  const {marketParking}=await load('generative/adapters/bicycle')
  const {residentAppearance}=await load('generative/adapters/resident')
  const {parse}=await load('residents/model')
  const T=await server.ssrLoadModule('three/webgpu')
  const text=published('mercaderes'),base=createMarket().plan(text)
  const reject=options=>assert.throws(()=>createMarket(options).plan(text),e=>!!e.code&&!!e.at)
  reject({site:{...marketSite,parcels:[]}})
  reject({site:{...marketSite,ground:()=>undefined}})
  reject({appearance:{...residentAppearance,FACES:[]}})
  t.mock.method(globalThis,'fetch',async()=>new Response(text))
  const occupied=createMarket({parking:{...marketParking,parkedBicycles:[{id:'bike.pilot'}]}})
  await assert.rejects(occupied.pilot('',false),at('/records/bike.pilot/id'))

  let checks=0,locks=0,parked=0,entry
  const isolated=createMarket({
    clearance:()=>{checks++;return 0},
    parking:{...marketParking,parkedBlock:b=>{parked++;return marketParking.parkedBlock(b)}}
  })
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1.6,.25,42000)
  const materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
  const crowd={root:new T.Group(),meshes:[{material:materials}],blocks:[]}
  const walk={onFoot:true,feet:{x:120.877,y:-.01,z:-69.506},blocks:[],
    install:e=>{entry=e;return ()=>{entry=undefined}},
    suspend:()=>{locks++;return ()=>locks--},announce:()=>{}}
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window;for(const m of materials)m.dispose()})
  const warn=t.mock.method(console,'warn',()=>{})
  const pilot=await isolated.pilot('',false)
  pilot.onShared(parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer))
  const session=await pilot.mount({scene,crowd,walk,camera,reduced:()=>true,compile:async()=>{}})
  try{
    assert.equal(parked,1)
    assert.equal(entry.prompt(),'Saludar')
    assert.ok(entry.interact())
    assert.ok(checks>0)
    assert.equal(locks,0)
    assert.equal(warn.mock.calls[0].arguments[0].message,'Vista obstruida')
    assert.equal(entry.prompt(),'Saludar')
  }finally{await session.dispose()}
  assert.equal(entry,undefined)
  assert.equal(crowd.blocks.length,0)
  assert.equal(scene.children.length,0)
  assert.deepEqual(createMarket().plan(text),base)
})

test('lazy city selection pins registrations, rejects mismatches and supersedes a slow import',async()=>{
  const {citySession}=await import('../src/generative/city/session.ts')
  const catalog=installCity(source,host())
  let loads=0,prepared=0,released=0
  const adapter={catalog,ground,async prepare(selection,scope){
    prepared++
    scope.defer(()=>released++)
    return selection.locate('pier')
  }}
  const slow=Promise.withResolvers(),started=Promise.withResolvers()
  const entries=new Map([
    ['harbor',async()=>{loads++;return adapter}],
    ['other',async()=>adapter]
  ])
  const session=citySession(entries)
  entries.clear()
  await assert.rejects(session.prepare('constructor','intro'),at('/cityId'))
  assert.equal(loads,0)
  await assert.rejects(session.prepare('other','intro'),at('/cityId'))
  await assert.rejects(session.prepare('harbor','portales'),at('/variants'))
  assert.equal(prepared,0)
  assert.ok((await session.prepare('harbor','intro')).activate())
  assert.equal(session.current.instance.y,3.25)
  assert.equal(session.current.spawn.y,3)
  const ticket=await session.prepare('harbor','intro')
  await assert.rejects(session.prepare('unknown','intro'),at('/cityId'))
  assert.equal(ticket.activate(),false)
  await session.dispose()
  assert.equal(released,2)
  assert.equal(session.current,undefined)

  const race=citySession(new Map([['harbor',async()=>{started.resolve();return slow.promise}]]))
  const pending=assert.rejects(race.prepare('harbor','intro'),{name:'AbortError'})
  await started.promise
  const closing=race.dispose()
  slow.resolve(adapter)
  await Promise.all([pending,closing])
  assert.equal(prepared,2)
})

test('city session browser build includes only shared code and the pack schema',async()=>{
  const {build}=await import('vite')
  const result=await build({configFile:false,logLevel:'error',publicDir:false,
    build:{write:false,lib:{entry:'src/generative/city/session.ts',formats:['es']}}})
  const chunks=[result].flat().flatMap(r=>r.output).filter(c=>c.type==='chunk')
  assert.equal(chunks.length,1)
  for(const file of Object.keys(chunks[0].modules))
    assert.ok(file.includes('/src/generative/')||file.includes('/packages/gen-core/src/')||file.endsWith('/content/schema/pack.v1.schema.json'),file)
  assert.deepEqual(chunks[0].imports,[])
  assert.deepEqual(chunks[0].dynamicImports,[])
  assert.doesNotMatch(chunks[0].code,/arequipa|mercaderes|harbor|dockworkers/i)
})

test('production pilot resolves city ground before fetch and releases a cancelled mount exactly once',{timeout:10000},async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/SZ_01/cancel',logLevel:'error'})
  t.after(()=>server.close())
  const {createMarket}=await server.ssrLoadModule('/src/cities/arequipa/market.ts')
  const {pilotBicycle}=await server.ssrLoadModule('/src/generative/adapters/bicycle.ts')
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(published('mercaderes')))
  await assert.rejects(createMarket({ground:()=>()=>undefined}).pilot('',false),at('/anchors/0'))
  assert.equal(fetch.mock.callCount(),0)
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window})
  let geometries=0,materials=0
  const market=createMarket({bicycleFactory(...args){
    const bike=pilotBicycle(...args)
    bike.mesh.geometry.addEventListener('dispose',()=>geometries++)
    bike.mesh.material.addEventListener('dispose',()=>materials++)
    return bike
  }})
  for(const mode of ['unmounted','waiting','pagehide','timeout']){
    const pilot=await market.pilot('',false)
    const baseline=geometries
    let expire
    if(mode==='timeout'){
      t.mock.method(globalThis,'setTimeout',(callback,ms)=>{
        assert.equal(ms,15000)
        expire=callback
        return undefined
      })
    }
    const pending=mode==='unmounted'?null:assert.rejects(pilot.mount({}),
      mode==='timeout'?/No se pudo cargar el comerciante/:{name:'AbortError'})
    await Promise.resolve()
    if(mode==='timeout'){
      assert.ok(expire)
      expire()
      pilot.onShared({late:true})
    }else if(mode==='pagehide')window.dispatchEvent(new Event('pagehide'))
    else await pilot.dispose()
    await pending
    await pilot.dispose()
    assert.deepEqual([geometries,materials],[baseline+1,baseline+1],mode)
    await assert.rejects(pilot.mount({}),/already used/)
  }
})

test('a failing walk cleanup cannot leave crowd obstacles or remove another scene’s blockers',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/SZ_01/retire',logLevel:'error'})
  t.after(()=>server.close())
  const {pilot}=await server.ssrLoadModule('/src/generative/pilot.ts')
  const {parse}=await server.ssrLoadModule('/src/residents/model.ts')
  const T=await server.ssrLoadModule('three/webgpu')
  const materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window;for(const m of materials)m.dispose()})
  t.mock.method(globalThis,'fetch',async()=>new Response(published('mercaderes')))
  const failure=Error('walk cleanup')
  const report=t.mock.method(console,'error',()=>{})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const other={x:1,z:2}
  const crowd={root:new T.Group(),meshes:[{material:materials}],blocks:[other]}
  const walk={install:()=>()=>{throw failure}}
  const p=await pilot('mercaderes',false)
  p.onShared(parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer))
  const active=await p.mount({scene,camera,walk,crowd,reduced:()=>true,compile:async()=>{}})
  assert.equal(crowd.blocks.length,3)
  await Promise.all([active.dispose(),p.dispose()])
  assert.deepEqual(crowd.blocks,[other])
  assert.equal(scene.children.length,0)
  assert.equal(report.mock.callCount(),1)
  assert.equal(report.mock.calls[0].arguments[0],failure)
})

test('a late market response after cancellation cannot build a bicycle or replace the live city',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/SZ_01/supersede',logLevel:'error'})
  t.after(()=>server.close())
  const {createMarket}=await server.ssrLoadModule('/src/cities/arequipa/market.ts')
  const {citySession}=await import('../src/generative/city/session.ts')
  const started=Promise.withResolvers(),late=Promise.withResolvers()
  const bikes=[],retired=[]
  const {stage}=createMarket({bicycleFactory:()=>{
    const id=bikes.length
    bikes.push(id)
    return {dispose:()=>retired.push(id)}
  }})
  t.mock.method(globalThis,'fetch',async(url,{signal})=>{
    if(url.includes('/night/')){
      started.resolve(signal)
      return late.promise
    }
    return new Response(read('public/'+url))
  })
  const session=citySession(new Map([['arequipa',stage]]))
  assert.ok((await session.prepare('arequipa','mercaderes')).activate())
  const original=session.current
  const pending=assert.rejects(session.prepare('arequipa','night'),{name:'AbortError'})
  const signal=await started.promise
  const next=await session.prepare('arequipa','portales')
  assert.equal(signal.aborted,true)
  assert.equal(session.current,original)
  assert.ok(next.activate())
  late.resolve(new Response(published('night')))
  await pending
  assert.equal(session.current.variant.id,'portales')
  assert.deepEqual(bikes,[0,1])
  assert.deepEqual(retired,[0])
  await session.dispose()
  assert.deepEqual(retired,[0,1])
})

test('the CLI, packager and built browser entry validate the same original city bytes',async()=>{
  const {build}=await import('vite')
  mkdirSync('qa-output/SZ_01',{recursive:true})
  const root=mkdtempSync('qa-output/SZ_01/bytes-')
  const file='content/cities/arequipa/manifest.json'
  for(const path of ['src/cities/arequipa','src/generative','content/schema','tools/generative/compile.mjs',
    'tools/generative/packagePilot.mjs','tools/generative/check.mjs','content/pilot',file])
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
      'public/pilot/mercaderes/pack.json'],{encoding:'utf8'})
    if(code){
      assert.equal(result.status,1,result.stderr)
      const failure=JSON.parse(result.stderr)
      assert.deepEqual([failure.code,failure.at],[code,path])
    }else assert.equal(result.status,0,result.stderr)
    const output=await build({configFile:false,logLevel:'error',publicDir:false,
      build:{write:false,lib:{entry:root+'/src/cities/arequipa/browserCity.ts',formats:['es']}}})
    const chunk=[output].flat()[0].output.find(c=>c.isEntry)
    assert.doesNotMatch(chunk.code,/node:fs|nodeManifest/)
    const browser=root+'/browser-'+i+'.mjs'
    writeFileSync(browser,chunk.code)
    for(const entry of [browser,root+'/tools/generative/packagePilot.mjs']){
      const load=import(pathToFileURL(entry).href+'?case='+i)
      if(code)await assert.rejects(load,e=>e.code===code&&e.at===path)
      else await load
    }
  }
  const {assemble,evening}=await import(pathToFileURL(root+'/tools/generative/packagePilot.mjs').href)
  const day=assemble()
  assert.deepEqual(day,JSON.parse(published('mercaderes')))
  assert.deepEqual(evening(day),JSON.parse(published('night')))
  for(const [name,field,run] of [['keeper','record',assemble],['variants/night','outfit',()=>evening(day)]]){
    const path=root+'/content/pilot/'+name+'.json'
    writeFileSync(path,read(path).replace('{','{"'+field+'":null,'))
    assert.throws(run,e=>e.code==='duplicate'&&e.at==='/'+field)
    writeFileSync(path,Buffer.from([255]))
    assert.throws(run,e=>e.code==='json')
  }
})

test('market streaming rejects corrupt, missing and oversized bodies without replacing a live city', {timeout:15000},async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/SZ_01/streaming',logLevel:'error'})
  t.after(()=>server.close())
  const {createMarket}=await server.ssrLoadModule('/src/cities/arequipa/market.ts')
  const {citySession}=await import('../src/generative/city/session.ts')
  const created=[],freed=[]
  const {stage}=createMarket({bicycleFactory:()=>{
    const id=created.length
    created.push(id)
    return {dispose:()=>freed.push(id)}
  }})
  const session=citySession(new Map([['arequipa',stage]]))
  const prepare=()=>session.prepare('arequipa','mercaderes')
  const valid=Buffer.from(published('mercaderes'))
  let response
  t.mock.method(globalThis,'fetch',async()=>response)
  const padded=Buffer.alloc(maxPackBytes,32)
  valid.copy(padded)
  const split=valid.findIndex(b=>b>=192)+1
  assert.ok(split>0)
  response=new Response(new ReadableStream({start(c){
    c.enqueue(padded.subarray(0,split))
    c.enqueue(padded.subarray(split))
    c.close()
  }}))
  assert.ok((await prepare()).activate())
  const live=session.current
  const corrupt=Buffer.from(valid)
  corrupt[split-1]=255
  let cancelled=0
  const unfinished=chunks=>new ReadableStream({
    start(c){for(const chunk of chunks)c.enqueue(chunk)},
    cancel(){cancelled++}
  })
  for(const [body,check] of [
    [new Response(corrupt),e=>e.code==='json'],
    [new Response(valid.subarray(0,99)),e=>e.code==='json'],
    [new Response(null,{status:204}),e=>e.code==='json'],
    [new Response(unfinished([]),{status:404}),/HTTP 404/],
    [new Response(unfinished([padded,Uint8Array.of(32)]),{headers:{'Content-Length':'1'}}),e=>e.code==='limit']
  ]){
    response=body
    await assert.rejects(prepare(),check)
    assert.equal(session.current,live)
    assert.equal(body.body?.locked??false,false)
  }
  assert.equal(cancelled,2)
  const aborted=[]
  for(let i=0;i<50;i++){
    const started=Promise.withResolvers()
    response=new Response(new ReadableStream({
      pull(){started.resolve()},
      cancel(){cancelled++}
    },{highWaterMark:0}))
    aborted.push(assert.rejects(prepare(),{name:'AbortError'}))
    await started.promise
    assert.equal(session.current,live)
  }
  response=new Response(valid)
  const next=await prepare()
  await Promise.all(aborted)
  assert.equal(cancelled,52)
  assert.deepEqual(created,[0,1])
  assert.deepEqual(freed,[])
  assert.ok(next.activate())
  await session.dispose()
  assert.deepEqual(freed,[0,1])
  assert.equal(session.current,undefined)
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
