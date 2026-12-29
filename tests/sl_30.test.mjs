import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {bout} from '../src/game/ring.ts'
import data from '../content/scenarios/arequipa.json' with {type:'json'}

function win(run,report){
  for(let frame=0;frame<5000;frame++){
    const f=run.read()
    if(f.phase==='won')return
    if(f.wind&&f.attack>0&&!f.slip)run.act('slip')
    else if(!f.punch&&!f.slip)run.act(f.combo%3===2?'hook':'jab')
    const event=run.step(.016)
    if(event)report(event)
  }
  assert.fail('The fight did not finish')
}
test('attack on the first frame and buffer the next two punches before recovery',()=>{
  const run=bout(),hp=run.read().enemy
  run.act('jab');run.step(1/60)
  assert.ok(run.read().punch>0)
  run.step(.065)
  assert.equal(run.read().enemy,hp-10)
  run.act('jab');run.step(.24)
  assert.equal(run.read().enemy,hp-20)
  run.act('hook');run.step(.31)
  assert.equal(run.read().combo,3)
  assert.equal(run.read().enemy,hp-50)
})
test('step out of range, miss, close distance and attack again',()=>{
  const r=bout()
  r.hold('left',true);r.step(.45);r.hold('left',false)
  r.act('jab');r.step(.1)
  assert.equal(r.read().result,'miss')
  r.hold('right',true);r.step(.22);r.clear()
  r.act('jab');r.step(.1)
  assert.equal(r.read().result,'hit')
})
test('parry, dodge, and counter work without requiring a defence before punching',()=>{
  for(const move of ['guard','slip']){
    const r=bout()
    r.step(.94);r.act(move);r.step(.18)
    assert.equal(r.read().life,100)
    assert.ok(r.read().counter>0)
    r.act('jab');r.step(.1)
    assert.equal(r.read().result,'counter')
  }
})
test('waiting or holding just one attack loses. Each KO is delivered once',()=>{
  for(const action of ['hook','jab',undefined]){
    const run=bout()
    if(action)run.hold(action,true)
    for(let i=0;i<500;i++)run.step(.1)
    assert.equal(run.read().phase,'lost')
  }
  for(const mode of ['easy','normal','hard']){
    const run=bout(mode),events=[]
    win(run,event=>events.push(event))
    assert.equal(run.read().life,100)
    assert.deepEqual(events,['round1','round2','round3'])
    assert.equal(run.step(.1),undefined)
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
