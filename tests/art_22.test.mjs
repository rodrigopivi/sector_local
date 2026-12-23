import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

// ART_22: the ART_21 planner in the real crowd, and the bodies that act it out.
const options={server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'}
const vite=await createServer(options)
const P=await vite.ssrLoadModule('/src/pedestrians.ts'),M=await vite.ssrLoadModule('/src/residents/model.ts')
const G=await vite.ssrLoadModule('/src/life/gestures.ts'),{Vector3,Matrix4}=await vite.ssrLoadModule('three/webgpu')
const {districtNavigation}=await vite.ssrLoadModule('/src/sanFrancisco/route.ts')
await vite.close()
const bin=readFileSync(new URL('../src/residents/residents.bin',import.meta.url))
const data=M.parse(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))
const town={west:true,market:true},dt=1/30,far={x:1e4,z:1e4}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const TRIO=[42,43,54],trio=sim=>sim.talking.find(g=>g.members.includes('resident.42'))
const state=c=>JSON.stringify(c.rigs.map(r=>r.bones.map(b=>[...b.position,...b.quaternion].map(v=>+v.toFixed(5)))))

test('the plaza, sitters and shoppers are exactly as before, and only two people start elsewhere',()=>{
  const before=P.crowdSimulation(town),now=P.crowdSimulation({...town,talk:true})
  const moved=before.people.flatMap((p,i)=>gap(p,now.people[i])>1e-9?[i]:[])
  // The third already started on these cobbles.
  assert.deepEqual(moved,[42,43])
  before.people.forEach((p,i)=>assert.deepEqual(p.look,now.people[i].look))
  for(let i=0;i<30*180;i++){before.update(dt,null);now.update(dt,null)}
  assert.ok(now.talking.length)
  before.people.forEach((p,i)=>{
    const q=now.people[i],at=o=>[o.x,o.y,o.z,o.yaw]
    if(!p.district)assert.deepEqual([...at(p),p.head,p.speed],[...at(q),q.head,q.speed],'plaza '+i)
    else if(p.role!=='walk')assert.deepEqual(at(p),at(q),p.role+' '+i)
  })
})

test('the staged trio talks until it has been seen, then everyone resumes their route past open lanes',()=>{
  const sim=P.crowdSimulation({...town,talk:true}),{people}=sim
  let i=0
  const lanes=new Map(people.map(p=>[p,null])),past={1:0,'-1':0},still=new Map()
  const run=(seconds,player,each)=>{for(const end=i+30*seconds;i<end;i++){sim.update(dt,player);if(each?.()===false)return}}
  const g=(run(12,far),trio(sim)),spot=people[42]
  assert.deepEqual(g.members,TRIO.map(i=>'resident.'+i))
  const keep=TRIO.map(i=>[people[i].route,people[i].dir])
  run(240,far,()=>{
    for(const p of people)if(p.role==='walk' && !p.talk && !p.gone && p.district){
      const side=Math.sign(p.z-spot.z)
      if(Math.abs(p.x-spot.x)<9 && lanes.get(p) && side!==lanes.get(p))past[side]++
      lanes.set(p,side)
      const near=gap(p,spot)<4 && p.speed<.02 && p.pause<=0 && p.wait<=0
      still.set(p,near?(still.get(p)??0)+dt:0)
      assert.ok(still.get(p)<8,p.id+' held up beside the trio')
      for(const k of TRIO)assert.ok(gap(p,people[k])>.45,p.id+' '+gap(p,people[k]))
    }
  })
  assert.ok(past[1]>1 && past['-1']>1,'people pass both ways '+JSON.stringify(past))
  assert.ok(TRIO.every(i=>people[i].talk?.phase==='talk'),'still talking after four minutes')
  const watcher={x:spot.x-8,z:spot.z},left=new Map()
  run(90,watcher,()=>{for(const [k,id] of TRIO.entries())if(!people[id].talk && !left.has(id)){
    left.set(id,i*dt)
    assert.deepEqual([people[id].route,people[id].dir],keep[k])
    assert.ok(people[id].speed>.5,'walks on')
  }})
  assert.equal(left.size,3)
  assert.equal(new Set(left.values()).size,3,'not in step')
})

test('talkers stand on fixed shoes, meet eyes, and keep their hands out of their clothes',()=>{
  const c=P.pedestrians({...town,data}),v=()=>new Vector3(),last=new Map(),parts=new Map()
  /** Vertices of the body and of each hand. */
  const part=i=>{
    if(parts.has(i))return parts.get(i)
    const mesh=c.meshes[i],rig=c.rigs[i],a=mesh.geometry.attributes,arms=rig.limbs.map(l=>[l.arm,l.elbow].map(b=>rig.bones.indexOf(b))),t=v(),body=[],hands=[[],[]]
    for(let k=0;k<a.position.count;k++){
      const w=[0,0];let all=0,arm=0
      for(let q=0;q<4;q++){const x=a.skinWeight.array[k*4+q],b=a.skinIndex.array[k*4+q];all+=x;arms.forEach((l,j)=>{if(l.includes(b))arm+=x;if(l[1]===b)w[j]+=x})}
      if(arm<.02*all)body.push(k)
      else w.forEach((x,j)=>{if(x>.9*all && t.fromBufferAttribute(a.position,k).applyMatrix4(mesh.skeleton.boneInverses[arms[j][1]]).y<-(rig.limbs[j].forearm-.064))hands[j].push(k)})
    }
    parts.set(i,{body,hands})
    return parts.get(i)
  }
  let shoes=0,planted=0,looks=0,met=0,asleep=0,frames=0
  const used=new Set(),both=[]
  for(let f=0;f<30*75;f++){
    c.update(dt,far)
    c.people.forEach((p,i)=>{
      if(!p.talk || p.speed>.03 || p.talk.phase==='leave'){last.delete(i);return}
      const rig=c.rigs[i],k=p.look.height/1.75,feet=rig.limbs.map(l=>l.foot.getWorldPosition(v())),was=last.get(i)
      last.set(i,feet)
      if(was){
        const moves=feet.map((a,j)=>gap(a,was[j])),lifts=feet.map((a,j)=>a.y-was[j].y)
        shoes++
        if(moves.every(m=>m<5e-4))planted++
        assert.ok(Math.min(...moves)<.016,`${p.id} slides on both shoes ${moves}`)
        assert.ok(lifts.every(l=>Math.abs(l)<.03))
      }
      if(p.talk.phase!=='talk')return
      frames++
      const speaker=c.people.find(o=>o!==p && o.talk?.turns===p.talk.turns && o.talk.speaking>.9)
      if(speaker && p.talk.speaking<.1){
        const face=new Vector3(0,0,-1).applyQuaternion(rig.head.getWorldQuaternion(rig.head.quaternion.clone()))
        looks++
        if(Math.abs(wrap(Math.atan2(-face.x,-face.z)-Math.atan2(p.x-speaker.x,p.z-speaker.z)))<.22)met++
      }
      const bends=rig.limbs.map(l=>2*Math.acos(Math.min(1,Math.abs(l.elbow.quaternion.w))))
      if(p.talk.speaking>.9){bends.forEach((b,j)=>{if(b>.8)used.add(p.id+j)});both.push(Math.abs(bends[0]-bends[1]))}
      if(p.talk.speaking<.01 && Math.max(...bends)<.7)asleep++
      if(f%15)return
      // Front and back of the body in small cells of chest space.
      const {body,hands}=part(i),back=new Matrix4().copy(rig.chest.matrixWorld).invert(),mesh=c.meshes[i],cells=new Map(),t=v()
      const at=q=>mesh.getVertexPosition(q,t).applyMatrix4(mesh.matrixWorld).applyMatrix4(back),cell=()=>Math.round(t.x/.03)*4096+Math.round(t.y/.03)
      for(const q of body){at(q);const r=cells.get(cell());if(r){r[0]=Math.min(r[0],t.z);r[1]=Math.max(r[1],t.z)}else cells.set(cell(),[t.z,t.z])}
      for(const h of hands)for(const q of h){at(q);const r=cells.get(cell());if(r)assert.ok(Math.min(t.z-r[0],r[1]-t.z)*k<.032,`${p.id} hand ${Math.min(t.z-r[0],r[1]-t.z)*k} inside at ${f*dt}`)}
    })
  }
  assert.ok(planted/shoes>.9,'planted '+planted/shoes)
  assert.ok(met/looks>.72 && met/looks<1,'eyes on the speaker '+met/looks)
  assert.ok(used.size>=8,'several people use their hands '+[...used])
  assert.ok(asleep/frames>.2,'and rest them')
  assert.ok(both.filter(d=>d>.25).length/both.length>.5,'the two arms differ while speaking')
  c.dispose()
})

test('the tour stops a conversation with hands down, and it goes on afterwards',()=>{
  const c=P.pedestrians({...town,data}),mine=()=>TRIO.map(i=>c.people[i])
  const raised=()=>Math.max(...TRIO.flatMap(i=>c.rigs[i].limbs.map(l=>2*Math.acos(Math.min(1,Math.abs(l.elbow.quaternion.w))))))
  for(let f=0;f<30*60 && !(f>400 && raised()>1.1);f++)c.update(dt,far)
  assert.ok(raised()>1.1)
  const clock=()=>mine()[0].talk.clock,at=mine().map(p=>[p.x,p.z])
  for(let f=0;f<75;f++)c.update(dt,null)
  const held=state(c),time=clock()
  assert.ok(raised()<.75,'hands settle '+raised())
  for(let f=0;f<60;f++)assert.equal(c.update(dt,null),false)
  assert.equal(state(c),held)
  assert.equal(clock(),time)
  let up=0
  for(let f=0;f<30*20;f++){c.update(dt,far);up=Math.max(up,raised())}
  assert.ok(up>1 && clock()>time+15)
  assert.deepEqual(mine().map(p=>[p.x,p.z]),at)
  c.dispose()
  // A tour from the start forms no groups, so its views are the ones it had.
  const sim=P.crowdSimulation({...town,talk:true})
  for(let f=0;f<120;f++)sim.update(dt,null,undefined,true)
  assert.equal(sim.talking.length,0)
})

test('evacuation and return in the middle of a gesture, and a player who steps in',()=>{
  const c=P.pedestrians({...town,data}),elbow=()=>Math.max(...TRIO.flatMap(i=>c.rigs[i].limbs.map(l=>2*Math.acos(Math.min(1,Math.abs(l.elbow.quaternion.w))))))
  // A restored crowd starts its strides afresh, so compare with a restored one.
  c.restore()
  const start=c.people.map(p=>[p.x,p.z,p.yaw,p.route,p.dir]),first=state(c)
  const until=()=>{for(let f=0;f<30*60 && !(f>400 && elbow()>1.1);f++)c.update(dt,far)}
  // Beside the body: someone too close to the player is moved aside at once, as before.
  const calm=(n,player)=>{let last;for(let f=0;f<n;f++){
    c.update(dt,player)
    const hands=TRIO.flatMap(i=>c.rigs[i].limbs.map(l=>l.elbow.localToWorld(new Vector3(0,-l.forearm,0)).sub(c.rigs[i].root.position)))
    last?.forEach((h,k)=>assert.ok(h.distanceTo(hands[k])<.14,'a hand jumps '+h.distanceTo(hands[k])))
    last=hands
  }}
  until()
  const q=c.people[42]
  calm(45,{x:q.x+.3,z:q.z+.3})
  assert.ok(TRIO.every(i=>!c.people[i].talk),'the group breaks up')
  c.restore()
  assert.equal(state(c),first)
  until()
  c.evacuate()
  assert.ok(c.people.every(p=>!p.talk && p.leaving))
  calm(60,far)
  for(let f=0;f<450 && !c.cleared;f++)c.update(.1,far)
  assert.ok(c.cleared)
  assert.equal(c.talking.length,0)
  c.restore()
  assert.deepEqual(c.people.map(p=>[p.x,p.z,p.yaw,p.route,p.dir]),start)
  assert.equal(state(c),first)
  for(let f=0;f<30*12;f++)c.update(dt,far)
  assert.ok(trio(c),'the trio meets again')
  c.dispose()
})

test('body language follows only the clock, and is smaller with reduced motion',()=>{
  const turns=[{speaker:'a',start:0,end:6},{speaker:'b',start:6.4,end:9},{speaker:'a',start:9.5,end:14}]
  const pose=(clock,more)=>({phase:'talk',speaking:0,nod:0,time:clock+8,clock,turns,...more})
  let full=0,low=0,last
  for(let t=0;t<14;t+=1/60){
    const a=G.posture('a',pose(t)),b=G.posture('a',pose(t),{low:true})
    assert.deepEqual(a,G.posture('a',pose(t)))
    a.arms.forEach((arm,j)=>arm.forEach((v,k)=>{if(last)assert.ok(Math.abs(v-last.arms[j][k])<.1,`arm ${j} joint ${k} snaps at ${t}`)}))
    full=Math.max(full,...a.arms.map(x=>x[3]));low=Math.max(low,...b.arms.map(x=>x[3]))
    last=a
  }
  assert.ok(full>1.1 && low<.85,`${full} ${low}`)
})

test('spots keep off doors, and Santa Catalina offers its kerb side only',()=>{
  const sim=P.crowdSimulation(town),spots=P.talkSpots(sim.routes),zones=P.quietZones()
  assert.ok(districtNavigation().doorways.length>20)
  assert.ok(zones.filter(z=>z.kind==='threshold').length>=districtNavigation().doorways.length)
  for(const s of spots)if(/^(catalina|convent)/.test(s.route)){
    const r=sim.routes[s.route],q=r.at(s.distance),side=o=>P.clearance(q.x-q.tz*o,q.z+q.tx*o,sim.blocks)
    // The road is open. The house wall is not.
    assert.ok(side(Math.sign(s.offset)*1.6)>side(-Math.sign(s.offset)*1.6),s.id)
  }
  assert.ok(spots.every(s=>/^(sf-(left|right|centre)-\d|park-|catalina-|convent-wall)/.test(s.route)))
})

test('the residents of Jerusalén, General Morán, Puente Grau and La Marina are never asked, with the street open or closed',async()=>{
  // They are appended, and the street is part of the ordinary game (CORE_33).
  const open=P.crowdSimulation({...town,talk:true}),guests=open.people.slice(130)
  assert.equal(guests.length,122)
  assert.ok(guests.every(p=>p.quiet && /^(jerusalen|moran|grau|chili|bolivar)/.test(p.route)) && open.people.slice(0,130).every(p=>!p.quiet))
  let walked=0
  for(let f=0;f<30*240;f++){
    const last=guests.map(p=>[p.x,p.z])
    open.update(dt,far)
    guests.forEach((p,i)=>{assert.equal(p.talk,undefined);walked+=Math.hypot(p.x-last[i][0],p.z-last[i][1])})
  }
  assert.ok(walked/10>120,'they keep walking '+walked/10)
  assert.ok(trio(open))
  globalThis.location={search:'?play&jerusalen=off&moran=off&grau=off'}
  const server=await createServer(options)
  let Q
  try{Q=await server.ssrLoadModule('/src/pedestrians.ts')}finally{delete globalThis.location;await server.close()}
  const closed=Q.crowdSimulation({...town,talk:true})
  assert.equal(closed.people.length,130)
  for(let f=0;f<30*12;f++)closed.update(dt,far)
  assert.deepEqual(trio(closed).members,trio(open).members)
})
