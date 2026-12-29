import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},logLevel:'silent',optimizeDeps:{noDiscovery:true,entries:[]}})
const {openingSession}=await server.ssrLoadModule('/src/cities/arequipa/opening.ts')
await server.close()
const start={x:0,z:35},lighting={opening:()=>()=>{}}
function player(){
  const ends=[]
  return {ends,onFoot:true,paused:false,feet:{...start,y:.055},beginAttempt:()=>back=>ends.push(back)}
}
test('an attempt leaves the player in place unless they are sent back',()=>{
  const walk=player(),session=openingSession(walk,lighting,start,null)
  session.enter(false,false);session.leave()
  session.enter(false,false);session.leave(true)
  session.enter(false,false);session.leave()
  assert.deepEqual(walk.ends,[false,true,false])
})
test('M02 follows M01 in the same campaign, also when nothing can be saved',()=>{
  const closed={getItem(){return null},setItem(){throw Error('denied')}}
  const walk=player(),first=openingSession(walk,lighting,start,null,closed)
  assert.ok(first.enter(false,false))
  for(const s of data.missions[0].stages)for(const target of s.targets??[undefined])first.game.dispatch(first.game.read().token,s.events[0],target)
  assert.deepEqual(first.game.read().completed.map(m=>m.id),['M01'])
  first.leave()
  const second=openingSession(walk,lighting,start,'M02',closed,first.game)
  assert.equal(second.id,'M02')
  assert.equal(second.near(),false)
  Object.assign(walk.feet,second.anchor)
  assert.ok(second.enter(false,false))
})
