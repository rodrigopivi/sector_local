import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const P=await server.ssrLoadModule('/src/progression/index.ts')
const {collisionLayout,createTraversal,radius}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()

const KEY='sector-zone-arequipa/progression'
const BAYS={Flores:15,Municipal:15,'San Agustín':15}

function memory(initial){
  const map=new Map(initial===undefined?[]:[[KEY,initial]]),log=[]
  return {map,log,
    getItem:k=>map.has(k)?map.get(k):null,
    setItem:(k,v)=>{log.push('set');map.set(k,String(v))},
    removeItem:k=>{log.push('remove');map.delete(k)}}
}
const quiet=(storage,extra={})=>P.createProgression({storage,onError:e=>{throw e},...extra})
const seals=s=>({fountain:s,arcades:s,cathedral:s})

// Start-of-Part fixtures as the brief describes them.
const EXPECTED={
  1:{spawn:{x:0,y:.055,z:35,yaw:-.06},inventory:[],seals:seals('hidden'),mood:{light:'sunrise',tremor:0,ash:0},objective:'find-vendor'},
  2:{spawn:{x:7.1,y:.101,z:59.15,yaw:.12},inventory:['manuscript'],seals:seals('hidden'),mood:{light:'morning',tremor:.1,ash:0},objective:'find-seals'},
  3:{spawn:{x:-19.68,y:1.45,z:-84.97,yaw:-2.03},inventory:['manuscript'],seals:seals('held'),mood:{light:'eruption',tremor:1,ash:.6},objective:'escape-cathedral'},
  4:{spawn:{x:5.84,y:1.13,z:-66.3,yaw:3.05},inventory:['manuscript'],seals:seals('held'),mood:{light:'eruption',tremor:.3,ash:1},objective:'take-revolver'},
  5:{spawn:{x:6,y:-8,z:-100,yaw:0},inventory:['manuscript','revolver','shotgun','flashlight'],seals:seals('held'),mood:{light:'tunnel',tremor:.5,ash:0},objective:'clear-corridors'},
}
const ROUTE={
  1:[{type:'vendor-found'},{type:'manuscript-received'}],
  2:[{type:'seal-taken',seal:'fountain'},{type:'seal-taken',seal:'arcades'},{type:'seal-taken',seal:'cathedral'}],
  3:[{type:'cathedral-exited'}],
  4:[{type:'item-taken',item:'revolver'},{type:'wave-cleared',wave:1},{type:'item-taken',item:'shotgun'},
    {type:'wave-cleared',wave:2},{type:'wave-cleared',wave:3},{type:'crack-entered'}],
  5:[{type:'corridor-cleared',corridor:1},{type:'corridor-cleared',corridor:2},{type:'corridor-cleared',corridor:3},
    {type:'chamber-entered'},{type:'chamber-seal-broken',seal:'arcades'},{type:'chamber-seal-broken',seal:'cathedral'},
    {type:'chamber-seal-broken',seal:'fountain'},{type:'boss-defeated'},{type:'surface-reached'}],
}
function checkStart(progression,part){
  const e=EXPECTED[part]
  assert.equal(progression.part,part)
  assert.deepEqual(progression.spawn,e.spawn)
  assert.deepEqual([...progression.state.inventory],e.inventory)
  assert.deepEqual({...progression.state.seals},e.seals)
  assert.deepEqual({...progression.mood},e.mood)
  assert.equal(progression.objective,e.objective)
  assert.deepEqual([...progression.state.triggers],[])
  assert.equal(progression.state.complete,false)
  assert.equal(progression.state,P.startOf(part))
}

test('each Part restores from its checkpoint with spawn, inventory, seals and mood',()=>{
  for(const part of P.PARTS){
    const storage=memory()
    quiet(storage).jumpTo(part)
    const saved=JSON.parse(storage.map.get(KEY))
    assert.deepEqual(saved,{schema:P.SCHEMA,version:1,part,inventory:EXPECTED[part].inventory,seals:EXPECTED[part].seals})
    const reloaded=quiet(storage)
    assert.equal(reloaded.loaded.status,'restored')
    checkStart(reloaded,part)
  }
})

test('story events complete all five Parts and checkpoint each start',()=>{
  const storage=memory(),progression=quiet(storage),changes=[]
  assert.equal(progression.loaded.status,'empty')
  checkStart(progression,1)
  progression.subscribe(c=>changes.push(c))
  const objectives=[],lights=[]
  for(const part of P.PARTS){
    checkStart(progression,part)
    for(const event of ROUTE[part]){
      const r=progression.dispatch(event)
      assert.equal(r.status,'applied',JSON.stringify(event))
      objectives.push(progression.objective);lights.push(progression.mood.light)
      if(r.transition){
        assert.deepEqual({...r.transition},P.TRANSITIONS.find(t=>t.from===part))
        assert.equal(r.checkpoint,'saved')
        assert.equal(JSON.parse(storage.map.get(KEY)).part,part+1)
        // A reload in the middle of the next Part returns to its start.
        checkStart(quiet(storage),part+1)
      }else assert.equal(r.checkpoint,'skipped')
    }
  }
  assert.equal(progression.state.complete,true)
  assert.equal(progression.objective,'credits')
  assert.deepEqual({...progression.mood},{light:'dawn',tremor:0,ash:.2})
  assert.deepEqual({...progression.state.seals},seals('broken'))
  assert.equal(changes.length,Object.values(ROUTE).flat().length)
  assert.deepEqual(changes.map(c=>c.outcome.key),Object.values(ROUTE).flat().map(P.eventKey))
  assert.deepEqual(objectives,['take-manuscript','find-seals','find-seals','solve-organ','escape-cathedral',
    'take-revolver','clear-wave-1','clear-wave-2','clear-wave-2','clear-wave-3','enter-crack','clear-corridors',
    'clear-corridors','clear-corridors','enter-chamber','break-seals','break-seals','break-seals','defeat-boss',
    'reach-surface','credits'])
  // Each seal darkens Part 2 before the quake.
  assert.deepEqual(lights.slice(0,6),['sunrise','morning','afternoon','dusk','eruption','eruption'])
  const tremors=[0,1,2].map(n=>P.DEFAULT_MOODS[2][n].tremor)
  assert.ok(tremors[0]<tremors[1] && tremors[1]<tremors[2] && tremors[2]<P.DEFAULT_MOODS[3].tremor)
  // The checkpoint keeps Part 5 after the ending until a new game starts.
  assert.equal(JSON.parse(storage.map.get(KEY)).part,5)
})

test('Part 5 starts equipped whether or not the shotgun was taken',()=>{
  const progression=quiet(null)
  progression.jumpTo(4)
  for(const event of ROUTE[4].filter(e=>e.item!=='shotgun'))assert.equal(progression.dispatch(event).status,'applied')
  checkStart(progression,5)
})

test('invalid transitions are rejected without changing state',()=>{
  const cases=[
    [1,[],{type:'manuscript-received'},'out-of-order'],
    [1,[],{type:'seal-taken',seal:'fountain'},'wrong-part'],
    [1,[],{type:'crack-entered'},'wrong-part'],
    [2,[],{type:'seal-taken',seal:'cathedral'},'out-of-order'],
    [2,[{type:'seal-taken',seal:'arcades'}],{type:'seal-taken',seal:'cathedral'},'out-of-order'],
    [2,[],{type:'vendor-found'},'wrong-part'],
    [3,[],{type:'item-taken',item:'revolver'},'wrong-part'],
    [4,[],{type:'wave-cleared',wave:1},'out-of-order'],
    [4,[{type:'item-taken',item:'revolver'}],{type:'item-taken',item:'shotgun'},'out-of-order'],
    [4,[{type:'item-taken',item:'revolver'}],{type:'wave-cleared',wave:2},'out-of-order'],
    [4,ROUTE[4].slice(0,4),{type:'crack-entered'},'out-of-order'],
    [4,[],{type:'cathedral-exited'},'wrong-part'],
    [5,[],{type:'corridor-cleared',corridor:2},'out-of-order'],
    [5,ROUTE[5].slice(0,2),{type:'chamber-entered'},'out-of-order'],
    [5,ROUTE[5].slice(0,3),{type:'chamber-seal-broken',seal:'fountain'},'out-of-order'],
    [5,ROUTE[5].slice(0,6),{type:'boss-defeated'},'out-of-order'],
    [5,ROUTE[5].slice(0,7),{type:'surface-reached'},'out-of-order'],
    [5,ROUTE[5],{type:'chamber-entered'},'duplicate'],
    [5,ROUTE[5],{type:'corridor-cleared',corridor:1},'duplicate'],
    [5,ROUTE[5],{type:'vendor-found'},'complete'],
  ]
  for(const [part,before,event,reason] of cases){
    const storage=memory(),progression=quiet(storage)
    progression.jumpTo(part)
    for(const e of before)assert.equal(progression.dispatch(e).status,'applied')
    const state=progression.state,writes=storage.log.length
    let notified=0
    progression.subscribe(()=>notified++)
    const r=progression.dispatch(event)
    assert.equal(reason==='duplicate'?r.status:r.reason,reason,JSON.stringify([part,event]))
    assert.equal(r.checkpoint,'skipped')
    assert.equal(progression.state,state)
    assert.equal(storage.log.length,writes)
    assert.equal(notified,0)
  }
})

test('every repeated trigger is a duplicate with no side effects',()=>{
  const storage=memory(),progression=quiet(storage)
  let notified=0
  progression.subscribe(()=>notified++)
  for(const part of P.PARTS){
    for(const event of ROUTE[part]){
      const before=progression.state
      const first=progression.dispatch(event)
      if(first.transition){
        // After a transition the same event belongs to an earlier Part.
        const again=progression.dispatch({...event})
        assert.equal(again.reason,'wrong-part')
        assert.equal(progression.state,first.state)
        continue
      }
      const writes=storage.log.length,count=notified
      for(let i=0;i<3;i++){
        const again=progression.dispatch(JSON.parse(JSON.stringify(event)))
        assert.equal(again.status,'duplicate')
        assert.equal(again.key,first.key)
        assert.equal(progression.state,first.state)
      }
      assert.notEqual(first.state,before)
      assert.equal(storage.log.length,writes)
      assert.equal(notified,count)
    }
  }
  assert.equal(notified,Object.values(ROUTE).flat().length)
})

test('Part 2 seals follow the dusk rule and Part 5 seals accept all six orders',()=>{
  for(const order of [['fountain','arcades','cathedral'],['arcades','fountain','cathedral']]){
    const progression=quiet(null)
    progression.jumpTo(2)
    order.forEach((seal,i)=>{
      assert.equal(progression.dispatch({type:'seal-taken',seal}).status,'applied')
      if(i<2)assert.equal(progression.mood.light,['afternoon','dusk'][i])
    })
    checkStart(progression,3)
  }
  const orders=[]
  const permute=(rest,done=[])=>rest.length?rest.forEach(s=>permute(rest.filter(x=>x!==s),[...done,s])):orders.push(done)
  permute([...P.SEALS])
  assert.equal(orders.length,6)
  for(const order of orders){
    const progression=quiet(null)
    progression.jumpTo(5)
    for(const e of ROUTE[5].slice(0,4))progression.dispatch(e)
    for(const [i,seal] of order.entries()){
      assert.equal(progression.dispatch({type:'boss-defeated'}).reason,'out-of-order')
      assert.equal(progression.dispatch({type:'chamber-seal-broken',seal}).status,'applied')
      assert.equal(progression.dispatch({type:'chamber-seal-broken',seal}).status,'duplicate')
      assert.equal(Object.values(progression.state.seals).filter(s=>s==='broken').length,i+1)
    }
    assert.equal(progression.dispatch({type:'boss-defeated'}).status,'applied')
    // A retry restores the shield.
    progression.retry()
    checkStart(progression,5)
  }
  // An unordered configuration lets the organ seal come first.
  const any=quiet(null,{config:{sealPrerequisites:{cathedral:[]}}})
  any.jumpTo(2)
  assert.equal(any.dispatch({type:'seal-taken',seal:'cathedral'}).status,'applied')
  assert.equal(any.mood.light,'afternoon')
})

test('raw input and malformed events are refused',()=>{
  const progression=quiet(null)
  class Fake{constructor(){this.type='vendor-found'}}
  const keyboard={type:'keydown',key:'e',code:'KeyE',isTrusted:true}
  const bad=[null,undefined,'vendor-found',42,[],[{type:'vendor-found'}],new Fake(),keyboard,
    {type:'pointerdown',button:0},{type:'interact'},{type:'vendor-found',key:'e'},{type:'vendor-found',isTrusted:true},
    {type:'seal-taken'},{type:'seal-taken',seal:'organ'},{type:'seal-taken',seal:'fountain',bearing:20},
    {type:'item-taken',item:'flashlight'},{type:'wave-cleared',wave:'1'},{type:'wave-cleared',wave:4},
    {type:'corridor-cleared',corridor:0},{type:'corridor-cleared',corridor:1.5},{type:'corridor-cleared',corridor:4},
    {type:'toString'},{type:'__proto__'},Object.create({type:'vendor-found'})]
  if(typeof globalThis.Event==='function')bad.push(new Event('keydown'))
  for(const input of bad){
    const r=progression.dispatch(input)
    assert.equal(r.reason,'malformed',String(JSON.stringify(input)))
  }
  checkStart(progression,1)
  // Two corridors end Part 5 earlier and refuse a third.
  const short=quiet(null,{config:{corridors:2}})
  short.jumpTo(5)
  assert.equal(short.dispatch({type:'corridor-cleared',corridor:3}).reason,'malformed')
  short.dispatch(ROUTE[5][0]);short.dispatch(ROUTE[5][1])
  assert.equal(short.objective,'enter-chamber')
  assert.equal(short.dispatch({type:'chamber-entered'}).status,'applied')
})

test('corrupt and unsupported checkpoints start a new game without losing the stored value',()=>{
  const good=P.encodeCheckpoint(3)
  const corrupt={
    'invalid JSON':'{"schema":',
    'not an object':'[1,2,3]',
    'wrong schema':JSON.stringify({...JSON.parse(good),schema:'other'}),
    'bad version':JSON.stringify({...JSON.parse(good),version:'1'}),
    'unknown part':JSON.stringify({...JSON.parse(good),part:6}),
    'missing field':JSON.stringify({...JSON.parse(good),seals:undefined}),
    'extra field':JSON.stringify({...JSON.parse(good),god:true}),
    'wrong inventory':JSON.stringify({...JSON.parse(P.encodeCheckpoint(5)),inventory:['manuscript']}),
    'unknown item':JSON.stringify({...JSON.parse(good),inventory:['manuscript','key']}),
    'wrong seals':JSON.stringify({...JSON.parse(good),seals:seals('hidden')}),
    'extra seal':JSON.stringify({...JSON.parse(good),seals:{...seals('held'),organ:'held'}}),
    'oversized':' '.repeat(P.MAX_BYTES+1)+good,
    'empty string':'',
  }
  for(const [label,raw] of Object.entries(corrupt)){
    const storage=memory(raw)
    const progression=quiet(storage)
    assert.equal(progression.loaded.status,'corrupt',label)
    assert.ok(progression.loaded.detail,label)
    checkStart(progression,1)
    assert.deepEqual(storage.log,[],label)
    assert.equal(storage.map.get(KEY),raw,label)
  }
  for(const version of [0,-1])assert.equal(P.decodeCheckpoint(JSON.stringify({...JSON.parse(good),version})).status,'corrupt')
  const future=JSON.stringify({schema:P.SCHEMA,version:2,part:3,extra:{}})
  const storage=memory(future),progression=quiet(storage)
  assert.equal(progression.loaded.status,'unsupported')
  assert.equal(progression.loaded.detail,'version 2')
  checkStart(progression,1)
  assert.equal(storage.map.get(KEY),future)
  // The next Part start replaces it.
  progression.dispatch(ROUTE[1][0]);progression.dispatch(ROUTE[1][1])
  assert.equal(storage.map.get(KEY),P.encodeCheckpoint(2))
})

test('denied, failing or missing storage keeps play in memory',()=>{
  const denied=()=>{const e=new Error('The operation is insecure.');e.name='SecurityError';throw e}
  const quota={getItem:()=>null,setItem:()=>{const e=new Error('full');e.name='QuotaExceededError';throw e},removeItem:()=>{throw new Error('denied')}}
  const throwingRead={getItem:()=>{throw new Error('read denied')},setItem(){},removeItem(){}}
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get:denied})
  try{
    for(const [label,source,load] of [['denied getter',undefined,'unavailable'],['factory throws',denied,'unavailable'],
      ['null',null,'unavailable'],['quota',quota,'empty'],['read throws',throwingRead,'unavailable']]){
      const progression=source===undefined?P.createProgression({onError:e=>{throw e}}):quiet(source)
      assert.equal(progression.loaded.status,load,label)
      checkStart(progression,1)
      const saves=[]
      for(const part of P.PARTS)for(const event of ROUTE[part]){
        const r=progression.dispatch(event)
        assert.equal(r.status,'applied',label)
        if(r.transition)saves.push(r.checkpoint)
      }
      assert.equal(progression.state.complete,true,label)
      assert.deepEqual(saves,label==='read throws'?['saved','saved','saved','saved']:['unavailable','unavailable','unavailable','unavailable'],label)
      assert.equal(progression.storageAvailable,label==='read throws',label)
      // Retry and new game still work from memory.
      assert.equal(progression.retry(),P.startOf(5))
      assert.equal(progression.newGame(),P.startOf(1))
      checkStart(progression,1)
    }
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  }
  // Storage that recovers is used again.
  let fail=true
  const flaky={map:new Map(),getItem(){if(fail)throw new Error('busy');return null},setItem(k,v){if(fail)throw new Error('busy');this.map.set(k,v)},removeItem(){}}
  const progression=quiet(flaky)
  assert.equal(progression.storageAvailable,false)
  fail=false
  assert.equal(progression.jumpTo(2),P.startOf(2))
  assert.equal(progression.storageAvailable,true)
  assert.equal(flaky.map.get(KEY),P.encodeCheckpoint(2))
})

test('new game clears the checkpoint and all Part progress',()=>{
  const storage=memory(P.encodeCheckpoint(4)),progression=quiet(storage),changes=[]
  checkStart(progression,4)
  progression.subscribe(c=>changes.push(c.kind))
  progression.dispatch(ROUTE[4][0]);progression.dispatch(ROUTE[4][1])
  assert.equal(progression.newGame(),P.startOf(1))
  checkStart(progression,1)
  assert.equal(storage.map.has(KEY),false)
  assert.equal(storage.log.at(-1),'remove')
  assert.equal(quiet(storage).loaded.status,'empty')
  // Events from the abandoned run no longer apply.
  assert.equal(progression.dispatch(ROUTE[4][2]).reason,'wrong-part')
  assert.equal(progression.dispatch(ROUTE[1][0]).status,'applied')
  // New game after the ending.
  progression.jumpTo(5)
  for(const e of ROUTE[5])progression.dispatch(e)
  assert.equal(progression.state.complete,true)
  progression.newGame()
  checkStart(progression,1)
  assert.deepEqual(changes,['event','event','new-game','event','jump',...ROUTE[5].map(()=>'event'),'new-game'])
  // A corrupt save is replaced only by an explicit new game.
  const broken=memory('{oops'),fresh=quiet(broken)
  assert.equal(broken.map.get(KEY),'{oops')
  fresh.newGame()
  assert.equal(broken.map.has(KEY),false)
})

test('listeners see changes in order, may send events and cannot break state',()=>{
  const errors=[],seen=[]
  const progression=P.createProgression({storage:null,onError:e=>errors.push(e.message)})
  progression.subscribe(c=>{
    seen.push('a:'+(c.outcome?.key??c.kind))
    if(c.outcome?.key==='vendor-found'){
      const r=progression.dispatch({type:'manuscript-received'})
      assert.equal(r.status,'queued')
      assert.equal(progression.part,1)
    }
  })
  progression.subscribe(c=>{seen.push('b:'+(c.outcome?.key??c.kind));throw new Error('listener '+(c.outcome?.key??c.kind))})
  const stop=progression.subscribe(c=>seen.push('c:'+(c.outcome?.key??c.kind)))
  const r=progression.dispatch({type:'vendor-found'})
  assert.equal(r.status,'applied')
  assert.equal(r.state.part,1)
  checkStart(progression,2)
  assert.deepEqual(seen,['a:vendor-found','b:vendor-found','c:vendor-found','a:manuscript-received','b:manuscript-received','c:manuscript-received'])
  assert.deepEqual(errors,['listener vendor-found','listener manuscript-received'])
  stop()
  progression.subscribe(()=>assert.throws(()=>progression.newGame(),/listeners are running/))
  progression.dispatch({type:'seal-taken',seal:'fountain'})
  assert.ok(seen.at(-1).startsWith('b:'))
  assert.equal(errors.length,3)
  assert.throws(()=>progression.jumpTo(6),RangeError)
  assert.throws(()=>P.startOf(0),RangeError)
})

test('pure transitions never mutate input states',()=>{
  let state=P.startOf(1)
  for(const part of P.PARTS)for(const event of ROUTE[part]){
    const snapshot=JSON.stringify(state)
    const r=P.apply(state,event)
    assert.equal(JSON.stringify(state),snapshot)
    assert.ok(Object.isFrozen(r.state) && Object.isFrozen(r.state.inventory) && Object.isFrozen(r.state.seals) && Object.isFrozen(r.state.triggers))
    assert.throws(()=>{'use strict';r.state.inventory.push('key')},TypeError)
    state=r.state
  }
  assert.equal(state.complete,true)
  for(const part of P.PARTS)assert.ok(Object.isFrozen(P.startOf(part)))
})

test('locations stay configurable and puzzle facts stay unresolved',()=>{
  assert.deepEqual(P.unverifiedLocations(),[1,2,3,4,5])
  for(const part of P.PARTS)assert.ok(P.DEFAULT_SPAWNS[part].note.length>20)
  assert.equal(P.PENDING_FACTS.trumpetBearing.value,null)
  assert.equal(P.PENDING_FACTS.arcadeCount.value,null)
  assert.equal(P.PENDING_FACTS.trumpetBearing.source,'REF_02')
  assert.equal(P.PENDING_FACTS.arcadeCount.source,'REF_03')
  const vendor={x:-50,y:.101,z:10,yaw:1.5,verified:true,note:'Confirmed San Agustín position for a test.'}
  const progression=quiet(null,{config:{spawns:{2:vendor},storageKey:'other'}})
  progression.jumpTo(2)
  assert.deepEqual(progression.spawn,{x:-50,y:.101,z:10,yaw:1.5})
  assert.deepEqual(P.unverifiedLocations(progression.config),[1,3,4,5])
  assert.deepEqual(P.spawnOf(2),EXPECTED[2].spawn)
  for(const bad of [{spawns:{1:{...vendor,x:NaN}}},{spawns:{3:{x:0,y:0,z:0,yaw:0}}},{corridors:4},{storageKey:''},
    {moods:{1:{light:'noon',tremor:0,ash:0}}},{moods:{3:{light:'dusk',tremor:2,ash:0}}},{moods:{2:[EXPECTED[2].mood]}},
    {sealPrerequisites:{fountain:['cathedral']}},{sealPrerequisites:{fountain:['fountain']}},{sealPrerequisites:{arcades:['organ']}}])
    assert.throws(()=>P.createConfig(bad),TypeError,JSON.stringify(bad))
})

test('plaza and nave spawns stand on walkable ground clear of colliders',()=>{
  const {blocks}=collisionLayout(BAYS,6.8)
  for(const part of [1,2,3,4]){
    const s=P.DEFAULT_SPAWNS[part]
    for(const b of blocks){
      const x=s.x-b.x,z=s.z-b.z,u=b.c*x-b.s*z,v=b.s*x+b.c*z
      const gap=Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d))
      assert.ok(gap>=radius,'Part '+part+' spawn inside a collider')
    }
    const walker=createTraversal(BAYS,6.8,{x:s.x,z:s.z})
    assert.ok(Math.abs(walker.feet.y-s.y)<1e-9,'Part '+part+' y '+walker.feet.y)
    walker.step(.1,0,0)
    assert.deepEqual([walker.feet.x,walker.feet.z],[s.x,s.z])
  }
})

test('the module stays standalone and its evidence matches',()=>{
  const dir=new URL('../src/progression/',import.meta.url)
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.ts'))){
    const source=readFileSync(new URL(file,dir),'utf8')
    for(const [,from] of source.matchAll(/from '([^']+)'/g))assert.match(from,/^\.\/[a-z]+$/,file+' imports '+from)
    assert.doesNotMatch(source,/\b(window|document|addEventListener|KeyboardEvent|PointerEvent)\b/,file)
  }
  const fixtures=JSON.parse(readFileSync(new URL('../tasks/evidence/ENV_42/fixtures.json',import.meta.url),'utf8'))
  assert.deepEqual(fixtures.parts.map(f=>f.part),[1,2,3,4,5])
  for(const f of fixtures.parts){
    assert.deepEqual(f.checkpoint,JSON.parse(P.encodeCheckpoint(f.part)))
    assert.deepEqual(f.spawn,P.DEFAULT_SPAWNS[f.part])
    assert.deepEqual(f.mood,EXPECTED[f.part].mood)
    assert.equal(f.objective,EXPECTED[f.part].objective)
  }
  assert.deepEqual(fixtures.transitions,P.TRANSITIONS)
  assert.deepEqual(fixtures.eventParts,P.EVENT_PART)
})
