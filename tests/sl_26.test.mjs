import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {pellet,ranged,solids,gun}=await load('cities/arequipa/pellets')
const {next,onGallery,pillar,tooHigh,way}=await load('cities/arequipa/gallery')
const {FLOCKS,rules}=await load('cities/arequipa/flock')
const {flockSimulation,PAVING}=await load('pigeons')
const {createTraversal}=await load('traversal')
const {frontage,portalDimensions,stairPlan}=await load('portalStairs')
const {bayLayout}=await load('bays')
await server.close()
const plaza=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const eye={x:way.post.x,y:way.post.y+1.55,z:way.post.z}
const start=()=>flockSimulation({homes:FLOCKS.map(f=>({...f,radius:2.2})),rest:1})
const run=(sim,s)=>{for(let i=0;i<s*60;i++)sim.update(1/60,null)}

/** Every half metre of paving that somebody can walk to from the administrator. */
function reachable(){
  const {blocks}=plaza(0,35),seen=new Set(['0,70']),queue=[[0,70]]
  const free=(x,z)=>blocks.every(b=>{const dx=x-b.x,dz=z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz;return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d))>.3})
  while(queue.length){
    const [i,j]=queue.pop()
    for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
      const k=a+','+b
      if(seen.has(k)||Math.abs(a)>90||Math.abs(b)>90||!free(a/2,b/2))continue
      seen.add(k);queue.push([a,b])
    }
  }
  return seen
}
test('every flock stands on paving that people can walk to',()=>{
  const seen=reachable(),on=(x,z)=>seen.has(Math.round(x*2)+','+Math.round(z*2))
  for(const f of FLOCKS)for(let a=0;a<16;a++)for(const r of [0,1.1,2.2]){
    const x=f.x+Math.cos(a*Math.PI/8)*r,z=f.z+Math.sin(a*Math.PI/8)*r
    assert.ok(on(x,z),f.id+' reaches a closed place at '+[x,z])
    assert.equal(plaza(x,z).feet.y,PAVING,f.id+' is not flat at '+[x,z])
  }
})
test('the pellet strikes the bird under the cross at every range',()=>{
  const blocks=solids(plaza(0,35).blocks,pillar)
  for(const f of FLOCKS){
    let hits=0
    for(let i=0;i<60;i++){
      const r=2.2*Math.sqrt(i/60),b={x:f.x+Math.cos(i*2.4)*r,y:PAVING,z:f.z+Math.sin(i*2.4)*r,state:'ground',home:0}
      const v=[b.x-eye.x,b.y+.14-eye.y,b.z-eye.z],l=Math.hypot(...v),aim={x:v[0]/l,y:v[1]/l,z:v[2]/l}
      const p=pellet(eye,aim,()=>({birds:[b],people:[],blocks}),ranged(eye,aim))
      let hit;for(let k=0;k<300&&!hit;k++)hit=p.step(1/60)
      if(hit.kind==='bird')hits++
    }
    assert.ok(hits>=54,f.id+': '+hits+' of 60')
  }
  assert.equal(ranged(eye,{x:0,y:.1,z:-1}),gun.zero)
})
test('there are always enough pigeons, also for somebody who shoots at one flock only',()=>{
  for(const f of FLOCKS)assert.ok(f.count>=rules.pigeons,f.id)
  for(const [home] of FLOCKS.entries()){
    const sim=start()
    for(let n=0;n<rules.pigeons;n++){
      const i=sim.birds.findIndex(b=>b.home===home&&b.state==='ground')
      assert.ok(i>=0,`bird ${n+1} of flock ${home}`)
      sim.drop(i,FLOCKS[home])
      // The rest of the flock is back within seven seconds.
      run(sim,7)
      assert.ok(sim.birds.filter(b=>b.home===home).every(b=>b.state==='ground'||b.state==='gone'))
      assert.ok(sim.birds.filter(b=>b.home!==home).every(b=>b.state==='ground'))
    }
  }
})
test('at the end every bird leaves, from the ground, the air and the glide',()=>{
  for(const wait of [0,.5,2,3,4,5]){
    const sim=start()
    if(wait)sim.alarm(1,-33,4)
    run(sim,wait)
    FLOCKS.forEach((_,i)=>sim.dismiss(i,{x:0,z:0}))
    run(sim,6.5)
    assert.ok(sim.birds.every(b=>b.state==='gone'),'after '+wait)
  }
})
test('somebody who takes the wrong flight at the landing is sent back down to the gallery',()=>{
  const edge=frontage('Municipal'),{bays,floor}=portalDimensions,{centers,pitch}=bayLayout(edge.length,bays.Municipal,floor)
  const {x,lane,front,end}=stairPlan(centers,pitch,floor),walk=plaza(0,35)
  const to=p=>{for(let i=0;i<900;i++){const d=Math.hypot(p.x-walk.feet.x,p.z-walk.feet.z);if(d<.35)return;walk.step(1/60,(p.x-walk.feet.x)/d,(p.z-walk.feet.z)/d,true)}assert.fail('stuck at '+JSON.stringify(walk.feet))}
  ;[edge.world(x-lane+2,2.5),edge.world(x-lane+2,-2),way.stairs,edge.world(x-lane,end+1),way.landing,edge.world(x+lane,end+1),edge.world(x+lane,front+1)].forEach(to)
  assert.ok(walk.feet.y>13,'on top: '+walk.feet.y)
  assert.ok(tooHigh(walk.feet)&&!onGallery(walk.feet))
  assert.equal(next(walk.feet),way.landing)
  ;[edge.world(x+lane,end+1),way.landing].forEach(to)
  assert.ok(!tooHigh(walk.feet))
  assert.equal(next(walk.feet),way.arcade)
  to(way.arcade)
  assert.ok(onGallery(walk.feet))
})
