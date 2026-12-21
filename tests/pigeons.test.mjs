import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {HOMES,PAVING,ALARM,flockSimulation,pigeons,seeded}=await server.ssrLoadModule('/src/pigeons.ts')
const {createTraversal,collisionLayout,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
const {BufferGeometry,Material}=await import('three/webgpu')
await server.close()

const BAYS={Flores:15,Municipal:15,'San Agustín':15}
const {blocks}=collisionLayout(BAYS,6.8)
const gap=(x,z)=>Math.min(...blocks.map(b=>{
  const dx=x-b.x,dz=z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz
  return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d))
}))
const run=(sim,seconds,threat=()=>null,hz=60)=>{for(let i=0;i<seconds*hz;i++)sim.update(1/hz,threat(i/hz))}
const states=sim=>sim.birds.map(b=>b.state)
const inside=(b,h,margin=1e-9)=>Math.hypot(b.x-h.x,b.z-h.z)<=h.radius+margin

test('every flock home is open paving, clear of colliders and away from the nave',()=>{
  assert.equal(HOMES.reduce((n,h)=>n+h.count,0),30)
  for(const h of HOMES){
    for(let a=0;a<24;a++)for(const r of [0,h.radius/3,2*h.radius/3,h.radius]){
      const x=h.x+Math.cos(a*Math.PI/12)*r,z=h.z+Math.sin(a*Math.PI/12)*r
      assert.equal(createTraversal(BAYS,6.8,{x,z}).feet.y,PAVING,'not paving at '+[x,z])
      assert.ok(gap(x,z)>=.4,'collider within 0.4 m of '+[x,z])
    }
    // The Cathedral front lies at local z = 0. Homes stay far out in the plaza.
    assert.ok(cathedral.local(h).z>30)
  }
})

test('the simulation is seeded and repeatable',()=>{
  const threat=t=>t>3&&t<6?{x:0,z:24-t,speed:2.2}:null
  const a=flockSimulation(),b=flockSimulation()
  run(a,20,threat);run(b,20,threat)
  assert.deepEqual(a.birds,b.birds)
  const c=flockSimulation({seed:49})
  assert.notDeepEqual(c.birds.map(x=>x.x),flockSimulation().birds.map(x=>x.x))
  assert.equal(a.update(0,null),false)
  const r=seeded(1)
  for(let i=0;i<1000;i++){const v=r();assert.ok(v>=0&&v<1)}
})

test('grounded birds peck and wander inside their home',()=>{
  const sim=flockSimulation()
  const start=sim.birds.map(b=>[b.x,b.z])
  let pecks=0
  for(let i=0;i<60*60;i++){
    sim.update(1/60,null)
    for(const b of sim.birds){
      assert.equal(b.state,'ground')
      assert.equal(b.y,PAVING)
      assert.ok(inside(b,HOMES[b.home]),'left home')
      if(b.action===1)pecks++
    }
  }
  assert.ok(pecks>0)
  assert.ok(sim.birds.some((b,i)=>Math.hypot(b.x-start[i][0],b.z-start[i][1])>.3),'nobody walked')
})

test('a walking player alarms one flock at 3 m, a runner or sprinter from 5.5 m',()=>{
  const home=HOMES[0]
  for(const [speed,range] of [[2.2,ALARM.walk],[6.4,ALARM.run],[8,ALARM.run]]){
    const sim=flockSimulation()
    const flock=sim.birds.filter(b=>b.home===0)
    // Approach along the footway until the first bird reacts.
    let z=home.z+12,taken
    for(let i=0;i<60*12 && !taken;i++){
      z-=speed/60
      sim.update(1/60,{x:home.x,z,speed})
      if(flock.some(b=>b.state!=='ground'))taken=z
    }
    assert.ok(taken!==undefined,'never scattered at '+speed)
    const closest=Math.min(...flock.map(b=>Math.hypot(b.x-home.x,b.z-taken)))
    assert.ok(closest<range+.2,'scattered too early '+closest)
    assert.ok(flock.every(b=>b.state==='flee'),'the whole flock takes off')
    assert.ok(sim.birds.filter(b=>b.home!==0).every(b=>b.state==='ground'),'other flocks stay')

  }
})

test('birds circle while the player lingers, then land back in their home',()=>{
  const sim=flockSimulation(),home=HOMES[0]
  run(sim,1,()=>({x:home.x,z:home.z+1,speed:0}))
  assert.ok(sim.birds.filter(b=>b.home===0).every(b=>b.state!=='ground'))
  // Standing in the flock keeps it in the air.
  run(sim,30,()=>({x:home.x,z:home.z,speed:0}))
  assert.ok(sim.birds.filter(b=>b.home===0).every(b=>b.state==='away'))
  // Walk away: every bird lands inside its home within 25 s.
  let landed=-1
  for(let i=0;i<60*25;i++){
    sim.update(1/60,{x:home.x,z:home.z+20,speed:0})
    if(landed<0 && sim.birds.every(b=>b.state==='ground'))landed=i/60
  }
  assert.ok(landed>0,'not all landed: '+states(sim).join())
  for(const b of sim.birds){assert.ok(inside(b,HOMES[b.home]));assert.equal(b.y,PAVING)}
  // A calm player 6.5 m from the home is far enough: the flock lands and stays down.
  const calm=flockSimulation()
  const at={x:home.x-2.6,z:home.z+6,speed:0}
  calm.scatter()
  run(calm,30,()=>at)
  const flock=calm.birds.filter(b=>b.home===0)
  assert.ok(flock.every(b=>b.state==='ground'),states(calm).join())
  assert.ok(flock.every(b=>Math.hypot(b.x-at.x,b.z-at.z)>ALARM.walk+.9))
  // A runner the same distance away keeps it circling.
  const wary=flockSimulation()
  wary.scatter()
  run(wary,30,()=>({...at,speed:6.4}))
  assert.ok(wary.birds.filter(b=>b.home===0).every(b=>b.state==='away'))
})

test('a returning player interrupts the glide before touchdown',()=>{
  for(const reduced of [false,true]){
    const sim=flockSimulation({homes:[HOMES[0]],reduced:()=>reduced})
    sim.scatter()
    for(let i=0;i<60*20 && !sim.birds.some(b=>b.state==='land');i++)sim.update(1/60,null)
    const bird=sim.birds.find(b=>b.state==='land')
    assert.ok(bird)
    const player={x:bird.tx,z:bird.tz,speed:0}
    sim.update(1/60,player)
    assert.equal(bird.state,'flee')
    for(let i=0;i<60*4;i++){
      sim.update(1/60,player)
      assert.ok(sim.birds.every(b=>b.state!=='ground'))
    }
    run(sim,25)
    assert.ok(sim.birds.every(b=>b.state==='ground'))
  }
})

test('a tremor scatters every flock once and flight stays above the plaza, outside the Cathedral',()=>{
  const sim=flockSimulation()
  assert.equal(sim.scatter(),30)
  assert.equal(sim.scatter(),0,'airborne birds are not counted again')
  let top=0
  for(let i=0;i<60*40;i++){
    sim.update(1/60,null)
    for(const b of sim.birds){
      assert.ok(b.y>=PAVING-1e-9)
      top=Math.max(top,b.y)
      const q=cathedral.local(b)
      assert.ok(!(Math.abs(q.x)<47 && q.z<16),'over the Cathedral')
      assert.ok(Math.hypot(b.x-HOMES[b.home].x,b.z-HOMES[b.home].z)<=12.5,'strayed')
    }
  }
  assert.ok(top>8 && top<15,'altitude '+top)
  assert.ok(sim.birds.every(b=>b.state==='ground'),'resettled')
  // An origin sends birds away from it.
  const directed=flockSimulation()
  directed.scatter({x:0,z:30})
  run(directed,1)
  const flock=directed.birds.filter(b=>b.home===0)
  assert.ok(flock.reduce((s,b)=>s+b.z,0)/flock.length<HOMES[0].z,'flew toward the origin')
})

test('reduced motion keeps escapes low, short and calm',()=>{
  const sim=flockSimulation({reduced:()=>true})
  sim.scatter()
  let top=0,far=0
  for(let i=0;i<60*20;i++){
    sim.update(1/60,null)
    for(const b of sim.birds){top=Math.max(top,b.y);far=Math.max(far,Math.hypot(b.x-HOMES[b.home].x,b.z-HOMES[b.home].z))}
  }
  assert.ok(top<2.2,'altitude '+top)
  assert.ok(far<5,'distance '+far)
  assert.ok(sim.birds.every(b=>b.state==='ground'))
})

test('rendering uses three instanced draws without casting into static shadow maps and disposes them',()=>{
  const flocks=pigeons()
  const meshes=flocks.root.children
  assert.equal(meshes.length,3)
  assert.deepEqual(meshes.map(m=>m.count),[30,60,30])
  for(const m of meshes){assert.equal(m.isInstancedMesh,true);assert.equal(m.castShadow,false)}
  const before=meshes.map(m=>Array.from(m.instanceMatrix.array))
  assert.equal(flocks.update(1/60,{x:0,z:18,speed:0}),true)
  assert.notDeepEqual(meshes.map(m=>Array.from(m.instanceMatrix.array)),before)
  // Folded wings are hidden on the ground; airborne wings have size.
  const wing=meshes[1].instanceMatrix.array,size=i=>Math.hypot(wing[16*i],wing[16*i+1],wing[16*i+2])
  assert.equal(flocks.birds[0].state,'flee')
  assert.equal(flocks.birds[20].state,'ground')
  assert.ok(size(0)>.5 && size(1)>.5,'airborne wings visible')
  assert.ok(size(40)<1e-9 && size(41)<1e-9,'folded wings hidden')
  let disposed=0
  const g=BufferGeometry.prototype.dispose,m=Material.prototype.dispose
  BufferGeometry.prototype.dispose=function(){disposed++;return g.call(this)}
  Material.prototype.dispose=function(){disposed++;return m.call(this)}
  try{flocks.dispose()}finally{BufferGeometry.prototype.dispose=g;Material.prototype.dispose=m}
  assert.equal(disposed,6)
})

test('Arequipa entry feeds the walking player and tremor events, never the tour camera',()=>{
  const main=readFileSync(new URL('../src/cities/arequipa/start.ts',import.meta.url),'utf8')
  assert.match(main,/flocks\.update\(dt,threat\(dt\)\)/)
  assert.match(main,/addEventListener\('tremor'/)
  assert.match(main,/const near=walk\.feet/)
  assert.doesNotMatch(main,/camera\.position\.y<4/)
  assert.match(main,/if\(import\.meta\.env\.DEV\)Object\.assign\(window,\{__pigeons:flocks\}\)/)
  const walk=readFileSync(new URL('../src/walk.ts',import.meta.url),'utf8')
  assert.match(walk,/get feet\(\)/)
})
