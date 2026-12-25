import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {laneOffset,cathedralLift}=await server.ssrLoadModule('/src/elevations.ts')
const {lane,chair,diningSeats,terraceBlocks}=await server.ssrLoadModule('/src/passageLayout.ts')
const R=await server.ssrLoadModule('/src/pedestrians.ts')
const {createTraversal,collisionLayout,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
const {HOMES,flockSimulation}=await server.ssrLoadModule('/src/pigeons.ts')
const L=await server.ssrLoadModule('/src/residentLooks.ts')
const M=await server.ssrLoadModule('/src/residents/model.ts')
const {BufferGeometry}=await import('three/webgpu')
const bin=readFileSync(new URL('../src/residents/residents.bin',import.meta.url))
const data=M.parse(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))
const COUNT=R.crowdSimulation().people.length
await server.close()

const BAYS={Flores:15,Municipal:15,'San Agustín':15}
const {blocks,galleries}=collisionLayout(BAYS,6.8)
const floor=(x,z)=>createTraversal(BAYS,6.8,{x,z}).feet.y
// Kept clear since CORE_04: the bay of the Municipal arcade meant for the bookseller.
const vendor={x:7.1,z:59.15}
const run=(sim,seconds,player=()=>null,hz=60)=>{for(let i=0;i<seconds*hz;i++)sim.update(1/hz,player(i/hz))}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

test('every walking route is clear ground, away from pigeons, stairs and the vendor',()=>{
  for(const [name,route] of Object.entries(R.ROUTES)){
    const {total,at}=R.measure(route)
    for(let d=0;d<=total;d+=.25){
      const q=at(d)
      const width=route.maxSide??.9
      for(const side of [-width,0,width]){
        const x=q.x-q.tz*side,z=q.z+q.tx*side
        assert.ok(R.clearance(x,z,blocks)>=.35,name+' collider near '+[x,z])
        assert.ok(Math.abs(floor(x,z)-(route.ground?.(x,z)??route.y))<1e-6,name+' off its floor at '+[x,z]+' '+floor(x,z))
        for(const h of HOMES)assert.ok(Math.hypot(x-h.x,z-h.z)>=h.radius+.6,name+' crosses a pigeon home')
        assert.ok(Math.hypot(x-vendor.x,z-vendor.z)>6,name+' passes the vendor bay')
        for(const g of galleries){
          const l=g.local({x,z}),s=g.stair
          assert.ok(!(Math.abs(l.x-s.x)<s.lane*1.6 && l.z<-4),name+' enters a stairwell')
        }
      }
    }
  }
})

test('seats sit on benches and pews; browsers stand at clear shop fronts',()=>{
  // The plaza crowd alone. San Francisco residents: tests/sanFranciscoWalkers.test.mjs.
  const sim=R.crowdSimulation({district:false})
  const roles=sim.people.reduce((m,p)=>(m[p.role]=(m[p.role]??0)+1,m),{})
  assert.deepEqual(roles,{walk:19,sit:19,pray:1,browse:3})
  for(const p of sim.people.filter(p=>p.role==='sit'||p.role==='pray')){
    if(p.dining){
      assert.equal(p.y,lane.level+laneOffset(p.x))
      assert.equal(p.seat,p.y+chair.top)
    }else if(p.y>.3){
      // Pews: inside a pew bank, off the central aisle and crossing.
      const l=cathedral.local(p)
      assert.equal(p.y,.43+cathedralLift);assert.equal(p.seat,.98+cathedralLift)
      assert.ok(Math.abs(l.x)>2 && Math.abs(l.x)<27.5,'pew row '+l.x)
      const across=Math.abs(l.z+12)
      assert.ok(across>1.4 && across<4.2,'pew bank '+across)
    }else{
      assert.equal(p.y,.055);assert.equal(p.seat,.565)
      assert.ok(R.clearance(p.x,p.z,blocks)<.05,'not on a bench')
    }
  }
  for(const p of sim.people.filter(p=>p.role==='browse')){
    assert.ok(R.clearance(p.x,p.z,blocks)>=.5)
    assert.ok(Math.abs(floor(p.x,p.z)-.101)<1e-6,'gallery floor')
    assert.ok(dist(p,vendor)>6)
    for(const g of galleries){const l=g.local(p);if(Math.abs(l.z+4)<1)assert.ok(Math.abs(l.x-g.stair.x)>4,'next to a stair')}
  }
})

test('residents look different and walkers never move in step',()=>{
  assert.ok(COUNT>=30,'residents '+COUNT)
  const all=R.looks(COUNT)
  // Every face is used before any repeats; at least 30 different faces are in town.
  assert.ok(L.FACES.length>=30,'faces '+L.FACES.length)
  assert.equal(new Set(all.map(l=>l.face)).size,Math.min(COUNT,L.FACES.length))
  for(let i=1;i<all.length;i++)assert.notEqual(all[i].top,all[i-1].top)
  for(const l of all)assert.ok(R.contrast(l.top,l.skin)>=60,'top too close to skin')
  assert.ok(R.crowdSimulation().people.filter(p=>p.y>.3 && !p.district).every(p=>!p.look.hat),'hat worn in the nave')
  const heights=all.map(l=>l.height)
  assert.ok(Math.max(...heights)-Math.min(...heights)>.2)
  const crowd=R.pedestrians({data})
  const distant={x:1000,z:1000}
  for(let i=0;i<60*6;i++)crowd.update(1/60,distant)
  const walkers=crowd.people.filter(p=>p.role==='walk')
  assert.equal(new Set(walkers.map(p=>p.cruise.toFixed(3))).size,walkers.length)
  // Left thigh angle per plaza walker, read from the skeletons. San Francisco
  // walkers may stand at a curb at this moment (sanFranciscoWalkers.test.mjs).
  const index=crowd.people.map((p,i)=>i).filter(i=>crowd.people[i].role==='walk' && !crowd.people[i].district)
  const angles=index.map(()=>[])
  for(let frame=0;frame<30;frame++){
    crowd.update(1/60,distant)
    index.forEach((i,j)=>angles[j].push(crowd.rigs[i].limbs[0].thigh.rotation.x.toFixed(2)))
  }
  assert.ok(angles.every(series=>new Set(series).size>3),'a walker never stepped')
  assert.equal(new Set(angles.map(series=>series.join())).size,index.length,'matching stride sequences')
  // Determinism.
  const a=R.crowdSimulation(),b=R.crowdSimulation()
  run(a,20,t=>t>5&&t<9?{x:13.8,z:5-t}:null);run(b,20,t=>t>5&&t<9?{x:13.8,z:5-t}:null)
  assert.deepEqual(a.people.map(p=>[p.x,p.z,p.yaw,p.speed]),b.people.map(p=>[p.x,p.z,p.yaw,p.speed]))
})

test('walkers keep to clear ground and never pass through each other',()=>{
  const sim=R.crowdSimulation()
  let closest=Infinity
  for(let i=0;i<60*120;i++){
    sim.update(1/60,null)
    // A walker resting on a park bench sits against it like any sitter.
    const w=sim.people.filter(p=>p.role==='walk' && !p.rest)
    for(const p of w){
      assert.ok(R.clearance(p.x,p.z,blocks)>=.3,'walker in a collider')
      for(const o of w)if(o!==p)closest=Math.min(closest,dist(p,o))
    }
  }
  assert.ok(closest>.45,'walkers overlap '+closest)
})

test('walkers wait for a player on their path, then turn back; nobody stays inside the player',()=>{
  const sim=R.crowdSimulation()
  const p=sim.people.find(p=>p.route==='westSpoke')
  // Stand on the walker's path two metres ahead.
  const ahead={x:p.x-Math.sin(p.yaw)*2.6,z:p.z-Math.cos(p.yaw)*2.6}
  const dir=p.dir
  let min=Infinity,waited=0
  for(let i=0;i<60*6;i++){
    sim.update(1/60,ahead)
    min=Math.min(min,dist(p,ahead))
    if(p.speed<.05)waited+=1/60
  }
  assert.ok(min>=R.PERSONAL-1e-6,'walked into the player '+min)
  assert.ok(waited>1,'did not wait')
  assert.equal(p.dir,-dir,'did not turn back')
  // Walk straight into a shop browser: they step aside onto clear ground.
  const b=sim.people.find(p=>p.role==='browse')
  const start={x:b.x,z:b.z}
  for(let i=0;i<60;i++){
    const t=i/60,player={x:start.x+Math.sin(b.yaw)*(1-t),z:start.z+Math.cos(b.yaw)*(1-t)}
    sim.update(1/60,player)
    assert.ok(dist(b,player)>=R.PERSONAL-1e-6 || R.clearance(b.x,b.z,blocks)<.31,'overlap '+dist(b,player))
    assert.ok(R.clearance(b.x,b.z,blocks)>=.3)
  }
})

test('evacuation clears everyone, out of view when possible, and a new game restores them',()=>{
  const sim=R.crowdSimulation()
  run(sim,3)
  assert.equal(sim.evacuate(),COUNT)
  assert.equal(sim.evacuate(),0,'already leaving')
  // Everyone is watched: residents still leave within 12 s.
  let t=0
  while(!sim.cleared && t<13){sim.update(1/60,null,()=>true);t+=1/60}
  assert.ok(sim.cleared,'still present after '+t)
  assert.ok(t>11,'left while in view too soon: '+t)
  sim.restore()
  assert.ok(sim.people.every(p=>!p.gone && !p.leaving))
  // Unwatched residents slip away after their first steps.
  sim.evacuate()
  run(sim,2.2)
  let u=0
  while(!sim.cleared && u<3){sim.update(1/60,null,()=>false);u+=1/60}
  assert.ok(sim.cleared,'unseen residents linger')
  // Leaving sitters and browsers stand first and never walk into colliders outdoors.
  sim.restore()
  sim.evacuate()
  for(let i=0;i<60*4;i++){
    sim.update(1/60,null,()=>true)
    for(const p of sim.people)if(!p.gone && p.y<.3 && p.role!=='sit')assert.ok(R.clearance(p.x,p.z,blocks)>=.29)
  }
})

test('reduced motion calms idle glances and breathing',()=>{
  const calm=R.crowdSimulation({reduced:()=>true}),busy=R.crowdSimulation()
  let a=0,b=0
  for(let i=0;i<60*30;i++){
    calm.update(1/60,null);busy.update(1/60,null)
    for(const p of calm.people)a=Math.max(a,Math.abs(p.head))
    for(const p of busy.people)b=Math.max(b,Math.abs(p.head))
  }
  assert.ok(a<=.21 && b>.3,[a,b].join())
})

test('pigeons are untouched by residents',()=>{
  const flocks=flockSimulation(),crowd=R.crowdSimulation()
  for(let i=0;i<60*60;i++){flocks.update(1/60,null);crowd.update(1/60,null)}
  assert.ok(flocks.birds.every(b=>b.state==='ground'))
})

test('pending residents cast no orphan shadows and readiness follows construction',()=>{
  const pending=R.pedestrians()
  assert.equal(pending.ready,false)
  const shadow=pending.root.getObjectByName('shadows')
  for(let i=0;i<COUNT;i++)assert.equal(shadow.instanceMatrix.array[i*16],0)
  pending.dispose()
  const states=[]
  const loaded=R.pedestrians({data,onLoad:s=>states.push(s)})
  assert.deepEqual(states,['ready'])
  assert.ok(loaded.ready && loaded.meshes.every(Boolean))
  loaded.dispose()
})

test('two draws per resident on shared atlases, no shadow casting, hidden when gone, full disposal',()=>{
  const crowd=R.pedestrians({data})
  assert.ok(crowd.ready)
  const meshes=crowd.meshes
  assert.equal(meshes.length,COUNT)
  assert.equal(crowd.root.children.length,COUNT+1,'residents and one blob-shadow mesh')
  const materials=new Set()
  for(const m of meshes){
    assert.equal(m.isSkinnedMesh,true);assert.equal(m.castShadow,false)
    assert.equal(m.geometry.groups.length,2)
    for(const g of m.geometry.groups)assert.ok(g.count>0)
    for(const a of ['position','normal','uv','color','skinIndex','skinWeight'])assert.ok(m.geometry.getAttribute(a),a)
    m.material.forEach(x=>materials.add(x))
    assert.equal(m.skeleton.bones.length,M.BONES.length)
  }
  assert.equal(materials.size,2,'all residents share two materials')
  crowd.update(1/60,{x:1e4,z:1e4})
  crowd.evacuate()
  for(let i=0;i<60*13;i++)crowd.update(1/60,null)
  assert.ok(crowd.cleared)
  assert.ok(meshes.every(m=>!m.visible),'hidden when gone')
  let disposed=0
  const g=BufferGeometry.prototype.dispose
  BufferGeometry.prototype.dispose=function(){disposed++;return g.call(this)}
  try{crowd.dispose()}finally{BufferGeometry.prototype.dispose=g}
  const accessories=crowd.people.filter(p=>['pack','scarf'].includes(p.look.style)).length
  const carts=crowd.people.filter(p=>p.pushchair).length
  assert.equal(disposed,COUNT+1+accessories+2*carts) // a frame and a wheel mesh per stroller
})

test('bodies follow sex, age, build and stature; clothes cover them; a triangle budget',()=>{
  const base={gender:1,age:.5,muscle:.5,weight:.5,height:.5,proportions:.5,asian:.4,african:0}
  const size=shape=>{
    const p=M.bodyPositions(data,shape)
    let lo=Infinity,hi=-Infinity,w=0
    const hip=M.joint(p,'hipL').y
    for(let i=0;i<p.length;i+=3){lo=Math.min(lo,p[i+1]);hi=Math.max(hi,p[i+1]);if(Math.abs(p[i+1]-hip-.12)<.03 && Math.abs(p[i])<.08)w=Math.max(w,-p[i+2])}
    // waist: how far the belly reaches forward (-Z) at the navel.
    return {lo,hi,waist:w,rig:R.rigFor(p)}
  }
  const avg=size(base),heavy=size({...base,weight:1}),thin=size({...base,weight:0}),woman=size({...base,gender:0})
  // Normalised to 1.75 m with the soles on the ground.
  for(const b of [avg,heavy,thin,woman]){assert.ok(Math.abs(b.lo)<.02,'soles '+b.lo);assert.ok(Math.abs(b.hi-1.75)<.03,'crown '+b.hi)}
  assert.ok(heavy.waist>avg.waist+.02 && thin.waist<avg.waist-.01,[thin.waist,avg.waist,heavy.waist].join())
  // Joints sit where the gait expects them: leg of about half the stature.
  for(const b of [avg,woman]){
    const {thigh,shin,ankle}=b.rig.leg
    assert.ok(thigh>.35 && thigh<.5 && shin>.35 && shin<.5 && ankle>.04 && ankle<.12,[thigh,shin,ankle].join())
    assert.equal(b.rig.limbs[0].s,-1)
  }
  // Every look builds; heads use their face tile; triangles stay within budget.
  let worst=0
  for(const look of R.looks(COUNT)){
    const {geometry}=R.residentMesh(data,look)
    const head=geometry.groups[0],uv=geometry.getAttribute('uv'),tile=M.faceTile(look.face)
    for(let k=head.start;k<head.start+head.count;k+=97){
      const v=geometry.index.getX(k)
      assert.ok(uv.getX(v)>=tile.u-1e-6 && uv.getX(v)<=tile.u+tile.w+1e-6 && uv.getY(v)>=tile.v-1e-6 && uv.getY(v)<=tile.v+tile.h+1e-6)
    }
    worst=Math.max(worst,geometry.index.count/3)
    geometry.dispose()
  }
  assert.ok(worst<40000,'triangles per resident '+worst)
})

test('looks follow their rules',()=>{
  const all=R.looks(80)
  const outfit=n=>M.ASSETS.find(a=>a.name===n)
  for(const l of all){
    const face=L.FACES[l.face]
    assert.equal(l.sex,face.sex);assert.equal(l.age,face.age)
    assert.ok(l.outfit.startsWith(l.sex?'male_':'female_'),l.outfit)
    if(l.outfit==='female_sportsuit01')assert.ok(l.age<=35)
    if(l.hat && l.sex)assert.equal(l.hair,null)
    if(l.age>=70)assert.ok(R.contrast(l.hairColour,0xc9c6c0)<1,'white hair')
    assert.ok(l.age<13?l.height>=1.2 && l.height<=1.5:l.height>1.35 && l.height<1.95,l.height)
    assert.ok(l.shape.weight>=0 && l.shape.weight<=1)
  }
  for(const k of ['hat','hair'])assert.ok(all.some(l=>l[k]) && all.some(l=>!l[k]),k)
  assert.ok(new Set(all.map(l=>l.outfit)).size>=8 && new Set(all.map(l=>l.hair)).size>=6)
  assert.ok(all.some(l=>l.shape.weight>.6) && all.some(l=>l.shape.weight<.35),'heavy and slim builds')
  assert.ok(all.some(l=>l.age<25) && all.some(l=>l.age>=70),'young and old')
})

test('Arequipa entry updates residents with the player and camera and listens for evacuation',()=>{
  const main=readFileSync(new URL('../src/cities/arequipa/start.ts',import.meta.url),'utf8')
  assert.match(main,/residents\.update\(dt,walk\.feet\?\?\(import\.meta\.env\.DEV && /)
  assert.match(main,/addEventListener\('evacuate',\(\)=>residents\.evacuate\(\)\)/)
  assert.match(main,/addEventListener\('residents-return',\(\)=>residents\.restore\(\)\)/)
  assert.match(main,/if\(import\.meta\.env\.DEV\)Object\.assign\(window,\{__residents:residents,__camera:camera\}\)/)
})

test('the guided tour settles residents and then holds every frame; a walking player brings them back to life',()=>{
  const crowd=R.pedestrians({data})
  const snap=()=>crowd.rigs.map(r=>r.bones.map(b=>b.matrixWorld.elements.join()).join()).join('|')
  for(let i=0;i<60*3;i++)crowd.update(1/60,{x:1e4,z:1e4})
  const walking=crowd.people.filter(p=>p.role==='walk')
  assert.ok(walking.some(p=>p.speed>.5))
  // Tour: no player.
  for(let i=0;i<60*1.6;i++)crowd.update(1/60,null)
  assert.ok(walking.every(p=>p.speed<.05),'walkers still moving')
  const held=snap()
  for(let i=0;i<60*5;i++)assert.equal(crowd.update(1/60,null),false)
  assert.equal(snap(),held,'tour frames changed')
  // Play: the crowd moves again.
  for(let i=0;i<60*3;i++)crowd.update(1/60,{x:1e4,z:1e4})
  assert.notEqual(snap(),held)
  assert.ok(walking.some(p=>p.speed>.5))
  // An evacuation still completes during the tour.
  crowd.evacuate()
  for(let i=0;i<60*13;i++)crowd.update(1/60,null)
  assert.ok(crowd.cleared)
})

test('walkers take continuous steps through route corners and reversals',()=>{
  const sim=R.crowdSimulation()
  const walkers=sim.people.filter(p=>p.role==='walk')
  for(let i=0;i<60*90;i++){
    const before=walkers.map(p=>({x:p.x,z:p.z}))
    sim.update(1/60,null)
    walkers.forEach((p,j)=>assert.ok(dist(p,before[j])<=2/60+1e-8,p.route+' moved '+dist(p,before[j])))
  }
})

test('shop visitors ignore an upstairs player but yield even at exact ground overlap',()=>{
  const sim=R.crowdSimulation()
  const b=sim.people.find(p=>p.role==='browse')
  const start={x:b.x,z:b.z}
  sim.update(1/60,{x:b.x+.1,y:b.y+6.8,z:b.z})
  assert.equal(dist(b,start),0)
  sim.update(1/60,{...start,y:b.y})
  assert.ok(dist(b,start)>=R.PERSONAL-1e-6)
  assert.ok(R.clearance(b.x,b.z,blocks)>=.3)
})

test('customers cross both gates, use the sidewalk grades and pause by the terraces',()=>{
  const sim=R.crowdSimulation()
  const customers=sim.people.filter(p=>p.route==='passage')
  assert.equal(customers.length,4)
  const p=customers[0],q=customers.at(-1)
  const first=sim.people.map(p=>p.route)
  let cafe=false,west=false,east=false,connection=false
  for(let i=0;i<30*255;i++){
    sim.update(1/30,null)
    for(const person of customers){
      assert.ok(R.clearance(person.x,person.z,blocks)>.31)
      if(i%30===0)assert.ok(Math.abs(person.y-floor(person.x,person.z))<1e-5)
      if(person.pause>0 && person.speed<.05 && person.z< -119)cafe=true
    }
    if(p.x>60)east=true
    if(q.x< -53)west=true
    if(sim.people.some((person,j)=>person.route!==first[j]))connection=true
  }
  assert.ok(east && west && cafe && connection,JSON.stringify({east,west,cafe,connection}))
})


test('terrace guests use unique faces and chairs within existing dining groups',()=>{
  const sim=R.crowdSimulation(),guests=sim.people.filter(p=>p.dining)
  assert.equal(guests.length,9)
  const plaza=sim.people.filter(p=>!p.district)
  assert.equal(new Set(plaza.map(p=>p.look.face)).size,plaza.length)
  assert.equal(new Set(guests.map(p=>p.dining.table)).size,5)
  assert.equal(guests.filter(p=>p.dining.solo).length,1)
  assert.equal(new Set(guests.map(p=>p.x)).size,guests.length)
  for(const p of guests){
    const {table,solo}=p.dining
    assert.ok(table.shade)
    assert.ok(Math.hypot(p.x-Math.sin(p.yaw)*chair.offset-table.x,p.z-Math.cos(p.yaw)*chair.offset-table.z)<1e-6)
    const group=terraceBlocks.find(b=>b.x===table.x && b.z===table.z)
    assert.ok(chair.offset+.3<group.width/2 && group.depth/2>.3)
    assert.ok(Math.abs(p.z+120.7)>1.9)
    assert.equal(guests.filter(o=>o.dining.table===table).length,solo?1:2)
  }
  sim.evacuate()
  run(sim,1)
  for(const p of guests)assert.ok(R.clearance(p.x,p.z,blocks)>=.3,'failed to clear chair '+p.x)
  run(sim,12)
  assert.ok(guests.every(p=>p.gone))
  sim.restore()
  assert.ok(guests.every((p,i)=>!p.gone && p.stand===0 && p.x===diningSeats[i].x && p.z===diningSeats[i].z))
})

test('tablemates take turns gesturing and reduced motion softens the movement',()=>{
  let low=false
  const crowd=R.pedestrians({data,reduced:()=>low})
  const pair=crowd.people.flatMap((p,i)=>p.dining?.table.x===-46?[crowd.rigs[i].limbs.find(l=>l.s===p.dining.side).elbow]:[])
  assert.equal(pair.length,2)
  for(low of [false,true]){
    const peaks=[0,0]
    for(let i=0;i<110;i++){
      crowd.update(.1,{x:0,z:0})
      const angles=pair.map(b=>b.rotation.x-1.49)
      assert.ok(Math.min(...angles)<.001)
      angles.forEach((a,j)=>peaks[j]=Math.max(peaks[j],a))
    }
    assert.ok(peaks.every(a=>low?a>0 && a<.09:a>.4))
  }
  crowd.dispose()
})

test('portrait-specific builds stay independent of route, clothing and neighbouring residents',()=>{
  const raw=L.looks(40,10,{}),id=L.FACES[raw[0].face].id
  const config={[id]:{height:1.42,weight:.99,muscle:.25,proportions:.37,jaw:.6}}
  const edited=L.looks(40,10,config)
  assert.deepEqual(edited.slice(1),raw.slice(1))
  assert.equal(edited[0].outfit,raw[0].outfit)
  assert.equal(edited[0].height,1.42)
  assert.equal(edited[0].shape.weight,.99)
  assert.equal(edited[0].shape.muscle,.25)
  assert.equal(edited[0].shape.proportions,.37)
  assert.equal(edited[0].features[0],.6)
  assert.deepEqual(edited,L.looks(40,10,config))
  assert.equal(L.looks(40,33,config).find(l=>l.face===raw[0].face).height,1.42)
  const bounded=L.customize(raw[0],{height:NaN,weight:-1,muscle:2,nose:8})
  assert.equal(bounded.height,raw[0].height)
  assert.equal(bounded.shape.weight,0)
  assert.equal(bounded.shape.muscle,.85)
  assert.equal(bounded.features[1],1)
  const cast=R.crowdSimulation().people
  for(const condition of [l=>l.height<1.47&&l.shape.weight>.85,l=>l.height<1.46&&l.shape.weight<.3,
    l=>l.height>1.83&&l.shape.muscle>.75,l=>l.shape.weight>.96]){
    assert.ok(cast.some(p=>p.role==='walk' && condition(p.look)))
  }
  assert.ok(cast.some(p=>p.role==='sit'&&p.look.shape.weight>.9))
})

test('portrait measurements change the mesh while preserving the neck and limbs',()=>{
  assert.equal(new Set(L.FACES.map(f=>f.features.join())).size,42)
  for(const f of L.FACES)assert.ok(f.features.length===5 && f.features.every(x=>Math.abs(x)<=1))
  const original=M.bodyPositions(data,L.looks(1)[0].shape)
  for(let j=0;j<5;j++){
    const p=original.slice()
    M.sculptFace(p,Array.from({length:5},(_,k)=>Number(j===k)),.5)
    let peak=0
    for(let i=0;i<p.length;i++){
      const delta=Math.abs(p[i]-original[i])
      if(original[3*Math.floor(i/3)+1]<1.48)assert.equal(delta,0)
      peak=Math.max(peak,delta)
    }
    assert.ok(peak>.001 && peak<.011,'feature '+j+' displacement '+peak)
  }
})

test('short and tall builds fit finite clothing and both eyes at the supported limits',()=>{
  for(const base of L.looks(2,10,{}).concat(L.looks(4)[3])){
    for(const end of [0,1]){
      const build=Object.fromEntries(Object.entries(L.limits).map(([k,range])=>[k,range[end]]))
      const {geometry,rig}=R.residentMesh(data,L.customize(base,build))
      assert.ok(geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
      assert.equal(geometry.groups.length,2)
      assert.ok(rig.leg.thigh>.3 && rig.leg.shin>.3)
      geometry.dispose()
    }
  }
})

test('schoolchildren stay with adults and strollers clear passing pedestrians and scenery',()=>{
  for(const hz of [30,60]){
    const sim=R.crowdSimulation({district:false})
    const children=sim.people.filter(p=>p.look.age<13),carts=sim.people.filter(p=>p.pushchair)
    assert.equal(children.length,2)
    assert.equal(carts.length,2)
    for(const p of children){
      assert.ok(p.guardian.look.age>=18)
      assert.equal(p.look.style,'pack')
      const b=M.bodyPositions(data,p.look.shape)
      assert.ok(Math.abs(Math.max(...b)-1.75)<.01)
      assert.ok(M.joint(b,'eyeL').y<1.63,'child head proportions')
    }
    for(const p of carts)assert.equal(p.look.sex,0)
    for(let i=0;i<180*hz;i++){
      sim.update(1/hz,null)
      for(const p of children)assert.ok(dist(p,p.guardian)<1.4)
      for(const p of carts){
        for(const o of sim.people)if(o!==p)assert.ok(R.cartDistance(p,o.x,o.z)>=.5)
        if(i%5===0)for(const d of [.6,.92,1.22]){
          assert.ok(R.clearance(p.x-Math.sin(p.yaw)*d,p.z-Math.cos(p.yaw)*d,blocks)>=.35)
        }
      }
    }
    assert.ok(carts.every(p=>p.roll>90),'a stroller got stuck')
    sim.evacuate()
    for(let i=0;i<13*hz;i++){
      sim.update(1/hz,null,p=>p.look.age<13)
      for(const p of children)assert.equal(p.gone,p.guardian.gone)
    }
    assert.ok(sim.cleared)
    sim.restore()
    assert.ok(carts.every(p=>!p.gone&&p.roll===0))
    assert.ok(children.every(p=>!p.gone && dist(p,p.guardian)<.8))
  }
})

test('wardrobe choices preserve identity and leave the shared mesh buffers untouched',()=>{
  const looks=R.looks(COUNT)
  assert.equal(new Set(looks.map(l=>l.style)).size,5)
  const l=looks.find(l=>l.style==='diamonds')
  const plain=R.residentMesh(data,L.customize(l,{style:'plain'})).geometry
  const patterned=R.residentMesh(data,l).geometry
  const again=R.residentMesh(data,L.customize(l,{style:'plain'})).geometry
  assert.notDeepEqual(patterned.attributes.uv.array,plain.attributes.uv.array)
  assert.deepEqual(again.attributes.uv.array,plain.attributes.uv.array)
  assert.deepEqual(patterned.attributes.position.array,plain.attributes.position.array)
  for(const g of [plain,patterned,again])g.dispose()
})

test('cart wheels roll with travel, hands reach the grip and the guided tour holds still',()=>{
  const crowd=R.pedestrians({data})
  try{
    for(let i=0;i<100;i++)crowd.update(1/60,{x:500,z:500})
    const indices=crowd.people.flatMap((p,i)=>p.pushchair?[i]:[])
    for(const i of indices){
      const cart=crowd.meshes[i].getObjectByName('Cochecito'),rig=crowd.rigs[i]
      assert.equal(cart.children[0].count,4)
      assert.ok(crowd.people[i].roll>1)
      cart.updateWorldMatrix(true,true)
      for(const arm of rig.limbs){
        const palm=arm.elbow.localToWorld(arm.elbow.position.clone().set(0,-arm.forearm,0))
        cart.worldToLocal(palm)
        assert.ok(Math.abs(palm.x)<.24 && Math.abs(palm.z+.34)<.035 && Math.abs(palm.y-crowd.people[i].look.height*.635)<.035,palm.toArray().join())
      }
    }
    for(let i=0;i<100;i++)crowd.update(1/60,null)
    const positions=indices.map(i=>crowd.people[i].roll)
    for(let i=0;i<60;i++)crowd.update(1/60,null)
    assert.deepEqual(indices.map(i=>crowd.people[i].roll),positions)
  }finally{crowd.dispose()}
})
