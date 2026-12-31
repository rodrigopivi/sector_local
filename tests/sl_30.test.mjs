import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {bout} from '../src/game/ring.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}

// Guards when a blow comes and answers with a chain (SL_33 tests the rules themselves).
function win(run,report){
  for(let n=0;n<60*400;n++){
    const {phase,fighters:[me,he]}=run.read(),d=he.x-me.x
    if(phase==='won')return
    if(phase==='lost')run.retry()
    const danger=phase==='fight'&&d<1.8&&me.state!=='attack'&&(he.state==='attack'||he.state==='jump')
    run.hold('guard',danger);run.hold('down',danger&&he.move==='sweep');run.hold('right',!danger&&d>1.05)
    if(phase==='fight'&&!danger&&n%6===0)run.press(me.move==='hook'||d>1.2?'kick':'punch')
    const event=run.step(1/60)
    if(event)report(event)
  }
  assert.fail('The fight did not finish')
}
test('in-memory handoff from M02, night entry, abort, save, restore and replay',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},logLevel:'silent',optimizeDeps:{noDiscovery:true,entries:[]}})
  const {openingSession}=await server.ssrLoadModule('/src/cities/arequipa/opening.ts')
  await server.close()
  let raw=null,restores=0,writes=0
  const storage={getItem:()=>raw,setItem(_,save){raw=save;writes++}}
  const walk={feet:{x:0,y:.055,z:0},onFoot:true,paused:false,beginAttempt:()=>back=>{if(back)restores++}}
  const open=game=>openingSession(walk,{opening:()=>()=>{}},walk.feet,null,storage,game)
  const {game}=open()
  for(const m of data.missions.slice(0,2)){
    game.begin(m.id)
    for(const s of m.stages)for(const target of s.targets??[undefined])assert.ok(game.dispatch(game.read().token,s.events[0],target))
  }
  const third=open(game)
  assert.equal(third.id,'M03')
  assert.equal(third.enter(false,false),false)
  Object.assign(walk.feet,third.anchor)
  assert.ok(third.enter(false,false))
  assert.ok(game.dispatch(game.read().token,'round1'))
  third.leave(true)
  assert.equal(restores,1)
  assert.equal(game.read().next,'M03')
  for(const session of [third,open(game)]){
    assert.ok(session.enter(true,true))
    assert.equal(game.read().stage.id,'round1')
    win(bout(),event=>assert.ok(game.dispatch(game.read().token,event)))
    session.leave(true)
    assert.equal(game.read().next,'M04')
    assert.deepEqual(game.read().ledger[2].grants,['meleeCounter','cash'])
  }
  assert.equal(writes,3)
  assert.equal(open().game.read().next,'M04')
})

test('all live handoffs can register cleanup after the previous scene has settled',async()=>{
  // Replace just the visuals. The real mount, campaign, parent lifetime and
  // callbacks have to survive both transitions without a page reload.
  const stub={name:'mock-views',enforce:'pre',transform(_,id){
    const view=id.endsWith('/cleanPlaza.ts')?'mountPlaza':id.endsWith('/takedown.ts')?'mountTakedown':
      id.endsWith('/arequipa/ring/index.ts')?'mountRing':id.endsWith('/arequipa/express/index.ts')?'mountExpress':undefined
    if(id.endsWith('/arequipa/savings.ts'))return 'export const purse=()=>({update(){},dispose(){}})'
    if(id.endsWith('/arequipa/replays.ts'))return 'export const forget=()=>{},replays=()=>({draw(){},dispose(){}})'
    if(!view)return
    return `
      export const plazaObstacles=[]
      export function ${view}(walk,session,host,scope,...args){
        scope.defer(()=>{host.released.push(session.id)})
        host.entered.push(session.id)
        if(session.id==='M03')host.asked=args[1]
        host.next=()=>{
          const game=session.game
          game.begin(session.id)
          for(const stage of game.read().mission.stages){
            for(const target of stage.targets??[undefined])game.dispatch(game.read().token,stage.events[0],target)
          }
          args.at(-1)([])
        }
        return {update(){},fight(){return true}}
      }`
  }}
  const server=await createServer({plugins:[stub],server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    logLevel:'silent',optimizeDeps:{noDiscovery:true,entries:[]}})
  try{
    const {mountOpening}=await server.ssrLoadModule('/src/cities/arequipa/opening.ts')
    const host={entered:[],released:[]},feet={x:0,z:0,y:.055}
    const mounted=await mountOpening({feet},{},new URLSearchParams(),feet,host)
    const tick=()=>new Promise(resolve=>setImmediate(resolve))
    host.next();await tick()
    assert.deepEqual(host.entered,['M01','M02'])
    host.next();await tick()
    assert.deepEqual(host.entered,['M01','M02','M03'])
    assert.equal(host.asked,false)
    assert.ok(mounted.scene.fight(0,null))
    host.next();await tick()
    assert.deepEqual(host.entered,['M01','M02','M03','M04'])
    await mounted.dispose();await tick()
    assert.deepEqual(host.released.sort(),host.entered)
  }finally{await server.close()}
})
