import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {pursuitRoute}=await load('cities/arequipa/pursuit'),{crates,piles,fallen,solid,TOP}=await load('cities/arequipa/crates'),{levels,chasePace,chaseRules}=await load('cities/arequipa/takedown')
const {createTraversal,radius}=await load('traversal'),{portalDimensions}=await load('portalStairs'),{clearance}=await load('pedestrians')
await server.close()
const route=pursuitRoute(),city=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z}),{blocks}=city(0,-12)

test('the whole way of the thief is open, and longer than before (SL_50)',()=>{
  assert.ok(route.total>420)
  for(let m=0;m<route.total;m+=.25){const p=route.at(m);assert.ok(clearance(p.x,p.z,blocks)>radius+.3,m+' '+clearance(p.x,p.z,blocks))}
  let last=route.at(0).y
  for(let m=.25;m<route.total;m+=.25){const {y}=route.at(m);assert.ok(Math.abs(y-last)<.3,'step at '+m);last=y}
})
test('a pile stands beside the way, falls across it, and leaves room to pass (SL_50)',()=>{
  for(const p of piles){
    let now=[];const c=crates({add(){}},route,b=>now=b),at=route.at(p.at)
    for(const b of c.blocks())assert.ok(clearance(route.at(p.at).x,route.at(p.at).z,[b])>.6)
    assert.equal(c.pass(p.at-1,{x:0,z:0}),false)
    assert.equal(c.pass(p.at+1,route.at(p.at-.2)),false,'not on the player')
    assert.equal(c.pass(p.at+1.5,{x:0,z:0}),true)
    for(let t=0;t<1;t+=1/60)c.update(1/60)
    const lying=now.filter(b=>b.hop);assert.equal(lying.length,2)
    // Somebody can pass beside them.
    const free=[-1.4,-1.2,-1,1,1.2,1.4].some(s=>{const x=at.x-at.tz*s,z=at.z+at.tx*s;return clearance(x,z,[...blocks,...now])>radius});assert.ok(free,'room at '+p.at)
    c.reset();assert.equal(now.some(b=>b.hop),false);c.dispose()
  }
})
test('crates can be jumped, stop who does not jump, and nobody gets stuck in one (SL_50)',()=>{
  for(const sprint of [true,false])for(const jumps of [true,false])for(const lead of [.7,1,1.4,1.9]){
    const p=route.at(94),player=city(p.x-p.tx*6,p.z-p.tz*6),far=()=>(player.feet.x-p.x)*p.tx+(player.feet.z-p.z)*p.tz
    player.setObstacles([{...solid({x:p.x,y:p.y,z:p.z,yaw:Math.atan2(p.tx,p.tz)}),hop:true}])
    for(let t=0;t<4;t+=1/60)player.step(1/60,p.tx,p.tz,sprint,jumps&&far()>-lead-.24&&far()<0)
    if(jumps)assert.ok(far()>3,sprint+' '+lead+' jumped to '+far());else assert.ok(far()<-.4,'stopped at '+far())
    // Straight down onto it: out again by itself.
    Object.assign(player.feet,{x:p.x,z:p.z,y:p.y+TOP+.3});for(let t=0;t<3;t+=1/60)player.step(1/60,p.tx,p.tz,sprint,false)
    assert.ok(Math.hypot(player.feet.x-p.x,player.feet.z-p.z)>.4)
  }
})
test('after he breaks free he is fast for a moment and then more tired than before (SL_50)',()=>{
  for(const level of Object.keys(levels)){
    assert.equal(chasePace(5,3,level,1),1);assert.ok(chasePace(60,3,level,1)<chasePace(100,3,level,0))
    assert.ok(chaseRules.speed*chasePace(60,3,level,1)<7)
  }
  assert.deepEqual([levels.easy.slips,levels.normal.slips,levels.hard.slips],[1,2,2])
})
test('the card says that he breaks free and tips crates (SL_50)',()=>{
  const code=readFileSync('src/cities/arequipa/takedown.ts','utf8')
  assert.match(code,/se suelta dos veces/);assert.match(code,/Salta con Espacio o rodéalas/)
})
test('wherever a jump comes down on a fallen pile, the player walks on (SL_50)',()=>{
  const stuck=[]
  for(const p of piles){
    const way=route.at(p.at),down=fallen(route,p).map(d=>({...solid(d),hop:true}))
    for(let along=-.8;along<=.9;along+=.17)for(let across=-1.1;across<=1.1;across+=.22){
      const x=way.x+way.tx*along-way.tz*across,z=way.z+way.tz*along+way.tx*across
      if(clearance(x,z,blocks)<radius+.02)continue
      const player=city(way.x,way.z);player.setObstacles(down)
      Object.assign(player.feet,{x,z,y:way.y+TOP+.35});player.step(1/60,0,0)
      // Down onto it without a push, then on along the way.
      for(let t=0;t<1;t+=1/60)player.step(1/60,0,0)
      const from={...player.feet};let far=0
      for(let t=0;t<2;t+=1/60){player.step(1/60,way.tx,way.tz,true);far=(player.feet.x-from.x)*way.tx+(player.feet.z-from.z)*way.tz}
      if(Math.hypot(player.feet.x-from.x,player.feet.z-from.z)<.3&&down.some(b=>Math.hypot(b.x-from.x,b.z-from.z)<.4))stuck.push([p.at,along.toFixed(2),across.toFixed(2),far.toFixed(2)].join())
    }
  }
  assert.deepEqual(stuck,[])
})
