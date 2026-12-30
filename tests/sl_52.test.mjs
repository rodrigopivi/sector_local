import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {openingSession}=await server.ssrLoadModule('/src/cities/arequipa/opening.ts'),{pellet}=await server.ssrLoadModule('/src/cities/arequipa/pellets.ts')
await server.close()
const code=readFileSync('src/cities/arequipa/cleanPlaza.ts','utf8')

test('a pellet meets somebody from their shoes to their hair (SL_52)',()=>{
  const eye={x:0,y:8,z:40}
  for(let up=.1;up<1.7;up+=.1){
    const person={id:'a',x:0,y:0,z:0,height:1.72,sheltered:false},v={x:0,y:up-eye.y,z:-eye.z},l=Math.hypot(v.x,v.y,v.z)
    const shot=pellet(eye,{x:0,y:v.y/l,z:v.z/l},()=>({birds:[],people:[person],blocks:[]}));let hit
    for(let i=0;i<200&&!hit;i++)hit=shot.step(1/60)
    assert.equal(hit.kind,'person',up.toFixed(1)+' m')
  }
})
test('after a loss the player is back where they took the job, and only there takes it again (SL_54)',()=>{
  const backs=[],walk={feet:{x:0,y:.055,z:35},onFoot:true,paused:false,beginAttempt:()=>back=>backs.push(back)}
  const session=openingSession(walk,{opening:()=>()=>{}},{x:0,z:35},null,{getItem:()=>null,setItem(){}})
  assert.equal(session.enter(false,false),true);Object.assign(walk.feet,{y:7,z:58});session.leave(true)
  assert.deepEqual(backs,[true]);assert.equal(session.enter(false,false),false,'not from the gallery')
  assert.equal(session.game.read().next,data.missions[0].id,'nothing is won by losing')
  assert.match(code,/leave\(true\);walk\.stumble\(0\);announce\(\)/)
  assert.match(readFileSync('src/cities/arequipa/lost.ts','utf8'),/PERDISTE/)
})
test('every shot that is not a bird loses the job, and nothing marks the pigeons (SL_52)',()=>{
  assert.match(code,/if\(hit\.kind==='gone'\)\{lose\('miss'\);return\}/)
  assert.match(code,/lose\(hit\.kind==='person'\?'person':'miss'\)/)
  assert.match(code,/si fallas un tiro o le das a una persona, pierdes la misión y empiezas de cero/)
  assert.doesNotMatch(code,/«Palomas»|marks/)
})
