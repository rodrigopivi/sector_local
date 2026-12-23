import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {attach,C,R,stage,zones} from '../tasks/evidence/ART_21/street.mjs'

// ART_21: the conversation planner. A bare fixture street isolates each rule,
// then the real crowd plays on San Francisco and Santa Catalina.
const {createConversations,laneAt,TALK}=C
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,`${what}: ${a} and ${b}`)
const reach=(z,p)=>Math.hypot(Math.max(z.x0-p.x,0,p.x-z.x1),Math.max(z.z0-p.z,0,p.z-z.z1))

// A 60 m walk running north with its wall 1.6 m to the west and 3.4 m of paving to the east.
const lane=(total=60,more={})=>({total,maxSide:.4,at:d=>({x:0,z:-Math.max(0,Math.min(total,d)),tx:0,tz:-1}),...more})
const spot={id:'walk',route:'walk',distance:30,offset:1.25}
const street=(over={})=>({routes:{walk:lane()},spots:[spot],clear:x=>Math.max(0,Math.min(x+1.6,3.4-x)),ground:()=>0,zones:[],seats:[],holder:()=>null,...over})
const person=(id,distance,dir,more={})=>{
  const p={id,role:'walk',route:'walk',distance,dir,side:.3,speed:1.2,cruise:1.2,wait:0,pause:0,gone:false,leaving:false,look:{age:35},yaw:dir>0?0:Math.PI,...more}
  if(p.x===undefined)Object.assign(p,laneAt(lane(),distance,dir,p.side))
  return p
}
const child=(id,adult,more={})=>person(id,adult.distance,adult.dir,{x:adult.x+.72,z:adult.z+.06,guardian:adult,look:{age:8},...more})
/** Walk a cast that only knows how to go straight. The planner sees frozen copies. */
function play(cast,{hz=30,time=90,over={},options={},each,player=()=>null}={}){
  const s=street(over),talks=createConversations(s,options),trace=[],released=[],turns=new Map(),dt=1/hz
  for(let i=1;i<=time*hz;i++){
    for(const p of cast)if(p.role==='walk' && !p.guardian && !p.talking && !p.pushchair){
      p.distance=Math.max(2,Math.min(58,p.distance+p.dir*p.speed*dt))
      Object.assign(p,laneAt(s.routes[p.route],p.distance,p.dir,p.side),{yaw:p.dir>0?0:Math.PI})
    }
    for(const p of cast)if(p.guardian && !p.talking)Object.assign(p,{x:p.guardian.x+.72,z:p.guardian.z+.06})
    const copies=new Map(cast.map(p=>[p,{...p}]))
    for(const c of copies.values()){if(c.guardian)c.guardian=copies.get(c.guardian);Object.freeze(c)}
    const out=talks.update(dt,[...copies.values()],player(i/hz))
    for(const q of out.released){
      released.push({...q,time:i/hz})
      const p=cast.find(p=>p.id===q.id)
      Object.assign(p,{x:q.x,z:q.z,yaw:q.yaw,talking:false})
      if(q.distance!==undefined)Object.assign(p,{distance:q.distance,speed:p.cruise})
    }
    for(const [id,q] of out.poses)Object.assign(cast.find(p=>p.id===id),{x:q.x,z:q.z,yaw:q.yaw,speed:q.speed,talking:true})
    for(const g of talks.active)turns.set(g.id,{...g,members:turns.get(g.id)?.members??g.members})
    trace.push({time:i/hz,poses:new Map(out.poses),at:new Map(cast.map(p=>[p.id,{x:p.x,z:p.z,yaw:p.yaw}]))})
    each?.({i,time:i/hz,talks,cast,...out})
  }
  return {talks,trace,released,groups:[...turns.values()],cast}
}
const pair=()=>[person('ana',18,1),person('luis',41,-1)]
const trio=()=>[person('ana',18,1),person('luis',41,-1),person('rosa',20.4,1)]
const phases=(run,id)=>[...new Set(run.trace.map(f=>f.poses.get(id)?.phase).filter(Boolean))]

test('approach, turns, goodbye and cooldown match at 30 and 60 Hz',()=>{
  for(const cast of [pair,trio,()=>{const p=pair();return [...p,child('niña',p[0])]}]){
    const a=play(cast(),{hz:30,time:200}),b=play(cast(),{hz:60,time:200})
    assert.ok(a.groups.length)
    assert.deepEqual(a.groups.map(g=>[g.id,g.turns]),b.groups.map(g=>[g.id,g.turns]))
    a.trace.forEach((f,i)=>{
      const g=b.trace[i*2+1]
      assert.deepEqual([...f.poses.keys()],[...g.poses.keys()],'the same people talk at '+f.time)
      for(const [id,p] of f.poses){
        const q=g.poses.get(id)
        assert.equal(p.phase,q.phase)
        assert.ok(gap(p,q)<1e-3 && Math.abs(wrap(p.yaw-q.yaw))<1e-3 && Math.abs(p.head-q.head)<1e-3,`${id} at ${f.time}`)
        near(p.speaking,q.speaking,1e-3,'speech');near(p.nod,q.nod,1e-3,'nod')
      }
    })
    assert.equal(a.released.length,b.released.length)
    a.released.forEach((q,i)=>{assert.equal(q.id,b.released[i].id);near(q.time,b.released[i].time,1/30+1e-6,'return')})
  }
  // With a passer-by to wait for, the pause itself starts on the nearest frame.
  const late=hz=>play([...pair(),person('paso',5,1,{role:'browse',x:-9})],{hz,time:40,each:({time,cast})=>
    Object.assign(cast[2],time>1.6 && time<5.5?{x:.3,z:-23.5}:{x:-9})})
  const a=late(30),b=late(60)
  assert.ok(a.groups[0].begin>play(pair()).groups[0].begin+.3,'someone waited')
  near(a.groups[0].begin,b.groups[0].begin,1/30,'the first word')
  a.trace.forEach((f,i)=>{for(const [id,p] of f.at)if(id!=='paso')assert.ok(gap(p,b.trace[i*2+1].at.get(id))<.05,`${id} at ${f.time}`)})
})

test('people walk up, face each other, take uneven turns and rejoin their routes',()=>{
  const lengths=[]
  for(let seed=1;seed<=40;seed++)for(const make of [pair,trio]){
    const run=play(make(),{options:{seed},time:75}),g=run.groups[0]
    assert.ok(g,make.name+' '+seed)
    const ids=g.members
    assert.equal(ids.length,make().length)
    for(const id of ids){
      const seen=phases(run,id)
      assert.deepEqual(seen.filter(p=>p!=='wait'),['approach','talk','goodbye','leave'])
      assert.ok(g.turns.some(t=>t.speaker===id),id+' never speaks')
      const own=run.trace.map(f=>f.poses.get(id)).filter(Boolean)
      assert.ok(own.some(q=>q.nod>.8),id+' never reacts')
      // Nobody walks and talks, or nods along to themselves.
      assert.ok(own.every(q=>q.speaking<.01 || q.speed===0 && q.phase!=='leave'))
      assert.ok(own.every(q=>q.phase==='goodbye' || q.speaking<.5 || q.nod<.5))
      assert.ok(own.every(q=>Math.abs(q.head)<=.8))
    }
    for(let k=1;k<g.turns.length;k++)assert.ok(g.turns[k].start>=g.turns[k-1].end+.14,'talking over each other')
    lengths.push(...g.turns.map(t=>t.end-t.start))
    let last=new Map()
    for(const f of run.trace){
      for(const [id,p] of f.poses)for(const [other,q] of f.poses)if(id<other)assert.ok(gap(p,q)>=.49,`${id} and ${other} ${gap(p,q)}`)
      const talking=[...f.poses].filter(([,q])=>q.phase==='talk')
      if(talking.length===ids.length)for(const [id,p] of talking){
        const others=talking.filter(([o])=>o!==id).map(([,q])=>q)
        for(const q of others)assert.ok(gap(p,q)>.9 && gap(p,q)<1.35,'spacing '+gap(p,q))
        const x=others.reduce((n,q)=>n+q.x,0)/others.length,z=others.reduce((n,q)=>n+q.z,0)/others.length
        assert.ok(Math.abs(wrap(Math.atan2(p.x-x,p.z-z)-p.yaw))<.5,'facing')
        // Both lanes stay open beside the group.
        assert.ok(p.x>=.4+TALK.pass)
      }
      // No teleporting or spinning, including the first and last frames.
      for(const [id,p] of f.at){
        const q=last.get(id)
        if(q)assert.ok(gap(p,q)<=1.3/30 && Math.abs(wrap(p.yaw-q.yaw))<=3/30,`${id} jumps ${gap(p,q)} at ${f.time}`)
      }
      last=f.at
    }
    for(const q of run.released){
      const p=run.cast.find(p=>p.id===q.id)
      assert.equal(q.reason,'finished')
      assert.ok(gap(q,laneAt(lane(),q.distance,p.dir,p.side))<1e-9)
      assert.ok(q.speed>.6)
      assert.equal(p.dir,make().find(o=>o.id===p.id).dir)
    }
    assert.notEqual(run.released[0].time,run.released[1].time,'leaving in step')
  }
  lengths.sort((a,b)=>a-b)
  assert.ok(lengths[0]<1.2 && lengths.at(-1)>5.5,'turns are uneven')
})

test('the same seed repeats, another seed differs, and order in the list does not matter',()=>{
  const story=(cast,seed)=>JSON.stringify(play(cast,{options:{seed}}).groups.map(g=>[g.turns,g.begin]))
  assert.equal(story(trio(),5),story(trio(),5))
  assert.equal(story(trio(),5),story(trio().reverse(),5))
  assert.notEqual(story(trio(),5),story(trio(),6))
})

test('nobody stops again during the cooldown',()=>{
  // The two turn round and meet at the spot again and again.
  const turnBack=({cast})=>{for(const p of cast)if(!p.talking && (p.distance>43 && p.dir>0 || p.distance<17 && p.dir<0))p.dir*=-1}
  const run=play(pair(),{time:900,each:turnBack}),ends=run.groups.map(g=>Math.max(...run.released.filter(q=>q.time>g.start).slice(0,2).map(q=>q.time)))
  assert.ok(run.groups.length>=3,'they meet again')
  run.groups.slice(1).forEach((g,i)=>assert.ok(g.start-ends[i]>=TALK.cooldown[0]-1/30,`${g.start-ends[i]} s`))
})

test('an adult stays with the child and only adults take turns',()=>{
  for(let seed=1;seed<=20;seed++){
    const cast=pair(),kid=child('niña',cast[0]),run=play([...cast,kid],{options:{seed}})
    assert.ok(run.groups.length)
    assert.ok(run.groups[0].members.includes('niña'))
    assert.ok(run.groups[0].turns.every(t=>t.speaker!=='niña'))
    for(const f of run.trace)near(gap(f.at.get('niña'),f.at.get('ana')),.7,.06,'distance to the adult')
    const [adult,small]=['ana','niña'].map(id=>run.released.find(q=>q.id===id))
    assert.equal(adult.time,small.time)
    assert.equal(small.distance,undefined)
  }
  // A child who has fallen behind means the adult waits for them, not for a chat.
  const cast=pair()
  assert.equal(play([...cast,child('niña',cast[0],{talking:true,z:cast[0].z+3})],{time:20}).groups.length,0)
})

test('sitters, shoppers, prams and anyone waiting or leaving are left alone',()=>{
  for(const more of [{role:'sit'},{role:'browse'},{role:'pray'},{rest:{spot:1,phase:2}},{pushchair:1},{pause:2},{wait:1},{leaving:true},{gone:true},{speed:0}]){
    const run=play([person('ana',18,1),person('luis',41,-1,more)],{time:30})
    assert.equal(run.groups.length,0,JSON.stringify(more))
  }
})

test('occupied benches, crossings, doorways, narrow paths, kerbs and obstacles are refused',()=>{
  const why=(over,s=spot)=>createConversations(street(over)).refusal(s)
  assert.equal(why({}),null)
  const at={x:1.25,z:-30},box=(kind,x,z)=>[{kind,x0:x-1,x1:x+1,z0:z-1,z1:z+1}]
  assert.equal(why({zones:box('crossing',at.x,at.z-1.9)}),'crossing')
  assert.equal(why({zones:box('threshold',at.x+1.2,at.z)}),'threshold')
  assert.equal(why({routes:{walk:lane(60,{crossing:'moral'})}}),'crossing')
  assert.equal(why({routes:{walk:lane(60,{seat:2})}}),'route')
  assert.equal(why({},{...spot,distance:58}),'route')
  // A walk too thin to pass the group, and one crossed by another route.
  assert.equal(why({},{...spot,offset:1.1}),'narrow')
  assert.equal(why({clear:x=>Math.max(0,Math.min(x+.6,3.4-x))}),'narrow')
  assert.equal(why({routes:{walk:lane(),other:{...lane(),at:d=>({x:2.3,z:-d,tx:0,tz:-1})}}}),'narrow')
  assert.equal(why({clear:(x,z)=>Math.hypot(x-1.3,z+30.5)}),'obstacle')
  assert.equal(why({ground:x=>x>1 ? -.1:0}),'level')
  // A bench counts only while someone holds it, checked at the moment of asking.
  let holder=null
  const seats=[{id:'street.4',x:2.2,z:-30}],talks=createConversations(street({seats,holder:id=>id==='street.4'?holder:null}))
  assert.equal(talks.refusal(spot),null)
  holder='crowd'
  assert.equal(talks.refusal(spot),'seat')
  assert.equal(play(pair(),{over:{seats,holder:()=>'crowd'},time:30}).groups.length,0)
  // No approach may cut across a carriageway either.
  assert.equal(play(pair(),{over:{zones:box('crossing',0,-25)},time:4}).groups.length,0)
})

test('evacuation frees everyone at once, and restore replays from the start',()=>{
  const seen=new Set(),reference=play(pair(),{time:60})
  for(const stop of [2,8,10.5,25,...reference.released.map(q=>q.time-1)]){
    const talks=createConversations(street()),cast=pair(),state=[]
    const run=()=>{
      const people=pair(),log=[]
      for(let i=1;i<=30*stop;i++){
        for(const p of people)if(!p.talking){p.distance+=p.dir*p.speed/30;Object.assign(p,laneAt(lane(),p.distance,p.dir,p.side))}
        const {poses}=talks.update(1/30,people)
        for(const [id,q] of poses)Object.assign(people.find(p=>p.id===id),{x:q.x,z:q.z,speed:q.speed,talking:true})
        log.push(JSON.stringify([...poses]))
      }
      state.push(...new Set([...talks.update(0,people).poses.values()].map(q=>q.phase)))
      return {people,log}
    }
    const {people,log}=run(),out=talks.evacuate()
    state.forEach(p=>seen.add(p))
    assert.equal(new Set(out.map(q=>q.id)).size,out.length)
    for(const q of out){
      assert.equal(q.reason,'evacuated')
      const p=people.find(p=>p.id===q.id)
      assert.ok(gap(p,q)<1e-9 && q.distance>=0 && q.distance<=60)
      assert.ok(gap(q,lane().at(q.distance))<3)
    }
    assert.deepEqual(talks.active,[])
    assert.deepEqual(talks.evacuate(),[],'only released once')
    // Nothing starts while the street empties.
    for(let i=0;i<120;i++)assert.equal(talks.update(1/30,cast).poses.size,0)
    talks.restore()
    assert.deepEqual(run().log,log,'a restored street has no memory of the last')
  }
  assert.ok(seen.has('approach') && seen.has('talk') && seen.has('leave'),[...seen].join())
})

test('the player breaks up a group by stepping in, and a blocked walker is given back',()=>{
  const stepIn=play(pair(),{time:40,player:t=>t>15?{x:1.25,z:-30}:{x:-1,z:0}})
  assert.deepEqual(stepIn.released.map(q=>q.reason),['player','player'])
  assert.ok(stepIn.released[0].time<15.1)
  // Someone standing in the way after the plan is made.
  const cast=[...pair(),person('muro',5,1,{role:'browse',x:-9})]
  const blocked=play(cast,{time:40,each:({time,cast})=>{if(time>1.6)Object.assign(cast[2],{x:.3,z:-23.5,speed:0})}})
  assert.ok(blocked.released.every(q=>q.reason==='blocked') && blocked.released.length===2,JSON.stringify(blocked.released))
  for(const f of blocked.trace)if(f.time>1.7)assert.ok(gap(f.at.get('ana'),f.at.get('muro'))>.45 || !f.poses.has('ana'))
})

test('the module is unused, imports nothing and never touches the page, clock or global randomness',()=>{
  const source=readFileSync(new URL('../src/life/conversations.ts',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g,'')
  assert.doesNotMatch(source,/\bimport\b|Math\.random|\bDate\b|performance|document|window|requestAnimationFrame|setTimeout/)
  const src=new URL('../src/',import.meta.url),users=readdirSync(src,{recursive:true}).filter(f=>f.endsWith('.ts') && f!=='life/conversations.ts' && /life\/conversations/.test(readFileSync(new URL(f,src),'utf8')))
  // ART_22 wires it into the crowd and nowhere else.
  assert.ok(users.every(f=>f==='pedestrians.ts'),users.join())
})

test('three single walkers meet on the San Francisco cobbles and go their own ways',()=>{
  const sim=R.crowdSimulation({west:true})
  const cast=stage(sim,'sf-centre-2',[[36,1],[58,-1],[38.6,1]]),run=attach(sim),done=[]
  for(let i=0;i<30*90 && done.length<3;i++)done.push(...run.step(1/30).released.filter(q=>cast.some(p=>p.id===q.id)))
  assert.deepEqual(done.map(q=>q.reason),['finished','finished','finished'])
  assert.deepEqual(cast.map(p=>[p.route,p.dir]),[['sf-centre-2',1],['sf-centre-2',-1],['sf-centre-2',1]])
})

test('the real crowd talks on both streets without colliding, crossing or losing anyone',()=>{
  const native=Math.random
  Math.random=()=>{throw Error('global randomness')}
  try{
    const sim=R.crowdSimulation({west:true}),run=attach(sim,{limit:3}),{people}=sim
    const fixed=people.filter(p=>p.role!=='walk').map(p=>[p,p.x,p.z,p.yaw,p.role]),where=new Set(),done=new Map(),held=()=>run.street.seats.map(s=>sim.places.holder(s.id))
    const before=held(),start=people.map(p=>[p.x,p.z])
    let last=people.map(p=>({x:p.x,z:p.z}))
    const go=(minutes,check=true)=>{for(let i=0;i<minutes*1800;i++){
      const routes=new Map(people.map(p=>[p.id,p.rest?.spot===-1?[p.route,p.dir]:null]))
      const {poses,released}=run.step(1/30)
      if(!check)continue
      for(const g of run.talks.active)where.add(g.spot.slice(0,2))
      for(const q of released){
        done.set(q.id,q.reason)
        const p=run.byId.get(q.id)
        assert.deepEqual([p.route,p.dir],routes.get(p.id),'the original route and direction')
      }
      people.forEach((p,k)=>{
        if(poses.has(p.id)){
          assert.ok(gap(p,last[k])<.08,p.id+' jumps')
          assert.ok(R.clearance(p.x,p.z,sim.blocks)>=.3,p.id+' in a wall')
          assert.ok(!zones.some(z=>z.kind==='crossing' && reach(z,p)===0),p.id+' on a carriageway')
          if(p.guardian)assert.ok(gap(p,p.guardian)<1.16)
          for(const o of people)if(o!==p && !o.gone)assert.ok(gap(o,p)>.4,`${p.id} and ${o.id} ${gap(o,p)}`)
        }
        last[k]={x:p.x,z:p.z}
      })
    }}
    go(5)
    assert.ok(where.has('sf') && where.has('ca'),'both streets: '+[...where])
    assert.ok([...done.values()].filter(r=>r==='finished').length>=8)
    for(const [p,x,z,yaw,role] of fixed)assert.deepEqual([p.x,p.z,p.yaw,p.role],[x,z,yaw,role],'sitters and shoppers keep their places')
    while(!run.talks.active.length)go(1/60)
    run.evacuate()
    assert.ok(people.every(p=>p.rest?.spot!==-1))
    for(let i=0;i<450 && !sim.cleared;i++)run.step(.1)
    assert.ok(sim.cleared,'everyone gets away')
    run.restore()
    assert.deepEqual(run.talks.active,[])
    assert.deepEqual(held(),before,'no stale reservation')
    assert.deepEqual(people.map(p=>[p.x,p.z]),start)
    done.clear();last=people.map(p=>({x:p.x,z:p.z}))
    go(2)
    assert.ok(done.size>1,'and they talk again')
  }finally{Math.random=native}
})
