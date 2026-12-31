import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'}),load=f=>server.ssrLoadModule('/src/'+f)
const {CLOSE,aimed,exits,facing,levels,lookout,signs,spots,tono}=await load('cities/arequipa/lookout/rules.ts'),{nextToRoof,onRoof,ownWall,parapet,roofWay}=await load('cities/arequipa/gallery.ts')
const {solids}=await load('cities/arequipa/pellets.ts'),{clearance}=await load('pedestrians.ts'),{portalDimensions}=await load('portalStairs.ts'),{createNavigation}=await load('residents/navigation.ts'),{createTraversal,groundSampler}=await load('traversal.ts')
await server.close()
const ground=groundSampler(),{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:-20,z:-35}),all=blocks.slice()
const walls=[...solids(all).filter(b=>!ownWall(b)),parapet],floor=p=>ground({x:p.x,y:0,z:p.z})??.055
const nav=createNavigation({ground,clear:(x,z)=>clearance(x,z,all),bounds:{x0:-52,x1:52,z0:-46,z1:52}})
const eye={x:roofWay.post.x,y:roofWay.post.y+1.55,z:roofWay.post.z}
const seeded=n=>()=>(n=(n*16807)%2147483647)/2147483647
const make=(level='normal',seed=7,ways=nav)=>lookout(level,roofWay.post,walls,ways,floor,seeded(seed))
const at=s=>{const d={x:s.at.x-eye.x,y:floor(s.at)+1.1-eye.y,z:s.at.z-eye.z},l=Math.hypot(d.x,d.y,d.z);return {x:d.x/l,y:d.y/l,z:d.z/l}}
/** Watches each person in turn until both sides have been seen. */
function identify(j){
  for(let guard=0;j.marked<j.total&&guard<9000;guard++){
    assert.equal(j.step(1/30),undefined)
    const s=j.people.find(s=>!s.marked&&signs.some(k=>!j.knows(s,k)))
    j.look(eye,at(s),5,1/30)
  }
}

test('the places are free, joined, and open to the roof, and a way out leads from each',()=>{
  for(const [a,b] of spots){
    assert.ok(nav.walkable(a,b),JSON.stringify([a,b]))
    for(let k=0;k<=4;k++){
      const p={x:a.x+(b.x-a.x)*k/4,y:0,z:a.z+(b.z-a.z)*k/4}
      assert.ok(floor(p)<.1,'on the paving '+JSON.stringify(p))
      assert.ok(aimed(eye,at({at:p}),{...p,y:floor(p),height:1.68},walls),JSON.stringify(p))
    }
    assert.ok(exits.some(e=>{const q=nav.search(a,e);let p;while((p=q.advance(8000))===undefined);return p}))
  }
  assert.ok(Object.values(levels).every(l=>l.cartel+l.tattooed+l.armed<=spots.length))
  assert.ok(clearance(tono.x,tono.z,all)>1)
})
test('only those with both signs are of the cartel, and one sign alone marks nobody',()=>{
  for(const level of Object.keys(levels)){
    const j=make(level),r=levels[level],count=(t,g)=>j.people.filter(s=>s.has.tattoo===t&&s.has.gun===g).length
    assert.deepEqual([count(true,true),count(true,false),count(false,true),count(false,false)],[r.cartel,r.tattooed,r.armed,0])
    identify(j)
    assert.equal(j.phase,'stop');assert.equal(j.marked,r.cartel)
    for(const s of j.people)assert.equal(s.marked,s.has.tattoo&&s.has.gun)
    assert.ok(j.time>20,level+' leaves time: '+j.time)
  }
})
test('a sign is learnt only from its side, close enough and with the cross on the person',()=>{
  const j=make(),s=j.people[0]
  s.yaw=Math.atan2(-(eye.z-s.at.z),eye.x-s.at.x)
  assert.ok(facing(s.yaw,s.at,eye,'gun')>.99&&facing(s.yaw,s.at,eye,'tattoo')<-.99)
  j.look(eye,at(s),16,5);assert.ok(!j.knows(s,'gun'))
  j.look(eye,{x:0,y:-1,z:0},5,5);assert.ok(!j.knows(s,'gun'))
  j.look(eye,at(s),5,5);assert.ok(j.knows(s,'gun')&&!j.knows(s,'tattoo')&&!s.marked)
})
test('SL_67: from the front and from behind both signs are learnt at a glance, and from one side only one',()=>{
  for(const turn of [0,Math.PI]){
    const j=make(),s=j.people.find(s=>s.has.gun&&s.has.tattoo)
    s.yaw=Math.atan2(-(eye.x-s.at.x),-(eye.z-s.at.z))+turn
    for(let k=0;k<13&&!s.marked;k++)j.look(eye,at(s),8,1/30)
    assert.ok(s.marked)
  }
  // The cross may be a metre beside them.
  const j=make(),s=j.people[0],d=at(s),l=Math.hypot(s.at.x-eye.x,s.at.z-eye.z),dir={x:d.x+d.z*.9/l,y:d.y,z:d.z-d.x*.9/l},n=Math.hypot(dir.x,dir.y,dir.z)
  assert.equal(j.look(eye,{x:dir.x/n,y:dir.y/n,z:dir.z/n},8,.1)?.who,s)
})
test('nobody can be shot before all are found. Then the others run, and hitting all of them in time is enough',()=>{
  const j=make();assert.equal(j.shoot(eye,at(j.people[0]),[]).kind,'wait');assert.equal(j.misses,0);identify(j)
  const first=j.people.find(s=>s.marked)
  assert.equal(j.shoot(eye,at(first),[]).kind,'down')
  assert.equal(j.shoot(eye,at(first),[]).kind,'loading')
  assert.ok(j.people.filter(s=>s.marked&&s.mood==='run').length===levels.normal.cartel-1&&j.people.every(s=>s.marked||s.mood==='calm'))
  for(let k=0;j.left&&k<900;k++){
    assert.equal(j.step(1/30),undefined)
    const s=j.people.find(s=>s.mood==='run'&&aimed(eye,at(s),{...s.at,y:floor(s.at),height:1.68},walls))
    if(s&&!j.loading&&k%60===0)assert.equal(j.shoot(eye,at(s),[]).kind,'down')
  }
  assert.equal(j.left,0)
})
test('the mission is lost by an innocent, by misses, by the time and by somebody who gets away',()=>{
  let j=make();identify(j)
  assert.equal(j.shoot(eye,at(j.people.find(s=>!s.marked)),[]).kind,'innocent')
  j=make();identify(j)
  const p={x:20,z:28},who={id:'1',...p,y:floor(p),height:1.7,sheltered:false}
  assert.equal(j.shoot(eye,at({at:p}),[who]).kind,'innocent')
  j=make();identify(j)
  for(let k=0;k<=levels.normal.misses;k++){assert.ok(!j.discovered);assert.equal(j.shoot(eye,{x:0,y:-.6,z:-.8},[]).kind,'stone');for(let i=0;i<60;i++)j.step(1/30)}
  assert.ok(j.discovered)
  j=make();let end;for(let k=0;!end&&k<9000;k++)end=j.step(1/30)
  assert.equal(end,'time')
  j=make('easy');identify(j);j.shoot(eye,at(j.people.find(s=>s.marked)),[])
  let t=0;for(end=undefined;!end&&t<200;t+=1/30)end=j.step(1/30)
  assert.equal(end,'escaped');assert.ok(t>15,'time to answer: '+t)
})
test('nobody is gone at once, not even who finds no way out',()=>{
  for(const [ways,seeds] of [[nav,12],[{search:()=>({advance:()=>null})},3]])for(let seed=1;seed<=seeds;seed++){
    const j=make('hard',seed,ways);identify(j);j.shoot(eye,at(j.people.find(s=>s.marked)),[])
    let t=0,end;while(!end&&t<60){end=j.step(1/30);t+=1/30}
    assert.ok(t>22,`${seed}: ${end} after ${t}`)
  }
})
test('help never widens the reach of an innocent',()=>{
  const j=make('easy');identify(j)
  const s=j.people.find(s=>!s.marked),d=at(s),l=Math.hypot(d.x,d.z),side={x:d.x+d.z/l*.0075,y:d.y,z:d.z-d.x/l*.0075},n=Math.hypot(side.x,side.y,side.z)
  const dir={x:side.x/n,y:side.y/n,z:side.z/n},{miss}=aimed(eye,dir,{...s.at,y:floor(s.at),height:1.68},walls)
  assert.ok(miss>.27&&miss<CLOSE,String(miss));assert.equal(j.shoot(eye,dir,[],.3).kind,'stone')
})
test('the marker leads up two floors to the parapet',()=>{
  assert.equal(nextToRoof({x:0,y:.055,z:30}),roofWay.stairs)
  assert.equal(nextToRoof(roofWay.landing),roofWay.flight)
  assert.equal(nextToRoof({...roofWay.flight,y:13}),roofWay.post)
  // From the farthest place at the wall the nearest people are still seen, and from farther back they are not.
  const near=[...spots.flat()].sort((a,b)=>b.z-a.z)[0],body={...near,y:floor(near),height:1.68},from=back=>({x:0,y:eye.y,z:56.5+back}),d=e=>{const x=near.x-e.x,y=1.1-e.y,z=near.z-e.z,l=Math.hypot(x,y,z);return {x:x/l,y:y/l,z:z/l}}
  assert.ok(aimed(from(1.28),d(from(1.28)),body,walls)&&!aimed(from(2.2),d(from(2.2)),body,walls))
  assert.ok(onRoof(roofWay.post)&&!nextToRoof(roofWay.post)&&!onRoof({...roofWay.post,y:6.9}))
})

test('SL_77: from the side of the tattoo the gun is told too, at an angle at once and straight from the side after five seconds',()=>{
  const watch=(deg,seconds,has={gun:true,tattoo:true},field=8)=>{
    const j=make(),s=j.people.find(s=>s.has.gun===has.gun&&s.has.tattoo===has.tattoo)
    // 0 is face to us and 90 their left side.
    s.yaw=Math.atan2(-(eye.x-s.at.x),-(eye.z-s.at.z))-deg*Math.PI/180
    if(deg===90)assert.ok(facing(s.yaw,s.at,eye,'tattoo')>.99)
    for(let k=0;k<seconds*30;k++)j.look(eye,at(s),field,1/30)
    return s
  }
  for(const deg of [0,20,45,135,160,180])assert.ok(watch(deg,.6).marked,String(deg))
  assert.ok(!watch(90,4.5).marked&&watch(90,5.2).marked)
  // The neck is hidden from their right, and there no time is enough. Nor from too far.
  for(const deg of [-45,-90,-135])assert.ok(!watch(deg,20).marked,String(deg))
  assert.ok(!watch(90,20,undefined,16).marked)
  // One sign alone never marks, however long.
  for(const deg of [0,90,-90])for(const has of [{gun:true,tattoo:false},{gun:false,tattoo:true}])assert.ok(!watch(deg,20,has).marked)
})
