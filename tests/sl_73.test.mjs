import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=f=>server.ssrLoadModule('/src/'+f)
const S=await load('cities/arequipa/siege/rules.ts'),{shootout}=await load('cities/arequipa/ambush/rules.ts'),{createNavigation}=await load('residents/navigation.ts'),{createTraversal}=await load('traversal.ts')
const {portalDimensions:d,frontage}=await load('portalStairs.ts'),{clearance}=await load('pedestrians.ts')
await server.close()
const {TOP,arena,arrived,balconies,bounds,clear,gate,ground,head,levels,marksmen,paving,props,roofWay,screens,solid,stair,tono}=S
const edge=frontage('San Agustín'),on=(x,z)=>({...edge.world(x,z),y:TOP}),seeded=n=>()=>(n=(n*16807)%2147483647)/2147483647
const solids=solid(),wall=screens(),nav=createNavigation({ground:paving,clear:(x,z)=>clearance(x,z,solids),bounds},{climb:.2})
/** Places from which the player shoots and hides: behind the two tanks near the edge. */
const near=on(5.2,-2.3),spots=[on(5.2,-2.6),on(13,-2.4),on(3.9,-4.9),on(14.4,-4.7)]

function climb(){
  const walk=createTraversal(d.bays,d.floor,{x:0,z:35})
  walk.setObstacles([...props])
  const to=(x,z)=>{for(let i=0;i<2500;i++){const u=x-walk.feet.x,v=z-walk.feet.z,l=Math.hypot(u,v);if(l<.3)return;walk.step(1/60,u/l,v/l,true)}assert.fail('stuck '+JSON.stringify(walk.feet))}
  const {x,lane,back}=stair
  for(const p of [[x-lane,-1],[x-lane,-5.4],[x-lane,-12],[x-lane,back-1.2],[x+lane,back-1.2],[x+lane,-12],[x+lane,-5.5],[x+lane,-4]].map(q=>edge.world(...q)))to(p.x,p.z)
  return {walk,to}
}
test('the tanks stand on the roof only, and the player can walk among them and look over the edge (SL_73)',()=>{
  const {walk,to}=climb()
  assert.ok(arrived(walk.feet));assert.ok(Math.abs(walk.feet.y-TOP)<.02)
  assert.equal(walk.blocks.filter(b=>props.includes(b)).length,props.length)
  to(roofWay.post.x,roofWay.post.z)
  const below=createTraversal(d.bays,d.floor,{x:0,z:35});below.setObstacles([...props]);assert.equal(below.blocks.filter(b=>props.includes(b)).length,0)
  walk.setObstacles([...props,gate]);assert.ok(walk.blocks.includes(gate));walk.setObstacles([]);assert.ok(!walk.blocks.includes(gate))
})
test('from the stairs there is a way to every tank, and every balcony is seen from the edge (SL_73)',()=>{
  for(const p of props){let ok=false;for(const [x,z] of [[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]]){const s=nav.search(head,{x:p.x+x,z:p.z+z});let w;while((w=s.advance(2000))===undefined);ok||=!!w?.length}assert.ok(ok,JSON.stringify(edge.local(p)))}
  const open=balconies.map(b=>[-4,0,3,8,11,15].filter(x=>{const p=on(x,-.95);return clear({...p,y:TOP+1.55},{...b.at,y:b.at.y+1.2},wall)}).length)
  assert.equal(balconies.length,8);assert.ok(open.every(n=>n>=4),open.join())
  // A tank hides whoever stands behind it, and so does a step back from the edge.
  for(const b of balconies){const eye={...b.at,y:b.at.y+1.42},back=on(5,-14);assert.ok(!clear(eye,{...back,y:TOP+1.2},wall),'far from the edge '+b.id)}
})

/** `skill` seconds between two shots, `react` seconds to see a glint, `hide` goes out of sight of a glint. */
function play(level,seed,{skill=1,react=.6,hide=true,shoots=true,limit=260}={}){
  const f=shootout(level,ground,solids,nav,seeded(seed),arena(level)),random=seeded(seed+3),p={...near},rule=levels[level];let marks,part=0,time=0,next=1,said=0,scoped=2
  f.allow(rule.stairs[0].length)
  const go=to=>{const l=Math.hypot(to.x-p.x,to.z-p.z),s=Math.min(l,4.2/30);if(l>.02){p.x+=(to.x-p.x)/l*s;p.z+=(to.z-p.z)/l*s}
    // Round a tank, not through it.
    for(const b of props){const x=p.x-b.x,z=p.z-b.z,d=Math.hypot(x,z);if(d<.95){const k=.95/(d||1);p.x=b.x+x*k+z*.12;p.z=b.z+z*k-x*.12}}}
  const eye=()=>({x:p.x,y:TOP+1.5,z:p.z})
  while(time<limit&&!f.over){
    const foes=f.people.filter(g=>g.mood!=='down'),danger=marks?.people.filter(m=>m.mood==='aim').sort((a,b)=>b.glint-a.glint)[0]
    if(hide&&danger&&danger.clock<rule.warn-react-1.2){const away=spots.concat(on(9,-5)).filter(s=>!clear({...danger.at,y:danger.at.y+1.42},{...s,y:TOP+1.2},wall)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(away)go(away)}
    else if(hide&&foes.length){const n=foes.sort((a,b)=>Math.hypot(a.at.x-p.x,a.at.z-p.z)-Math.hypot(b.at.x-p.x,b.at.z-p.z))[0];const away=spots.slice(0,2).filter(s=>!clear({...n.at,y:TOP+1.42},{...s,y:TOP+1.2},solids))[0];if(away&&f.loaded<1)go(away)}
    else if(marks)go(on(5,-.95))
    if(shoots&&(next-=1/30)<=0){
      const g=foes.find(g=>g.at.y>TOP-.2&&clear(eye(),{...g.at,y:g.at.y+1.1},solids)),o=()=>(random()-.5)*.5
      if(g){next=skill;f.shoot(eye(),{x:g.at.x+o()-p.x,y:g.at.y+1.1+o()-TOP-1.5,z:g.at.z+o()-p.z},eye())}
      else if(marks&&!foes.length){const m=marks.people.find(m=>m.mood==='aim'||m.mood==='after'),e=eye();if(m&&m.glint>.5&&(scoped-=.5)<0){next=scoped=skill*1.6;const x=m.at.x-e.x,y=m.at.y+1-e.y,z=m.at.z-e.z,l=Math.hypot(x,y,z);const q=()=>(random()-.5)*.012;marks.shoot(e,{x:x/l+q(),y:y/l+q(),z:z/l+q()},.1)}else next=.2}
    }
    f.step(1/30,p);for(const e of marks?.step(1/30,p)??[])if(e.kind==='shot'&&e.hit)f.wound(marks.hurt)
    if(!foes.length&&f.left===0&&!marks?.left){part++;if(part===3)return {end:'won',time,health:f.health,part};if(part>=1)marks=marksmen(level,rule.marks[part-1],wall,random);if(part===2)f.allow(99)}
    time+=1/30
  }
  return {end:f.over??'stuck',time,health:f.health,part}
}
const share=(level,o,n=10)=>{const r=Array.from({length:n},(_,i)=>play(level,i*97+5,o));return {won:r.filter(q=>q.end==='won').length/n,stuck:r.filter(q=>q.end==='stuck').length,time:r.reduce((s,q)=>s+q.time,0)/n,parts:r.map(q=>q.part+(q.end==='won'?'w':'')).join()}}
test('who takes cover and answers stands through the three parts, and who waits in the open does not (SL_73)',()=>{
  const got={easy:share('easy',{skill:1.4,react:1}),normal:share('normal',{skill:1}),hard:share('hard',{skill:.8,react:.4}),slow:share('hard',{skill:2,hide:false})}
  if(process.env.SHOW)console.log(got)
  for(const level of ['easy','normal','hard'])for(const seed of [3,4])assert.equal(play(level,seed,{hide:false,shoots:false}).end,'lost',level)
  assert.ok(got.easy.won>=.8);assert.ok(got.normal.won>=.6);assert.ok(got.hard.won>=.3);assert.ok(got.slow.won<=.3)
  assert.ok(Object.values(got).every(g=>!g.stuck))
})
test('a marksman shines long before the shot, never shoots at whoever hides, and falls with one hit (SL_73)',()=>{
  for(const level of ['easy','normal','hard']){
    const m=marksmen(level,1,wall,seeded(9)),open=on(5,-.95);let since=0,shots=0
    for(let i=0;i<1200&&!shots;i++)for(const e of (since+=1/30,m.step(1/30,open))){if(e.kind==='aim')since=0;else{shots++;assert.ok(since>=levels[level].warn-.1,level+' '+since)}}
    assert.equal(shots,1)
    const h=marksmen(level,1,wall,seeded(9)),safe=on(5,-14);for(let i=0;i<1800;i++)assert.ok(!h.step(1/30,safe).some(e=>e.kind==='shot'))
    const t=marksmen(level,1,wall,seeded(4));while(t.people[0].mood!=='aim')t.step(1/30,open)
    const e={...open,y:TOP+1.55},a=t.people[0].at,x=a.x-e.x,y=a.y+1.1-e.y,z=a.z-e.z,l=Math.hypot(x,y,z)
    assert.ok(!t.shoot(e,{x:-x/l,y:y/l,z:z/l}));assert.ok(t.shoot(e,{x:x/l,y:y/l,z:z/l}));assert.equal(t.left,0)
  }
})

test('mission 7 is on another portal than missions 1 and 6, with Toño beside its stairs (SL_76)',()=>{
  const m1=frontage('Municipal'),q=edge.local(tono)
  assert.ok(Math.hypot(tono.x-3.4,tono.z-53.2)>60);assert.ok(Math.abs(q.x-stair.x+stair.lane)<4&&q.z>1&&q.z<6)
  assert.ok(clearance(tono.x,tono.z,createTraversal(d.bays,d.floor,{x:0,z:0}).blocks)>1)
  for(const b of balconies)assert.ok(edge.local(b.at).z>20,'not on its own portal')
  assert.ok(balconies.some(b=>Math.abs(m1.local(b.at).z)<2))
})
