// ANIM_11 • Getting on and off a bicycle without a jump.
import test from 'node:test'
import assert from 'node:assert/strict'
import {loadGame,places,stage,step,trial} from '../tasks/evidence/ANIM_11/measure.mjs'
const game=await loadGame()
const near=(a,b,say)=>assert.ok(Math.abs(a-b)<1e-6,`${say}: ${a} and ${b}`)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

test('nobody jumps getting on or off, at any bicycle, from any side, facing any way',()=>{
  let n=0
  for(const bike of game.parkedBicycles)for(const at of places(game,bike)){
    const f=n++*75%360,t=trial(game,at,bike.yaw+f*Math.PI/180,{reduced:n%3===0}),{log,from}=t,say=`${bike.id} from ${at.a}° at ${at.r} m facing ${f}°`
    const first=step(log[0],log[1]),end=step(log[from+48],log[from+49])
    assert.ok(first.move<50&&first.turn<4,`${say}: first frame ${JSON.stringify(first)}`)
    // A kerb under one foot is found only on foot, so the shoe may still settle a little.
    assert.ok(end.move<20&&end.turn<13,`${say}: last frame ${JSON.stringify(end)}`)
    for(let i=1;i<log.length;i++){const s=step(log[i-1],log[i]);assert.ok(s.move<290&&s.turn<36,`${say}: frame ${i} ${JSON.stringify(s)}`)}
    // The turn takes the shorter way and is over in a quarter of a second.
    const turned=log.slice(0,18).map(l=>wrap(l.yaw-bike.yaw))
    for(let i=1;i<turned.length;i++)assert.ok(Math.abs(turned[i])<=Math.abs(turned[i-1])+1e-6,say+' turns away')
    near(turned[16],0,say+' still turning')
    // Once riding, everything is where the clip has it.
    assert.equal(t.state.phase,'riding');near(wrap(t.state.yaw-bike.yaw),0,say+' heading')
  }
  assert.equal(n,202)
})
test('the player gets off where there is room, and on the usual side when neither has any',()=>{
  const bike=game.parkedBicycles.find(b=>b.id==='plaza-east'),r={x:Math.cos(bike.yaw),z:-Math.sin(bike.yaw)},spot=s=>({x:bike.x+r.x*.7*s,z:bike.z+r.z*.7*s})
  const post=s=>({...spot(s),c:1,s:0,w:.1,d:.1,top:9})
  for(const [sides,lands] of [[[],1],[[1],-1],[[1,-1],1]]){
    const s=stage(game,spot(1),bike.yaw),blocks=sides.map(post);s.ride.attach(blocks)
    assert.ok(s.ride.mount(s.feet,s.actor));for(let i=0;i<75;i++)s.step()
    assert.equal(s.ride.dismount(),'ok');for(let i=0;i<60&&!s.off;i++)s.step()
    near(s.off.x,spot(lands).x,sides+' x');near(s.off.z,spot(lands).z,sides+' z')
  }
})
test('getting on cut short leaves nothing of the ride in the walk',()=>{
  const bike=game.parkedBicycles.find(b=>b.id==='plaza-east'),at=places(game,bike)[8]
  for(const cut of [1,6,14,30]){
    const {s}=trial(game,at,bike.yaw+2,{cut}),{actor}=s
    s.off={};actor.reset(0);s.step();const after=s.facts().own.map(q=>q.toArray())
    const fresh=game.protagonist();fresh.root.position.copy(actor.root.position);fresh.pose(1/60,0,false,false)
    const own=[fresh.joints.hips,fresh.joints.chest,fresh.joints.head,...fresh.joints.limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow])]
    own.forEach((b,i)=>b.quaternion.toArray().forEach((v,k)=>assert.ok(Math.abs(v-after[i+1][k])<1e-6,`cut at ${cut}, joint ${i}`)))
  }
})
test('the camera goes over from the player to the bicycle and back, and has the bicycle in between',()=>{
  for(const bike of game.parkedBicycles)for(const at of places(game,bike)){
    const s=stage(game,at,bike.yaw),none={drive:0,brake:0,steer:0},say=`${bike.id} from ${at.a}° at ${at.r} m`;let was={...s.feet}
    assert.ok(s.ride.mount(s.feet,s.actor))
    const next=()=>{const out=s.ride.step(1/60,none,s.actor,false),to=out.feet??out.off;assert.ok(Math.hypot(to.x-was.x,to.z-was.z)<.2,say);was=to;return out}
    for(let i=1;i<=75;i++){next();if(i>=15){near(was.x,s.ride.state.x,say);near(was.z,s.ride.state.z,say)}}
    s.ride.dismount()
    for(let i=1;i<=33;i++){next();near(was.x,s.ride.state.x,say);near(was.z,s.ride.state.z,say)}
    let i=33;while(!next().off)assert.ok(++i<50,say)
  }
})
