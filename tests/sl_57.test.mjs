import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=f=>server.ssrLoadModule('/src/'+f)
const R=await load('cities/arequipa/ambush/rules.ts'),{createNavigation}=await load('residents/navigation.ts'),{createTraversal,groundSampler}=await load('traversal.ts')
const {portalDimensions:d}=await load('portalStairs.ts'),{clearance}=await load('pedestrians.ts')
await server.close()
const {shootout,furniture,vanBlock,vans,drive,bait,courier,stacks,clear,levels,floorAt}=R
const ground=groundSampler(),{blocks}=createTraversal(d.bays,d.floor,{x:bait.x,z:bait.z})
blocks.push(...furniture(ground),vanBlock(vans.north.to,ground),vanBlock(vans.south.to,ground))
const nav=createNavigation({ground,clear:(x,z)=>clearance(x,z,blocks),bounds:{x0:-64,x1:-48,z0:-126,z1:-68}},{climb:.2})
const at=(x,z)=>({x,y:floorAt(ground,{x,z}),z}),seeded=n=>()=>(n=(n*16807)%2147483647)/2147483647

/** Somebody who aims for a while at whoever they see. `skill` is the seconds between two shots; `hide` goes behind a stack while they shoot. */
function play(level,seed,{skill=1,hide=true,shoots=true,limit=180}={}){
  const r=shootout(level,ground,blocks,nav,seeded(seed)),random=seeded(seed+7),spots=[at(-59.4,-93.4),at(-59.4,-91)],p=at(bait.x,bait.z)
  let time=0,next=1,shots=0,hits=0
  while(!r.over&&time<limit){
    const near=r.people.filter(g=>g.mood!=='down').sort((a,b)=>Math.hypot(a.at.x-p.x,a.at.z-p.z)-Math.hypot(b.at.x-p.x,b.at.z-p.z))
    if(hide&&near.length){// Behind the stack, on the side away from the nearest one.
      const to=near[0].at.z<-92?spots[1]:spots[0],l=Math.hypot(to.x-p.x,to.z-p.z)
      if(l>.05){const s=Math.min(l,4/30);p.x+=(to.x-p.x)/l*s;p.z+=(to.z-p.z)/l*s;p.y=floorAt(ground,p)}}
    if(shoots&&(next-=1/30)<=0){
      const eye={x:p.x,y:p.y+1.5,z:p.z},foe=near.find(g=>clear(eye,{x:g.at.x,y:g.at.y+1.1,z:g.at.z},blocks))
      if(foe){next=skill;const o=()=>(random()-.5)*.5;shots++
        if(r.shoot(eye,{x:foe.at.x+o()-eye.x,y:foe.at.y+1.1+o()-eye.y,z:foe.at.z+o()-eye.z},eye)?.what==='person')hits++}}
    r.step(1/30,p);time+=1/30
  }
  return {end:r.over??'stuck',time,health:r.health,shots,hits,r}
}
const share=(level,o,n=16)=>Array.from({length:n},(_,i)=>play(level,i*97+5,o)).filter(q=>q.end==='won').length/n

test('the things of the street stand on it, with room to pass, and hide a person (SL_57)',()=>{
  for(const s of [...stacks,bait,courier])assert.ok(ground({x:s.x,y:0,z:s.z})!==undefined)
  for(const side of ['north','south']){
    const {to,from}=vans[side],a=drive(vans[side],0),b=drive(vans[side],1)
    assert.ok(Math.hypot(a.x-from.x,a.z-from.z)<.01&&Math.hypot(b.x-to.x,b.z-to.z)<.01)
    // On both sides of a van somebody passes.
    for(const x of [-60.6,-51.3]){let open=false;for(const k of [-.4,0,.4])open||=clearance(x+k,to.z,blocks)>.4;assert.ok(open,side+' '+x)}
  }
  // From each end to the middle there is a way.
  for(const z of [-116,-78.5]){const s=nav.search({x:-60.4,z},bait);let w;while((w=s.advance(2000))===undefined);assert.ok(w?.length,'way '+z)}
})
test('somebody who takes cover and aims survives, and who stands and waits does not (SL_57)',()=>{
  const lazy={hide:false,shoots:false,limit:90}
  for(const level of ['easy','normal','hard'])for(const seed of [3,4,5])assert.equal(play(level,seed,lazy).end,'lost',level)
  const easy=share('easy',{skill:1.3},8),normal=share('normal',{skill:1},8),open=share('normal',{skill:1.6,hide:false},8)
  const poor=share('hard',{skill:2,hide:false},8)
  assert.ok(poor<=.4,'hard, slow and in the open '+poor);assert.ok(open<=.4,'normal in the open '+open);assert.ok(easy>=.8,'easy '+easy);assert.ok(normal>=.55,'normal '+normal)
})
test('a wall before the hand stops the shot, the magazine runs out and is filled again (SL_57)',()=>{
  const r=shootout('normal',ground,blocks,nav,seeded(3)),p=at(-59.4,-93.6)
  const eye={x:p.x,y:p.y+1.5,z:p.z}
  assert.equal(r.shoot(eye,{x:0,y:0,z:1},eye).what,'stone')
  let n=1;for(let i=0;i<200&&r.loaded===1;i++){r.step(.1,p);if(r.loaded===1&&r.shoot(eye,{x:0,y:0,z:1},eye))n++}
  assert.equal(n,12);for(let i=0;i<20;i++)r.step(.1,p);assert.equal(r.rounds,12)
})
test('the leader says who they are and why they are angry, in both languages (SL_58)',()=>{
  const code=readFileSync('src/cities/arequipa/ambush/index.ts','utf8')
  for(const s of ['repartiendo paquetes en nuestra zona','el cartel que controla esta ciudad','solo los repartimos nosotros','delivers parcels in our area','the cartel that controls this city','Only we deliver'])assert.ok(code.includes(s),s)
  // Those of the first wave stand in the street, beside the van and not inside it.
  for(const side of ['north','south'])for(let i=0;i<4;i++){const q=R.door(side,i);assert.ok(clearance(q.x,q.z,blocks)>.35,side+i)}
})
