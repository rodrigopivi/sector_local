import test from 'node:test'
import assert from 'node:assert/strict'
import {getEventListeners} from 'node:events'
import {ResourceRegistry} from '../src/generative/resources.ts'
import {SceneSession} from '../src/generative/session.ts'

const key={scope:'city',city:'arequipa',kind:'material',key:'stone',version:1,variant:'standard'}
const owned=(value,dispose=()=>{})=>({ownership:'owned',value,dispose})
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const aborted={name:'AbortError'}

test('two pending consumers share a load, even after one attempt is superseded',async()=>{
  const gate=Promise.withResolvers()
  const session=new SceneSession()
  let disposed=0
  const registry=new ResourceRegistry(async()=>owned(await gate.promise,()=>disposed++))
  const pass=async (scene,scope)=>{scene.stone=await scope.use(registry,key)}
  const stale={}
  const rejected=assert.rejects(session.prepare(stale,[pass]),aborted)
  await tick()
  const next={}
  const pending=session.prepare(next,[pass])
  await tick()
  assert.deepEqual(registry.stats,{loads:1,entries:1,refs:2,pending:1,failures:0,disposals:0})
  const material={}
  gate.resolve(material)
  const ticket=await pending
  await rejected
  assert.equal(stale.stone,undefined)
  assert.equal(session.current,undefined)
  assert.equal(ticket.activate(),true)
  assert.equal(ticket.activate(),false)
  assert.equal(session.current.stone,material)
  assert.equal(registry.stats.refs,1)
  await ticket.cancel()
  assert.equal(disposed,0)
  await session.dispose()
  assert.equal(disposed,1)
})

test('a late pass holds its leases and undo stack through sibling failure',async()=>{
  const session=new SceneSession()
  const live={walk:()=>42}
  const first=await session.prepare(live,[])
  first.activate()
  const events=[]
  const registry=new ResourceRegistry(async()=>owned({},()=>events.push('material')))
  const bad=Promise.withResolvers(), late=Promise.withResolvers()
  const failure=Error('camera.fovDegrees')
  let signal
  const pending=session.prepare({},[
    async (_,scope)=>{
      signal=scope.signal
      await scope.use(registry,key)
      scope.defer(()=>events.push('listener'))
    },
    async ()=>bad.promise,
    async (_,scope)=>{
      await late.promise
      scope.defer(()=>events.push('late'))
    }
  ])
  const failed=assert.rejects(pending,e=>e===failure)
  await tick()
  bad.reject(failure)
  await tick()
  assert.equal(signal.aborted,true)
  assert.equal(registry.stats.refs,1)
  assert.deepEqual(events,[])
  assert.equal(session.current.walk(),42)
  late.resolve()
  await failed
  assert.deepEqual(events,['late','listener','material'])
  assert.equal(session.current,live)
  await session.dispose()
})

test('Promise.all early rejection drains late acquisitions and retries failed keys',async()=>{
  const slow=Promise.withResolvers()
  const session=new SceneSession()
  let missing=true
  const registry=new ResourceRegistry(async k=>{
    if (k.key==='stone') await slow.promise
    else if (missing) throw Error('missing marble')
    return owned({})
  })
  const pass=async (_,scope)=>{
    await Promise.all([scope.use(registry,key),scope.use(registry,{...key,key:'marble'})])
  }
  let settled=false
  const failed=assert.rejects(session.prepare({},[pass]),/missing marble/).then(()=>{settled=true})
  await tick()
  assert.equal(settled,false)
  assert.equal(registry.stats.pending,1)
  slow.resolve()
  await failed
  assert.deepEqual(registry.stats,{entries:0,refs:0,pending:0,loads:2,failures:1,disposals:1})
  missing=false
  const ticket=await session.prepare({},[pass])
  await Promise.all([ticket.cancel(),session.cancel(),session.cancel()])
  assert.equal(ticket.activate(),false)
  assert.equal(registry.stats.disposals,3)
  await session.dispose()
})

test('stale prepared tickets cannot replace or cancel a newer candidate',async()=>{
  const session=new SceneSession()
  const old=await session.prepare('old',[])
  const next=await session.prepare('next',[])
  await old.cancel()
  assert.equal(old.activate(),false)
  assert.equal(next.activate(),true)
  const cancelled=await session.prepare('cancelled',[])
  await cancelled.cancel()
  assert.equal(cancelled.activate(),false)
  assert.equal(session.current,'next')
  await session.dispose()
  await assert.rejects(session.prepare('later',[]),/disposed/)
})

test('ten replacements preserve material identity and release all listeners',async t=>{
  const bus=new EventTarget()
  const session=new SceneSession()
  let hits=0
  const registry=new ResourceRegistry(async()=>owned({}))
  const pass=async (scene,scope)=>{
    scene.material=await scope.use(registry,key)
    const handler=()=>hits++
    bus.addEventListener('visit',handler,{signal:scope.signal})
  }
  let original
  for (let i=0;i<10;i++) {
    const ticket=await session.prepare({},[pass,pass])
    assert.equal(ticket.activate(),true)
    await tick()
    original??=session.current.material
    assert.equal(session.current.material,original)
    assert.equal(registry.stats.refs,2)
    assert.equal(getEventListeners(bus,'visit').length,2)
    bus.dispatchEvent(new Event('visit'))
  }
  assert.equal(hits,20)
  await Promise.all([session.dispose(),session.dispose()])
  assert.equal(session.current,undefined)
  assert.equal(getEventListeners(bus,'visit').length,0)
  assert.deepEqual(registry.stats,{entries:0,refs:0,loads:1,failures:0,disposals:1,pending:0})
  t.diagnostic(JSON.stringify(registry.stats))
})

test('immutable bindings isolate city, library, version, variant and local revisions',async()=>{
  const registry=new ResourceRegistry(async k=>({ownership:'borrowed',value:k}))
  const local={scope:'local',city:key.city,kind:key.kind,version:1,variant:key.variant,
    pack:'pilot',revision:1,path:'assets/test.webp',sha256:'a'.repeat(64)}
  const keys=[key,{...key,city:'delta'},{...key,scope:'library'},{...key,version:2},
    {...key,variant:'dark'},local,{...local,revision:2},{...local,sha256:'b'.repeat(64)}]
  const leases=await Promise.all(keys.map(k=>registry.acquire(k)))
  assert.equal(registry.stats.entries,keys.length)
  for (const lease of leases) {
    assert.ok(Object.isFrozen(lease.value))
    lease.release()
    lease.release()
  }
  assert.equal(registry.stats.entries,0)
  assert.equal(registry.stats.disposals,0)
})

test('dispose drains superseded work and still frees assets after cleanup errors',async()=>{
  const errors=[]
  const session=new SceneSession(e=>errors.push(e.message))
  const slow=Promise.withResolvers()
  const registry=new ResourceRegistry(async()=>owned({}))
  const stale=assert.rejects(session.prepare({},[async (_,scope)=>{
    await scope.use(registry,key)
    await slow.promise
    scope.defer(()=>{throw Error('undo')})
  }]),aborted)
  await tick()
  const ready=await session.prepare({},[])
  let finished=false
  const done=session.dispose().then(()=>{finished=true})
  await tick()
  assert.equal(finished,false)
  assert.equal(ready.activate(),false)
  slow.resolve()
  await Promise.all([done,stale])
  assert.deepEqual(errors,['undo'])
  assert.equal(registry.stats.entries,0)
})

test('ten cold visits drain owned and borrowed resources on every exit',async t=>{
  let destroyed=0
  const resident={}
  const registry=new ResourceRegistry(async k=>k.kind==='outfit'
    ? {ownership:'borrowed',value:resident}
    : owned({},()=>destroyed++))
  for (let i=1;i<=10;i++) {
    const session=new SceneSession()
    const ready=await session.prepare({},[async (scene,scope)=>{
      scene.outfit=await scope.use(registry,{...key,kind:'outfit',key:'keeper.standard'})
      scene.material=await scope.use(registry,key)
    }])
    assert.equal(ready.activate(),true)
    assert.equal(session.current.outfit,resident)
    await session.dispose()
    await session.dispose()
    assert.equal(destroyed,i)
    assert.deepEqual(registry.stats,{entries:0,refs:0,pending:0,loads:2*i,failures:0,disposals:i})
  }
  t.diagnostic(JSON.stringify(registry.stats))
})

test('cancel waits for a late result even when an abort listener disposes the session',async()=>{
  const session=new SceneSession()
  const gate=Promise.withResolvers()
  let disposed=false,drain
  const registry=new ResourceRegistry(async()=>owned(await gate.promise,()=>{}))
  const rejected=assert.rejects(session.prepare({},[async (_,scope)=>{
    scope.signal.addEventListener('abort',()=>{
      drain=session.dispose().then(()=>{disposed=true})
    },{once:true})
    await scope.use(registry,key)
  }]),aborted)
  await tick()
  const cancellation=session.cancel()
  await tick()
  assert.equal(disposed,false)
  gate.resolve({})
  await Promise.all([rejected,cancellation,drain])
  assert.equal(disposed,true)
  assert.equal(registry.stats.disposals,1)
})

test('an immediate cancel prevents all passes from starting',async()=>{
  const session=new SceneSession()
  let started=false
  const rejected=assert.rejects(session.prepare({},[async ()=>{started=true}]),aborted)
  await session.cancel()
  await rejected
  assert.equal(started,false)
  assert.equal(session.current,undefined)
  await session.dispose()
})

test('failed shared load reports the original immutable key and cause to both consumers',async()=>{
  const error=Error('offline')
  const registry=new ResourceRegistry(async()=>{throw error})
  const input={...key}
  const results=Promise.allSettled([registry.acquire(input),registry.acquire({...input})])
  input.key='changed'
  const [a,b]=await results
  assert.equal(a.status,'rejected')
  assert.equal(b.status,'rejected')
  assert.equal(a.reason,b.reason)
  assert.equal(a.reason.cause,error)
  assert.deepEqual(a.reason.resource,key)
  assert.deepEqual(registry.stats,{entries:0,refs:0,loads:1,failures:1,disposals:0,pending:0})
})
