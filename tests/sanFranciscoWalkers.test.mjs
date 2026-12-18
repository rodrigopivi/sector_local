import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

// ART_18: San Francisco residents on the street, forecourt and park.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const R=await server.ssrLoadModule('/src/pedestrians.ts')
const W=await server.ssrLoadModule('/src/sanFrancisco/walkers.ts')
const {createTraversal,collisionLayout}=await server.ssrLoadModule('/src/traversal.ts')
const {district}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {districtNavigation}=await server.ssrLoadModule('/src/sanFrancisco/route.ts')
const M=await server.ssrLoadModule('/src/residents/model.ts')
const bin=readFileSync(new URL('../src/residents/residents.bin',import.meta.url))
const data=M.parse(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))
await server.close()

const BAYS={Flores:15,Municipal:15,'San Agustín':15}
const {blocks}=collisionLayout(BAYS,6.8)
const floor=(x,z)=>createTraversal(BAYS,6.8,{x,z}).feet.y
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const ROUTES=W.DISTRICT_ROUTES
const sf=sim=>sim.people.filter(p=>p.district)
const walkers=sim=>sf(sim).filter(p=>p.role==='walk' && !p.guardian)
const portal=district.church.portal
// The closed church: its mapped footprint, and the door plane behind the landing.
const inside=(p,ring)=>{
  let a=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const u=ring[i],v=ring[j]
    if((u.z>p.z)!==(v.z>p.z) && p.x<(v.x-u.x)*(p.z-u.z)/(v.z-u.z)+u.x)a=!a
  }
  return a
}
const inChurch=p=>inside(p,district.church.footprint) || (p.z<portal.z+.9 && Math.abs(p.x-portal.x)<8)

test('district routes are clear ground on the shared floor; step-free routes have no riser; the church stays closed',()=>{
  const ends=new Map()
  for(const [id,r] of Object.entries(ROUTES)){
    assert.equal(r.district,true)
    const {total,at}=R.measure(r)
    let last
    for(let d=0;d<=total;d+=.1){
      const q=at(d),side=r.maxSide??.9
      for(const s of [-side,0,side]){
        const x=q.x-q.tz*s,z=q.z+q.tx*s
        assert.ok(R.clearance(x,z,blocks)>=.35,`${id} meets a collider at ${x.toFixed(2)},${z.toFixed(2)}`)
        assert.ok(!inChurch({x,z}),id+' enters the church')
      }
      const y=r.ground(q.x,q.z)
      if(Math.round(d*10)%50===0)assert.ok(Math.abs(y-floor(q.x,q.z))<1e-9,`${id} off the player floor at ${q.x},${q.z}`)
      // A kerb ramp falls 9.5 cm over 1.25 m. A riser is 12 cm in one tread.
      if(r.stepFree && last!==undefined)assert.ok(Math.abs(y-last)<=.02,`${id} has a step at ${q.x.toFixed(2)},${q.z.toFixed(2)}`)
      last=y
    }
    for(const e of [r.points[0],r.points.at(-1)]){
      const k=e.map(v=>v.toFixed(3)).join()
      ends.set(k,(ends.get(k)??0)+1)
    }
  }
  // Every route belongs to one connected network.
  const key=p=>p.map(v=>v.toFixed(3)).join()
  const ids=Object.keys(ROUTES),seen=new Set([ids[0]]),queue=[ids[0]]
  while(queue.length){
    const a=ROUTES[queue.shift()]
    const points=new Set(a.points.map(key))
    for(const id of ids)if(!seen.has(id) && ROUTES[id].points.some(p=>points.has(key(p)))){seen.add(id);queue.push(id)}
  }
  assert.equal(seen.size,ids.length,'disconnected routes')
  // Strollers: the cobble lane and both of its crossings, and the park.
  const free=ids.filter(id=>ROUTES[id].stepFree)
  for(const id of ['sf-centre-1','sf-centre-moral','sf-centre-2','sf-centre-ugarte','sf-centre-3','sf-ramp','park-aisle-1'])assert.ok(free.includes(id),id)
  for(const id of ['sf-fence','sf-door','sf-park-link','sf-left-1','sf-across-north'])assert.ok(!free.includes(id),id)
  // ENV_42: no ramp onto the atrium. No step-free route joins it to the park.
  assert.equal(ROUTES['sf-apron'],undefined)
})

test('residents start on clear ground, look distinct within the district and leave the plaza crowd unchanged',()=>{
  const sim=R.crowdSimulation(),people=sf(sim)
  const roles=people.reduce((m,p)=>(m[p.role]=(m[p.role]??0)+1,m),{})
  assert.deepEqual(roles,{walk:23,sit:3,browse:5})
  assert.equal(people.filter(p=>p.look.age<13).length,2)
  assert.equal(people.filter(p=>p.pushchair).length,2)
  // Adults have distinct faces within the district; portraits repeat only beyond the Cathedral.
  const adults=people.filter(p=>p.look.age>=13)
  assert.equal(new Set(adults.map(p=>p.look.face)).size,adults.length)
  for(const p of people){
    if(p.role==='sit'){
      const s=W.BENCH_SPOTS.find(s=>dist(s,p)<1e-9)
      assert.ok(s,'sitter off a bench');assert.equal(p.seat,s.seat);assert.equal(p.y,s.floor)
    }else assert.ok(R.clearance(p.x,p.z,blocks)>=.4,'start in a collider '+p.route)
  }
  // The plaza crowd behaves exactly as it does without San Francisco.
  const a=R.crowdSimulation(),b=R.crowdSimulation({district:false})
  for(let i=0;i<60*60;i++){
    a.update(1/60,null);b.update(1/60,null)
    if(i%30)continue
    b.people.forEach((p,j)=>{
      const q=a.people[j]
      assert.ok(p.x===q.x && p.z===q.z && p.yaw===q.yaw,'plaza resident '+j+' changed')
    })
  }
})

test('both directions on every street lane, passage to Moral, shop to shop across blocks and Zela to a park bench',()=>{
  const sim=R.crowdSimulation(),list=walkers(sim)
  const trips=list.map(p=>[p.route]),dirs={}
  let rested=0
  for(let i=0;i<30*900;i++){
    sim.update(1/30,null)
    list.forEach((p,j)=>{
      const r=p.rest?'bench':p.route
      if(trips[j].at(-1)!==r)trips[j].push(r)
      if(p.rest?.phase===2)rested++
      if(p.speed>.3)(dirs[p.route]??=new Set()).add(p.dir)
    })
  }
  const after=(t,a,b)=>{const i=t.findIndex(r=>a.test(r));return i>=0 && t.slice(i+1).some(r=>b.test(r))}
  for(const lane of ['left','centre','right'])for(const b of [1,2,3])
    assert.equal(dirs[`sf-${lane}-${b}`]?.size,2,`sf-${lane}-${b} used one way`)
  assert.ok(trips.some(t=>after(t,/^sf-passage$/,/^sf-\w+-moral$/)),'nobody walked from the passage to Moral')
  // Change sides at a corner, then continue into another block.
  assert.ok(trips.some(t=>after(t,/^sf-across-(moral|ugarte)/,/^sf-(left|right)-[123]$/)),'nobody crossed between shops')
  assert.ok(trips.some(t=>after(t,/^sf-zela-park$/,/^bench$/)),'nobody walked from Zela to a bench')
  assert.ok(rested>30*60,'benches unused')
  // No resident ever stood on the church landing past the door line or inside.
  for(const p of sf(sim))assert.ok(!inChurch(p))
})

test('residents keep clear of scenery, each other and the church; steps are continuous; no one stalls',()=>{
  const sim=R.crowdSimulation(),people=sf(sim),list=people.filter(p=>p.role==='walk')
  let closest=Infinity
  const still=list.map(()=>0)
  for(let i=0;i<60*240;i++){
    const before=list.map(p=>({x:p.x,z:p.z}))
    sim.update(1/60,null)
    list.forEach((p,j)=>{
      assert.ok(dist(p,before[j])<=2/60+1e-8,'jumped '+dist(p,before[j]))
      assert.ok(!inChurch(p),'inside the church')
      if(!p.rest)assert.ok(R.clearance(p.x,p.z,blocks)>=.3,`in a collider on ${p.route} at ${p.x.toFixed(2)},${p.z.toFixed(2)}`)
      for(const o of people)if(o!==p && !o.gone && o.role!=='sit')closest=Math.min(closest,dist(p,o))
      // Waiting, pausing or resting is fine; standing still for no reason is not.
      still[j]=p.speed<.05 && !p.wait && p.pause<=0 && !p.rest && !p.guardian?still[j]+1/60:0
      assert.ok(still[j]<8,'stalled on '+p.route)
    })
  }
  assert.ok(closest>.45,'residents overlap '+closest)
})

test('children stay beside their adults; strollers keep to step-free routes and clear everyone',()=>{
  const sim=R.crowdSimulation(),people=sf(sim)
  const children=people.filter(p=>p.look.age<13),carts=people.filter(p=>p.pushchair)
  for(const c of children)assert.ok(c.guardian.look.age>=25)
  for(const p of carts)assert.equal(p.look.sex,0)
  for(let i=0;i<30*300;i++){
    sim.update(1/30,null)
    for(const c of children)assert.ok(dist(c,c.guardian)<1.4,'child left behind')
    for(const p of carts){
      assert.ok(ROUTES[p.route].stepFree && ROUTES[p.route].pram!==false,'stroller on '+p.route)
      for(const o of sim.people)if(o!==p && !o.gone)assert.ok(R.cartDistance(p,o.x,o.z)>=.5)
    }
  }
  assert.ok(carts.every(p=>p.roll>120),'a stroller got stuck')
  // A family on the steps: the child takes its own tread.
  const lead=children[0].guardian
  Object.assign(lead,{route:'sf-door',distance:3.4,dir:1,wait:0,pause:0})
  for(let i=0;i<60*2;i++)sim.update(1/60,null)
  assert.ok(Math.abs(children[0].y-W.ground(children[0].x,children[0].z))<.02)
})

test('residents wait at the Moral curb, hold for ART_19 and report occupancy',()=>{
  const sim=R.crowdSimulation(),{crossings}=sim
  const moral=W.CROSSINGS.find(c=>c.id==='moral')
  assert.deepEqual(crossings.list.map(c=>c.id),['moral','ugarte','zela'])
  assert.equal(moral.approaches.length,6)
  assert.deepEqual(moral.traffic,{oneway:true,direction:{x:-1,z:0}})
  for(const a of moral.approaches){
    assert.ok(!W.inside(moral.conflict,a) && Math.abs(a.z-(a.edge==='near'?moral.conflict.z1:moral.conflict.z0))<.65)
    assert.ok(R.clearance(a.x,a.z,blocks)>=.6)
  }
  // Each resident stops at the curb before stepping off, looking along the traffic.
  let paused=0,entered=0
  const was=new Map()
  for(let i=0;i<60*300;i++){
    sim.update(1/60,null)
    for(const p of sf(sim)){
      const now=W.inside(moral.conflict,p)
      if(now && was.get(p)===false && !p.guardian){entered++;if(p.curb==='moral')paused++}
      was.set(p,now)
    }
  }
  assert.ok(entered>=6 && paused===entered,`${paused}/${entered} waited at the curb`)
  // Hold: one resident arrives at the curb, another is mid-crossing.
  const [arriving,crossing]=walkers(sim).filter(p=>!p.pushchair && !sim.people.some(o=>o.guardian===p) && !p.rest)
  Object.assign(arriving,{route:'sf-right-moral',distance:0,dir:1,wait:0,pause:0,curb:undefined})
  Object.assign(crossing,{route:'sf-centre-moral',distance:3.4,dir:1,wait:0,pause:0,curb:'moral'})
  for(const p of [arriving,crossing]){
    const q=R.measure(ROUTES[p.route]).at(p.distance)
    Object.assign(p,{x:q.x,z:q.z,yaw:Math.atan2(-q.tx,-q.tz),y:W.ground(q.x,q.z)})
  }
  crossings.hold('moral',true)
  let state
  for(let i=0;i<60*20;i++){
    const before=new Set(sf(sim).filter(p=>W.inside(moral.conflict,p)))
    sim.update(1/60,null)
    for(const p of sf(sim))if(W.inside(moral.conflict,p) && !before.has(p) && !p.guardian)assert.fail('stepped off while held')
    state=crossings.state('moral')
  }
  assert.equal(state.held,true)
  assert.equal(state.inRoad,0,'road not cleared')
  assert.ok(!W.inside(moral.conflict,crossing) && crossing.route!=='sf-centre-moral' || crossing.distance>6,'mid-crossing resident stopped')
  assert.ok(state.waiting>=1 && arriving.route==='sf-right-moral' && arriving.speed<.05,'nobody waiting at the held curb')
  assert.ok(Math.hypot(arriving.x-moral.approaches[2].x,arriving.z-moral.approaches[2].z)<1.2)
  crossings.hold('moral',false)
  let resumed=false
  for(let i=0;i<60*10 && !resumed;i++){sim.update(1/60,null);resumed=W.inside(moral.conflict,arriving)}
  assert.ok(resumed,'crossing did not resume')
  assert.equal(crossings.state('nowhere'),undefined)
  assert.equal(R.crowdSimulation({district:false}).crossings.state('moral'),undefined)
  assert.equal(R.pedestrians({data}).crossings.list.length,3)
})

test('a player on a sidewalk is waited for and passed; evacuation, return and the tour still work',()=>{
  const sim=R.crowdSimulation()
  const p=walkers(sim).find(p=>p.route==='sf-right-1')
  const ahead={x:p.x-Math.sin(p.yaw)*2.6,z:p.z-Math.cos(p.yaw)*2.6}
  let min=Infinity
  for(let i=0;i<60*6;i++){sim.update(1/60,ahead);for(const o of sf(sim))if(o.role!=='sit')min=Math.min(min,dist(o,ahead))}
  assert.ok(min>=R.PERSONAL-1e-6,'walked into the player '+min)
  sim.restore()
  // Watched residents walk on and leave within 12 s; none vanish at a path end in view.
  sim.evacuate()
  let t=0
  while(!sim.cleared && t<13){sim.update(1/60,null,()=>true);t+=1/60}
  assert.ok(sim.cleared && t>11)
  sim.restore()
  assert.ok(sf(sim).every(p=>!p.gone && !p.leaving && !p.rest && p.sitting===0))
  // A resident resting on a bench rises before leaving.
  const sitter=walkers(sim).find(p=>p.route.startsWith('park-'))
  for(let i=0;i<60*200 && !(sitter.rest?.phase===2);i++)sim.update(1/60,null)
  if(sitter.rest){
    sim.evacuate()
    for(let i=0;i<60*.5;i++)sim.update(1/60,null,()=>true)
    assert.ok(sitter.rest?.phase===3 && sitter.sitting>0 && sitter.sitting<1,'did not start to rise')
    for(let i=0;i<60*1.5;i++)sim.update(1/60,null,()=>true)
    assert.ok(!sitter.rest && sitter.sitting===0 && sitter.speed>.3,'still seated')
  }
})

test('rendered residents: feet on the steps, seated on benches, distinct strides, held tour frames',()=>{
  const crowd=R.pedestrians({data})
  const people=crowd.people,index=i=>people.indexOf(i)
  // Stand a walker mid-flight on the church door steps and check each shoe.
  const p=people.find(p=>p.district && p.role==='walk' && !p.pushchair && !p.guardian && !crowdChild(p))
  function crowdChild(a){return people.some(o=>o.guardian===a)}
  Object.assign(p,{route:'sf-door',distance:4.1,dir:1,wait:0,pause:0,speed:.5})
  let worst=0
  for(let i=0;i<60*3;i++){
    crowd.update(1/60,{x:1e4,z:1e4})
    if(p.route!=='sf-door' || p.distance>6.6)break
    const rig=crowd.rigs[index(p)]
    for(const [j,limb] of rig.limbs.entries()){
      const ankle=limb.foot.getWorldPosition(new (limb.foot.position.constructor)())
      const under=W.ground(ankle.x,ankle.z)
      // A planted ankle sits at its own height above the tread, never below it.
      const lift=ankle.y-under
      assert.ok(lift>.02,'shoe in a riser '+lift.toFixed(3)+' foot '+j)
      worst=Math.max(worst,Math.min(...rig.limbs.map(l=>l.foot.getWorldPosition(ankle).y-W.ground(ankle.x,ankle.z))))
    }
  }
  assert.ok(worst<.2,'both feet off the treads '+worst)
  // Resting bench users sit at the bench seat height.
  const sitters=people.filter(q=>q.district && q.role==='sit')
  for(const q of sitters){
    const rig=crowd.rigs[index(q)]
    const hips=rig.hips.getWorldPosition(rig.hips.position.clone())
    assert.ok(Math.abs(hips.y-q.seat)<.2,'sitter hovers '+(hips.y-q.seat))
  }
  // Moving district walkers never share a stride sequence.
  const moving=people.map((q,i)=>i).filter(i=>people[i].district && people[i].role==='walk')
  const series=moving.map(()=>[])
  for(let f=0;f<60;f++){crowd.update(1/60,{x:1e4,z:1e4});moving.forEach((i,j)=>series[j].push(crowd.rigs[i].limbs[0].thigh.rotation.x.toFixed(3)))}
  const stepping=series.filter(s=>new Set(s).size>10)
  assert.ok(stepping.length>=12,'too few walking '+stepping.length)
  assert.equal(new Set(stepping.map(s=>s.join())).size,stepping.length,'walkers in step')
  // The guided tour holds every frame, district included.
  for(let i=0;i<60*1.6;i++)crowd.update(1/60,null)
  const snap=()=>crowd.rigs.map(r=>r.bones.map(b=>b.matrixWorld.elements.join()).join()).join('|')
  const held=snap()
  for(let i=0;i<60*3;i++)assert.equal(crowd.update(1/60,null),false)
  assert.equal(snap(),held)
  crowd.dispose()
})

test('the six park seats and the shared navigation stay as ENV_38 published them',()=>{
  const seats=districtNavigation().seats
  assert.equal(seats.length,6)
  assert.equal(W.BENCH_SPOTS.length,12)
  for(const s of W.BENCH_SPOTS){
    const seat=seats[s.bench]
    assert.ok(dist(s,seat)<.52)
    assert.ok(Math.abs(s.yaw-seat.yaw-Math.PI)<1e-12)
  }
  // Visiting walkers approach free seats; the sitters keep theirs.
  const visits=Object.values(ROUTES).filter(r=>r.seat!==undefined).map(r=>r.seat)
  for(const v of visits)assert.ok(!W.BENCH_SITTERS.includes(v))
})

test('a visiting walker lowers onto the bench without sinking or snapping on contact',()=>{
  const crowd=R.pedestrians({data})
  try{
    const p=crowd.people.find(p=>p.district && p.role==='walk' && !p.guardian && !p.pushchair &&
      !crowd.people.some(o=>o.guardian===p))
    const seat=W.BENCH_SPOTS[0],rig=crowd.rigs[crowd.people.indexOf(p)]
    Object.assign(p,{route:'park-bench-0',distance:R.measure(W.DISTRICT_ROUTES['park-bench-0']).total,
      x:seat.approach[0],z:seat.approach[1],y:seat.floor,yaw:seat.yaw,dir:1,wait:0,pause:0,speed:.5})
    const player={x:1e4,z:1e4}
    let previous,finished=false,rested=false
    for(let i=0;i<300;i++){
      crowd.update(1/60,player)
      const hips=rig.hips.getWorldPosition(rig.hips.position.clone()).y
      assert.ok(hips>=seat.seat-.01,'hips sunk to '+hips)
      if(previous!==undefined)assert.ok(Math.abs(hips-previous)<.04,'hip jump '+(hips-previous))
      previous=hips
      if(p.rest?.phase===2){
        assert.ok(Math.abs(hips-seat.seat)<.12)
        rested=true
        p.rest.until=0
      }
      if(rested && !p.rest){finished=true;break}
    }
    assert.ok(finished && p.sitting===0 && p.seat===0)
  }finally{crowd.dispose()}
})

// ENV_46: a sidewalk pause faces an open shop window, never a closed door or
// a blank wall.
test('sidewalk pauses face only open shop windows',()=>{
  const shops=districtNavigation().displays
  assert.ok(shops.length>=10,'open shop fronts '+shops.length)
  let looks=0,quiet=0
  for(const [id,r] of Object.entries(ROUTES)){
    if(!/^sf-(left|right)-\d$/.test(id) || !r.look)continue
    for(let i=1;i<r.points.length;i++){
      const [ax,az]=r.points[i-1],[bx,bz]=r.points[i]
      for(let t=0;t<1;t+=.1){
        const x=ax+(bx-ax)*t,z=az+(bz-az)*t,yaw=r.look(x,z)
        if(yaw===undefined){quiet++;continue}
        looks++
        const facing={x:-Math.sin(yaw),z:-Math.cos(yaw)}
        const shop=shops.find(d=>Math.abs(d.z-z)<d.w/2 && Math.abs(d.x-x)<4)
        assert.ok(shop,`${id} pauses at ${x.toFixed(1)},${z.toFixed(1)} with no shop window`)
        assert.ok(facing.x*(shop.x-x)+facing.z*(shop.z-z)>0,'faces the glass')
      }
    }
  }
  assert.ok(looks>0 && quiet>looks,`${looks} window stops, ${quiet} without`)
})
