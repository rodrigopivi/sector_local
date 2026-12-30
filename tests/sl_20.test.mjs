import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import data from '../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../content/cities/arequipa/profiles/campaign.json' with {type:'json'}
import {campaign} from '../src/generative/mission/bridge.ts'
import {compileCampaign} from '../src/generative/mission/graph.ts'
import {bindProfiles,capabilities} from '../src/generative/capabilities/index.ts'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {pursuit,pursuitRoute}=await load('cities/arequipa/pursuit')
const {crates}=await load('cities/arequipa/crates')
const {LIMIT,STUMBLE,HEAD_START,levels,chasePace,chaseRules,grab,lair,tourist}=await load('cities/arequipa/takedown')
const {createTraversal,radius,collisionLayout}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {clearance}=await load('pedestrians')
await server.close()
const profile=bindProfiles(compileCampaign(data),raw),route=pursuitRoute()

/** A player who begins where the mission does, thinks for a moment and then runs along the way of the thief. */
function play({sprint,wait,hz=60,idle=false,level='easy',jumps=true,early=0}){
  const game=campaign(data)
  game.begin('M01');game.dispatch(game.read().token,'accepted')
  for(const home of ['south','north','east','west'])game.dispatch(game.read().token,'flockCleared',home)
  assert.ok(game.begin('M02'))
  const access=capabilities(profile,game.read,{camera:'third',distance:3.5,cursor:true,climate:raw.climates['Bright Day']})
  const player=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:-1.5,z:-12}),dt=1/hz
  let gap=0,sequence=0,aim=0,time=0,tripped=0,freed=0,misses=early
  const {reach,slips,swerve}=levels[level],boxes=crates({add(){}},route,b=>player.setObstacles(b))
  player.setObstacles(boxes.blocks())
  const chase=pursuit(game,access,{...chaseRules,tackle:reach+swerve,disable:reach+swerve},(d,shaken)=>chasePace(d,gap,level,shaken),slips)
  const frame=area=>({controls:{area,paused:false,cinematic:false,moving:true,touch:false,sheltered:false,reducedMotion:false,aim:'third',lensClearance:3.6},
    focused:true,onFoot:true,sprinting:sprint,blocks:player.blocks,visible:()=>true,occupied:()=>false,safe:()=>true})
  const command=(action,target='pickup.runner')=>({token:game.read().token,sequence:sequence++,actor:'player',target,action})
  chase.advance(dt,{...frame('fountain.north'),from:player.feet,to:player.feet,facing:{x:1,z:0}},command('witness'))
  while(chase.read().phase==='chase'&&time<120){
    const p=chase.read().position,from={...player.feet}
    gap=Math.hypot(p.x-from.x,p.z-from.z)
    if(!idle&&time>wait){
      while(aim<chase.read().distance&&Math.hypot(route.at(aim).x-from.x,route.at(aim).z-from.z)<1.6)aim+=.4
      const q=gap<4?p:route.at(aim),l=Math.hypot(q.x-from.x,q.z-from.z)||1
      const slow=(tripped-=dt)>0?STUMBLE.pace:1,ux=(q.x-from.x)/l,uz=(q.z-from.z)/l
      // Whoever does not jump runs into the crates and slides past them, as people do.
      const crate=boxes.blocks().find(b=>{const x=b.x-from.x,z=b.z-from.z,ahead=x*ux+z*uz;return ahead>0&&ahead<1.7&&Math.abs(x*uz-z*ux)<.65&&b.top-from.y<.6})
      const round=crate&&!jumps?Math.sign((crate.x-from.x)*uz-(crate.z-from.z)*ux)||1:0
      player.step(dt,(ux-uz*round)*slow/(round?1.41:1),(uz+ux*round)*slow/(round?1.41:1),sprint&&slow===1,!!crate&&jumps&&slow===1)
    }
    time+=dt
    boxes.pass(chase.read().distance,player.feet);boxes.update(dt)
    if(chase.read().shaken>freed){freed++;tripped=STUMBLE.free}
    if(misses&&gap<4&&chase.read().distance>HEAD_START&&chase.read().loose<=0){misses--;tripped=STUMBLE.miss}
    chase.advance(dt,{...frame('portales.chase'),from,to:{...player.feet},facing:{x:p.x-player.feet.x,z:p.z-player.feet.z}},gap<reach-.1&&tripped<=0&&chase.read().loose<=0&&chase.read().distance>HEAD_START?command('disable'):undefined)
  }
  return {phase:chase.read().phase,distance:chase.read().distance,time,shaken:chase.read().shaken,game,chase,player,frame,command}
}

test('on Easy everybody can catch the thief, after a real chase',()=>{
  for(const [name,options] of Object.entries({
    'a quick sprinter':{sprint:true,wait:.5},'a slow sprinter':{sprint:true,wait:3},
    'somebody who never sprints':{sprint:false,wait:1},'somebody who never sprints and starts late':{sprint:false,wait:3},
    'a sprinter on a slow device':{sprint:true,wait:1,hz:20}})){
    const r=play(options)
    console.log(name,r.phase,r.distance.toFixed(0)+' m',r.time.toFixed(1)+' s')
    assert.equal(r.phase,"secured",name)
    assert.ok(r.shaken===1&&r.time>6&&r.time<50,name+' '+r.time)
    assert.ok(r.time<LIMIT.easy-20,name+' has too little time')
    // The bag ends the mission, once.
    const p=r.chase.read().position
    r.chase.advance(.02,{...r.frame('portales.chase'),from:r.player.feet,to:r.player.feet,facing:{x:p.x-r.player.feet.x,z:p.z-r.player.feet.z}},r.command('recover','tourist.gear'))
    assert.equal(r.chase.read().phase,'recovered',name)
    assert.equal(r.game.read().next,'M03')
    assert.ok(r.game.read().inventory.includes('sprintTackle'))
  }
})
test('Normal needs a sprint, and Hard a quick start too (SL_27)',()=>{
  const run=(name,options,won,from=0)=>{
    const r=play(options)
    console.log(options.level,name,r.phase,r.distance.toFixed(0)+' m',r.time.toFixed(1)+' s')
    assert.equal(r.phase==='secured',won,options.level+' '+name)
    if(won)assert.equal(r.shaken,2)
    // SL_60. The clock leaves some seconds to a good runner, and ends before he escapes by himself.
    if(won)assert.ok(r.time<LIMIT[options.level]-6,options.level+' '+name+' has too little time')
    else assert.ok(r.time>LIMIT[options.level],options.level+' '+name)
    if(won)assert.ok(r.distance>from,options.level+' '+name+' '+r.distance)
  }
  run('quick',{level:'normal',sprint:true,wait:.5},true,120)
  run('slow start',{level:'normal',sprint:true,wait:2},true,130)
  run('slow device',{level:'normal',sprint:true,wait:1,hz:20},true,120)
  run('no sprint',{level:'normal',sprint:false,wait:.5},false)
  run('quick',{level:'hard',sprint:true,wait:.3},true,140)
  run('slow start',{level:'hard',sprint:true,wait:3},false)
  run('no sprint',{level:'hard',sprint:false,wait:.3},false)
})
test('whoever stands still loses him, and can begin again',()=>{
  const r=play({idle:true,wait:0,sprint:false})
  assert.ok(['lost','escaped'].includes(r.phase))
  assert.equal(r.game.read().next,'M02')
  assert.ok(r.game.begin('M02'))
})
test('the thief gets tired, waits for a player far behind and never stops for good',()=>{
  for(const level of Object.keys(levels))for(let d=0;d<220;d+=5)for(const gap of [2,10,20,40]){
    const now=chasePace(d,gap,level)
    assert.ok(now>=.45&&now<=1)
    assert.ok(chasePace(d+5,gap,level)<=now&&chasePace(d,gap+5,level)<=now)
  }
  for(const level of Object.keys(levels))assert.ok(chaseRules.speed*chasePace(50,0,level)<8,'slower than a sprint after the first metres')
})
test('the tourist and the thief have room, clear of the way of the thief',()=>{
  const {blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
  for(const p of [tourist,lair,grab])assert.ok(clearance(p.x,p.z,blocks)>radius,JSON.stringify(p))
  const from=(a,b)=>{const x=b.x-a.x,z=b.z-a.z,t=Math.max(0,Math.min(1,((tourist.x-a.x)*x+(tourist.z-a.z)*z)/(x*x+z*z)));return Math.hypot(tourist.x-a.x-x*t,tourist.z-a.z-z*t)}
  assert.ok(from(lair,grab)>1&&from(grab,route.at(route.lengths[1]))>1)
  assert.ok(Math.hypot(tourist.x-grab.x,tourist.z-grab.z)<1.8,'within reach of the bag')
})
