import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {round,clients,limit,giver}=await server.ssrLoadModule('/src/cities/arequipa/express/rules.ts'),{groundSampler}=await server.ssrLoadModule('/src/traversal.ts'),{parkedBicycles}=await server.ssrLoadModule('/src/vehicles/parking.ts')
await server.close()
const ground=groundSampler(),c=clients[0],there={x:c.x,y:ground(c)??0,z:c.z},code=readFileSync('src/cities/arequipa/express/index.ts','utf8')

test('the clock stands until the player gets on, and only a bicycle arrives (SL_56)',()=>{
  const run=round('normal',ground);run.begin(0)
  for(let t=0;t<30;t+=.1)run.step(.1,{x:-22,y:.05,z:-35},[],true,true)
  assert.equal(run.left,limit(0,'normal'))
  run.step(1,{x:-22,y:.05,z:-35},[],true);assert.ok(run.left<limit(0,'normal'))
  // At the client on foot, and then on the bicycle.
  assert.equal(run.step(.1,there,[],true),undefined);assert.equal(run.step(.1,there,[]),'arrived')
})
test('the mission says that it is done by bicycle, and one stands near the courier (SL_56)',()=>{
  assert.match(code,/!came&&!walk\.riding\|\|walk\.riding&&pace>2\.5,!mounted/)
  assert.match(code,/<b>El reparto es en bicicleta\.<\/b>/);assert.match(code,/<b>You deliver by bicycle\.<\/b>/)
  assert.ok(parkedBicycles.some(b=>Math.hypot(b.x-giver.x,b.z-giver.z)<8))
  assert.match(readFileSync('GAME_DESIGN_PLAN.md','utf8'),/Timed bicycle delivery/)
})
