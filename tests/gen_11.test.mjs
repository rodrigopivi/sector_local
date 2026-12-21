import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_11/test-cache'})
const {pilotLedger,pilotObjective}=await server.ssrLoadModule('/src/generative/mission/pilot.ts')
const {validatePack}=await server.ssrLoadModule('/src/generative/validate.ts')
const {conversation}=await server.ssrLoadModule('/src/generative/camera/pilot.ts')
const {resolvePack}=await server.ssrLoadModule('/src/generative/resolve.ts')
const {marketFloor}=await server.ssrLoadModule('/src/mercaderes/route.ts')
const {PerspectiveCamera}=await server.ssrLoadModule('three/webgpu')
await server.close()
const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const fixture=read('content/fixtures/gen31/mercaderes')
const mission=read('content/pilot/mission')
assert.deepEqual(mission,fixture.records.find(r=>r.kind==='mission'))
const text=JSON.stringify({...fixture,records:fixture.records.map(r=>r.id===mission.id?mission:r)})
const pack=validatePack(text,read('content/fixtures/gen03/cities')[0])
const zone='shop.pilot.entry',actor='keeper.pilot',dialogue='talk.keeper'
const enter={type:'enter',zone},leave={type:'leave',zone},meet={type:'interact',actor}
const end=(p,type='dialogueComplete')=>({type,dialogue,attempt:p.state().attempt})
const noop=()=>()=>{}
function store(){
  const data=new Map([['campaign','M01'],['prototype','Part 3']])
  const writes=[]
  return {data,writes,getItem:k=>data.get(k),setItem(k,v){writes.push(k);data.set(k,v)}}
}

for(const type of ['skip','dialogueComplete'])test(type+' grants one pilot flag across reloads and ignores invalid events',()=>{
  const storage=store()
  let stops=0
  const p=pilotObjective(pack,pilotLedger(storage),r=>{
    assert.deepEqual([r.actor,r.shot,r.dialogue],[actor,'shot.keeper',dialogue])
    return ()=>stops++
  })
  assert.equal(p.state().weather,null)
  assert.equal(p.state().objective,'INTERACT')
  for(const e of [meet,end(p),{...enter,zone:'cathedral'},{type:'combat'}])assert.equal(p.dispatch(e),false)
  assert.ok(p.dispatch(enter))
  assert.equal(p.dispatch({...meet,actor:'player'}),false)
  assert.ok(p.dispatch(meet))
  const finish=end(p,type)
  for(const e of [meet,enter,{...finish,dialogue:'other'},{...leave,zone:'other'}])assert.equal(p.dispatch(e),false)
  assert.ok(p.dispatch(finish))
  assert.equal(stops,1)
  assert.equal(p.dispatch(finish),false)
  assert.equal(p.state().reward,'pilot.greeted')
  p.dispose()
  assert.equal(stops,1)
  const reload=pilotObjective(pack,pilotLedger(storage),noop)
  assert.equal(reload.state().step,'done')
  assert.equal(reload.state().reward,'pilot.greeted')
  assert.equal(reload.dispatch(enter),false)
  assert.equal(storage.data.get('campaign'),'M01')
  assert.equal(storage.data.get('prototype'),'Part 3')
  assert.equal(storage.writes.length,2)
  assert.ok(storage.writes.every(k=>k.startsWith('sector-zone/pilot/v1/')))
  assert.equal(new Set(storage.writes).size,1)
})

test('cancel, leave and dispose release the real camera, invalidate callbacks and award nothing',()=>{
  const scene=resolvePack(pack,{families:read('content/fixtures/gen04/families'),ground:marketFloor})
  const c=new PerspectiveCamera(65,1.6,.25,42000)
  c.position.set(120.68,1.9,-66.05)
  const original=c.position.clone()
  let locks=0
  const p=pilotObjective(pack,pilotLedger(),()=>{
    const camera=conversation(c,scene,[],{reducedMotion:false,suspend:()=>{locks++;return ()=>locks--}})
    assert.ok(camera.update(.25,{x:120.877,y:-.01,z:-69.506},camera.gaze))
    assert.notDeepEqual(c.position,original)
    return camera.abort
  })
  assert.ok(p.dispatch(enter)&&p.dispatch(meet))
  const stale=end(p)
  assert.ok(p.dispatch(end(p,'cancel')))
  assert.equal(p.state().step,'meet')
  assert.deepEqual(c.position,original)
  assert.equal(locks,0)
  assert.ok(p.dispatch(meet))
  assert.equal(p.dispatch(stale),false)
  assert.ok(p.dispatch(leave))
  assert.equal(locks,0)
  assert.equal(p.state().step,'approach')
  assert.ok(p.dispatch(enter)&&p.dispatch(meet))
  p.dispose();p.dispose()
  assert.equal(p.dispatch(end(p)),false)
  assert.equal(locks,0)
  assert.deepEqual(c.position,original)
  assert.equal(p.state().reward,null)
})

test('safe checkpoints preserve identity and require fresh proximity, including reload mid-line',()=>{
  const s=store(),open=()=>pilotObjective(pack,pilotLedger(s),noop)
  const p=open()
  for(const [event,expected] of [[null,'approach'],[enter,'meet'],[meet,'meet'],[leave,'approach']]){
    if(event)assert.ok(p.dispatch(event))
    const next=open()
    const a=next.state()
    assert.deepEqual([a.step,a.actor,a.objective,a.reward],[expected,actor,'INTERACT',null])
    assert.equal(next.dispatch(meet),false)
    assert.ok(next.dispatch(enter)&&next.dispatch(meet))
    next.dispose()
  }
})

test('denied storage retains session progress and a stale content version cannot grant a flag',()=>{
  const deny=()=>{throw Error('denied')}
  for(const storage of [store(),{getItem:deny,setItem:deny}]){
    const ledger=pilotLedger(storage)
    const p=pilotObjective(pack,ledger,noop)
    assert.ok(p.dispatch(enter)&&p.dispatch(meet)&&p.dispatch(end(p)))
    assert.equal(pilotObjective(pack,ledger,noop).state().reward,'pilot.greeted')
    const fresh=pilotObjective({...pack,contentVersion:pack.contentVersion+1},ledger,noop)
    assert.equal(fresh.state().step,'approach')
    assert.equal(fresh.state().reward,null)
  }
})

test('invalid transitions and weather, combat or non-flag objectives cannot acquire presentation',()=>{
  for(const change of [m=>m.steps[1].next='done',m=>m.weatherOverride='rain',m=>m.objectiveType='COMBAT',
    m=>m.unlockReward.kind='weapon',m=>m.steps[2].target='other',m=>m.triggerZone='other']){
    const data=structuredClone(pack)
    change(data.records.find(r=>r.kind==='mission'))
    assert.throws(()=>pilotObjective(data,pilotLedger(),noop),/pilot/)
  }
})

test('overlapping scene tickets cannot overwrite a completed flag or grant twice',()=>{
  const storage=store(),ledger=pilotLedger(storage)
  let stops=0
  const a=pilotObjective(pack,ledger,()=>()=>stops++)
  const b=pilotObjective(pack,ledger,noop)
  for(const p of [a,b])assert.ok(p.dispatch(enter)&&p.dispatch(meet))
  assert.ok(b.dispatch(end(b)))
  const count=storage.writes.length
  assert.equal(a.dispatch(end(a)),false)
  assert.equal(stops,1)
  assert.equal(a.state().reward,'pilot.greeted')
  assert.equal(storage.writes.length,count)
})
