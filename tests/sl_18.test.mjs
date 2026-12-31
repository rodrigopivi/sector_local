import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},logLevel:'silent',optimizeDeps:{noDiscovery:true,entries:[]}})
const {openingSession}=await server.ssrLoadModule('/src/cities/arequipa/opening.ts')
await server.close()
const start={x:0,z:35}
function fixture(raw=null,replay=null){
  const calls=[]
  const walk={onFoot:true,paused:false,feet:{...start,y:.055},beginAttempt(){
    calls.push('capture')
    return ()=>calls.push('restored')
  }}
  const lighting={opening(name){calls.push(name);return ()=>calls.push('reset')}}
  const store={getItem(){if(raw instanceof Error)throw raw;return raw},setItem(){calls.push('write')}}
  const session=openingSession(walk,lighting,start,replay,store)
  return {walk,lighting,calls,session}
}
function save(count){
  const {cityId,version,seed}=data
  return JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,count).map(m=>({
    id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])
  }))})
}
test('Opening only admits a nearby grounded, unpaused walker once',()=>{
  const {session,walk,calls}=fixture(null,'M02')
  assert.equal(session.id,'M01')
  for(const patch of [{onFoot:false},{paused:true},{feet:{...start,y:1}},{feet:{x:3,y:.055,z:35}}]){
    const snapshot={...walk}
    Object.assign(walk,patch)
    assert.equal(session.enter(false,false),false)
    Object.assign(walk,snapshot)
  }
  assert.deepEqual(calls,[])
  assert.ok(session.enter(false,false))
  assert.equal(session.enter(false,false),false)
  session.leave()
  session.leave()
  assert.deepEqual(calls,['capture','Bright Day','reset','restored'])
})
test('Opening reload and completed replay preserve the checkpoint',()=>{
  for(const [count,replay,id] of [[1,null,'M02'],[1,'M01','M01'],[2,'M02','M02'],[2,null,'M03'],[3,'M03','M03'],[3,null,'M04'],[4,'M04','M04'],[4,null,'M05'],[5,'M05','M05'],[5,null,'M06'],[6,'M06','M06'],[6,null,'M07'],[7,'M07','M07'],[7,null,'M07']]){
    const {session,walk,calls}=fixture(save(count),replay)
    assert.equal(session.id,id)
    assert.equal(session.completed.length,count)
    Object.assign(walk.feet,session.anchor)
    assert.ok(session.enter(true,true))
    session.leave()
    assert.deepEqual(calls,id==='M03'?['capture','restored']:['capture',id==='M01'?'Bright Day':id==='M07'?'Dusk':id==='M06'?'Sunny Afternoon':id==='M05'?'Night':id==='M04'?'Dusk / Sunset':'Sudden Shower','reset','restored'])
  }
})
test('Opening handles protected and inaccessible storage',()=>{
  assert.equal(fixture('{').session.checkpoint.status,'protected')
  assert.equal(fixture(new Error()).session.checkpoint.status,'memory')
  assert.equal(fixture().session.checkpoint.status,'saved')
})
test('Failed apply releases the walk once and a fresh attempt can start',()=>{
  const {session,lighting,calls}=fixture()
  const normal=lighting.opening
  lighting.opening=()=>{throw Error('lighting')}
  assert.throws(()=>session.enter(false,true),/lighting/)
  assert.equal(session.active,false)
  assert.deepEqual(calls,['capture','restored'])
  lighting.opening=normal
  assert.ok(session.enter(false,true))
  session.leave()
})
