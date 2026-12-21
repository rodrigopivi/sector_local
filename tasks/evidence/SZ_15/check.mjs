import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bind} from './contract.mjs'
import {SceneSession} from '../../../src/generative/session.ts'
import {ResourceRegistry} from '../../../src/generative/resources.ts'

const path=name=>fileURLToPath(new URL(name,import.meta.url))
const read=name=>JSON.parse(readFileSync(path(name),'utf8'))
const pier=read('harbor.json')
const harbor={
  frame:'quay',revision:1,variants:new Map([['intro',['arrival',1]]]),
  ground:(x,z)=>Math.abs(x)<=12 && Math.abs(z)<=12 ? 2+x/8 : undefined,
  policy:{cityId:'harbor',capabilities:['INTERACT'],player:'visitor',follow:'trail',
    flags:[],factions:['dockworkers'],climates:['overcast'],world:['dock'],
    resources:[{kind:'material',version:1,variant:'standard',source:{type:'registered',key:'stone'}}]}
}

test('synthetic registration works without importing the Arequipa policy',()=>{
  const data=structuredClone(pier)
  const instance=bind(data,harbor)
  data.anchors[0].x=99
  assert.equal(instance.point('start').x,8)
  assert.equal(instance.point('start').y,3)
  assert.equal(instance.point('pier').y,3.25)
  assert.equal(instance.variant('intro').pack,'arrival')
  assert.throws(()=>instance.point('missing'))
  assert.throws(()=>instance.variant('../intro'))
  assert.throws(()=>{instance.policy.resources[0].source.key='other'})
  assert.throws(()=>{instance.manifest.anchors[0].x=17})
  assert.ok(!Object.isFrozen(harbor.policy.resources))
})

test('reject malformed or unregistered declarations before mounting',()=>{
  for(const patch of [
    {schemaVersion:2},{revision:0},{cityId:'elsewhere'},{frame:'plaza'},
    {spawn:'absent'},{anchors:[...pier.anchors,pier.anchors[0]]},
    {anchors:[{id:'start',x:NaN,z:0}]},{anchors:[{id:'start',x:20,z:0}]},
    {capabilities:['FPS']},{resources:['stone','stone']},{resources:['../stone']},
    {resources:['unknown']},{factions:['unknown']},{climates:[]},{parcels:['unknown']},
    {module:'https://example.invalid/entry.js'},{variants:[...pier.variants,...pier.variants]},
    {variants:[{...pier.variants[0],path:'./other'}]},{variants:[{...pier.variants[0],revision:2}]}
  ])assert.throws(()=>bind({...pier,...patch},harbor),JSON.stringify(patch))
})

async function plaza(){
  const {city}=await import('../../../src/generative/pilotCity.ts')
  return bind(read('arequipa.json'),{frame:'plaza',revision:1,policy:city,
    ground:(x,z)=>x===0&&z===35?0:undefined,
    variants:new Map([['mercaderes',['pilot.mercaderes',2]],['night',['pilot.mercaderes',2]],
      ['portales',['pilot.mercaderes',3]]])})
}

test('compiled bytes and runtime validation agree with installed policy for every pilot',async()=>{
  const instance=await plaza()
  const {prepare}=await import('../../../tools/generative/compile.mjs')
  const {packages}=await import('../../../tools/generative/packagePilot.mjs')
  const {validatePack}=await import('../../../src/generative/validate.ts')
  const output=packages()
  assert.deepEqual(Object.keys(output).sort(),instance.manifest.variants.map(v=>v.id).sort())
  for(const [key,files] of Object.entries(output)){
    const v=instance.variant(key)
    const file=path('../../../public/pilot/'+key+'/pack.json')
    const text=readFileSync(file,'utf8')
    const pack=validatePack(text,instance.policy)
    assert.deepEqual([pack.id,pack.contentVersion],[v.pack,v.revision])
    assert.equal(prepare(file,instance.policy).files.get('pack.json'),text)
    assert.equal(files.get('pack.json'),text)
    assert.throws(()=>validatePack(text,bind(pier,harbor).policy),e=>e.code==='city')
    const broken=JSON.parse(text)
    broken.catalog.resources[0].source.key='unknown'
    assert.throws(()=>validatePack(JSON.stringify(broken),instance.policy),e=>e.code==='asset')
  }
})

test('swap, failure, stale activation and repeated disposal keep city leases separate',async()=>{
  const a=await plaza(),b=bind(pier,harbor)
  const session=new SceneSession()
  const live=new Set()
  const registry=new ResourceRegistry(async key=>{
    const token={city:key.city}
    live.add(token)
    return {ownership:'owned',value:token,dispose:()=>live.delete(token)}
  })
  function stage(instance,extra=[]){
    const city=instance.manifest.cityId
    return session.prepare({city,spawn:instance.point(instance.manifest.spawn)},[
      async (draft,scope)=>{
        draft.stone=await scope.use(registry,{scope:'city',city,kind:'material',version:1,variant:'standard',key:'stone'})
      },...extra])
  }
  assert.ok((await stage(a)).activate())
  const first=session.current
  assert.equal(first.spawn.z,35)
  await assert.rejects(stage(b,[async()=>{throw Error('builder failed')}]),/builder failed/)
  assert.equal(session.current,first)
  assert.equal(registry.stats.refs,1)
  const stale=await stage(b)
  const next=await stage(b)
  assert.equal(stale.activate(),false)
  assert.equal(session.current,first)
  assert.equal(live.size,2)
  assert.ok(next.activate())
  await session.cancel()
  assert.equal(session.current.stone.city,'harbor')
  assert.equal(session.current.spawn.y,3)
  assert.ok(!live.has(first.stone))
  const cancelled=await stage(a)
  await cancelled.cancel()
  assert.equal(cancelled.activate(),false)
  assert.equal(session.current.city,'harbor')
  assert.ok((await stage(a)).activate())
  await session.cancel()
  assert.deepEqual(session.current.spawn,first.spawn)
  assert.equal(registry.stats.refs,1)
  await session.dispose()
  await session.dispose()
  assert.equal(live.size,0)
  assert.equal(registry.stats.entries,0)
  assert.equal(registry.stats.loads,registry.stats.disposals)
})

test('a late city load releases its resource without replacing a newer activation',async()=>{
  const session=new SceneSession()
  const started=Promise.withResolvers(),gate=Promise.withResolvers()
  let disposed=0
  const registry=new ResourceRegistry(async()=>{
    started.resolve()
    await gate.promise
    return {ownership:'owned',value:'late',dispose:()=>disposed++}
  })
  const pending=session.prepare(bind(pier,harbor),[async (_,scope)=>{
    await scope.use(registry,{scope:'city',city:'harbor',kind:'material',version:1,variant:'standard',key:'stone'})
  }])
  await started.promise
  const failed=assert.rejects(pending,e=>e.name==='AbortError')
  const active=await plaza()
  assert.ok((await session.prepare(active,[])).activate())
  gate.resolve()
  await failed
  assert.equal(session.current,active)
  assert.equal(disposed,1)
  assert.equal(registry.stats.refs,0)
  assert.equal(registry.stats.pending,0)
  await session.dispose()
})
