import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {pursuit,pursuitRoute,LOOSE}=await load('cities/arequipa/pursuit'),{stance,GRIP,chaseRules}=await load('cities/arequipa/takedown')
const {campaign}=await load('generative/mission/bridge'),{config}=await load('instances/opening'),{openingSession}=await load('cities/arequipa/opening')
const {counter,barman}=await load('cities/arequipa/invitation'),{cafePlan}=await load('interiors/cafe'),{interior,cafeSite}=await load('interiors/layout')
const {createTraversal,openThreshold}=await load('traversal'),{portalDimensions}=await load('portalStairs'),{clearance}=await load('pedestrians')
await server.close()

/** A chase in which the player always stands beside him. */
function chase(slips,grip){
  const game=campaign(config)
  game.begin('M01');for(const s of game.read().mission.stages)for(const t of s.targets??[undefined])game.dispatch(game.read().token,s.events[0],t)
  game.begin('M02')
  const run=pursuit(game,{allows:()=>true},chaseRules,()=>1,slips,grip);let sequence=0
  const step=(action,dt=1/60)=>{const p=run.read().position,at={x:p.x-p.tx,y:p.y,z:p.z-p.tz}
    run.advance(dt,{controls:{},focused:true,onFoot:true,sprinting:false,from:at,to:at,facing:{x:p.tx,z:p.tz},blocks:[],visible:()=>true,occupied:()=>false,safe:()=>true},
      action&&{token:game.read().token,sequence:sequence++,actor:'player',target:action==='recover'?'tourist.gear':'pickup.runner',action})
    return run.read()}
  step('witness');for(let i=0;i<60;i++)step()
  return {game,step,run}
}
test('the last catch only holds him, and the blow stops him (SL_53)',()=>{
  const {game,step}=chase(1,2)
  assert.equal(step('disable').phase,'chase');for(let t=0;t<LOOSE+.1;t+=1/60)step()
  const held=step('disable');assert.equal(held.phase,'held');assert.equal(game.read().stage.id,data.missions[1].stages[1].id)
  const {distance}=step();assert.equal(step().distance,distance,'he stands still')
  assert.equal(step('disable').phase,'secured');assert.equal(step('recover').phase,'recovered');assert.equal(game.read().next,'M03')
})
test('without the blow he breaks free and can be caught again (SL_53)',()=>{
  const {step}=chase(0,1)
  assert.equal(step('disable').phase,'held');let last
  for(let t=0;t<1.1;t+=1/60)last=step()
  assert.equal(last.phase,'chase');assert.equal(last.shaken,1);assert.equal(step('disable').phase,'chase','not at once')
  for(let t=0;t<LOOSE;t+=1/60)step()
  assert.equal(step('disable').phase,'held');assert.equal(step('disable').phase,'secured')
  assert.ok(GRIP.easy>GRIP.normal&&GRIP.normal>GRIP.hard&&GRIP.hard>2)
})
test('there is room to fall wherever he is caught (SL_53)',()=>{
  const route=pursuitRoute(),{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:0,z:-12}),clear=(x,z)=>clearance(x,z,blocks),tight=[]
  for(let m=46;m<route.total;m+=2){
    const p=route.at(m)
    for(const back of [-1.3,1.3]){
      const s=stance(p,{x:p.x+p.tx*back,z:p.z+p.tz*back},clear),x=(p.x-s.x)/.68,z=(p.z-s.z)/.68
      if(clear(s.x,s.z)<.3||[.6,1.1,1.6].some(d=>clear(p.x+x*d,p.z+z*d)<.2))tight.push(m+' '+back)
    }
  }
  assert.deepEqual(tight,[])
})
test('M03 begins at the bar of the café, which can be reached on foot (SL_53)',()=>{
  const place=interior(cafePlan,cafeSite),leaves=place.leaves('cafe-door',1),blocks=[...place.walls,...place.fixtures,...leaves]
  assert.equal(place.ground(counter),cafeSite.y);assert.equal(place.ground(barman),cafeSite.y)
  // Behind the bar, clear of it and of the shelf.
  assert.ok(clearance(barman.x,barman.z,blocks)>.3);assert.ok(clearance(counter.x,counter.z,blocks)>.45)
  const walk={feet:{x:0,y:.055,z:0},onFoot:true,paused:false,beginAttempt:()=>()=>{}},{cityId,version,seed}=data
  const save=JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,2).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})
  const session=openingSession(walk,{opening:()=>()=>{}},{x:0,z:0},null,{getItem:()=>save,setItem(){}})
  assert.equal(session.id,'M03')
  for(const [x,y,z,near] of [[-1.5,.055,-12,false],[10.5,.035,-122.4,false],[11.05,.035,-130.45,true]]){Object.assign(walk.feet,{x,y,z});assert.equal(session.near(),near,String([x,z]))}
  // The offer of the door ends before the bar, so the same key never does both.
  assert.ok(place.local({x:counter.x,z:counter.z+2}).v<-3.4)
})
