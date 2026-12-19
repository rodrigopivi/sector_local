import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {westRoutes,westWalkers}=await load('santaCatalina/walkers')
const {crowdSimulation,measure,clearance}=await load('pedestrians')
const {collisionLayout,groundSampler}=await load('traversal')
const {district}=await load('sanFrancisco/contracts')
await server.close()
const {blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
const floor=groundSampler()
const road=district.crossings[0].road
function check(x,z,id){
  assert.ok(clearance(x,z,blocks)>=.299,[id,x,z,'solid'])
  assert.ok(z<road.z0 || z>road.z1,[id,x,z,'Moral traffic'])
  assert.ok(Number.isFinite(floor({x,z})),[id,x,z,'floor'])
}
test('west routes clear the walls, benches and moving traffic on both sides',()=>{
  for(const [id,r] of Object.entries(westRoutes)){
    const {total,at}=measure(r)
    for(let d=0;d<=total;d+=.2){
      const q=at(d)
      for(const offset of [-r.maxSide,0,r.maxSide])check(q.x-offset*q.tz,q.z+offset*q.tx,id)
    }
  }
})
test('west residents walk, stay grounded and participate in evacuation and reset',()=>{
  const sim=crowdSimulation({west:true})
  const group=sim.people.slice(-westWalkers.length)
  const starts=group.map(p=>[p.x,p.z])
  assert.equal(group.length,sim.people.length-crowdSimulation().people.length)
  for(let i=0;i<1200;i++){
    sim.update(.05,null)
    if(i%10===0)for(const p of group){
      check(p.x,p.z,p.route)
      assert.ok(Math.abs(p.y-floor(p))<.08)
    }
  }
  group.forEach((p,i)=>assert.ok(Math.hypot(p.x-starts[i][0],p.z-starts[i][1])>1,p.route))
  sim.evacuate()
  for(let i=0;i<130;i++)sim.update(.1,null)
  assert.ok(group.every(p=>p.gone))
  sim.restore()
  assert.ok(group.every(p=>!p.gone))
})
