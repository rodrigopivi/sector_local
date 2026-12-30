import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import profile from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {openingSession}=await server.ssrLoadModule('/src/cities/arequipa/opening.ts')
await server.close()
const code=f=>readFileSync(f,'utf8'),{cityId,version,seed}=data
function chase(){
  const calls=[],saved=JSON.stringify({cityId,version,seed,completed:[data.missions[0]].map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})
  const walk={feet:{x:0,y:.055,z:0},onFoot:true,paused:false,beginAttempt:()=>()=>{calls.push('walk')}}
  const lighting={opening:name=>{calls.push(name);return()=>{calls.push('clear')}}}
  const session=openingSession(walk,lighting,{x:0,z:0},null,{getItem:()=>saved,setItem(){}})
  Object.assign(walk.feet,session.anchor)
  assert.ok(session.enter(false,false))
  return {session,calls}
}
test('it rains in the chase of the pickpocket and in no other opening mission (SL_51)',()=>{
  const wet=data.missions.slice(0,4).filter(m=>profile.climates[m.weatherOverride].rain>0)
  assert.deepEqual(wet.map(m=>m.id),['M02'])
  assert.equal(profile.climates[wet[0].weatherOverride].lightning,0,'no flashes')
})
test('the rain ends when the player leaves, and otherwise once the bag is back (SL_51)',()=>{
  const lost=chase();lost.session.leave(true)
  assert.deepEqual(lost.calls,['Sudden Shower','clear','walk'])
  const won=chase();won.session.leave(false,true)
  assert.deepEqual(won.calls,['Sudden Shower','walk'],'still raining')
  won.session.clear();won.session.clear();won.session.leave()
  assert.deepEqual(won.calls,['Sudden Shower','walk','clear'],'cleared once')
})
test('the buttons of the light and the rain stay hidden until the key is pressed (SL_51)',()=>{
  assert.match(code('src/style.css'),/body:not\(\.weather-menu\) :is\(\.lighting,\.weather\)[^{]*\{display:none\}/)
  assert.match(code('src/lighting.ts'),/e\.code!=='Backquote'&&e\.key!=='`'/)
})
