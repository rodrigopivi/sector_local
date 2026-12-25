import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// CORE_45: people look only at those near them, and still see everyone who matters.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {crowdSimulation}=await server.ssrLoadModule('/src/pedestrians.ts')
await server.close()
const crowd=()=>crowdSimulation({west:true,market:true,talk:true})
const person=(x,z)=>({x,z,yaw:0,speed:0,role:'walk',gone:false})
const run=(sim,steps,player=null)=>{for(let i=0;i<steps;i++)sim.update(1/60,player)}
const places=sim=>sim.people.map(p=>[p.x,p.y,p.z,p.yaw,p.speed,p.head,p.gone])

test('somebody far away is looked at a few times in a step, not once per person',()=>{
  const sim=crowd();let asked=0
  const far=person(5000,5000);sim.guests.push({...far,get x(){asked++;return far.x}})
  run(sim,60)
  assert.ok(asked<=60*5,`${asked} times in 60 steps for ${sim.people.length} people`)
})
test('people far away or gone change nothing for the others',()=>{
  const a=crowd(),b=crowd()
  for(let i=0;i<40;i++)b.guests.push(person(3000+i,3000))
  // Gone ones stand right on top of the crowd.
  for(const p of b.people.slice(0,60))b.guests.push({...person(p.x,p.z),gone:true})
  run(a,1200);run(b,1200)
  assert.deepEqual(places(a),places(b))
})
test('a guest who appears in front of a walker is seen in the same step',()=>{
  const sim=crowd();run(sim,300)
  let tried=0
  for(const p of sim.people){
    if(p.role!=='walk'||p.guardian||p.talk||p.rest||p.speed<.8)continue
    if(++tried>40)break
    const g=person(p.x-Math.sin(p.yaw)*.8,p.z-Math.cos(p.yaw)*.8);g.yaw=p.yaw+Math.PI/2
    const before=p.speed;sim.guests.push(g);sim.update(1/60,null);sim.guests.length=0
    assert.ok(p.speed<before,`${p.id} went on at ${p.speed}, ${before} before`)
  }
  assert.ok(tried>20)
})
test('nobody walks through anybody while the player is far, near or absent',()=>{
  const sim=crowd();let close=Infinity
  for(let i=0;i<3600;i++){
    const w=sim.people[Math.floor(i/200)*17%sim.people.length]
    sim.update(1/60,i%600<200?null:i%600<400?{x:w.x+.8,y:w.y,z:w.z}:{x:3000,z:3000})
    if(i%20||i<600)continue
    const walk=sim.people.filter(p=>p.role==='walk'&&!p.gone&&!p.guardian&&!p.rest)
    for(let a=0;a<walk.length;a++)for(let b=0;b<a;b++)close=Math.min(close,Math.hypot(walk[a].x-walk[b].x,walk[a].z-walk[b].z))
  }
  assert.ok(close>.45,'closest '+close)
})
