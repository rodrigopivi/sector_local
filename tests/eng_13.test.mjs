// ENG_13 • People find the free part of a pavement, and make room for the player.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const P=await server.ssrLoadModule('/src/pedestrians.ts'),{ground}=await server.ssrLoadModule('/src/sanFrancisco/walkers.ts'),{createLane}=await server.ssrLoadModule('/src/engine/navigation/lane.ts')
await server.close()
const town={west:true,market:true,talk:true},far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
/** On the pavement of its own path: no kerb between the two. */
const paved=(sim,p)=>{const q=sim.routes[p.route].at(p.distance);return Math.abs(ground(p.x,p.z)-ground(q.x,q.z))<.05}

test('a lane goes round what stands in it, in time, and back again',()=>{
  // A post 4 m along, a little to the right, on a path of 10 m that is 0.6 m wide.
  const free=d=>s=>Math.hypot(d-4,s-.3)>=.4,lane=createLane(10,.3,free)
  assert.equal(lane(0,.3),.3);assert.equal(lane(10,.3),.3)
  let last=lane(0,.3)
  for(let d=0;d<=10;d+=.05){const s=lane(d,.3);assert.ok(Math.hypot(d-4,s-.3)>=.38,`in the post at ${d}`);assert.ok(Math.abs(s-last)<.02,'a jump to the side');last=s;assert.ok(Math.abs(lane(d,-.3)+.3)<1e-6,'the free side moved')}
  assert.ok(lane(4,.3)<-.05)
  // The middle is taken and one side is free; nothing is free; a path without width.
  assert.ok(createLane(4,.3,()=>s=>s<-.1)(2,.3)<-.1)
  assert.equal(createLane(4,.3,()=>()=>false)(2,.2),.2)
  assert.equal(createLane(4,0,()=>()=>true)(2,0),0)
})
test('nobody walks to and fro at a corner, and nobody stands in a wall or on somebody',()=>{
  const sim=P.crowdSimulation({...town,talk:false}),walkers=sim.people.filter(p=>p.district&&p.route&&!p.guardian),last=walkers.map(p=>({dir:p.dir,route:p.route,distance:p.distance})),turns=walkers.map(()=>0)
  // moran-south, chili-south-3, chili-north-3 and jerusalen-norte-plaza each held somebody for minutes.
  for(let i=1;i<=30*240;i++){
    sim.update(1/30,null)
    walkers.forEach((p,k)=>{const l=last[k],mid=Math.min(l.distance,sim.routes[l.route].total-l.distance);if(p.dir!==l.dir&&p.route===l.route&&mid>1.5)turns[k]++;Object.assign(l,{dir:p.dir,route:p.route,distance:p.distance})})
    if(i%15===0)for(const p of walkers)if(!p.rest&&p.role==='walk')assert.ok(P.clearance(p.x,p.z,sim.blocks)>=.299,`${p.id} in a wall on ${p.route}`)
  }
  assert.ok(Math.max(...turns)<=2,`somebody turned back ${Math.max(...turns)} times`)
  assert.ok(turns.reduce((a,b)=>a+b)<10,`${turns.reduce((a,b)=>a+b)} turns in four minutes`)
})
/** A player who runs at somebody and keeps straight on for the last half second. */
function run(sim,p,from,speed=5,look){
  const a=p.yaw+from,q={x:p.x-Math.sin(a)*4,z:p.z-Math.cos(a)*4,y:p.y};let hx=0,hz=0,shoved=0,least=9
  for(let i=0;i<60*8/speed;i++){
    const d=far(p,q);if(d>.7+speed*.5&&i<60*4/speed){hx=(p.x-q.x)/d;hz=(p.z-q.z)/d}
    q.x+=hx*speed/60;q.z+=hz*speed/60
    const x=p.x,z=p.z;sim.update(1/60,q)
    const s=Math.hypot(p.x-x,p.z-z);if(s>2.6/60)shoved+=s
    least=Math.min(least,far(p,q));look?.(p)
  }
  return {shoved,least}
}
const alone=(sim,p)=>p.role==='walk'&&!p.guardian&&!p.pushchair&&!p.rest&&p.speed>.8&&!sim.people.some(o=>o.guardian===p)
test('people step out of the way of somebody who runs at them, and stay on the pavement',()=>{
  const sim=P.crowdSimulation({...town,talk:false});for(let i=0;i<600;i++)sim.update(1/60,null)
  for(const from of [0,Math.PI]){
    let n=0,shoved=0,off=0
    for(let k=0;k<sim.people.length;k+=4){
      const p=sim.people[k];if(!alone(sim,p))continue
      n++;let down=false
      const r=run(sim,p,from,5,p=>{down||=p.district&&!paved(sim,p)})
      assert.ok(r.least>.5,`${p.id}: the player came as near as ${r.least}`)
      if(r.shoved>.5)shoved++
      if(down)off++
    }
    assert.ok(n>30&&shoved<n*.2,`${shoved} of ${n} were shoved along`)
    assert.ok(off<n*.1,`${off} of ${n} left the pavement`)
  }
})
test('after stepping aside a person comes back to the path without a jump',()=>{
  const sim=P.crowdSimulation({district:false});for(let i=0;i<600;i++)sim.update(1/60,null)
  const p=sim.people.find(p=>alone(sim,p));run(sim,p,0)
  assert.ok(Math.hypot(p.offX,p.offZ)>.2,'did not step aside')
  let speed=0;for(let i=0;i<60*6;i++){const x=p.x,z=p.z;sim.update(1/60,null);const v=Math.hypot(p.x-x,p.z-z)*60;assert.ok(v<2.5,'a jump');speed=v}
  assert.equal(Math.hypot(p.offX,p.offZ),0);assert.ok(speed<2)
})
test('a player who disappears leaves nobody stepping aside, and shoppers stand still again',()=>{
  const sim=P.crowdSimulation({...town,talk:false});for(let i=0;i<600;i++)sim.update(1/60,null)
  const p=sim.people.find(p=>alone(sim,p)),a=p.yaw,q={x:p.x-Math.sin(a)*3,z:p.z-Math.cos(a)*3,y:p.y}
  for(let i=0;i<60&&p.dodge<.5;i++){q.x+=Math.sin(a)*3/60;q.z+=Math.cos(a)*3/60;sim.update(1/60,q)}
  assert.ok(p.dodge>=.5);sim.update(1/60,null);assert.equal(p.dodge,0)
  for(let i=0;i<300;i++)sim.update(1/60,null)
  assert.equal(Math.hypot(p.offX,p.offZ),0)
  let moved=0
  for(const o of sim.people.filter(o=>o.role==='browse')){
    const was={x:o.x,z:o.z};run(sim,o,Math.PI/2);for(let i=0;i<60;i++)sim.update(1/60,{x:o.x+5,y:o.y,z:o.z})
    if(far(o,was)>.1)moved++
    assert.equal(o.travel,0,o.id+' walks on the spot')
  }
  assert.ok(moved>3)
})
test('somebody pushed far along the path goes on from there; two pushed together part',()=>{
  const sim=P.crowdSimulation({...town,talk:false}),on=sim.people.filter(p=>p.route==='jerusalen-norte-west'),[p,o]=on
  assert.equal(on.length,2)
  // Along the narrowest pavement there is no room: a player who runs its whole length pushes both to the end.
  const way=sim.routes[p.route];for(let d=0;d<way.total;d+=5/60){const q=way.at(d);sim.update(1/60,{...q,y:p.y})}
  for(const p of on){const q=way.at(p.distance);assert.ok(far(p,q)<1.5,`${p.id} is ${far(p,q)} m from its place on the path`)}
  for(let i=0;i<60*20;i++)sim.update(1/60,null)
  assert.ok(far(p,o)>=.49,'still on each other')
  const was=on.map(p=>({x:p.x,z:p.z}));for(let i=0;i<60*8;i++)sim.update(1/60,null)
  on.forEach((p,i)=>assert.ok(far(p,was[i])>2,p.id+' stands still'))
})
test('the same seed and the same player give the same crowd',()=>{
  const [a,b]=[0,1].map(()=>P.crowdSimulation({...town,seed:3}))
  for(let i=0;i<1200;i++){const t=i/60,q={x:13.8+Math.sin(t)*2,y:.055,z:-6+t*1.6};a.update(1/60,q);b.update(1/60,q)}
  a.people.forEach((p,k)=>{const o=b.people[k];assert.deepEqual([p.x,p.z,p.yaw,p.dodge,p.route],[o.x,o.z,o.yaw,o.dodge,o.route])})
})
