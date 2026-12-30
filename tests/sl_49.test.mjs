import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {round,levels}=await load('cities/arequipa/express/rules'),{createTraversal,groundSampler}=await load('traversal'),{portalDimensions}=await load('portalStairs')
await server.close()
const ground=groundSampler()
/** An officer of the third beat who looks at somebody some metres ahead, in an open street. */
function face(level,metres){
  const r=round(level,ground),s=r.serenos[2],{blocks,feet}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:50,z:0})
  r.begin(0,true);s.yaw=Math.PI;Object.assign(s.at,{x:50,z:-metres})
  return {r,s,blocks,p:{...feet}}
}
const far=(s,p)=>Math.hypot(s.at.x-p.x,s.at.z-p.z)

test('after the whistle the officer comes closer at once, and nobody is caught before the run (SL_49)',()=>{
  for(const level of ['easy','normal','hard']){
    const {r,s,blocks,p}=face(level,8);let e,time=0
    while(e!=='seen'){e=r.step(1/60,p,blocks);assert.ok((time+=1/60)<5)}
    assert.ok(s.halting);const from=far(s,p)
    for(let t=0;t<.5;t+=1/60)r.step(1/60,p,blocks)
    assert.ok(s.speed>1&&from-far(s,p)>.6,level+' came '+(from-far(s,p)))
    while(s.halting){r.step(1/60,p,blocks);assert.ok(r.running&&far(s,p)>2)}
    assert.ok(s.mood==='chase')
  }
})
test('the one who caught the player holds them at arm\'s length, and the others stand (SL_49)',()=>{
  const {r,s,blocks,p}=face('normal',4);let e
  for(let k=0;k<900&&e!=='caught';k++)e=r.step(1/60,p,blocks)
  assert.equal(e,'caught');assert.equal(r.taker,s);assert.equal(r.running,false)
  const others=r.serenos.filter(o=>o!==s).map(o=>({...o.at}))
  for(let k=0;k<240;k++)r.arrest(1/60,p)
  assert.ok(far(s,p)<1.06&&far(s,p)>.8,far(s,p)+' m');assert.equal(s.speed,0)
  const to=Math.atan2(-(p.x-s.at.x),-(p.z-s.at.z))-s.yaw;assert.ok(Math.abs(Math.atan2(Math.sin(to),Math.cos(to)))<.05)
  r.serenos.filter(o=>o!==s).forEach((o,i)=>assert.deepEqual({...o.at},others[i]))
})
test('there are spare packages, and fewer when it is harder (SL_49)',()=>{
  assert.ok(levels.easy.extra>levels.normal.extra&&levels.normal.extra>levels.hard.extra&&levels.hard.extra>0)
})
