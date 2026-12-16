import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTurn,travelHeading}=await server.ssrLoadModule('/src/turn.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
await server.close()

test('orbit and blocked input cannot steer idle feet, slides follow travel, braking anticipates a reversal',()=>{
  for(let i=0;i<360;i++)assert.equal(travelHeading(0,0,Math.sin(i),Math.cos(i)),undefined)
  assert.equal(travelHeading(.06,0,1,-1),-Math.PI/2)
  assert.equal(Math.abs(travelHeading(0,-.05,0,1)),Math.PI)
})
for(const hz of [30,60,120])test('bounded reversal, reduced lean and idle settle at '+hz+' Hz',()=>{
  const full=createTurn(),low=createTurn()
  let last=0
  for(let i=0;i<hz/2;i++){
    const target=i%2?Math.PI:-Math.PI
    const a=full.update(1/hz,target,6.4,false,false)
    const b=low.update(1/hz,target,6.4,false,true)
    assert.equal(a.yaw,b.yaw)
    assert.ok(a.yaw>=last && a.yaw-last<=10/hz+1e-9)
    assert.ok(b.bank<=a.bank*.23 && b.drop<=a.drop*.23)
    if(i===Math.floor(hz/6))assert.ok(a.bank>.16 && a.lead>a.lag && a.drop>.035)
    last=a.yaw
  }
  assert.ok(last>3.12)
  for(let i=0;i<hz;i++)full.update(1/hz,undefined,0,false,false)
  assert.equal(full.active,false)
  assert.ok(Math.abs(full.update(1/hz,-Math.PI+.02,1,false,false).yaw-Math.PI)<.021)
})
test('two sides mirror, zero time freezes and reset removes residual twist',()=>{
  const a=createTurn(),b=createTurn()
  const p=a.update(.05,1,1,false,false),q=b.update(.05,-1,1,false,false)
  for(const key of ['bank','lag','lead','yaw'])assert.equal(p[key],-q[key])
  assert.equal(p.drop,q.drop)
  const saved={...p}
  assert.deepEqual(a.update(0,-1,0,false,false),saved)
  const actor=protagonist()
  actor.pose(.05,1,false,false,-1)
  assert.ok(actor.root.rotation.y<0)
  actor.reset()
  assert.equal(actor.root.rotation.y,0)
  for(let i=0;i<60;i++)actor.pose(1/60,0,false,false)
  assert.equal(actor.root.rotation.y,0)
})
