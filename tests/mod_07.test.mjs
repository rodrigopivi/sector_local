// MOD_07. Stages in gen-core, proven with an invented encounter: a ferryman and a lost rope.
import test from 'node:test'
import assert from 'node:assert/strict'
import {PackError,advance,begin,checkStages,resume} from 'gen-core'
const ferry=[
  {id:'greet',events:['listen','walk.away'],next:{'walk.away':'alone'}},
  {id:'search',events:['find'],targets:['rope','oar'],next:{find:'cross'}},
  {id:'alone',events:['swim']},
  {id:'cross',events:['land'],retry:{event:'sink',to:'greet',max:1}},
]
const run=(stages,state,...events)=>events.reduce(([s,all],e)=>{const [next,what]=advance(stages,s,...[e].flat());return [next,[...all,what]]},[state,[]])
const wrong=(stages,code,at)=>assert.throws(()=>checkStages(stages),e=>{assert.ok(e instanceof PackError,String(e));assert.deepEqual([e.code,e.at],[code,at]);return true})

test('a choice leads down its own way, and both ways end',()=>{
  checkStages(ferry)
  const [a,x]=run(ferry,begin(ferry),'listen',['find','rope'],['find','rope'],['find','moon'],['find','oar'],'land','land')
  assert.deepEqual(x,['next','part','ignored','ignored','next','end','ignored'])
  assert.deepEqual(a.done.map(d=>d.id),['greet','search','cross']);assert.equal(a.at,null)
  const [b,y]=run(ferry,begin(ferry),'walk.away','swim','land');assert.deepEqual(y,['next','next','end']);assert.deepEqual(b.done.map(d=>d.id),['greet','alone','cross'])
})
test('a second try goes back, forgets what came after, and is counted',()=>{
  const [s,x]=run(ferry,begin(ferry),'walk.away','swim','sink');assert.equal(x.at(-1),'back');assert.deepEqual([s.at,s.done,s.retries],['greet',[],{cross:1}])
  assert.deepEqual(run(ferry,s,'listen',['find','rope'],['find','oar'],'sink','land')[1],['next','part','next','ignored','end'])
})
test('stopping halfway: the old state is untouched, and a saved one goes on',()=>{
  const start=Object.freeze(begin(ferry)),[half]=run(ferry,start,'listen',['find','rope']);assert.deepEqual(start,begin(ferry))
  const later=resume(ferry,JSON.parse(JSON.stringify(half)));assert.deepEqual(later,half)
  assert.deepEqual(run(ferry,later,['find','oar'],'land')[1],['next','end'])
  const [end]=run(ferry,later,['find','oar'],'land');assert.deepEqual(resume(ferry,JSON.parse(JSON.stringify(end))),end)
})
test('a saved state that no longer fits is refused with its place',()=>{
  const [half]=run(ferry,begin(ferry),'listen',['find','rope'],['find','oar'])
  const bad=(change,at)=>{const s=structuredClone(half);change(s);assert.throws(()=>resume(ferry,s),e=>e.code==='saved'&&e.at===at)}
  bad(s=>{s.at='alone'},'/at');bad(s=>{s.at=null},'/at');bad(s=>{s.done[1].id='alone'},'/done/1');bad(s=>{s.done[0].event='shout'},'/done/0');bad(s=>{s.targets=['rope']},'/targets');bad(s=>{s.retries={cross:2}},'/retries/cross');bad(s=>{delete s.done},'')
  assert.throws(()=>resume([ferry[0],{id:'new',events:['x']},...ferry.slice(1)],half),PackError)
})
test('stages that cannot work are refused before anybody plays them',()=>{
  const one={id:'a',events:['x']},two={id:'b',events:['y']}
  wrong([],'stages','');wrong([one,one],'duplicate','/1/id');wrong([{...one,events:[]}],'stages','/0/events')
  wrong([one,{...two,next:{y:'a'}}],'cycle','/1/next/y');wrong([{...one,next:{x:'c'}}],'missing','/0/next/x');wrong([{...one,next:{z:null}}],'stages','/0/next/z')
  wrong([{...one,next:{x:null}},two],'unreachable','/1/id');wrong([one,{...two,retry:{event:'y',to:'a',max:1}}],'stages','/1/retry/event')
  wrong([one,{...two,retry:{event:'r',to:'a',max:0}}],'range','/1/retry/max')
  // The retry would lead to a stage the player may never have seen.
  wrong(ferry.map(s=>s.id==='cross'?{...s,retry:{event:'sink',to:'search',max:1}}:s),'stages','/3/retry/to')
})
