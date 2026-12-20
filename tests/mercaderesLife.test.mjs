import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {crowdSimulation,clearance}=await load('pedestrians')
const {footSupport}=await load("footPlant")
const {collisionLayout,groundSampler}=await load('traversal')
const {market,furnishings,seats}=await load('mercaderes/route')
const {shoppers,marketSeats}=await load('mercaderes/life')
const {parcels}=await load('mercaderes/frontages')
await server.close()
const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
const floor=groundSampler()

test('furniture fits between the 2.2 m shop walk and 3.6 m centre and stays out of crossings',()=>{
  for(const p of furnishings){
    assert.equal(clearance(p.x,p.z,blocks),0)
    for(const x of [p.x-p.width/2,p.x+p.width/2]){
      const s=market.section(x)
      assert.ok(!s.junction)
      assert.ok(p.z-p.depth/2>=s.north+.2+2.2)
      assert.ok(p.z+p.depth/2<=s.z-1.8)
      assert.equal(floor({x,z:p.z}),p.y)
    }
  }
})

test('queues face display bays and leave the central entrance clear',()=>{
  for(const p of shoppers){
    const f=parcels.find(f=>f.side==='north' && f.start<p.x && p.x<f.end)
    assert.equal(f.style,'display')
    const count=Math.round(f.width/4.1),pitch=(f.end-f.start)/count
    const door=f.start+(Math.floor(count/2)+.5)*pitch
    assert.ok(Math.abs(door-p.x)>1.5)
    assert.ok(clearance(p.x,p.z,blocks)>.4)
    for(const q of shoppers)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.8)
  }
})

test('pairs pass oncoming walkers, bench visitors sit and stand on the paving',()=>{
  const sim=crowdSimulation({west:true,market:true})
  const group=sim.people.filter(p=>p.market)
  assert.equal(group.length,36)
  const pairs=group.filter(p=>p.guardian)
  assert.equal(pairs.length,4)
  const opponents=new Map(pairs.map(p=>[p,group.find(o=>o.route===p.guardian.route && o.dir<0)]))
  for(const [p,o] of opponents)assert.ok(p.x<o.x)
  const passed=new Set(),sat=new Set(),rose=new Set()
  for(let i=0;i<1800;i++){
    const last=group.map(p=>[p.x,p.z,p.sitting])
    sim.update(.05,null)
    for(const [k,p] of group.entries()){
      const [x,z,s]=last[k]
      assert.ok(Math.abs(p.y-floor(p))<.01)
      assert.ok(Math.hypot(p.x-x,p.z-z)<.2,p.route+' discontinuity')
      assert.ok(Math.abs(s-p.sitting)<.08)
      assert.ok(!market.section(p.x).junction)
      if(p.sitting===1){
        const seat=marketSeats.find(b=>Math.hypot(b.x-p.x,b.z-p.z)<.01)
        assert.ok(seat && Math.abs(p.seat-p.y-.51)<.001)
        sat.add(p)
      }
      if(sat.has(p)&&!p.rest)rose.add(p)
      if(i%15===0 && !p.rest)assert.ok(clearance(p.x,p.z,blocks)>=.295,p.route+' clearance')
    }
    for(const p of pairs){
      const opposite=opponents.get(p)
      if(opposite.dir<0 && p.guardian.dir>0 && Math.min(p.x,p.guardian.x)>opposite.x+1)passed.add(p)
    }
  }
  assert.equal(passed.size,4)
  assert.equal(sat.size,seats.length/2)
  assert.equal(rose.size,sat.size)
  sim.evacuate()
  for(let i=0;i<130;i++)sim.update(.1,null)
  assert.ok(group.every(p=>p.gone))
  sim.restore()
  assert.ok(group.every(p=>!p.gone&&!p.rest))
})

test('shoe support follows the sloped plaza return and stays level beside planters',()=>{
  for(const dir of [-1,1]){
    const x=75.5,z=-71,y=floor({x,z})
    const foot=footSupport(floor,x,z,dir,0,y)
    assert.ok(foot.pitch*dir<-.04)
    assert.ok(Math.abs(foot.offset)<.001)
    for(const p of furnishings){
      const z=p.z+p.depth/2+.37
      const shoe=footSupport(floor,p.x,z,dir,0,p.y)
      assert.equal(shoe.pitch,0)
      assert.equal(shoe.offset,0)
    }
  }
})

test('clearance pruning preserves exact nearest distances at walls, bends and street furniture',()=>{
  for(let x=74;x<550;x+=.93){
    for(const offset of [-5.5,-3,-1.1,0,2.4,4.1]){
      const z=market.section(x).z+offset
      let expected=Infinity
      for(const b of blocks){
        const dx=x-b.x,dz=z-b.z
        expected=Math.min(expected,Math.hypot(Math.max(0,Math.abs(b.c*dx-b.s*dz)-b.w),
          Math.max(0,Math.abs(b.s*dx+b.c*dz)-b.d)))
      }
      assert.equal(clearance(x,z,blocks),expected)
    }
  }
})
