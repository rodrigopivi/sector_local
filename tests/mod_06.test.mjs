// MOD_06. Loading, sharing and swapping in gen-core, imported by its name in plain Node.
import test from 'node:test'
import assert from 'node:assert/strict'
import {ResourceLoadError,ResourceRegistry,SceneSession} from 'gen-core'

const store=(more={})=>{
  const freed=[],registry=new ResourceRegistry(async key=>{
    await more.wait;if(key.file==='broken')throw Error('no such boat')
    return key.file==='borrowed'?{ownership:'borrowed',value:'theirs'}:{ownership:'owned',value:{file:key.file},dispose:()=>freed.push(key.file)}
  },key=>key.file)
  return {freed,registry}
}
test('the same thing is loaded once and freed once, after its last user',async()=>{
  const {freed,registry}=store(),[a,b]=await Promise.all([registry.acquire({file:'boat'}),registry.acquire({file:'boat',note:'the name decides'})])
  assert.equal(a.value,b.value);assert.equal(registry.stats.loads,1)
  a.release();a.release();assert.deepEqual(freed,[]);b.release();b.release();assert.deepEqual(freed,['boat'])
  ;(await registry.acquire({file:'borrowed'})).release();assert.deepEqual(freed,['boat'])
  assert.deepEqual(registry.stats,{entries:0,refs:0,pending:0,loads:2,failures:0,disposals:1})
})
test('a failure names the thing, keeps its key and may be tried again',async()=>{
  const {registry}=store(),key={file:'broken'}
  await assert.rejects(registry.acquire(key),e=>e instanceof ResourceLoadError&&e.message==='Failed to load broken: no such boat'&&e.resource.file==='broken')
  await assert.rejects(registry.acquire(key));assert.equal(registry.stats.loads,2);assert.equal(registry.stats.entries,0)
})
test('two scenes share, a failed one goes alone, and teardown can be repeated',async()=>{
  const {freed,registry}=store(),session=new SceneSession(),undone=[]
  const pass=(...files)=>async(scene,scope)=>{scope.defer(()=>undone.push(scene));for(const file of files)await scope.use(registry,{file})}
  assert.equal((await session.prepare('one',[pass('boat','sail')])).activate(),true)
  await assert.rejects(session.prepare('bad',[pass('sail','oar','broken')]),ResourceLoadError)
  assert.equal(session.current,'one');assert.deepEqual(freed,['oar']);assert.deepEqual(undone,['bad'])
  const next=await session.prepare('two',[pass('sail')]);assert.ok(next.activate());assert.equal(next.activate(),false);await session.cancel()
  assert.deepEqual(freed,['oar','boat']);assert.equal(session.current,'two')
  await session.dispose();await session.dispose();assert.deepEqual(freed,['oar','boat','sail']);assert.equal(registry.stats.refs,0)
  await assert.rejects(session.prepare('late',[]),/disposed/)
})
test('a cancelled preparation never appears, and does not stop a load others wait for',async()=>{
  const gate=Promise.withResolvers(),{freed,registry}=store({wait:gate.promise}),session=new SceneSession()
  const draft=session.prepare('draft',[async(_,scope)=>{await scope.use(registry,{file:'boat'})}]),other=registry.acquire({file:'boat'})
  await new Promise(r=>setTimeout(r));const stop=session.cancel();gate.resolve()
  await assert.rejects(draft);await stop;assert.equal(session.current,undefined);assert.deepEqual(freed,[])
  const lease=await other;assert.equal(lease.value.file,'boat');lease.release();assert.deepEqual(freed,['boat'])
})
