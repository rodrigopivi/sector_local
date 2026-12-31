import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=f=>server.ssrLoadModule('/src/cities/arequipa/'+f)
const {pay,savings,soles}=await load('savings.ts'),{replayAddress}=await load('replays.ts')
await server.close()
const {missions}=JSON.parse(readFileSync('content/scenarios/arequipa.json','utf8')),done=(n,clean=true)=>missions.slice(0,n).map(m=>({id:m.id,clean}))

test('the savings follow from the finished missions, so an old save has them too (SL_74)',()=>{
  assert.deepEqual([0,1,2,3,4,7].map(n=>savings(done(n))),[0,70,70,370,570,570])
  assert.equal(savings(done(1,false)),50)
  assert.deepEqual([0,570,1250,1234567].map(soles),['S/ 0','S/ 570','S/ 1,250','S/ 1,234,567'])
})
test('every built mission that promises cash pays, and no other says so (SL_74)',()=>{
  for(const m of missions.slice(0,7))assert.equal(!!pay[m.id],m.unlockReward.includes('cash'),m.id)
  for(const f of ['cleanPlaza','ring/index','express/index'])assert.doesNotMatch(readFileSync(`src/cities/arequipa/${f}.ts`,'utf8'),/efectivo|Ganaste dinero|Premio: dinero/)
})
test('a replay keeps the rest of the address (SL_74)',()=>{
  assert.equal(replayAddress('http://localhost:5173/?quality=low&replay=M01#x','M04'),'http://localhost:5173/?quality=low&replay=M04#x')
  assert.equal(replayAddress('https://sectorlocal.com/','M02'),'https://sectorlocal.com/?replay=M02')
})
