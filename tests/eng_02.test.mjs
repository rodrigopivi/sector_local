// ENG_02. The worker queue, with real threads of Node.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {JobError,jobQueue} from '../src/engine/jobs/queue.ts'
import {serve} from '../src/engine/jobs/serve.ts'
let alive=0,opened=0
function open(){
  const w=new Worker(new URL('./eng_02.worker.mjs',import.meta.url));alive++;opened++;w.once('exit',()=>alive--)
  return {post:(m,t)=>w.postMessage(m,[...t]),listen:f=>w.on('message',f),fails:f=>{w.on('error',f);w.on('messageerror',f);w.on('exit',code=>f(new Error('exit '+code)))},close:()=>void w.terminate()}
}
const queue=(t,options={})=>{const q=jobQueue({open,...options});t.after(()=>q.dispose());return q},until=async f=>{for(let i=0;i<400&&!f();i++)await new Promise(r=>setTimeout(r,5));assert.ok(f())}
const cancelled=p=>assert.rejects(p,{name:'AbortError'})

test('jobs come back to the one who asked, in one worker or several',async t=>{
  for(const workers of [1,3]){const q=queue(t,{workers});assert.equal(q.stats.workers,0,'no worker before the first job')
    assert.deepEqual(await Promise.all(Array.from({length:60},(_,n)=>q.run('double',{n}))),Array.from({length:60},(_,n)=>n*2));assert.equal(q.stats.workers,workers);assert.equal(q.stats.done,60)}
})
test('large arrays move both ways without a copy',async t=>{
  const q=queue(t),out=await q.run('squares',{count:1000});assert.ok(out instanceof Float32Array);assert.equal(out[999],998001)
  const list=new Float64Array([1,2,3]);assert.equal(await q.run('sum',{list},{transfer:[list.buffer]}),6);assert.equal(list.length,0)
})
test('errors keep their words, and the worker goes on',async t=>{
  const q=queue(t);await assert.rejects(q.run('fail',{}),e=>e instanceof JobError&&e.message==='fail: no'&&e.cause.name==='RangeError');await assert.rejects(q.run('nothing',{}),/No job is called nothing/)
  await assert.rejects(q.run('double',{n:()=>1}),/clone/);assert.equal(await q.run('double',{n:4}),8);assert.equal(q.stats.replaced,0);assert.equal(q.stats.failed,3)
})
test('a cancelled job in the queue never runs, and a polite one stops without losing its worker',async t=>{
  const q=queue(t),a=new AbortController(),b=new AbortController(),first=q.run('polite',{parts:1000},{signal:a.signal}),second=q.run('double',{n:1},{signal:b.signal}),third=q.run('calls',{})
  b.abort();a.abort();await Promise.all([cancelled(first),cancelled(second)]);assert.equal(await third,0);assert.deepEqual([q.stats.cancelled,q.stats.replaced,q.stats.workers],[2,0,1])
  await cancelled(q.run('double',{n:1},{signal:b.signal}))
})
test('a job that does not listen loses its worker, and the next one gets a new one',async t=>{
  const q=queue(t,{patience:30}),a=new AbortController(),slow=q.run('stubborn',{ms:60000},{signal:a.signal});await until(()=>q.stats.running===1);a.abort();await cancelled(slow)
  const start=performance.now();assert.equal(await q.run('double',{n:2}),4);assert.ok(performance.now()-start<5000);assert.equal(q.stats.replaced,1)
})
test('a broken worker refuses only its own job',async t=>{
  const q=queue(t);const all=await Promise.allSettled([q.run('double',{n:1}),q.run('crash',{}),q.run('double',{n:2}),q.run('leave',{}),q.run('double',{n:3})])
  assert.deepEqual(all.map(r=>r.value??r.reason.message),[2,'crash: the worker broke',4,'leave: the worker broke',6]);assert.equal(q.stats.replaced,2)
})
test('answers nobody waits for are ignored',async t=>{const q=queue(t);assert.equal(await q.run('chatty',{}),'once');assert.equal(await q.run('double',{n:5}),10);assert.equal(q.stats.done,2)})
test('the same message twice is one job',async()=>{
  const sent=[],heard=[];let runs=0;serve({post:m=>sent.push(m),listen:f=>heard.push(f)},{once:async()=>{runs++;return 1}})
  heard[0]({job:7,name:'once',input:0});heard[0]({job:7,name:'once',input:0});await until(()=>sent.length>1);assert.equal(runs,1);assert.deepEqual(sent,[{ready:true},{job:7,value:1}])
})
test('fast changes of place: only the last results are kept, and nothing stays behind',async t=>{
  const before=opened,q=queue(t,{workers:2,patience:20});let last,kept=0,dropped=0;const all=[]
  for(let i=0;i<300;i++){
    last?.abort();last=new AbortController();const {signal}=last
    for(const [name,input] of [['double',{n:i}],['polite',{parts:4}],['squares',{count:5000}],...i%40?[]:[['stubborn',{ms:80}]]])all.push(q.run(name,input,{signal}).then(v=>{assert.ok(!signal.aborted);kept++;return v},e=>{assert.equal(e.name,'AbortError');dropped++}))
    if(i%7===0)await new Promise(r=>setTimeout(r,3))
  }
  await Promise.all(all);assert.ok(kept>=3);assert.equal(kept+dropped,all.length);assert.deepEqual([q.stats.running,q.stats.waiting,q.stats.failed],[0,0,0]);assert.ok(opened-before<=2+q.stats.replaced)
})
test('closing refuses what is left and ends every worker',async t=>{
  const q=queue(t,{workers:2}),left=[q.run('stubborn',{ms:60000}),q.run('double',{n:1}),q.run('stubborn',{ms:60000}),q.run('double',{n:2})].map(p=>p.then(()=>0,e=>e.message));await until(()=>q.stats.running===2)
  q.dispose();q.dispose();for(const m of await Promise.all(left))assert.ok(m===0||m==='The queue was closed');await assert.rejects(q.run('double',{n:1}),/closed/);assert.equal(q.stats.workers,0)
})
test('at the end no thread is alive',async()=>{await until(()=>alive===0)})
test('where no worker can start, the job says so',async()=>{const q=jobQueue({open(){throw new Error('no workers here')}});await assert.rejects(q.run('double',{n:1}),/no workers here/);assert.equal(q.stats.running,0);q.dispose()})
