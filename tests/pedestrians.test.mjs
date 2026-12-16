import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const R=await server.ssrLoadModule('/src/pedestrians.ts')
const {createTraversal,collisionLayout,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
const {HOMES,flockSimulation}=await server.ssrLoadModule('/src/pigeons.ts')
const {DEFAULT_SPAWNS}=await server.ssrLoadModule('/src/progression/index.ts')
const L=await server.ssrLoadModule('/src/residentLooks.ts')
const {BufferGeometry}=await import('three/webgpu')
await server.close()

const BAYS={Flores:15,Municipal:15,'San Agustín':15}
const {blocks,galleries}=collisionLayout(BAYS,6.8)
const floor=(x,z)=>createTraversal(BAYS,6.8,{x,z}).feet.y
const vendor=DEFAULT_SPAWNS[2]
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
  const sim=R.crowdSimulation()
  const roles=sim.people.reduce((m,p)=>(m[p.role]=(m[p.role]??0)+1,m),{})
  assert.deepEqual(roles,{walk:12,sit:7,pray:1,browse:3})
  for(const p of sim.people.filter(p=>p.role==='sit'||p.role==='pray')){
    if(p.y>.3){
      // Pews: inside a pew bank, off the central aisle and crossing.
      const l=cathedral.local(p)
      assert.equal(p.y,.43);assert.equal(p.seat,.98)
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
  const all=R.looks(23)
  assert.equal(new Set(all.map(l=>[l.top,l.bottom,l.hairStyle,l.legs].join())).size,23)
  for(let i=1;i<all.length;i++)assert.notEqual(all[i].top,all[i-1].top)
  for(const l of all)assert.ok(R.contrast(l.top,l.skin)>=60,'top too close to skin')
  assert.ok(R.crowdSimulation().people.filter(p=>p.y>.3).every(p=>p.look.hairStyle!=='hat'),'hat worn in the nave')
  assert.ok(new Set(all.map(l=>l.hairStyle)).size===4 && new Set(all.map(l=>l.legs)).size===3)
  const heights=all.map(l=>l.height)
  assert.ok(Math.max(...heights)-Math.min(...heights)>.15)
  const crowd=R.pedestrians()
  const distant={x:1000,z:1000}
  for(let i=0;i<60*6;i++)crowd.update(1/60,distant)
  const walkers=crowd.people.filter(p=>p.role==='walk')
  assert.equal(new Set(walkers.map(p=>p.cruise.toFixed(3))).size,walkers.length)
  // Left thigh angle per walker, read from the rendered instances.
  const thigh=crowd.root.children.find(m=>m.name==='thigh').instanceMatrix.array
  const index=crowd.people.map((p,i)=>i).filter(i=>crowd.people[i].role==='walk')
  const angles=index.map(()=>[])
  for(let frame=0;frame<30;frame++){
    crowd.update(1/60,distant)
    index.forEach((i,j)=>angles[j].push(Math.atan2(thigh[32*i+6],thigh[32*i+5]).toFixed(2)))
  }
  assert.ok(angles.every(series=>new Set(series).size>3),'a walker never stepped')
  assert.equal(new Set(angles.map(series=>series.join())).size,walkers.length,'matching stride sequences')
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
    const w=sim.people.filter(p=>p.role==='walk')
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
  assert.equal(sim.evacuate(),23)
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

test('twenty instanced draws, no shadow casting, one hair style each, full disposal',()=>{
  const crowd=R.pedestrians()
  const meshes=crowd.root.children
  const byName=Object.fromEntries(meshes.map(m=>[m.name,m]))
  assert.equal(meshes.length,20)
  for(const m of meshes){assert.equal(m.isInstancedMesh,true);assert.equal(m.castShadow,false)}
  const pairs=['upper','fore','hand','thigh','shin','shoe']
  for(const m of meshes)if(m.name)assert.equal(m.count,pairs.includes(m.name)?46:23,m.name)
  const before=Array.from(byName.torso.instanceMatrix.array)
  crowd.update(1/60,null)
  assert.notDeepEqual(Array.from(byName.torso.instanceMatrix.array),before)
  const scale=(m,i)=>Math.hypot(m.instanceMatrix.array[16*i],m.instanceMatrix.array[16*i+1],m.instanceMatrix.array[16*i+2])
  const shown=(name,i)=>scale(byName[name],i)>0
  crowd.people.forEach((p,i)=>{
    const l=p.look
    // Exactly one hairstyle; hat wearers keep short hair under the brim.
    assert.equal(['long','bun','hat'].filter(n=>shown(n,i)).length,l.hairStyle==='short'?0:1,'hair '+i)
    assert.equal(shown('short',i),l.hairStyle==='short' || l.hairStyle==='hat')
    for(const [name,on] of [['glasses',l.glasses],['moustache',l.moustache],['bag',l.bag],['skirt',l.legs==='skirt'],['belt',l.legs!=='skirt']])
      assert.equal(shown(name,i),on,name+' '+i)
    assert.ok(shown('head',i) && shown('eyes',i))
  })
  crowd.evacuate()
  for(let i=0;i<60*13;i++)crowd.update(1/60,null)
  assert.ok(crowd.cleared)
  assert.ok(Array.from({length:23},(_,i)=>scale(byName.torso,i)).every(s=>s===0),'hidden when gone')
  let disposed=0
  const g=BufferGeometry.prototype.dispose
  BufferGeometry.prototype.dispose=function(){disposed++;return g.call(this)}
  try{crowd.dispose()}finally{BufferGeometry.prototype.dispose=g}
  assert.equal(disposed,20)
})

test('resident parts: shared channels, face on the front, overlapping joints and a triangle budget',()=>{
  const parts=Object.fromEntries(Object.entries(L).filter(([k])=>k.endsWith('Geometry')).map(([k,f])=>[k,L.withColor(f())]))
  let triangles=0
  for(const [name,g] of Object.entries(parts)){
    for(const a of ['position','normal','uv','color'])assert.ok(g.getAttribute(a),name+' lacks '+a)
    const n=g.getAttribute('position').count/(g.index?1:1)
    triangles+=(g.index?g.index.count:n)/3*(['upperArmGeometry','forearmGeometry','handGeometry','thighGeometry','shinGeometry','shoeGeometry'].includes(name)?2:1)
  }
  assert.ok(triangles<16000,'triangles per resident '+triangles)
  const box=g=>{g.computeBoundingBox();return g.boundingBox}
  // Joints overlap: no gap opens at the knee, elbow or wrist.
  assert.ok(box(parts.thighGeometry).min.y<=-.438-.03 && box(parts.shinGeometry).max.y>=.02)
  assert.ok(box(parts.upperArmGeometry).min.y<=-.303-.03 && box(parts.forearmGeometry).max.y>=.03)
  assert.ok(box(parts.handGeometry).max.y>=-.27,'hand meets the wrist')
  // Face uv only where the head faces forward; the back of the head is plain skin.
  const head=parts.headGeometry,p=head.getAttribute('position'),uv=head.getAttribute('uv')
  for(let i=0;i<p.count;i++)if(p.getZ(i)>.02){assert.equal(uv.getX(i),.75);assert.equal(uv.getY(i),.5)}
  assert.ok(Array.from({length:p.count},(_,i)=>uv.getX(i)<.5).some(Boolean),'no face region')
  // Eyes sit on the face, in front of the skull.
  const eyes=box(parts.eyesGeometry)
  assert.ok(eyes.max.z<-L.HEAD.d+.03 && eyes.min.y>L.HEAD.y-.01 && eyes.max.y<L.HEAD.y+.04)
  // Textures are drawn on canvases only in the browser.
  assert.equal(L.skinTexture(),undefined)
})

test('features vary and follow their rules',()=>{
  const all=R.looks(23)
  for(const k of ['glasses','moustache','bag'])assert.ok(all.some(l=>l[k]) && all.some(l=>!l[k]),k)
  assert.equal(new Set(all.map(l=>l.hairStyle)).size,4)
  for(const l of all)if(l.moustache)assert.ok(l.hairStyle!=='long' && l.hairStyle!=='bun' && l.legs!=='skirt')
})

test('main.ts updates residents with the player and camera and listens for evacuation',()=>{
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
  assert.match(main,/residents\.update\(dt,walk\.feet\?\?\(import\.meta\.env\.DEV && /)
  assert.match(main,/addEventListener\('evacuate',\(\)=>residents\.evacuate\(\)\)/)
  assert.match(main,/addEventListener\('residents-return',\(\)=>residents\.restore\(\)\)/)
  assert.match(main,/if\(import\.meta\.env\.DEV\)Object\.assign\(window,\{__residents:residents,__camera:camera\}\)/)
})

test('the guided tour settles residents and then holds every frame; a walking player brings them back to life',()=>{
  const crowd=R.pedestrians()
  const snap=()=>crowd.root.children.map(m=>Array.from(m.instanceMatrix.array).join()).join('|')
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
