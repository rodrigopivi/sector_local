import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {bout} from '../src/game/ring.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}

function win(run,report){
  for(let frame=0;frame<5000;frame++){
    const state=run.read()
    if(state.phase==='won')return
    if(state.phase==='tell'&&state.progress>.63)run.act(state.heavy?'slip':'guard')
    if(state.canHit){
      const event=run.act('jab')
      if(event)report(event)
    }
    run.step(.025)
  }
  assert.fail('The fight did not finish')
}
test('waiting and button mashing lose. Guard commits once and a late block earns two punches',()=>{
  for(const action of ['jab','slip',undefined]){
    const run=bout()
    for(let i=0;i<500;i++){
      if(action)run.act(action)
      run.step(.1)
    }
    assert.equal(run.read().phase,'lost')
    assert.equal(run.read().enemy,60)
  }
  for(const late of [true,false]){
    const run=bout()
    run.step(late?3:2.1)
    run.act('guard');run.act('slip')
    run.step(late?.5:1.4)
    run.act('jab');run.act('jab')
    assert.equal(run.read().enemy,45)
    run.step(.31);run.act('jab')
    assert.equal(run.read().enemy,late?35:45)
  }
})
test('every difficulty permits a clean run. Each KO is delivered exactly once',()=>{
  for(const mode of ['easy','normal','hard']){
    const run=bout(mode),events=[]
    win(run,event=>events.push(event))
    assert.equal(run.read().life,100)
    assert.deepEqual(events,['round1','round2','round3'])
    assert.equal(run.act('jab'),undefined)
  }
})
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

test('both live handoffs can register cleanup after the previous scene has settled',async()=>{
  // Replace just the visuals. The real mount, campaign, parent lifetime and
  // callbacks have to survive both transitions without a page reload.
  const stub={name:'mock-views',enforce:'pre',transform(_,id){
    const view=id.endsWith('/cleanPlaza.ts')?'mountPlaza':id.endsWith('/takedown.ts')?'mountTakedown':
      id.endsWith('/arequipa/ring/index.ts')?'mountRing':undefined
    if(!view)return
    return `
      export const plazaObstacles=[]
      export function ${view}(walk,session,host,scope,...args){
        scope.defer(()=>{host.released.push(session.id)})
        host.entered.push(session.id)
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
    assert.ok(mounted.scene.fight(0,null))
    await mounted.dispose();await tick()
    assert.deepEqual(host.released.sort(),host.entered)
  }finally{await server.close()}
})
